/**
 * @userStory Story 31: Rules said twice are found and decided before each retro
 */
// scripts/skills-overlap.ts short of its models: the paragraphs it reads, the pairs it compares (in wow,
// and in a made-up project, its own skills beside its copies of wow's), --since and --beside's groups. Which pairs the
// models list is set by --eval, on the machine; never here.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { beside, changedSince, pairs, paragraphs, read } from '../scripts/skills-overlap.ts';
import { synced, technologies } from '../scripts/sync.ts';
import { edit, git, node, scratch, wow } from './helpers.ts';

const RULE = 'Every page has an end-to-end test at a phone width, checking nothing is wider than the screen.';
const OTHER = 'Money is stored as an integer number of cents, never as a floating-point number of euros.';

/** A SKILL.md with its front matter, a heading and the paragraphs given */
const skill = (name: string, ...body: string[]) => `---\nname: ${name}\ndescription: Made up.\n---\n\n# ${name}\n\n${body.join('\n\n')}\n`;

function project(): string {
  const p = scratch();
  const write = (name: string, text: string) => {
    mkdirSync(join(p, '.agents/skills', name), { recursive: true });
    writeFileSync(join(p, '.agents/skills', name, 'SKILL.md'), text);
  };
  write('testing', skill('testing', '<!-- Synced from wow@abc1234 by its scripts/sync.ts -->', RULE));
  // Stamped as copies were before the stamp stopped naming a repository (digib/wow#139): still wow's
  write('ux', skill('ux', '<!-- Synced from digib/wow@abc1234 by its scripts/sync.ts -->', RULE));
  write('event-search-testing', skill('event-search-testing', `- ${RULE}\n  And a second line, which a later change removes.`));
  write('event-search-money', skill('event-search-money', OTHER));
  git(p, 'init', '-q');
  git(p, 'add', '.');
  git(p, 'commit', '-qm', 'skills');
  return p;
}

// @covers AC.31.1.1
test('paragraphs: list items apart, lines joined, numbered from the file; not front matter, code, headings, comments or short ones', () => {
  const text = skill('testing', '<!-- a stamp, long enough to be a paragraph if it were read as one -->', RULE,
    `- ${OTHER}\n  wrapped onto a second line.\n1. ${RULE}`, '```bash\nnode scripts/a-command-long-enough-to-count-if-code-were-read.ts\n```', 'Too short to hold a rule.');
  assert.deepEqual(paragraphs(text), [
    { line: 10, end: 10, text: RULE },
    { line: 12, end: 13, text: `- ${OTHER} wrapped onto a second line.` },
    { line: 14, end: 14, text: `1. ${RULE}` },
  ]);
});

// @covers AC.31.1.1
test("tables: each row a paragraph at its own line, the header's cells in front of its own; not the header, the separator or a short row", () => {
  const table = [
    'Each kind of data and how long it is kept:',
    '',
    '| What | Basis | Kept |',
    '| :--- | ----- | ---: |',
    "| An order's buyer details, their name and address | Contract | 7 years, the accounting act's |",
    '| A newsletter subscriber\'s email address \\| alone | Consent | Until they unsubscribe from it |',
    '| A visit | None | — |',
  ].join('\n');
  assert.deepEqual(paragraphs(skill('privacy', table, RULE)), [
    { line: 12, end: 12, text: "What: An order's buyer details, their name and address. Basis: Contract. Kept: 7 years, the accounting act's" },
    { line: 13, end: 13, text: "What: A newsletter subscriber's email address \\| alone. Basis: Consent. Kept: Until they unsubscribe from it" },
    { line: 16, end: 16, text: RULE },
  ]);
  assert.deepEqual(paragraphs(skill('privacy', `${RULE}\n| A row | with no separator under it, so no table |`)).map((p) => p.text),
    [`${RULE} | A row | with no separator under it, so no table |`], "a | line with no separator under it: the paragraph's text, as GitHub shows it");
});

// @covers AC.31.1.2
test("wow's skills: the shared paragraphs left out (the opening, the own skill's, a project's own skill's), every skill read", () => {
  const all = read(wow, false);
  assert.ok(all.every((p) => p.wows));
  assert.ok(all.some((p) => p.skill === 'testing') && all.some((p) => p.skill === 'ux'));
  for (const folder of ['stack/', 'places/']) assert.ok(all.some((p) => p.file.startsWith(folder)), `${folder}'s skills are read`);
  assert.deepEqual(all.filter((p) => !p.file.endsWith('/SKILL.md')), [], 'only each SKILL.md, until digib/wow-core#289 reads the files beside');
  for (const start of ["**The project's `WOW.md` first.**", 'A skill `WOW.md` skips', "**The project's own "]) {
    assert.deepEqual(all.filter((p) => p.text.startsWith(start)), [], start);
  }
  const template = readFileSync(join(wow, '.agents/skills/documentation/skill-template.md'), 'utf8');
  const own = /```markdown\n([\s\S]*?)\n```/.exec(template)![1]!.replaceAll('{project}', 'event-search').replaceAll('{area}', 'testing');
  assert.ok(paragraphs(own).every((p) => !p.text.startsWith("**Beside wow's")), "the own skill's opening");
});

// @covers AC.31.1.2
test("a project: its own beside each other and beside its copies of wow's, never two copies; same skill never", () => {
  const all = read(project(), true);
  assert.deepEqual(all.map((p) => [p.skill, p.wows]), [['event-search-money', false], ['event-search-testing', false], ['testing', true], ['ux', true]]);
  const compared = pairs(all, true).map(([a, b]) => `${a.skill} · ${b.skill}`);
  assert.deepEqual(compared, ['event-search-money · event-search-testing', 'event-search-money · testing', 'event-search-money · ux',
    'event-search-testing · testing', 'event-search-testing · ux']);
  assert.equal(pairs(all, false).length, 6, "in wow, every two skills' paragraphs");
  const twice = [...all, { ...all[0]!, line: 99, end: 99, text: OTHER.toUpperCase() }];
  assert.equal(pairs(twice, false).length, 9, 'a second paragraph of one skill pairs with the three other skills, never with its own');
});

// @covers AC.31.1.3
test('--since: only pairs with a paragraph changed after the ref, a new skill whole; a removal changes its paragraph', () => {
  const p = project();
  const since = () => {
    const changed = changedSince(p, 'HEAD');
    return pairs(read(p, true), true).filter(([a, b]) => changed(a) || changed(b)).map(([a, b]) => `${a.skill} · ${b.skill}`);
  };
  assert.deepEqual(since(), [], 'nothing changed');
  edit(join(p, '.agents/skills/event-search-money/SKILL.md'), (t) => t.replace('never as', 'not as'));
  assert.deepEqual(since(), ['event-search-money · event-search-testing', 'event-search-money · testing', 'event-search-money · ux']);
  git(p, 'commit', '-qam', 'money');
  mkdirSync(join(p, '.agents/skills/event-search-places'));
  writeFileSync(join(p, '.agents/skills/event-search-places/SKILL.md'), skill('event-search-places', 'A place keeps its own time zone, and every time shown there is in it.'));
  assert.equal(since().filter((pair) => pair.includes('event-search-places')).length, 4, 'untracked, whole');
  git(p, 'add', '.');
  git(p, 'commit', '-qm', 'places');
  edit(join(p, '.agents/skills/event-search-testing/SKILL.md'), (t) => t.replace(/\n {2}And a second line.*/, ''));
  assert.equal(since().length, 4);
  assert.ok(since().every((pair) => pair.includes('event-search-testing')));
});

test('--beside: matched both ways, each the closest of one side and over the cut; the rest alone, beside its closest', () => {
  // The project's 0 is wow's 0; its 1 is close to wow's 1 and 2 (one rule wow split in two); its 2 has no match;
  // wow's 3 has none, and its closest is under the cut
  const { matched, mine, theirs } = beside([
    [3.1, -2.0, -2.5, -4.0],
    [-1.5, 1.2, 0.8, -3.0],
    [-3.0, -2.2, -2.8, -0.5],
  ], 4);
  assert.deepEqual(matched, [{ mine: 0, theirs: 0, score: 3.1 }, { mine: 1, theirs: 1, score: 1.2 }, { mine: 1, theirs: 2, score: 0.8 }]);
  assert.deepEqual(mine, [{ at: 2, closest: 3, score: -0.5 }]);
  assert.deepEqual(theirs, [{ at: 3, closest: 2, score: -0.5 }]);
  assert.deepEqual(beside([], 2).theirs.map((t) => t.closest), [-1, -1], 'an empty project skill: all of wow alone');
  assert.deepEqual(beside([[], []], 0).mine.map((t) => t.at), [0, 1], 'an empty wow skill: all of the project alone');
});

test("wow's own: neither it nor its pairs synced, whatever the stack", () => {
  const files = [...synced(technologies()).keys()];
  assert.deepEqual(files.filter((f) => f.includes('skills-overlap')), []);
});

// @covers AC.31.1.3
test('--since with nothing changed after the ref: said, before the models are loaded', () => {
  const unchanged = node(wow, 'scripts/skills-overlap.ts', [project(), '--since', 'HEAD']);
  assert.equal(unchanged.status, 0, unchanged.err);
  assert.equal(unchanged.out.trim(), 'No pairs to compare with a paragraph changed since HEAD.');
});

// @covers AC.31.1.4
test("usage: a folder that isn't there, --since without its ref or with one git doesn't know, --beside without two files there, refused", () => {
  assert.equal(node(wow, 'scripts/skills-overlap.ts', ['../no-such-project']).status, 2);
  assert.equal(node(wow, 'scripts/skills-overlap.ts', ['--since']).status, 2);
  const unknown = node(wow, 'scripts/skills-overlap.ts', [project(), '--since', 'no-such-ref']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.err, /--since no-such-ref: not a commit git knows/);
  const testing = join(wow, '.agents/skills/testing/SKILL.md');
  for (const args of [[testing], [testing, 'no-such-skill.md'], [testing, testing, testing], [testing, testing, '--since', 'HEAD']]) {
    assert.equal(node(wow, 'scripts/skills-overlap.ts', ['--beside', ...args]).status, 2, args.join(' '));
  }
});
