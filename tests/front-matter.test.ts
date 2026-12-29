import assert from 'node:assert/strict';
import { test } from 'node:test';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, settings, type Settings } from '../.wow/scripts/front-matter.ts';
import { repos } from '../.wow/scripts/repos.ts';
import { git, scratch } from './helpers.ts';

const fm = (lines: string[]) => parse(['---', ...lines, '---', '', '# Body'].join('\n'));
const parsed = (data: Settings['data']): Settings => ({ data, text: '', from: 'file', note: '' });

test('plain, quoted and commented values', () => {
  const { data, body } = fm(['name: testing', 'check: pnpm run check   # a comment', 'a: "quoted # not a comment"', "b: 'it''s'", 'c: "esc \\" aped"']);
  assert.equal(data.get('name'), 'testing');
  assert.equal(data.get('check'), 'pnpm run check');
  assert.equal(data.get('a'), 'quoted # not a comment');
  assert.equal(data.get('b'), "it's");
  assert.equal(data.get('c'), 'esc " aped');
  assert.equal(body, '\n# Body');
});

test('lists in block and flow style, and one level of map', () => {
  const { data } = fm(['skip:', '  - .agents/skills/ux/   # no users', '  - .github/pull_request_template.md', 'flow: [a, "b", c]', 'none: []', 'metadata:', '  beside: testing', '  area: "tests"']);
  assert.deepEqual(data.get('skip'), ['.agents/skills/ux/', '.github/pull_request_template.md']);
  assert.deepEqual(data.get('flow'), ['a', 'b', 'c']);
  assert.deepEqual(data.get('none'), []);
  assert.deepEqual(data.get('metadata'), { beside: 'testing', area: 'tests' });
});

test('a folded or literal block kept as its indicator', () => {
  const { data } = fm(['description: >', '  folded over', '  two lines', 'name: x']);
  assert.equal(data.get('description'), '>');
  assert.equal(data.get('name'), 'x');
});

test("refused, with the line: what wow doesn't write, and what YAML refuses", () => {
  assert.throws(() => fm(['a: b: c']), /line 2: ": " in a value that isn't quoted/);
  assert.throws(() => fm(['a: "open']), /line 2: the quote isn't closed/);
  assert.throws(() => fm(['  indented: x']), /line 2: not a key: value/);
  assert.throws(() => fm(['m:', '  - item', '  k: v']), /line 4: under m/);
  assert.throws(() => parse('---\nname: x\n'), /no closing ---/);
});

test('no front matter: the whole text is the body', () => {
  assert.deepEqual(parse('# Title\n'), { data: new Map(), body: '# Title\n' });
});

/**
 * @userStory Story 14: A session reads the product's other repositories
 * @covers AC.14.1.1
 */
test("repos: a map of owner/name to a clone's path, ../<name> where none is written, the two forms mixed (#217)", () => {
  const { data } = fm(['repos:                       # the product\'s other repositories', '  example/events-business:', '  example/infra: ../servers   # where it differs', '  example/wow.config:', 'name: x']);
  assert.deepEqual(data.get('repos'), { 'example/events-business': '', 'example/infra': '../servers', 'example/wow.config': '' });
  assert.deepEqual([...repos(parsed(data))], [['example/events-business', '../events-business'], ['example/infra', '../servers'], ['example/wow.config', '../wow.config']]);
  assert.deepEqual([...repos(parsed(fm(['name: x']).data))], []);
  assert.deepEqual([...repos(parsed(fm(['repos:']).data))], []);
});

// @covers AC.14.1.1
test("repos: refused, with the line: a duplicate, a null, a missing space, a list, a key that isn't owner/name (#217)", () => {
  assert.throws(() => fm(['repos:', '  example/infra:', '  example/infra: ../infra']), /line 4: example\/infra twice under repos/);
  assert.throws(() => fm(['repos:', '  example/infra: ~']), /line 3: .*null/);
  assert.throws(() => fm(['repos:', '  example/infra: null']), /line 3: .*null/);
  assert.throws(() => fm(['repos:', '  example/infra:../infra']), /line 3: under repos/);
  assert.throws(() => fm(['metadata:', '  sub:', '    x: y']), /line 4: under metadata, .*deeper/, 'a deeper map flattened');
  assert.throws(() => fm(['skip:', '  - a', '    - b']), /line 4: under skip/);
  assert.throws(() => repos(parsed(fm(['repos:', '  - example/infra']).data)), /WOW.md's repos: .*owner\/name: path/);
  assert.throws(() => repos(parsed(fm(['repos:', '  infra: ../infra']).data)), /WOW.md's repos: "infra" isn't an owner\/name/);
  assert.throws(() => repos(parsed(fm(['repos: example/infra']).data)), /WOW.md's repos: .*owner\/name: path/);
});

// @covers AC.14.1.1
test("repos: a WOW.md that doesn't parse lists no clone to the gate, its strictest, never more (#217)", () => {
  const dir = scratch();
  git(dir, 'init', '-q');
  writeFileSync(join(dir, 'WOW.md'), '---\nrepos:\n  example/infra:../infra\n---\n');
  const read = settings(join(dir, 'WOW.md'));
  assert.equal(read.from, 'unknown');
  assert.deepEqual([...repos(read)], []);
});
