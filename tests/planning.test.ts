/**
 * @userStory Story 26: A sprint's review and retro reach the next planning
 * @covers AC.26.1.1 AC.26.1.2 AC.26.1.3 AC.26.1.4 AC.26.1.5
 */
// sprint's preparing.md, retro.md, SKILL.md and the sprint's issue's form carry a sprint's review and
// retro into the next planning, and say when the sprint's issue closes (digib/wow-core#188).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { load } from 'js-yaml';
import { wow } from './helpers.ts';

const skill = (path: string) => readFileSync(join(wow, '.agents/skills/sprint', path), 'utf8');
/** A heading's section, to the next heading of any level, its lines joined */
const section = (text: string, heading: string) => (text.match(new RegExp(`^#+ ${heading}\\n([\\s\\S]*?)(?=^#+ |(?![\\s\\S]))`, 'm'))?.[1] ?? '').replace(/\s+/g, ' ');
/** A numbered step, to the next one, its lines joined */
const step = (text: string, n: number) => (text.match(new RegExp(`^${n}\\. ([\\s\\S]*?)(?=^${n + 1}\\. |(?![\\s\\S]))`, 'm'))?.[1] ?? '').replace(/\s+/g, ' ');
/** A bold-led list item, to the next one or a blank line, its lines joined */
const led = (text: string, lead: string) => (text.match(new RegExp(`\\*\\*${lead}[\\s\\S]*?(?=\\n\\s*\\n|\\n\\s*- \\*\\*)`))?.[0] ?? '').replace(/\s+/g, ' ');

test("AC.26.1.1: preparing's step 1 waits for the retro, and the planning for it", () => {
  const last = step(skill('preparing.md'), 1);
  assert.match(last, /the retro, then this step, then the planning/);
  assert.match(last, /completed after the retro/);
});

test("AC.26.1.2: preparing's step 1 reads the last sprint's issue, its review's new issues and its retro's actions as candidates", () => {
  const last = step(skill('preparing.md'), 1);
  assert.match(last, /last sprint's issue/);
  assert.match(last, /review's new issues/);
  assert.match(last, /retro's actions/);
  assert.match(last, /candidate with its owner/);
  assert.match(last, /Project's sprint/);
  assert.match(last, /gh issue list --label sprint --state closed/);
});

test('AC.26.1.3: the form has a prefilled line under Last sprint for what the last retro carried in', () => {
  const form = load(readFileSync(join(wow, '.github/ISSUE_TEMPLATE/sprint.yml'), 'utf8')) as { body: { id?: string; attributes: { value?: string } }[] };
  const last = form.body.find((f) => f.id === 'last-sprint');
  assert.match(last?.attributes.value ?? '', /^Carried in from the last review and retro:/m);
});

test('AC.26.1.4: every retro action is an issue or a merged change, a candidate listed first at the next planning', () => {
  const action = led(skill('retro.md'), 'Each action');
  assert.match(action, /an issue labelled `retro`, assigned to its owner, or a merged change/);
  assert.match(action, /never only a line on the sprint's issue/);
  assert.match(action, /candidate, listed first/);
  assert.match(action, /product owner orders it/);
  assert.doesNotMatch(skill('retro.md'), /usually as an issue/);
});

test("AC.26.1.5: the sprint's issue closes once its Review and Retro are written in its body and each action is linked; a first sprint has no last one", () => {
  const issue = section(skill('SKILL.md'), "The sprint's issue");
  assert.match(issue, /closes once its Review and Retro are written in its body/);
  assert.match(issue, /each retro action is an issue or a merged change linked from it/);
  assert.match(issue, /`none` needs no section/);
  assert.match(issue, /no actions says so/);
  assert.match(step(skill('preparing.md'), 1), /A first sprint has none/);
});
