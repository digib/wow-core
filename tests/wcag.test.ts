// accessibility's wcag.ts against a recorded answer (tests/fixtures/accessibility/wcag22.html: the dated
// Recommendation cut to its table of contents and three criteria), never calling the W3C; and
// wcag-check.ts, accessibility's gate, on made-up source lines, in a repository's commits and branch, and
// in the gate on a body gh posts.
/**
 * @userStory Story 12: A page judged by the skill passes WCAG's criteria as the standard states them
 * @covers AC.12.2.1 AC.12.2.2 AC.12.2.3 AC.12.2.4 AC.12.2.5
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { main, RECOMMENDATION, VERSION } from '../.agents/skills/accessibility/wcag.ts';
import { body, problems } from '../.agents/skills/accessibility/wcag-check.ts';
import { type Reading, readings, RECORD } from '../.wow/scripts/sources.ts';
import { git, node, scratch, wow } from './helpers.ts';

const GATE = '.agents/skills/accessibility/gate.ts';
const PAGE = readFileSync(join(wow, 'tests/fixtures/accessibility/wcag22.html'), 'utf8');
const get = async (url: string) => {
  if (url !== RECOMMENDATION) throw new Error(`${url} isn't recorded`);
  return PAGE;
};

/** wcag.ts run on the recorded answer in a repository's root, on 29 December 2026 */
async function reader(root: string | null, args: string[], answer = get) {
  const [out, err]: string[][] = [[], []];
  const status = await main(args, { get: answer, root, now: '2026-12-29', print: (l) => out.push(l), warn: (l) => err.push(l) });
  return { status, out: out.join('\n'), err: err.join('\n') };
}
const recorded = (root: string) => readings(readFileSync(join(root, RECORD), 'utf8'));

test('reads a criterion by its number: its name, level, text with its exceptions and notes, and both addresses', async () => {
  const r = await reader(scratch(), ['2.5.8']);
  assert.equal(r.status, 0, r.err);
  assert.equal(RECOMMENDATION, 'https://www.w3.org/TR/2024/REC-WCAG22-20241212/');
  assert.match(r.out, /^# WCAG 2\.2: 2\.5\.8 Target Size \(Minimum\)\nLevel AA, version REC-WCAG22-20241212\n<https:\/\/www\.w3\.org\/TR\/2024\/REC-WCAG22-20241212\/#target-size-minimum>\nUnderstanding: <https:\/\/www\.w3\.org\/WAI\/WCAG22\/Understanding\/target-size-minimum\.html>$/m);
  assert.match(r.out, /^The size of the target for pointer inputs is at least 24 by 24 CSS pixels, except when:$/m);
  assert.match(r.out, /^- Spacing: Undersized targets \(those less than 24 by 24 CSS pixels\) are positioned so that if a 24 CSS pixel diameter circle is centered on the bounding box of each, the circles do not intersect another target or the circle for another undersized target;$/m);
  assert.match(r.out, /^- Essential: A particular presentation of the target is essential or is legally required for the information being conveyed\.$/m);
  assert.match(r.out, /^Note 1: Targets that allow for values to be selected spatially/m);
  assert.match(r.out, /^Note 2: For inline targets the line-height/m);
  assert.doesNotMatch(r.out, /How to Meet|^New$|Permalink/m, "the page's links and marks left out");
});

test('several criteria at once; an exception holding paragraphs on one line; the removed 4.1.1 said so', async () => {
  const r = await reader(scratch(), ['2.2.1', '4.1.1']);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^- Turn off: The user is allowed to turn off the time limit before encountering it; or$/m);
  assert.match(r.out, /^- Adjust: The user is allowed to adjust the time limit before encountering it over a wide range that is at least ten times the length of the default setting; or$/m);
  assert.match(r.out, /^# WCAG 2\.2: 4\.1\.1 Parsing \(Obsolete and removed\)\nNo level: removed, version REC-WCAG22-20241212$/m);
  assert.match(r.out, /^Note: This criterion was originally adopted/m);
});

test("a number the Recommendation doesn't have, or no number, is refused; what was found is still printed and recorded", async () => {
  const root = scratch();
  const r = await reader(root, ['9.9.9', '2.5', '2.5.8']);
  assert.equal(r.status, 1);
  assert.match(r.err, /✗ WCAG 2\.2 has no success criterion 9\.9\.9/);
  assert.match(r.err, /✗ 2\.5 isn't a success criterion's number, as 2\.5\.8 is/);
  assert.match(r.out, /2\.5\.8 Target Size/);
  assert.deepEqual(recorded(root).map((x) => x.section), ['2.5.8']);
  const none = await reader(root, []);
  assert.equal(none.status, 2);
  assert.match(none.err, /^Usage: node \.agents\/skills\/accessibility\/wcag\.ts <criterion>\.\.\./);
});

test("a criterion whose level the page doesn't name is refused, not read as removed", async () => {
  const r = await reader(scratch(), ['2.5.8'], async () => PAGE.replace('<p class="conformance-level">(Level AA)</p>', ''));
  assert.equal(r.status, 1);
  assert.match(r.err, /✗ 2\.5\.8 Target Size \(Minimum\) names no level/);
  assert.doesNotMatch(r.out, /removed/);
});

test("an answer that isn't the Recommendation's page is refused, and nothing is recorded", async () => {
  const root = scratch();
  const r = await reader(root, ['2.5.8'], async () => '<html><body><p>A summary of WCAG 2.2.</p></body></html>');
  assert.equal(r.status, 1);
  assert.match(r.err, /✗ https:\/\/www\.w3\.org\/TR\/2024\/REC-WCAG22-20241212\/ didn't answer with the Recommendation of 12 December 2024/);
  assert.ok(!existsSync(join(root, RECORD)));
  const down = await reader(root, ['2.5.8'], async () => { throw new Error('answered 503'); });
  assert.equal(down.status, 1);
  assert.match(down.err, /✗ answered 503/);
});

test('each criterion printed is recorded once a day, with the version and its address; outside a repository nothing', async () => {
  const root = scratch();
  await reader(root, ['2.5.8']);
  const r = await reader(root, ['2.5.8', '2.2.1']);
  assert.match(r.err, /Recorded in docs\/sources\/read\.jsonl as read on 2026-12-29/);
  assert.deepEqual(recorded(root), [
    { read: '2026-12-29', source: 'w3c', act: 'WCAG 2.2', section: '2.5.8', version: VERSION, url: `${RECOMMENDATION}#target-size-minimum` },
    { read: '2026-12-29', source: 'w3c', act: 'WCAG 2.2', section: '2.2.1', version: VERSION, url: `${RECOMMENDATION}#timing-adjustable` },
  ]);
  assert.equal(readFileSync(join(root, 'docs/sources/.gitattributes'), 'utf8'), 'read.jsonl merge=union linguist-generated=true\n');
  const outside = await reader(null, ['2.5.8']);
  assert.equal(outside.status, 0, outside.err);
  assert.match(outside.err, /Not in a repository: nothing recorded/);
});

const READ: Reading[] = [{ read: '2026-12-29', source: 'w3c', act: 'WCAG 2.2', section: '2.5.8', version: VERSION, url: `${RECOMMENDATION}#target-size-minimum` }];
const SOURCE = `| WCAG 2.2 | 2.5.8 | ${VERSION} | 2026-12-29 | <${RECOMMENDATION}#target-size-minimum> | read |`;
const text = (lines: string[], added: Set<number> | null = null) => ({ name: 'notes.md', lines, markdown: true, added, linked: () => undefined, skippable: true });

test('a source line linking a criterion and marked read needs a reading of it on one of its days; carried over needs none', () => {
  assert.deepEqual(problems(text([SOURCE]), READ), []);
  assert.match(problems(text([SOURCE.replace('2026-12-29', '2026-12-28')]), READ).join('\n'),
    /^notes\.md:1: WCAG 2\.2's #target-size-minimum is marked read, but docs\/sources\/read\.jsonl has no reading of it in REC-WCAG22-20241212 on 2026-12-28: read it with node \.agents\/skills\/accessibility\/wcag\.ts, or mark it carried over/);
  assert.equal(problems(text([SOURCE.replace('#target-size-minimum', '#timing-adjustable')]), READ).length, 1, 'another criterion');
  assert.deepEqual(problems(text([SOURCE.replace('| read |', '| carried over from #36 |').replace('2026-12-29', '2026-12-13')]), []), []);
  assert.deepEqual(problems(text([`Target size (2.5.8, <${RECOMMENDATION}#target-size-minimum>).`]), []), [], 'a link with no day and no mark is no source');
  assert.deepEqual(problems(text(['Old: ' + SOURCE, 'New line.'], new Set([2])), []), [], 'only added lines count');
  assert.deepEqual(problems(text(['```', SOURCE, '```']), []), [], 'code is an example');
  for (const undated of ['https://www.w3.org/TR/WCAG22/#target-size-minimum', 'http://www.w3.org/TR/2024/REC-WCAG22-20241212/#target-size-minimum', 'https://w3.org/TR/2024/REC-WCAG22-20241212/#target-size-minimum']) {
    assert.match(problems(text([SOURCE.replace(`${RECOMMENDATION}#target-size-minimum`, undated)]), READ).join('\n'), /links an address that names no version/, undated);
  }
  assert.deepEqual(problems(text([`Cut from ${RECOMMENDATION} (read 2026-12-29).`]), []), [], 'the whole document is no criterion\'s source');
  assert.match(problems(text([SOURCE.replaceAll('REC-WCAG22-20241212', 'REC-WCAG21-20230921').replace('/2024/', '/2023/')]), READ)[0], /WCAG 2\.1's #target-size-minimum is marked read/);
});

test('a body for GitHub is checked whole against the working directory\'s record', async () => {
  const root = scratch();
  mkdirSync(join(root, 'docs/sources'), { recursive: true });
  writeFileSync(join(root, RECORD), `${JSON.stringify(READ[0])}\n`);
  assert.deepEqual(await body(`Read today:\n\n${SOURCE}\n`, root), []);
  assert.equal((await body(SOURCE.replace('2026-12-29', '2026-12-01'), root)).length, 1);
});

/** A repository with a main branch, on a branch of its own, that takes `accessibility` and not `legal`:
 * accessibility's gate.ts is there, wow's own, for the check's runner and the gate to load */
function repository(): string {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, '.agents/skills/accessibility'), { recursive: true });
  writeFileSync(join(dir, GATE), `export { default } from ${JSON.stringify(join(wow, GATE))};\n`);
  writeFileSync(join(dir, 'README.md'), 'An event search.\n');
  writeFileSync(join(dir, 'WOW.md'), '---\ncheck: "true"\n---\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-qm', 'start');
  git(dir, 'switch', '-qc', 'GH-1-targets');
  return dir;
}

test('without `legal`, the commit hook and the branch refuse a WCAG source marked read with no reading, and pass it recorded', () => {
  const dir = repository();
  assert.ok(!existsSync(join(dir, '.agents/skills/legal')));
  writeFileSync(join(dir, 'README.md'), `An event search.\n\n${SOURCE}\n`);
  git(dir, 'add', 'README.md');
  const refused = node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /✗ README\.md:3: WCAG 2\.2's #target-size-minimum is marked read.*`accessibility`'s gate/);
  const branch = node(dir, '.agents/skills/accessibility/wcag-check.ts', ['--since']);
  assert.equal(branch.status, 1);
  assert.match(branch.err, /README\.md:3:/);
  mkdirSync(join(dir, 'docs/sources'), { recursive: true });
  writeFileSync(join(dir, RECORD), `${JSON.stringify(READ[0])}\n`);
  git(dir, 'add', RECORD);
  const passed = node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md', RECORD]);
  assert.equal(passed.status, 0, passed.err);
  assert.equal(node(dir, '.agents/skills/accessibility/wcag-check.ts', ['--since']).status, 0);
});

test('wcag-check --commit by hand reads a file from wherever it runs, and fails when nothing given is staged', () => {
  const dir = repository();
  mkdirSync(join(dir, 'docs'));
  writeFileSync(join(dir, 'docs/notes.md'), `${SOURCE}\n`);
  git(dir, 'add', 'docs/notes.md');
  const sub = node(join(dir, 'docs'), '.agents/skills/accessibility/wcag-check.ts', ['--commit', 'notes.md']);
  assert.equal(sub.status, 1);
  assert.match(sub.err, /✗ docs\/notes\.md:1: WCAG 2\.2's #target-size-minimum is marked read/);
  const none = node(dir, '.agents/skills/accessibility/wcag-check.ts', ['--commit', 'README.md']);
  assert.equal(none.status, 1);
  assert.match(none.err, /wcag-check --commit reads only what's staged, and there's nothing staged in README\.md/);
});

test('the gate refuses a gh body claiming a reading not on record, and passes it carried over', () => {
  const dir = repository();
  const gate = (command: string) => node(dir, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir }));
  writeFileSync(join(dir, 'body.md'), `Read:\n\n${SOURCE}\n`);
  const refused = gate('gh issue comment 12 --body-file body.md');
  assert.equal(refused.status, 2);
  assert.match(refused.err, /the body:3: WCAG 2\.2's #target-size-minimum is marked read/);
  writeFileSync(join(dir, 'body.md'), `Read:\n\n${SOURCE.replace('| read |', '| carried over |')}\n`);
  assert.equal(gate('gh issue comment 12 --body-file body.md').status, 0);
});

test('where WOW.md skips the skill, nothing is refused for a WCAG source', () => {
  const dir = repository();
  writeFileSync(join(dir, 'WOW.md'), '---\ncheck: "true"\nskip:\n  - .agents/skills/accessibility/\n---\n');
  writeFileSync(join(dir, 'README.md'), `${SOURCE}\n`);
  git(dir, 'add', '-A');
  assert.equal(node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']).status, 0);
  const command = `gh issue comment 12 --body "${SOURCE}"`;
  assert.equal(node(dir, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir })).status, 0);
});
