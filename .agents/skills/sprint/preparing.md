# Preparing the planning

Beside `sprint`'s `SKILL.md`, which says who prepares the planning and when. This file holds its
steps and their commands, read when preparing the sprint's planning: an agent does most of it from these
steps, and the technical lead checks it.

1. **Last sprint,** once its retro is written: the retro, then this step, then the planning. The rest
   of preparing may start earlier; this step is completed after the retro (digib/wow-core#188).
   Read from the record, never asked of people (`principles`, What the record shows, nobody reports):

   - **What closed and what didn't,** each with why (blocked, grew, bumped), from the Project's
     sprint: its items whose `Sprint` is last sprint's (`issues`'s `project.md` on reading it).
   - **The last sprint's issue:** its review's new issues and its retro's actions, each listed for
     the planning as a candidate with its owner, the actions first, and written under the new
     sprint's issue's Last sprint, on its Carried in line. `sprint-issue.ts` names it while it's
     open, and whichever of its Review and Retro is still empty; once it's closed,
     `gh issue list --label sprint --state closed --limit 3 --json number,title,closedAt` finds it
     (with `-R <owner>/<name>` where a sibling holds it). A first sprint has none: its Last sprint
     says so.

   **The coming sprint** is on the Project before the planning sets it: where the field has
   none for it, `node .wow/scripts/sprint.ts --add` adds the next four, keeping those there and
   their issues. Never a step left to do by hand in the Project's settings, nor a session's own call
   to GitHub (`issues`'s `project.md`, The sprint, says why).
   An issue's sprint alone, its Status left as it is, is `sprint.ts <n> "<title>"`; with Ready,
   `status.ts` (`SKILL.md`, Planning 4).
2. **Grooming**, fixing what's plain bookkeeping and commenting on each issue changed. Where the
   product's repositories plan on one Project, each command below runs once for each repository
   `node .wow/scripts/repos.ts` prints: `gh issue list` with `-R <owner>/<name>`, `gh api` with it in
   place of `<owner>/<repo>`, and `priorities.ts` (Priorities, below) from that repository's clone. It
   fails naming a clone it can't read, which is cloned or fetched before grooming goes on:

   ```bash
   gh issue list --state open --limit 300 --json number,title,labels,milestone,assignees
   gh api repos/<owner>/<repo>/issues/<epic>/sub_issues --jq '.[] | "#\(.number) \(.state) \(.title)"'
   gh issue list --search 'no:milestone -label:"milestone: none" -label:"milestone: no goal yet" -label:sprint -label:epic' --state open --limit 1000
   gh issue list --label 'milestone: no goal yet' --state open --limit 1000
   ```

   **The milestones,** read once for all the repositories on the Project by `node .wow/scripts/milestones.ts`
   (digib/wow-core#246): each stage's open and closed counts in each and summed, GitHub's search across
   them, and what differs between them (a stage a repository has no milestone for, a title in other
   letter case, open in one and closed in another, a description or a due date). Each is fixed in the
   repository that differs, the description from the goal the sponsor agreed; the script never changes one.

   **Every open issue placed,** where the project has milestones: the first of the last two searches
   lists those not placed yet, and the product owner puts each in the milestone whose goal it serves,
   or labels it `milestone: none` or `milestone: no goal yet` (`issues`, Milestone). The second lists
   the new work that ships, which no open goal fits, for the sponsor when it grows.

   Look for: an epic with a Priority, a milestone or a sprint, which its sub-issues carry instead
   (`issues`, Issues); issues with no label or type (a Priority
   missing is the last paragraph's, Priorities);
   an issue in a milestone its description doesn't fit (upkeep aside, which goes into the current
   one: `issues`, Milestone); duplicates; an issue too big for a sprint, or
   half done (split it); an issue missing a `team:` label for a role it needs beyond the developer
   (`team: designer` on one changing the interface), from the roles `WOW.md`'s `roles` lists only,
   proposed by whoever grooms and confirmed by the technical lead. An issue for what grooming finds is searched for before it's opened
   (`issues`, Issues): an epic or issue that already plans the work takes it. Moving work between milestones, splitting, dropping or closing is the team's
   call: list it for the planning, with a recommendation. A milestone created or work moved since the
   last grooming is already a comment on the sprint's issue it was decided in (`SKILL.md`, The sprint's
   issue); one that isn't is added there, linking where it was decided.

   **Seen again:** the issues sessions ran into again since the last grooming, counted from their
   comments' opening (`session`'s `handoff-comment.md`) by `priorities.ts` (Priorities, below), on
   the open issues of every repository of the project's owner and of `wow:`'s: a lesson for wow is
   hit in the projects that sync it, so a companion's count goes to the wow issue its `Waits on:` line
   names, and each issue's total says the repositories it was seen in. A comment edited since counts
   again. Each one is listed with how many sessions hit it and what each hit cost (a workaround,
   a lost record, a blocked step), and its Priority proposed, kept or raised, with why: the product
   owner decides, in the Priorities table below. One that waits on a decision, not on work, is said as
   that and not proposed for a raise. No label: the comments are the record (digib/wow#296).

   **Issues that share a cause:** open issues with one suspected cause, one piece of code or one kind
   of failure ("seen again" comments and `technical-debt` issues are the usual signs), or changing one
   file whose every change reaches others (a default others sync, an interface others call), are
   proposed as a group: a parent issue without the `epic` label, what its members share, and whether
   together they fit one session, which works it as one issue (`session`). Grouped when each is small
   and the shared part would otherwise be built, or taken by the others, more than once; issues that
   only share an area stay one per session. The technical lead confirms the fit and the product owner
   gives the parent its Priority, as for any issue (digib/wow#326). The parent goes into the sprint;
   its sub-issues stay out of the sprint and of Ready: one already there goes back with
   `node .wow/scripts/status.ts <n> Backlog --no-sprint`, the command `plan.ts` names for any it
   finds in the sprint (digib/wow-core#151).

   **What people said,** where the product hears from them (`ux` skill): the help and feedback that
   came in since the last grooming, its patterns drafted as issues in the words people used, each
   linking the requests it came from, for the product owner to accept or drop. What the team heard
   in a conversation is an issue the day it's heard (`ux` skill, Hearing from people): whoever grooms
   asks the team what they heard since the last grooming and lists each with its issue and whether
   its person has been answered; one with no issue yet is drafted for the person who heard it.

   **Security advisories:** `pnpm audit` (or Dependabot's alerts where `WOW.md` names them), each new
   one added to the open issue whose fix closes it, or an issue of its own, with the Priority
   `security`'s table recommends (Dependencies), asked for at once;
   then the open ones (`label:area:security is:open`). One with no Priority, a lower one than the
   table's, or waiting longer than its level allows goes first in what's listed for the planning, with
   the table's recommendation; one with no fix yet is checked for whether a fix is out.

   **Skills near their limit:** `node .agents/skills/documentation/check-skills.ts --near`, in each
   repository's clone, lists its own skills over 90 % of the size a skill may have (`documentation`,
   Skills). Each has an issue to split it, searched for first and opened where there's none. A project
   isn't shown wow's skills: theirs are wow's to split.

   **Priorities:** last, so what the rest found is in it: every Priority waiting for the product
   owner, read from the same sources at every planning, since the last one, so two preparations of
   one planning propose the same:

   - the handoffs and decisions on issues, with their **Found** lines and what they propose to the
     product owner;
   - comments naming a Priority that isn't set;
   - the Seen again counts and the audit's advisories, above;
   - every open issue with no Priority, oldest first, as many at each planning as `WOW.md`'s
     `sprint:` `priorities:` says, 10 by default, so a planning keeps its length and the issues with
     none are all decided in a known number of sprints. Epics and the sprint's issues have none
     (`issues`, Milestone).

   GitHub's part of it, `<date>` the last planning's, from midnight UTC (it only reads, and fails
   naming each repository it couldn't read; a search shows only what the account can):

   ```bash
   node .agents/skills/sprint/priorities.ts --since <date>
   ```

   What's proposed reaches the product owner as one table, on the sprint's issue, its why a line
   from the issue's own record:

   | Issue | Priority now | Proposed | Why |
   | --- | --- | --- | --- |
   | #42 | none | `Medium` | Asked for by a user of the event search (its description); nothing waits on it |
   | #57 | `Medium` | `High` | Three sessions hit it since the last planning, each a workaround (its Seen again comments) |

   The product owner answers it row by row, at the planning or on the sprint's issue. Each answer is
   set, `node .wow/scripts/issue-field.ts <n> Priority <option>`, and recorded on its issue as
   ``**Priority `<option>`** (YYYY-MM-DD): set by @<login> (<role>), at <where>.``, where being the
   planning or the sprint's issue, and "raised from" or "as proposed" said where it is. An `Urgent`
   among them goes into the current sprint that day, as [Grooming in between](SKILL.md#grooming-in-between)
   says, not into the next plan.
3. **Candidates:** the Project's Ready view by Priority and in the product owner's order, and the top
   of the Backlog for refinement, with what has no Priority yet (`no:field.priority`). Where the order
   looks wrong (a bug below new work, an issue others wait on far down, too many `High`), recommend;
   the product owner reorders. What each grooming in between brought in, and what left for it.

   **How much fits** (`SKILL.md`, Planning 3) is drafted here for the technical lead to judge, from
   the issues, never from how many closed:

   - **Each candidate, from the top, with what it takes of a person and of whom,** as a phrase on
     its line: a decision still to make, a review that needs every line read or a short one, a check
     by hand (a browser, a phone, production). Where agents build, an issue costs a person's
     attention, not the time to write it.
   - **The person who fills up first sets the cut:** most often whoever decides and reviews, not
     whoever builds. The plan ends where that person's days in the sprint are spoken for, earlier
     when they're away.
   - **Room for what's taken in, as the record shows it:** the share of the last few sprints' closed
     issues that weren't in their plans, read from the sprints' issues. It can be half the sprint.
   - **The cut checked against last sprint by reading, not counting:** which of its closed issues
     took someone's attention and which went through on their own. The plan holds about as many of
     the first kind.

   The phrases are for the people planning: not a size, not added up, not kept in a field
   (`issues`'s `project.md`, on `Effort`). The same few words on every line, sprint after
   sprint, is the sign to bring that decision back to a retro.
4. **Open decisions:** issues labelled `needs: product owner`, `needs: designer` or `needs: sponsor`,
   with since when;
   one not assigned to the role's person (`roles`) is assigned.
5. **Draft assessments** for `needs: assessment` issues near the top of the Backlog: whether it fits a
   sprint (or how it splits), what it depends on, what's unclear, as a comment headed
   "Assessment (draft)", and the label `assessed: agent`. Never remove `needs: assessment` or move an
   issue to Ready: the technical lead confirms at refinement.
6. **wow's defaults:** `node scripts/sync.ts <project> --check` from a clone of wow (the repository `WOW.md`'s `wow:` names); a project
   behind has its sync proposed (the health line, below) and done in a branch of its own, under the issue or epic that already plans the sync where
   the search finds one (`issues`, Issues), a copy edited in the project is moved to `WOW.md`. A skill
   `--check` shows as `new` (none of its files synced there yet) is weighed before it's synced: the
   agent proposes take or skip with why, from what the repository shows
   (`adoption` skill, 1. Weigh), and the team decides; one not taken goes under `skip` with its line in `WOW.md`'s
   Skills not taken. `--check` also prints what wow merged since
   the last sync, each change with its `Projects:` lines; `--asks` prints only those lines, as tasks
   under each PR and the version it was released in (`--asks --json` for a script), to paste into the
   sync's PR. An action stays a task there, and a check of whether a lesson held moves to the sprint's
   issue, under its retro, with wow's issue. Then the companion issues still waiting on wow (wow's
   session usually takes the label off when its PR merges, `issues`, Labels), each with the wow
   issues its body says it waits on (`<wow>#<n>` or its URL, `<wow>` being `WOW.md`'s `wow:`), their state and what follows:

   ```bash
   node .wow/scripts/companions.ts
   ```

   Every wow issue it links closed as completed: the label removed, with a comment, and the issue put
   forward as a candidate. One closed otherwise (not planned, a duplicate): to the product owner, to
   drop or rework. One still open: it waits. One with no link: the link added, from its source. One
   read from every link, having no `Waits on:` line: the line added, with only what it waits on
   ([references/lessons-for-wow.md](references/lessons-for-wow.md)). One whose line names no issue
   of wow's repository: the issue it waits on there put on that line. The
   command only reads; the label and the comment are the agent's.

   **The health line,** one on each sprint's issue, so the trend shows from sprint to sprint: wow's
   releases since the project's last sync, the companions waiting, and the oldest one's age. Where
   wow released since the last sync, the sync is proposed as a candidate for the sprint, with
   `--asks`'s tasks, and competes with the project's issues like any other (digib/wow#341).
7. All of it on the sprint's issue, which is pinned when it's opened (`gh issue pin <n>`), so it's
   found above the issue list, and the last one unpinned when its retro is written and it's closed, or
   at the latest here (`gh issue unpin <n>`). GitHub pins three issues, and both sprints' hold a
   place until then: a pin refused for a full list is said, and no other issue is unpinned without asking
   (digib/wow#321).
