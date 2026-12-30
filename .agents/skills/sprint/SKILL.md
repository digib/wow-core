---
name: sprint
description: The team's sprint on GitHub - its length and days (WOW.md's sprint settings, a week from Monday by default), the roles and whose call something is, preparing and running planning, the written check-in in place of a standup, refinement, grooming, the review, the retro (the skills compared by skills:overlap) and where its lessons go (wow's issue and its companion, or the project's own), a milestone's end and the monthly codebase review. Use when asked to plan the sprint or the week, prepare or record a planning, check-in, refinement, review or retro, groom the backlog, set a sprint's length, or say what a role does.
---

# The sprint

Iterations of a length the project sets, one week from Monday by default: four short meetings, about
two hours a week in all for the whole team, a written check-in each working day, and everything else
written on issues. The agent prepares and records; people decide. Every choice of what goes into the
sprint, its order, and what a lesson changes goes to its decider, the role whose call it is, with a
recommendation ([Roles](#roles)).

| When, by default | What | Who | Length |
| --- | --- | --- | --- |
| Before the sprint starts | [Preparing the planning](#preparing-the-planning) | The technical lead, an agent doing most of it | 30 min |
| The sprint's first day, Monday | [Planning](#planning) | Everyone; the sponsor optional | 30 min |
| Every working day | [Check-in](#check-in), written | Technical lead and developer; the product owner reads | 5 min |
| Every Wednesday | [Refinement](#refinement) | Product owner, technical lead; developer optional | 30 min |
| When set off | [Grooming in between](#grooming-in-between), written | Technical lead drafts, product owner agrees | 10 min |
| The sprint's last working day, Friday | [The review](#the-review) | Everyone; the sponsor invited | 20 min |
| After the review | [The retro](#the-retro) | The team: technical lead, developer, product owner | 25 min |

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`repo`, `project`, `sprint`, `check`, `ci`, `languages`, `roles`) and replaces
the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A
difference found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

## The sprint's length and days

`WOW.md`'s `sprint:` settings, one line each; the table's days are their defaults.

- **`length`:** `1 week`, wow's recommendation. A short loop suits a team working with agents: the
  plan, its review and the retro's lessons come round while the work is fresh, and a wrong turn costs
  a week at most. A longer one (`2 weeks`) where
  the team meets less often, or runs in step with others on that length.
- **`starts`:** the weekday its first day falls on, `Monday`.
- **`issue`:** the sprint's issue's title, `Week <n>: planning, review and retro` as its form prefills, `<n>`
  its ISO week. A project on another length names its own (`Sprint <n>: …`, `<n>`
  counted as the Project's `Iteration` field counts), and retitles an issue opened from the form by hand.
- **`planning`, `refinement`, `review`, `retro`:** each meeting's day, said within the sprint, so it
  holds at any length: `first day`, `every Wednesday`, `last working day`, `after the review`, or a
  week of a longer sprint and its day (`week 2, Thursday`), or its own words. `none` drops one, with why under
  `WOW.md`'s Differences.
- **`priorities`:** how many of the open issues with no Priority each planning puts to the product
  owner, oldest first, `10` ([preparing.md](preparing.md), Priorities): fewer for a shorter
  planning, more to empty the backlog sooner.

**A longer sprint changes two rules,** and the rest hold as they're written:

- **Refinement stays weekly,** so a question on a candidate waits a week at most, and the security
  audit with it (`security`, Dependencies).
- **An issue fits a sprint, or it's split,** and smaller is still better: what's shown in days is
  reviewed in days (`principles`, Small, finished pieces).

## Roles

Four roles every project has (technical lead, developer, product owner, sponsor) and two it agrees on
(quality assurance, designer), each with its part; one person may hold two in a smaller team, one role
may have two people, and the parts stay. Who holds each is `WOW.md`'s `roles`, by GitHub login: whom a
question goes to, and whom an issue waiting on a role (its `needs:` label) is assigned to. Its keys are
the roles the team agreed; an optional one it doesn't list is held as its bullet says. At grooming, each
issue gets a `team:` label for each agreed role it needs beyond the developer
([preparing.md](preparing.md), step 2).

- **Technical lead:** owns how things are built and the technical decisions; prepares the planning,
  runs the meetings, assesses at refinement and reviews the developer's PRs.
- **Quality assurance:** optional. Owns wow and how quality is shown across the projects that follow
  it: wow's changes at grooming, the skills compared before the retro, lessons taken to wow. Held by
  the technical lead where there's no QA person.
- **Developer:** takes the sprint's issues in order and finishes them (`session`); a question left on
  an issue is answered within a working day.
- **Designer:** optional. Owns how the product looks and works for people (`design`, `ux`); answers
  `needs: designer` within a working day. Held by the technical lead where there's no designer.
- **Product owner:** owns what's built and in which order, and accepts at the review; their
  Priorities and `needs: product owner` are `issues`' (Types and fields, Labels), answered within a
  working day or two.
- **Sponsor:** whoever the team answers to, outside it, and who pays, one person or a committee:
  agrees the milestones' goals, and sets the constraints; `needs: sponsor` is `issues`' (Labels).

Each role in detail, read when setting up `WOW.md`'s `roles`: [references/roles.md](references/roles.md).

**The sponsor and the product owner** speak for what's built at different distances. The sponsor
answers for why and within what, over milestones (months), and accepts a milestone against its goal;
the product owner steers what and in which order inside it, over sprints and issues, and accepts each
issue at the review. The product owner and the technical lead prepare each milestone's goal, keeping
the roadmap's draft current, and the sponsor, one person or a committee, agrees it before it starts
(A milestone's end). When the product owner's order would miss it, or need more than its
budget, it goes back to the sponsor rather than being settled in the team. One person may be both;
`WOW.md` says so.

**No project manager:** that work is already the roles'. Planning and running the meetings is the
technical lead's; scope and order, the product owner's; deadlines and the budget, the sponsor's.

## The sprint's issue

One per sprint, from `.github/ISSUE_TEMPLATE/sprint.yml`, titled as `WOW.md`'s `sprint`'s `issue` says,
labelled as `issues` (Labels) says, with no milestone: a sprint isn't a stage. It holds the plan as agreed, the review and the retro. Open it
when preparing; fill it in as each part happens, not at the end.

**Which one it is,** where the next is open beside the last, or the product's repositories plan on
one Project, each in its own repository (`adoption`'s `repos.md`):
[sprint-issue.ts](sprint-issue.ts) says (`node .agents/skills/sprint/sprint-issue.ts`). It reads the
open issues labelled `sprint` in every repository on the Project and matches each title to the
iteration it starts with: the sprint's issue is the iteration holding today's, a later one's is being
prepared, and an earlier one's is named to close. Never the title's number or when it was opened, so
Week 1 follows Week 53, and next week's, opened while preparing, never takes this week's check-ins.
Two open for one iteration, or a title that starts with no iteration's, are refused, to be closed or
retitled. Where `WOW.md` names no Project, it's this repository's newest open one.

**The plan is the Project's iteration:** each chosen issue's `Iteration`, in `issues`' order.
[plan.ts](plan.ts) lists it in that order (`node .agents/skills/sprint/plan.ts`): what's open, taken
or waiting, any still in Backlog or No Status with the command that sets it Ready, and the next to
take. The issues of every repository on the Project are the plan's own, each named `owner/name#n`,
with its title and the command that sets it Ready, even with `cite-private` off. In a public
repository, the issues gate still refuses a comment citing a private sibling's issue: such a team turns
`cite-private` on, its organisation agreeing that its repository's name is published, or keeps its
sprint's issue in a private repository (digib/wow-core#219). The This sprint view, which the issue links, shows each one's
status. A closed issue goes to Done on its own, so nothing is ticked. At planning, `plan.ts --snapshot`
prints the plan as agreed, posted as a comment on the issue as it prints and never edited after: what
comes in or leaves is a grooming's comment. Where `WOW.md` names no Project, the plan is the issue's
checklist instead, in order, ticked as they close.

**A milestone decision is recorded there the day it's made,** as a comment, wherever it was made: a
milestone created, or work moved between milestones, linking where it was decided and who decided.

## Preparing the planning

The technical lead's, before the sprint starts; an agent does most of it and the lead checks it. Its
steps and their commands are in [preparing.md](preparing.md), read when preparing: last sprint's
iteration, grooming (bookkeeping, what people said, security advisories), the candidates, the open
decisions, draft assessments, wow's defaults and the companions waiting on wow, all of it on the
sprint's issue.

## Planning

**Goal:** the sprint's issues chosen, in order: a pool the team takes from.

1. **Last sprint in two minutes:** what closed, what moves on and why.
2. **The product owner orders the Ready view:** its groups by Priority, and by dragging within each.
   Everything in it already has the technical lead's assessment from refinement; questions of how are
   settled after, on the issue.
3. **As much as fits,** the technical lead's judgement, not last sprint's count
   ([preparing.md](preparing.md), step 3): how much of a person's attention each issue takes
   (decisions, review, check by hand), less when someone is away, with room for the unplanned
   (bugs, the sponsor's question). An unfinished issue isn't carried over by default: it competes
   with the rest.
4. **Each chosen issue** gets this sprint's `Iteration` in the Project and Ready in the same step
   (`node .wow/scripts/status.ts <n> Ready --iteration "<title>"`), so none shows as backlog while
   it's planned, and the Priority the product owner gave it (`issues` skill, Setting Priority), in the
   meeting or recorded the same day;
   the sprint's issue gets the plan's snapshot as a comment (The sprint's issue;
   `plan.ts --iteration <title>` before its first day). No assignee yet: an issue is taken by assigning it when its
   work starts (`session`, Starting). The plan names a person only where the issue needs them
   (the designer, the one who knows that code).
5. **The open decisions:** each gets an owner and a deadline. Decisions made in the meeting go onto
   their issues the same day.

## Check-in

**In place of a daily standup,** written, not a meeting: the record says what happened, the person
only what's stopping them (`principles`, What the record shows, nobody reports). A comment on the
sprint's issue with the day's first session, no set hour. The team's chat is for conversation; what's decided there goes on its issue.

- Whose it is, what happened since the last one, and what's stopping me, each issue with its PR in
  brackets: `@login Since: #42 merged (#41); #45 in review (#44). Blocked: #47, waits on the product
  owner.` It's the person's if they wrote it or it starts with their login, since an agent
  posts as its own account.
- **Facts, not a plan for the day:** the sprint's plan already says what's next, in order. Stuck shows
  in the facts: the same issue open for days with nothing merged.
- **A session drafts it:** the first session of a person's day, finding none of theirs on the sprint's
  issue, drafts it from GitHub since their last one (or since the sprint began), and posts it once they
  confirm it and add what's stopping them (`session`, Starting).
- **A blocker, the moment it's met:** on its issue first (the question, its `needs:` label and
  assignee, or its blocked-by link: `issues`, Labels), then a check-in at once, its **Blocked:**
  alone, not the next day's. Two days on one blocker is a call, not more comments.

**Weighing a spoken standup beside it:** what one gives, and where wow gives it, is in
[references/standup.md](references/standup.md).

## Refinement

**Goal:** the next sprint's candidates meet the Definition of Ready (`session` skill, Starting).

- The product owner brings the top of the Backlog, in their order; the technical lead brings the
  "To assess" view, with the agent's drafts ([preparing.md](preparing.md), step 5).
- Each candidate: is the problem clear, is the result testable; the product owner decides its
  Priority, and a Target date only for a real outside deadline; the technical lead says whether it fits
  a sprint (or splits it) and what it depends on, confirming or correcting the agent's draft, and
  removes `needs: assessment` and `assessed: agent`.
- What's still open gets its label, `needs: product owner`, `needs: designer` or `needs: sponsor`, and
  the question on the issue, addressed to them.
- Issues with no `needs:` label left go to Ready.

## Grooming in between

Refinement is the default; between plannings, a grooming only when something sets it off, so the
developer's sprint doesn't churn:

- **The plan is done early:** the next from Ready, in the product owner's order.
- **An issue the product owner rates `High` or above arrives:** a bug, or a `needs: wow` one.
- **`Urgent`:** into the current iteration, taken (assigned) the day it's set.

Written, not a meeting: the technical lead drafts it on the sprint's issue as "Grooming (date)": what set
it off, what comes in (each Ready), and, unless the plan was done, which planned issue leaves to make room. The
product owner agrees it there. What comes in gets this sprint's `Iteration` and Ready in one step
(`status.ts <n> Ready --iteration "<title>"`), taken from the pool like the rest; what leaves goes back
to Ready, in no iteration (`status.ts <n> Ready --no-iteration`). An issue that isn't ready doesn't
come in. Where the plan is a checklist, it's added or
struck there. The developer reads it, not pulled in. Several
in one sprint are a topic for the retro.

## The review

**Goal:** the product owner sees and accepts what closed; the sponsor sees progress.

- Each closed issue shown working, on the test environment, by who built it, in a minute or two. Not
  slides: the real thing. Where there's no test environment, or nothing to see (docs, a refactor), its
  PR's Try it or the real check it ran (`testing`).
- The product owner accepts it or says what's missing: a new issue, not a reopened one.
- The milestone's progress in one sentence, from its own open and closed counts, upkeep included
  (`issues`, Milestone): `node .wow/scripts/milestones.ts` prints them, summed across the repositories
  on the Project, with GitHub's search listing their issues there (a milestone's counts include its
  pull requests, which the search lists apart).
- **A product owner who is the developer** accepts each issue by merging its PR: no meeting, the
  review written before the retro from the sprint's merged PRs.

On the sprint's issue: what was shown and accepted, the feedback, a new issue for what's missing.

## The retro

Before it, [retro.md](retro.md): the record and what repeats in it, each check a sync brought from
wow, and the rules said twice, compared by quality assurance (`roles`) with
`pnpm run skills:overlap`.

**The meeting** (goal: one or two changes to how the team works, made, not just named): each person,
in turn, says what helped this sprint, what slowed the team down, what surprised them. The technical
lead brings what the record shows, quality assurance the pairs it compared and decided.

After the meeting, each lesson goes where it changes something someone or something reads next time:
"we should be more careful" changes nothing.

- **Name the pattern, with its cases** ("PR #12 and #15 both needed a second round of a person's
  review for missing tests", not "testing is weak"), and its root cause: a rule missing, unclear, or not checked.
- **For whom first:** every project, the projects on one technology, or this one, asked in the
  order the `documentation` skill gives (A rule's home). What's wow's becomes wow's issue in general
  words and a companion here; how, in [references/lessons-for-wow.md](references/lessons-for-wow.md).
- **A pattern seen twice:** the strongest place that fits: a check where a machine can tell right from
  wrong, else a template where it's something people forget to say, else a rule in the skill of its
  area, saying why and naming the issue that taught it (`GH-15`). In a branch, this sprint; its PR
  names the sprint's issue ("Retro, Week 45: #12") and is labelled `retro`, as its issue is; the sprint's
  issue links to the PR. No other commit or PR names the sprint's issue.
- **Seen once:** a note on the sprint's issue to watch.
- **Work:** an issue, in the next sprint's candidates.
- **Each action** has an owner and is done before the next retro, usually as an issue in the next
  sprint's plan. The sprint's issue records it under its Retro, with its owner and a link to where it
  landed (the PR, the rule, the issue).
- **What worked**, kept on the sprint's issue, so it isn't changed by accident.
- **The process itself:** a step no one needed, or one missing, goes into `WOW.md` as a difference.
  One that every project would want goes to wow, as **For whom first** says.

Never only on the sprint's issue, which no one reads next month.

## Beyond the sprint

- **A milestone's end:** the review is longer, with the sponsor, and the milestone's goal is checked
  against what was built. It closes on its goal, or by the sponsor's decision, and its open upkeep
  moves to the next milestone, now the current one (`issues`, Milestone); where the product's
  repositories plan on one Project, it's closed in each repository on the Project. Two milestones stay open,
  the current stage and the next. The product owner and the technical lead keep the roadmap's draft
  current as the work shows what comes next, and prepare the goal of the one after from it and the
  issues labelled `milestone: no goal yet`, in one sentence; the sponsor agrees it, then or at a
  grooming once that list grows. The milestone is made with that sentence as its
  description and recorded on the sprint's issue; an analysis (`analysis`) only where the goal is
  contested. In the same step every copy of its goal (a roadmap file, a site) is rewritten from the
  milestone's sentence, the source the others tell at more length or in another language. A goal
  changes only here, or by the sponsor's decision recorded on the sprint's issue: never at a retro
  alone. The project's architecture skill is read again (digib/wow-core#167).
- **Monthly:** the technical lead reviews the codebase as a whole (duplication, dead code, slow
  queries, outdated dependencies, secrets in the files and the history by `security`'s scan), its
  findings as issues for the planning. Outdated dependencies from `pnpm outdated`, as upkeep into the
  current milestone (`issues`, Milestone): the patch and minor upgrades as one issue, each major
  version as its own, linking its migration guide and naming what holds it back, an open one updated
  rather than another opened; and each package held back, whether what it waits on is out. Each of
  the project's own skills is asked where it belongs again (`documentation` skill, A rule's home).
