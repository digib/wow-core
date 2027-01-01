/**
 * @userStory Story 16: The default branch is never rewritten from a session
 */
// Claude Code's hook before a Bash command (.wow/scripts/agent-gate.ts): a PR's body file it can't read
// yet is a refusal saying what to do, never a crash; only a command that opens a PR, or marks one
// ready, is held to the PR's checks, never words naming it in a heredoc, quoted text or a comment; the
// check, the repository and the body's sections are the project's (WOW.md, its PR template); and what
// the project adds in scripts/gate.local.ts is refused too
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fakeGh, filled, git, groupless, node, NO_SUB_ISSUES, scratch, sibling, wow } from './helpers.ts';

const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
writeFileSync(join(repo, 'WOW.md'), '---\nrepo: example/events\ncheck: pnpm test\n---\n');
git(repo, 'add', 'WOW.md');
git(repo, 'commit', '-q', '-m', 'feat(GH-1): Start');
writeFileSync(join(repo, 'pr.md'), filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8')));

/** The hook run on a command in the scratch repository, as Claude Code runs it, with a gh that knows only that the
 * issue a body closes has no sub-issues (digib/wow-core#285) */
const bare = groupless();
const gate = (command: string, cwd = repo) => node(repo, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd }), bare.env);

const unreadable = /can't be read before the command runs: write it first, then pass its literal path to --body-file/;

function refusesBodyFile(command: string, path: string): void {
  const { status, err } = gate(command);
  assert.equal(status, 2, err);
  assert.doesNotMatch(err, /ENOENT|EISDIR|at .*\.ts:\d+/);
  assert.match(err, unreadable);
  assert.ok(err.includes(path), err);
}

test('a body file in a variable, under ~, missing or written by the same command is refused, not a crash', () => {
  refusesBodyFile('S=/tmp/x && printf "body" > $S/pr.md && gh pr create --title "Add" --body-file $S/pr.md', '$S/pr.md');
  refusesBodyFile('gh pr create --title Add --body-file "${S}/pr.md"', '${S}/pr.md');
  refusesBodyFile('gh pr create --title Add --body-file `mktemp`', '`mktemp`');
  refusesBodyFile('gh pr create --title Add --body-file ~/pr.md', '~/pr.md');
  refusesBodyFile('gh pr create --title Add -F prr.md', 'prr.md');
  refusesBodyFile('printf "body" > new.md && gh pr create --title Add --body-file=new.md', 'new.md');
  refusesBodyFile('gh pr create --title Add --body-file .', '.');
});

test("a readable body file is checked: only the check that hasn't run is refused", () => {
  for (const command of [
    'gh pr create --title Add --body-file pr.md',
    'cd . && gh pr create --title Add --body-file "pr.md"',
    "git status; gh pr create --title 'Says --body-file $S/x.md' --body-file pr.md",
    'GH_REPO=example/events gh pr create --body-file pr.md',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, /pnpm test hasn't passed on this branch's last commit \([0-9a-f]{7}\): run node \.wow\/scripts\/check\.ts/, command);
    assert.doesNotMatch(err, unreadable, command);
    assert.doesNotMatch(err, /## Testing/, command);
    assert.doesNotMatch(err, /Review doesn't say/, command);
  }
});

test('a PR without a body file is still told to write one', () => {
  assert.match(gate('gh pr create --title Add --body "Closes #1"').err, /pass it as --body-file <file>/);
  assert.match(gate('gh pr create --title Add --body-file -').err, /pass it as --body-file <file>/);
});

test('words naming the PR command in a heredoc, quoted text or a comment open no PR', () => {
  for (const command of [
    "cat > issue.md <<'EOF'\nThe gate crashed on gh pr create --body-file $S/pr.md, which doesn't exist.\nEOF\ngh issue create --body-file pr.md",
    'cat > 1.md <<-EOF\n\tgh pr create --body-file $n.md\n\tEOF\nfor n in 1; do gh issue comment 100 --body-file pr.md; done',
    'gh issue comment 100 --body "run gh pr create --body-file $S/pr.md"',
    "gh issue comment 100 --body 'then; gh pr ready 12'",
    'git status # then gh pr create --body-file $S/pr.md',
    'echo gh pr create --body-file $S/pr.md',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test('the PR command is found after &&, ||, ;, | and a new line', () => {
  for (const separator of [' && ', ' || ', '; ', ' | ', '\n']) {
    const { status, err } = gate(`git status${separator}gh pr create --body-file $S/pr.md`);
    assert.equal(status, 2, JSON.stringify(separator));
    assert.match(err, unreadable);
  }
});

const typed = /^- The PR's title must be 'GH-<issue>: Description'.*commit's type/m;
const untitled = /^- Give the PR its title with --title\. The PR's title must be 'GH-<issue>: Description'/m;
const titled = /PR's title|PR its title/;

test("a PR's title is checked when it's created or edited, and always written (digib/wow#529)", () => {
  assert.match(gate('gh pr create --title "feat(GH-1): Add" --body-file pr.md').err, typed);
  assert.match(gate("gh pr create -t 'fix: Add' --body-file pr.md").err, typed);
  assert.match(gate('gh pr create --title=Add --body-file pr.md').err, /^- The PR's title must be 'GH-<issue>: Description'/m);
  assert.match(gate('gh pr create --body-file pr.md').err, untitled);
  assert.match(gate('gh pr create --fill').err, untitled);
  assert.match(gate('gh pr create --draft --fill').err, untitled);
  assert.match(gate('gh pr create --title "$TITLE" --body-file pr.md').err, /^- The PR's title \$TITLE can't be read before the command runs: write it as it is, in single quotes$/m);
  for (const command of ['gh pr create --title "GH-1: Add a filter" --body-file pr.md', "gh pr create -t 'GH-1: Add' --body-file pr.md",
    "gh pr create -t 'GH-1: Check `--title` for $5' --body-file pr.md"]) {
    assert.doesNotMatch(gate(command).err, titled, command);
  }
  assert.match(gate('gh pr edit 12 --title "feat(GH-12): Add"').err, typed);
  assert.equal(gate('gh pr edit 12 --title "GH-12: Add a filter"').status, 0);
  assert.equal(gate('gh pr edit 12 --add-label bug').status, 0);
  // WOW.md's keys are read only for a title: an edit without one passes whatever they say
  const wowMd = readFileSync(join(repo, 'WOW.md'), 'utf8');
  writeFileSync(join(repo, 'WOW.md'), `${wowMd.replace(/---\n$/, '')}keys:\n  gh: github\n---\n`);
  try {
    assert.equal(gate('gh pr edit 12 --add-label bug').status, 0);
    assert.match(gate('gh pr edit 12 --title "GH-12: Add"').err, /^- WOW\.md: WOW\.md's key "gh"/m);
  } finally {
    writeFileSync(join(repo, 'WOW.md'), wowMd);
  }
  // another repository's PR is that one's to check
  assert.equal(gate('gh pr edit 3 -R other/repo --title "feat: Add"').status, 0);
  assert.equal(gate('gh pr create -R other/repo --fill').status, 0);
  // a title only named in a comment's body is none
  assert.equal(gate('gh issue comment 100 --body "gh pr edit 3 --title feat: x"').status, 0);
});

test('a draft, and a flag only named in quoted text, are told apart', () => {
  assert.equal(gate("gh pr create --draft --title 'GH-1: Add' --body-file pr.md").status, 0);
  assert.match(gate('gh pr create --title "not --draft" --body-file $S/pr.md').err, unreadable);
  assert.equal(gate('gh pr create -R other/repo --body-file pr.md').status, 0);
  assert.equal(gate('gh pr create -R other/example/events --body-file $S/pr.md').status, 2);
  assert.equal(gate('gh pr create -R notexample/events --body-file pr.md').status, 0);
  assert.match(gate('gh pr create -R example/events --body-file $S/pr.md').err, unreadable);
  assert.match(gate('gh pr create -R https://github.com/Example/Events.git --body-file $S/pr.md').err, unreadable);
  assert.match(gate('gh pr create -R git@github.com:example/events.git --body-file $S/pr.md').err, unreadable);
});

test("the body is held to the project's PR template's sections, wow's where it has none", () => {
  writeFileSync(join(repo, 'short.md'), 'Closes #12\n\n## What changed\n\nA filter.\n');
  assert.match(gate('gh pr create --body-file short.md').err, /no '## Testing' section/);
  mkdirSync(join(repo, '.github'), { recursive: true });
  writeFileSync(join(repo, '.github/pull_request_template.md'), '# Summary\n\nCloses #\n\n## What changed\n\n## Screenshots (if any)\n');
  try {
    const { err } = gate('gh pr create --body-file short.md');
    assert.doesNotMatch(err, /## Testing/);
    assert.match(err, /no '## Screenshots \(if any\)' section/);
  } finally {
    rmSync(join(repo, '.github'), { recursive: true });
  }
});

test('from a subdirectory, WOW.md is read at the root and the body file where the command runs', () => {
  mkdirSync(join(repo, 'docs'), { recursive: true });
  writeFileSync(join(repo, 'docs/pr.md'), readFileSync(join(repo, 'pr.md')));
  const { status, err } = gate('gh pr create --body-file pr.md', join(repo, 'docs'));
  assert.equal(status, 2);
  assert.match(err, /^- pnpm test hasn't passed/m);
  assert.doesNotMatch(err, unreadable);
});

test("what the project adds in scripts/gate.local.ts is refused beside the gate's own", () => {
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  writeFileSync(join(repo, 'scripts/gate.local.ts'), "export default ({ command, pr, root }: { command: string; pr: string | null; root: string }) =>\n  pr === 'create' && root ? [`Run the end-to-end tests first (${command.length})`] : [];\n");
  try {
    assert.match(gate('gh pr create --body-file pr.md').err, /^- Run the end-to-end tests first \(\d+\)$/m);
    assert.equal(gate('git status').status, 0);
  } finally {
    rmSync(join(repo, 'scripts'), { recursive: true });
  }
});

// @covers AC.9.1.6
test("outside a repository, a git command passes with nothing of git's printed, and skipping the hooks is still refused", () => {
  const outside = scratch();
  const clone = gate('git clone https://example.test/events.git', outside);
  assert.equal(clone.status, 0, clone.err);
  assert.equal(clone.err, '');
  // A repository git can't read isn't "outside" in silence: git's line is still said
  git(outside, 'init', '-q');
  writeFileSync(join(outside, '.git/config'), '[core\n');
  assert.match(gate('git status', outside).err, /^- fatal: bad config/m);
  rmSync(join(outside, '.git'), { recursive: true });
  const nowhere = node(repo, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command: 'git status' }, cwd: outside }), { GIT_DIR: join(outside, 'none') });
  assert.match(nowhere.err, /^- fatal: not a git repository: /m);
  assert.equal(gate('git commit --no-verify -m x', outside).status, 2);
});

const skipping = /Git's hooks can't be skipped by a coding agent/;

test('skipping the hooks is refused bare, as a quoted word and in the command bash -c, sh -c or eval runs', () => {
  for (const command of [
    'git commit --no-verify -m x',
    'git commit -n -m x',
    'git commit -anm x',
    'git push --no-verify',
    'LEFTHOOK=0 git commit -m x',
    'LEFTHOOK_EXCLUDE=lint git push',
    'git -c core.hooksPath=/dev/null commit -m x',
    'git config core.hooksPath /dev/null',
    'git commit "--no-verify" -m x',
    "git -c 'core.hooksPath=/dev/null' commit -m x",
    'bash -c "git commit --no-verify -m x"',
    "sh -c 'git commit -n -m x'",
    'bash -c "LEFTHOOK=0 git push"',
    "eval 'git -c core.hooksPath=/dev/null push'",
    'cd . && bash -lc "git commit -am x --no-verify"',
    'echo "done: $(git commit --no-verify -m x)"',
    'echo "done: `git push --no-verify`"',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, skipping, command);
  }
});

test('text only naming a way to skip the hooks, in quotes, a heredoc or a comment, is no skip', () => {
  for (const command of [
    'gh issue comment 12 --body "Never commit with --no-verify"',
    "gh issue create --title 'Refuse LEFTHOOK=0 and core.hooksPath=x' --body-file pr.md",
    'git commit -m "fix: refuse --no-verify"',
    'git commit -m "see -n and -an"',
    "cat > note.md <<'EOF'\nNever git commit --no-verify, nor LEFTHOOK=0.\nEOF\ngh issue comment 12 --body-file pr.md",
    'cat > note.md <<EOF\ngit commit -n\nEOF',
    'git status # never --no-verify',
    'git config --get core.hooksPath',
    `bash -c "gh issue comment 12 --body 'Never --no-verify'"`,
    'gh issue comment 12 --body "🚫 Never commit with --no-verify, nor LEFTHOOK=0"',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test('a project whose WOW.md names no check is told to set one', () => {
  const bare = join(repo, 'WOW.md');
  const kept = readFileSync(bare, 'utf8');
  writeFileSync(bare, '---\ncheck: <command>\n---\n');
  try {
    assert.match(gate('gh pr create --body-file pr.md').err, /WOW\.md names no check: set `check:`/);
  } finally {
    writeFileSync(bare, kept);
  }
});

// A fake gh: an open PR's head is a file named for its branch in `open`, holding the
// line gh prints for it; a file named `fail` makes every call fail with its text
const gh = fakeGh((fake) => `${NO_SUB_ISSUES}if [ -f "${fake}/fail" ]; then cat "${fake}/fail" >&2; exit 1; fi
while [ $# -gt 0 ]; do [ "$1" = --head ] && head=$2; shift; done
[ -f "${fake}/open/$head" ] && cat "${fake}/open/$head"
exit 0
`);
const fake = gh.dir;
mkdirSync(join(fake, 'open'));
writeFileSync(join(fake, 'open/GH-12-search'), '#13 https://github.com/example/events/pull/13\n');
const push = (command: string) => node(repo, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd: repo }), gh.env);
const calls = () => { try { return gh.calls(); } finally { gh.forget(); } };

test("deleting the branch an open PR has as its head is refused, naming the PR", () => {
  for (const command of [
    'git push origin --delete GH-12-search',
    'git push --delete origin GH-12-search',
    'git push -d origin GH-11-done GH-12-search',
    'git push origin :GH-12-search',
    'git push origin +:refs/heads/GH-12-search',
    'gh pr view 13 --json mergedAt && git push origin --delete GH-12-search',
    'git switch main && git branch -D GH-12-search && git push origin --delete "GH-12-search" && git fetch --prune',
  ]) {
    const { status, err } = push(command);
    assert.equal(status, 2, command);
    assert.match(err, /^- GH-12-search is the head of open PR #13 https:\/\/github\.com\/example\/events\/pull\/13: delete it once the PR has merged/m, command);
    assert.doesNotMatch(err, /GH-11-done/, command);
  }
  calls();
});

test('deleting a merged branch passes, and gh is asked only for a push that deletes', () => {
  assert.equal(push('git push origin --delete GH-11-done').status, 0);
  assert.match(calls(), /^pr list --head GH-11-done --state open /);
  for (const command of [
    'git push origin GH-12-search',
    'git push -u origin GH-12-search:GH-12-search',
    'git status',
    'echo git push origin --delete GH-12-search',
    "gh issue comment 1 --body 'then git push origin --delete GH-12-search'",
  ]) {
    assert.equal(push(command).status, 0, command);
  }
  assert.equal(calls(), '');
});

test("a delete gh can't check is refused, saying why", () => {
  writeFileSync(join(fake, 'fail'), 'error connecting to api.github.com\n');
  try {
    const { status, err } = push('git push origin --delete GH-11-done');
    assert.equal(status, 2);
    assert.match(err, /^- Couldn't check that no open PR has GH-11-done as its head \(gh: error connecting to api\.github\.com\)/m);
  } finally {
    rmSync(join(fake, 'fail'));
    calls();
  }
});

const rewrites = /^- A force push to main, the default branch, rewrites its history for everyone: push your own branch and open a PR \(`git`\)$/m;

// @covers AC.16.1.1 AC.16.1.2
test('a force push to the default branch is refused, by flag, by +refspec and from it with no refspec', () => {
  for (const command of [
    'git push --force origin main',
    'git push -f origin main',
    'git push origin main --force-with-lease',
    'git push --force-with-lease=main:abc123 origin main',
    'git push -uf origin main',
    'git push origin +main',
    'git push origin +HEAD:main',
    'git push origin GH-12-search:refs/heads/main -f',
    'git push --force',
    'git push -f origin',
    'git push --force origin HEAD',
    'git push --mirror origin',
    'git push --all --force origin',
    'git status && git push "--force" origin main',
    // A pattern git expands to every branch it matches, the default one included (GH-22)
    "git push origin '+refs/heads/*:refs/heads/*'",
    "git push --force origin 'refs/heads/*:refs/heads/*'",
    "git push --force-with-lease origin 'refs/heads/*'",
    "git push -f origin 'refs/heads/ma*:refs/heads/ma*'",
    "git push origin '+refs/*:refs/*'",
    "git push origin '+*:*'",
  ]) {
    const { status, err } = push(command);
    assert.equal(status, 2, command);
    assert.match(err, rewrites, command);
  }
  assert.equal(calls(), '', 'gh is asked about no force push');
});

// @covers AC.16.1.3
test("a force push to another branch, and a push to the default branch that doesn't force, pass", () => {
  for (const command of [
    'git push origin main',
    'git push -u origin HEAD',
    'git push --force origin GH-12-search',
    'git push origin +GH-12-search',
    'git push --force-with-lease origin main:GH-12-search',
    'git commit -m "never git push --force origin main"',
    'echo git push -f origin main',
    "git push origin 'refs/heads/*:refs/heads/*'",
    "git push --force origin 'refs/heads/GH-*:refs/heads/GH-*'",
    "git push origin '+refs/heads/*:refs/heads/archive/*'",
    "git push origin '+refs/heads/*:*'",
    "git push origin '+m*:m*'",
  ]) {
    const { status, err } = push(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
  git(repo, 'switch', '-q', '-c', 'GH-12-search');
  try {
    assert.equal(push('git push --force').status, 0, 'from a branch of its own');
    assert.match(push('git push --force origin HEAD:main').err, rewrites);
  } finally {
    git(repo, 'switch', '-q', 'main');
    git(repo, 'branch', '-q', '-D', 'GH-12-search');
  }
});

// @covers AC.16.1.4
test('deleting the default branch is refused without asking gh', () => {
  for (const command of ['git push origin --delete main', 'git push -d origin main', 'git push origin :main', 'git push origin :refs/heads/main']) {
    const { status, err } = push(command);
    assert.equal(status, 2, command);
    assert.match(err, /^- main is the default branch: it's never deleted by a coding agent; ask the person$/m, command);
  }
  assert.equal(calls(), '');
});

// @covers AC.16.1.1
test("the default branch is the remote's HEAD where it has one", () => {
  git(repo, 'update-ref', 'refs/remotes/origin/trunk', 'HEAD');
  git(repo, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
  try {
    assert.match(push('git push -f origin trunk').err, /A force push to trunk, the default branch/);
    assert.equal(push('git push -f origin main').status, 0);
  } finally {
    git(repo, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
    git(repo, 'update-ref', '-d', 'refs/remotes/origin/trunk');
  }
});

const outside = /reaches outside the repository \(.+\): delete only within it, a clone `WOW\.md`'s `repos:` lists, or the temp directory, or ask the person to run it$/m;
const unchecked = /can't be checked before the command runs \(a variable, ~user, \$\(…\), a brace or a parenthesis, a glob outside the root or one that can match it, or a cd into a glob before it\): write the literal path$/m;

test('rm -rf, git clean -f and git reset --hard reaching outside the root are refused, ~ and absolute paths included', () => {
  for (const command of [
    'rm -rf ~/Projects/other',
    'rm -fr /etc/example',
    'rm -r -f ../../../other',
    'rm -Rf ~/Projects',
    'rm --recursive --force /etc',
    'rm -rf dist ../../../other',
    'cd ~/Projects/other && rm -rf dist',
    'cd /etc; rm -rf example',
    'sudo rm -rf /etc/example',
    'sudo -u root rm -rf /etc/example',
    'bash -c "rm -rf ~/Projects/other"',
    'git -C ~/Projects/other reset --hard',
    'cd ~/Projects/other && git reset --hard origin/main',
    'git -C /etc clean -fdx',
    'git -C ~/Projects/other clean -fd',
    'git -C ~/Projects/other clean -ffdx',
    'git -C ~/Projects/other clean --force -d',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, outside, command);
  }
});

test('within the root, or the temp directory, they pass', () => {
  mkdirSync(join(repo, 'docs'), { recursive: true });
  for (const command of [
    'rm -rf dist',
    'rm -rf ./node_modules docs/old "docs/with space"',
    'rm -rf dist/*',
    `rm -rf ${join(repo, 'dist')}`,
    'cd docs && rm -rf ../dist',
    'rm -rf /tmp/wow-example',
    `rm -rf ${join(tmpdir(), 'wow-example')}`,
    'rm -r ~/Projects/other',
    'rm -f ~/notes.md',
    'git reset --hard',
    'git reset --hard origin/main',
    'git clean -fdx',
    'git clean -ffdx docs',
    'cd docs && git clean -fd .',
    'git reset --soft HEAD~1',
    'git -C ~/Projects/other status',
    'gh issue comment 1 --body "never rm -rf ~"',
    'git commit -m "Refuse it; rm -rf /etc is refused"',
    "git log --format='%h; rm -rf /'",
    `git commit -m "$(cat <<'EOF'\nfix: Refuse deleting outside\n\nrm -rf ~/Projects/other is refused; git reset --hard too\nEOF\n)"`,
    'echo rm -rf ~ # never',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test("rm -rf of the root itself, or a directory holding it, is refused, and git clean there isn't", () => {
  for (const command of ['rm -rf .', `rm -rf ${repo}`, 'cd docs && rm -rf ..', 'rm -rf ./', 'rm -rf ..', 'rm -rf ../../..', 'rm -rf /']) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, /removes the repository's root \(.+\) with it: delete what's within it, or ask the person to run it$/m, command);
  }
  assert.equal(gate('git clean -fdx .').status, 0);
});

// A checkout in a directory of the temp directory (a scratch clone, an agent's sandbox), where a glob's
// base is let through: one that can reach the root is refused before that (#26)
test('a glob that can reach the root from the temp directory is refused, one within it passes', () => {
  const clone = join(scratch(), 'events');
  mkdirSync(join(clone, 'docs'), { recursive: true });
  git(clone, 'init', '-q', '-b', 'main');
  writeFileSync(join(clone, 'WOW.md'), '---\nrepo: example/events\n---\n');
  const gated = (command: string) => node(repo, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd: clone }));
  for (const command of ['rm -rf ../*', 'rm -rf ../ev*', `rm -rf ${join(clone, '..')}/*`, 'cd docs && rm -rf ../../*', 'rm -rf */..', 'rm -rf docs/*/..', 'rm -rf ../{events,x}', 'rm -rf ../{events,}', 'rm -rf {.,..}', 'rm -rf .{,.}', 'rm -rf ../ev{a..z}nts', 'rm -rf ../*(N)', 'rm -rf ../ev*(/)', 'rm -rf ../(events|x)']) {
    const { status, err } = gated(command);
    assert.equal(status, 2, command);
    assert.match(err, unchecked, command);
  }
  for (const command of ['rm -rf ../e[!x]ents', 'rm -rf ../e[^x]ents', 'rm -rf ../?vents/docs', 'cd ../e* && rm -rf ../events', 'cd -P ../e* && rm -rf ../events', 'cd -- .. && rm -rf events', 'cd -L -- .. && rm -rf events']) {
    assert.equal(gated(command).status, 2, command);
  }
  for (const command of [
    'rm -rf *',
    'rm -rf docs/*',
    'rm -rf ../other*',
    'rm -rf ../*.log',
    'rm -rf ../e[x]ents',
    `rm -rf ${join(tmpdir(), 'wow-example')}/*`,
    `rm -rf ${join(clone, '..', '..')}/wow-example/*`,
  ]) {
    const { status, err } = gated(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test("a path the gate can't read before the shell expands it is refused, saying why", () => {
  for (const command of [
    'rm -rf $DIR',
    'rm -rf "$S"/x',
    'rm -rf ${HOME}/x',
    'rm -rf $(pwd)/..',
    'rm -rf `pwd`',
    'rm -rf ~other/x',
    'rm -rf /*/cache',
    'rm -rf .*',
    'cd $S && rm -rf dist',
    'git -C $S reset --hard',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, unchecked, command);
  }
});

/** The hook run on an Edit or a Write of a file, as Claude Code runs it */
const write = (tool: 'Edit' | 'Write', file: string, cwd: string) => node(cwd, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_name: tool, tool_input: { file_path: file }, cwd }));

test("an Edit or Write of a file the sync recorded is refused in a project, never wow's sources", () => {
  const project = scratch();
  git(project, 'init', '-q', '-b', 'main');
  mkdirSync(join(project, '.agents/skills/testing'), { recursive: true });
  mkdirSync(join(project, '.claude'));
  mkdirSync(join(project, '.wow'));
  symlinkSync('../.agents/skills', join(project, '.claude/skills'));
  const stamped = '<!-- Synced from wow@abc1234 by its scripts/sync.ts: don\'t edit here. A difference goes in WOW.md. -->\n';
  writeFileSync(join(project, '.agents/skills/testing/SKILL.md'), stamped);
  writeFileSync(join(project, '.claude/settings.json'), '{}\n');
  writeFileSync(join(project, '.wow/version'), 'sync abc1234\n0123  .agents/skills/testing/SKILL.md\n4567  .claude/settings.json\n  .github/ISSUE_TEMPLATE/bug.yml\n');

  for (const [tool, file] of [
    ['Edit', join(project, '.agents/skills/testing/SKILL.md')],
    ['Write', join(project, '.claude/skills/testing/SKILL.md')],
  ] as const) {
    const { status, err } = write(tool, file, project);
    assert.equal(status, 2, `${tool} ${file}`);
    assert.match(err, /^- \.\S+ is synced from wow: a difference goes in `WOW\.md`, or propose wow's issue \(`session`\)$/m, file);
  }
  assert.equal(write('Edit', 'skills/testing/SKILL.md', join(project, '.agents')).status, 2, 'a path relative to the session');

  // The project's own: its settings beside the gate's hooks, its WOW.md, a new file, one outside it,
  // a copy it skipped, whose stamp stays though the record no longer lists it, and a copy it kept from
  // before wow, which the record lists with no hash (digib/wow#272)
  writeFileSync(join(project, '.agents/skills/testing/notes.md'), stamped);
  for (const file of ['.claude/settings.json', 'WOW.md', '.agents/skills/testing/notes.md', 'docs/new.md', '.github/ISSUE_TEMPLATE/bug.yml']) {
    const { status, err } = write('Write', join(project, file), project);
    assert.equal(status, 0, `${file}\n${err}`);
  }
  assert.equal(write('Write', join(scratch(), 'memory.md'), project).status, 0, 'outside the project');

  // wow, where the synced files are the sources, has no record of a sync
  rmSync(join(project, '.wow/version'));
  assert.equal(write('Edit', join(project, '.agents/skills/testing/SKILL.md'), project).status, 0);
});

test("an agent's approval of a PR is refused, its other reviews and words naming it aren't", () => {
  for (const command of [
    'gh pr review 12 --approve',
    'gh pr review --approve=true',
    'gh pr review 12 -a -b "Looks right"',
    'git status && gh pr review 12 -a',
    'gh pr review 12 -ab ok',
    "gh pr review 12 '-a'",
    '(gh pr review 12 -a)',
    'gh pr review 12 -a&',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 2, command);
    assert.match(err, /A coding agent never approves a PR/, command);
  }
  for (const command of [
    'gh pr review 12 --comment -b "See the -a flag"',
    'gh pr review 12 --request-changes --body "no --approve yet"',
    'gh pr review 12 -c -b -a',
    'gh pr review 12 -ba',
    'gh issue comment 12 --body "gh pr review 12 --approve"',
    'gh pr view 12 --json reviews',
  ]) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
});

test("each coding agent's hook reaches the same gate through its adapter; an agent without one is refused (digib/wow#402)", () => {
  const project = scratch();
  git(project, 'init', '-q', '-b', 'main');
  mkdirSync(join(project, '.wow'));
  mkdirSync(join(project, '.codex'));
  writeFileSync(join(project, 'WOW.md'), '---\ncoding-agents: [claude-code, codex]\n---\n');
  writeFileSync(join(project, 'AGENTS.md'), 'synced\n');
  writeFileSync(join(project, '.codex/hooks.json'), '{}\n');
  writeFileSync(join(project, '.wow/version'), 'sync abc1234\n0123  AGENTS.md\n4567  .codex/hooks.json\n');
  const codex = (tool: string, command: string) => node(project, '.wow/scripts/agent-gate.ts', ['codex'], JSON.stringify({ tool_name: tool, tool_input: { command }, cwd: project }));

  // Codex's shell command, as Claude Code's Bash
  const skipped = codex('Bash', 'git commit --no-verify -m x');
  assert.equal(skipped.status, 2);
  assert.match(skipped.err, /Git's hooks can't be skipped by a coding agent/);
  assert.equal(codex('Bash', 'git status').status, 0);
  // Codex's patch, each file it names: a synced one refused, its settings and a new file not
  const patch = (...files: string[]) => `*** Begin Patch\n${files.map((f) => `*** Update File: ${f}\n@@\n-a\n+b`).join('\n')}\n*** End Patch\n`;
  const refused = codex('apply_patch', patch('docs/new.md', 'AGENTS.md'));
  assert.equal(refused.status, 2);
  assert.match(refused.err, /^- AGENTS\.md is synced from wow/m);
  assert.equal(codex('apply_patch', patch('docs/new.md', '.codex/hooks.json')).status, 0, refused.err);
  assert.equal(codex('apply_patch', `*** Begin Patch\n*** Add File: AGENTS.md\n+x\n*** End Patch\n`).status, 2, 'a file added over a synced one');

  // A command given as its words: a shell's script is what the gate reads
  const argv = (command: string[]) => node(project, '.wow/scripts/agent-gate.ts', ['codex'], JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: project }));
  assert.equal(argv(['bash', '-lc', 'rm -rf /Users/someone-else']).status, 2);
  assert.equal(argv(['/bin/zsh', '-c', 'git commit --no-verify -m x']).status, 2);
  assert.equal(argv(['git', 'commit', '--no-verify', '-m', 'a message']).status, 2);
  assert.equal(argv(['git', 'commit', '-m', 'a message with --no-verify in it']).status, 0, 'quoted words stay one');

  // Claude Code's, named or from a hook before adapters, which named no agent
  for (const args of [['claude-code'], []]) {
    const r = node(project, '.wow/scripts/agent-gate.ts', args, JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: join(project, 'AGENTS.md') }, cwd: project }));
    assert.equal(r.status, 2, args.join(' '));
  }
  // An agent wow has no adapter for, or a name that isn't one, refuses rather than letting all through
  for (const name of ['nobody', '../scripts']) {
    const r = node(project, '.wow/scripts/agent-gate.ts', [name], JSON.stringify({ tool_input: { command: 'git status' }, cwd: project }));
    assert.equal(r.status, 2, name);
    assert.match(r.err, /No adapter for the coding agent/);
  }
});

test("an agent's PR is opened only as the agents' account WOW.md names, never as a person (digib/wow-core#160)", () => {
  const project = scratch();
  git(project, 'init', '-q', '-b', 'main');
  writeFileSync(join(project, 'WOW.md'), '---\nrepo: example/events\ncheck: pnpm test\nagents: events-agents <1+events-agents@users.noreply.github.com>\n---\n');
  git(project, 'add', 'WOW.md');
  git(project, 'commit', '-q', '-m', 'feat(GH-1): Start');
  // A fake gh signed in as the login in `user`, or failing with the text in `fail`
  const signed = fakeGh((dir) => `${NO_SUB_ISSUES}if [ -f "${dir}/fail" ]; then cat "${dir}/fail" >&2; exit 1; fi
if [ "$1 $2" = "api user" ]; then if [ -n "$GH_CONFIG_DIR" ]; then cat "$GH_CONFIG_DIR/user"; else cat "${dir}/user"; fi; fi
exit 0
`);
  const open = (command: string, env: NodeJS.ProcessEnv = {}) => node(project, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd: project }), { ...signed.env, GH_CONFIG_DIR: '', ...env });
  const as = (login: string) => writeFileSync(join(signed.dir, 'user'), `${login}\n`);
  const person = /^- gh is signed in as a-person, not events-agents, the agents' account WOW\.md names: an agent's PR is that account's, for a person to approve\. Stop and ask the person to sign the agents' gh in \(`adoption`'s `agents-account\.md`\)$/m;

  as('a-person');
  for (const command of ["gh pr create --title 'GH-1: Add' --body-file pr.md", "gh pr create --draft --title 'GH-1: Add' --fill", "git push -u origin GH-1-add && gh pr create -t 'GH-1: Add' --body-file pr.md"]) {
    const { status, err } = open(command);
    assert.equal(status, 2, command);
    assert.match(err, person, command);
  }
  // The account the command itself signs gh in with is the one asked
  assert.match(signed.calls(), /^api user/m);
  signed.forget();
  const agentsConfig = scratch();
  writeFileSync(join(agentsConfig, 'user'), 'events-agents\n');
  assert.doesNotMatch(open(`GH_CONFIG_DIR=${agentsConfig} gh pr create --draft --title 'GH-1: Add'`).err, /signed in as/);
  // One the shell expands can't be checked, and says so rather than asking gh with it unexpanded
  for (const set of ['GH_CONFIG_DIR="$HOME/.config/gh-agents"', 'GH_CONFIG_DIR=~/.config/gh-agents', 'GH_TOKEN=$TOKEN']) {
    const { status, err } = open(`${set} gh pr create --draft --title 'GH-1: Add'`);
    assert.equal(status, 2, set);
    assert.match(err, /^- GH_\w+ can't be read before the command runs, so the account gh signs in as can't be checked: write the literal path$/m, set);
  }

  // The agents' account, in any case, passes this rule; another repository's PR, a comment, a view aren't asked
  for (const login of ['events-agents', 'Events-Agents']) {
    as(login);
    assert.doesNotMatch(open("gh pr create --draft --title 'GH-1: Add'").err, /signed in as/, login);
  }
  as('a-person');
  signed.forget();
  for (const command of ["gh pr create -R other/repo --draft --title 'GH-1: Add'", 'gh pr comment 12 --body "Looks done"', 'gh pr view 12', 'gh issue comment 12 --body "gh pr create next"']) {
    assert.equal(open(command).status, 0, command);
  }
  assert.doesNotMatch(signed.calls(), /api user/);

  // gh that can't say who it is: refused, saying gh's answer, never taken as the right account
  writeFileSync(join(signed.dir, 'fail'), 'To get started with GitHub CLI, please run:  gh auth login\n');
  const { status, err } = open("gh pr create --draft --title 'GH-1: Add'");
  assert.equal(status, 2);
  assert.match(err, /^- Couldn't tell which account gh is signed in as \(gh: To get started with GitHub CLI, please run:  gh auth login\): an agent's PR is the agents' account's, events-agents\. Stop and ask the person to sign the agents' gh in \(`adoption`'s `agents-account\.md`\)$/m);
  rmSync(join(signed.dir, 'fail'));

  // Where WOW.md names no agents' account, gh isn't asked
  writeFileSync(join(project, 'WOW.md'), '---\nrepo: example/events\ncheck: pnpm test\n---\n');
  signed.forget();
  open("gh pr create --draft --title 'GH-1: Add'");
  assert.doesNotMatch(signed.calls(), /api user/);
});

// The product's other repositories (digib/wow-core#220): each edit and deletion is judged by the
// repository it reaches. Their clones sit outside the temp directory here, which the gate lets every
// deletion into, so that what's refused there is seen.
/** A directory beside the product's clones, outside the temp directory, removed when the tests end */
function product(): string {
  const base = join(wow, 'node_modules/.wow-test');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'product-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** The hook run on a command in a checkout, as Claude Code runs it */
const gateIn = (cwd: string, command: string) => node(cwd, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd }));

// @covers AC.19.1.1
test("an edit is judged by the record of the repository its file is in, whichever one the session started in", () => {
  const dir = scratch();
  const events = join(dir, 'events');
  sibling(events, 'git@github.com:example/events.git', { 'WOW.md': '---\nrepo: example/events\nrepos:\n  example/infra:\n---\n' });
  const stamped = "<!-- Synced from wow@abc1234 by its scripts/sync.ts: don't edit here. A difference goes in WOW.md. -->\n";
  const infra = join(dir, 'infra');
  sibling(infra, 'git@github.com:example/infra.git', { 'WOW.md': '---\nrepo: example/infra\n---\n' });
  mkdirSync(join(infra, '.agents/skills/testing'), { recursive: true });
  mkdirSync(join(infra, '.wow'));
  writeFileSync(join(infra, '.agents/skills/testing/SKILL.md'), stamped);
  writeFileSync(join(infra, '.wow/version'), 'sync abc1234\n0123  .agents/skills/testing/SKILL.md\n');
  // An unlisted checkout's record holds as well: the file's own repository is what judges it
  const site = join(dir, 'site');
  sibling(site, 'git@github.com:example/site.git');
  mkdirSync(join(site, '.wow'));
  writeFileSync(join(site, '.wow/version'), 'sync abc1234\n0123  README.md\n');

  for (const file of [join(infra, '.agents/skills/testing/SKILL.md'), join(site, 'README.md')]) {
    const { status, err } = write('Edit', file, events);
    assert.equal(status, 2, file);
    assert.match(err, /^- (\.agents\/skills\/testing\/SKILL|README)\.md is synced from wow: a difference goes in `WOW\.md`, or propose wow's issue \(`session`\)$/m, file);
  }
  assert.equal(write('Write', join(events, '../infra/.agents/skills/testing/SKILL.md'), events).status, 2, 'reached through ..');

  // The sibling's own files, and a repository with no record, pass
  for (const file of [join(infra, 'WOW.md'), join(infra, 'docs/new.md'), join(events, 'README.md'), join(dir, 'loose.md')]) {
    const { status, err } = write('Write', file, events);
    assert.equal(status, 0, `${file}\n${err}`);
  }
});

// @covers AC.19.1.2 AC.19.1.3
test("deleting passes within a listed clone whose origin is the repository listed, and nowhere else outside the root", () => {
  const dir = product();
  const events = join(dir, 'events');
  sibling(events, 'git@github.com:example/events.git', {
    'WOW.md': '---\nrepo: example/events\nrepos:\n  example/infra:\n  example/site: ../web\n  example/notes: ../notes\n  example/vendor: vendor\n  example/docs: ../infra/docs\n  example/odd: ../odd\n---\n',
  });
  sibling(join(dir, 'infra'), 'https://github.com/example/infra.git');
  sibling(join(dir, 'web'), 'git@github.com:example/site.git');
  sibling(join(dir, 'notes'), 'git@github.com:example/other.git');
  // A clone listed within another, cloned from a third repository; one whose origin names no owner/name
  sibling(join(dir, 'infra/docs'), 'git@github.com:example/third.git');
  sibling(join(dir, 'odd'), 'git@host:odd');
  mkdirSync(join(dir, 'stray/cache'), { recursive: true });
  mkdirSync(join(dir, 'infra/node_modules/.astro'), { recursive: true });

  for (const command of [
    'rm -rf ../infra/node_modules/.astro',
    `rm -rf ${join(dir, 'infra/dist')}`,
    'rm -rf ../infra/dist/*',
    'cd ../infra && rm -rf node_modules/.astro',
    'cd ../web && rm -rf dist',
    'git -C ../infra clean -fdx',
    'git -C ../infra reset --hard origin/main',
    'cd ../infra && git reset --hard',
    "bash -c 'rm -rf ../infra/dist'",
    'cd ../infra && eval rm -rf dist',
    // Within the root, a listed path isn't read as a clone at all
    'rm -rf vendor/cache',
  ]) {
    const { status, err } = gateIn(events, command);
    assert.equal(status, 0, `${command}\n${err}`);
  }

  // An unlisted folder, a listed one cloned from another repository, the clone's own root
  for (const command of ['rm -rf ../stray/cache', 'cd ../stray && rm -rf cache', 'git -C ../stray reset --hard']) {
    const { status, err } = gateIn(events, command);
    assert.equal(status, 2, command);
    assert.match(err, outside, command);
  }
  assert.match(gateIn(events, 'rm -rf ../infra/docs/dist').err, /reaches ..\/infra\/docs, which WOW\.md's repos: lists as example\/docs, but ..\/infra\/docs's origin is example\/third, not example\/docs:/);
  assert.match(gateIn(events, 'rm -rf ../odd/dist').err, /but ..\/odd's origin is git@host:odd, not example\/odd: delete there/);
  // A link in a clone, or in the root, leading outside: its .. climbs from where it leads
  symlinkSync(join(dir, 'stray/cache'), join(dir, 'infra/link'));
  symlinkSync(join(dir, 'stray/cache'), join(events, 'link'));
  for (const command of ['rm -rf ../infra/link/../x', 'rm -rf link/../x', 'cd link/.. && rm -rf x']) {
    const { status, err } = gateIn(events, command);
    assert.equal(status, 2, command);
    assert.match(err, outside, command);
  }
  for (const command of ['rm -rf ../notes/dist', 'git -C ../notes clean -fd']) {
    const { status, err } = gateIn(events, command);
    assert.equal(status, 2, command);
    assert.match(err, /^- .+ reaches ..\/notes, which WOW\.md's repos: lists as example\/notes, but ..\/notes's origin is example\/other, not example\/notes: delete there once it's that repository's clone, or ask the person to run it$/m, command);
  }
  for (const command of ['rm -rf ../infra', `rm -rf ${join(dir, 'web')}`, 'cd ../infra && rm -rf .']) {
    const { status, err } = gateIn(events, command);
    assert.equal(status, 2, command);
    assert.match(err, /removes example\/(infra|site)'s clone \(.+\) with it: delete what's within it, or ask the person to run it$/m, command);
  }
  rmSync(join(dir, 'web'), { recursive: true });
  const { status, err } = gateIn(events, 'rm -rf ../web/dist');
  assert.equal(status, 2);
  assert.match(err, /reaches ..\/web, which WOW\.md's repos: lists as example\/site, but no clone at ..\/web/);
});

// @covers AC.19.1.4
test("a command run in a sibling's checkout is judged by that sibling's WOW.md and its own list", () => {
  const dir = product();
  sibling(join(dir, 'events'), 'git@github.com:example/events.git', { 'WOW.md': '---\nrepo: example/events\nrepos:\n  example/infra:\n---\n' });
  const infra = join(dir, 'infra');
  sibling(infra, 'git@github.com:example/infra.git', { 'WOW.md': '---\nrepo: example/infra\ncheck: make test\nrepos:\n  example/events:\n---\n' });
  mkdirSync(join(dir, 'stray'));

  assert.equal(gateIn(infra, 'rm -rf ../events/dist').status, 0);
  assert.match(gateIn(infra, 'rm -rf ../stray').err, outside);
  writeFileSync(join(infra, 'pr.md'), filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8')));
  assert.match(gateIn(infra, "gh pr create --title 'GH-1: Add' --body-file pr.md").err, /make test hasn't passed on this branch's last commit/);
});
