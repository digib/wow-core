/**
 * @userStory Story 30: The session skill keeps room for the next lesson
 * @covers AC.30.1.1 AC.30.1.2 AC.30.1.3 AC.30.1.4 AC.30.1.5 AC.30.1.6 AC.30.1.7
 */
// What a session reads at one step only is in a file beside session's SKILL.md, named by that step,
// so the skill keeps room under its limit and no rule is cut to fit the next one in (#161).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { tokens } from '../.agents/skills/documentation/check-skills.ts';
import { parse } from '../.wow/scripts/front-matter.ts';
import { wow } from './helpers.ts';

const dir = join(wow, '.agents/skills/session');
/** A file of the skill as one line a sentence can be matched in, whatever its wrapping; empty where it's missing */
const read = (file: string) => (existsSync(join(dir, file)) ? readFileSync(join(dir, file), 'utf8').replace(/\s+/g, ' ') : '');
const skill = readFileSync(join(dir, 'SKILL.md'), 'utf8');
/** A part of SKILL.md, from its heading to the next */
const part = (heading: string) => skill.match(new RegExp(`\\n## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`))?.[0] ?? '';
/** The numbers of a part's steps, in order */
const numbers = (heading: string) => [...part(heading).matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
/** A numbered step of a part, as one line */
const step = (heading: string, n: number) =>
  (part(heading).match(new RegExp(`\\n(${n}\\. [\\s\\S]*?)(?=\\n\\d+\\. |$)`))?.[1] ?? '').replace(/\s+/g, ' ');

test("SKILL.md's body is under 4,000 tokens, as documentation's check counts them (AC.30.1.1)", () => {
  const size = tokens(parse(skill).body);
  assert.ok(size < 4000, `about ${size} tokens`);
});

test('Starting 3 links ready.md and Finishing 1 done.md, each holding its definition (AC.30.1.2)', () => {
  assert.match(step('Starting', 3), /Definition of Ready.*\[ready\.md\]\(ready\.md\)/);
  const ready = read('ready.md');
  for (const item of ['The problem is clear:', 'The result is testable:', 'A page it adds or changes names its patterns:', 'The technical lead has assessed it:',
    'The decisions it needs are made,', 'Nothing outside the team blocks it:', 'no `needs:` label is left.'])
    assert.ok(ready.includes(`${item}**`), `ready.md lacks "${item}"`);
  assert.match(step('Starting', 3), /a question, not a guess.*where `WOW\.md` names a `project:`, as are the moves below/);
  assert.match(ready, /asked in the session first of the person whose call it is/);
  assert.match(ready, /how what's missing is asked holds either way/);
  assert.match(ready, /its label comes off/);

  assert.match(step('Finishing', 1), /Definition of Done.*\[done\.md\]\(done\.md\)/);
  const done = read('done.md');
  for (const item of ['The acceptance criteria are met,', 'Tests are written or updated', 'The docs say what changed:',
    "The issue's checklist is ticked;", 'It was reviewed by someone other than its author,', "It's on the test environment,"])
    assert.ok(done.includes(`**${item}**`), `done.md lacks "${item}"`);
});

test("Finishing 3 links look-back.md, and keeps what's looked for and that the person agrees first (AC.30.1.3)", () => {
  const back = step('Finishing', 3);
  assert.match(back, /\[look-back\.md\]\(look-back\.md\)/);
  assert.match(back, /a workaround, a limit hit, a refusal/);
  assert.match(back, /its Priority never set by the session/);
  assert.match(back, /The person agrees before anything is opened, commented or dropped, and before "nothing for wow" is written/);
  const file = read('look-back.md');
  assert.match(file, /searched for first, in the repository `lesson\.ts` names and here/);
  assert.match(file, /"seen again" commented on the issue that has it/);
  assert.match(file, /never set by the session/);
  assert.match(file, /a short comment under the handoff after that/);
});

test('Finishing 4 links pull-request.md, and handoff-comment.md holds a new issue\'s fields (AC.30.1.4)', () => {
  assert.match(step('Finishing', 4), /\[pull-request\.md\]\(pull-request\.md\)/);
  const pr = read('pull-request.md');
  assert.match(pr, /`git branch -u origin\/<branch>` runs outside it/);
  assert.match(pr, /passed to `--body-file` by its literal path/);
  assert.match(step('Finishing', 5), /`handoff-comment\.md`/);
  assert.match(read('handoff-comment.md'), /each issue opened in the session a type, a milestone only if it serves that milestone's goal/);
  assert.match(read('handoff-comment.md'), /this sprint only if the team put it there/);
});

test("Starting keeps its ten steps and Finishing its seven, and Starting 4 its prohibitions (AC.30.1.5)", () => {
  assert.deepEqual(numbers('Starting'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(numbers('Finishing'), [1, 2, 3, 4, 5, 6, 7]);
  const checkout = step('Starting', 4);
  assert.match(checkout, /stashed only when asked/);
  assert.match(checkout, /never pushed, rebased or dropped without asking/);
  assert.match(checkout, /nothing that would disturb it .* without asking/);
});

test("Finishing 4's approver reads and understands every line, and the step links agents-account.md (AC.30.1.6)", () => {
  const pr = step('Finishing', 4);
  assert.match(pr, /reads and understands every line before approving and merging it/);
  assert.match(pr, /\]\(\.\.\/adoption\/agents-account\.md\)/);
});

test('Starting 7 links before-building.md and Finishing 6 after-the-merge.md, each holding its detail (AC.30.1.7)', () => {
  const before = step('Starting', 7);
  assert.match(before, /keeps data or adds a role/);
  assert.match(before, /\[before-building\.md\]\(before-building\.md\)/);
  assert.match(read('before-building.md'), /offer a simpler model first where it needs a queue of flags, reviews or disputes/);
  assert.match(read('before-building.md'), /read the project's architecture skill, where it has one, and say on the issue/);
  const merged = step('Finishing', 6);
  assert.match(merged, /delete its branch, locally and on GitHub/);
  assert.match(merged, /\[after-the-merge\.md\]\(after-the-merge\.md\)/);
  assert.match(read('after-the-merge.md'), /fails unless the PR has merged, not taken from being told/);
  assert.match(read('after-the-merge.md'), /tick the issue there with its PR and any issue the session added beside it/);
});
