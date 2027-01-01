---
description: What the Project's board shows of each issue in the sprint, and what moves it
---

# The board

The Project's This sprint board, which the sprint's issue links as the plan's state (`sprint` skill).
An issue's Status moves with its work: a planning or a grooming sets Ready with the sprint,
a session sets In progress and In review (`session` skill), and the Project's own workflows set Done
(`issues` skill, project.md). `status.ts` makes each move; `plan.ts` names what's been missed. `sprint.ts` sets an issue's
sprint alone, and adds the next sprints before a planning needs them.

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
- [x] `AC.2.2.1` An issue brought into a sprint is set to Ready and given the sprint by its title in
  one step; an unknown title is refused, listing those there are
- [x] `AC.2.2.2` An issue taken out of a sprint goes back to Ready with no sprint
- [x] `AC.2.2.3` The plan names each of its open issues still in Backlog (in any case) or No Status,
  with the command that sets it Ready
- [x] `AC.2.2.4` An issue a session takes during a sprint shows on the sprint's board: set In progress
  or In review with no sprint, it's given the current one, and that's said; one already in a
  sprint keeps it, and one in a later sprint is named, to be asked about before it's moved
- [x] `AC.2.2.5` An issue's sprint is set alone, by its title or as the current one, or emptied, its
  Status left as it is; a title the field lacks, or the current one where no sprint holds today, is
  refused, listing those there are and naming the command that adds them
- [x] `AC.2.2.6` The next sprints are added on request, four or the number asked for: every
  sprint there, the completed ones too, is sent back with its id, and the new ones follow the last
  with its length, titled as it is (`Week <n>` by ISO week, `Sprint <n>` by the next number)
- [x] `AC.2.2.7` Where no sprint holds today, the sprint holding it is added first: before the first
  one of a new Project, or after a field that lapsed, whose weeks nobody planned aren't made; a break
  between two sprints, and the days before a new Project's `Sprint 1`, are said and left to the
  Project's settings
- [x] `AC.2.2.8` What each sprint held is said before anything is written, and afterwards every
  sprint is checked to be there by its id, every new one as it was sent, and every item, an
  archived one too, to be in the same one: one that isn't is named and the command fails
- [x] `AC.2.2.9` A field with no sprint, or whose last title is neither `Week <n>` nor `Sprint <n>`,
  is refused and nothing is written; where `WOW.md`'s sprint length differs from the field's, that's
  said and the field is followed
- [x] `AC.2.2.10` `issues`' project.md and `sprint`'s preparing.md name the command that adds
  sprints, and preparing.md says to run it when the field has none for the coming sprint
- [x] `AC.2.2.11` The sprint has one word: the commands take `--sprint` and `--no-sprint`, and one
  written `--iteration` or `--no-iteration`, as they were before the field was named `Sprint`, is
  refused with the flag that replaced it, before GitHub is asked anything
- [x] `AC.2.2.12` The plan is read from the Project's one field of GitHub's iteration type, whatever
  it's named; where that isn't `Sprint`, the plan says so, with the flag that renames it, and is
  still printed
- [x] `AC.2.2.13` The plan and its snapshot name the epic each issue serves: its nearest ancestor
  labelled `epic`, a group's parent passed over on the way up, and another repository's epic named
  as the plan names that repository's issues
- [x] `AC.2.2.14` The plan names each open issue in the sprint whose parent isn't labelled `epic`, in
  any case, with the command that takes it out of the sprint and back to Backlog, or says to label
  an epic missing its label: a group is worked as one issue, its parent in the sprint. Such an issue
  is never named to set Ready, nor as the next to take
