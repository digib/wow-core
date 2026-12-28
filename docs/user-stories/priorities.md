---
description: How the Priorities a planning needs are gathered, put to the product owner and recorded, the same way at every planning
---

# Priorities

An issue's Priority is the product owner's decision (`issues` skill, Types and fields). The grooming
before each planning gathers what's waiting for one from fixed sources (`sprint` skill,
preparing.md), and a script lists what GitHub can show of it, so two preparations of the same
planning propose the same things.

## Story 13: The Priorities are groomed the same way at every planning

**As a** product owner, preparing a planning  
**I want to** be given every Priority waiting for my decision in one table, gathered from the same
sources every time, with a fixed share of the issues that have none  
**So that** nothing I've said or the sessions keep hitting is missed, and the issues with no Priority
are all decided in a known number of sprints

- [x] `AC.13.1.1` `preparing.md`'s Priority step names the sources it reads since the last planning:
  the handoffs and decisions on issues, with their **Found** lines; comments naming a Priority that
  isn't set; the "Seen again" counts; the audit's advisories; and every open issue with no Priority
- [x] `AC.13.1.2` What it proposes reaches the product owner as one table: each issue, its Priority
  now, the one proposed, and why, from the issue's own record, answered row by row at the planning or
  on the sprint's issue
- [x] `AC.13.1.3` Each answer is set with `issue-field.ts` and recorded on its issue in one format:
  the Priority, the day, who decided and where
- [x] `AC.13.1.4` The issues with no Priority are taken oldest first, as many at each planning as
  `WOW.md`'s `sprint:` `priorities:` says, 10 by default, which the template sets
- [x] `AC.13.1.5` An `Urgent` the grooming finds goes into the current iteration, as Grooming in
  between says, not into the next plan
- [x] `AC.13.1.6` `issues`' Setting Priority links the step
- [x] `AC.13.2.1` `priorities.ts` lists the open issues with no Priority, oldest first, leaving out
  epics and the sprint's issues, as many as the setting says, and how many there are in all
- [x] `AC.13.2.2` It lists, on each open issue, the latest comment since a day naming a Priority the issue
  doesn't have, each with the Priority the issue has now
- [x] `AC.13.2.3` It counts the "Seen again" comments since the day across the organisation's
  repositories and those of `wow:`'s owner, a companion's toward the wow issue its `Waits on:` line
  names, each issue with its total and the repositories it was seen in
- [x] `AC.13.2.4` It only reads: what GitHub refused is said with the permission it needs, each
  repository whose comments couldn't be read is named, and the counts say that a search shows only
  what the account can read
- [x] `AC.13.2.5` Another repository is named only where `WOW.md`'s `cite-private` is on
