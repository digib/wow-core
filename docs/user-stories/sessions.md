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
  whose title starts with the title of the Project's iteration holding today; one of a later iteration
  is named as being prepared, and one of an earlier as to close
- [x] `AC.17.1.3` Two open sprint's issues of one iteration are refused, and so is one whose title
  starts with no iteration's; where `WOW.md` names no Project, the sprint's issue is this repository's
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
