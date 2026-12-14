// WOW.md's roles against `sprint`'s Roles: the template's keys are its roles, one bullet each, the
// optional ones saying who holds them when absent; wow's own WOW.md has every required role and only
// the template's, each with a login; and setup-github.ts makes a team: label for each agreed role.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse } from '../.wow/scripts/front-matter.ts';
import { teamLabels } from '../scripts/setup-github.ts';
import { wow } from './helpers.ts';

const roles = (file: string) => {
  const value = parse(readFileSync(join(wow, file), 'utf8')).data.get('roles');
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), `${file}: roles is a map`);
  return value;
};

const skill = readFileSync(join(wow, '.agents/skills/sprint/SKILL.md'), 'utf8');
const bullets = [...(skill.match(/^## Roles\n([\s\S]*?)^## /m)?.[1] ?? '').matchAll(/^- \*\*(.+?):\*\*(.*)/gm)]
  .map(([, name, rest]) => ({ name: name.toLowerCase(), optional: rest.trimStart().startsWith('optional') }));
const optional = bullets.filter((bullet) => bullet.optional).map((bullet) => bullet.name.replace(/ /g, '-'));

test("the template's roles are sprint's, one bullet each", () => {
  const keys = Object.keys(roles('templates/WOW.md')).map((key) => key.replace(/-/g, ' '));
  assert.deepEqual(bullets.map((bullet) => bullet.name), keys);
});

test('the optional roles are quality assurance and the designer, each held by the technical lead when absent', () => {
  assert.deepEqual(optional, ['quality-assurance', 'designer']);
  const section = skill.match(/^## Roles\n([\s\S]*?)^## /m)?.[1] ?? '';
  for (const name of ['Quality assurance', 'Designer']) {
    const bullet = section.match(new RegExp(`^- \\*\\*${name}:\\*\\*[\\s\\S]*?(?=^- |^$)`, 'm'))?.[0] ?? '';
    assert.match(bullet.replace(/\s+/g, ' '), /Held by the technical lead where there's no/, name);
  }
});

test("wow's own WOW.md holds every required role and only the template's, by login without @", () => {
  const own = Object.keys(roles('WOW.md'));
  const template = Object.keys(roles('templates/WOW.md'));
  for (const role of template.filter((key) => !optional.includes(key))) assert.ok(own.includes(role), role);
  for (const role of own) assert.ok(template.includes(role), role);
  for (const [role, logins] of Object.entries(roles('WOW.md'))) assert.match(logins, /^[A-Za-z0-9-]+( [A-Za-z0-9-]+)*$/, role);
});

test("setup-github.ts makes a team: label for each agreed role but the developer's, and needs: designer with a designer", () => {
  const wowMd = (roles: string) => `---\nroles:\n${roles}---\n`;
  const names = (text: string) => teamLabels(text).map(([name]) => name);
  assert.deepEqual(names(wowMd('  technical-lead: alice\n  developer: bob\n  product-owner: carol\n  sponsor: dan\n')),
    ['team: technical lead', 'team: product owner', 'team: sponsor']);
  assert.deepEqual(names(wowMd('  technical-lead: alice\n  developer: bob\n  designer: erin frank\n')),
    ['team: technical lead', 'team: designer', 'needs: designer']);
  assert.deepEqual(names('# no front matter\n'), []);
});
