# The Definition of Done

Beside `session`'s `SKILL.md`, read when checking that an issue's whole result is in place
(Finishing 1). A project's own, in its `WOW.md`, stands in its place; the team changes it at a retro.

The issue is done when its PR is merged (an analysis with no diff: `analysis`) and:

- **The acceptance criteria are met,** shown by tests where practical and checked by hand where not.
- **Tests are written or updated** for what changed, the stale ones among them; all of them pass.
- **The docs say what changed:** its user story and journeys where the project keeps them (`ux`
  skill), user-facing help, the architecture, the skills.
- **The issue's checklist is ticked;** what can't be done yet is left unticked with why, and moved to
  the issue that unblocks it, or to a new one, linked.
- **It was reviewed by someone other than its author,** after this session's review round
  (`SKILL.md`, Finishing 2), and what they found is fixed or answered.
- **It's on the test environment,** where the sprint's review shows it; where there's none, the real check
  `WOW.md` names has run, changing nothing (`testing` skill, Where there's no test environment), and
  the PR says what it showed.
