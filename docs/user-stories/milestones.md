---
description: Which issues are in which milestone, and how grooming places each open issue
---

# Milestones

A milestone is a stage of the product, with a goal (`issues` skill, Milestone). An issue goes into the
milestone whose goal it serves. One about how the repository itself is worked carries the label
`milestone: none`; shipped work no open milestone's goal fits carries `milestone: no goal yet`, the
list new milestones are proposed from. Grooming places what's neither, from one search (`sprint`
skill, preparing.md), and the Roadmap view shows the milestones and what's still to place.

## Story 5: Every open issue is placed

**As a** product owner, reading the Roadmap  
**I want to** see each open issue in the milestone whose goal it serves, or marked as serving none,
and the rest listed at every grooming  
**So that** a milestone's count says how far its stage is, and no issue waits unplaced with nobody
having decided

- [x] `AC.5.1.1` Setting up GitHub for a project makes the labels `milestone: none` and
  `milestone: no goal yet`
- [x] `AC.5.1.2` The Definition of Ready, `issues`' Milestone and `sprint`'s sprint's issue state one
  rule: an issue has the milestone whose goal it serves, `milestone: none` or `milestone: no goal yet`;
  an epic and the sprint's issue have no milestone
- [x] `AC.5.1.3` Grooming lists, by one search, the open issues with no milestone and no
  label of the two, leaving out epics and the sprint's issues, and lists the shipped work with no goal
  yet for the sponsor
- [x] `AC.5.1.4` The Roadmap view leaves out issues with either label, epics and the sprint's
  issues
