# Journeys

| Journey | Who | Tests |
| --- | --- | --- |
| [Work across two repositories](#work-across-two-repositories) | a product owner | `issues-gate` |
| [A sprint on the board](#a-sprint-on-the-board) | a product owner, a developer, a reviewer | `status`, `plan` |
| [A stage ends](#a-stage-ends) | a sponsor, a product owner | `stage-goal` |
| [A project set up on GitHub](#a-project-set-up-on-github) | an organisation admin | `setup-github` |
| [Before a retro](#before-a-retro) | quality assurance | `skills-overlap`, `said-twice` |

## Work across two repositories

A public repository's issue is decided in a private one, the team's own. The session's records in the
public repository say what was decided, and the private issue links the public one.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | A product owner | Asks for the handoff on the public issue; one citing the private issue is refused, saying to write it in general words | `AC.1.1.1`, `AC.1.1.2`, `AC.1.1.4` |
| 2 | A product owner | Sees the handoff posted in general words, citing only public issues | `AC.1.1.3` |
| 3 | A product owner | Once the private repository's organisation agrees, turns `cite-private` on; the citation is posted | `AC.1.1.5` |

**Tests** (walking it): `tests/issues-gate.test.ts`

### Try it: work across two repositories

In a public repository that syncs wow, with Claude Code and `gh` signed in to an account that can read
a private repository of the same owner.

1. Ask the agent to comment on an issue: "Decided in `<owner>/<private repository>#1`." The gate
   refuses it, naming the citation.
2. Ask again in general words, citing a public repository's issue if any. It's posted.
3. Set `cite-private: on` in `WOW.md` and ask for the first comment again. It's posted.

## A sprint on the board

An issue comes into the sprint, is built and reviewed, and the board shows each step; one that leaves
the sprint goes back to Ready, and one brought in by hand and left in Backlog is caught.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | A product owner | Agrees a grooming that brings an issue in; it shows Ready on the This sprint board, never in the Backlog view | `AC.2.2.1`, `AC.2.1.1` |
| 2 | A developer | Starts a session on it; once it's taken, the board shows it In progress | `AC.2.1.1` |
| 3 | A developer | Opens its PR; the board shows it In review, or GitHub's refusal names the permission the account needs | `AC.2.1.1`, `AC.2.1.5` |
| 4 | A developer | Resumes it in a fresh session; it stays In review, not moved back to Ready | `AC.2.1.2` |
| 5 | A reviewer | Approves and merges the PR; the Project's workflow moves it to Done, which no session sets | `AC.2.1.3` |
| 6 | A product owner | Agrees a grooming that takes another issue out; it's Ready again, in no sprint | `AC.2.2.2` |
| 7 | A developer | Lists the plan; an issue still in Backlog is named with the command that sets it Ready | `AC.2.2.3` |
| 8 | A developer | In a project whose `WOW.md` names no Project, the session's steps set nothing and ask GitHub nothing | `AC.2.1.4` |
| 9 | A product owner | Prepares the next planning; the Project's field has none for the coming sprint, so the next ones are added, and every issue is still in the sprint it was in | `AC.2.2.6`, `AC.2.2.7`, `AC.2.2.8` |
| 10 | A product owner | Takes an issue into the sprint before its session has checked it's ready; it's in the sprint and still in Backlog | `AC.2.2.5` |

**Tests** (walking it): `tests/status.test.ts`, `tests/plan.test.ts`, `tests/sprint-script.test.ts`

### Try it: a sprint on the board

In a repository that syncs wow, whose `WOW.md` names a Project with Status and a Sprint field, with
`gh` signed in to an account with Projects: Read and write.

1. `node .wow/scripts/status.ts <n> Ready --sprint "<this sprint's title>"` on an issue in Backlog.
   The board's This sprint view shows it under Ready.
2. `node .wow/scripts/status.ts <n> "In progress"`, then `node .wow/scripts/status.ts <n> Ready`. The
   second says it isn't moved back.
3. `node .wow/scripts/status.ts <n> Ready --no-sprint`. It leaves the This sprint view and shows in
   the Ready view.
4. Set another issue of the sprint back to Backlog on the board, then
   `node .agents/skills/sprint/plan.ts`. It's named with the command that sets it Ready.
5. `node .wow/scripts/sprint.ts <n> --current` on an issue in Backlog. It shows on the This sprint
   board, still under Backlog.
6. `node .wow/scripts/sprint.ts --add 1`. It says what each sprint holds, adds the one after the
   last, and says every sprint and item was kept; the Project's settings show the new one.

## A stage ends

The current milestone's goal is met. The sponsor accepts it, the next stage becomes current with the
upkeep still open, and the stage after it is agreed, its goal written once and its copies rewritten.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | A sponsor | Reads each open stage's goal on the Roadmap, one sentence in its milestone, and the epics' spans from the link beside it | `AC.6.1.1`, `AC.6.3.2` |
| 2 | A product owner | At the review, gives the milestone's progress from its own open and closed counts, upkeep included | `AC.6.3.3`, `AC.6.2.1` |
| 3 | A sponsor | Accepts the stage against its goal; it closes, and its open upkeep moves to the next milestone, now the current one | `AC.6.1.3`, `AC.6.2.2` |
| 4 | A product owner | With the technical lead, prepares the goal of the stage after, in one sentence, from the roadmap's draft and the `milestone: no goal yet` list | `AC.6.1.2`, `AC.6.2.3` |
| 5 | A sponsor | Agrees it; the milestone is made with it as its description, two stay open, and the roadmap file is rewritten from it the same day | `AC.6.1.2`, `AC.6.1.3` |
| 6 | A sponsor | Reads the Roadmap a week later: what closed in the last two weeks still shows, older closed issues don't, and Insights still counts them all | `AC.6.3.1` |

**Tests** (walking it): `tests/stage-goal.test.ts`

### Try it: a stage ends

In a repository that syncs wow, with a Project whose Roadmap view is set up as `issues`' `project.md`
says, two open milestones, and `gh` signed in.

1. `gh api repos/<owner>/<repo>/milestones --jq '.[] | .description'`: each description is one
   sentence. `node .wow/scripts/milestones.ts`: each open stage's counts, summed across the
   repositories on the Project, are the review's progress.
2. Open the Roadmap view, then the epics' link from `project.md` with the view's number. The link
   shows each epic as a row with its sub-issues' progress, and its filter box holds the Roadmap's whole filter.
3. On the Project's Workflows page, Auto-archive items is Off.

## A project set up on GitHub

A project has synced wow and its `WOW.md` names a new, empty Project. The organisation admin runs the
setup, does the few steps it leaves by hand, and runs it again after a later sync.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 0 | An organisation admin | Makes the team's Project, empty, as `adoption`'s github.md says, and names it in `WOW.md`'s `project:` | `AC.8.1.10` |
| 1 | An organisation admin | Runs the setup with a token that may not read the organisation's issue fields; it stops before anything is made, naming the permission | `AC.7.1.1`, `AC.7.1.10` |
| 2 | An organisation admin | Runs it with the right token; the labels, `team:` labels, autolinks and ruleset are made, no issue labelled `epic` for its sub-issues, and a missing issue field is named with where it's added | `AC.7.1.2`, `AC.7.1.3`, `AC.7.1.4`, `AC.7.1.5`, `AC.7.1.6`, `AC.7.1.7`, `AC.7.1.8` |
| 3 | An organisation admin | Sees the Project's Sprint field, Priority, Status options and views made, and the workflows it leaves by hand named with their pages | `AC.8.1.1`, `AC.8.1.2`, `AC.8.1.3`, `AC.8.1.6`, `AC.8.1.7`, `AC.2.1.7` |
| 4 | An organisation admin | Without the repository's Administration permission, sees the autolink and ruleset refused with the permission named, the rest still made, and the setup failing at its end | `AC.7.1.9` |
| 5 | An organisation admin | Regroups a view by hand, then runs the setup again; nothing is made twice, and the regrouped view is named as differing from wow's, not changed | `AC.8.1.4`, `AC.7.1.4` |
| 6 | An organisation admin | Prints `project.ts`'s views; they're what the setup made, and `project.md` says what each is for | `AC.8.1.5` |
| 7 | An organisation admin | Without the project scope, sees the Project's step refused with the scope named; in a project with no Project, sees the step skipped and the setup passing | `AC.8.1.9`, `AC.8.1.8` |
| 8 | An organisation admin | Adds a second repository to the Project in both `WOW.md`s' `repos:`, and runs the setup in the first; it names the second as not set up, links the first to the Project, and names the second's missing `Auto-add to project: <repo>` and the first's open issues not on the Project | `AC.18.1.1`, `AC.18.1.2`, `AC.18.1.3`, `AC.18.1.4`, `AC.18.1.5` |

**Tests** (walking it): `tests/setup-github.test.ts`

### Try it: a project set up on GitHub

In a repository that syncs wow, with `gh` signed in as an organisation admin with the project scope
(`gh auth refresh -s project`).

1. `gh project create --owner <org> --title "<product>"`, and its number in `WOW.md`'s
   `project: <org>/<number>`.
2. `node scripts/setup-github.ts <owner>/<repo>`. It lists what it made and ends with what's left by
   hand.
3. Open the Project. Its views are the ones `node .wow/scripts/project.ts` prints, each with its filter
   and grouping, and Priority is a field.
4. Run it again. Each thing is said to exist, and nothing is made twice.
5. List a second repository of the organisation in `WOW.md`'s `repos:`, with the same `project:` in
   its own `WOW.md`, and run the setup again. It names the second repository as not set up and its
   `Auto-add to project: <repo>` as missing, and the repository's Projects tab now lists the Project.

## Before a retro

The sprint is ending. Quality assurance compares the skills for rules said twice, decides each pair,
and records the run on the sprint's issue, where the next sprint's run starts from.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | Quality assurance | Runs the report since the commit the last sprint's issue recorded, or without one the first time; gets the pairs with a paragraph changed since, each paragraph with its file and line | `AC.31.1.1`, `AC.31.1.2`, `AC.31.1.3` |
| 2 | Quality assurance | Gives a commit git doesn't know; the run is refused, naming it | `AC.31.1.4` |
| 3 | Quality assurance | Reads both paragraphs of each pair and decides it: one home, a difference in `WOW.md`, a lesson for wow, or nothing; opens each issue it decides | `AC.31.2.1`, `AC.31.2.2` |
| 4 | Quality assurance | Writes the numbers, the decisions and the commit the run was at under the sprint's issue's Retro, where its form asks for them | `AC.31.3.1`, `AC.31.3.2` |

**Tests** (walking it): `tests/skills-overlap.test.ts`, `tests/said-twice.test.ts`

### Try it: before a retro

In a clone of wow, with Node and pnpm, after `pnpm install`. The first run fetches the two models,
about 690 MB, into `node_modules/.cache/`.

1. `pnpm run skills:overlap`: every pair, closest first, each with both paragraphs' file and line.
2. Change a sentence in a paragraph step 1 listed, then `pnpm run skills:overlap --since HEAD`: only
   the pairs with that paragraph, in seconds.
3. `pnpm run skills:overlap --since no-such-commit`: refused, naming it.
4. Open a sprint's issue from its form: its Retro starts with the line for the pairs found, each
   decided, and the commit.
