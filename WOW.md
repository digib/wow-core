---
# wow-core's own settings, read by its skills as a project's are. Not the template a project starts
# from (that's templates/WOW.md).
repo: digib/wow-core
wow: digib/wow-core                     # the core is developed here: it takes wow from nowhere, and
                                        # its lessons for wow are its own issues
project: digib/6                        # the core's public board, its plan by iteration
sprint:                                 # planned here, in public, for a trial (below)
  length: 1 week
  starts: Monday
  refinement: none                      # one developer: an issue is made ready when it's taken
check: node scripts/check.ts            # its steps; pnpm run check runs them through
                                        # .wow/scripts/check.ts, which records them passed
ci: on                                  # wow-check.yml runs the check on every PR, a fork's too
cite-private: on                        # its records cite where a change came from, an
                                        # organisation asked before it's first cited (GH-8)
agents: digib-kratt <252793394+digib-kratt@users.noreply.github.com>
                                        # the agents' own account: it opens their PRs, co-authors
                                        # their commits; .claude/settings.json says the same
coding-agents: [claude-code]            # the coding agents that work here, each with its adapter
places: [eu, ee]                        # whose law its sessions read with `legal`'s reader: the
                                        # EU's acts (the GDPR), Estonia's (the Public Information
                                        # Act) (#202)
roles:                                  # who holds each role (`sprint`'s Roles), by GitHub
                                        # login, the full name in its comment
  technical-lead: tormi                 # Tormi Tabor
  quality-assurance: tormi              # Tormi Tabor
  developer: tormi                      # Tormi Tabor
  designer: tormi                       # Tormi Tabor
  product-owner: tormi                  # Tormi Tabor
  sponsor: tormi                        # Tormi Tabor
---

# How wow-core works

wow-core is the core of the default way of working: the skills, scripts and templates a project
receives. This file holds the settings its skills read, so they read wow-core as they read any
project, and where it differs from what it ships.

## A stage's goal and its copies

Each open milestone's description is its stage's goal in one sentence, with a link to its section of
[`ROADMAP.md`](ROADMAP.md). Whenever that sentence changes, at the milestone's end or by the
sponsor's decision (`sprint`, A milestone's end), these copies are rewritten from it in the same step
(#168):

- [`ROADMAP.md`](ROADMAP.md)'s Now and Next, each naming and linking its milestone, its heading the
  milestone's title;
- wow-core's roadmap on [digib.ee](https://digib.ee), one sentence for each stage in Estonian and
  English, kept in the site's own repository (digib/web#176).

## Differences

### `sprint` › The sprint's issue, in public: a trial, Week 53 to Week 2

From Week 53 (28 December 2026) to Week 2 (11 to 17 January 2027), wow-core plans its sprint here, in
public, on [its Project](https://github.com/orgs/digib/projects/6), as `sprint` asks a project (#126).
Until then its plan was kept with the developing team's other work, in that team's own repository.

- **Read before posting:** each post on the sprint's issue is read for a project's or a person's name,
  a private link or words from a private draft. A lesson from a project arrives in general words
  (`cite-private`).
- **Check-ins** on days the core is worked, not every day.
- **What stays with the developing team:** its own plan, in its own repository. It may link this
  sprint's issue in one line for the core's part; nothing here links back.
- **At the trial's end,** Week 2's retro: kept, changed or stopped, by the product owner, recorded on
  #126, and this section says which.
