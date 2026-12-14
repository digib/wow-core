// What a synced file points to, a project has: each relative Markdown link in one reaches another
// synced file, its links read as check-skills.ts reads them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { test } from 'node:test';
import { links } from '../.agents/skills/documentation/check-skills.ts';
import { synced, technologies } from '../scripts/sync.ts';
import { wow } from './helpers.ts';

/** What in a synced file, at `path` in a project, points to what the project doesn't get: a relative
 * Markdown link to a path not among `paths`, outside code (a template's text to copy, its links the copy's) */
function unreachable(path: string, text: string, paths: Set<string>): string[] {
  return links(text)
    .filter((target) => !paths.has(normalize(join(dirname(path), target))))
    .map((target) => `${path} links ${target}, which a project doesn't get`);
}

test('no synced file points to what a project does not get', () => {
  const files = synced(technologies());
  const paths = new Set(files.keys());
  const found = [...files].flatMap(([path, source]) => unreachable(path, readFileSync(join(wow, source), 'utf8'), paths));
  assert.deepEqual(found, []);
});

test("a link out of what's synced is refused; a project's own path and a URL pass", () => {
  const paths = new Set(['.agents/skills/a/SKILL.md', '.agents/skills/a/template.md', '.agents/skills/b/SKILL.md']);
  const at = '.agents/skills/a/SKILL.md';
  const check = (text: string) => unreachable(at, text, paths);
  assert.deepEqual(check('[the rules](../../../docs/principles.md)'), [`${at} links ../../../docs/principles.md, which a project doesn't get`]);
  assert.deepEqual(check('[the README](../../../README.md#top)'), [`${at} links ../../../README.md, which a project doesn't get`]);
  assert.deepEqual(check('[template](template.md), [b](../b/SKILL.md#x), [spec](https://agentskills.io), [here](#top)'), []);
  assert.deepEqual(check("The project's `docs/glossary.md`"), []);
  assert.deepEqual(check('```markdown\n[area](area.md)\n```'), [], "a template's text to copy");
});
