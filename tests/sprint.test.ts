// The sprint's issue's form and the WOW.md template's sprint settings agree: the title the form
// prefills is the template's default, and the template's settings are the ones the skill names (digib/wow#439).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { load } from 'js-yaml';
import { parse } from '../.wow/scripts/front-matter.ts';
import { sprintOf } from '../.wow/scripts/iteration.ts';
import { wow } from './helpers.ts';

const template = readFileSync(join(wow, 'templates/WOW.md'), 'utf8');
const settings = parse(template).data.get('sprint') as { [key: string]: string };
const form = load(readFileSync(join(wow, '.github/ISSUE_TEMPLATE/sprint.yml'), 'utf8')) as { title: string; labels: string[] };
const skill = readFileSync(join(wow, '.agents/skills/sprint/SKILL.md'), 'utf8');

test("the form prefills the template's default title, labelled sprint", () => {
  assert.equal(form.title, settings.issue);
  assert.deepEqual(form.labels, ['sprint']);
});

test('the template sets each setting the skill names, a week from Monday', () => {
  const named = [...(skill.match(/^## The sprint's length and days\n([\s\S]*?)^## /m)?.[1] ?? '').matchAll(/^- \*\*(.+?):\*\*/gm)]
    .flatMap(([, keys]) => [...keys.matchAll(/`(\w+)`/g)].map(([, key]) => key));
  assert.deepEqual(Object.keys(settings), named);
  assert.deepEqual(sprintOf(template), { days: 7, starts: 1 });
});
