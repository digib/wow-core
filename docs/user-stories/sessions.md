---
description: What a coding agent's session leaves for the next one, and where
---

# Sessions

What a session on an issue leaves for the sessions after it, held by the `session` skill (Finishing)
and by the coding agents' adapters, which keep a tool that would hold it elsewhere out of the agent's
reach.

## Story 3: Work for a later session is on an issue

**As a** developer, ending a session with work decided for a later one  
**I want to** have that work on an issue before a new session is suggested, never only in a
suggestion my editor offers  
**So that** the next session, the sprint's plan and the retro find it, whether or not I start that
session now

- [x] `AC.3.1.1` In a project that syncs Claude Code's adapter, a rule denying its editor's
  session-suggestion tool is among wow's deny rules in the project's settings

## Story 9: A `WOW.md` that doesn't parse never locks the session out

**As a** developer, in a session whose `WOW.md` doesn't parse (a merge's conflict markers in it, or a
line mistyped)  
**I want to** have the gate and git's hooks go on with the settings they can read, and say in one
line what's wrong  
**So that** the agent can still mend the file, and nothing is let through that the settings would
refuse

- [x] `AC.9.1.1` Where the working tree's `WOW.md` doesn't parse, the gate and git's hooks read HEAD's,
  and say so in one line naming the file and the line, with every refusal (an agent's hook isn't
  read where it lets a command through)
- [x] `AC.9.1.2` Where HEAD's doesn't parse either, or there's none, the settings are unknown, each
  at its strictest: no coding agent's settings exempt from the synced copies' rule, every PR the
  repository's own, every skill gate run
- [x] `AC.9.1.3` What needs a setting neither copy gives (`gh pr create`, `gh pr ready`, a commit,
  a push) is refused in one line naming the file, the line and how to go on
- [x] `AC.9.1.4` `git status`, `git checkout`, `git add`, `git merge --abort` and an edit of `WOW.md`
  are let through while it doesn't parse, under Claude Code's adapter and Codex's
- [x] `AC.9.1.5` Any other error in the gate, or in `check.ts` under git's hooks, is refused in one line
  naming the file, never a stack trace
- [x] `AC.9.1.6` Outside a repository the gate goes on by the hooks' rule alone and prints nothing of
  git's; where git fails there for any other reason, its line is still said

## Story 16: The default branch is never rewritten from a session

**As a** developer, whose coding agent pushes for me, in a repository whose default branch GitHub may
not protect  
**I want to** have the gate refuse any push from the session that would rewrite or delete the default
branch, however the push names it  
**So that** the history everyone builds on changes only by a merged PR

- [x] `AC.16.1.1` A forced push to the default branch is refused, forced by a flag (`--force`, `-f`,
  `--force-with-lease`) or by a `+` refspec, naming it, as `HEAD`, by `--mirror` or `--all`, or from
  it with no refspec
- [x] `AC.16.1.2` A forced push of a pattern (`refs/heads/*:refs/heads/*`) is refused where git,
  expanding it from the checkout's refs, would push to the default branch
- [x] `AC.16.1.3` A forced push to another branch or of a pattern that doesn't reach the default
  branch, and a push that doesn't force, pattern or not, are let through
- [x] `AC.16.1.4` A push deleting the default branch is refused

## Story 17: A session finds the sprint in every repository on its Project

**As a** developer, starting a session in one of a product's repositories that plan on one Project  
**I want to** have the session find the sprint's issue, the plan and grooming's searches in whichever
of those repositories they're in  
**So that** a session in a sibling repository checks in on the running sprint and reads its plan
whole, and a repository it can't read is said, never taken for one with nothing in it

- [x] `AC.17.1.1` The repositories on this Project are read in one place: this one, and each that
  `repos:` lists whose `WOW.md`, at its clone's `origin/HEAD`, names the same `project:`; a listed clone
  that's missing or can't be read is named and fails the run, and `node .wow/scripts/repos.ts` prints
  them, one a line, for grooming's searches
- [x] `AC.17.1.2` The sprint's issue is the open issue labelled `sprint`, in any of those repositories,
  whose title starts with the title of the Project's sprint holding today; one of a later sprint
  is named as being prepared, and one of an earlier as to close
- [x] `AC.17.1.3` Two open sprint's issues of one sprint are refused, and so is one whose title
  starts with no sprint's; where `WOW.md` names no Project, the sprint's issue is this repository's
  newest open one
- [x] `AC.17.1.4` The plan names the issues of the repositories on this Project as its own, title and
  the command that sets each Ready, even with `cite-private` off, each by `owner/name#n`
- [x] `AC.17.1.5` A repository GitHub refuses is said with the permission it needs, and one it doesn't
  find as absent or not visible to the account, never as one with no sprint's issue

## Story 19: A session works in the product's other repositories by their own rules

**As a** developer, whose session works in the clones of the product's other repositories that
`WOW.md`'s `repos:` lists  
**I want to** have the gate judge each edit and deletion by the repository it reaches, wherever the
session started  
**So that** a sibling's synced copies are as safe from an edit as this repository's, and its build
caches can be cleared without asking, while a folder no repository lists stays out of reach

- [x] `AC.19.1.1` An edit of a file the sync recorded is refused in the repository the file is in, by
  that repository's `.wow/version`, whichever repository the session started in; a file in a
  repository with no record passes
- [x] `AC.19.1.2` `rm -rf`, `git clean -f` and `git reset --hard` pass within a clone `repos:` lists,
  reached by its path or after a `cd` into it, once the clone's `origin` is the repository listed;
  `rm -rf` of the clone's own root is refused, as this root's is
- [x] `AC.19.1.3` They're refused in a folder `repos:` doesn't list, and in a listed one that isn't a
  clone of the repository listed, saying why; the clone's `origin` is read only for a deletion
  reaching outside this root
- [x] `AC.19.1.4` A command run in a sibling's checkout is judged by that sibling's `WOW.md` and its
  own list

## Story 24: A review round's reading and its fixes are on the PR

**As a** reviewer, approving a PR an agent's session opened after its review round  
**I want to** read what each round read, found and found sound in a comment of its own, and each of
its fixes as a commit of its own  
**So that** I see that the review was done and what it changed, round by round, and not only a line
for each finding that was fixed

- [x] `AC.24.1.1` Before a review round reads, the work is committed on its branch, not pushed, one
  change per commit, and `WOW.md`'s check has passed; starting the round counts as the person's ask
  for these commits and for its fixes', while a push and the PR stay theirs to ask for
- [x] `AC.24.1.2` The round reads what's committed against `main`, and each fix it brings is a commit
  of its own, its message naming the finding; a commit a round has read is never amended, squashed
  or rebased, and a branch behind `main` takes it by a merge
- [x] `AC.24.1.3` The check runs again after the fixes, before the push
- [x] `AC.24.1.4` `session`'s Finishing 2 and 4 say the same order: commits and the check, the
  round, its fixes, then the push and the PR once asked
- [x] `AC.24.2.1` `review.md`'s Its report says each round's report is a comment of its own on the PR,
  posted by the session once the PR is open: what it read, its findings as they came, each with what
  was done and the commit that fixed it or why it wasn't changed, what it checked and found sound,
  and what it couldn't read
- [x] `AC.24.2.2` The PR's **Review** names each round on a line under **Correctness**, what it read
  and a link to its comment, with no label of its own, and keeps a line per finding; the PR
  template's comment says so
- [x] `AC.24.2.3` A later round reads only what changed since the one before, and posts its own
  comment, naming the earlier one
- [x] `AC.24.2.4` Where the session ends before a PR is asked for, the report is a comment on the
  issue, named in the handoff and linked from the PR once it opens

## Story 27: A check is reported by its own answer

**As a** developer, whose coding agent runs the project's check and tells me how it went  
**I want to** be told it passed only when the check itself passed, however the agent's tool ran it,
in the foreground or the background, or moved from one to the other while it ran  
**So that** I never act on a pass that was a later command's exit code

- [x] `AC.27.1.1` `testing`'s Judging a check runs the check as its command's only step, its output
  redirected to a log read in a command of its own, and says why: a tool may move any command to
  the background, and its notice then gives the last step's exit code
- [x] `AC.27.1.2` No skill's example, in a code block or in a line's code, follows the runner,
  `pnpm run check` or `pnpm check` by `;`, a new line, `|`, `||` or a single `&`
- [x] `AC.27.1.3` `testing` says "passed" only from the runner's `✓ Checked` line or the check's own
  exit code, never from a task's notice, and that no `✓ Checked` line means it didn't pass
- [x] `AC.27.1.4` `testing`'s While something runs says a task's notice says the run ended, not that
  it passed
- [x] `AC.27.2.1` The gate refuses the runner, `pnpm run check` or `pnpm check` followed by another
  command after `;`, a new line, `|` or `||`, or put in the background by a single `&`: at a
  command's start, in a group or a subshell, and behind `!`, `time`, `env`, `nohup` or a compound
  command's keyword. Its refusal names the command to run instead
- [x] `AC.27.2.2` The check alone, redirected (`> log 2>&1`, `&> log`), on a continued line, followed
  by `&&`, a closing `;` or a comment, piped or fed a heredoc, or named in quoted text, a heredoc or
  a comment, is let through, and so is a script whose name only begins with `check`
- [x] `AC.27.2.3` Claude Code's adapter calls the gate before the runner, `pnpm run check` and
  `pnpm check`, as its README says; Codex's calls it before every shell command

## Story 28: A session's choice reaches its decider with a second reading

**As a** product owner, asked by a coding agent's session to choose between valid approaches  
**I want to** see the session's recommendation and an independent round's together, before I answer  
**So that** I answer once, and never ask for the second reading myself or answer before it's there

- [x] `AC.28.1.1` `session`'s Starting 8 gives a set of questions its round before the decider sees
  them, run without asking, never an offer of one
- [x] `AC.28.1.2` The decider sees the questions once, with the session's recommendation and the
  round's together, and both where they differ, as `round.md`'s A session's questions says
- [x] `AC.28.1.3` Step 3's confirmations (an assessment, a Priority, a milestone) get no round; a
  decision step 3 finds missing does
- [x] `AC.28.1.4` The round is briefed as `analysis`'s `round.md` says, with what the session read
  in place of an analysis's readings, the person told in one line that it's reading; its report is
  on the issue as a reading, naming the questions and the options it read
- [x] `AC.28.1.5` Building's hard design question goes to its decider the same way, its round first,
  and a set of questions gets one round: another only as Building's A round says
- [x] `AC.28.1.6` `analysis`'s `round.md` and the glossary's analysis round name a session's choice
  beside an analysis's result, and `round.md` a second opinion a person asks for
- [x] `AC.28.1.7` The session's draft (its questions, options and recommendation, as the round read
  them) is posted on the issue beside the round's report, before the decider answers, so the report's
  answer to the draft can be read with it

## Story 29: The gate reads a command as the shell runs it

**As a** developer, whose coding agent runs shell commands that the gate holds to the project's rules  
**I want to** have the gate find each command wherever the shell runs it, read its words as the
shell passes them on, and judge it by the repository it works on  
**So that** no way of writing a command lets it past unchecked, or holds it to another repository's
rules

- [x] `AC.29.1.1` The gate's checks (hooks skipped, the check run alone, a PR created or marked
  ready, its title, the agents' account, a body for GitHub, an approval, a push, a deletion) find a
  command wherever the shell runs it: after `&&`, `||`, `;`, `|`, `&` or a new line; in a group, a
  subshell, a function's body or a `case` arm; behind `!`, `env`, `time`, `nohup`, `command`, `exec`
  or `sudo` and the variables set before it; inside `$(…)` or backticks, bare or in double quotes;
  and in the text `bash -c`, `sh -c` or `eval` is given
- [x] `AC.29.1.2` A command's words are read as the shell passes them on, its quotes and escapes
  removed, so an unquoted title with escaped spaces is read whole
- [x] `AC.29.1.3` A command substitution in an unquoted heredoc's body is read as one the shell runs;
  a quoted heredoc's body, quoted text and a comment only name commands
- [x] `AC.29.1.4` A command the reader can't wholly follow (an unterminated quote, arithmetic, a
  process substitution) is read without a crash
- [x] `AC.29.2.1` A body file the gate can't read before the shell runs (a variable, `~`, a file not
  written yet) is refused for every body for GitHub, saying to write it first and pass its literal
  path
- [x] `AC.29.2.2` A push that forces or deletes, naming its remote or branch through a variable or a
  command's output, is refused, saying to write the name; a push that neither forces nor deletes
  isn't
- [x] `AC.29.2.3` A command whose name is a variable is refused where a guarded command follows it
  (`$GH pr create`, `$GIT push -f`); `eval` and `bash -c` given text with variables are read by the
  same rules, and let through where nothing guarded depends on what they expand to
- [x] `AC.29.3.1` `gh pr ready` is judged by the PR it names, wherever its selector stands and
  whatever its form (a number, a branch, a URL, after flags, with `-R`): that PR's body, and the check
  passed on its head commit, refused where that commit isn't in the checkout
- [x] `AC.29.3.2` A `gh` command's repository is read from a PR's or an issue's URL, then
  `-R`/`--repo` before or after its group, then `GH_REPO` set before it; a PR in another repository
  is that repository's to check
- [x] `AC.29.3.3` A body written to another repository is judged against that repository: a citation
  of its own issues is its own, whether it's public is asked of it, and its `cite-private` is its own
  `WOW.md`'s where it's a readable clone `repos:` lists, otherwise off; a refusal names the
  repository it judged the body against. With no repository named, the session project's is judged,
  as before
- [x] `AC.29.4.1` `adoption`'s `gate.md` says how the gate reads a command, and names what it can't
  see: text that is wholly a variable (`eval "$X"`), a script's own commands, `xargs`, `find -exec`,
  `ssh` and an alias or function defined in an earlier command

## Story 30: The session skill keeps room for the next lesson

**As a** developer, whose coding agent reads the `session` skill whole each time it works an issue  
**I want to** have what a session reads at one step only in a file beside `SKILL.md`, named by that
step  
**So that** the skill stays under its limit with room for the next lesson, and no rule is cut to fit
one in

- [x] `AC.30.1.1` `SKILL.md`'s body is under 4,000 tokens, counted as `documentation`'s check counts
  them
- [x] `AC.30.1.2` Starting 3 links `ready.md`, which holds the Definition of Ready's items and how
  what's missing is asked; Finishing 1 links `done.md`, which holds the Definition of Done's items
- [x] `AC.30.1.3` Finishing 3 links `look-back.md`, which holds where a finding is searched for, what
  it's proposed as and where it's recorded; the step keeps what's looked for and that the person
  agrees first
- [x] `AC.30.1.4` Finishing 4 links `pull-request.md`, which holds how the branch is pushed and the
  body passed; `handoff-comment.md` holds the fields of an issue opened in the session
- [x] `AC.30.1.5` Starting keeps its ten steps and Finishing its seven, by number, and Starting 4
  keeps what's never done to the checkout without asking
- [x] `AC.30.1.6` Finishing 4 says the approver reads and understands every line, and links
  `adoption`'s `agents-account.md`
- [x] `AC.30.1.7` Starting 7 links `before-building.md`, which holds what's weighed before building
  what the step names; Finishing 6 links `after-the-merge.md`, which holds how the merge is checked
  and the plan ticked

## Story 32: A skill near its limit is seen before a branch crosses it

**As a** developer, whose branch adds a line or two to a skill  
**I want to** have a skill near its size limit warned about, and its split planned at grooming  
**So that** my branch, about something else, isn't the one that meets the limit, trims another rule
to fit, or grows into splitting the skill

- [x] `AC.32.1.1` `check-skills.ts` warns of a skill whose body is over 4,500 tokens or 450 lines (90 %
  of a limit), marked as a warning, naming it, its size and that its split is to be planned, and still
  passes
- [x] `AC.32.1.2` A source and its synced copy measure the same, for the warning and the limit: the
  stamp and the blank line before it, at the body's start, aren't counted; a stamp quoted further
  down is
- [x] `AC.32.1.3` A project is warned about its own skills, one kept from before wow among them, never
  about wow's
- [x] `AC.32.1.4` An organisation's wow repository is warned about the skills it owns, never about the
  core's; where the core is developed, every skill is read, `stack/` and `places/` included
- [x] `AC.32.1.5` `check-skills.ts --near` lists only the skills over the warning, or says there are none
- [x] `AC.32.2.1` Grooming runs it, and each skill it lists has an issue to split it, in the repository
  that owns the skill
- [x] `AC.32.2.2` `documentation` says a branch that would cross a limit doesn't trim other text to
  fit: it says the least it can, and the split is an issue of its own

## Story 33: A skill over a limit is refused at the commit

**As a** developer, committing a change to one of the project's skills  
**I want to** have the commit refused where the skill breaks a limit, as the whole check would  
**So that** I fix it in that commit, not in a second one after the check before the push

- [x] `AC.33.1.1` A commit with a staged file of a skill is refused where the skill breaks a rule of
  `check-skills.ts`, the refusal naming the skill, the rule and that it's read as staged; a skill the
  commit doesn't touch isn't read, nor, in a merge, one taken as the other side has it
- [x] `AC.33.1.2` The skill is read as staged, not as the working directory has it: a fix not staged
  doesn't pass the commit, and a break not staged doesn't refuse it
- [x] `AC.33.1.3` A file beside `SKILL.md` is enough: one staged that `SKILL.md` doesn't name, or one
  deleted that it links to. A skill deleted or renamed away isn't asked
- [x] `AC.33.1.4` A project's own skill is refused until its line in `WOW.md`'s Additions is staged
  with it or committed before
- [x] `AC.33.1.5` wow's copies, which `.wow/version` lists with a hash, aren't read at a commit or on
  the branch: the whole check reads them. One kept from before wow is read as the project's own
- [x] `AC.33.2.1` Before `WOW.md`'s check, the skills the branch changes since `main` are held to the
  same, so a commit that only deletes a file, or one made without hooks, is refused there
- [x] `AC.33.2.2` A skill near its limit isn't warned about at a commit, and a project that skips
  `documentation` is held to none of it
