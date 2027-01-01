# The Project

Beside `issues`'s `SKILL.md`, which says what the Project's fields are and that the order is
Priority, then the cards' position. This file is for setting a Project up (`adoption` skill) and for
the sprint's planning (`sprint` skill): its views, how they keep the order, who moves an issue's
Status, its workflows and Insights, and the commands that set an issue's Status and sprint and add
the Project's next sprints.

## Its views

Each view answers one question for one role. What each one is, its layout, filter, grouping and the
fields it shows, is `.wow/scripts/project.ts`, which `setup-github.ts` makes them from: it makes each
one a Project hasn't, by its name, and names how one that's there differs without changing it
(digib/wow-core#141). `node .wow/scripts/project.ts` prints them.

| View | What it answers | Who reads it, and when |
| --- | --- | --- |
| This sprint | Where is this sprint's work right now? | Everyone, daily; the sprint's issue links it |
| Ready | What can the next sprint take, and in which order? | The product owner, at planning and grooming |
| Backlog | What's wanted but not ready yet, in rough order? | The product owner, as needs come up |
| To assess | What still needs the technical lead's assessment before it can be Ready? | The technical lead, before refinement |
| Waiting on me | What's blocked until I answer? | The product owner, the designer, the sponsor |
| Roadmap | Where does each stage (milestone) stand? | The sponsor; one sentence of it at the review |
| Epics | Which goals bigger than a sprint are open, and how far along is each? | The technical lead, at planning and review |

The Roadmap's dates are set in its page: the Sprint field as its span, Target date as its marker,
and its zoom.

**The team,** for a Project, is the people who share one sprint, whatever the organisation calls them:
a company, a department's unit, a product team. One team keeps one Project, and another team in the
same organisation keeps its own.

**A Project for several repositories:** a team whose work spans repositories (a product's code, its
infrastructure, its business side, or two sites with one team) plans them all on its one Project. A
repository is on it when its own `WOW.md` names the same `project:`, and each lists the others in
`repos:` (`adoption`'s repos.md). Each runs `setup-github.ts` from its own checkout, for its own
labels, which the views' filters read; the Project's steps make nothing twice. It links its
repository to the Project, so the repository's Projects tab lists it, and names each repository on
the Project that isn't set up yet, each it can't read (a 404 absent or unseen, a 403 with the
permission it needs), and each whose adoption hasn't merged (digib/wow-core#218).

**A stage's goal** is its milestone's one sentence, read on the Roadmap (`issues`, Milestone). A
milestone's progress is its own open and closed counts, summed across the repositories on the
Project by `node .wow/scripts/milestones.ts`, not the view's, which drops what closed over
two weeks ago. `closed:` isn't in GitHub's filter documentation, but was tried on a Project: it leaves
out an issue closed before the date and keeps the open ones (digib/wow-core#167).

**The epics' spans** are the Roadmap regrouped by Parent issue, kept as a link rather than a view: the
grouping and filter carried in the address, the filter the Roadmap's whole one with
`has:parent-issue`, since the address's filter stands in for the view's. The project's README or its
Project's description holds it, the Roadmap view's number for `<n>`:

`https://github.com/orgs/<org>/projects/<number>/views/<n>?groupedBy%5BcolumnId%5D=Parent+issue&filterQuery=has%3Aparent-issue+-closed%3A%3C%40today-14d+-label%3Asprint+-label%3Aepic+-label%3A%22milestone%3A+none%22+-label%3A%22milestone%3A+no+goal+yet%22`

Each epic is a row with its sub-issues under it, their progress, and a span drawn from their
sprints (digib/wow-core#104, Decision 3). A group's parent shows as a row too: the address can't
filter by a parent's label.

## What GitHub's APIs make of it

Read from GitHub's GraphQL schema and its REST reference for Projects, and tried on a Project and read
back, on 27 December 2026 (digib/wow-core#141):

- **A view,** with its layout, filter, visible fields, grouping, board columns and sort: REST's
  `POST /orgs/{org}/projectsV2/{number}/views`, or for a personal account's Project
  `POST /users/{user_id}/projectsV2/{number}/views`, at the account's numeric id. It makes a second view of a name that's already
  there, so the names are read first. Some fields can't sort a view (Updated, for one).
- **A view's name, layout, filter and visible fields, changed later:** GraphQL's `updateProjectV2View`.
  Not its grouping or sort, so a view is regrouped in its page, or deleted (`deleteProjectV2View`) and
  made again.
- **Status's options:** `updateProjectV2Field` with `singleSelectOptions`, the whole list each time.
  An option sent with its `id` keeps it, and its items keep their Status; one sent without is new.
  After options are replaced, check that the Item closed and Pull request merged workflows still set
  Done: they were found off once after a replacement, the cause not confirmed.
- **The Sprint field:** `createProjectV2Field`, with its first sprints.
- **An organisation's issue field on the Project,** Priority among them: `createProjectV2IssueField`.
  A public Project refuses to hold one that's visible to the organisation only, so the field is made
  public first, in the organisation's settings.
- **Read, all of it:** each view's filter, grouping, columns and sort, and each workflow's name and
  whether it's on.

**In the Project's pages only:** turning a workflow on or off, and what it sets (the API reads them and
deletes one, nothing more; it lists a workflow only once it's been set up in the page, so one missing
from its list was never set up), a Roadmap's dates, markers and zoom (the view's for everyone only
once View → Save view is confirmed), and Insights' charts.

**The order is Priority, then the cards' position.** The Ready and Backlog views are grouped by
Priority, with no sort, so within each group they keep the order their items are dragged into: the
product owner drags the Backlog into a rough order as needs come, and the Ready view into the sprint's
order at planning. The team takes from the top: `Urgent` first, then `High`, and so on.

## Who moves an issue's Status

Its options, in the order an issue moves through them: Backlog, Ready, In progress, In review, Done.

| Status | Set by | When |
| --- | --- | --- |
| Backlog | Whoever adds it, or the Project's own workflow | It's on the Project, not ready |
| Ready | Refinement, a session, a planning or a grooming | It meets the Definition of Ready (`session`, Starting 3); a planning or grooming sets it with the sprint |
| In progress | A session | It's taken: assigned and branched (`session`, Starting 5) |
| In review | A session | Its PR is open (`session`, Finishing 4) |
| Done | The Project's workflows | It's closed, or its PR merged; never a session |

Each is set by `status.ts`, from the project's root:

```bash
node .wow/scripts/status.ts <n> "In progress"                 # its Status, by the option's name (and the current sprint, where it's in none)
node .wow/scripts/status.ts <n> Ready --sprint "Week 45"   # into a sprint: Ready and the sprint
node .wow/scripts/status.ts <n> Ready --no-sprint          # out of a sprint: Ready, in none
```

It adds an issue not on the Project yet, and moves Status only forward: a move back is skipped and
said, unless the issue leaves a sprint, and Done is refused. An issue the plan holds still in Backlog
or No Status is named by `plan.ts` with the command that sets it Ready (`sprint`, The sprint's issue).

## Its workflows and Insights

Its built-in workflows (`project.ts` lists them):

- **Auto-add to project: one for each repository on the Project,** named
  `Auto-add to project: <repo>` (`Auto-add to project: example/events`), its filter
  `is:issue is:open` in place of GitHub's example, which adds only bugs, and pull requests. GitHub's
  API shows neither its filter nor its repository, so `setup-github.ts` matches it by its name only,
  and names each repository on the Project without one, or with one that's off. One still under
  GitHub's own name, `Auto-add to project`, is named to be renamed for its repository (the pencil
  beside its name in the workflow's page), even on a Project with one repository: renamed, not
  copied, so no copy takes a place the plan limits. Whether the filter works isn't told by a name:
  the setup counts its own repository's open issues that aren't on the Project, and names them.
- **A repository that joins an existing Project** adds its own Auto-add. GitHub adds no issue that's
  already open when a workflow is turned on, so its open issues are added by hand, as the setup names
  them.
- **The plan limits them:** a Project may have one Auto-add on GitHub Free, five on Pro and Team, and
  twenty on Enterprise Cloud (GitHub's documentation, Adding items automatically, read on
  30 December 2026). Past them, a repository's issues are added by `status.ts`, which adds an issue
  the Project lacks as it sets its Status, or by a person in the Project's page.
- **Item added to project → Backlog**, **Item closed → Done** and **Pull request merged → Done**.
- **Item reopened → In progress,** set for issues only, since only issues are on the Project.

`setup-github.ts` names each that's off, or that GitHub's API can't read yet, since it reads one only
once it's been set up in the page.
**Auto-archive items stays off:** Insights doesn't count archived items, so archiving would take
closed issues out of the chart below, and the Roadmap's filter already drops what closed over two
weeks ago. GitHub's API can't turn a workflow off; it's done on the workflow's page
(digib/wow-core#167), and `setup-github.ts` warns where it's on. And its
**Insights**: a chart of issues closed per sprint, filtered
`-label:sprint`: what closed, never a cap on the next plan (`sprint`, Planning 3), since a sprint of
small or moved-over issues isn't a pace. No estimates, story points or velocity, and no number per
person: the retro asks why when what closes changes. `Effort` stays unused (digib/wow#440): a plan misses for what's taken in or
blocked, not for its issues' size, which the split catches before planning. A sprint longer than
a week where planning's judgement stops holding, or retros finding issues missed for their size,
reopens that decision.

## The sprint

**A milestone is a stage, a sprint a week or two of it.** An issue has one milestone, so a milestone per sprint
would lose what stage it belongs to. The Project's `Sprint` field holds the sprint an issue is planned
for, set at the sprint's planning and nowhere else, unless the team puts an issue in this sprint, which
taking it is: set In progress or In review with no sprint, `status.ts` gives it the current one and
says so, since the sprint's view would otherwise show none of it (digib/wow-core#223). One already in a sprint
keeps it; one in a later sprint is named, and moves only once the product owner agrees. An issue
carries both: "Beta, Week 45", or "1.0.0, Sprint 12"; one with no sprint isn't this sprint's. It's
set with Ready, by its title, in one step (`status.ts <n> Ready --sprint "<title>"`, above). The
field is the Project's one field of the type GitHub calls iteration, named `Sprint`, the one word
wow has for it (digib/wow-core#134). The scripts find it by its type, so they work before a Project
renames its field; the views don't, since their filters name it (`sprint:@current`, `no:sprint`),
and a filter naming a field the Project lacks shows the wrong issues: `no:sprint` lists every item,
under the page's warning of an invalid value, and read by API `sprint:@current` finds nothing, with
no warning. So where the field has another name, `setup-github.ts` makes and compares no
view that filters by it, and it and `plan.ts` say so, with the flag that renames it
(`setup-github.ts <owner>/<repo> --rename-sprint-field`): the name alone changes, the sprints and
each issue's stay, a Roadmap's dates and an Insights chart follow, and each view whose filter
still names the old word is listed, to rewrite in the Project's page. A Project with two such
fields is refused by `status.ts` and `plan.ts` alike, since which is the sprint can't be told;
taking an issue there sets its Status alone, and says so.

**The sprint alone,** its Status left as it is, is `sprint.ts`'s: an issue the plan takes in
before its session has checked it's ready, or one moved between sprints once the product owner agrees.

```bash
node .wow/scripts/sprint.ts <n> "Week 45"   # into that sprint, by its title
node .wow/scripts/sprint.ts <n> --current   # into the one holding today
node .wow/scripts/sprint.ts <n> --none      # out of its sprint
node .wow/scripts/sprint.ts --add           # the Project's next four sprints; --add 6 for six
```

A title the field lacks is refused, listing those it has, as is `--current` where no sprint holds
today.

**Sprints are added by `sprint.ts --add`,** before a planning needs them (`sprint`'s
`preparing.md`), never by a session's own call to GitHub: `updateProjectV2Field` replaces the field's
whole list, so a sprint that isn't sent back with its `id`, a completed one too, is made again or
dropped, and its issues lose their sprint. The script sends every one back with its id, says what
each held before it writes, and afterwards checks every sprint by its id and every item to be in
the same one, the archived ones too, failing with each that isn't (digib/wow-core#15).

- **The new ones follow the field, not `WOW.md`:** after its last sprint, with that one's length,
  since a Project's repositories share the one field. A `WOW.md` whose sprint length differs is said.
- **Their titles follow the last one's:** `Week <n>` by ISO week for a week's sprint (some years have a
  Week 53), `Sprint <n>` by the next number. A last title of neither kind is refused, and its
  sprints are added in the Project's settings.
- **Where no sprint holds today,** the sprint holding it comes first: before a new Project's first
  one, which starts on the next first day, or after a field that lapsed, whose weeks nobody planned
  aren't made. A break left between two sprints stays, and so does a new Project's first numbered
  sprint: none is numbered before `Sprint 1`, so the days before it are added in the Project's
  settings, as the script says.
