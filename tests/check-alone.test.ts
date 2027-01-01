/**
 * @userStory Story 27: A check is reported by its own answer
 * @covers AC.27.1.1 AC.27.1.2 AC.27.1.3 AC.27.1.4 AC.27.2.1 AC.27.2.2 AC.27.2.3
 */
// The check as its command's only step (#257): a tool may move a command to the background while it
// runs, and its notice then gives the last step's exit code, so `check; echo "exit $?"` reports a failed
// check as passed. testing says so and its examples do it; the gate refuses the check followed by
// another command, and Claude Code's adapter calls the gate on it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { checkFollowed } from '../.wow/scripts/gates.ts';
import { git, node, scratch, wow } from './helpers.ts';

const read = (file: string) => readFileSync(join(wow, file), 'utf8');
/** A file's text as one line a sentence can be matched in, whatever its wrapping */
const flat = (text: string) => text.replace(/\s+/g, ' ');
const testing = read('.agents/skills/testing/SKILL.md');
/** A part of testing, from its heading to the next */
const part = (heading: string) => testing.match(new RegExp(`\\n## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`))?.[0] ?? '';

test("testing's Judging a check runs the check alone, its log read in a command of its own, and says why (AC.27.1.1)", () => {
  const judging = part('Judging a check');
  assert.ok(judging, 'no "Judging a check" in testing');
  assert.match(judging, /\n```bash\n(?:#.*\n)*node \.wow\/scripts\/check\.ts > "\$scratch\/check\.log" 2>&1\n```/);
  assert.match(judging, /\n```bash\ngrep -nE "\^✓ Checked\|[^\n]*" "\$scratch\/check\.log"\n```/);
  const words = flat(judging);
  assert.match(words, /its command's only step/);
  assert.match(words, /a command of its own/);
  assert.match(words, /may move any command to the background/);
  assert.match(words, /last step's exit code/);
});

/** Every Markdown file wow ships or writes by, below the directory */
function markdown(dir: string): string[] {
  return readdirSync(join(wow, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.git')) return [];
    if (statSync(join(wow, path)).isDirectory()) return markdown(path);
    return name.endsWith('.md') ? [path] : [];
  });
}

test('an example is read in a fence indented in a list or of tildes, and in code wrapped across a line (AC.27.1.2)', () => {
  assert.equal(checkFollowed('pnpm run check; echo "exit $?"'), 'pnpm run check');
  const fence = /^[ \t]*(`{3,}|~{3,})([\w-]*)\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm;
  for (const text of ['- a step:\n\n  ```bash\n  pnpm run check | tail\n  ```\n', '~~~sh\npnpm run check | tail\n~~~\n']) {
    assert.match([...text.matchAll(fence)][0]?.[3] ?? '', /pnpm run check \| tail/, text);
  }
});

test("no skill's example follows the check by another command (AC.27.1.2)", () => {
  const files = ['.agents', 'stack', 'places', 'templates', 'coding-agents', 'docs'].flatMap(markdown).concat('AGENTS.md', 'README.md');
  assert.ok(files.includes('.agents/skills/testing/SKILL.md'), relative(wow, files[0] ?? ''));
  const found: string[] = [];
  for (const file of files) {
    const text = read(file);
    // Every fence paired, indented in a list or not, whatever its language, so a block's closing fence
    // never opens the next; a line's code may wrap, and is read as the one line it is
    const fence = /^[ \t]*(`{3,}|~{3,})([\w-]*)\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm;
    const blocks = [...text.matchAll(fence)].filter((block) => /^(bash|sh|shell|console|)$/.test(block[2])).map((block) => block[3]);
    const spans = [...text.replace(fence, '').matchAll(/`([^`]+)`/g)].map((span) => span[1].replace(/\s*\n\s*/g, ' '));
    for (const example of [...blocks, ...spans]) {
      const check = checkFollowed(example);
      if (check) found.push(`${file}: ${example.trim().split('\n')[0]}`);
    }
  }
  assert.deepEqual(found, []);
});

test('"passed" is said only from the check\'s own answer, never a notice (AC.27.1.3)', () => {
  const words = flat(part('Judging a check'));
  assert.match(words, /"[Pp]assed" only from the check's own answer/);
  assert.match(words, /`✓ Checked` line/);
  assert.match(words, /never from a task's notice/);
  assert.match(words, /[Nn]o `✓ Checked` line, not passed/);
});

test("While something runs says a task's notice says the run ended, not that it passed (AC.27.1.4)", () => {
  assert.match(flat(part('While something runs')), /the notice says the run ended, not that it passed/);
});

// The gate in a made-up project, as Claude Code's hook runs it
const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
writeFileSync(join(repo, 'WOW.md'), '---\nrepo: example/events\ncheck: pnpm test\n---\n');
const gate = (command: string) => node(repo, '.wow/scripts/agent-gate.ts', ['claude-code'], JSON.stringify({ tool_input: { command }, cwd: repo }));

test('the gate refuses the check followed by another command, naming what to run instead (AC.27.2.1)', () => {
  for (const command of [
    'node .wow/scripts/check.ts > "$S/check.log" 2>&1; echo "exit=$?"',
    'pnpm run check > log; grep -n error log',
    'pnpm run check | tail -3',
    'pnpm check |& tail',
    'pnpm run check || true',
    'node .wow/scripts/check.ts &',
    'node .wow/scripts/check.ts\necho "exit $?"',
    'cd packages/web && pnpm run check > log 2>&1; echo $?',
    'set -o pipefail; pnpm run check 2>&1 | tee log',
    'git status; CI=1 pnpm run check --silent; echo done',
    '{ pnpm run check; echo x; }',
    '(pnpm run check); echo x',
    'time pnpm run check; echo x',
    'env CI=1 pnpm run check; echo x',
    'nohup pnpm run check > log &',
    '! pnpm run check; echo',
    'if pnpm run check; then echo ok; fi',
    'pnpm -s run check; echo',
    'pnpm  run  check |  tail',
    'node ./.wow/scripts/check.ts; echo',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, /its command's only step/, command);
    assert.match(err, /node \.wow\/scripts\/check\.ts > "\$scratch\/check\.log" 2>&1/, command);
    assert.match(err, /`testing`, Judging a check/, command);
  }
});

test('the check alone, redirected, followed by &&, piped into, or only named, is let through (AC.27.2.2)', () => {
  for (const command of [
    'node .wow/scripts/check.ts',
    'node .wow/scripts/check.ts > "$S/check.log" 2>&1',
    'pnpm run check &> log',
    'pnpm run check >log 2>&1\n',
    'pnpm run check && echo passed',
    'cd web && pnpm check > log 2>&1 && grep -c ✓ log',
    'echo y | pnpm run check',
    'git commit -m "docs: pnpm run check; echo ran"',
    "cat > x.md <<'EOF'\npnpm run check | tail\nEOF\ngit status",
    'git status # pnpm run check; echo',
    'pnpm run check:links; echo done',
    'pnpm run checkout | tail',
    'pnpm run check;',
    'pnpm run check > log 2>&1 ; # then read the log',
    'pnpm run check\r\n# then read the log\r\n',
    'pnpm run check \\\n  > log 2>&1',
    'pnpm run check >log 2>&1 \\\n  && echo ok',
    'pnpm run check <<EOF\ny\nEOF',
    '(pnpm run check)',
    '{ pnpm run check; }',
    'time pnpm run check',
    'echo pnpm run check; ls',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test("Claude Code's adapter calls the gate before the check; Codex's before every shell command (AC.27.2.3)", () => {
  const wanted = ['Bash(node .wow/scripts/check.ts*)', 'Bash(pnpm run check*)', 'Bash(pnpm check*)'];
  for (const file of ['coding-agents/claude-code/project/.claude/settings.json', '.claude/settings.json']) {
    const bash = JSON.parse(read(file)).hooks.PreToolUse.find((entry: { matcher: string }) => entry.matcher === 'Bash');
    const rules = bash.hooks.filter((hook: { command: string }) => /agent-gate\.ts" claude-code/.test(hook.command)).map((hook: { if: string }) => hook.if);
    for (const rule of wanted) assert.ok(rules.includes(rule), `${file} has no hook ${rule}`);
  }
  const readme = flat(read('coding-agents/claude-code/README.md'));
  assert.match(readme, /`rm`, the check \(`node \.wow\/scripts\/check\.ts`, `pnpm run check`, `pnpm check`\), each an `if` rule/);
  const codex = JSON.parse(read('coding-agents/codex/project/.codex/hooks.json')).hooks.PreToolUse.find((entry: { matcher: string }) => entry.matcher === '^Bash$');
  assert.ok(codex && !codex.hooks[0].if, "Codex's gate isn't called before every shell command");
});
