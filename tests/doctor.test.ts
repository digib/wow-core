/**
 * @userStory Story 15: The pinned pnpm writes the lockfile
 * @covers AC.15.1.3
 */
// The doctor (.wow/scripts/doctor.ts) in a scratch repository, on a PATH holding only git and the fake
// gh and pnpm a test puts there: each requirement passing or failing with what to do, a non-zero
// exit when one fails, Node's version read from package.json, and nothing changed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { git, node, scratch } from './helpers.ts';
import { browsersPath, minimumNode } from '../.wow/scripts/doctor.ts';

const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
const bin = join(scratch(), 'bin');
mkdirSync(bin);
const hooks = join(repo, '.git/hooks');

const signedIn = (scopes: string) => JSON.stringify({ hosts: { 'github.com': [{ state: 'success', active: true, login: 'someone', scopes }] } });

/** The machine as a test sets it: which fakes are on PATH, what gh answers, which hooks are lefthook's */
function machine({ pnpm = true, gh = signedIn('project, repo, workflow') as string | null, lefthook = true, wowMd = '---\ncheck: pnpm test\n---\n', pkg = '{}' } = {}) {
  for (const f of readdirSync(bin)) rmSync(join(bin, f));
  symlinkSync(execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim(), join(bin, 'git'));
  if (pnpm) writeFileSync(join(bin, 'pnpm'), '#!/bin/sh\necho 10.32.1\n', { mode: 0o755 });
  if (gh !== null) writeFileSync(join(bin, 'gh'), `#!/bin/sh\nprintf '%s\\n' '${gh}'\n`, { mode: 0o755 });
  for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
    writeFileSync(join(hooks, hook), lefthook ? '#!/bin/sh\ncall_lefthook run "pre-commit" "$@"\n' : '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  }
  writeFileSync(join(repo, 'WOW.md'), wowMd);
  writeFileSync(join(repo, 'package.json'), pkg);
}

const doctor = (cwd = repo) => node(cwd, '.wow/scripts/doctor.ts', [], undefined, { PATH: bin });

test('passes when every requirement holds, and lists each', () => {
  machine();
  const r = doctor();
  assert.equal(r.status, 0, r.out + r.err);
  for (const name of ['Node', 'pnpm', 'gh', 'git hooks', 'WOW.md']) assert.match(r.out, new RegExp(`^ok +${name}\\b`, 'm'));
  assert.doesNotMatch(r.out, /^fail/m);
});

test('fails, saying what to do, for each requirement missing', () => {
  machine({ pnpm: false, gh: null, lefthook: false, wowMd: '---\ncheck: <the command>\n---\n' });
  const r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +pnpm\b.*\n +→ .*pnpm\.io/m);
  assert.match(r.out, /^fail +gh\b.*\n +→ .*cli\.github\.com/m);
  assert.match(r.out, /^fail +git hooks\b.*\n +→ .*pnpm install/m);
  assert.match(r.out, /^fail +WOW\.md\b.*\n +→ .*check/m);
  assert.match(r.out, /^ok +Node\b/m);
});

test("names gh's missing scopes and how to add them, and a gh that isn't signed in", () => {
  machine({ gh: signedIn('repo, read:org') });
  let r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +gh\b.*project, workflow.*\n +→ gh auth refresh -s project,workflow$/m);
  machine({ gh: JSON.stringify({ hosts: {} }) });
  r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +gh\b.*not signed in.*\n +→ gh auth login/m);
});

test('a token from the environment that fails is named, with what to do, rather than gh auth login', () => {
  machine({ gh: JSON.stringify({ hosts: { 'github.com': [
    { state: 'error', active: true, login: 'someone', tokenSource: 'GH_TOKEN', error: 'Bad credentials' },
    { state: 'success', active: false, login: 'someone', tokenSource: 'keyring', scopes: 'project, workflow' },
  ] } }) });
  const r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +gh\b.*Bad credentials\n +→ replace or unset GH_TOKEN/m);
});

test("a token that lists no scopes passes, saying what it needs, since they can't be read", () => {
  machine({ gh: signedIn('') });
  const r = doctor();
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /^ok +gh\b.*scopes aren't listed: it needs access to projects and workflows/m);
});

test("reads the repository's WOW.md and package.json from a subdirectory too", () => {
  machine({ pkg: JSON.stringify({ engines: { node: '>=999' } }) });
  mkdirSync(join(repo, 'docs'), { recursive: true });
  const r = doctor(join(repo, 'docs'));
  assert.equal(r.status, 1);
  assert.match(r.out, /^ok +WOW\.md +check: pnpm test$/m);
  assert.match(r.out, /^fail +Node\b.*999 or later/m);
});

test("fails when Node is older than package.json's devEngines asks", () => {
  machine({ pkg: JSON.stringify({ devEngines: { runtime: { name: 'node', version: '>=999' } } }) });
  const r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +Node\b.*999 or later/m);
});

test("warns where the pnpm on PATH is of another major than package.json's packageManager pins, saying how to run that one (GH-98)", () => {
  machine({ pkg: JSON.stringify({ packageManager: 'pnpm@12.30.1' }) });
  const r = doctor();
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /^warn +pnpm +10\.32\.1 on PATH, and package\.json pins 12\.30\.1\b.*\n +→ .*pnpm --package=pnpm@12\.30\.1 dlx pnpm/m);
  machine({ pkg: JSON.stringify({ packageManager: 'pnpm@10.30.0' }) });
  assert.match(doctor().out, /^ok +pnpm +10\.32\.1$/m, 'the same major');
});

test('reads the minimum Node from devEngines, then engines, else 26', () => {
  assert.equal(minimumNode({ devEngines: { runtime: { name: 'node', version: '26.x' } } }), 26);
  assert.equal(minimumNode({ devEngines: { runtime: [{ name: 'bun', version: '1' }, { name: 'node', version: '^27.1' }] } }), 27);
  assert.equal(minimumNode({ engines: { node: '>=28' } }), 28);
  assert.equal(minimumNode({}), 26);
  assert.equal(minimumNode({ devEngines: { runtime: { name: 'node', version: 'latest' } } }), 26);
});

test('changes nothing in the repository', () => {
  machine();
  const before = git(repo, 'status', '--porcelain', '--ignored');
  doctor();
  assert.equal(git(repo, 'status', '--porcelain', '--ignored'), before);
});

test("checks Playwright's browser only where package.json names @playwright/test, and says to install it when it is not", () => {
  machine();
  assert.doesNotMatch(doctor().out, /Playwright/, 'a project without Playwright');
  machine({ pkg: '{ "devDependencies": { "@playwright/test": "1.65.2" } }' });
  const r = doctor();
  assert.equal(r.status, 1);
  assert.match(r.out, /^fail +Playwright +@playwright\/test not installed\n +→ pnpm install$/m);
});

test("Playwright's browsers are where Playwright keeps them on each system, or where its variable says", () => {
  assert.equal(browsersPath({}, 'darwin', '/Users/a'), '/Users/a/Library/Caches/ms-playwright');
  assert.equal(browsersPath({}, 'linux', '/home/a'), '/home/a/.cache/ms-playwright');
  assert.equal(browsersPath({ XDG_CACHE_HOME: '/c' }, 'linux', '/home/a'), '/c/ms-playwright');
  assert.equal(browsersPath({ PLAYWRIGHT_BROWSERS_PATH: '/b' }, 'linux', '/home/a'), '/b');
  assert.equal(browsersPath({ PLAYWRIGHT_BROWSERS_PATH: '0' }, 'linux', '/home/a', '/p/playwright-core'), '/p/playwright-core/.local-browsers');
});
