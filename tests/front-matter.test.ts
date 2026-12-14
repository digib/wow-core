import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../.wow/scripts/front-matter.ts';

const fm = (lines: string[]) => parse(['---', ...lines, '---', '', '# Body'].join('\n'));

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
