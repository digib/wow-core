---
description: What setting up GitHub for a project makes, what it says is still to do by hand, and what it never changes
---

# Setting up GitHub

`setup-github.ts` sets up a project's repository and its Project on GitHub once, and again after a
sync brings something new (`adoption` skill, github.md). It reads before it writes, makes only what's
missing, and names what it leaves to be done by hand, with where. What GitHub's APIs make
of a Project, and what's still done in its pages, is `issues`' project.md.

## Story 7: The repository is set up by one script

**As an** organisation admin, setting up a project's repository on GitHub  
**I want to** run one script that makes what's missing and names what's left to do by hand, safe to
run again  
**So that** every project on wow starts from the same setup, and nothing is set up from a checklist
alone

- [x] `AC.7.1.1` The organisation's issue types and fields are read before anything is made; a
  refused read stops the setup, naming the permission it needs, and only GitHub's 404 (a personal
  account) is taken for none
- [x] `AC.7.1.2` The type labels are made only where the organisation has no issue types
- [x] `AC.7.1.3` A missing Priority or Target date issue field is named, with where an organisation
  admin adds it
- [x] `AC.7.1.4` wow's labels are made where they're missing, and one that exists is left as it is; a
  `week` label is renamed `sprint`, the issues it's on keeping it
- [x] `AC.7.1.5` A `team:` label is made for each role `WOW.md` agrees but the developer's, and
  `needs: designer` where there's a designer
- [x] `AC.7.1.6` The open issues with sub-issues are labelled `epic`
- [x] `AC.7.1.7` Each tracker's key gets its autolink, made only where it isn't there; one with
  another address is named, never changed
- [x] `AC.7.1.8` Where `WOW.md`'s `ci` is on, a ruleset requires wow's check on the default branch,
  made only where none does
- [x] `AC.7.1.9` An admin's step GitHub refuses (an autolink, the ruleset) is named with the
  permission it needs, the rest is still made, and the setup fails at its end
- [x] `AC.7.1.10` `WOW.md` is the file given, otherwise the default branch's; arguments or settings
  that can't be read stop the setup before anything is made
- [x] `AC.7.1.11` Every label the setup makes or renames has a description GitHub takes, 100
  characters or fewer, the `team:` labels' included
- [x] `AC.7.1.12` A label GitHub refuses is named in one line with what GitHub said, never as a stack
  trace; the rest is still made, and the setup fails at its end

## Story 8: The Project is set up by API

**As an** organisation admin, setting up the team's Project  
**I want to** have the script make its fields, Status options and views as `project.ts` gives them
(Status's in `AC.2.1.7`), and name what it leaves to me  
**So that** every project's board is the same as the one its skills describe, `plan.ts` orders the plan
by Priority, and only a few steps are left to do by hand

- [x] `AC.8.1.1` The Iteration field is made where the Project has none: four sprints of `WOW.md`'s
  length from its next first day
- [x] `AC.8.1.2` The organisation's Priority is added to the Project where it's missing, and said
- [x] `AC.8.1.3` Each of wow's views is made where no view has its name, with its layout, filter,
  visible fields, grouping and board columns, and no sort, so a table keeps the order it's dragged
  into
- [x] `AC.8.1.4` A view that's there is compared with wow's, its layout, filter, grouping, columns
  and sort, and each difference is named; it's never changed
- [x] `AC.8.1.5` wow's views, Status's order and workflows are in one place, `project.ts`, which
  prints them as a table; project.md's views table says what each is for, and names the same views
- [x] `AC.8.1.6` The workflows are read: one wow needs that's off is named, and Auto-archive on is
  warned of, with the page where each is changed
- [x] `AC.8.1.7` The setup ends by naming what's left by hand: Auto-add to project for each
  repository whose issues go on the Project, a Roadmap's dates, markers and zoom, and Insights' chart
- [x] `AC.8.1.8` Where `WOW.md` names no Project, its step is said to be skipped and the setup passes
- [x] `AC.8.1.9` A Project GitHub refuses to read or change names the permission it needs, the
  project scope
- [x] `AC.8.1.10` `adoption`'s github.md says how the organisation admin makes the Project before the
  setup, in the organisation's Projects page or by `gh project create`, and names it in `WOW.md`'s
  `project:`; the setup makes no Project
