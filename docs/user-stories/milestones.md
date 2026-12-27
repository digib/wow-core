---
description: Which issues are in which milestone, and how grooming places each open issue
---

# Milestones

A milestone is a stage of the product, with a goal (`issues` skill, Milestone). An issue goes into the
milestone whose goal it serves; one that serves none open carries the label `milestone: none`, its
reason in a comment. Grooming places what's neither, from one search (`sprint` skill, preparing.md),
and the Roadmap view shows the milestones and what's still to place.

## Story 5: Every open issue is placed

**As a** product owner, reading the Roadmap  
**I want to** see each open issue in the milestone whose goal it serves, or marked as serving none,
and the rest listed at every grooming  
**So that** a milestone's count says how far its stage is, and no issue waits unplaced with nobody
having decided

- [x] `AC.5.1.1` Setting up GitHub for a project makes the label `milestone: none`
- [x] `AC.5.1.2` The Definition of Ready, `issues`' Milestone and `sprint`'s sprint's issue state one
  rule: an issue has the milestone whose goal it serves, or `milestone: none`; an epic and the sprint's
  issue have no milestone
- [x] `AC.5.1.3` Grooming lists, by one search, the open issues with no milestone and no
  `milestone: none`, leaving out epics and the sprint's issues
- [x] `AC.5.1.4` The Roadmap view leaves out issues labelled `milestone: none`, epics and the sprint's
  issues
