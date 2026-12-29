---
# What this project takes from wow, and how it differs. scripts/sync.ts reads `stack`, `places`, `coding-agents` and `skip`; the
# skills read the rest. Remove what doesn't apply, and add a setting the skills need as it comes.
repo: <owner>/<name>                    # the issues' repository
wow: digib/wow-core                     # the repository this one takes wow from: the core's, or
                                        # your organisation's own wow repository; a lesson goes
                                        # to whichever owns its file (.wow/scripts/lesson.ts)
project: <owner>/<number>               # the GitHub Project with the Iteration field; removed where
                                        # the project plans by milestone, with no Project
sprint:                                 # its length and days (`sprint` skill): a week from
                                        # Monday is wow's recommendation, a short loop for a team
                                        # working with agents
  length: 1 week                        # or 2 weeks; the Project's Iteration field is made to it
  starts: Monday                        # the weekday of its first day
  issue: "Week <n>: planning, review and retro"
                                        # the sprint's issue's title, <n> its ISO week; on
                                        # another length, e.g. "Sprint <n>: …"
  planning: first day                   # each meeting's day, said within the sprint: first day,
  refinement: every Wednesday           # last working day, a weekday, or week 2, Thursday in a
  review: last working day              # longer one; none drops it, with why under Differences
  retro: after the review
  priorities: 10                        # the issues with no Priority groomed at each planning,
                                        # oldest first (`sprint`'s preparing.md, Priorities)
keys:                                   # the issues' keys in branches and commits (git, The issue's
                                        # key): GitHub's issues, and each other tracker's key
                                        # (capitals, digits and _) with its address, <num> a number,
                                        # <id> letters and digits, uncommented where it has one;
                                        # scripts/setup-github.ts makes GitHub link APP-42 there.
                                        # GH removed where commits name only the others: a PR still
                                        # closes a GitHub issue
  GH: github
  # APP: https://<site>/browse/APP-<num>
  # TR: https://trello.com/c/<id>
check: <command>                        # what a branch passes before its PR, e.g. pnpm test, run by
                                        # node .wow/scripts/check.ts, which records it passed for
                                        # the pre-push hook and the gate; never a command
                                        # that runs .wow/scripts/check.ts itself
ci: on                                  # wow-check.yml runs the check on every PR, a ruleset
                                        # requiring it; off where the project keeps a workflow of
                                        # its own (its check needs a database, a browser's image),
                                        # with why under Differences (adoption, 3. Sync)
# repos:                                # the product's other repositories, each owner/name with
#   example/events-business:            # its clone's path from this one, empty for ../<name>;
#   example/infra: ../servers           # uncommented where there are any; each of them lists
                                        # the others, so each list with its own repo: is the same
                                        # set; the sync checks each clone and opens it to the
                                        # coding agents (adoption's repos.md)
cite-private: off                       # on: this repository's records may cite a private one's
                                        # issues, each organisation asked first (issues, Citing
                                        # issues); off: its gate refuses them where it's public
languages: docs en                      # and the product's, e.g. ui et en ru; the
                                        # glossary's terms in docs, a new message in ui's first
stories: docs/user-stories              # ux's stories and journeys, for its check-stories.ts
tests: tests                            # where its tests' @covers tags are; several, between spaces
changelog: releases                     # or file: CHANGELOG.md as well, committed to main after each merge
# agents: <login> <<id>+<login>@users.noreply.github.com>
                                        # the agents' own account (`adoption`'s agents-account.md),
                                        # uncommented once it has one: it opens agents' PRs, the
                                        # owner approves and merges them, and the sync makes it
                                        # co-author of agents' commits (git); without
                                        # it, the author merges
roles:                                  # who holds each role (`sprint`'s Roles), by GitHub
                                        # login without @, several between spaces, and the full
                                        # names in its comment; one person may hold two roles.
                                        # Whom a question, a needs: label or a review goes to; each
                                        # key a team: label (scripts/setup-github.ts). The optional
                                        # ones only where the team agreed them, else removed: the
                                        # technical lead holds them
  technical-lead: <login>               # <full name>
  quality-assurance: <login>            # <full name>; optional
  developer: <login> <login>            # <full name>, <full name>
  designer: <login>                     # <full name>; optional
  product-owner: <login>                # <full name>
  sponsor: <login>                      # <full name>
coding-agents: [claude-code]            # the coding agents the team works with, each with its
                                        # adapter from wow's coding-agents/: claude-code, codex
                                        # (`adoption`'s gate.md, Each coding agent)
# stack: [<technology>, <technology>]   # each one's skills too, from wow's stack/, where it
                                        # has the project's: uncommented (its README.md there)
places: []                              # where it works, each place's skills too, from wow's
                                        # places/: eu, or a country's ISO 3166-1 alpha-2 code
                                        # in lower case, e.g. [eu, ee] (`adoption`, 1. Weigh)
skip: []                                # synced files this project keeps its own of, e.g.
                                        #   - .github/pull_request_template.md
                                        # or a skill it doesn't take, by its directory
                                        # (with why under Differences): with no users
                                        # but its team, ux; no interface for people,
                                        # design; no personal data at all, privacy
                                        #   - .agents/skills/ux/
                                        # A technology's skill is skipped the same way
---

# How {project} works

<!-- One paragraph: what the project is, who works on it and in which roles, and anything about
     the team that changes how the defaults apply (one person with agents, a team of four, …). -->

This project follows wow, the default way of working, taken from the repository `wow:` names above.
This file says only where it differs. Where they disagree, this file wins; where it's silent, the default holds.

## Differences

<!-- Each difference names the default it replaces (the skill or doc, and its heading), says what
     this project does instead, and why. A difference with no reason left is removed.

### Skills not taken

Each skill `skip` lists, and why, so it reads as a choice rather than a gap:

- `ux`: its only users are the team.

### `sprint` › The sprint's issue

Recorded on the grooming's own issue rather than the sprint's, because …
-->

## Additions

<!-- What this project has that the defaults don't: its own skills, its own checks, other
     repositories it works with, rules for its stack, skill packs from elsewhere (documentation
     skill, Where things go).

     Each skill of its own (in .agents/skills/, started from documentation's skill-template.md) has
     a line here, outside this comment, its name in backticks: check-skills.ts refuses one without
     it. Beside one of wow's or the stack's, the line says what it holds; in an area only this
     product has, why it's only this product's; where that isn't clear yet, "candidate for wow" or
     "candidate for the stack" (documentation skill, A rule's home).

- **A skill only this product has:** `ticket-pricing`: how a ticket's price and fees are worked out.
  Only this product's: the rules are its sellers' contracts.
- **A candidate for the stack:** `map-tiles`: how the map's tiles are built and served. Any project
  on the same map library might want it; here until a second one does.

- **A skill pack from elsewhere:** `<framework>`'s published skills, `<package>` as a dev dependency,
  at <version, or commit where it has no release>, read before it was installed. Its skills in
  .agents/skills/ are `<framework>-*`. It owns the block
  between its markers in `AGENTS.md`; the rest is ours. Not taken: `<framework>-gitlab` (we're on
  GitHub, `git` holds), excluded in its committed `<its config file>`. Where they overlap:
  `testing` says which layer a test belongs in, `<framework>-testing` how one is written; `accessibility`
  holds over its accessibility skills.
- **Its own principles skill:** `<project>-principles`, beside wow's `principles`: whom it serves
  first, the order its features come in.
- **Its own testing skill:** `<project>-testing`, beside wow's `testing`: the test servers and ports,
  seed data, browsers and commands that are only this project's.
- **Its own documentation skill:** `<project>-documentation`, beside wow's `documentation`: its
  documents and what each covers, where text people read in the product lives, its proper names.
- **Its own interface skill:** `<project>-ux`, beside wow's `ux`: its stack and components, whether
  the stack renders forms in the browser, its seed scenarios for **Try it**, where its stories and
  journeys are.
- **Its own design skill:** `<project>-design`, beside wow's `design`: its stack, its scales and the
  tokens mapped to their steps, its components, its style page's address and tests. A project without
  a style page yet says so here, and what stands in for it.
- **Its own privacy skill:** `<project>-privacy`, beside wow's `privacy`: its tables of personal data,
  its processors, each kind's basis and retention with the job that ends it, how people's rights are
  done, and its policy's address.
- **Its own security skill:** `<project>-security`, beside wow's `security`: its framework's functions
  for each rule, its roles and where they're checked, its headers' values, its rate limits, its hosting
  and how its database is reached.
- **What mustn't be disturbed while it runs:** what runs from a checkout (a dev server, one per
  checkout; a long run) and what breaks it (a second server, an install, a restart, a switch of the
  branch it reads), so a session or an upgrade asks first.
- **The real check, with no test environment:** what stands in for one (a dry run, a test account),
  as the Definition of Done asks (`session`).
-->
