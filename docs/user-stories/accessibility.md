---
description: What WCAG 2.2 asks of a page, as the accessibility skill says it
---

# Accessibility

What a product's pages are checked against so people can use them whatever their sight, hearing,
hands or device: held by the `accessibility` skill, each criterion at levels A and AA listed with
its check and its source in its `criteria.md`, read from WCAG 2.2 with its reader (`wcag.ts`). The criteria below
name the standard's criterion rather than restate it: what it asks is read from the Recommendation
the skill cites.

## Story 12: A page judged by the skill passes WCAG's criteria as the standard states them

**As a** developer, building or reviewing a page with a coding agent  
**I want to** judge it by the `accessibility` skill's rules and reach the verdict WCAG 2.2 would  
**So that** a page the skill accepts doesn't fail the standard, and a scan's failure isn't argued
away by a rule laxer than the criterion

- [x] `AC.12.1.1` Every WCAG 2.2 criterion at levels A and AA is listed once in `criteria.md` at its
  level, with a check from its list and where the core adds to it, if anywhere, among
  `accessibility`, `ux` and `design`
- [x] `AC.12.1.2` The rule for 2.5.8 Target Size (Minimum) names its criterion and leaves what it asks
  to the reader: none of the criterion's own wording (its size, its spacing circle, its exceptions)
  is restated, and what the rule keeps is what the standard doesn't say
- [x] `AC.12.1.3` Where the rule for 2.5.8 goes further than its criterion, it says that's the core's
  own choice
- [x] `AC.12.1.4` Each criterion's row in `criteria.md` carries its source: the dated Recommendation's
  address at the criterion, the day it was read and `read`, with a reading on record on that day
- [x] `AC.12.1.5` What the core adds beside a criterion is in the section `criteria.md` gives, naming
  the criterion by its number and its name as the standard words them, as the lead of what's added
  beside it and nowhere else in those sections; they name no criterion `criteria.md` doesn't give
  them
- [x] `AC.12.1.6` No rule restates what its criterion asks: none of the criteria's own measures (a
  duration, a ratio, a size, a spacing, a count) is in a rule
- [x] `AC.12.1.7` The core's stricter choices, beside 1.4.5 and 2.3.1, are among what the core adds,
  each with its reason

### Reading the standard

- [x] `AC.12.2.1` `wcag.ts <criterion>` prints a WCAG 2.2 criterion by its number from the dated
  Recommendation the skill cites: its name, its level, its text with its exceptions and notes as the
  standard words them, the address that opens at it and its Understanding page's address
- [x] `AC.12.2.2` A number the Recommendation doesn't have is refused, naming it, and so is an answer
  from the W3C that isn't the Recommendation's page; nothing is recorded for either
- [x] `AC.12.2.3` Each criterion printed is recorded in `docs/sources/read.jsonl`, once a day, with
  the Recommendation's version and the address; outside a repository nothing is recorded and it says
  so
- [x] `AC.12.2.4` A source line linking a criterion in the dated Recommendation and marked `read` is
  refused where the record has no reading of that criterion on one of the line's days; one marked
  `carried over` needs none: in what's staged at a commit, in what the branch adds and in a body sent
  to GitHub with `gh`
- [x] `AC.12.2.5` Where `WOW.md` skips the skill, nothing is refused for a source of WCAG's, and a
  project that skips `legal` and takes `accessibility` is held to it all the same
- [x] `AC.12.2.6` `criteria.md`'s criteria, their names and levels, are read with the reader, each
  with a reading on record, and no source of WCAG's in the skill is carried over
