/**
 * @userStory Story 5: Every open issue is placed
 * @covers AC.5.1.2 AC.5.1.3 AC.5.1.4
 */
// The skills state one rule for which issues have a milestone, and the grooming's search and the
// Roadmap view's filter leave out the same issues: those with either milestone: label, epics and the
// sprint's issues (#111).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { VIEWS } from '../.wow/scripts/project.ts';
import { wow } from './helpers.ts';

const read = (file: string) => readFileSync(join(wow, '.agents/skills', file), 'utf8');
const section = (text: string, heading: string) =>
  text.match(new RegExp(`^#+ ${heading}\\n([\\s\\S]*?)^#+ `, 'm'))?.[1] ?? '';
const left = ['-label:"milestone: none"', '-label:"milestone: no goal yet"', '-label:sprint', '-label:epic'];

test('the Definition of Ready asks for a milestone or one of the two labels', () => {
  assert.match(read('session/ready.md'), /a Priority and a milestone, `milestone: none` or\s+`milestone: no goal yet`/);
});

test("issues' Milestone gives the label, and no milestone to an epic or the sprint's issue", () => {
  const milestone = read('issues/SKILL.md').match(/^- \*\*Milestone:\*\*[\s\S]*?(?=^- \*\*|^#)/m)?.[0] ?? '';
  assert.match(milestone, /`milestone: none`/);
  assert.match(milestone, /`milestone: no goal yet`/);
  assert.match(milestone, /An epic has no milestone/);
  assert.match(milestone, /Nor has the sprint's issue/);
});

test("the sprint's issue takes no milestone", () => {
  const issue = section(read('sprint/SKILL.md'), "The sprint's issue");
  assert.doesNotMatch(issue, /in the current milestone/);
  assert.match(issue, /no milestone/);
});

test("grooming's search lists what's unplaced, leaving out the label, epics and the sprint's issues", () => {
  const search = read('sprint/preparing.md').match(/^ *gh issue list --search '(.*)'/m)?.[1] ?? '';
  assert.match(search, /\bno:milestone\b/);
  for (const filter of left) assert.ok(search.includes(filter), `the search leaves out ${filter}`);
  assert.match(read('sprint/preparing.md'), /gh issue list --label 'milestone: no goal yet'/);
});

test('the Roadmap view leaves out the label, epics and the sprint\'s issues', () => {
  const roadmap = VIEWS.find((v) => v.name === 'Roadmap')?.filter ?? '';
  for (const filter of left) assert.ok(roadmap.includes(filter), `the Roadmap leaves out ${filter}`);
});
