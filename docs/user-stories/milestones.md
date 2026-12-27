---
description: Which issues are in which milestone, how grooming places each open issue, and where a stage's goal is written and read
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
