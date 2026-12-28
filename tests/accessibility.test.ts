// accessibility's criteria.md against the standard's own list, so no criterion at levels A and AA is
// left without a home and a check; SKILL.md saying each rule criteria.md gives it; and
// check-accessibility.ts on a made-up record that passes (tests/fixtures/accessibility/), on copies each
// breaking one rule, and on the template as a project copies it.
/**
 * @userStory Story 12: A page judged by the skill passes WCAG's criteria as the standard states them
 * @covers AC.12.1.1 AC.12.1.2 AC.12.1.3 AC.12.2.6
 */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { check, known, RECORD, today } from '../.agents/skills/accessibility/check-accessibility.ts';
import { VERSION } from '../.agents/skills/accessibility/wcag.ts';
import { readings, RECORD as READ } from '../.wow/scripts/sources.ts';
import { node, scratch, wow } from './helpers.ts';

const SKILL = join(wow, '.agents/skills/accessibility');
const SCRIPT = '.agents/skills/accessibility/check-accessibility.ts';

/**
 * Every success criterion at levels A and AA, by level: Web Content Accessibility Guidelines (WCAG) 2.2,
 * W3C Recommendation of 12 December 2024, https://www.w3.org/TR/2024/REC-WCAG22-20241212/, each number
 * and level listed from the page by a script, 2026-12-13. 31 at A, 24 at AA; 4.1.1 has no level
 * ("Obsolete and removed").
 */
const STANDARD = {
  A: '1.1.1 1.2.1 1.2.2 1.2.3 1.3.1 1.3.2 1.3.3 1.4.1 1.4.2 2.1.1 2.1.2 2.1.4 2.2.1 2.2.2 2.3.1 2.4.1 2.4.2 2.4.3 2.4.4 2.5.1 2.5.2 2.5.3 2.5.4 3.1.1 3.2.1 3.2.2 3.2.6 3.3.1 3.3.2 3.3.7 4.1.2',
  AA: '1.2.4 1.2.5 1.3.4 1.3.5 1.4.3 1.4.4 1.4.5 1.4.10 1.4.11 1.4.12 1.4.13 2.4.5 2.4.6 2.4.7 2.4.11 2.5.7 2.5.8 3.1.2 3.2.3 3.2.4 3.3.3 3.3.4 3.3.8 4.1.3',
};
const REMOVED = '4.1.1';
const HOMES = ['accessibility', 'ux', 'design'];
/** What may check a criterion: criteria.md's own list, under "What checks it" */
const CHECKS = ['scan', 'reflow', 'keyboard', 'language', 'snapshot', 'agent', 'person', 'style page', 'form'];

interface Criterion { number: string; level: string; home: string; checks: string }

/** criteria.md's rows: a criterion's number, its level, where its rule is said and what checks it */
function criteria(): Criterion[] {
  return readFileSync(join(SKILL, 'criteria.md'), 'utf8').split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => /^\d+\.\d+\.\d+ /.test(cells[1] ?? ''))
    .map((cells) => ({ number: cells[1].split(' ')[0], level: cells[2], home: cells[3], checks: cells[4] }));
}
const named = (text: string) => [...text.matchAll(/`([a-z-]+)`/g)].map((m) => m[1]);

test("criteria.md lists the standard's every criterion at A and AA once, at its level, and 4.1.1 as removed", () => {
  const rows = criteria();
  const level = new Map(Object.entries(STANDARD).flatMap(([l, numbers]) => numbers.split(' ').map((n) => [n, l] as const)));
  assert.equal(level.size, 55);
  assert.deepEqual(rows.map((r) => r.number).filter((n, i, all) => all.indexOf(n) !== i), [], 'listed twice');
  assert.deepEqual([...level.keys()].filter((n) => !rows.some((r) => r.number === n)), [], 'missing from criteria.md');
  assert.deepEqual(rows.filter((r) => r.number !== REMOVED && level.get(r.number) !== r.level).map((r) => r.number), [], 'not the standard\'s, or at another level');
  const removed = rows.find((r) => r.number === REMOVED);
  assert.ok(removed && /removed/i.test(removed.level + removed.home + removed.checks), '4.1.1 is named as removed');
});

test('each criterion has a home among the skills and a check from the list', () => {
  for (const r of criteria().filter((row) => row.number !== REMOVED)) {
    const homes = named(r.home);
    assert.ok(homes.length > 0 && homes.every((h) => HOMES.includes(h)), `${r.number}: its rule is in "${r.home}"`);
    const checks = r.checks.split(',').map((c) => c.trim());
    assert.ok(checks.every((c) => CHECKS.includes(c)), `${r.number}: checked by "${r.checks}"`);
  }
});

/** A skill's sections by their headings: each one's text down to the next heading */
function sections(skill: string): Map<string, string> {
  const parts = readFileSync(join(wow, '.agents/skills', skill, 'SKILL.md'), 'utf8').split(/^#+ +(.*)$/m);
  return new Map(parts.slice(1).flatMap((part, i, all) => (i % 2 ? [] : [[part.trim(), all[i + 1]] as const])));
}

test('each section criteria.md names is there; one of this skill says its criterion by number', () => {
  const found = new Map(HOMES.map((skill) => [skill, sections(skill)] as const));
  const own: string[] = [];
  for (const r of criteria().filter((row) => row.number !== REMOVED)) {
    for (const [, skill, section] of r.home.matchAll(/`([a-z-]+)` \(([^)]+)\)/g)) {
      const text = found.get(skill)?.get(section);
      assert.ok(text !== undefined, `${r.number}: ${skill} has no section "${section}"`);
      if (skill !== 'accessibility') continue;
      own.push(r.number);
      assert.match(text, new RegExp(`(?<![\\d.])${r.number.replaceAll('.', '\\.')}(?![\\d.])`), `${r.number} isn't said under "${section}"`);
    }
  }
  assert.ok(own.length >= 35, `${own.length} rules of its own`);
});

test("criteria.md's every criterion is read with the reader, on record on the day its source names; no source of WCAG's carried over", () => {
  const text = readFileSync(join(SKILL, 'criteria.md'), 'utf8');
  const day = /read in wow with the skill's reader \(`wcag\.ts`\) on (\d{4}-\d{2}-\d{2})/.exec(text)?.[1];
  assert.ok(day, "criteria.md's source names the day its criteria were read");
  const read = readings(readFileSync(join(wow, READ), 'utf8')).filter((r) => r.source === 'w3c' && r.version === VERSION && r.read === day);
  assert.deepEqual(criteria().map((r) => r.number).filter((n) => !read.some((r) => r.section === n)), [], `not read on ${day}`);
  assert.doesNotMatch(text, /carried over/i);
  assert.doesNotMatch(sections('accessibility').get('The level') ?? '', /carried over/i);
});

test("2.5.8's rule names its criterion and leaves what it asks to the reader, saying what's the core's own", () => {
  const rule = (sections('accessibility').get('Pointer') ?? '').split(/^- /m).find((bullet) => bullet.includes('2.5.8')) ?? '';
  assert.match(rule, /2\.5\.8 Target Size \(Minimum\)/);
  assert.doesNotMatch(rule, /\b24\b|circle|bounding box|overlap|Spacing|Equivalent|Inline|User Agent|Essential|sentence|line height|slider/i, "the criterion's own wording");
  assert.match(rule, /the core's own/);
});

const TODAY = '2026-12-13';
const fixture = () => readFileSync(join(wow, 'tests/fixtures/accessibility', RECORD), 'utf8');
function refuses(text: string, what: string, today = TODAY) {
  const { errors } = check(text, today);
  assert.ok(errors.some((e) => e.includes(what)), `not refused naming '${what}':\n${errors.join('\n') || '(accepted)'}`);
}

test('the made-up record passes, and its known failures are read as the worked check reads them', () => {
  const { errors, summary } = check(fixture(), TODAY);
  assert.deepEqual(errors, []);
  assert.match(summary, /2 known failures, 1 rule off for a page, a person's last pass 2026-11-30/);
  assert.deepEqual(known(fixture()), {
    failures: [
      { rule: 'contrast', page: '/en/events', state: '', element: '.card > .date', issue: '#41' },
      { rule: 'passage-language', page: '/et/kontakt', state: '', element: 'footer a[lang|=xx]', issue: 'https://example.test/issues/42' },
    ],
    off: [{ rule: 'field-name', page: '/en/programme', issue: '#43' }],
  });
});

test('a known failure: refused without its issue, why or alternative, listed twice, or on no page', () => {
  const row = '| `contrast` | `/en/events` | `.card > .date` | #41 |';
  refuses(fixture().replace(row, row.replace('#41', 'later')), 'the known failure contrast on /en/events has no issue');
  refuses(fixture().replace(/(\| #41 \|)[^|]+\|/, '$1 |'), 'the known failure contrast on /en/events doesn\'t say why');
  refuses(fixture().replace(/(\| #41 \|[^|]+\|)[^|]+\|/, '$1 |'), 'the known failure contrast on /en/events offers no alternative');
  refuses(fixture().replace(/^(\| `contrast`.*)$/m, '$1\n$1'), 'the known failure contrast on /en/events, .card > .date is listed twice');
  refuses(fixture().replace(row, row.replace('`/en/events`', 'the events page')), 'names no page by its path');
  refuses(fixture().replace(row, row.replace('`.card > .date`', '')), 'names no element');
  refuses(fixture().replace(row, row.replace('#41', 'none yet, see the colour #333')), 'the known failure contrast on /en/events has no issue');
});

test("a known failure's State, an optional column: read, and part of what's listed twice", () => {
  const withState = fixture().replace('| Rule | Page | Element |', '| Rule | Page | State | Element |')
    .replace(/(\| Rule \| Page \| State .*\n)\| --- /, '$1| --- | --- ')
    .replace('| `contrast` | `/en/events` |', '| `contrast` | `/en/events` | the filter dialog open |')
    .replace('| `passage-language` | `/et/kontakt` |', '| `passage-language` | `/et/kontakt` | |');
  assert.deepEqual(check(withState, TODAY).errors, []);
  assert.deepEqual(known(withState).failures.map((f) => f.state), ['the filter dialog open', '']);
  const both = withState.replace(/^(\| `contrast`.*)$/m, (row) => `${row}\n${row.replace('the filter dialog open', '')}`);
  assert.deepEqual(check(both, TODAY).errors, [], 'the same element in a state and on the page as loaded');
  refuses(withState.replace(/^(\| `contrast`.*)$/m, '$1\n$1'), 'the known failure contrast on /en/events with the filter dialog open, .card > .date is listed twice');
});

test('a rule off: for one page with its issue and why, never for a whole site', () => {
  const row = '| `field-name` | `/en/programme` | #43 |';
  refuses(fixture().replace(row, row.replace('`/en/programme`', '`/*`')), 'the rule field-name is off for more than one page');
  refuses(fixture().replace(row, row.replace('`/en/programme`', 'every page')), 'the rule field-name is off for more than one page');
  for (const pages of ['/en/a,/en/b', '/en/events/:id', '/.+']) refuses(fixture().replace(row, row.replace('/en/programme', pages)), 'the rule field-name is off for more than one page');
  refuses(fixture().replace(/^(\| `field-name`.*)$/m, '$1\n$1'), 'the rule field-name off on /en/programme is listed twice');
  refuses(fixture().replace(row, row.replace('#43', '')), 'the rule field-name off on /en/programme has no issue');
  refuses(fixture().replace(/(\| #43 \|)[^|]+\|/, '$1 |'), 'the rule field-name off on /en/programme doesn\'t say why');
});

test("a person's pass: refused older than a year, in the future, or without its browser and screen reader", () => {
  assert.deepEqual(check(fixture(), '2027-11-30').errors, [], 'a year to the day');
  refuses(fixture(), "a person's last pass was 2026-11-30, over a year ago", '2027-12-01');
  refuses(fixture(), 'is a day after today', '2026-11-01');
  refuses(fixture().replace('Firefox with NVDA', ''), "the person's reading of 2026-11-30 names no browser and screen reader");
  refuses(fixture().replace('| 2026-11-30 |', '| 30 November |'), 'a reading has no day');
  refuses(fixture().replace('Buying a ticket, in English and Estonian', ''), "the person's reading of 2026-11-30 doesn't say which journeys");
  refuses(fixture().replace('| person | @mari', '| a tester | @mari'), 'is neither an agent\'s nor a person\'s');
  refuses(fixture().replace(/(\| agent \|[^|]+\|[^|]+\|[^|]+\|)[^|]+\|/, '$1 |'), "the agent's reading of 2026-12-10 doesn't say what was found");
});

test("no pass by a person yet: accepted until the day the first is due, refused after it or with no day", () => {
  const none = fixture().replace(/^\| 2026-11-30 \| person .*\n/m, '');
  assert.deepEqual(check(none, '2027-03-01').errors, [], 'on the day it is due');
  assert.match(check(none, TODAY).summary, /a person's first pass due 2027-03-01/);
  refuses(none, "a person's first pass was due 2027-03-01", '2027-03-02');
  refuses(none.replace('2027-03-01', 'YYYY-MM-DD'), "no person's pass, and no day the first is due");
  refuses(none.replace(/^(\*\*A person's first pass is due:\*\* 2027-03-01)$/m, '<!-- $1 -->'), "no person's pass, and no day the first is due");
  assert.deepEqual(check(fixture().replace('2027-03-01', 'YYYY-MM-DD'), TODAY).errors, [], 'the day no longer asked once a person has read');
});

test('the record names the level, and keeps its three tables with their columns', () => {
  refuses(fixture().replace(/^\*\*Aims at:\*\*.*$/m, ''), "doesn't say the level it aims at");
  refuses(fixture().replace('## Known failures', '## Failures'), 'no table under "Known failures"');
  refuses(fixture().replace('| Rule | Page | Element | Issue |', '| Rule | Where | Element | Issue |'), 'the table under "Known failures" has no column "Page"');
});

test('a record with Windows line endings, a heading at another level or a second table in a section is read the same', () => {
  assert.deepEqual(check(fixture().replaceAll('\n', '\r\n'), TODAY).errors, []);
  assert.equal(known(fixture().replaceAll('\n', '\r\n')).failures.length, 2);
  const second = fixture().replace('## Rules off', 'Fixed since:\n\n| Rule | Page |\n| --- | --- |\n| `contrast` | every page |\n\n## Rules off');
  assert.deepEqual(check(second, TODAY).errors, []);
  assert.equal(known(second).failures.length, 2);
  assert.equal(known(fixture().replace('## Known failures', '# Known failures')).failures.length, 2, 'a heading at another level');
});

test('rows in a comment or a code block are examples, not the record', () => {
  const text = fixture().replace('## Known failures', '## Known failures\n\n<!-- | `x` | `/` | `a` | none | | | -->\n\n```markdown\n| `y` | `/` | `b` | none | | |\n```');
  assert.deepEqual(check(text, TODAY).errors, []);
  assert.equal(known(text).failures.length, 2);
});

test('the template, as a project copies it: refused only for the day it leaves to fill in', () => {
  const template = readFileSync(join(SKILL, 'record-template.md'), 'utf8');
  const block = /```markdown\n([\s\S]*?)\n```/.exec(template)![1];
  assert.deepEqual(check(block, TODAY).errors, [`${RECORD}: no person's pass, and no day the first is due: write it after "A person's first pass is due:", as YYYY-MM-DD`]);
  assert.deepEqual(check(block.replace('YYYY-MM-DD', '2027-03-01'), TODAY).errors, []);
  assert.deepEqual(known(block), { failures: [], off: [] });
});

test('run from a project\'s root: its record checked, a missing one refused', () => {
  const p = scratch();
  let { status, err } = node(p, SCRIPT);
  assert.equal(status, 1);
  assert.match(err, /docs\/accessibility\.md: no record: start it from/);
  mkdirSync(join(p, 'docs'));
  writeFileSync(join(p, RECORD), fixture().replace('2026-11-30', today()));
  const passed = node(p, SCRIPT);
  assert.equal(passed.status, 0, passed.err);
  assert.match(passed.out, /^Accessibility's record holds: 2 known failures/);
  writeFileSync(join(p, RECORD), fixture().replace('| #41 |', '| |'));
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 1);
  assert.match(err, /docs\/accessibility\.md:\d+: the known failure contrast on \/en\/events has no issue/);
});
