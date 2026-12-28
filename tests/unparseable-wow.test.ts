/**
 * A WOW.md that doesn't parse (a merge's conflict markers, a mistyped line) never locks a session out:
 * the gate and git's hooks read HEAD's, or the settings at their strictest, each saying so in one line,
 * never a stack trace (GH-5).
 * @covers AC.9.1.1 AC.9.1.2 AC.9.1.3 AC.9.1.4 AC.9.1.5
 */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { filled, git, node, scratch, wow } from './helpers.ts';

const conflicted = '---\n<<<<<<< HEAD\nrepo: example/events\n=======\nrepo: example/other\n>>>>>>> refs/core/1.2.0\ncheck: pnpm test\n---\n';
const stackTrace = /at .*\.ts:\d+|node:internal|^\s+at /m;

/** A repository with WOW.md committed as `committed` and then written as `now`, a synced copy and Codex's settings recorded */
function project(committed: string, now: string): string {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, '.wow'));
  mkdirSync(join(dir, '.claude'));
  writeFileSync(join(dir, 'WOW.md'), committed);
  writeFileSync(join(dir, 'AGENTS.md'), 'synced\n');
  writeFileSync(join(dir, '.claude/settings.json'), '{}\n');
  writeFileSync(join(dir, '.wow/version'), 'sync abc1234\n0123  AGENTS.md\n4567  .claude/settings.json\n');
  // The issues skill's gate, run on every body for GitHub, with the scripts it imports
  cpSync(join(wow, '.agents/skills/issues/gate.ts'), join(dir, '.agents/skills/issues/gate.ts'));
  cpSync(join(wow, '.wow/scripts'), join(dir, '.wow/scripts'), { recursive: true });
  writeFileSync(join(dir, 'pr.md'), filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8')));
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '--no-verify', '-m', 'feat(GH-1): Start');
  writeFileSync(join(dir, 'WOW.md'), now);
  return dir;
}

const claude = (dir: string, input: object) => node(dir, '.wow/scripts/agent-gate.ts', ['claude-code'], JSON.stringify({ ...input, cwd: dir }));
const codex = (dir: string, input: object) => node(dir, '.wow/scripts/agent-gate.ts', ['codex'], JSON.stringify({ ...input, cwd: dir }));
const command = (gate: typeof claude, dir: string, text: string) => gate(dir, gate === claude ? { tool_input: { command: text } } : { tool_name: 'Bash', tool_input: { command: text } });
const edit = (gate: typeof claude, dir: string, file: string) => gate === claude
  ? gate(dir, { tool_name: 'Edit', tool_input: { file_path: join(dir, file) } })
  : gate(dir, { tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${file}\n@@\n-a\n+b\n*** End Patch\n` } });

for (const [name, gate] of [['Claude Code', claude], ['Codex', codex]] as const) {
  test(`${name}: what mends WOW.md is let through while it doesn't parse, HEAD's or not`, () => {
    for (const committed of ['---\nrepo: example/events\ncheck: pnpm test\n---\n', conflicted]) {
      const dir = project(committed, conflicted);
      for (const text of ['git status', 'git checkout HEAD -- WOW.md', 'git add WOW.md', 'git merge --abort', 'gh issue view 5', 'gh issue comment 5 --body "Mended"']) {
        const { status, err } = command(gate, dir, text);
        assert.equal(status, 0, `${text}\n${err}`);
        assert.doesNotMatch(err, stackTrace, text);
      }
      const edited = edit(gate, dir, 'WOW.md');
      assert.equal(edited.status, 0, edited.err);
    }
  });

  test(`${name}: a PR with neither copy parsing is refused in one line naming the file, its line and how to go on`, () => {
    const dir = project(conflicted, conflicted);
    for (const text of ['gh pr create --title "GH-1: Add" --body-file pr.md', 'gh pr ready 12']) {
      const { status, err } = command(gate, dir, text);
      assert.equal(status, 2, text);
      assert.doesNotMatch(err, stackTrace, text);
      assert.match(err, /WOW\.md doesn't parse \(line 2: .+\), nor does HEAD's: fix that line, or git checkout HEAD -- WOW\.md/, text);
      assert.equal(err.match(/WOW\.md doesn't parse/g)?.length, 1, `said once\n${err}`);
    }
  });

  test(`${name}: settings unknown are the strictest: no agent's settings exempt from the synced copies' rule`, () => {
    const dir = project(conflicted, conflicted);
    assert.equal(edit(gate, dir, 'AGENTS.md').status, 2);
    const settings = edit(gate, dir, '.claude/settings.json');
    assert.equal(settings.status, 2, 'no coding agent named, none exempt');
    assert.match(settings.err, /\.claude\/settings\.json is synced from wow/);
  });
}

test("HEAD's WOW.md is read where the working tree's doesn't parse, saying so", () => {
  const dir = project('---\nrepo: example/events\ncheck: pnpm test\n---\n', conflicted);
  // HEAD names a check, so the PR is held to it, not refused for WOW.md
  const { status, err } = claude(dir, { tool_input: { command: 'gh pr create --title "GH-1: Add" --body-file pr.md' } });
  assert.equal(status, 2);
  assert.match(err, /WOW\.md doesn't parse \(line 2: .+\): read as HEAD has it until it's fixed/);
  assert.match(err, /pnpm test hasn't passed on this branch's last commit/);
  // Another repository's PR is that one's: HEAD's repo is read
  assert.equal(claude(dir, { tool_input: { command: 'gh pr ready 12 -R example/other' } }).status, 0);
});

test("git's hooks: a commit and a push with neither copy parsing are refused in one line; with HEAD's, it's said", () => {
  const dir = project(conflicted, conflicted);
  writeFileSync(join(dir, 'README.md'), 'x\n');
  for (const args of [['--commit', 'README.md'], []]) {
    const { status, err } = node(dir, '.wow/scripts/check.ts', args);
    assert.equal(status, 1, args.join(' '));
    assert.doesNotMatch(err, stackTrace, args.join(' '));
    assert.match(err, /^✗ WOW\.md doesn't parse \(line 2: .+\), nor does HEAD's: fix that line, or git checkout HEAD -- WOW\.md$/m);
  }
  const head = project('---\ncheck: "true"\n---\n', conflicted);
  writeFileSync(join(head, 'README.md'), 'x\n');
  const commit = node(head, '.wow/scripts/check.ts', ['--commit', 'README.md']);
  assert.equal(commit.status, 0, commit.err);
  assert.match(commit.err, /WOW\.md doesn't parse \(line 2: .+\): read as HEAD has it until it's fixed/);
});

test('any other error in the gate is refused in one line naming the file, never a stack trace', () => {
  const dir = project('---\n---\n', '---\n---\n');
  // Input that isn't the hook's JSON makes the gate fail where it reads it
  const { status, err } = node(dir, '.wow/scripts/agent-gate.ts', ['claude-code'], 'not json');
  assert.equal(status, 2);
  assert.doesNotMatch(err, stackTrace);
  assert.match(err, /^- The gate failed \(\.wow\/scripts\/agent-gate\.ts:\d+\): .+$/m);
  assert.equal(err.trim().split('\n').length, 1, err);
});

test("a WOW.md that doesn't parse is never committed, HEAD's read or not", () => {
  const dir = project('---\ncheck: "true"\n---\n', conflicted);
  git(dir, 'add', 'WOW.md');
  const { status, err } = node(dir, '.wow/scripts/check.ts', ['--commit', 'WOW.md']);
  assert.equal(status, 1, err);
  assert.match(err, /^✗ WOW\.md as staged doesn't parse \(line 2: .+\): fix that line, then git add WOW\.md$/m);
});

test("the pre-push hook with neither copy parsing refuses in one line", () => {
  const dir = project(conflicted, conflicted);
  const head = git(dir, 'rev-parse', 'HEAD');
  const { status, err } = node(dir, '.wow/scripts/check.ts', ['--push'], `refs/heads/GH-1-x ${head} refs/heads/GH-1-x ${'0'.repeat(40)}\n`);
  assert.equal(status, 1);
  assert.doesNotMatch(err, stackTrace);
  assert.match(err, /^✗ WOW\.md doesn't parse \(line 2: .+\), nor does HEAD's/m);
});

test('the doctor names a WOW.md that doesn\'t parse, never the copy the gate falls back to', () => {
  const dir = project('---\ncheck: "true"\n---\n', conflicted);
  const { out } = node(dir, '.wow/scripts/doctor.ts');
  assert.match(out, /^fail WOW\.md +WOW\.md doesn't parse \(line 2: .+\)$/m);
  assert.match(out, /→ fix that line, or git checkout HEAD -- WOW\.md/);
});

test('settings unknown: every skill gate runs, and a PR naming another repository is held as this one\'s', () => {
  const dir = project(conflicted, conflicted);
  mkdirSync(join(dir, '.agents/skills/demo'));
  writeFileSync(join(dir, '.agents/skills/demo/gate.ts'), "export default { body: () => ['the demo gate read it'] };\n");
  const comment = claude(dir, { tool_input: { command: 'gh issue comment 5 --body "x"' } });
  assert.equal(comment.status, 2);
  assert.match(comment.err, /the demo gate read it/);
  const other = claude(dir, { tool_input: { command: 'gh pr ready 12 -R example/other' } });
  assert.equal(other.status, 2);
  assert.match(other.err, /WOW\.md doesn't parse/);
});
