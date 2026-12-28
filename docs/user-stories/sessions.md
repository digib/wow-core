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
