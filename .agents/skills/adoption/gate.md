# The gate

Beside `adoption`'s `SKILL.md`, whose 3. Sync links here: what the synced gate and deny rules refuse,
how the sync merges them into each coding agent's settings, what holds under any agent and what only
the gate guards, and where a project's own rule goes.

**The gate** holds an agent to the checks a person is held to: `.wow/scripts/agent-gate.ts`, which
each coding agent's hooks run before its command and its edit, through its adapter
([Each coding agent](#each-coding-agent)), refuses a commit or push that turns git's hooks off, and a PR, or a draft marked ready, unless
`WOW.md`'s `check` passed on its branch's last commit and its body has `Closes #<issue>` (or
`Refs #<issue>` where `gh` says that issue is open, `Follows #<issue>` where it's closed), a
`Closes #<n>` for each open sub-issue of an issue it closes, where `gh` says that issue is a group
and not an `epic` (digib/wow-core#285), and the sections of the project's PR template. It refuses a PR created without `--title`, and one created or
edited (`gh pr create`, `gh pr edit`) with a title that isn't `<key>-<issue>: Description` or has a
commit's type (digib/wow#529). Where `WOW.md` names `agents:`, it refuses `gh pr create`, a draft's
too, unless `gh api user` answers that account: a PR opened as a person's own login is one the default
branch's ruleset won't let them approve, and an answer `gh` can't give is refused, not taken for the
right one ([agents-account.md](agents-account.md)). A PR in another repository than `WOW.md`'s
`repo` is that one's to check: its address first, then `-R` or `--repo`, then `GH_REPO`, as `gh`
reads them. A draft marked ready is judged by the PR `gh pr ready` names, by its number, branch or
address wherever it stands: its body, and the check passed on its head commit, which the checkout
must hold (digib/wow-core#30).
It refuses a push deleting a branch that an open PR has as its head (`git push <remote> --delete
<branch>` or `:<branch>`), naming the PR, and one `gh` can't check, so a branch goes only once its PR
has merged. The default branch (the remote's `HEAD`, `main` where the checkout doesn't know it) is
never force pushed (`--force`, `-f`, `--force-with-lease`, a `+refspec`, `--mirror`) or deleted from a
session: GitHub's Free plan can't protect a private repository's, and a checkout's own copy is the
agent's to keep even where rulesets do (digib/wow#220). A push that forces or deletes, naming its
remote or branch through a variable or `$(…)`, is refused: what it reaches can't be told. It refuses an agent's approval of a PR (`gh pr review
--approve` or `-a`); what holds is the default branch's ruleset ([github.md](github.md), digib/wow#208). It refuses the
check (the runner, `pnpm run check`, `pnpm check`) with another command after it but `&&`: a tool may
move a command to the background, and its notice then gives the last step's exit code in the
check's place (`testing`, Judging a check; digib/wow-core#257). It refuses a body
`gh` posts (an issue, a PR, a comment or a review) that a taken skill's gate refuses
([A skill's gate](#a-skills-gate)), judged against the repository it's written to, and a `--body-file`
it can't read before the shell runs (a variable, `~`, a file the same command writes), saying to write
it first (digib/wow-core#122, #136). It refuses `rm -rf`, `git clean -f` and `git reset
--hard` reaching outside the repository's root, `~` and absolute paths included, so one session can't
delete another project's checkout; within the root they pass, and so does the temp directory, where a
session keeps its scratch files. So do the clones of the product's other repositories that `WOW.md`'s
`repos:` lists ([repos.md](repos.md)), once the clone's `origin` is the repository listed, which is read
only for a deletion that reaches it: a folder no repository lists, or a listed one cloned from another
repository or missing, is refused, saying which (digib/wow-core#220). `rm -rf` of the root itself, a
listed clone's, or a directory holding the root, is refused,
and so is a path the gate can't read before the shell expands it (a variable, `~user`, `$(…)`, a brace
such as `{a,b}`, a parenthesis such as zsh's `*(N)`, a glob outside the root, or one that can match the root, as `../*` and `*/..` can
even where the temp directory holds the checkout, and a `cd` into a glob): it asks for the literal path, and so is a link within the root leading outside it.
It also refuses an agent's edit of a file the sync wrote, one the `.wow/version` of the repository the file is in, whichever the session started in (digib/wow-core#220),
lists with wow's hash (its agents' settings, where its own sit beside wow's entries, aside), so a difference goes in
`WOW.md` or to wow when it's made, not found as drift at the next sync. A file under `skip` is the
project's own and isn't refused. Nor is a copy the project kept from before wow, which the record
lists with no hash: its text is the project's until it's reconciled with wow's (digib/wow#272). wow itself,
with no record of a sync, is never refused. A file changed some other way (a shell command, a
person's editor) is refused when it's committed, to be unstaged and its difference moved the same
way: the pre-commit hook's `synced`
(`node .wow/scripts/check.ts --commit {staged_files}`, `templates/lefthook.yml`) compares each staged
file the record lists, its stamp aside, with the hash the sync recorded, and holds each other staged
file to the taken skills' gates (`playwright-accessibility`'s: no file scanning by itself, outside the skill's helpers). The sync's own commit, which
stages `.wow/version` too, passes, as do the project's settings and its own files. A project whose
`lefthook.yml` came before this adds the command to its `pre-commit`.

**How it reads a command.** Every check reads the command line through one reader,
`.wow/scripts/command-line.ts` (digib/wow-core#184). It finds each command the shell runs, wherever it
runs it:

- after `&&`, `||`, `;`, `|`, `&` or a new line;
- in a group, a subshell, a function's body or a `case` arm;
- behind `!`, `env`, `time`, `nohup`, `command`, `exec` or `sudo`, and the variables set before it;
- inside `$(…)`, backticks or `<(…)`, bare, in double quotes or in an unquoted heredoc's body;
- in the text `bash -c`, `sh -c`, `eval` or `env -S` is given, four levels deep; deeper is refused.

A command is found by its path too (`/usr/bin/git`), and behind a prefix in quotes.

Each command's words are read as the shell passes them on. Quoted text, a quoted heredoc's body and a
comment only name a command. A value a check depends on that the gate can't read before the shell runs
is refused, saying what to write instead. A command whose name is a variable is refused only where a
command the gate checks follows it (`$GH pr create`). Like the deny rules below, it stops a slip, not a
way round it. It can't see text that is wholly a variable (`eval "$X"`), a script's own commands,
`xargs`, `find -exec` or `find -delete`, `ssh`, or an alias or a function defined in an earlier command.
Nor does it read a body given through what the shell expands (`--body "$BODY"`, `--body "$(cat
body.md)"`) or piped to `-F -`: it holds the command's own text to the skills' gates instead.

**A `WOW.md` that doesn't parse** never locks the session out (GH-5). This happens with a merge's
conflict markers, as a hop's merge leaves them, or with a line mistyped. The gate and git's hooks then
read `WOW.md` as HEAD has it, and say so in one line naming its line with every refusal (an agent
reads a hook's words only where it refuses). Where HEAD's doesn't parse
either, the settings are unknown and each is read at its strictest:

- no coding agent's settings are exempt from the synced copies' rule;
- every PR is the repository's own;
- every skill gate runs.

A `WOW.md` that doesn't parse is never committed, and `doctor.ts` names it. A PR, a commit and a
push are refused in one line saying how to go on: fix that line, or
`git checkout HEAD -- WOW.md`. What mends the file (an edit, `git status`, `checkout`, `add`,
`merge --abort`, an issue's comment) is let through. Any other error in the gate or the check's
runner is refused in one line naming its file and line, never a stack trace. A skill's `gate.ts`
reads `WOW.md` through `front-matter.ts`'s `settings()`, which never throws.

The check is recorded as passed by `node .wow/scripts/check.ts`, which runs `WOW.md`'s `check` (never
a command that runs the runner itself), and by its `--push` mode in the pre-push hook, which first
refuses a push to `main`, read from where each ref goes rather than the branch it's pushed from, so
`git push origin HEAD:main` from a branch is refused too (digib/wow#261). The hook is lefthook's script
`.lefthook/pre-push/wow.sh`, synced executable, rather than a command, as lefthook skips a command when
the push changes no files, as pushing a branch already on the remote to `main` does. A project whose
`lefthook.yml` came before this replaces its pre-push `no-push-to-main` and `check` commands with the
template's `scripts:` entry for `wow.sh`. The hooks that
call the gate are merged into each agent's settings on every sync (Claude Code's
`.claude/settings.json`, Codex's `.codex/hooks.json`): wow's entries, found
by the gate's path, added or updated, and the project's other settings and hooks kept. So are wow's
`permissions.deny` rules in Claude Code's, keeping secret files and the commands that print a tool's token out of an
agent's reach (`security` skill, Secrets):
wow's first, the project's own deny rules after them, a `!` exception among them. wow's deny rules
also keep out the `gh` commands that delete for good or change who can reach a repository, the
account or its secrets (digib/wow#219): deleting an issue, a release, a Project or a label, a repository's
deletion, archiving, renaming or visibility, rulesets, secrets, `gh auth login` and `refresh`, SSH
and deploy keys, and Claude Code's memory folder (listed in Claude Code's adapter, `coding-agents/claude-code/project/.claude/settings.json` in wow; for Codex, its command rules,
`.codex/rules/wow.rules`). The person runs these in their own
terminal. A rule matches the command's text: it stops a slip, not a way round it (`gh api -X PATCH`, a
flag before the subcommand, a script); [agents' own account](agents-account.md) is what holds, with the
same rules in the organisation's [managed settings](agents-account.md#managed-settings), which no
project or agent can edit away. wow's `attribution` is merged the same
way: empty, keeping Claude Code from adding a line naming itself to a commit or a PR
(`git`, Commits), its commit line `Co-authored-by:` the agents' own account
where `WOW.md`'s `agents:` names one. So are wow's other top-level settings, each a single value set to wow's
and removed once wow drops it: Claude Code's `autoMemoryEnabled`, off (`principles`, 1). `--check` shows
them current, behind or edited there, as it shows a skill; `skip: [.claude/settings.json]` leaves them
out, and so does skipping any agent's settings file. A rule the project adds (end-to-end tests when pages changed) goes in its own
`scripts/gate.local.ts`, never in an edited copy: its default export is given the command, the PR
command's kind (`'create'`, `'ready'` or `null`) and the repository's root, and returns the problems to
refuse with, each a line. Like any of the project's own scripts (the one `WOW.md`'s `check` names
among them), Node runs it quietly where the project's `package.json`, or one beside it, says
`"type": "module"`; otherwise it warns on each command (digib/wow#202).

```ts
// scripts/gate.local.ts
export default ({ pr }: { command: string; pr: 'create' | 'ready' | null; root: string }) =>
  pr && !process.env.E2E_PASSED ? ['Run the end-to-end tests: pnpm test:e2e'] : [];
```

## Each coding agent

A coding agent's **adapter** is a folder in wow, `coding-agents/<agent>/`, synced into the project's
`.wow/coding-agents/<agent>/` for each agent `WOW.md`'s `coding-agents:` names (`[claude-code,
codex]`). Where it names none, the sync takes Claude Code's, as before adapters, and says so on every
sync. Its `adapter.ts` tells the gate how the agent's hook input reads; its `project/` folder holds
what the sync writes into the project, by the path it's written to, a `.json` file (the agent's
settings) merged and any other copied; its `README.md` says how the gate is wired into that agent and
what doesn't hold under it. wow has Claude Code's and Codex's, Codex's written from its documentation and
not yet tried under it. An agent wow has no adapter for is refused by the sync; another is added to
wow, as a folder of its own, never kept in a project.

**What holds under any agent, and what only the gate guards:**

| Rule | What holds it | Under any agent |
| --- | --- | --- |
| A commit's message: its type, its issue's key, no vendor's trailer | The commit-msg hook (`check-message.ts`) | Yes, unless git's hooks are skipped |
| Markdown lint, the skills' gates on what's staged, a synced file changed, a lockfile the pinned pnpm wouldn't write | The pre-commit hook (`check.ts --commit`) | Yes, unless skipped |
| The check passed before a push, no push to `main` | The pre-push hook (`wow.sh`) | Yes, unless skipped |
| The check passed on a PR, its skills' gates on the branch with it | `wow-check.yml` (`WOW.md`'s `ci: on`), required by the ruleset ([github.md](github.md)) | Yes, after the PR is opened |
| A PR's title without a commit type, and its body: its sections, `Closes #<issue>` and each open sub-issue of a group it closes, and the skills' body gates | `pr-body.yml`, where the ruleset requires it ([github.md](github.md)) | Yes, after the PR is opened |
| An approval counted only from a code owner | The default branch's ruleset | Yes |
| Git's hooks never skipped (`--no-verify`, `LEFTHOOK=0`, `core.hooksPath`) | The gate | Only under an agent whose adapter runs it |
| A PR only after the check passed, with its title and a full body | The gate | Only under an adapter; on GitHub, after it's opened |
| The check as its command's only step | The gate | Only under an adapter |
| A body for GitHub a taken skill's gate refuses | The gate (the skill's gate) | Only under an adapter; a PR's, after it's opened |
| An open PR's branch, the default branch forced or deleted, an agent's approval | The gate | Only under an adapter |
| Deleting outside the repository's root and its listed clones | The gate | Only under an adapter |
| A synced file edited | The gate; the pre-commit hook at the commit | The commit, yes; the edit, only under an adapter |
| The project's own rule (`scripts/gate.local.ts`) | The gate | Only under an adapter |
| Secret files out of reach | Claude Code's deny rules | Claude Code only; Codex has no file rules |
| Commands printing a token, `gh` commands that can't be undone | Claude Code's deny rules; Codex's command rules | Under each with a rule matching the command's text |

So a team whose agent has no adapter has git's hooks, which nothing stops it skipping, and GitHub's
rulesets and workflows. Each adapter's `README.md` names what doesn't hold even under it.

## A skill's gate

A skill that refuses something at a commit, on the branch or in a body for GitHub has a `gate.ts`
beside its `SKILL.md`. The check's runner (`.wow/scripts/check.ts`) and the gate load each one
that's there and not under `WOW.md`'s `skip`, and ask it at three moments: `commit`, what's staged;
`branch`, what the branch adds, before `WOW.md`'s `check`; `body`, a body going to GitHub, with the
repository it's written to where the command names one.
`playwright-accessibility`'s refuses a file scanning by itself, outside the skill's helpers. A skill skipped is held to none of it, and nothing else
names its scripts; a `gate.ts` that can't be loaded refuses, naming its file. A project's own skill
adds its gate the same way. What a skill checks over the whole repository isn't its gate: it's a
script `WOW.md`'s `check` names. `documentation` has both: `check-skills.ts` reads every skill, and its
gate holds to the same rules the project's own skills that a commit or the branch touches, a commit's
as staged. A commit that only deletes a file a skill links to is refused on the branch, not at the
commit: lefthook runs no job for a deletion alone.

A script only one skill uses lives in that skill's folder; one a hook, a workflow, the gate or a second
skill calls is in `.wow/scripts/`, which every project gets whatever it skips (digib/wow#414).
