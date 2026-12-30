/**
 * @userStory Story 14: A session reads the product's other repositories
 */
// WOW.md's repos: read by scripts/sync.ts in a project with made-up siblings beside it: each clone
// checked, its WOW.md compared where it plans on the same Project, and each one opened to the coding
// agents as their adapters say (#217)
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { listAt, withList } from '../scripts/sync.ts';
import { named, sameProject } from '../.wow/scripts/repos.ts';
import { copyTree, git, run, scratch, sibling, wow } from './helpers.ts';

const clone = scratch();
const sync = (project: string, ...args: string[]) => run(project, process.execPath, [join(clone, 'scripts/sync.ts'), project, ...args]);

before(() => {
  copyTree(wow, clone);
  rmSync(join(clone, '.wow/core'), { force: true });
  git(clone, 'init', '-q');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'check');
});

const front = (lines: string[]) => ['---', ...lines, '---', '', '# How it works', ''].join('\n');
const ours = (repos: string[], agents = '[claude-code]') => front(['repo: example/events', 'project: example/3', 'sprint:', '  length: 1 week', '  starts: Monday',
  'roles:', '  developer: dev', `coding-agents: ${agents}`, 'repos:', ...repos]);

function project(root: string, repos: string[], agents?: string): string {
  const p = join(root, 'events');
  mkdirSync(p);
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), ours(repos, agents));
  return p;
}

// @covers AC.14.1.2
test("an origin is read as owner/name whether it's SSH, HTTPS or ends in .git", () => {
  for (const url of ['git@github.com:example/infra.git', 'https://github.com/example/infra', 'https://github.com/example/infra.git/', 'ssh://git@github.com/example/infra.git']) {
    assert.equal(named(url), 'example/infra', url);
  }
  assert.equal(named('not an address'), undefined);
});

// @covers AC.14.1.2
test("a clone that can't be read is named and --check exits 1: none there, not a repository, its root elsewhere, no origin, another origin", () => {
  const root = scratch();
  const p = project(root, ['  example/missing:', '  example/plain:', '  example/nested: ../outer/nested', '  example/bare:', '  example/other:', '  example/infra: ../servers']);
  mkdirSync(join(root, 'plain'));
  sibling(join(root, 'outer'), 'git@github.com:example/outer.git');
  mkdirSync(join(root, 'outer/nested'));
  mkdirSync(join(root, 'bare'));
  git(join(root, 'bare'), 'init', '-q');
  sibling(join(root, 'other'), 'git@github.com:example/someone-else.git');
  sibling(join(root, 'servers'), 'https://github.com/Example/Infra.git');
  assert.equal(sync(p).status, 1, 'a sync with a clone it can\'t read passes');
  const check = sync(p, '--check');
  assert.equal(check.status, 1);
  assert.match(check.out, /^unread {4}example\/missing: can't be read, no clone at \.\.\/missing/m);
  assert.match(check.out, /^unread {4}example\/plain: can't be read, \.\.\/plain isn't a git repository/m);
  assert.match(check.out, /^unread {4}example\/nested: can't be read, \.\.\/outer\/nested isn't a repository's root/m);
  assert.match(check.out, /^unread {4}example\/bare: can't be read, \.\.\/bare has no origin/m);
  assert.match(check.out, /^unread {4}example\/other: can't be read, \.\.\/other's origin is example\/someone-else, not example\/other/m);
  assert.doesNotMatch(check.out, /example\/infra: can't be read/, 'an origin differing only in case and form is the same repository');
  // Each listed one is opened, cloned here or not, so the settings committed are the same on every machine
  assert.deepEqual(JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).permissions.additionalDirectories,
    ['../missing', '../plain', '../outer/nested', '../bare', '../other', '../servers']);
});

// @covers AC.14.1.3
test("each clone's WOW.md at origin/HEAD is compared where it plans on the same Project; one with none, or on another, is read only", () => {
  const root = scratch();
  const p = project(root, ['  example/infra:', '  example/business:', '  example/wow:', '  example/docs:', '  example/site:']);
  const same = (lines: string[]) => front(['project: example/3', 'sprint:', '  length: 1 week', '  starts: Monday', 'roles:', '  developer: dev', ...lines]);
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': same(['repo: example/infra', 'repos:', '  example/events:', '  example/business:', '  example/wow:', '  example/docs:', '  example/site:']) });
  sibling(join(root, 'business'), 'git@github.com:example/business.git', {
    'WOW.md': front(['repo: example/business', 'project: example/3', 'sprint:', '  length: 2 weeks', '  starts: Monday', 'roles:', '  developer: dev other', 'repos:', '  example/events:', '  example/old:']),
  });
  sibling(join(root, 'wow'), 'git@github.com:example/wow.git', { 'WOW.md': front(['repo: example/wow', 'project: example/9']) });
  sibling(join(root, 'docs'), 'git@github.com:example/docs.git');
  sibling(join(root, 'site'), 'git@github.com:example/site.git', { 'WOW.md': same(['repo: example/site']) });
  git(join(root, 'site'), 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  const check = sync(p, '--check');
  assert.equal(check.status, 1);
  assert.doesNotMatch(check.out, /example\/infra's WOW.md/, 'a sibling that agrees is named as differing');
  assert.match(check.out, /^differs {3}example\/business's WOW.md at origin\/HEAD: repos: lacks example\/infra, example\/wow, example\/docs, example\/site; adds example\/old$/m);
  assert.match(check.out, /^differs {3}example\/business's WOW.md at origin\/HEAD: sprint: length: 2 weeks, starts: Monday there, length: 1 week, starts: Monday here$/m);
  assert.match(check.out, /^differs {3}example\/business's WOW.md at origin\/HEAD: roles: developer: dev other there, developer: dev here$/m);
  assert.match(check.out, /^read only example\/wow: not on this one's Project/m);
  assert.match(check.out, /^read only example\/docs: no WOW.md at its origin\/HEAD/m);
  assert.match(check.out, /^unread {4}example\/site's WOW.md: can't be read, \.\.\/site has no origin\/HEAD/m);
});

// @covers AC.14.1.3
test('two WOW.md that name no Project are not compared', () => {
  const root = scratch();
  const p = join(root, 'events');
  mkdirSync(p);
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), front(['repo: example/events', 'repos:', '  example/infra:']));
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'sprint:', '  length: 2 weeks']) });
  const check = sync(p, '--check');
  assert.doesNotMatch(check.out, /^differs/m);
  assert.match(check.out, /^read only example\/infra: not on this one's Project/m);
});

// @covers AC.14.1.4
test("each listed clone is opened to Claude Code by its path, the project's own entries kept; one no longer listed is closed; Codex's users told what to do", () => {
  const root = scratch();
  const p = project(root, ['  example/infra: ../servers', '  example/wow:'], '[claude-code, codex]');
  sibling(join(root, 'servers'), 'git@github.com:example/infra.git');
  sibling(join(root, 'wow'), 'git@github.com:example/wow.git');
  mkdirSync(join(p, '.claude'));
  writeFileSync(join(p, '.claude/settings.json'), JSON.stringify({ permissions: { additionalDirectories: ['../notes'], allow: ['Bash(pnpm test)'] } }));
  const first = sync(p);
  assert.equal(first.status, 0, first.out + first.err);
  assert.match(first.out, /^opened {4}\.claude\/settings\.json: \.\.\/servers, \.\.\/wow$/m);
  assert.match(first.out, /^agents {4}Codex reads \.\.\/servers, \.\.\/wow already; to edit there, start it with --add-dir \.\.\/servers --add-dir \.\.\/wow$/m);
  const settings = JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8'));
  assert.deepEqual(settings.permissions.additionalDirectories, ['../notes', '../servers', '../wow']);
  assert.deepEqual(settings.permissions.allow, ['Bash(pnpm test)']);
  assert.match(readFileSync(join(p, '.wow/version'), 'utf8'), /^opened \.claude\/settings\.json \["\.\.\/servers","\.\.\/wow"\]$/m);
  const check = sync(p, '--check');
  assert.doesNotMatch(check.out, /^behind {4}\.claude\/settings\.json \(the product's/m);
  assert.doesNotMatch(sync(p).out, /^opened/m, 'opened again with nothing changed');

  writeFileSync(join(p, 'WOW.md'), ours(['  example/wow:'], '[claude-code, codex]'));
  assert.match(sync(p, '--check').out, /^behind {4}\.claude\/settings\.json \(the product's other repositories: \.\.\/wow\)$/m);
  assert.match(sync(p).out, /^opened {4}\.claude\/settings\.json: \.\.\/wow, no longer \.\.\/servers$/m);
  assert.deepEqual(JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).permissions.additionalDirectories, ['../notes', '../wow']);

  // The project's own entry, however it's written, stays its own when the list drops it
  writeFileSync(join(p, 'WOW.md'), ours(['  example/wow:', '  example/notes:'], '[claude-code, codex]'));
  sync(p);
  assert.deepEqual(JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).permissions.additionalDirectories, ['../notes', '../wow']);
  writeFileSync(join(p, 'WOW.md'), ours(['  example/wow:'], '[claude-code, codex]'));
  sync(p);
  assert.deepEqual(JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).permissions.additionalDirectories, ['../notes', '../wow']);

  // Settings that don't read for one sync keep the record of what the sync added
  const good = readFileSync(join(p, '.claude/settings.json'), 'utf8');
  writeFileSync(join(p, '.claude/settings.json'), '{ not json');
  sync(p);
  assert.match(readFileSync(join(p, '.wow/version'), 'utf8'), /^opened \.claude\/settings\.json \["\.\.\/wow"\]$/m);
  writeFileSync(join(p, '.claude/settings.json'), good);
  writeFileSync(join(p, 'WOW.md'), ours([], '[claude-code, codex]'));
  sync(p);
  assert.deepEqual(JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).permissions.additionalDirectories, ['../notes']);
});

// @covers AC.14.1.4
test('the list at a path of keys is read and replaced, the key removed where the list is empty, the rest kept', () => {
  const keys = ['permissions', 'additionalDirectories'];
  assert.deepEqual(listAt({}, keys), []);
  assert.deepEqual(listAt({ permissions: { additionalDirectories: ['../a'] } }, keys), ['../a']);
  assert.deepEqual(withList({ permissions: { deny: ['x'] } }, keys, ['../a']), { permissions: { deny: ['x'], additionalDirectories: ['../a'] } });
  assert.deepEqual(withList({ permissions: { deny: ['x'], additionalDirectories: ['../a'] } }, keys, []), { permissions: { deny: ['x'] } });
});

// @covers AC.14.1.1
test("an entry that isn't an owner/name stops the sync before anything is written", () => {
  const root = scratch();
  const p = project(root, ['  infra: ../infra']);
  const result = sync(p);
  assert.equal(result.status, 2);
  assert.match(result.err, /WOW.md's repos: "infra" isn't an owner\/name/);
});

// @covers AC.14.1.5
test("each of Claude Code's deny rules keeping secret files is a bare file name or a home directory's path, which reaches every added directory", () => {
  const settings = JSON.parse(readFileSync(join(wow, 'coding-agents/claude-code/project/.claude/settings.json'), 'utf8'));
  const files = (settings.permissions.deny as string[]).map((rule) => /^(?:Read|Edit)\((.*)\)$/.exec(rule)?.[1]).filter((path): path is string => path !== undefined);
  assert.ok(files.includes('.env'));
  for (const path of files) assert.match(path, /^(!?[^/]+|~\/.+)$/, `${path}: anchored at the project alone, not at the directories added beside it`);
});

// @covers AC.17.1.1
test('the repositories on this Project are this one and each listed one whose WOW.md names the same project:, one a line; a clone that can\'t be read fails it', () => {
  const root = scratch();
  const p = project(root, ['  example/infra:', '  example/wow:', '  example/docs:']);
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'project: example/3']) });
  sibling(join(root, 'wow'), 'git@github.com:example/wow.git', { 'WOW.md': front(['repo: example/wow', 'project: example/9']) });
  sibling(join(root, 'docs'), 'git@github.com:example/docs.git');
  const list = run(p, process.execPath, [join(clone, '.wow/scripts/repos.ts')]);
  assert.equal(list.status, 0, list.err);
  assert.equal(list.out, 'example/events\nexample/infra\n');
  rmSync(join(root, 'docs'), { recursive: true });
  const missing = run(p, process.execPath, [join(clone, '.wow/scripts/repos.ts')]);
  assert.equal(missing.status, 1);
  assert.equal(missing.out, 'example/events\nexample/infra\n');
  assert.match(missing.err, /^example\/docs: can't be read, no clone at \.\.\/docs: .*: whether it's on this Project can't be told$/m);
});

// @covers AC.17.1.1
test('where WOW.md names no Project, the list is this repository alone, its clones not read', () => {
  const root = scratch();
  const p = join(root, 'events');
  mkdirSync(p);
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), front(['repo: example/events', 'repos:', '  example/infra:']));
  const list = run(p, process.execPath, [join(clone, '.wow/scripts/repos.ts')]);
  assert.equal(list.status, 0, list.err);
  assert.equal(list.out, 'example/events\n');
});

// @covers AC.14.1.3 AC.17.1.1
test("a sibling on the same Project whose repos: doesn't read is named as differing, the rest still read, never a stack trace", () => {
  const root = scratch();
  const p = project(root, ['  example/infra:', '  example/site:']);
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'project: example/3', 'repos:', '  - example/events']) });
  sibling(join(root, 'site'), 'git@github.com:example/site.git', { 'WOW.md': front(['repo: example/site', 'project: example/9']) });
  const check = sync(p, '--check');
  assert.equal(check.status, 1);
  assert.doesNotMatch(check.err, /at .*\.ts:\d+/, 'a stack trace');
  assert.match(check.out, /^differs {3}example\/infra's WOW.md at origin\/HEAD doesn't read: WOW.md's repos: write each as owner\/name/m);
  assert.match(check.out, /^read only example\/site: not on this one's Project/m);
  const list = run(p, process.execPath, [join(clone, '.wow/scripts/repos.ts')]);
  assert.equal(list.status, 1);
  assert.match(list.err, /^example\/infra: can't be read, its WOW.md at origin\/HEAD doesn't read: WOW.md's repos:/m);
});

// @covers AC.17.1.1
test('a repository listed in another letter case, this one too, is on the list once', () => {
  const root = scratch();
  const p = project(root, ['  example/infra:', '  Example/Infra: ../infra', '  Example/Events: ../events']);
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'project: example/3']) });
  const list = run(p, process.execPath, [join(clone, '.wow/scripts/repos.ts')]);
  assert.equal(list.status, 0, list.err);
  assert.equal(list.out, 'example/events\nexample/infra\n');
});

test("two project: settings name one Project in any letter case, and none never matches none", () => {
  assert.ok(sameProject('example/3', 'Example/3 '));
  assert.ok(!sameProject('example/3', 'example/4'));
  assert.ok(!sameProject(undefined, undefined));
  assert.ok(!sameProject('', ''));
});
