#!/usr/bin/env node
// What wow's scripts and hooks need on the machine, each requirement passing or failing with what to do
// (`adoption`, `session`'s first session in a checkout):
//   node .wow/scripts/doctor.ts
// Run from the repository's root. It exits non-zero when one fails, reads only (gh's own status call is
// its one request), and changes nothing. A Node too old to run a .ts file at all never reaches it: its
// ERR_UNKNOWN_FILE_EXTENSION means that Node is too old.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { settings } from './front-matter.ts';
import { checkCommand } from './gates.ts';
import { pinnedPnpm, runPinned } from './lockfile.ts';

/** A requirement's result: a warning passes, and says its fix */
interface Result { name: string; ok: boolean; warn?: boolean; said: string; fix?: string }

/** The scopes the sync's branch needs of gh, beside what signing in grants */
const SCOPES = ['project', 'workflow'];

/** The hooks lefthook installs from lefthook.yml, as templates/lefthook.yml defines them */
const HOOKS = ['pre-commit', 'commit-msg', 'pre-push'];

/** A command's output, run where it's given or here, or null when it isn't there or fails */
function output(command: string, args: string[], cwd?: string): string | null {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], cwd }).trim();
  } catch {
    return null;
  }
}

interface Package { devEngines?: { runtime?: Engine | Engine[] }; engines?: { node?: string }; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
interface Engine { name?: string; version?: string }

/** The lowest major version of Node a package.json asks for: devEngines' runtime, then engines, else 26.
 * Only its first major version is read: `26.x`, `>=26` and `^26.1` are 26. */
export function minimumNode(pkg: Package): number {
  const runtimes = [pkg.devEngines?.runtime ?? []].flat();
  const version = runtimes.find((r) => r.name === 'node')?.version ?? pkg.engines?.node ?? '';
  const major = /\d+/.exec(version);
  return major ? Number(major[0]) : 26;
}

function nodeVersion(): Result {
  let pkg: Package = {};
  try { pkg = JSON.parse(readFileSync('package.json', 'utf8')); } catch { /* none, or unreadable: the default */ }
  const needed = minimumNode(pkg);
  const ok = Number(process.versions.node.split('.')[0]) >= needed;
  return { name: 'Node', ok, said: `${process.versions.node} (${needed} or later)`, fix: pkg.devEngines
    ? `install Node ${needed} or later (https://nodejs.org), or run the doctor with the one pnpm install brings: pnpm exec node .wow/scripts/doctor.ts`
    : `install Node ${needed} or later (https://nodejs.org)` };
}

/** The pnpm on PATH, asked outside the repository, where it would run the pinned one instead; and,
 * where its major isn't the pinned one's, a warning: a command that doesn't switch to the pinned pnpm
 * writes the lockfile in its own format (GH-98), which the pre-commit hook refuses (lockfile.ts) */
function pnpm(): Result {
  const name = 'pnpm';
  const version = output('pnpm', ['--version'], tmpdir());
  if (version === null) return { name, ok: false, said: 'not found', fix: 'install pnpm: https://pnpm.io/installation' };
  const pinned = pinnedPnpm();
  if (!pinned || pinned.split('.')[0] === version.split('.')[0]) return { name, ok: true, said: version };
  return { name, ok: true, warn: true, said: `${version} on PATH, and package.json pins ${pinned}, of another major`,
    fix: `pnpm runs the pinned one in the repository, but not every command does: where one doesn't, ${runPinned(pinned, '<command>')}` };
}

function gh(): Result {
  const name = 'gh';
  const status = output('gh', ['auth', 'status', '--json', 'hosts']);
  if (status === null) return { name, ok: false, said: 'not found, or too old to say its status', fix: 'install or update gh: https://cli.github.com' };
  let accounts: { active?: boolean; state?: string; login?: string; tokenSource?: string; scopes?: string; error?: string }[] = [];
  try { accounts = JSON.parse(status).hosts?.['github.com'] ?? []; } catch { /* unreadable: as not signed in */ }
  const account = accounts.find((a) => a.active);
  if (!account) return { name, ok: false, said: 'not signed in to github.com', fix: `gh auth login -s ${SCOPES.join(',')}` };
  const fromEnv = /^GH_|^GITHUB_/.test(account.tokenSource ?? '');
  if (account.state !== 'success') {
    return { name, ok: false, said: `${account.login ?? 'the active account'}'s token fails${account.error ? `: ${account.error}` : ''}`,
      fix: fromEnv ? `replace or unset ${account.tokenSource}, which gh uses before any account it's signed in with` : `gh auth login -s ${SCOPES.join(',')}` };
  }
  // A fine-grained token lists no scopes: what it may do can't be read here, only said
  if (!account.scopes) return { name, ok: true, said: `${account.login} signed in, with a token whose scopes aren't listed: it needs access to projects and workflows` };
  const has = account.scopes.split(/,\s*/);
  const missing = SCOPES.filter((s) => !has.includes(s));
  if (missing.length) {
    return { name, ok: false, said: `${account.login} signed in, without the scopes ${missing.join(', ')}`,
      fix: fromEnv ? `give ${account.tokenSource}'s token the scopes ${missing.join(', ')}` : `gh auth refresh -s ${missing.join(',')}` };
  }
  return { name, ok: true, said: `${account.login} signed in, with ${SCOPES.join(' and ')}` };
}

function hooks(): Result {
  const name = 'git hooks';
  const dir = output('git', ['rev-parse', '--git-path', 'hooks']);
  if (dir === null) return { name, ok: false, said: 'not in a git repository', fix: "run it from the repository's root" };
  const missing = HOOKS.filter((h) => {
    const file = join(dir, h);
    return !existsSync(file) || !readFileSync(file, 'utf8').includes('lefthook');
  });
  return { name, ok: !missing.length, said: missing.length ? `not lefthook's: ${missing.join(', ')}` : "lefthook's", fix: `lefthook install, with each of ${HOOKS.join(', ')} in lefthook.yml (pnpm install runs it where package.json's prepare does)` };
}

/** Where Playwright keeps its browsers: PLAYWRIGHT_BROWSERS_PATH (0 for inside playwright-core, `core`), else the system's cache */
export function browsersPath(env = process.env, platform = process.platform, home = homedir(), core = ''): string {
  if (env.PLAYWRIGHT_BROWSERS_PATH === '0') return join(core, '.local-browsers');
  if (env.PLAYWRIGHT_BROWSERS_PATH) return resolve(env.PLAYWRIGHT_BROWSERS_PATH);
  if (platform === 'darwin') return join(home, 'Library/Caches/ms-playwright');
  if (platform === 'win32') return join(env.LOCALAPPDATA ?? join(home, 'AppData/Local'), 'ms-playwright');
  return join(env.XDG_CACHE_HOME ?? join(home, '.cache'), 'ms-playwright');
}

/** Where package.json names @playwright/test: the headless Chromium its version runs, installed. Elsewhere none. */
function playwrightBrowser(): Result | undefined {
  let pkg: Package = {};
  try { pkg = JSON.parse(readFileSync('package.json', 'utf8')); } catch { return undefined; }
  if (!pkg.dependencies?.['@playwright/test'] && !pkg.devDependencies?.['@playwright/test']) return undefined;
  const name = 'Playwright';
  const fix = 'pnpm exec playwright install chromium-headless-shell';
  let revision = '';
  let core = '';
  try {
    const from = createRequire(resolve('package.json'));
    const playwright = createRequire(from.resolve('@playwright/test/package.json')).resolve('playwright/package.json');
    core = dirname(createRequire(playwright).resolve('playwright-core/package.json'));
    const browsers = JSON.parse(readFileSync(join(core, 'browsers.json'), 'utf8')) as { browsers: { name: string; revision: string }[] };
    revision = browsers.browsers.find((b) => b.name === 'chromium-headless-shell')?.revision ?? '';
  } catch {
    return { name, ok: false, said: '@playwright/test not installed', fix: 'pnpm install' };
  }
  if (!revision) return { name, ok: false, said: "@playwright/test's version names no headless Chromium", fix: 'pnpm install' };
  const where = browsersPath(process.env, process.platform, homedir(), core);
  return existsSync(join(where, `chromium_headless_shell-${revision}`)) ? { name, ok: true, said: `headless Chromium ${revision} installed` } : { name, ok: false, said: `no headless Chromium ${revision} in ${where}`, fix };
}

function wowMd(): Result {
  // A diagnosis names a WOW.md that doesn't parse, never the HEAD copy the gate falls back to (GH-5)
  const wow = settings();
  if (wow.note) return { name: 'WOW.md', ok: false, said: wow.note.replace(/: (read as|fix that).*$/, ''), fix: 'fix that line, or git checkout HEAD -- WOW.md' };
  const command = checkCommand();
  return { name: 'WOW.md', ok: !!command, said: command ? `check: ${command}` : 'names no check', fix: "set WOW.md's check to the command that checks the project (adoption skill)" };
}

/** Each requirement, in the order one depends on the one before */
export const CHECKS: (() => Result | undefined)[] = [nodeVersion, pnpm, gh, hooks, wowMd, playwrightBrowser];

if (import.meta.main) {
  // package.json and WOW.md are the repository's, wherever in it the doctor is run
  const root = output('git', ['rev-parse', '--show-toplevel']);
  if (root) process.chdir(root);
  const results = CHECKS.map((check) => check()).filter((r) => r !== undefined);
  const width = Math.max(...results.map((r) => r.name.length));
  for (const r of results) {
    console.log(`${r.warn ? 'warn' : r.ok ? 'ok  ' : 'fail'} ${r.name.padEnd(width)}  ${r.said}`);
    if ((!r.ok || r.warn) && r.fix) console.log(`     → ${r.fix}`);
  }
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}
