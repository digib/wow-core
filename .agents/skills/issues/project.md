# The Project

Beside `issues`'s `SKILL.md`, which says what the Project's fields are and that the order is
Priority, then the cards' position. This file is for setting a Project up (`adoption` skill) and for
the sprint's planning (`sprint` skill): its views, how they keep the order, who moves an issue's
Status, its workflows and Insights, and the command that sets an issue's Status and iteration.

## Its views

Their grouping and sort are set by hand, which GitHub's API can't; their layout and filter it sets
(`updateProjectV2View`):

| View | Layout | Shows | For |
| --- | --- | --- | --- |
| This sprint | Board by Status | Iteration = current | Everyone, daily |
| Ready | Table grouped by Priority, ordered by hand | Status = Ready, no iteration, `-label:sprint` | The product owner, at planning |
| Backlog | Table grouped by Priority, ordered by hand | Status = Backlog, no iteration, `-label:sprint` | The product owner |
| To assess | Table | `label:"needs: assessment"` | The technical lead, before refinement |
| Waiting on me | Table | `label:"needs: product owner"`, `"needs: designer"` or `"needs: sponsor"` | The product owner, the designer, the sponsor |
| Roadmap | Roadmap by iteration, grouped by milestone, Target date as its marker | Open and recently closed, `-label:sprint -label:epic -label:"milestone: none" -label:"milestone: no goal yet"` | The sponsor |
| Epics | Table | Issues with sub-issues, their progress | The lead |

**The order is Priority, then the cards' position.** The Ready and Backlog views are grouped by
Priority, with no sort, so within each group they keep the order their items are dragged into: the
product owner drags the Backlog into a rough order as needs come, and the Ready view into the sprint's
order at planning. The team takes from the top: `Urgent` first, then `High`, and so on.

## Who moves an issue's Status

Its options, in the order an issue moves through them: Backlog, Ready, In progress, In review, Done.

| Status | Set by | When |
| --- | --- | --- |
| Backlog | Whoever adds it, or the Project's own workflow | It's on the Project, not ready |
| Ready | Refinement, a session, a planning or a grooming | It meets the Definition of Ready (`session`, Starting 3); a planning or grooming sets it with the iteration |
| In progress | A session | It's taken: assigned and branched (`session`, Starting 5) |
| In review | A session | Its PR is open (`session`, Finishing 4) |
| Done | The Project's workflows | It's closed, or its PR merged; never a session |

Each is set by `status.ts`, from the project's root:

```bash
node .wow/scripts/status.ts <n> "In progress"                 # its Status, by the option's name
node .wow/scripts/status.ts <n> Ready --iteration "Week 45"   # into a sprint: Ready and the iteration
node .wow/scripts/status.ts <n> Ready --no-iteration          # out of a sprint: Ready, in none
```

It adds an issue not on the Project yet, and moves Status only forward: a move back is skipped and
said, unless the issue leaves a sprint, and Done is refused. An issue the plan holds still in Backlog
or No Status is named by `plan.ts` with the command that sets it Ready (`sprint`, The sprint's issue).

## Its workflows and Insights

Its built-in workflows: **Auto-add to project** (new issues from the team's repositories),
**Item closed → Done** and **Pull request merged → Done**, **Item reopened → In progress**. And its
**Insights**: a chart of issues closed per iteration, filtered `-label:sprint`: what closed,
never a cap on the next plan (`sprint`, Planning 3), since a sprint of small or moved-over issues
isn't a pace. No estimates, story points or velocity, and no number per person: the retro asks
why when what closes changes. `Effort` stays unused (digib/wow#440): a plan misses for what's taken in or
blocked, not for its issues' size, which the split catches before planning. A sprint longer than
a week where planning's judgement stops holding, or retros finding issues missed for their size,
reopens that decision.

## The iteration

**Milestones are stages, iterations are sprints.** An issue has one milestone, so a milestone per sprint
would lose what stage it belongs to. The Project's `Iteration` field holds the sprint an issue is planned
for, set at the sprint's planning and nowhere else, unless the team puts an issue in this sprint. An issue
carries both: "Beta, Week 45", or "1.0.0, Sprint 12"; one with no iteration isn't this sprint's. It's
set with Ready, by its title, in one step (`status.ts <n> Ready --iteration "<title>"`, above). The
field is the Project's one field of the iteration type, whatever it's named; a Project with two is
refused by `status.ts` and `plan.ts` alike, since which is the sprint can't be told.
