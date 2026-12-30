# How wow-core is developed

wow-core is the core of wow, the default way of working: the skills, scripts and templates a project
receives with `scripts/sync.ts`. This file is how it's worked on, by people and coding agents alike.
Its settings are in [`WOW.md`](WOW.md), which the skills read as they read any project's, and what a
project does with it is in the [README](README.md).

wow-core follows its own skills, as any project does. This file says only where it differs from them,
and the rules that keep what it ships fit for every project.

## Language

Docs, templates, skills, issues and commits are in English.

## Workflow

1. **Issue first.** Every change has an issue, and its checklist is the source of truth between
   sessions. A session works one issue, and records decisions on it as they're made (`session`).
2. **Branch** from `main`: `GH-<issue>-short-description`.
3. **Commit** as `type(GH-<issue>): Description`.
4. **PR** titled `GH-<issue>: Description`, its body from the template, with `Closes #<issue>`. It's
   merged by a merge commit, never squashed or rebased, as an organisation's wow repository takes
   wow-core (`adoption`'s `wow-repository.md`).
   - **The agents' account opens the agents' PRs:** `WOW.md`'s `agents:`. The owner, @tormi,
     approves and merges each one, and a handoff's **Left** names that approval and merge.
   - **wow-core has one developer,** so the owner's approval is a person reading the agent's work, not
     an independent review. The review round (`session`, Finishing 2), recorded in the PR's **Review**,
     is the only other eye on it. That changes once a second person holds the developer, technical
     lead or quality assurance role.
5. **The sprint** is a week, planned here in public as `sprint` says, on the core's public Project
   (`WOW.md`'s `project:`), with the trial's difference in `WOW.md`. Milestones stay the core's
   stages: a change to a skill, script or template that projects sync ships, and goes into the stage
   whose goal it serves; how the core itself is worked serves none (`issues`, Milestone; #111). The board keeps no field of its own beside an issue's: Priority is the issue's field,
   shown there.

## Working agreements

- **No adopter's details in the files.** wow-core's files reach every project that syncs them. No
  project's or organisation's names, people, repositories, issues or decisions go into a file (a skill,
  template, test or example), a commit or a branch name. Examples are made up ("event search",
  "Beta").
  - Technologies aren't a project's details: Astro, PostgreSQL or Kysely are named as they are.
  - What goes into a file, a commit or a branch name is read for such names before it's committed.
    A commit, once pushed, stays in the history.
- **The issues are public, too.** An organisation is named in an issue, a PR or a comment only once it
  has agreed to be. A lesson from one project arrives here in general words ("one project's testing
  skill"). Where it came from, and what that project does once the change merges, stay in that
  project's own issue, which links this one.
- **The synced files are the defaults.** A change to a skill, an issue form, a workflow or the PR
  template reaches every project on its next sync. So the PR says what it changes for them, and the
  commit's `Projects:` footer says what it asks of them.
- **What ships is sized for an organisation of many teams,** not for wow-core's one developer: a
  convention that projects follow is held by a check where one can, since across many repositories
  one held by words alone drifts. wow-core's own size only answers how wow-core itself is worked
  (#210).
- **Ask before deciding.** A choice between valid approaches, and what to drop, belongs to the team.
  Put it to them with the options, the trade-offs and a recommendation.
- **Ask before outward-facing actions.** Commit, push, and open PRs or issues only when asked.
- **The subagents a skill names count as asked for.** A skill's review or search is the person's
  request to start it. A review round is also their ask for the local commits it reads and for
  its fixes' (`session`'s `review.md`); pushing them stays theirs to ask for.
- **Lessons go into the skills and docs,** in the branch where they came up, never only into one
  agent's private memory.
- **The story first.** A change to what wow-core ships for a project's people, its documentation as
  much as its code (a skill, a template, a doc, a script, a gate), starts from its user story in
  [`docs/user-stories/`](docs/user-stories/README.md), then its test, tagged with the story's criteria
  and failing where a test can check it, then the change (`testing`, Writing tests; `ux`, User
  stories). Its roles are the stories' index's.
- **Checked, not only described.** `pnpm run check` passes before a PR, and a PR says which checks
  ran. Git's hooks hold the line first, the gate under a coding agent with an adapter, and `wow check`
  on GitHub (the README's What holds where, `adoption`'s `gate.md`). What ships is linted as the
  projects lint it: a template failing there is fixed here, never ignored there.
- **pnpm only,** never npm or npx. The one exception is CI installing Corepack, which brings pnpm
  (`wow-check.yml`).
- **Scripts are TypeScript, run by Node as they are,** with no build:
  - only syntax Node can strip, Node's own modules, and `git` and `gh` called with their arguments as a
    list;
  - a script acts as whoever `gh` is signed in as, the agents' account or a person;
  - when GitHub refuses something, the script says it was refused and names the permission it needs,
    and never takes the refusal to mean there's nothing there (only a 404 means that);
  - a script reads before it writes anything;
  - a script ends by setting `process.exitCode`, never by `process.exit`, which on Linux drops what a
    pipe hasn't taken yet (`tests/exit.test.ts`).

  The synced scripts need Node 26 or later.

## From outside

Questions, problems and proposals go to this repository's issues. A PR from a fork is welcome once its
issue is agreed: the check and the body's check run on it, and the owner reads every line before
merging. A security problem goes to a private report, not an issue (the README's Where to write).

## Skills

In `.agents/skills/` (linked into `.claude/skills/` for Claude Code):

- `principles`: the principles the rest follows from, and how much to build.
- `session`: one issue from start to handoff.
- `analysis`: a question ending in decisions.
- `git`: branches, commits, versions and PRs.
- `issues`: issues, their types, fields and labels, milestones, the Project.
- `sprint`: the sprint's planning, review and retro.
- `testing`: how a change is shown to work.
- `documentation`: how docs and skills are written, and the glossary.
- `adoption`: taking wow into a project and keeping it current.
- `ownership`: who owns and answers for each piece of data.
- `languages`: the product's languages, written natively where they can be.
- `countries`: a product serving several countries, and no country's facts.
- `ux`: user stories, journeys and the interface for people.
- `design`: how the product looks.
- `accessibility`: WCAG 2.2 at level AA.
- `privacy`: personal data and the GDPR.
- `legal`: what a team must follow, read from its source and cited.
- `security`: what a review checks.

They're stack-neutral: only `stack/` names a technology. Each technology's skills, in
`stack/<technology>/`, go to the projects whose `WOW.md` lists it under `stack:`. What's true of
one place for any project there goes in `places/<code>/`, whose skills go to the projects whose
`WOW.md` lists it under `places:`. A skill the core
names in words but doesn't ship yet (`architecture`, `upgrades`) is published once it's ready.
