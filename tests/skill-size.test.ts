/**
 * @userStory Story 32: A skill near its limit is seen before a branch crosses it
 * @covers AC.32.1.1 AC.32.1.2 AC.32.1.3 AC.32.1.4 AC.32.1.5 AC.32.2.1 AC.32.2.2
 */
// check-skills.ts's warning of a skill near its size limit, on made-up repositories: whose skills each
// kind is warned about, and a synced copy measured as its source (#258). Every copy a real sync
// writes is compared with its source in sync.test.ts.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { size } from '../.agents/skills/documentation/check-skills.ts';
import { git, node, scratch, wow } from './helpers.ts';

const SCRIPT = '.agents/skills/documentation/check-skills.ts';
const STAMP = "<!-- Synced from wow@abc1234 by its scripts/sync.ts: don't edit here. A difference goes in WOW.md. -->";
const skillFile = (name: string) => `.agents/skills/${name}/SKILL.md`;
const front = (name: string) => `---\nname: ${name}\ndescription: Made up. Use when testing.\n---\n`;

function put(root: string, file: string, text: string): void {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

/** A skill whose body is exactly so many tokens, in few lines */
const ofTokens = (name: string, tokens: number) => `${front(name)}\n# A\n\n${'x'.repeat(tokens * 4 - 7)}\n`;
/** A skill whose body is exactly so many lines, in few tokens */
const ofLines = (name: string, lines: number) => `${front(name)}\n# A\n${'\n'.repeat(lines - 3)}x\n`;
/** The skills a run's lines name, in order */
const named = (text: string) => text.trim().split('\n').filter(Boolean).map((line) => line.replace(/^warning: /, '').split(':')[0]).sort();

test('a skill over 90 % of a limit is warned about, and the check passes (AC.32.1.1)', () => {
  const p = scratch();
  put(p, skillFile('event-search'), ofTokens('event-search', 4500));
  put(p, skillFile('ticket-pricing'), ofLines('ticket-pricing', 450));
  assert.deepEqual(size(readFileSync(join(p, skillFile('event-search')), 'utf8')), { tokens: 4500, lines: 4 });
  assert.equal(size(readFileSync(join(p, skillFile('ticket-pricing')), 'utf8')).lines, 450);
  let { status, out, err } = node(p, SCRIPT);
  assert.equal(status, 0, err);
  assert.equal(out + err, '', 'at the threshold, not over it');

  put(p, skillFile('event-search'), ofTokens('event-search', 4501));
  put(p, skillFile('ticket-pricing'), ofLines('ticket-pricing', 451));
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 0, err);
  assert.deepEqual(named(err), ['event-search', 'ticket-pricing']);
  assert.ok(err.trim().split('\n').every((line) => line.startsWith('warning: ')), "a warning says it's one");
  assert.match(err, /event-search: .*4501 tokens of 5000.*split/);
  assert.match(err, /ticket-pricing: .*451 lines of 500.*split/);
});

test('a copy measures as its source, for the limit too, and a stamp quoted further down counts (AC.32.1.2)', () => {
  const p = scratch();
  const source = ofTokens('event-search', 5000);
  const copy = source.replace(front('event-search'), `${front('event-search')}\n${STAMP}\n`);
  assert.deepEqual(size(copy), size(source));
  put(p, skillFile('event-search'), copy);
  const { status, err } = node(p, SCRIPT);
  assert.equal(status, 0, err);
  const quoting = `${source}\n${STAMP}\n`;
  assert.equal(size(quoting).lines, size(source).lines + 2);
  assert.ok(size(quoting).tokens > 5000);
});

test("a project is warned about its own skills, one kept from before wow among them (AC.32.1.3)", () => {
  const p = scratch();
  for (const name of ['testing', 'design', 'event-search']) put(p, skillFile(name), ofTokens(name, 4600));
  put(p, 'WOW.md', '# How it works\n\n## Additions\n\n- `event-search`: made up.\n');
  // testing synced; design kept from before wow, listed with no hash
  put(p, '.wow/version', `sync abc123\nfeed  ${skillFile('testing')}\n${skillFile('design')}\n`);
  const { status, err } = node(p, SCRIPT);
  assert.equal(status, 0, err);
  assert.deepEqual(named(err), ['design', 'event-search']);
});

test("wow's own check runs the script, so its warnings are seen there (AC.32.1.1)", () => {
  assert.match(readFileSync(join(wow, 'scripts/check.ts'), 'utf8'), /^ {2}\['Skills', \['node', '\.agents\/skills\/documentation\/check-skills\.ts'\]\],$/m);
});

test("an organisation's wow repository is warned about the skills it owns, the core about all (AC.32.1.4)", () => {
  const p = scratch();
  git(p, 'init', '-q');
  for (const name of ['testing', 'design']) put(p, skillFile(name), ofTokens(name, 4600));
  put(p, 'stack/drupal/drupal-caching/SKILL.md', ofTokens('drupal-caching', 4600));
  git(p, 'add', '-A');
  git(p, 'commit', '-qm', 'core');
  assert.deepEqual(named(node(p, SCRIPT).err), ['design', 'drupal-caching', 'testing'], 'where the core is developed');

  const commit = git(p, 'rev-parse', 'HEAD').trim();
  put(p, skillFile('event-search'), ofTokens('event-search', 4600));
  put(p, 'places/ee/ee-tickets/SKILL.md', ofTokens('ee-tickets', 4600));
  put(p, '.wow/core', `core 1.0.0 ${commit}\nown WOW.md\nown ${dirname(skillFile('design'))}/\n`);
  const { status, err } = node(p, SCRIPT);
  assert.equal(status, 0, err);
  assert.deepEqual(named(err), ['design', 'ee-tickets', 'event-search']);

  put(p, '.wow/core', `core 1.0.0 ${'f'.repeat(40)}\nown ${dirname(skillFile('design'))}/\n`);
  assert.deepEqual(named(node(p, SCRIPT).err), ['design'], "the core's commit isn't in the clone: only what's said to be its own");
  put(p, '.wow/core', 'core: 1.0.0\n');
  assert.equal(node(p, SCRIPT).err, '', "a record core.ts refuses isn't read as none");
});

test('--near lists only the skills over the warning, or says there are none (AC.32.1.5)', () => {
  const p = scratch();
  put(p, skillFile('event-search'), ofTokens('event-search', 4600));
  put(p, skillFile('ticket-pricing'), ofTokens('another-name', 100));
  let { status, out, err } = node(p, SCRIPT, ['--near']);
  assert.equal(status, 0, err);
  assert.deepEqual(named(out), ['event-search']);
  assert.equal(err, '', "another rule's refusal isn't its to say");
  put(p, skillFile('event-search'), ofTokens('event-search', 100));
  ({ status, out } = node(p, SCRIPT, ['--near']));
  assert.equal(status, 0);
  assert.match(out, /^No skill/);
});

/** A file of wow's as one line, whatever its wrapping */
const read = (file: string) => readFileSync(join(wow, file), 'utf8').replace(/\s+/g, ' ');

test("grooming lists the skills near their limit, each with its split's issue (AC.32.2.1)", () => {
  const text = read('.agents/skills/sprint/preparing.md');
  assert.match(text, /\*\*Skills near their limit:\*\*/);
  assert.match(text, /check-skills\.ts --near/);
  assert.match(text, /issue to split it/);
});

test('a branch that would cross a limit trims nothing else to fit (AC.32.2.2)', () => {
  const text = read(skillFile('documentation'));
  assert.match(text, /A branch that would cross a limit doesn't trim other text to fit/);
  assert.match(text, /the split is an issue of its own/);
});
