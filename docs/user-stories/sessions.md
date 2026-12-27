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
