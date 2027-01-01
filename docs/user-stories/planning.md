---
description: How a sprint's review and retro reach the next sprint's planning, and when its issue closes
---

# The sprint's planning

A sprint's planning starts from what the last one taught: its review's new issues and its retro's
actions, read from the last sprint's issue (`sprint` skill, preparing.md, step 1). That issue closes
only once its review and retro are written, and the script a session runs at its start says when
they aren't (`sprint-issue.ts`).

## Story 26: A sprint's review and retro reach the next planning

**As a** product owner, preparing a planning  
**I want to** plan the next sprint only after the last one's review and retro, with what they found
missing and each action they agreed in front of me as candidates  
**So that** the next sprint starts from what the last one taught, and no sprint's issue closes with
its review or retro left empty

- [x] `AC.26.1.1` `preparing.md` says the order: the retro, then preparing's step 1, then the
  planning; preparing may start earlier, and its step 1 is completed after the retro
- [x] `AC.26.1.2` Preparing's step 1 reads the last sprint's issue: its review's new issues and its
  retro's actions, each listed as a candidate with its owner, beside what the Project's sprint shows,
  with the command that finds that issue once it's closed
- [x] `AC.26.1.3` The sprint's issue's form has a prefilled line under Last sprint for what the
  last review and retro carried in
- [x] `AC.26.1.4` Every retro action is an issue labelled `retro` and assigned to its owner, or a
  merged change, never only a line on the sprint's issue; it comes to the next planning as a
  candidate, listed first, and the product owner orders it; `retro.md` says so
- [x] `AC.26.1.5` `SKILL.md` says the sprint's issue closes once its Review and Retro are written in
  its body and each retro action is an issue or a merged change linked from it; a meeting `WOW.md`
  drops needs no section, and a retro with no actions says so. `preparing.md` says a first sprint
  has no last sprint's issue
- [x] `AC.26.2.1` `sprint-issue.ts` says which of an issue's Review and Retro is empty (a bare
  heading, `_No response_`, or only the Retro's line the form prefills, unticked, however it's
  wrapped), never a section of actions written as unticked lines: on its line for a sprint that ended,
  and, while the next sprint's issue is open, for the current sprint's issue on its line for the one
  being prepared
- [x] `AC.26.2.2` A meeting `WOW.md` drops (`review: none`, `retro: none`) is never called empty
- [x] `AC.26.2.3` Where `WOW.md` names no Project, an older open sprint's issue is said to be open
  too, with its empty sections, beside the newest: whether its sprint ended can't be told
- [x] `AC.26.2.4` It reads the bodies in the same list of issues it already asks for, one call for
  each repository as before
