---
# wow-core's own settings, read by its skills as a project's are. Not the template a project starts
# from (that's templates/WOW.md).
repo: digib/wow-core
wow: digib/wow-core                     # the core is developed here: it takes wow from nowhere, and
                                        # its lessons for wow are its own issues
sprint:                                 # planned in digib/wow, whose sprint's issue lists this
  length: 1 week                        # repository's issues: no sprint's issue here (below)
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

## Differences

### `sprint` › The sprint's issue

wow-core has no sprint's issue of its own. Its sprint is planned by the team that develops it, in
that team's own repository, digib/wow, which is private. Its newest open issue labelled `sprint` lists
wow-core's issues in its plan, takes the day's check-in and is where an issue is ticked once its PR
merges (`gh issue list --repo digib/wow --label sprint`, for the team). A session here reads and
writes that issue where `session` and `sprint` say "the sprint's issue".

Seen from here, without that repository, the issues are taken in order of their Priority, and an
issue someone has taken is assigned to them.
