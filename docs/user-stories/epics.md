---
description: What an epic is, how the sprint's meetings treat one, and a group of issues worked as one
---

# Epics

An epic is a goal bigger than a sprint, its work as GitHub's sub-issues, in the order GitHub's list
keeps (`issues` skill, Issues). It goes into no sprint and carries no Priority: its sub-issues do.
A group of issues sharing one cause, made at grooming, is a parent issue without the `epic` label,
worked as one issue (`sprint` skill, preparing.md, step 2). What the plan shows of them is story 2's.

## Story 25: An epic is a goal the sprint sees

**As a** product owner, planning and reviewing the sprint  
**I want to** see which goal each issue serves, and how far each goal is, without an epic competing
with its own work for the sprint  
**So that** what the team builds adds up to the goals I set, and the board never offers a goal, or a
group's parts, as work to take

- [x] `AC.25.1.1` The glossary, `issues`' pieces and the epic form say one thing: an epic is a goal
  bigger than a sprint, labelled `epic`; a group made at grooming is a parent issue without it
- [x] `AC.25.1.2` A group's parent goes into the sprint, worked as one issue, and its sub-issues stay
  out of the sprint and of Ready; `preparing.md`, `session` and `retro.md` say so, and how one
  already Ready is taken back out
- [x] `AC.25.1.3` An epic has no Priority, by rule in `issues`' Types and fields
- [x] `AC.25.1.4` Planning looks at the open epics, the Epics view beside the Ready view: whether
  each goal still holds, and whether its next sub-issue is in Ready, or why not
- [x] `AC.25.1.5` Refinement makes a candidate too big for a sprint an epic, its Goal in the product
  owner's words, each sub-issue fitting a sprint
- [x] `AC.25.1.6` The review gives one line for each epic a closed issue served, with its progress,
  and checks the Goal of an epic that closed in the sprint against what was built
- [x] `AC.25.1.7` An epic has no checklist: its order is GitHub's sub-issues list, read and set by
  the calls `issues` names, by the sub-issues' ids; the epic form asks for none, and the glossary,
  `preparing.md`, `analysis` and `session` tick none
- [x] `AC.25.1.8` A group's PR closes its parent and each of its open sub-issues, each by a
  `Closes #<n>` of its own: the body check, in the gate and on GitHub, refuses a body closing an issue
  that has open sub-issues and no `epic` label, naming each one it doesn't close. An epic's PR and a
  sub-issue already closed aren't held to it, and GitHub refusing or not answering is said, never
  read as no sub-issues; `session`'s group rule and `git`'s Pull requests say so
