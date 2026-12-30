// A staged pnpm-lock.yaml is as the pnpm package.json's packageManager pins writes it (GH-98): another
// pnpm, a newer one on the computer's PATH among them, rewrites the lockfile in its own format, and the
// diff would be committed as an ordinary upgrade. Run by the pre-commit hook (check.ts --commit): the
// pinned pnpm runs `install --lockfile-only`, and a lockfile it changes is put back as staged and refused.
// It reads first, and changes nothing it doesn't put back. The root's lockfile only: one a workspace
// keeps per project (sharedWorkspaceLockfile: false) isn't checked.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCKFILE = 'pnpm-lock.yaml';

/** The pnpm version package.json's packageManager pins, or none */
export function pinnedPnpm(dir = '.'): string | undefined {
  try {
    const pin = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).packageManager;
    return typeof pin === 'string' ? /^pnpm@(\d[^+]*)/.exec(pin)?.[1] : undefined;
  } catch {
    return undefined;
  }
}

/** How to run the pinned pnpm when the one on PATH is another */
export const runPinned = (version: string, command: string) => `pnpm --package=pnpm@${version} dlx pnpm ${command}`;

/** What's wrong with the staged lockfile among the staged files, each said with what to do */
export function lockfileProblems(files: string[], dir = '.', env = process.env): string[] {
  if (!files.includes(LOCKFILE)) return [];
  const version = pinnedPnpm(dir);
  const file = join(dir, LOCKFILE);
  // The hook's staged files leave a deletion out; a lockfile not on disk has nothing to check
  if (!version || !existsSync(file)) return [];
  // A large lockfile's output past Node's default buffer would otherwise fail the command; a registry
  // that doesn't answer, hold the commit forever
  const run = (command: string, ...args: string[]) =>
    execFileSync(command, args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, timeout: 120_000 });
  // By git's diff, which converts line endings as the checkout does (autocrlf), not by comparing bytes
  const unstaged = spawnSync('git', ['diff', '--quiet', '--', LOCKFILE], { cwd: dir, env }).status;
  if (unstaged === 1) return [`${LOCKFILE} has changes not staged: stage it whole, so what's checked is what's committed`];
  if (unstaged !== 0) return [`git couldn't compare ${LOCKFILE} with what's staged, so it can't be checked: commit again once git diff runs`];
  let running: string;
  try { running = run('pnpm', '--version').trim(); } catch {
    return [`pnpm isn't on PATH, so ${LOCKFILE} can't be checked: install pnpm (https://pnpm.io/installation)`];
  }
  if (running !== version) {
    return [`pnpm here is ${running}, and package.json pins ${version}: run the pinned one, ${runPinned(version, 'install')}, and stage ${LOCKFILE} again`];
  }
  const before = readFileSync(file, 'utf8');
  try {
    run('pnpm', 'install', '--lockfile-only');
    if (readFileSync(file, 'utf8') === before) return [];
    return [`${LOCKFILE} isn't as pnpm ${version}, which package.json pins, writes it: another pnpm wrote it, or it's behind package.json. Run pnpm install (pnpm ${version}) and stage ${LOCKFILE} again`];
  } catch (error) {
    // pnpm says its errors on stdout, a timeout on neither
    const { stderr, stdout } = error as { stderr?: string; stdout?: string };
    const said = [stderr, stdout].map((s) => String(s ?? '').trim().split('\n').pop()).find(Boolean);
    return [`pnpm ${version} couldn't check ${LOCKFILE} (${said ?? 'it ran out of time'}): offline, or the registry not answering? Run pnpm install, then commit again`];
  } finally {
    // Put back as staged whatever happened, so the working tree is as it was
    if (readFileSync(file, 'utf8') !== before) writeFileSync(file, before);
  }
}
