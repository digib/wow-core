/**
 * @userStory Story 28: A session's choice reaches its decider with a second reading
 * @covers AC.28.1.1 AC.28.1.2 AC.28.1.3 AC.28.1.4 AC.28.1.5 AC.28.1.6 AC.28.1.7
 */
// A session's questions for a decider, read from the skills' files: the round runs before the
// decider sees them, where it was only offered (#277).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wow } from './helpers.ts';

const read = (file: string) => readFileSync(join(wow, file), 'utf8');
/** A file's text as one line a sentence can be matched in, whatever its wrapping */
const flat = (text: string) => text.replace(/\s+/g, ' ');
const skill = read('.agents/skills/session/SKILL.md');
/** Starting's step 8, the questions that are someone else's call */
const asking = flat(skill.match(/\n8\. \*\*Questions that are someone else's call\*\*[\s\S]*?(?=\n9\. )/)?.[0] ?? '');
/** A bullet of Building, by its opening words */
const building = (opening: string) => flat(skill.match(new RegExp(`\\n- \\*\\*${opening}[\\s\\S]*?(?=\\n- \\*\\*|\\n## )`))?.[0] ?? '');
const round = flat(read('.agents/skills/analysis/round.md'));
/** round.md's part for a session's questions */
const questions = round.match(/## A session's questions .*?(?= ## |$)/)?.[0] ?? '';
const glossary = read('.agents/skills/documentation/references/glossary.md');

test("Starting 8 runs the set's round before the decider sees it, and doesn't offer one (AC.28.1.1)", () => {
  assert.ok(asking, 'no step 8 in Starting');
  assert.match(asking, /The set has its round first/);
  assert.match(asking, /run without asking before the person sees it/);
  assert.match(questions, /drafts its options and recommendation without showing them/);
  assert.match(questions, /tells the person in one line that a round is reading them first/);
  assert.doesNotMatch(asking, /offered/);
});

test("the decider sees the session's recommendation and the round's together, both where they differ (AC.28.1.2)", () => {
  assert.match(questions, /sees the questions once,\*\* with the session's recommendation and the round's together, and both where they differ/);
});

test("step 3's confirmations get no round (AC.28.1.3)", () => {
  assert.match(asking, /step 3's confirmations get none/);
  assert.match(questions, /Step 3's confirmations\*\* \(an assessment, a Priority, a milestone\) get none\. A decision step 3 finds missing is one of these questions/);
});

test("the round is briefed as analysis's round.md says, its report on the issue as a reading (AC.28.1.4)", () => {
  assert.match(asking, /\(`analysis`'s `round\.md`\)/);
  assert.match(questions, /The same round for a session's questions .* with no analysis issue/);
  assert.match(questions, /The brief carries what the session read/);
  assert.match(questions, /Its report names the questions and the options it read/);
  assert.match(round, /posted on the issue as a reading/);
});

test("Building's hard design question has its round first, and a set gets one round (AC.28.1.5)", () => {
  const hard = building('A hard design question');
  assert.ok(hard, 'no "A hard design question" in Building');
  assert.match(hard, /its round first \(Starting 8\)/);
  assert.doesNotMatch(hard, /offered/);
  assert.match(building('A round is one reading'), /One round; another only when/);
});

test("round.md and the glossary name a session's choice beside an analysis's result (AC.28.1.6)", () => {
  assert.match(round, /always before an analysis's result reaches its decider/);
  assert.match(round, /before a session puts its questions to theirs \(`session`, Starting 8\)/);
  assert.match(round, /whenever a person asks for a second opinion/);
  const row = glossary.match(/^\| analysis round \|.*$/m)?.[0] ?? '';
  assert.match(row, /an analysis's/);
  assert.match(row, /a session's/);
});

test("the session's draft is on the issue beside the round's report, before the decider answers (AC.28.1.7)", () => {
  assert.match(questions, /The session's draft goes on the issue beside the round's report,\*\* its questions, options and recommendation as the round read them/);
  assert.match(questions, /before the person answers/);
  assert.match(questions, /the report's answer to the draft reads only beside it/);
});
