/**
 * @userStory Story 29: The gate reads a command as the shell runs it
 * @covers AC.29.1.1 AC.29.1.2 AC.29.1.3 AC.29.1.4 AC.29.2.1 AC.29.2.2 AC.29.2.3 AC.29.3.1 AC.29.3.2 AC.29.4.1
 */
// One reading of a command line for every check of the gate (#184): a command is found wherever the
// shell runs it, its words read as the shell passes them on, a value the gate can't know before the
// shell runs is refused where a check depends on it, and a gh command is judged by the repository it
// works on. Each sub-issue's case is a test here: #28, #30, #108, #122 (with issues-gate.test.ts), #136.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, filled, git, node, NO_SUB_ISSUES, scratch, wow } from './helpers.ts';

const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
writeFileSync(join(repo, 'WOW.md'), '---\nrepo: example/events\ncheck: pnpm test\n---\n');
git(repo, 'add', 'WOW.md');
git(repo, 'commit', '-q', '-m', 'feat(GH-1): Start');
const body = filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8'));
writeFileSync(join(repo, 'pr.md'), body);
// A made-up skill's gate refusing a body that says REFUSE, naming the repository it was given
mkdirSync(join(repo, '.agents/skills/made-up'), { recursive: true });
writeFileSync(join(repo, '.agents/skills/made-up/gate.ts'),
  "export default { body(text: string, _root: string, repo?: string) { return /REFUSE/.test(text) ? [`made-up refuses the body for ${repo ?? 'this project'}`] : []; } };\n");
writeFileSync(join(repo, 'bad.md'), 'REFUSE this\n');
writeFileSync(join(repo, 'good.md'), 'A made-up comment.\n');

// A fake gh: `pr view` answers the JSON in `view`; anything else answers nothing
const gh = fakeGh((dir) => `${NO_SUB_ISSUES}if [ "$1 $2" = "pr view" ]; then cat "${dir}/view"; fi\nexit 0\n`);
const view = (answer: { body: string; headRefOid: string }) => writeFileSync(join(gh.dir, 'view'), JSON.stringify(answer));

/** The hook run on a command in the scratch repository, as Claude Code runs it */
const gate = (command: string) => node(repo, '.wow/scripts/agent-gate.ts', [], JSON.stringify({ tool_input: { command }, cwd: repo }), gh.env);

function refused(commands: string[], said: RegExp): void {
  for (const command of commands) {
    const { status, err } = gate(command);
    assert.equal(status, 2, `${command}\n${err}`);
    assert.match(err, said, command);
  }
}

function passed(commands: string[]): void {
  for (const command of commands) {
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
  }
}

const forced = /A force push to main, the default branch/;
const unreadable = /can't be read before the command runs: write it first, then pass its literal path to --body-file/;
const outside = /reaches outside the repository/;
const skipping = /Git's hooks can't be skipped by a coding agent/;
const typed = /^- The PR's title must be 'GH-<issue>: Description'.*commit's type/m;

test('a command is found wherever the shell runs it, for every check (AC.29.1.1)', () => {
  refused([
    '(git push -f origin main)',
    '{ git push -f origin main; }',
    'if true; then git push -f origin main; fi',
    'true & git push -f origin main',
    'env git push -f origin main',
    'env -i PATH=/usr/bin git push -f origin main',
    'sudo -u me git push -f origin main',
    'command git push -f origin main',
    'nohup git push -f origin main',
    'time git push -f origin main',
    '! git push -f origin main',
    'f() { git push -f origin main; }; f',
    'function f { git push -f origin main; }',
    'case x in x) git push -f origin main;; esac',
    'case x in (x) echo; git push -f origin main ;; esac',
    'echo $(git push -f origin main)',
    'echo "$(git push -f origin main)"',
    'echo `git push -f origin main`',
    "bash -c 'git push -f origin main'",
    'eval "git push -f origin main"',
    'while true; do git push -f origin main; done',
  ], forced);
  refused([
    'env gh pr review 5 --approve',
    'time gh pr review 5 -a',
    'gh -R example/events pr review 5 -a',
    'U=$(gh pr review 5 -a)',
  ], /A coding agent never approves a PR/);
  refused([
    "time gh pr create --title 'GH-1: Add' --body-file $S/pr.md",
    "command gh pr create --title 'GH-1: Add' --body-file $S/pr.md",
    "(gh pr create --title 'GH-1: Add' --body-file $S/pr.md)",
    "gh \"pr\" create --title 'GH-1: Add' --body-file $S/pr.md",
    "U=$(gh pr create --title 'GH-1: Add' --body-file $S/pr.md)",
    "U=\"$(gh pr create --title 'GH-1: Add' --body-file $S/pr.md)\"",
  ], unreadable);
  refused([
    'U=$(gh issue comment 99 --body-file bad.md)',
    "U=\"$(gh issue create --title 'A bug' --body-file bad.md)\"",
    'x=`gh issue comment 99 --body-file bad.md`',
  ], /made-up refuses the body/);
  refused(['echo $(rm -rf /opt/elsewhere/notes)', "sh -c 'cd /opt && rm -rf elsewhere'"], outside);
  refused(['echo "$(git commit --no-verify -m x)"', 'env LEFTHOOK=0 git commit -m x'], skipping);
  passed([
    'echo "git push -f origin main"',
    "gh issue comment 5 --body 'gh pr review 5 -a'",
    'git push -f origin GH-1-add',
    '(cd /opt && ls); rm -rf dist',
  ]);
});

test("a command's words are read as the shell passes them on (AC.29.1.2)", () => {
  passed(['gh pr edit 5 --title GH-12:\\ Add\\ the\\ search', 'gh pr edit 5 --title "GH-12: Costs \\$5"']);
  assert.doesNotMatch(gate('gh pr create --title GH-1:\\ Add\\ the\\ search --body-file pr.md').err, /PR's title|PR its title/);
  refused(['gh pr edit 5 --title feat\\(GH-12\\):\\ Add'], typed);
  refused(['git push -f origin ma\\in', "git push -f origin 'main'", 'git push -f origin m"ai"n'], forced);
});

test("an unquoted heredoc's command substitutions are run; a quoted one's body only names them (AC.29.1.3)", () => {
  refused(['cat <<EOF\n$(git commit --no-verify -m x)\nEOF', 'cat <<-EOF\n\t`git push --no-verify`\n\tEOF'], skipping);
  refused(['cat <<EOF\nnotes: $(rm -rf /opt/elsewhere/notes)\nEOF'], outside);
  passed([
    "cat <<'EOF'\n$(git commit --no-verify -m x)\nEOF",
    'cat <<"EOF"\n$(rm -rf /opt/elsewhere/notes)\nEOF',
    'cat <<EOF\ngit commit --no-verify\nEOF',
    'cat <<EOF > note.md\nNever $HOME or `date`\nEOF\ngit status',
  ]);
});

test("a command the reader can't wholly follow is read without a crash (AC.29.1.4)", () => {
  for (const command of ['echo "unterminated', "echo 'a", 'echo $((1 + 2)) && ls', 'diff <(ls) <(ls -a)', 'cat <<EOF\nno end',
    'echo $(', ')))', 'case', '{', 'esac', 'echo ${X:-$(ls)}', '((n++))', 'x=( a b ); echo ${x[0]}', 'echo $\'it\\\'s\'']) {
    const { err } = gate(command);
    assert.doesNotMatch(err, /The gate failed|at .*\.ts:\d+/, command);
  }
  refused(['diff <(git push -f origin main) x', 'echo ${X:-$(git push -f origin main)}'], forced);
});

test("a body file the gate can't read before the shell runs is refused for every body (AC.29.2.1)", () => {
  refused(['gh issue comment 99 --body-file bad.md', 'U=$(gh issue comment 99 --body-file bad.md)'], /made-up refuses the body/);
  refused([
    'S=/tmp/x; gh issue comment 99 --body-file $S/bad.md',
    'U=$(gh issue comment 99 --body-file $S/bad.md)',
    "gh issue create --title 'A bug' --body-file ~/issue.md",
    'gh pr review 5 --comment -F "$B"',
    'gh issue edit 5 --body-file missing.md',
    'for n in 1; do gh issue comment 100 --body-file $n.md; done',
  ], unreadable);
  passed(['gh issue comment 99 --body-file good.md', 'gh issue comment 99 --body "A made-up comment"', 'gh issue comment 99 -F good.md']);
});

test('a push that forces or deletes, naming what it reaches through a variable, is refused (AC.29.2.2)', () => {
  const pushed = /git push .* can't be checked before the command runs: .*write the branch's name/;
  refused([
    'git push -f origin $B',
    'git push --force-with-lease origin "$B"',
    'git push origin --delete $B',
    'git push origin :$B',
    'git push origin +$B',
    'git push -f origin "$(git branch --show-current)"',
  ], pushed);
  passed(['git push -u origin "$B"', 'git push origin $B', 'git push -u origin GH-1-add']);
});

test("a command whose name is a variable is refused before a guarded command, and eval's text read by the same rules (AC.29.2.3)", () => {
  refused(["$GH pr create --title 'GH-1: Add' --body-file pr.md", '"$GIT" push -f origin main', '$(which gh) pr review 5 -a'],
    /\S+ can't be read before the command runs, and what follows it is a command the gate checks: write the command's name/);
  refused(["bash -c \"gh pr create --title 'GH-1: x' --body-file $F\""], unreadable);
  passed(['$GIT push origin GH-1-add', 'eval "$(ssh-agent -s)"', 'bash -c "cd $DIR && pnpm test"', 'eval "$X"', '"$EDITOR" notes.md']);
});

test('gh pr ready is judged by the PR it names: its body and its head commit (AC.29.3.1)', () => {
  const head = git(repo, 'rev-parse', 'HEAD');
  writeFileSync(join(repo, git(repo, 'rev-parse', '--git-path', 'wow-check')), `${git(repo, 'rev-parse', 'HEAD^{tree}')}\n`);
  view({ body, headRefOid: head });
  for (const [command, asked] of [
    ['gh pr ready some-branch', /^pr view some-branch --json body,headRefOid$/m],
    ['gh pr ready --repo example/events 42', /^pr view 42 -R example\/events --json body,headRefOid$/m],
    ['gh pr ready -R example/events https://github.com/example/events/pull/7', /^pr view https:\/\/github\.com\/example\/events\/pull\/7 -R example\/events --json body,headRefOid$/m],
    ['gh pr ready', /^pr view --json body,headRefOid$/m],
  ] as const) {
    gh.forget();
    const { status, err } = gate(command);
    assert.equal(status, 0, `${command}\n${err}`);
    assert.match(gh.calls(), asked, command);
  }
  view({ body: 'Nothing here', headRefOid: head });
  refused(['gh pr ready 42'], /The PR's body names no issue/);
  view({ body, headRefOid: 'f'.repeat(40) });
  refused(['gh pr ready 42'], /The PR's head commit \(fffffff\) isn't in this checkout: fetch it, and run node \.wow\/scripts\/check\.ts on it/);
  // Another commit on the PR, which the check didn't pass on
  git(repo, 'commit', '-q', '--allow-empty', '-m', 'feat(GH-1): More');
  writeFileSync(join(repo, 'later.md'), 'later\n');
  git(repo, 'add', 'later.md');
  git(repo, 'commit', '-q', '-m', 'feat(GH-1): Later');
  view({ body, headRefOid: git(repo, 'rev-parse', 'HEAD') });
  refused(['gh pr ready 42'], /pnpm test hasn't passed on the PR's head commit \([0-9a-f]{7}\): run node \.wow\/scripts\/check\.ts/);
  gh.forget();
  passed(['gh pr ready 42 --undo', 'gh pr ready https://github.com/other/repo/pull/5', 'gh pr ready 5 -R other/repo']);
  assert.equal(gh.calls(), '');
  refused(['gh pr ready $N'], /The PR \$N can't be read before the command runs: name it by its number, branch or URL/);
});

test("a gh command's repository is its URL's, then -R's, then GH_REPO's (AC.29.3.2)", () => {
  passed([
    "gh pr edit https://github.com/other/repo/pull/5 --title 'feat: x'",
    "GH_REPO=other/repo gh pr edit 5 --title 'feat: x'",
    "gh -R other/repo pr edit 5 --title 'feat: x'",
    "GH_REPO=example/events gh pr edit 5 -R other/repo --title 'feat: x'",
    "gh --repo=other/repo pr create --title 'feat: x' --body-file pr.md",
  ]);
  refused([
    "gh pr edit https://github.com/example/events/pull/5 --title 'feat: x'",
    "gh pr edit https://github.com/example/events/pull/5 -R other/repo --title 'feat: x'",
    "GH_REPO=other/repo gh pr edit 5 -R example/events --title 'feat: x'",
    "gh pr edit 5 -R $R --title 'feat: x'",
  ], typed);
  refused(['gh issue comment 5 -R other/repo --body-file bad.md', 'gh issue comment https://github.com/other/repo/issues/5 --body-file bad.md',
    'GH_REPO=other/repo gh issue comment 5 --body-file bad.md'], /made-up refuses the body for other\/repo/);
  refused(['gh issue comment 5 -R Example/Events --body-file bad.md'], /made-up refuses the body for example\/events/);
  refused(['gh issue comment 5 --body-file bad.md'], /made-up refuses the body for this project/);
});

test("adoption's gate.md says how the gate reads a command and what it can't see (AC.29.4.1)", () => {
  const text = readFileSync(join(wow, '.agents/skills/adoption/gate.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(text, /`\.wow\/scripts\/command-line\.ts`/);
  for (const unseen of ['`eval "$X"`', '`xargs`', '`find -exec`', '`ssh`', 'alias']) assert.ok(text.includes(unseen), `gate.md doesn't name ${unseen}`);
});

// The review round's findings (#184), each a test of its own
test("hooks turned off through an exported variable are refused; -uno and a grep for --no-verify aren't a skip (AC.29.1.1)", () => {
  refused(['export LEFTHOOK=0 && git commit -m x', 'export LEFTHOOK_EXCLUDE=check; git commit -m x', 'declare -x LEFTHOOK=0; git push'], skipping);
  passed(['git commit -uno -m x', 'grep -rn -- "--no-verify" .', 'export PATH=/usr/bin && git status']);
});

test('a brace in quotes is its own text; an unquoted one expands (AC.29.1.2)', () => {
  passed(["gh pr edit 5 --title 'GH-1: Support {a,b} in paths'", "rm -rf 'dist/{a,b}'", "git push -f origin 'feature/{x,y}'"]);
  refused(['rm -rf dist/{a,b}'], /can't be checked before the command runs/);
});

test("gh pr ready refuses a repository it can't read before the shell runs (AC.29.3.1)", () => {
  refused(['gh pr ready 5 -R "$X"', 'gh pr ready 5 --repo=$X', 'GH_REPO=$X gh pr ready 5'], /The repository \$X can't be read before the command runs: write it as owner\/name/);
});

test("a short flag's value written against it is read, and a flag given twice by its last value (AC.29.1.2)", () => {
  refused(['gh issue comment 5 -F=bad.md', 'gh issue comment 5 -Fbad.md'], /made-up refuses the body/);
  refused(["gh pr edit 5 -t'feat: bad'", "gh pr edit 5 --title 'GH-1: Good one' --title 'feat: bad'"], typed);
});

test("an address is the repository only as the command's selector; create has none (AC.29.3.2)", () => {
  refused(["gh pr create --title 'GH-1: Good title' --body-file bad.md --assignee https://github.com/other/repo/pull/5"], /made-up refuses the body for this project/);
  refused(["gh pr edit 5 --body 'see https://github.com/other/repo/pull/5' --title 'feat: x'"], typed);
});

test('a body file is found where a cd before it left the shell (AC.29.2.1)', () => {
  mkdirSync(join(repo, 'sub'), { recursive: true });
  refused(['cd sub && gh issue comment 5 --body-file ../bad.md'], /made-up refuses the body/);
  refused(['cd sub && gh issue comment 5 --body-file good.md', 'cd "$D" && gh issue comment 5 --body-file good.md'], unreadable);
  passed(['(cd sub); gh issue comment 5 --body-file good.md']);
});

test("substitutions in an array's words and in arithmetic are read (AC.29.1.1)", () => {
  refused(['x=($(git push -f origin main))', 'echo $(( $(git push -f origin main) + 1 ))', '(( x = $(git push -f origin main) ))'], forced);
  refused(['files=( $(rm -rf /opt/elsewhere/notes) )'], outside);
  passed(['x=(a b c); echo ${x[1]}', 'echo $(( 1 + (2 * 3) ))']);
});

test("a command named by its path, behind a quoted prefix, gh's alias or git's options is found (AC.29.1.1)", () => {
  refused([
    '/usr/bin/git push -f origin main',
    '"env" git push -f origin main',
    '\\command git push -f origin main',
    "env -S 'git push -f origin main'",
    "bash -c -- 'git push -f origin main'",
    'coproc git push -f origin main',
    'sudo -iu me git push -f origin main',
    'git --git-dir .git push -f origin main',
    '/usr/bin/env git push -f origin main',
  ], forced);
  refused(['/bin/rm -rf /opt/elsewhere/notes'], outside);
  refused(["gh issue new --title 'A bug' --body-file bad.md"], /made-up refuses the body/);
  refused(["gh pr new --title 'feat: x' --body-file pr.md"], typed);
});

test("bash -c and eval nested past the depth the gate reads are refused, quickly (AC.29.1.4)", () => {
  let nested = 'ls';
  for (let k = 0; k < 20; k++) nested = `eval "$(${nested})"`;
  const started = Date.now();
  refused([nested], /nested more than 4 deep, which the gate doesn't read: run the command it holds/);
  assert.ok(Date.now() - started < 2000, 'took too long');
  passed(["bash -c \"eval 'ls'\""]);
});

test("gh pr create --help opens no PR (AC.29.1.1)", () => {
  passed(['gh pr create --help', 'gh pr edit -h']);
});
