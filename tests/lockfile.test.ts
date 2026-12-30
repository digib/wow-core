/**
 * @userStory Story 15: The pinned pnpm writes the lockfile
 * @covers AC.15.1.1 AC.15.1.2
 */
// .wow/scripts/lockfile.ts, which the pre-commit hook runs (check.ts --commit), in a scratch repository
// on a PATH holding git and a fake pnpm: a staged lockfile the pinned pnpm would rewrite is refused and
// left as it was, one it leaves as it is passes, and so does a commit without one (GH-98).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { git, node, scratch } from './helpers.ts';
import { lockfileProblems } from '../.wow/scripts/lockfile.ts';

const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
const bin = join(scratch(), 'bin');
mkdirSync(bin);
symlinkSync(execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim(), join(bin, 'git'));
const env = { ...process.env, PATH: [bin, '/usr/bin', '/bin'].join(delimiter) };
const lock = join(repo, 'pnpm-lock.yaml');
const pinned = "---\nlockfileVersion: '9.0'\n";

/** The pnpm on PATH: the version it says, and what `install --lockfile-only` writes, or nothing */
function pnpm(version: string, writes?: string, fails = false) {
  const written = join(bin, 'written.yaml');
  if (writes !== undefined) writeFileSync(written, writes);
  writeFileSync(join(bin, 'pnpm'), `#!/bin/sh
[ "$1" = --version ] && { echo ${version}; exit 0; }
[ "$1 $2" = "install --lockfile-only" ] || exit 2
${writes === undefined ? '' : `cp '${written}' pnpm-lock.yaml`}
${fails ? `echo ' ERR_PNPM_META_FETCH_FAIL  GET https://registry.npmjs.org/x: offline'; exit 1` : ''}
`, { mode: 0o755 });
}

/** The repository with package.json pinning pnpm, and the lockfile staged as given */
function staged(content: string, packageManager = 'pnpm@12.30.1') {
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ packageManager }));
  writeFileSync(lock, content);
  git(repo, 'add', 'package.json', 'pnpm-lock.yaml');
}

test('a lockfile the pinned pnpm would write differently is refused, and left as it was staged', () => {
  const other = "lockfileVersion: '9.0'\n";
  staged(other);
  pnpm('12.30.1', pinned);
  const problems = lockfileProblems(['pnpm-lock.yaml'], repo, env);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /pnpm-lock\.yaml isn't as pnpm 12\.30\.1.*writes it/);
  assert.match(problems[0], /pnpm install/);
  assert.equal(readFileSync(lock, 'utf8'), other);
});

test("a lockfile larger than a command's default output is checked too, not taken for none", () => {
  const large = `${pinned}${'# a dependency\n'.repeat(200_000)}`;
  staged(large);
  pnpm('12.30.1', pinned);
  assert.match(lockfileProblems(['pnpm-lock.yaml'], repo, env).join('\n'), /isn't as pnpm 12\.30\.1/);
  assert.equal(readFileSync(lock, 'utf8'), large);
});

test("pnpm failing is said in its own words, from stdout, and what it wrote is put back", () => {
  staged(pinned);
  pnpm('12.30.1', 'half written', true);
  assert.match(lockfileProblems(['pnpm-lock.yaml'], repo, env).join('\n'), /couldn't check .*ERR_PNPM_META_FETCH_FAIL/);
  assert.equal(readFileSync(lock, 'utf8'), pinned);
});

test('the pre-commit hook refuses it, as check.ts --commit runs it', () => {
  writeFileSync(join(repo, 'WOW.md'), '---\ncheck: "true"\n---\n');
  staged("lockfileVersion: '9.0'\n");
  pnpm('12.30.1', pinned);
  const refused = node(repo, '.wow/scripts/check.ts', ['--commit', 'pnpm-lock.yaml'], undefined, { PATH: env.PATH });
  assert.equal(refused.status, 1, refused.out + refused.err);
  assert.match(refused.err, /^✗ pnpm-lock\.yaml isn't as pnpm 12\.30\.1/m);
  staged(pinned);
  const passed = node(repo, '.wow/scripts/check.ts', ['--commit', 'pnpm-lock.yaml'], undefined, { PATH: env.PATH });
  assert.equal(passed.status, 0, passed.out + passed.err);
});

test('a lockfile the pinned pnpm leaves as it is passes, and so does a commit without one', () => {
  staged(pinned);
  pnpm('12.30.1', pinned);
  assert.deepEqual(lockfileProblems(['pnpm-lock.yaml', 'package.json'], repo, env), []);
  pnpm('12.30.1', 'anything else');
  assert.deepEqual(lockfileProblems(['package.json'], repo, env), []);
});

test("a pnpm that isn't the pinned one isn't trusted to judge, and says how to run the pinned one", () => {
  staged(pinned);
  pnpm('10.32.1', pinned);
  const problems = lockfileProblems(['pnpm-lock.yaml'], repo, env);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /10\.32\.1.*12\.30\.1/);
  assert.match(problems[0], /pnpm --package=pnpm@12\.30\.1 dlx pnpm install/);
});

test('a lockfile with changes not staged is refused before pnpm runs, and a project pinning no pnpm passes', () => {
  staged(pinned);
  writeFileSync(lock, `${pinned}# more\n`);
  pnpm('12.30.1', pinned);
  assert.match(lockfileProblems(['pnpm-lock.yaml'], repo, env).join('\n'), /changes not staged/);
  assert.equal(readFileSync(lock, 'utf8'), `${pinned}# more\n`);
  staged(pinned, '');
  pnpm('10.32.1', 'anything else');
  assert.deepEqual(lockfileProblems(['pnpm-lock.yaml'], repo, env), []);
});
