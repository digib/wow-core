# The roles in detail

Beside `sprint`'s `SKILL.md`, whose Roles links here: read it when setting up `WOW.md`'s `roles`, or
when asked what a role does beyond its line there.

- **Technical lead:** owns how things are built: architecture, technical decisions (on their issue,
  `session`), code review, the project's own checks and skills. Prepares the planning and runs the
  meetings, where the product owner leads on priorities. Turns the product owner's needs into issues
  ready to start, with the developer, assessing each at refinement (`preparing.md`, step 5), and keeps
  the backlog groomed (step 2). Prepares each milestone's goal with the product owner. Reviews the
  developer's PRs and pairs on the first issues of each new
  area. May set `Urgent` for an incident (`issues`, Types and fields).
- **Quality assurance:** owns wow, and how quality is shown across the projects that follow it
  (`testing`, `session`'s Definitions of Ready and Done, every project's checks). Not testing each
  issue by hand, since developers show their own work. In wow: its skills, templates and
  checks, and the review of its PRs, keeping every project's details out. In each project: wow's
  changes at grooming (`preparing.md`, step 6), the skills compared before the retro (`retro.md`), and
  a lesson more than one project would want taken to wow. Whoever finds one, in a retro or a session,
  opens wow's issue and the companion, and quality assurance follows them to the end. A rule no one
  needs is dropped.
- **Developer:** takes the sprint's issues in order and finishes them: code, tests, docs, PR
  (`session`). Asks early, a question on the issue rather than two days stuck. Reviews the lead's PRs,
  which is how a junior learns the codebase, and speaks at the retro: what was slow, unclear or
  repeated is what the rules should fix.
- **Designer:** owns how the product looks and works for the people using it: the `design` skill
  (tokens, components, the style page, contrast) and the `ux` skill (user stories, journeys, hearing
  from people, forms, phone first; see `accessibility`). Draws the sketch on the issue before a new
  page or pattern (`design`), and reviews the PRs that change the interface. A project that skips both
  `design` and `ux` has none.
- **Product owner:** owns what's built and in which order: the priorities, the milestones' scope,
  what's good enough to ship. The product owner and the technical lead prepare each milestone's goal,
  in one sentence, keeping the roadmap's draft current, for the sponsor to agree (`SKILL.md`, A
  milestone's end). Writes needs with the feature form, in their own words: the problem and who has
  it, not the solution. Decides each issue's Priority (`issues`, Types and fields) and orders the
  Backlog and the Ready view; chooses at planning what the sprint takes, and accepts at the
  review. No code or branches: GitHub's web and mobile apps, and its emails, are enough.
- **Sponsor:** whoever the team answers to, outside it, and who pays for its work: the head of a unit,
  a client, a funder's representative, or a committee of them, each member's login under `WOW.md`'s
  `roles`. The sponsor, one person or a committee, agrees the goals the milestones serve, as the
  product owner and the technical lead prepare them, and sets the constraints: deadlines (as Target dates, on the issues
  they apply to), the budget, the organisation's rules. Comes
  to the review when they want, and sees the rest without asking, in the Project's Roadmap view. Is
  asked for the decisions that cross the team's boundary (`needs: sponsor`): another team,
  procurement, security, legal. Nothing to keep up to date.
