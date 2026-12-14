// A skill's gate (its gate.ts) reaches the check's runner and the gate only where the skill is taken
// (gates.ts), shown with a made-up skill.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { git, node, scratch } from './helpers.ts';

const GATE = '.agents/skills/tone/gate.ts';
/** A made-up skill's gate: no "obviously", staged, on the branch or in a body */
const TONE = `import { readFileSync } from 'node:fs';
const found = (text: string, where: string) => (text.includes('obviously') ? [\`\${where}: "obviously" explains nothing\`] : []);
export default {
  commit: (files: string[]) => files.flatMap((file) => found(readFileSync(file, 'utf8'), file)),
  branch: async () => found(readFileSync('README.md', 'utf8'), 'the branch'),
  body: (text: string) => found(text, 'the body'),
};
`;

/** A repository whose check passes, with the made-up skill and a README the skill refuses */
function repository(gate = TONE, wowFile = '---\ncheck: "true"\n---\n'): string {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, dirname(GATE)), { recursive: true });
  writeFileSync(join(dir, GATE), gate);
  writeFileSync(join(dir, 'WOW.md'), wowFile);
  writeFileSync(join(dir, 'README.md'), 'It obviously works.\n');
  git(dir, 'add', '-A');
  return dir;
}
const commit = (dir: string) => node(dir, '.wow/scripts/check.ts', ['--commit', 'README.md']);
const posts = (dir: string, command: string) => node(dir, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: dir }));
const POST = 'gh issue comment 12 --body "It obviously works."';

test("a taken skill's gate refuses at a commit, before the check and in a body for GitHub, each naming the skill", () => {
  const dir = repository();
  const staged = commit(dir);
  assert.equal(staged.status, 1);
  assert.match(staged.err, /✗ README\.md: "obviously" explains nothing \(`tone`'s gate\)/);
  const branch = node(dir, '.wow/scripts/check.ts');
  assert.equal(branch.status, 1);
  assert.match(branch.err, /✗ the branch: .* \(`tone`'s gate\)/);
  const body = posts(dir, POST);
  assert.equal(body.status, 2);
  assert.match(body.err, /the body: .* \(`tone`'s gate\)/);
  assert.equal(posts(dir, 'gh issue comment 12 --body "It works."').status, 0);
});

test("a skill under WOW.md's skip has its gate left alone, a copy still there and broken included", () => {
  const dir = repository('this is not TypeScript', '---\ncheck: "true"\nskip:\n  - .agents/skills/tone/\n---\n');
  assert.equal(commit(dir).status, 0);
  const branch = node(dir, '.wow/scripts/check.ts');
  assert.equal(branch.status, 0, branch.err);
  assert.equal(posts(dir, POST).status, 0);
});

test("a gate.ts that can't be loaded, or that fails, refuses, naming its file", () => {
  const broken = commit(repository('this is not TypeScript'));
  assert.equal(broken.status, 1);
  assert.match(broken.err, /✗ \.agents\/skills\/tone\/gate\.ts couldn't run/);
  const failing = repository("export default { body: () => { throw new Error('no network'); } };\n");
  assert.equal(commit(failing).status, 0, 'a moment the skill has no check for passes');
  const body = posts(failing, POST);
  assert.equal(body.status, 2);
  assert.match(body.err, /gate\.ts couldn't run \(no network\)/);
});

test('a repository with no skills, or none with a gate, is held to none', () => {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'README.md'), 'It obviously works.\n');
  git(dir, 'add', '-A');
  assert.equal(commit(dir).status, 0);
  assert.equal(posts(dir, POST).status, 0);
});
