/**
 * @userStory Story 33: A skill over a limit is refused at the commit
 * @covers AC.33.1.1 AC.33.1.2 AC.33.1.3 AC.33.1.4 AC.33.1.5 AC.33.2.1 AC.33.2.2
 */
// documentation's gate (its gate.ts) through the check's runner, on made-up repositories: the skills a
// commit or a branch touches are held to check-skills.ts's rules (#103). The rules themselves are
// skills.test.ts's.
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { git, node, scratch, wow } from './helpers.ts';

const GATE = '.agents/skills/documentation/gate.ts';
const folder = (name: string) => `.agents/skills/${name}`;
const skillFile = (name: string) => `${folder(name)}/SKILL.md`;
const skill = (name: string, description = 'Made up. Use when testing.', body = '') => `---\nname: ${name}\ndescription: ${description}\n---\n\n# A\n${body}`;
const LONG = 'x'.repeat(1060);

function put(root: string, file: string, text: string): void {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

/** A repository on a branch of its own that takes `documentation`, with one skill, event-search, linking
 * to a file beside it */
function repository(front = 'check: "true"'): string {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  put(dir, GATE, `export { default } from ${JSON.stringify(join(wow, GATE))};\n`);
  put(dir, 'WOW.md', `---\n${front}\n---\n\n## Additions\n\n- \`event-search\`: made up.\n`);
  put(dir, skillFile('event-search'), skill('event-search', undefined, '\nRead [dates](references/dates.md).\n'));
  put(dir, `${folder('event-search')}/references/dates.md`, '# Dates\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'start');
  git(dir, 'switch', '-qc', 'GH-1-search');
  return dir;
}
/** The pre-commit hook's command, given the files lefthook gives it: those staged but a deletion */
const commit = (dir: string, env: NodeJS.ProcessEnv = {}) => node(dir, '.wow/scripts/check.ts',
  ['--commit', ...git(dir, 'diff', '--cached', '--name-only', '--diff-filter=d').split('\n').filter(Boolean)], undefined, env);
const check = (dir: string) => node(dir, '.wow/scripts/check.ts');

test('a commit is refused over a limit, naming the skill, the rule and that it reads what is staged (AC.33.1.1)', () => {
  const dir = repository();
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing', LONG));
  put(dir, 'notes.md', 'A note.\n');
  git(dir, 'add', 'notes.md');
  assert.equal(commit(dir).status, 0, "a skill that isn't staged isn't read");
  git(dir, 'add', '-A');
  const { status, err } = commit(dir);
  assert.equal(status, 1);
  assert.match(err, /✗ ticket-pricing, as staged: description is 1060 characters, over 1024 \(`documentation`'s gate\)/);
  assert.doesNotMatch(err, /event-search/);

  git(dir, 'commit', '-qm', 'over');
  put(dir, 'notes.md', 'Another note.\n');
  git(dir, 'add', 'notes.md');
  assert.equal(commit(dir).status, 0, "a commit that doesn't touch the skill passes");
});

test('the skill is read as staged, whatever the working directory has, and nothing is left behind (AC.33.1.2)', () => {
  const dir = repository();
  const temp = scratch();
  put(dir, skillFile('event-search'), skill('event-search', LONG));
  git(dir, 'add', '-A');
  put(dir, skillFile('event-search'), skill('event-search'));
  assert.match(commit(dir, { TMPDIR: temp }).err, /event-search, as staged: description is 1060/, "a fix that isn't staged");
  git(dir, 'add', '-A');
  put(dir, skillFile('event-search'), skill('event-search', LONG));
  const passed = commit(dir, { TMPDIR: temp });
  assert.doesNotMatch(passed.err, /1060/, "a break that isn't staged");
  assert.deepEqual(readdirSync(temp), []);

  // A file never added: there in the working directory, not in the commit
  put(dir, skillFile('event-search'), skill('event-search', undefined, '\n[Dates](references/dates.md), [places](references/places.md).\n'));
  git(dir, 'add', '-A');
  put(dir, `${folder('event-search')}/references/places.md`, '# Places\n');
  assert.match(commit(dir).err, /event-search, as staged: SKILL\.md links to references\/places\.md, which isn't there/);
});

test('a file beside SKILL.md is enough, its name in any letters (AC.33.1.3)', () => {
  const dir = repository();
  put(dir, `${folder('event-search')}/references/õhtud.md`, '# Evenings\n');
  git(dir, 'add', '-A');
  assert.match(commit(dir).err, /event-search, as staged: references\/õhtud\.md isn't named in SKILL\.md/);

  git(dir, 'reset', '-q', '--hard');
  git(dir, 'rm', '-q', `${folder('event-search')}/references/dates.md`);
  put(dir, 'notes.md', 'A note.\n');
  git(dir, 'add', 'notes.md');
  assert.match(commit(dir).err, /links to references\/dates\.md, which isn't there/, 'a linked file deleted');
});

test("a skill deleted isn't asked, and a renamed one is asked by its new name (AC.33.1.3)", () => {
  const dir = repository();
  git(dir, 'rm', '-qr', folder('event-search'));
  assert.equal(commit(dir).status, 0);

  git(dir, 'reset', '-q', '--hard');
  git(dir, 'mv', folder('event-search'), folder('event-finder'));
  const { err } = commit(dir);
  assert.match(err, /event-finder, as staged: name "event-search" isn't its folder's, event-finder/);
  assert.doesNotMatch(err, /event-search, as staged/);
});

test("a linked file moved to another skill is read for the skill that lost it, at the commit and on the branch (AC.33.1.3)", () => {
  const dir = repository();
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing', undefined, '\nRead [dates](references/dates.md).\n'));
  put(dir, `${folder('ticket-pricing')}/references/.gitkeep`, '');
  git(dir, 'add', '-A');
  git(dir, 'mv', `${folder('event-search')}/references/dates.md`, `${folder('ticket-pricing')}/references/dates.md`);
  for (const { err } of [commit(dir), check(dir)]) {
    assert.match(err, /event-search.*links to references\/dates\.md, which isn't there/);
    assert.doesNotMatch(err, /ticket-pricing/);
  }
});

test("a file only marked to be added isn't the commit's (AC.33.1.2)", () => {
  const dir = repository();
  put(dir, skillFile('event-search'), skill('event-search', undefined, '\n[Dates](references/dates.md), [places](references/places.md).\n'));
  git(dir, 'add', '-A');
  put(dir, `${folder('event-search')}/references/places.md`, '# Places\n');
  git(dir, 'add', '-N', '.');
  assert.match(commit(dir).err, /links to references\/places\.md, which isn't there/);
});

test("a merge isn't refused for a skill only main changed, and is for one both did (AC.33.1.1)", () => {
  const dir = repository();
  git(dir, 'switch', '-q', 'main');
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing', LONG));
  put(dir, `${folder('event-search')}/references/places.md`, '# Places\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', "another's");
  git(dir, 'switch', '-q', 'GH-1-search');
  put(dir, 'notes.md', 'A note.\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'mine');
  git(dir, 'merge', '-q', '--no-commit', 'main');
  const theirs = commit(dir);
  assert.equal(theirs.status, 0, theirs.err);

  git(dir, 'merge', '--abort');
  put(dir, skillFile('event-search'), skill('event-search', 'Mine. Use when testing.', '\nRead [dates](references/dates.md).\n'));
  git(dir, 'commit', '-qam', 'mine too');
  git(dir, 'merge', '-q', '--no-commit', 'main');
  const both = commit(dir);
  assert.match(both.err, /event-search, as staged: references\/places\.md isn't named/);
  assert.doesNotMatch(both.err, /ticket-pricing/);
});

test("a project's own skill is refused until its Additions line is staged (AC.33.1.4)", () => {
  const dir = repository();
  put(dir, '.wow/version', 'sync abc123\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'synced');
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing'));
  git(dir, 'add', '-A');
  put(dir, 'WOW.md', '---\ncheck: "true"\n---\n\n## Additions\n\n- `event-search`: made up.\n- `ticket-pricing`: made up.\n');
  const refused = commit(dir);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /ticket-pricing, as staged: isn't wow's, and isn't in `WOW\.md`'s Additions/);
  git(dir, 'add', 'WOW.md');
  const passed = commit(dir);
  assert.equal(passed.status, 0, passed.err);
});

test("wow's copies are the whole check's; one kept from before wow is the project's (AC.33.1.5)", () => {
  const dir = repository();
  for (const name of ['testing', 'design']) put(dir, skillFile(name), skill(name, LONG));
  put(dir, '.wow/version', `sync abc123\nfeed  ${skillFile('testing')}\n${skillFile('design')}\n`);
  git(dir, 'add', '-A');
  for (const { status, err } of [commit(dir), check(dir)]) {
    assert.equal(status, 1);
    assert.match(err, /design.*: description is 1060/);
    assert.doesNotMatch(err, /testing/);
  }
});

test('the branch is held to the same, a commit that only deletes a file included (AC.33.2.1)', () => {
  const dir = repository();
  let { status, err } = check(dir);
  assert.equal(status, 0, err);
  git(dir, 'rm', '-q', `${folder('event-search')}/references/dates.md`);
  git(dir, 'commit', '-qm', 'no dates');
  ({ status, err } = check(dir));
  assert.equal(status, 1);
  assert.match(err, /✗ event-search: SKILL\.md links to references\/dates\.md, which isn't there \(`documentation`'s gate\)/);

  git(dir, 'reset', '-q', '--hard', 'main');
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing', LONG));
  assert.match(check(dir).err, /✗ ticket-pricing: description is 1060/, 'one not committed yet');

  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'over');
  git(dir, 'branch', '-f', 'main');
  ({ status, err } = check(dir));
  assert.equal(status, 0, `what main has already isn't the branch's: ${err}`);
  rmSync(join(dir, folder('ticket-pricing')), { recursive: true });
  ({ status, err } = check(dir));
  assert.equal(status, 0, `a skill the branch deletes isn't asked: ${err}`);
});

test('no warning near a limit, and nothing where documentation is skipped (AC.33.2.2)', () => {
  const dir = repository();
  put(dir, skillFile('ticket-pricing'), skill('ticket-pricing', undefined, 'x'.repeat(4700 * 4)));
  git(dir, 'add', '-A');
  const near = commit(dir);
  assert.equal(near.status, 0, near.err);
  assert.equal(near.err, '');

  const skipping = repository('check: "true"\nskip:\n  - .agents/skills/documentation/');
  put(skipping, skillFile('ticket-pricing'), skill('ticket-pricing', LONG));
  git(skipping, 'add', '-A');
  assert.equal(commit(skipping).status, 0);
  assert.equal(check(skipping).status, 0);
});
