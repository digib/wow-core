---
name: git
description: Branches, commits, versions and pull requests on GitHub - a branch named for its issue, Conventional Commits with the issue's key, no agent's vendor signing a commit or a PR, the version from the commits' types, a PR's title and body from the template, review, merge, and deleting the branch after it. Use when creating a branch, writing a commit message, opening, describing, reviewing or merging a pull request, deleting a branch after its PR merges, or setting up a repository's versions.
---

# Git and pull requests

Branches, commits, versions and pull requests, and the conventions on them. Issues, their fields and
labels and the Project are the `issues` skill's; setting a repository up is the `adoption` skill's.

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in `<owner>/<repo>` (`repo`), its check (`check`) and the agents' account (`agents`) and replaces
the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A
difference found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

## The issue's key

Every branch, commit and PR carries the key of its issue, so the code's history leads to why it
changed. On GitHub the key is `GH-<issue>` (`GH-42` for issue #42), which GitHub links to the issue
unasked. A team on another tracker, or several (an app's Jira project and its infrastructure's, a
Trello board), names each one's key in `WOW.md`'s `keys` with its address: `APP-42`, or `TR-aBc123`
where a card's id is letters and digits. `scripts/setup-github.ts` makes GitHub link each key there,
a repository's autolink. A commit names whichever issue it's for: the branch's, one of its sub-issues,
another its PR closes (digib/wow#339).

A PR's body says what it does to its issue. `Closes #42` finishes it. `Refs #42` is one of several PRs
on an issue that stays open (digib/wow#308), and the checks accept it only while 42 is open; what stays open is
said on the issue. A follow-up of an issue already closed (a fix after its merge, a note once a
contract is signed) can't close it again: it says `Follows #42`, accepted only while 42 is closed
(digib/wow#357). "Part of #42" is refused, as it closes nothing and no check reads it. The body check asks for a
GitHub issue whatever the commits' keys.

## Branches

From `main`, named `GH-<issue>-short-description` (`GH-42-event-date-in-search`). One issue per branch.

## Commits

`type(GH-<issue>): Description` ([Conventional Commits](https://www.conventionalcommits.org) with the
issue's key, [The issue's key](#the-issues-key)), the description starting with a capital letter.
The part of the product it touches may follow the issue where that helps the reader:
`fix(GH-15/mobile): Keep the name on one line` (digib/wow#146). Types: `feat`,
`fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `style`, `revert`. One change per
commit; the message says only what its diff holds; the body says why when it isn't obvious. Git's hooks
check it: when one refuses, fix what it says, never skip it. Only a person skips a check, in an
emergency, and says so in the PR.

The rule is one script, `.wow/scripts/check-message.ts commit`, which the `commit-msg` hook runs. A
project's `lefthook.yml`, or another tool that runs its hooks, calls it and never copies its pattern,
so the rule can't drift. A refused commit leaves its files staged: unstage those that aren't its
(`git restore --staged <file>`) before committing again, or the next commit takes them all (digib/wow#339).

**No agent's vendor signs a commit,** whatever an agent's own defaults or instructions say: no line
naming it, no `Co-Authored-By:` for it, no "Generated with …" line. The person committing answers for it
(`principles`), so the record names people, not the tools they used, as it never named an editor.
A person who co-wrote it stays a `Co-Authored-By:`, and so does the organisation's own agents'
account where `WOW.md`'s `agents:` names one, which the hook lets through. Commit under the person's
own name. Agents add these lines by default, some from their
own shell without a word, so one list of agents (`.wow/scripts/check-message.ts`) refuses them twice:
in a commit by the `commit-msg` hook, and in a PR's body by the PR body check, which no hook sees and a
squash merge can make a commit on `main`. When the hook refuses a trailer you didn't
write, turn that agent's setting off rather than skipping the hook: [agents.md](agents.md) has each
agent's, read then and when setting an agent up. A cloud agent working alone on its branch (Copilot's
coding agent, Cursor's background agent) commits as itself, as there's no one else to name; the
person who gave it the work answers for its PR. Issues and handoff comments may say an agent drafted
something (`assessed: agent`): there it tells the reader what still needs a person's look.

### Versions

The commits' types decide the version, tagged on `main` after each merge: a breaking change, marked
with `!` (`feat(GH-42)!: …`) or a `BREAKING CHANGE:` footer, raises MAJOR, `feat` MINOR, anything else
PATCH. Never tag by hand, except `1.0.0` when the person who owns the product decides it is; nobody
proposes a version either: a step people must remember is one they skip, and the commits already say
what changed. How the tag and its GitHub Release are made, before `1.0.0` and with `changelog: file`,
is in [versions.md](versions.md).

## Pull requests

A pull request is the change that closes an issue, or one of several on it.

- **Title `GH-<issue>: Description`,** the description starting with a capital letter, with no
  commit type: never `feat(GH-42): …`. The commits carry the type, and the version and the release
  notes are read from them; a typed title reads as one of them (digib/wow#529). It's written with
  `--title`, never filled from the commits (`--fill`). The gate refuses a wrong title or none, and
  the PR body check (`pr-body.yml`) fails a PR whose title is wrong until it's renamed
  (`gh pr edit <n> --title <title>`). Try one with `node .wow/scripts/check-message.ts title -`.
- Body from `.github/pull_request_template.md`, its body in a file
  (`gh pr create --body-file <file>`): `Closes #<issue>` (or `Refs` or `Follows`, [The issue's
  key](#the-issues-key)), what changed, **Testing**, **Review** (what
  each review it lists found, or "not needed" and why, on its label's line or indented under it;
  *Way of working* among them; a review round's line and its report's comment as `session`'s
  `review.md` says), **Try it** (how to try it by hand).
  A group's PR closes its parent and each of its open sub-issues, a `Closes #<n>` to each, since
  GitHub closes only the issue right after each `Closes`: the body check asks GitHub for the
  sub-issues of each issue the body closes, and refuses a body leaving one open, unless the issue is
  an `epic`, whose sub-issues have PRs of their own (digib/wow-core#285).
  The file is written before the command, with the agent's file tool or a command of its own, and
  named by its literal path, never `$dir/pr.md`, `~/pr.md` or `-`, nor written by a heredoc in the
  same command: a coding agent's hook reads it before the shell runs (digib/wow#357).
- **Git's hooks and the gate** (`.wow/scripts/agent-gate.ts`) refuse what breaks these
  rules, a PR before `WOW.md`'s `check` passed among them (`node .wow/scripts/check.ts` runs it and
  records it). When one refuses, do what it says, never skip it. What the gate refuses, and where a
  rule the project adds goes, is in `adoption`'s `gate.md`.
- **No agent signs a PR:** no "Generated with …" line or other footer naming one, as in commits. The
  PR body check (`.github/workflows/pr-body.yml`) refuses one, and a body naming no issue, missing
  a template section's heading, or one with only comments and empty list items under it. When it
  fails, edit the body (`gh pr edit <n> --body-file <file>`): it runs again. Try a body first with
  `node .wow/scripts/check-message.ts pr <file>`.
- **A branch that changes `.github/workflows/`,** a sync's among them, is pushed only by a GitHub CLI
  signed in with the `workflow` scope: GitHub refuses it otherwise (`refusing to allow an OAuth App to
  create or update workflow`). The person adds it once with `gh auth refresh -s workflow`, which signs
  in through the browser, so an agent asks them rather than running it.
- **Review:** every PR by someone other than its author; a review round informs the reviewer; it
  isn't one. A junior's PR by the lead; the lead's by the junior, as a way to learn the code, with
  the lead answering every question asked. An agent never approves; the default branch's ruleset
  doesn't count its approval (`adoption`'s `github.md`).
  With `WOW.md`'s `agents:`, that account opens agents' PRs; a person approves each, reading every line.
  The gate refuses an agent's `gh pr create` while `gh` is signed in as anyone else (`adoption`'s
  `gate.md`).
- **Merge** when the checks pass and the review approves. The default
  branch is protected by a ruleset: no pushes, PRs only, an approval by someone other than the last
  pusher, its checks required (`adoption`'s `github.md`).
- A commit pushed after the PR merged isn't in it: check `gh pr view <n> --json mergedAt` first, and
  open a new PR if it's merged.
- **After the merge,** the branch goes, on GitHub and in each checkout, so `git branch -a` shows only work
  still open. Once the PR has merged, checked by a command that fails unless it has, never taken from
  being told (`gh pr view` exits 0 open or merged), delete it here and on GitHub, unless the
  repository deletes it itself (its "Automatically delete head branches", `gh api repos/<owner>/<repo>
  --jq .delete_branch_on_merge`): `test "$(gh pr view <n> --json state --jq .state)" = MERGED && git
  switch main && git pull && git branch -d <branch> && git push origin --delete <branch>`, then `git
  fetch --prune`. The gate refuses an agent's delete of a branch an open PR has as its head,
  and one `gh` can't check. `git branch -d` refuses a branch whose commits
  `main` doesn't have as they are, which after a squash merge is every one: `-D` it only when the branch
  is what the PR merged (`git rev-parse <branch>` is `gh pr view <n> --json headRefOid`), else find out
  what the rest is first.
