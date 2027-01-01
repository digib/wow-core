---
name: issues
description: Issues, labels, milestones and the Project on GitHub - what each piece is for, searching before creating an issue, its structure and checklist, epics and sub-issues, types, Priority and Target date, the needs labels and whose move each is, milestones as stages, naming people by login, citing another repository's issue, the Project's Status, sprint and order. Use when creating, updating or closing an issue, setting its type, labels, milestone, Priority, Target date or sprint, naming a person or citing another repository's issue in a record, or setting up the Project.
---

# Issues and the Project

What each of the tracker's pieces is for here, on GitHub, and the conventions on it. Branches, commits
and pull requests are the `git` skill's, which carries only the issue's key; setting the tracker up
for a new repository is the `adoption` skill's. A team on another tracker skips this skill whole
(`WOW.md`'s `skip`) and keeps `git`.

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in `<owner>/<repo>` (`repo`), the Project (`project`) and who holds each role (`roles`) and replaces
the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A
difference found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

## The pieces

| Piece | Means | Example |
| --- | --- | --- |
| **Issue** | One piece of work, small enough for a sprint | "Search results show the event's date" |
| **Epic** | A goal bigger than a sprint, labelled `epic`; its sub-issues are its work, in order | "Event search" with five sub-issues |
| **Group** | Issues sharing one cause, worked as one issue: a parent without the `epic` label (`sprint`, preparing.md, step 2) | "Dates in three time zones" with its three bugs |
| **Sub-issue** | An issue under an epic or a group (GitHub's sub-issues, not only a link) | |
| **Type** | What kind of work: the organisation's issue types | Bug, Feature, Task |
| **Issue fields** | The organisation's fields on every issue: Priority, Target date | Urgent; 2026-12-15 |
| **Milestone** | A stage of the product, with a goal: what has to be true when it closes | "Beta", "1.0.0" |
| **Sprint** | The sprint it's planned for, in the Project's `Sprint` field | "Week 45" |
| **Project** | The board and views across issues, with fields of its own | "This sprint", "Backlog", "Roadmap" |

## Issues

**Search before creating one,** and before choosing a new one's parent: the open issues by words from
its title, and the open epics.

```bash
gh issue list --search "<words>"
gh issue list --label epic
```

What the search finds takes the work (a comment, a task on its checklist, or a sub-issue under it); a
new issue is opened only for what nothing open covers. A duplicate found later is closed as
"duplicate", linking the other. Use the form of its
kind (`.github/ISSUE_TEMPLATE/`: feature, bug, epic, analysis, the sprint), which asks for what the kind
needs so the product owner doesn't face a blank page, or this structure, leaving out what doesn't apply:

```markdown
### Problem description
### Root cause analysis          (bugs)
### Steps to reproduce           (bugs: numbered, expected and actual)
### Proposed solution            (options with trade-offs, the recommended first)
### Decisions                    (what was decided, by whom as @login, when)
### Implementation checklist     (- [ ] tasks)
### Testing strategy
### Files to modify
```

- **The checklist is the state,** ticked as the work is done, so another person or session picks it up.
- **Changing a description:** comment what changed and whether the scope grew, shrank or stayed. Scope
  that grows mid-sprint is split into a new issue, not absorbed.
- **An analysis issue** has a question and ends with decisions: its result is the issue itself, and the
  issues it opens. For spikes, comparisons and anything to decide before building; worked as the
  `analysis` skill says.
- **Assignee:** whoever works on it now; unassigned means no one has started.
- **Closing** without doing it: "not planned" or "duplicate", with a comment saying why.
- **Epics:** a goal bigger than a sprint, its work as GitHub sub-issues, and no checklist: the order
  is GitHub's sub-issues list, the one place it's kept (digib/wow-core#150). It's read with
  `gh api --paginate repos/<owner>/<repo>/issues/<epic>/sub_issues --jq '.[] | "\(.number) \(.id)"'`, and set by
  placing one sub-issue after another, by their ids from that list, not their numbers:
  `gh api -X PATCH repos/<owner>/<repo>/issues/<epic>/sub_issues/priority -F sub_issue_id=<id> -F after_id=<id>`,
  or by dragging in the epic's page. Why an order holds is a line in its Decisions. An epic carries
  the `epic` label, so the search finds it before it has sub-issues: its form sets it,
  `gh issue create --label epic` otherwise, and nothing sets it for having sub-issues, a group's
  parent having them too. An epic goes into no sprint: its sub-issues do, each as it's planned.
- **Milestone:** the stage it belongs to, named for its goal ("Beta", "Open to the public"). Its
  description holds its stage's goal in one sentence, what has to be true when it closes, and the
  Roadmap view is where it's read. Its basis is a goal the sponsor commits to: the
  `milestone: no goal yet` list, a roadmap, a date or a version are inputs to it, never its basis. The
  product owner and the technical lead prepare the goal and the sponsor agrees it (`sprint`, A
  milestone's end), and two milestones are open, the current stage and the next (digib/wow-core#167).
  Where the product's repositories plan on one Project, every repository on the Project carries every
  open stage's milestone, empty included, with one title and due date, its description a copy of the goal the sponsor agreed. Each repository's
  milestones stay its own: `node .wow/scripts/milestones.ts` compares them and never makes one
  (digib/wow-core#246).

  An issue goes into a milestone only if it serves that milestone's goal, as its description says, an
  issue opened in a session too. **Upkeep of what ships** (a shipped feature's bug, upgrades, security
  fixes, the deploy and monitoring it runs on) goes into the **current milestone**, the earlier of the
  two open (by due date, else the first made): keeping what ships working is part of every stage's
  goal. No field tells upkeep from the goal's work, a `Task` being either, so that's judgement, and a
  milestone's counts include it; a share of the sprint is set aside for it only once it crowds out
  the goal (digib/wow-core#167). How the repository itself is worked serves none (its test harness,
  local setup, the agents' setup, a sync of wow), and carries `milestone: none`. New work that ships,
  which no open milestone's goal fits, carries `milestone: no goal yet`: the list the next milestones
  are proposed from, raised with the sponsor (`sprint`). No milestone and neither label means not
  placed yet: the next grooming places it. An epic has no milestone, as it has no Priority: its
  sub-issues are placed. Nor has the sprint's issue: its `sprint` label keeps it off grooming's
  search and the Roadmap.
  Before `1.0.0` a stage may be named `1.0.0`, the one version tagged by hand (`git`, Versions), its
  goal in its description. After it every version is the workflow's (the first `feat` is `1.1.0`, the
  first breaking change `2.0.0`), so no milestone is named for one: it would be a milestone per issue,
  repeating its Release, and nothing could be planned into a version numbered only once it's tagged.
  Which version shipped an issue is its Release's to say, not its milestone's.

### Types and fields

The organisation's own, set once for all its repositories (Organization settings → Planning), shown on
every issue, in issue search and in every Project view, and readable by agents.

- **Type, one:** `Bug`, `Feature`, `Task` (anything else: docs, cleaning up, a decision to make), set by
  the issue forms, or `gh issue create --type` and `gh issue edit <n> --type`. An organisation may add
  its own, such as `Technical debt`, when several issues a month would carry it. Where it has no issue
  types, labels stand in: `bug`, `enhancement`, `documentation`, `technical-debt`.
- **Priority:** the product owner's decision, empty until they've made it; `Urgent` is also the
  technical lead's, for an incident, said on the sprint's issue. They set it, or someone records it for
  them (the lead at planning, an agent they told), saying on the issue who decided and when
  ([Setting Priority](#setting-priority), the person named as [Naming people](#naming-people) says). An agent opening or updating an issue asks the product
  owner for its Priority, recommending one, and sets the one given, or labels `needs: product owner`;
  it never chooses one, nor leaves it unset unasked. **An epic has no Priority:** it's never a
  sprint's work, and its sub-issues carry theirs; GitHub carries nothing between the two, so one
  given to an epic only drifts (digib/wow-core#150).

  | Priority | Means |
  | --- | --- |
  | `Urgent` | Interrupts the sprint: it goes into the current sprint at once, and something else leaves it. A production bug, a deadline about to be missed |
  | `High` | First in the next planning |
  | `Medium` | The usual |
  | `Low` | When there's room |

  The field gives the level, the cards' position the sequence within it ([project.md](project.md)).
  More than a few `High` at once means none is: the product owner keeps them few.
- **Target date:** only a real deadline from outside the team (the sponsor's, a legal one, an event),
  set by whoever owns it. Not on everyday work: the sprint says when. The Roadmap shows it.
- **Not used:** `Start date`, as the sprint says when work starts; `Effort`, as the technical lead's
  assessment is "fits a sprint, or split" (the Definition of Ready, `session`), not a size to add
  up.

Searching: `type:Bug`, `field.priority:Urgent`, `no:field.priority` (not prioritised yet),
`field.target-date:<2026-12-01`.

### Labels

Few, each meaning one thing. No priority or type labels where the organisation has the fields, and no
status labels but the `needs:` ones: status is the Project's `Status` field.

- **Placed in no milestone:** `milestone: none` (how the repository is worked) or
  `milestone: no goal yet` (new work that ships, which no open goal fits), placements, not
  statuses: set when it's placed, usually at grooming (Issues, Milestone). The second is read again at each milestone's end.
- **For whom:** `role:<name>`, one per kind of user (`role:visitor`, `role:editor`, `role:admin`).
- **Which of the team it involves:** `team: <role>`, one per role it needs beyond the developer, from
  the roles `WOW.md`'s `roles` lists only (`team: designer`, `team: quality assurance`), set at grooming
  (`sprint`) and made by `scripts/setup-github.ts`. `role:` is the product's users, `team:` the
  people building it; `team:` says a role takes part, a role's `needs:` that the issue waits on it.
- **Where, if it fits:** `area:<name>`, added once several issues share an area, not before;
  `area:security` from the first, on every security issue, so grooming finds them (`security`,
  Dependencies).
- **An epic:** `epic`, beside its type, so it's found before work is put in a new issue
  ([Issues](#issues)).
- **The sprint's issue:** `sprint`, alone: no type, never `retro`. It isn't work, so views and the
  count's chart leave it out (`-label:sprint`), and `label:sprint` lists every sprint's plan, review and retro.
- **From a retro:** `retro`, on the issues and PRs a retro decided, beside their type. The next retro
  filters by it: `label:retro is:open` for actions not done, `is:closed` for those to check.
- **What it lacks before `Ready`, named by whose move it is,** so each person filters for what waits on
  them, each with its question on the issue, addressed to whoever the label names:

  | Label | Waits on | Removed when |
  | --- | --- | --- |
  | `needs: assessment` | The technical lead; on every new feature and bug, from its form | The lead has said it fits a sprint (or split it) and named what it depends on, on the issue |
  | `assessed: agent` | The technical lead, to confirm | An agent drafted the assessment as a comment; the lead confirms or corrects it, and removes both labels (an agent never removes `needs: assessment`) |
  | `needs: product owner` | The product owner | They've answered on the issue, or set its Priority: the scope, the acceptance criteria |
  | `needs: designer` | The designer, where `roles` lists one | They've answered on the issue or drawn its sketch: how it looks, how people use it |
  | `needs: sponsor` | The sponsor | They've decided what crosses the team's boundary: budget, another team, legal |
  | `needs: wow` | wow's change, the issue it links; on a project's companion issue (`sprint`, the retro) | When wow's PR merges, by wow's session, with a comment; else at grooming, once wow's issue is closed: a candidate then |

  An issue with a `needs:` label isn't `Ready`. One with a role's `needs:` label is also assigned to who
  holds that role (`WOW.md`'s `roles`), so it's among their assigned issues and GitHub notifies them;
  unassigned when the label comes off, unless they work on it.

## Naming people

**A person is named by their login,** one form, so records are searched by person. In issues, PRs
and comments it's `@login`: an assessment, a decision, a Priority set or a question alike, a decision
with the role and the date ("Decided (@login, product owner, 2026-11-06)"). The login is what a
session has, from `WOW.md`'s `roles` or `gh api user`; the full name stays only as the comment in
`roles`. A record in someone's name notifies them, so they see what was recorded for them and can
correct it; mentioning yourself notifies no one. In files (`roles`, templates) logins are bare,
never `@`; commits and branch names name no people.

## Citing issues

**An issue or PR in another repository is written `owner/repo#n`,** in every record: an issue, a PR's
body, a comment, a commit message, a handoff, a sprint's plan. A bare `#n` is this repository's own.
GitHub links a bare `#n` to whatever has that number where it's written, so one meant for another
repository doesn't fail: it reads as right and leads to the wrong issue. Work that spans two
repositories (a project and wow's, a client's and a supplier's) cites across them in every record.

**A file wow ships cites the core's issue behind a rule written whole,** as `digib/wow-core#167`:
the same in every copy, a fork's or an organisation's own wow repository's, where a bare `#n` would
be that repository's issue. The core's repository is public, so anyone can open it, and an issue
cited there is never deleted. That's the only way it's named in a shipped file: a command or a
search reads wow's repository from `WOW.md`'s `wow:`, so a team on its own copy of wow runs it
against that.

**A public repository's records cite no private repository's issues,** unless `WOW.md`'s
`cite-private` is on. Its readers can't open them, and the citation itself publishes the private
repository's name. The record says what was decided, in general words ("one project found …"); the
private issue links the public one, so the trail runs from where it can be read. Where it's on, a
citation shows where a change came from, and the organisation it names is asked before its first one.

**The gate holds the second** ([gate.ts](gate.ts)): in a public repository with `cite-private` off,
it refuses a body for
GitHub citing an issue or PR of a repository GitHub says is private or can't find: a PR's body in CI,
and any body a coding agent sends through `gh`. A body written to another repository (`-R`, an
address) is judged as that one's, with that repository's `cite-private` where it's a clone `repos:`
lists, otherwise off. It can't tell which repository a bare `#n` was meant
for, and doesn't see another link to a private repository, commit messages or what's typed on GitHub's
site: those are the writer's to get right.

## The Project

One GitHub Project for the team, across its repositories. Its fields:

- **Status:** `Backlog`, `Ready` (meets the Definition of Ready, `session`), `In progress`,
  `In review`, `Done`, each set by `status.ts` or the Project's workflows as
  [project.md](project.md) says (Who moves an issue's Status).
- **Sprint:** a sprint, as `WOW.md`'s `sprint` sets it, titled by ISO week (`Week 45`) or number
  (`Sprint 12`), set at the sprint's planning (`sprint` skill) and nowhere else, unless the team puts
  an issue in this sprint. A milestone is a stage, a sprint a week or two of it: an issue carries both ("Beta,
  Week 45"); one with no sprint isn't this sprint's.
- GitHub's own: type, Priority, Target date, milestone, labels, assignees, parent issue, sub-issues'
  progress, linked PRs.

**The order is Priority, then the cards' position:** the team takes from the top, `Urgent` first. Its
views and how they keep that order, its workflows and Insights, and the commands that set an issue's
sprint (`status.ts` with Ready, `sprint.ts` alone) and add the next sprints are in
[project.md](project.md), read when setting a Project up or planning a sprint.

### Setting Priority

Only one the product owner gave ([Types and fields](#types-and-fields)). `gh` has no command for the
organisation's issue fields, so a synced script reads and sets any single-select field or date by
names, refusing an unknown one with those there are; `--repo <owner>/<repo>` for another repository's:

```bash
node .wow/scripts/issue-field.ts <n>                          # its values: Priority: High
node .wow/scripts/issue-field.ts <n> Priority High
node .wow/scripts/issue-field.ts <n> "Target date" 2026-12-15
node .wow/scripts/issue-field.ts <n> Priority --clear
```

It runs REST's `issue-field-values` and GraphQL's `issueFields` and `setIssueFieldValue`.

The Priorities waiting for the product owner are gathered before each planning, from the same
sources every time, and put to them as one table, a fixed number of the issues with none among them
([`sprint`'s preparing.md](../sprint/preparing.md), Priorities). Each answer is recorded on its issue
in that step's form.
