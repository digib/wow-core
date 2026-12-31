/**
 * @userStory Story 6: A stage's goal is written once
 * @covers AC.6.1.1 AC.6.1.2 AC.6.1.3 AC.6.2.1 AC.6.2.2 AC.6.2.3 AC.6.3.1 AC.6.3.2 AC.6.3.3 AC.6.3.4
 */
// A stage's goal is one sentence in its milestone, prepared by the product owner and the technical
// lead and agreed by the sponsor; upkeep goes into the current milestone; the Roadmap shows open and recently closed issues
// by its filter, with Auto-archive off (#167, from #104's Decisions 1 to 3).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { VIEWS } from '../.wow/scripts/project.ts';
import { wow } from './helpers.ts';
import { WOW_LABELS } from '../scripts/setup-github.ts';

const file = (path: string) => readFileSync(join(wow, path), 'utf8');
const skill = (path: string) => file(join('.agents/skills', path));
const flat = (text: string) => text.replace(/\s+/g, ' ');
const milestone = () =>
  flat(skill('issues/SKILL.md').match(/^- \*\*Milestone:\*\*[\s\S]*?(?=^- \*\*|^#)/m)?.[0] ?? '');
const sprint = () => flat(skill('sprint/SKILL.md'));
const end = () => sprint().match(/\*\*A milestone's end:\*\*.*?(?=- \*\*Monthly)/)?.[0] ?? '';
// The Roadmap's filter, from project.ts, the views' one home (#141)
const roadmap = () => VIEWS.find((v) => v.name === 'Roadmap')?.filter ?? '';

test("AC.6.1.1: a milestone's description holds its goal in one sentence, a goal the sponsor commits to", () => {
  const rule = milestone();
  assert.match(rule, /description holds its stage's goal in one sentence/);
  assert.match(rule, /Roadmap view/);
  assert.match(rule, /a goal the sponsor commits to/);
  assert.match(rule, /never its basis/);
});

test('AC.6.1.2: the product owner and the technical lead prepare a goal, and the sponsor agrees it', () => {
  const roles = sprint().match(/## Roles .*?## The sprint's issue/)?.[0] ?? '';
  for (const text of [roles, flat(skill('sprint/references/roles.md'))]) {
    assert.match(text, /product owner and the technical lead prepare/);
    assert.match(text, /roadmap's draft/);
    assert.match(text, /sponsor, one person or a committee, agrees/);
    assert.doesNotMatch(text, /[Ss]ets the (milestones' )?goals/);
    assert.doesNotMatch(text, /sponsor sets why/);
  }
});

test("AC.6.1.3: a milestone's end rewrites the copies, keeps two open, and alone changes a goal", () => {
  const text = end();
  assert.match(text, /every copy of its goal/);
  assert.match(text, /two milestones stay open/i);
  assert.match(text, /never at a retro alone/);
  assert.match(flat(skill('adoption/github.md')), /two milestones open/i);
});

test('AC.6.2.1: upkeep goes into the current milestone, defined, and in the glossary', () => {
  const rule = milestone();
  assert.match(rule, /[Uu]pkeep of what ships/);
  assert.match(rule, /current milestone/);
  assert.match(rule, /earlier of the two open/);
  const glossary = skill('documentation/references/glossary.md');
  assert.match(glossary, /^\| upkeep \|/m);
  assert.match(glossary, /^\| current milestone \|/m);
});

test("AC.6.2.2: a stage's open upkeep moves on, grooming doesn't flag it, the month's upgrades go in", () => {
  assert.match(end(), /open upkeep moves to the next milestone/);
  assert.match(flat(skill('sprint/preparing.md')), /doesn't fit \(upkeep aside/);
  const monthly = sprint().match(/\*\*Monthly:\*\*.*?(?= - \*\*|$)/)?.[0] ?? '';
  assert.match(monthly, /into the current milestone/);
});

test('AC.6.2.3: setting up GitHub labels `milestone: no goal yet` as new work, not upkeep', () => {
  const label = WOW_LABELS.find(([name]) => name === 'milestone: no goal yet')?.[2] ?? '';
  assert.match(label, /not upkeep/);
});

test('AC.6.3.1: the Roadmap filters recently closed, and Auto-archive stays off', () => {
  assert.ok(roadmap().includes('-closed:<@today-14d'), 'the Roadmap leaves out what closed over two weeks ago');
  for (const path of ['issues/project.md', 'adoption/github.md']) {
    assert.match(flat(skill(path)), /Auto-archive items.{0,40}stays off/, `${path} says Auto-archive stays off`);
  }
});

test("AC.6.3.2: project.md links the Roadmap by Parent issue, with the Roadmap's whole filter", () => {
  const link = skill('issues/project.md').match(/\?groupedBy%5BcolumnId%5D=Parent\+issue&filterQuery=(\S+?)[)>\s`]/)?.[1] ?? '';
  const query = decodeURIComponent(link.replace(/\+/g, ' '));
  assert.match(query, /has:parent-issue/);
  const filter = roadmap();
  assert.ok(filter, "project.ts gives the Roadmap's filter");
  for (const term of filter.match(/(?:[^\s"]|"[^"]*")+/g) ?? []) {
    assert.ok(query.includes(term), `the link carries ${term}`);
  }
});

test("AC.6.3.3: the review reads a milestone's progress from its own counts", () => {
  const review = sprint().match(/## The review.*?## The retro/)?.[0] ?? '';
  assert.match(review, /milestone's progress.*its own open and closed counts/);
  assert.doesNotMatch(review, /progress in one sentence, from the Roadmap view/);
});

test("AC.6.3.4: the review and the retro's record read what closed per sprint from the Project's Insights chart, never as a pace", () => {
  const review = sprint().match(/## The review.*?## The retro/)?.[0] ?? '';
  assert.match(review, /What closed per sprint.*Insights.*\(`issues`, `project\.md`\)/);
  const record = readFileSync(join(wow, '.agents/skills/sprint/retro.md'), 'utf8').replace(/\s+/g, ' ').match(/## The record.*?## The checks a sync brought/)?.[0] ?? '';
  assert.match(record, /Insights' chart.*why.*never a pace/);
});
