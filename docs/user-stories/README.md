# User stories

What wow-core's skills, scripts and gate do today for the people working in a project that syncs
them, by area (`ux` skill, User stories). Their criteria are checked by the tests that tag them.

## Roles

The team's roles, by `sprint`'s names (the keys of `WOW.md`'s `roles:`), and a reviewer, which any
of them can be. A new one comes with the story that needs it.

- **A product owner:** owns what's built and in which order, and what the project's repository shows.
- **A developer:** takes an issue from the sprint's plan and builds it, with a coding agent's session.
- **Quality assurance:** owns wow and how quality is shown across the projects that follow it; the
  technical lead's part where a team has no such person.
- **A sponsor:** whom the team answers to, outside it: agrees each stage's goal and reads the Roadmap.
- **An organisation admin:** sets up GitHub for a project once, and again after a sync: the
  organisation's issue types and fields, the repository's labels, autolinks and ruleset, and the Project.
- **A reviewer:** approves and merges a PR: anyone but its author whom the project's review asks
  for, whatever their role, a code owner among them (`git`, Review).

## Actors

What acts for a person. A criterion may name one, but it's never a role: its work stays in the
criteria of the story of the person it acts for, and no story starts "As a coding agent".

- **A coding agent's session:** one conversation with a coding agent, working one issue for the person
  who started it.
- **The agents' account:** the GitHub account a session acts as (`WOW.md`'s `agents:`), which opens its
  PRs and co-authors its commits.

## Stories

| Story | File | Journeys |
| --- | --- | --- |
| 1: No private issue cited from a public repository | [records.md](records.md) | [Work across two repositories](journeys.md#work-across-two-repositories) |
| 2: The board shows where each issue is | [board.md](board.md) | [A sprint on the board](journeys.md#a-sprint-on-the-board), [A project set up on GitHub](journeys.md#a-project-set-up-on-github) |
| 3: Work for a later session is on an issue | [sessions.md](sessions.md) | |
| 4: What the project needs is in its record, not on one computer | [records.md](records.md) | |
| 5: Every open issue is placed | [milestones.md](milestones.md) | |
| 6: A stage's goal is written once | [milestones.md](milestones.md) | [A stage ends](journeys.md#a-stage-ends) |
| 7: The repository is set up by one script | [setup.md](setup.md) | [A project set up on GitHub](journeys.md#a-project-set-up-on-github) |
| 8: The Project is set up by API | [setup.md](setup.md) | [A project set up on GitHub](journeys.md#a-project-set-up-on-github) |
| 9: A `WOW.md` that doesn't parse never locks the session out | [sessions.md](sessions.md) | |
| 10: What the team must follow is read from its source | [legal.md](legal.md) | |
| 11: A feature holding personal data does what the GDPR's articles ask | [privacy.md](privacy.md) | |
| 12: A page judged by the skill passes WCAG's criteria as the standard states them | [accessibility.md](accessibility.md) | |
| 13: The Priorities are groomed the same way at every planning | [priorities.md](priorities.md) | |
| 14: A session reads the product's other repositories | [setup.md](setup.md) | |
| 15: The pinned pnpm writes the lockfile | [tools.md](tools.md) | |
| 16: The default branch is never rewritten from a session | [sessions.md](sessions.md) | |
| 17: A session finds the sprint in every repository on its Project | [sessions.md](sessions.md) | |
| 18: Each repository on a Project is set up from its own checkout | [setup.md](setup.md) | [A project set up on GitHub](journeys.md#a-project-set-up-on-github) |
| 19: A session works in the product's other repositories by their own rules | [sessions.md](sessions.md) | |
| 20: A stage is read across the repositories on one Project | [milestones.md](milestones.md) | |
| 21: The sync never calls a project's own work gone | [sync.md](sync.md) | |
| 22: The sync prints only its own lines | [sync.md](sync.md) | |
| 23: A lesson about wow's file reaches wow | [lessons.md](lessons.md) | |
| 24: A review round's reading and its fixes are on the PR | [sessions.md](sessions.md) | |
| 25: An epic is a goal the sprint sees | [epics.md](epics.md) | |
| 26: A sprint's review and retro reach the next planning | [planning.md](planning.md) | |
| 27: A check is reported by its own answer | [sessions.md](sessions.md) | |
| 28: A session's choice reaches its decider with a second reading | [sessions.md](sessions.md) | |
| 29: The gate reads a command as the shell runs it | [sessions.md](sessions.md) | |
| 30: The session skill keeps room for the next lesson | [sessions.md](sessions.md) | |
| 31: Rules said twice are found and decided before each retro | [retro.md](retro.md) | [Before a retro](journeys.md#before-a-retro) |
| 32: A skill near its limit is seen before a branch crosses it | [sessions.md](sessions.md) | |
| 33: A skill over a limit is refused at the commit | [sessions.md](sessions.md) | |
