---
description: Which issues are in which milestone, how grooming places each open issue, where a stage's goal is written and read, and a stage read across the repositories on one Project
---

# Milestones

A milestone is a stage of the product, with a goal (`issues` skill, Milestone), written in one sentence
in its description. An issue goes into the milestone whose goal it serves, and upkeep of what ships
into the current one. One about how the repository itself is worked carries the label
`milestone: none`; new work that ships, which no open milestone's goal fits, carries
`milestone: no goal yet`, the list new milestones are proposed from. Grooming places what's neither, from one search (`sprint`
skill, preparing.md), and the Roadmap view shows the milestones and what's still to place.

## Story 5: Every open issue is placed

**As a** product owner, reading the Roadmap  
**I want to** see each open issue in the milestone whose goal it serves, or marked as serving none,
and the rest listed at every grooming  
**So that** a milestone's count says how far its stage is (upkeep included, which no field tells
apart), and no issue waits unplaced with nobody having decided

- [x] `AC.5.1.1` Setting up GitHub for a project makes the labels `milestone: none` and
  `milestone: no goal yet`
- [x] `AC.5.1.2` The Definition of Ready, `issues`' Milestone and `sprint`'s sprint's issue state one
  rule: an issue has the milestone whose goal it serves, `milestone: none` or `milestone: no goal yet`;
  an epic and the sprint's issue have no milestone
- [x] `AC.5.1.3` Grooming lists, by one search, the open issues with no milestone and no
  label of the two, leaving out epics and the sprint's issues, and lists the new work that ships with
  no goal yet for the sponsor
- [x] `AC.5.1.4` The Roadmap view leaves out issues with either label, epics and the sprint's
  issues

## Story 6: A stage's goal is written once

**As a** sponsor, reading the Roadmap  
**I want to** find each stage's goal in one sentence, in its milestone, agreed by me and changed only
when I agree, with what keeps the product working counted in the stage at hand  
**So that** every copy of the goal says the same, and the stage the team works toward is the one I
agreed

- [x] `AC.6.1.1` `issues`' Milestone says a milestone's description holds its stage's goal in one
  sentence, read on the Roadmap view, and that its basis is a goal the sponsor commits to, never a
  list, a roadmap, a date or a version
- [x] `AC.6.1.2` The product owner and the technical lead prepare each stage's goal, keeping the
  roadmap's draft current, and the sponsor, one person or a committee, agrees it: `sprint`'s Roles
  and `roles.md` say so, and neither says the sponsor sets the goals
- [x] `AC.6.1.3` A milestone's end rewrites every copy of its goal from the milestone's sentence, keeps
  two milestones open, as setting up GitHub does, and changes a goal only there or by the sponsor's
  decision on the sprint's issue, never at a retro alone
- [x] `AC.6.2.1` `issues`' Milestone puts upkeep of what ships into the current milestone, the earlier
  of the two open, and the glossary defines both words
- [x] `AC.6.2.2` A stage that closes moves its open upkeep to the next milestone; grooming doesn't flag
  upkeep as misplaced; the monthly review's upgrades go into the current milestone
- [x] `AC.6.2.3` Setting up GitHub labels `milestone: no goal yet` as new work, not upkeep
- [x] `AC.6.3.1` The Roadmap view shows open and recently closed issues by its filter,
  `-closed:<@today-14d`, and the Auto-archive workflow stays off, since Insights doesn't count
  archived items
- [x] `AC.6.3.2` `project.md` gives a link to the Roadmap grouped by Parent issue, filtered
  `has:parent-issue` with the Roadmap's whole filter
- [x] `AC.6.3.3` The review reads a milestone's progress from its own open and closed counts
- [x] `AC.6.3.4` The review shows what closed sprint by sprint from the Project's Insights chart, and
  the retro's record reads it, asking why where it changed and never taking it for a pace

## Story 20: A stage is read across the repositories on one Project

**As a** product owner, grooming a product whose repositories plan on one Project  
**I want to** have each stage's milestones read in every one of those repositories, their counts added
up, and any that's missing or differs named  
**So that** a stage's count says how far it is across the product, each repository's milestones still
its own, and a repository that can't be read is said, never counted as one with nothing in it

- [x] `AC.20.1.1` One command, `node .wow/scripts/milestones.ts`, reads the milestones of the
  repositories on this Project (as `repos.ts` reads them; this repository's alone where `WOW.md` names
  no `project:`) and prints each title's open and closed counts in each repository and summed;
  grooming and the review read it
- [x] `AC.20.1.2` A title is matched exactly: one missing from a repository on the Project, or written
  there in other letter case, is named
- [x] `AC.20.1.3` A title open in one repository and closed in another is named, and the stage counts
  as open until it's closed in every one
- [x] `AC.20.1.4` A description or a due date that differs between the repositories is named
- [x] `AC.20.1.5` A listed clone that can't be read fails the run and is named; a repository GitHub
  refuses is said with the permission it needs, and one it doesn't find as absent or not visible to
  the account
- [x] `AC.20.2.1` `issues`' Milestone says each repository on the Project carries every open stage's
  milestone, empty included, its description a copy of the goal the sponsor agreed, compared but
  never made by a script, and `sprint`'s milestone's end closes it in each
- [x] `AC.20.2.2` `adoption`'s `repos.md` says a repository serving several products names no one
  product's `project:`, so it's left out of the comparison, and its issues can still be added to each
  product's Project
