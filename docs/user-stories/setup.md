---
description: What setting up GitHub for a project makes, what it says is still to do by hand, and what it never changes; and the product's other repositories, checked and opened to sessions
---

# Setting up GitHub

`setup-github.ts` sets up a project's repository and its Project on GitHub once, and again after a
sync brings something new (`adoption` skill, github.md). It reads before it writes, makes only what's
missing, and names what it leaves to be done by hand, with where. What GitHub's APIs make
of a Project, and what's still done in its pages, is `issues`' project.md. The product's other
repositories, named in `WOW.md`, are checked and opened to the coding agent's sessions by the sync.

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
- [x] `AC.7.1.6` An issue with sub-issues is never labelled `epic` by the setup: the epic form sets it,
  since a group made at grooming has sub-issues and isn't an epic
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

- [x] `AC.8.1.1` The Sprint field is made where the Project has none: four sprints of `WOW.md`'s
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
- [x] `AC.8.1.7` The setup ends by naming what's left by hand: `Auto-add to project: <repo>` for
  each repository on the Project, a Roadmap's dates, markers and zoom, and Insights' chart
- [x] `AC.8.1.8` Where `WOW.md` names no Project, its step is said to be skipped and the setup passes
- [x] `AC.8.1.9` A Project GitHub refuses to read or change names the permission it needs, the
  project scope
- [x] `AC.8.1.10` `adoption`'s github.md says how the organisation admin makes the Project before the
  setup, in the organisation's Projects page or by `gh project create`, and names it in `WOW.md`'s
  `project:`; the setup makes no Project
- [x] `AC.8.1.11` Where the Project's sprints are in a field with another name than `Sprint`, no
  second field is made, the views whose filter names the field are neither made nor compared, and
  one line says why, with the flag that renames it: a filter naming a field the Project lacks shows the
  wrong issues
- [x] `AC.8.1.12` Asked to (`--rename-sprint-field`), the setup renames that field `Sprint`, its
  sprints and every issue's kept, and names each view, a project's own too, whose filter still
  says the old word, rewriting none; it's refused, nothing written, where the Project has two
  fields of that type or another field named `Sprint`
- [x] `AC.8.1.13` Epics are left out of the Ready and Backlog views, as they're out of the Roadmap,
  and the Epics view shows the issues labelled `epic`, a group's parent not among them, without a
  Priority column, since an epic has none

## Story 14: A session reads the product's other repositories

**As a** developer, working on a product whose code, business issues or servers are in several
repositories  
**I want to** name the product's other repositories once in `WOW.md`, and have the sync check each
clone and open it to the coding agent's sessions  
**So that** a session reads every repository the work spans, and a clone that's missing or of another
repository is said, never read as an empty one

- [x] `AC.14.1.1` `WOW.md`'s `repos:` maps each of the product's other repositories, by `owner/name`,
  to its clone's path from this repository, `../<name>` where no path is written; an entry that isn't
  an `owner/name` stops the sync, and a line the parser can't read never weakens the gate
- [x] `AC.14.1.2` `sync.ts --check` names each listed repository whose clone can't be read (none at
  its path, not a repository, or its `origin` another repository's, by SSH, HTTPS or with `.git`) and
  exits 1; one is never taken for an empty repository
- [x] `AC.14.1.3` `sync.ts --check` reads each clone's `WOW.md` as its `origin/HEAD` has it; among
  those naming this one's `project:`, it names where their `repos:` sets (each counting itself),
  `sprint` and `roles` differ from this one's and exits 1; a clone with no `WOW.md` is named read only
- [x] `AC.14.1.4` The sync opens each listed clone to each coding agent `WOW.md` names, as its
  adapter says, by its path from this repository, cloned on this machine or not, so the settings are
  the same on every machine: merged into the agent's list of directories where its settings have one,
  the project's own entries kept and one the sync added that's no longer listed removed; where they
  have none, what its users do instead is named
- [x] `AC.14.1.5` For each agent whose adapter opens the clones, a test shows that wow's deny rules
  for it reach the files there, or its adapter's `README.md` says they don't

## Story 18: Each repository on a Project is set up from its own checkout

**As an** organisation admin, setting up a team whose work spans several repositories planned on one
Project  
**I want to** run the setup in each repository, and have it name what the others still lack  
**So that** every repository's issues reach the Project and its views, and a repository left out is
named rather than found missing weeks later

- [x] `AC.18.1.1` wow's labels are made in the setup's own repository only; each repository
  `WOW.md`'s `repos:` lists whose `WOW.md` names the same `project:` and lacks one of wow's labels is
  named as not set up yet, with the command that sets it up
- [x] `AC.18.1.2` Each listed repository is read from GitHub, not from a clone: one GitHub refuses
  (403) is named with the permission it needs, one GitHub doesn't know (404) is named absent or
  unseen, and one with no `WOW.md` on its default branch, its adoption not merged yet, is named, never
  left off unsaid
- [x] `AC.18.1.3` The setup links its repository to the Project where it isn't linked, read first; a
  refusal names the permission it needs, the rest is still done, and the setup fails at its end
- [x] `AC.18.1.4` Each repository on the Project needs its own `Auto-add to project: <repo>` workflow,
  matched by its name in any case: one missing or off is named, and one still named
  `Auto-add to project`, GitHub's own name, is named to be renamed for the repository it serves
- [x] `AC.18.1.5` The setup counts its own repository's open issues that aren't on the Project, names
  them, and says how they're added, since a workflow's name can't show its filter works
- [x] `AC.18.1.6` `issues`' project.md and `adoption`'s github.md say: one Auto-add per repository, its
  filter `is:issue is:open` in place of GitHub's example; it's matched by name only, since the API
  shows neither its filter nor its repository; how many a Project may have on each plan, and that
  past them `status.ts` adds an issue, or a person does; Item reopened for issues only; and a
  repository joining an existing Project adds its own Auto-add, its open issues added by hand
- [x] `AC.18.1.7` project.md says who the team is for a Project, the people who share one sprint,
  whatever the organisation calls them; and `adoption`'s wow-repository.md says an organisation's wow
  repository is planned on its quality assurance team's Project
