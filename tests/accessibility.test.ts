// accessibility's criteria.md against the standard's own list, so no criterion at levels A and AA is
// left without a check or a source; what the core adds beside a criterion, in accessibility, ux and
// design, where criteria.md says and restating none of it; and
// check-accessibility.ts on a made-up record that passes (tests/fixtures/accessibility/), on copies each
// breaking one rule, and on the template as a project copies it.
/**
 * @userStory Story 12: A page judged by the skill passes WCAG's criteria as the standard states them
 * @covers AC.12.1.1 AC.12.1.2 AC.12.1.3 AC.12.1.4 AC.12.1.5 AC.12.1.6 AC.12.1.7 AC.12.2.6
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
const SKILLS = ['accessibility', 'ux', 'design'];
/** What may check a criterion: criteria.md's own list, under "What checks it" */
const CHECKS = ['scan', 'reflow', 'keyboard', 'language', 'snapshot', 'agent', 'person', 'style page', 'form'];

interface Criterion { number: string; name: string; level: string; checks: string; adds: string; source: string }

/** criteria.md's rows: a criterion's number and name, its level, what checks it, where the core adds to
 * it and its source */
function criteria(): Criterion[] {
  return readFileSync(join(SKILL, 'criteria.md'), 'utf8').split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => /^\d+\.\d+\.\d+ /.test(cells[1] ?? ''))
    .map((cells) => ({ number: cells[1].split(' ')[0], name: cells[1].replace(/^\S+ /, ''), level: cells[2], checks: cells[3], adds: cells[4], source: cells[5] ?? '' }));
}
/** Where the core adds to a criterion: each skill and section criteria.md names */
const additions = (r: Criterion) => [...r.adds.matchAll(/`([a-z-]+)` \(([^)]+)\)/g)].map((m) => ({ skill: m[1], section: m[2] }));

test("criteria.md lists the standard's every criterion at A and AA once, at its level, and 4.1.1 as removed", () => {
  const rows = criteria();
  const level = new Map(Object.entries(STANDARD).flatMap(([l, numbers]) => numbers.split(' ').map((n) => [n, l] as const)));
  assert.equal(level.size, 55);
  assert.deepEqual(rows.map((r) => r.number).filter((n, i, all) => all.indexOf(n) !== i), [], 'listed twice');
  assert.deepEqual([...level.keys()].filter((n) => !rows.some((r) => r.number === n)), [], 'missing from criteria.md');
  assert.deepEqual(rows.filter((r) => r.number !== REMOVED && level.get(r.number) !== r.level).map((r) => r.number), [], 'not the standard\'s, or at another level');
  const removed = rows.find((r) => r.number === REMOVED);
  assert.ok(removed && /removed/i.test(removed.level), '4.1.1 is named as removed');
});

test('each criterion has a check from the list, and the core adds to it in one of the skills or nowhere', () => {
  for (const r of criteria().filter((row) => row.number !== REMOVED)) {
    const checks = r.checks.split(',').map((c) => c.trim());
    assert.ok(checks.every((c) => CHECKS.includes(c)), `${r.number}: checked by "${r.checks}"`);
    assert.ok(r.adds === 'none' || (additions(r).length > 0 && additions(r).every((a) => SKILLS.includes(a.skill))), `${r.number}: the core adds "${r.adds}"`);
  }
});

/** A skill's sections by their headings: each one's text down to the next heading */
function sections(skill: string): Map<string, string> {
  const parts = readFileSync(join(wow, '.agents/skills', skill, 'SKILL.md'), 'utf8').split(/^#+ +(.*)$/m);
  return new Map(parts.slice(1).flatMap((part, i, all) => (i % 2 ? [] : [[part.trim(), all[i + 1]] as const])));
}

test("criteria.md's every criterion carries its source, read with the reader and on record on its day; none carried over", () => {
  const text = readFileSync(join(SKILL, 'criteria.md'), 'utf8');
  const read = readings(readFileSync(join(wow, READ), 'utf8')).filter((r) => r.source === 'w3c' && r.version === VERSION);
  for (const r of criteria()) {
    const [, day, url] = /^read (\d{4}-\d{2}-\d{2}), <(https:\/\/www\.w3\.org\/TR\/2024\/REC-WCAG22-20241212\/#[\w-]+)>$/.exec(r.source) ?? [];
    assert.ok(day, `${r.number}: its source is "read <day>, <the dated address at the criterion>", not "${r.source}"`);
    assert.ok(read.some((x) => x.section === r.number && x.url === url && x.read === day), `${r.number}: no reading of ${url} on ${day}`);
  }
  assert.doesNotMatch(text, /carried over/i);
  assert.doesNotMatch(sections('accessibility').get('The level') ?? '', /carried over/i);
});

/** Where each skill says what the core adds beside WCAG's criteria: the sections held to naming them
 * and to restating none */
const RULES = {
  accessibility: ['What the core adds'],
  ux: ['The interface for people'],
  design: ["What's seen of accessibility", 'Icons, images and the logo'],
};
const rules = () => Object.entries(RULES).flatMap(([skill, names]) => names.map((name) => [`${skill} (${name})`, sections(skill).get(name) ?? ''] as const));
/** accessibility's additions: the criterion each bullet is beside, and its text */
const beside = () => (sections('accessibility').get('What the core adds') ?? '').split(/^- /m).slice(1)
  .map((bullet) => ({ number: /^\*\*Beside (\d+\.\d+\.\d+) /.exec(bullet)?.[1] ?? '', text: bullet.replace(/\s+/g, ' ') }));

test('each addition is where criteria.md says, naming its criterion by number and name as the standard words them', () => {
  const all = criteria().filter((row) => row.number !== REMOVED);
  for (const r of all) {
    for (const { skill, section } of additions(r)) {
      const text = sections(skill).get(section);
      assert.ok(text !== undefined, `${r.number}: ${skill} has no section "${section}"`);
      assert.ok(text.replace(/\s+/g, ' ').includes(`${r.number} ${r.name}`), `${skill} (${section}) doesn't name ${r.number} ${r.name}`);
    }
  }
  for (const [where, raw] of rules()) {
    const text = raw.replace(/\s+/g, ' ');
    for (const [, number] of text.matchAll(/(?<![\d.])(\d\.\d\.\d+)(?![\d.])/g)) {
      const r = all.find((row) => row.number === number);
      assert.ok(r, `${where} names ${number}, no criterion at A or AA`);
      assert.ok(text.includes(`${number} ${r.name}`), `${where} names ${number} without its name, ${r.name}`);
      assert.ok(additions(r).some((a) => where === `${a.skill} (${a.section})`), `${where} names ${number}, which criteria.md gives no addition there`);
    }
  }
});

test("accessibility's additions are each beside one criterion, and are the ones criteria.md gives it", () => {
  const given = criteria().filter((r) => additions(r).some((a) => a.skill === 'accessibility')).map((r) => r.number).sort();
  const said = beside();
  assert.deepEqual(said.filter((b) => !b.number).map((b) => b.text), [], 'a bullet beside no criterion');
  assert.deepEqual(said.map((b) => b.number).sort(), given);
});

/** The criteria's own measures, as their text words them: a rule naming one restates its criterion.
 * Only what the core adds is held to it: a check's description (reflow at 320 CSS px) names what it
 * measures */
const MEASURES = /\b(?:3|three|5|five|20|twenty) seconds\b|\b(?:three|ten|2|two) times\b|\b(?:4\.5|3):1\b|\b(?:200|400) ?(?:%|percent)|\b(?:256|320|1024|1280) ?CSS\b|(?<![\d.])(?:1\.5|0\.12|0\.16)(?![\d.])|\b20 hours\b|\b24 (?:by|CSS)\b/i;

test("no rule restates its criterion's measures", () => {
  for (const [where, text] of rules()) {
    assert.ok(text, `${where} is missing`);
    assert.doesNotMatch(text, MEASURES, where);
  }
});

test("the core's stricter choices are among its additions, each with its reason", () => {
  const names = new Map(criteria().map((r) => [r.number, r.name] as const));
  for (const [number, what, why] of [['1.4.5', /a logo is the only image of text/, /translated/], ['2.3.1', /thresholds, isn't taken/, /No test measures/]] as const) {
    const bullet = beside().find((b) => b.number === number);
    assert.ok(bullet, `${number}: not among What the core adds`);
    assert.ok(bullet.text.includes(`${number} ${names.get(number)}`), `${number}: its bullet doesn't name it`);
    assert.match(bullet.text, what, `${number}: the core's choice isn't said`);
    assert.match(bullet.text, why, `${number}: its reason isn't said`);
  }
});

test("2.5.8's rule names its criterion and leaves what it asks to the reader, saying what's the core's own", () => {
  const rule = (sections('design').get("What's seen of accessibility") ?? '').split(/^- /m).find((bullet) => bullet.includes('2.5.8')) ?? '';
  assert.match(rule, /2\.5\.8 Target Size \(Minimum\)/);
  assert.doesNotMatch(rule, /\b24\b|circle|bounding box|overlap|Spacing|Equivalent|Inline|User Agent|Essential|sentence|line height|slider/i, "the criterion's own wording");
  assert.match(rule, /^\*\*Beside 2\.5\.8 Target Size \(Minimum\):\*\*/);
  assert.match(rule, /the core's own/i);
});

test('the standard and the core apart: a criterion is named only to lead what the core adds beside it', () => {
  for (const [where, text] of rules()) {
    for (const bullet of text.split(/^- /m).slice(1)) {
      const lead = /^\*\*Beside [^*]+:\*\*/.exec(bullet)?.[0] ?? '';
      const rest = bullet.slice(lead.length);
      assert.doesNotMatch(rest, /(?<![\d.])\d\.\d\.\d+(?![\d.])/, `${where}: a criterion named outside a "Beside" lead: ${bullet.split('\n')[0]}`);
    }
  }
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
