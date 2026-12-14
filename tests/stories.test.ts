// ux's check-stories.ts on a made-up project that passes (tests/fixtures/stories/), and on copies each
// breaking one rule, refused and named
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { edit, node, scratch, wow } from './helpers.ts';

const root = scratch();
const docs = 'docs/user-stories';
let s = '';
/** A fresh copy of the made-up project */
function fresh(): string {
  s = join(root, `p${Math.random().toString(36).slice(2)}`);
  cpSync(join(wow, 'tests/fixtures/stories'), s, { recursive: true });
  return s;
}
const stories = () => node(s, '.agents/skills/ux/check-stories.ts');
const change = (file: string, from: RegExp | string, to: string) => edit(join(s, file), (text) => text.replace(from, to));
function refuses(what: string) {
  const { status, err } = stories();
  assert.equal(status, 1, `accepted, though it should name '${what}'`);
  assert.ok(err.includes(what), `refused, without naming '${what}':\n${err}`);
}

test('the made-up stories pass', () => {
  fresh();
  const { status, out, err } = stories();
  assert.equal(status, 0, err);
  assert.match(out, /Stories, journeys and tests agree: 3 stories/);
});

test('a copy breaking each rule is refused, naming it', () => {
  fresh(); change(`${docs}/README.md`, /^\| 3:.*\n/m, '');
  refuses("Story 3 isn't in the index");
  fresh(); change(`${docs}/README.md`, /^(\| 3:.*)\(events\.md\)/m, '$1(search.md)');
  refuses('Story 3 is under search.md, but in events.md');
  fresh(); edit(join(s, docs, 'README.md'), (t) => `${t}| 4: Copy an event | [events.md](events.md) | | |\n`);
  refuses('Story 4 has no file');
  fresh(); change(`${docs}/events.md`, /^\*\*As an\*\* organizer's staff/m, '**As an** organizer');
  refuses('Story 1\'s **As a** "organizer, with the programme ready" starts with no role');
  fresh(); change(`${docs}/README.md`, /^(- \*\*A visitor.*)$/m, '$1\n- **An admin:** runs the product.');
  refuses('the role "An admin" is on no journey\'s step');
  fresh(); change(`${docs}/journeys.md`, '`AC.2.1.2`', '`AC.2.1.9`');
  refuses('names AC.2.1.9, which no story has');
  fresh(); change(`${docs}/journeys.md`, /^(\*\*Tests\*\*.*)$/m, '$1 `tests/e2e/gone.spec.ts`');
  refuses("lists tests/e2e/gone.spec.ts, which doesn't exist");
  fresh(); change(`${docs}/journeys.md`, /^(\*\*Tests\*\*.*)$/m, '$1 `tests/e2e/admin.spec.ts`');
  writeFileSync(join(s, 'tests/e2e/admin.spec.ts'), "test('x', () => {});\n");
  refuses('lists tests/e2e/admin.spec.ts, which tags none of its criteria');
  fresh(); change(`${docs}/README.md`, /^(\| 1:.*)\[An event.s week\]\(journeys\.md#an-events-week\)/m, '$1');
  refuses('Story 1\'s journeys miss "An event\'s week"');
  fresh(); change(`${docs}/README.md`, /^(\| 2:.*)an-events-week/m, '$1a-quiet-week');
  refuses("Story 2's journeys list #a-quiet-week, which is no journey's heading");
  fresh(); change(`${docs}/README.md`, /^(\| 3:.*)`tests\/integration\/close-events\.test\.ts`/m, '$1');
  refuses("Story 3's tests miss tests/integration/close-events.test.ts");
  fresh(); change(`${docs}/README.md`, /^(\| 3:.*`tests\/integration\/close-events\.test\.ts`)/m, '$1 `tests/e2e/events.spec.ts`');
  refuses("Story 3's tests list tests/e2e/events.spec.ts, which tags none of its criteria");
  fresh(); change(`${docs}/search.md`, /^- \[ \] `AC\.2\.1\.2`/m, '- [x] `AC.2.1.2`');
  refuses("AC.2.1.2 is ticked, but no test's @covers tags it");
  fresh(); change('tests/e2e/events.spec.ts', '@covers AC.2.1.1', '@covers AC.2.1.1 AC.2.1.7');
  refuses('@covers AC.2.1.7 names no criterion');
});

test("a tag is read only on a comment's line, and a fixtures folder not at all", () => {
  fresh();
  mkdirSync(join(s, 'tests/fixtures'), { recursive: true });
  writeFileSync(join(s, 'tests/fixtures/made-up.test.ts'), '/**\n * @covers AC.9.1.1\n */\n');
  writeFileSync(join(s, 'tests/text.test.ts'), "const tag = '@covers AC.9.1.2';\n");
  const { status, err } = stories();
  assert.equal(status, 0, err);
  writeFileSync(join(s, 'tests/text.test.ts'), '// @covers AC.9.1.2\n');
  refuses('@covers AC.9.1.2 names no criterion');
});

test('stories where WOW.md says they are', () => {
  fresh();
  renameSync(join(s, docs), join(s, 'docs/stories'));
  writeFileSync(join(s, 'WOW.md'), '---\nstories: docs/stories/   # moved\n---\n');
  const { status, err } = stories();
  assert.equal(status, 0, err);
});

test('no stories: nothing to check; no index: refused', () => {
  fresh();
  rmSync(join(s, 'docs'), { recursive: true });
  assert.match(stories().out, /No docs\/user-stories\/: no stories to check/);
  mkdirSync(join(s, docs), { recursive: true });
  const { status, err } = stories();
  assert.equal(status, 1);
  assert.match(err, /README\.md: no index of the stories/);
});
