# The Project

Beside `issues`'s `SKILL.md`, which says what the Project's fields are and that the order is
Priority, then the cards' position. This file is for setting a Project up (`adoption` skill) and for
the sprint's planning (`sprint` skill): its views, how they keep the order, its workflows and
Insights, and the commands that set an issue's iteration.

## Its views

Made by hand (GitHub's API can't make them):

| View | Layout | Shows | For |
| --- | --- | --- | --- |
| This sprint | Board by Status | Iteration = current | Everyone, daily |
| Ready | Table grouped by Priority, ordered by hand | Status = Ready, no iteration, `-label:sprint` | The product owner, at planning |
| Backlog | Table grouped by Priority, ordered by hand | Status = Backlog, `-label:sprint` | The product owner |
| To assess | Table | `label:"needs: assessment"` | The technical lead, before refinement |
| Waiting on me | Table | `label:"needs: product owner"`, `"needs: designer"` or `"needs: sponsor"` | The product owner, the designer, the sponsor |
| Roadmap | Roadmap by iteration, grouped by milestone, Target date as its marker | Open and recently closed, `-label:sprint` | The sponsor |
| Epics | Table | Issues with sub-issues, their progress | The lead |

**The order is Priority, then the cards' position.** The Ready and Backlog views are grouped by
Priority, with no sort, so within each group they keep the order their items are dragged into: the
product owner drags the Backlog into a rough order as needs come, and the Ready view into the sprint's
order at planning. The team takes from the top: `Urgent` first, then `High`, and so on.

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
carries both: "Beta, Week 45", or "1.0.0, Sprint 12"; one with no iteration isn't this sprint's. The
iterations' ids, by GraphQL (`gh project field-list` doesn't list them):

```bash
gh project field-list <number> --owner <owner> --format json --jq '.fields[] | select(.name=="Iteration") | .id'
gh api graphql -f query='{node(id:"<field id>"){... on ProjectV2IterationField{configuration{iterations{id title startDate}}}}}' \
  --jq '.data.node.configuration.iterations[] | "\(.id) \(.title) \(.startDate)"'
item=$(gh project item-add <number> --owner <owner> --url <issue url> --format json --jq .id)
gh project item-edit --project-id <project id> --id "$item" --field-id <field id> --iteration-id <iteration id>
```

The project's id: `gh project view <number> --owner <owner> --format json --jq .id`.
