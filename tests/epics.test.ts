/**
 * @userStory Story 25: An epic is a goal the sprint sees
 * @covers AC.25.1.1 AC.25.1.2 AC.25.1.3 AC.25.1.4 AC.25.1.5 AC.25.1.6 AC.25.1.7
 */
// The skills, the glossary and the epic form state one rule for epics and groups, and the sprint's
// meetings each look at the epics (digib/wow-core#150, #151).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wow } from './helpers.ts';

const file = (path: string) => readFileSync(join(wow, path), 'utf8');
const skill = (path: string) => file(join('.agents/skills', path));
/** A heading's section, to the next heading of any level, its lines joined */
const section = (text: string, heading: string) => (text.match(new RegExp(`^#+ ${heading}\\n([\\s\\S]*?)(?=^#+ |(?![\\s\\S]))`, 'm'))?.[1] ?? '').replace(/\s+/g, ' ');
/** A table's row by its first cell */
const row = (text: string, first: string) => text.match(new RegExp(`^\\| \\*{0,2}${first}\\*{0,2} \\|.*$`, 'mi'))?.[0] ?? '';
/** A bold-led paragraph or list item, to the next one, its lines joined */
const led = (text: string, lead: string) => (text.match(new RegExp(`\\*\\*${lead}[\\s\\S]*?(?=\\n\\s*\\n|\\n\\s*- \\*\\*|\\n\\d+\\. )`))?.[0] ?? '').replace(/\s+/g, ' ');

const GLOSSARY = 'documentation/references/glossary.md';

test('AC.25.1.1: an epic is only a goal bigger than a sprint; a group is a parent issue without the label', () => {
  const glossary = skill(GLOSSARY);
  assert.match(row(glossary, 'epic'), /goal bigger than a sprint/);
  assert.match(row(glossary, 'group'), /parent issue without the `epic` label/);
  assert.match(row(glossary, 'group'), /worked as one issue/);
  const pieces = skill('issues/SKILL.md');
  assert.match(row(pieces, 'Epic'), /goal bigger than a sprint/);
  assert.match(row(pieces, 'Group'), /without the `epic` label/);
  assert.match(file('.github/ISSUE_TEMPLATE/epic.yml'), /^description: A goal bigger than a sprint/m);
});

test("AC.25.1.2: a group's parent goes into the sprint, its sub-issues stay out, and one already Ready is taken out", () => {
  const grouping = led(skill('sprint/preparing.md'), 'Issues that share a cause');
  assert.match(grouping, /group/);
  assert.doesNotMatch(grouping, /as an epic/);
  assert.match(grouping, /sub-issues stay out of the sprint and of Ready/);
  assert.match(grouping, /status\.ts <n> Backlog --no-sprint/);
  assert.match(skill('session/SKILL.md'), /^\*\*A group made at grooming is the one issue\*\*/m);
  assert.doesNotMatch(skill('session/SKILL.md'), /An epic grouped at grooming/);
  assert.match(skill('sprint/retro.md'), /For each group made for a shared cause/);
});

test('AC.25.1.3: an epic has no Priority, by rule in Types and fields', () => {
  const fields = section(skill('issues/SKILL.md'), 'Types and fields');
  assert.match(fields, /An epic has no Priority/);
});

test('AC.25.1.4: planning looks at the open epics, the Epics view beside Ready', () => {
  const planning = section(skill('sprint/SKILL.md'), 'Planning');
  assert.match(planning, /Epics view/);
  assert.match(planning, /goal still holds/);
  assert.match(planning, /next sub-issue is in Ready, or why not/);
});

test('AC.25.1.5: refinement makes a candidate too big for a sprint an epic', () => {
  const refinement = section(skill('sprint/SKILL.md'), 'Refinement');
  assert.match(refinement, /too big for a sprint becomes an epic/);
  assert.match(refinement, /Goal in the product owner's words/);
  assert.match(refinement, /each sub-issue fitting a sprint/);
});

test('AC.25.1.6: the review gives each epic served a line, and checks a closed epic\'s Goal', () => {
  const review = section(skill('sprint/SKILL.md'), 'The review');
  assert.match(review, /one line for each epic a closed issue served/);
  assert.match(review, /Goal checked against what was built/);
});

test('AC.25.1.7: an epic has no checklist; its order is the sub-issues list, set by ids', () => {
  const epics = led(skill('issues/SKILL.md'), 'Epics:');
  assert.match(epics, /sub_issues\/priority/);
  assert.match(epics, /sub_issue_id/);
  assert.match(epics, /no checklist/);
  assert.doesNotMatch(file('.github/ISSUE_TEMPLATE/epic.yml'), /checklist/i);
  const checklist = /epic's checklist|epics' checklists|checklist of (its|the) epic/i;
  for (const path of [GLOSSARY, 'sprint/preparing.md', 'analysis/SKILL.md', 'session/SKILL.md', 'issues/SKILL.md', 'sprint/SKILL.md']) {
    assert.doesNotMatch(skill(path), checklist, path);
  }
});
