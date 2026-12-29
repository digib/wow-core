---
description: What the Project's board shows of each issue in the sprint, and what moves it
---

# The board

The Project's This sprint board, which the sprint's issue links as the plan's state (`sprint` skill).
An issue's Status moves with its work: a planning or a grooming sets Ready with the sprint's iteration,
a session sets In progress and In review (`session` skill), and the Project's own workflows set Done
(`issues` skill, project.md). `status.ts` makes each move; `plan.ts` names what's been missed.

## Story 2: The board shows where each issue is

**As a** product owner, reading the sprint's board  
**I want to** see each issue's Status move as its work does, without anyone setting it by hand  
**So that** the board shows what's ready, in progress and in review, and nothing in the plan shows as
backlog

- [x] `AC.2.1.1` An issue is set to a Status by the option's name, on the Project `WOW.md` names, and
  added to it first when it isn't there
- [x] `AC.2.1.2` Status moves only forward, Backlog, Ready, In progress, In review: a move back is
  skipped and said, the same Status writes nothing, and an option outside that order, a project's own,
  is set as asked
- [x] `AC.2.1.3` Done is refused, being the Project's workflows'; an unknown Status is refused, listing
  those there are, and nothing is written
- [x] `AC.2.1.4` Where `WOW.md` names no Project, nothing is asked of GitHub and nothing is set
- [x] `AC.2.1.5` When GitHub refuses to read or change the Project, the permission it needs is named
- [x] `AC.2.1.6` Where the Project's Status lacks any of wow's five options, setting an issue's Status
  says which, that they aren't guarded, and to rename the Project's options; the Status asked for is
  still set
- [x] `AC.2.1.7` Setting up GitHub for a project makes any of wow's five Status options its Project
  lacks: each option there keeps its id, so its items keep their Status, a new Project's three defaults
  are renamed to wow's, and it says to check the Item closed and Pull request merged workflows
  afterwards
- [x] `AC.2.2.1` An issue brought into a sprint is set to Ready and given the iteration by its title in
  one step; an unknown title is refused, listing those there are
- [x] `AC.2.2.2` An issue taken out of a sprint goes back to Ready with no iteration
- [x] `AC.2.2.3` The plan names each of its open issues still in Backlog (in any case) or No Status,
  with the command that sets it Ready
- [x] `AC.2.2.4` An issue a session takes during a sprint shows on the sprint's board: set In progress
  or In review with no iteration, it's given the current one, and that's said; one already in an
  iteration keeps it, and one in a later sprint is named, to be asked about before it's moved
