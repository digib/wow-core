---
name: session
description: How a session works one GitHub issue from start to handoff - which model each step needs (the most capable for readiness and decisions, one switch to a cheaper one after Starting, the review round as a subagent on the most capable), subagents and their models, the check's output kept out of the conversation, the sprint's issue at the start and end (the day's check-in drafted, the plan's next item proposed, and ticked where the plan is a checklist), reading the issue, its comments and its epic, its dependencies and others' work in the same area, what the checkout already holds (uncommitted, unpushed, running), taking the issue by assigning it and branching, asking the people who own a decision, building test first, checking the work, reviewing the diff (correctness, security, performance, consistency, simplicity), the pull request, and the handoff comment that leaves the issue ready for the next session. Use at the start of a session given an issue ("work on #12", "continue GH-15"), before proposing a PR, and when finishing or handing off.
---

# A session on an issue

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`repo`, `project`, `sprint`, `check`, `ci`, `languages`, `roles`) and replaces
the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A
difference found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

One issue per session. The issue, not the conversation, carries the work between sessions: its
checklist, its comments and the code. A new session needs only "work on #12". If this session already
worked on another issue, say so and suggest starting a fresh one: a long session costs more for every
message it adds.

**An epic grouped at grooming is the one issue** (`sprint`'s `preparing.md`, step 2: its sub-issues
share a cause, or change one file whose every change reaches others): one branch and one PR closing
them, the shared fix first, each sub-issue shown done by its own test or criteria. What grows past a
session is split off (Building).

## The model and the context

Judgement comes first and last: the Definition of Ready and the questions that are someone's call
(Starting 3, 7 and 8), and the review round of the diff (Finishing 2). The work between them is mostly
mechanical, and a cheaper model does it as well as the most capable one, for less. This is what "Spend
no more than the work needs" (`principles`) means in a session. The models are named by what they're for:
the **most capable** model the tool offers, and a **cheaper** one. In Claude Code today they're `opus`
and `sonnet`, as `/model` lists them; the names change.

- **The session starts on the most capable model,** since readiness and the decisions come first. An
  agent can't switch its own model, so one started on a cheaper model says so in its first message:
  switching now, while the conversation is short, costs little.
- **One switch, to the cheaper model, at the end of Starting** (Starting 10). It's the only switch:
  each model keeps its own prompt cache, so after a switch the new model reads the whole conversation
  again at the full price, and that costs least while the conversation is short.
- **Judgement after that needs no switch:** it goes to the person who owns it or to a subagent
  (Building; Finishing 2). A subagent's model is set when it's started (the Agent tool's `model` in
  Claude Code), since it otherwise inherits the session's: the most capable for judgement, a cheaper
  one for a search. A subagent this skill names is the person's request to start it (`AGENTS.md`).
- **The check's output stays out of the conversation:** it's judged by its exit code, and only its
  failures are read in (`testing` skill, Judging a check), since every later message pays for what the
  conversation holds.

## Starting

**The sprint's issue first,** the newest open one labelled `sprint` (`sprint` skill), where there is one:

- **The day's check-in,** when the person has none there today: drafted as `sprint`'s Check-in
  says.
- **No issue given:** the plan's first open item no one else has taken (assigned for its work, not
  for a `needs:` label) is proposed, saying
  why any earlier one is skipped (taken, waiting on something, named for someone else), and the
  session starts once they confirm. With a Project, `sprint`'s `plan.ts` lists it.
  The plan and its order stay `sprint`'s.

1. Read the issue, its comments and its epic:

   ```bash
   gh issue view <n>
   gh issue view <n> --comments
   gh issue view <n> --json parent --jq .parent.number
   ```

   On a companion (labelled `needs: wow`), `node .wow/scripts/companions.ts` says whether the wow issues it links
   are done: closed as completed only, never as not planned, which goes to the product owner.

   **What it meets:** what it depends on (the blocked-by `gh issue view` lists, what the assessment
   named) is closed, or
   it's a blocker to say rather than a start; and open PRs and issues someone else is assigned that
   touch the same area or files are named to the person, so two people don't change the same thing.
2. A previous session's handoff comment is where to continue from; ticked items are done.
3. **Check it meets the Definition of Ready** (or `WOW.md`'s own, which the team changes at a retro):
   - **The problem is clear:** who has it and why it matters, in the product owner's words.
   - **The result is testable:** what someone will see or be able to do when it's done, as acceptance
     criteria.
   - **A page it adds or changes names its patterns:** the project's shared components and patterns
     it uses, or the new one it designs first (`design` skill, Designing before building).
   - **The technical lead has assessed it:** it fits a sprint, or it's split into issues that do (under
     an epic), and what it depends on is written on it.
   - **The decisions it needs are made,** written on it; or it's an analysis issue, whose result is
     those decisions.
   - **Nothing outside the team blocks it:** access, data, another unit's answer.
   - **It has a type, a Priority and a milestone, and no `needs:` label is left.** A Priority missing
     is asked for with one proposed and why (`issues`, Types and fields), never asked bare.

   What's missing is a question, not a guess, asked in the session first of the
   person whose call it is (who holds the role: `WOW.md`'s `roles`), with options and a recommendation
   (a draft assessment to confirm or correct, a decision to make); their answer goes on the issue and
   its label comes off. What they can't answer now stays a question on the issue, with the `needs:`
   label of whose answer it waits on, and that person assigned (`issues`, Labels).
4. **Look at what the checkout already holds,** before branching, and name each finding to the person
   in the first message: `git status`, commits not pushed on any branch
   (`git log --branches --not --remotes --oneline`), and what's running from the checkout that
   `WOW.md` names (a dev server, a long run). In a checkout's first session, `node .wow/scripts/doctor.ts`
   says whether the machine has what wow's scripts and hooks need, and what to do for each that's missing.
   - **Uncommitted changes that aren't this issue's** stay as they are and out of its commits (a switch
     carries them onto the new branch); stashed only when asked.
   - **Unpushed commits on another branch,** with their issue: never pushed, rebased or dropped without
     asking.
   - **Something running:** nothing that would disturb it (a restart, an install, switching the branch
     it runs from, the branching here included) without asking.
5. **Take it and branch:** assign the person (`gh issue edit <n> --add-assignee <login>`), which is
   how an issue is taken from the sprint's plan, asking first when someone else has it for its work; and
   branch from `main` as the `git` skill says:
   `git switch main && git pull && git switch -c GH-<n>-short-description`; an analysis branches
   only once it changes a file (`analysis`).
6. Read the code the issue names before planning: a second use of something it has is shared, not
   copied (`principles` skill).
7. **Before building something that keeps data or adds a role,** weigh what it costs once it runs
   (`principles` skill), and offer a simpler model first where it needs a queue of flags, reviews
   or disputes (`ownership` skill). Before something that adds or changes an
   interface others call (an endpoint, a webhook), a part, a job or an outside service, or chooses a
   framework, a database, a host or a provider, read the project's architecture skill, where it has one, and say on the issue
   where it fits and what it changes there.
8. **Questions that are someone else's call** (architecture, removing functionality, choosing between
   valid approaches, anything the product owner decides) go to the person holding that role
   (`roles`), each with options, trade-offs and a recommendation, and once for the set a round
   (Building) offered in one line, not for step 3's confirmations. Write the answers on the issue as they come, not at the end:
   update its description and checklist, and comment what changed and whether the scope grew. Who
   decided is named as `@login`, with the role and the date (`issues`, Naming people).
9. A preference or lesson stated on the way goes into the skill or doc of its area, in this branch:
   the project's own, or `WOW.md` where it changes a default. A decision that outlives the issue stays
   on it, the issue being the record (`principles`), and what it changes (a skill, a setting, the
   code) names the issue where a reader would ask why.
10. **Tell the person to switch to the cheaper model,** in one line, once the issue is ready and its
    questions are answered or on the issue: "Starting is done: switch to the cheaper model now
    (`/model` in Claude Code); the review round will run as a subagent on the most capable one." Skipped
    when the session is already on the cheaper model, or on an analysis (`analysis`).

## Building

- Test first where practical, in the order the `testing` skill gives (Writing tests). Verify, don't
  assume: nothing is called working until a test or a real check shows it, judged by its exit code (`testing` skill, and `<project>-testing` where `WOW.md` names
  one). Fix root causes; never change an assertion to make a failure go away.
- One change per commit, its message saying only what its diff holds (`git`).
- **A hard design question goes on the issue,** with options, trade-offs and a recommendation, to the
  person who owns the decision (Starting 8). A technical one (which approach holds) is a round.
  Neither needs a switch of the session's model.
- **A round is one reading by a reader who didn't write the work,** a subagent on the most capable
  model: a review round of a diff (Finishing 2), or an analysis round of options before they're
  decided, which a second opinion is (`analysis`, round.md). It never gets the conversation, nor the
  session's recommendation before its own findings are back. One round; another only when the work's
  logic, constraints or options changed after it read them. A finding the session doesn't accept goes
  to the decider with both readings. One is offered on a bug's cause before its fix where it's inferred,
  not reproduced, or the fix touches money, stored data or concurrency.
- **A subagent takes a bounded question:** a search, a lookup, a round. A reading that's the result
  runs in the session or as its own analysis issue, where the person steers it (`analysis`).
- **Scope that grows is split off:** record the state on the issue, propose the rest as another issue,
  searched for first (`issues`, Issues), and finish what was planned.
- **Feedback the person brings from a conversation** (what a customer, a user or someone who may buy
  said to them) becomes an issue as the `ux` skill says (Hearing from people): drafted by the
  session, opened once the person agrees; on this issue only where it's about its work.
- **A rule or a skill about to be written is asked where it goes first** (`documentation` skill, A
  rule's home): wow's skill, a technology's, the project's own, or a difference in `WOW.md`.
- **Watch for what's wow's:** a synced file that fails the session (wrong, unclear, a case missing, a
  synced script crashing, or worked around); a rule the session needed that no skill says and that holds
  nothing of the project (no names, paths or stack details); a project's file repeating or contradicting
  a synced rule; a difference being written into `WOW.md` that isn't only this project's. Each is
  raised with the person when it's seen, with a draft of wow's issue in general words and of its
  companion here labelled `needs: wow` (`sprint`, The retro, For whom first), each searched for
  first, in the repository `node .wow/scripts/lesson.ts <file>...` names and here (`issues`,
  Issues), opened once they agree and never without asking, not left for the retro. Until wow's change merges, the rule waits in
  the project's own skill (`adoption`, 3. Sync). Finishing's **Look back** catches what wasn't raised
  as it was seen.

## Finishing

1. **The issue's whole result is in place,** as the Definition of Done asks (or `WOW.md`'s own, which
   the team changes at a retro). The issue is done when its PR is merged (an analysis with no diff:
   `analysis`) and:
   - **The acceptance criteria are met,** shown by tests where practical and checked by hand where not.
   - **Tests are written or updated** for what changed, the stale ones among them; all of them pass.
   - **The docs say what changed:** its user story and journeys where the project keeps them (`ux`
     skill), user-facing help, the architecture, the skills.
   - **The issue's checklist is ticked;** what can't be done yet is left unticked with why, and moved to
     the issue that unblocks it, or to a new one, linked.
   - **It was reviewed by someone other than its author,** after this session's review round (step 2),
     and what they found is fixed or answered.
   - **It's on the test environment,** where the sprint's review shows it; where there's none, the real check
     `WOW.md` names has run, changing nothing (`testing` skill, Where there's no test environment), and
     the PR says what it showed.
2. **Review the diff against `main`** before proposing the PR, a review round (Building). It's given the issue, its acceptance criteria, the diff (`git diff main...HEAD`) and the list
   below with the skills it names, and the long session stays on the cheaper model. It looks for:
   - **Correctness, always:** logic errors, missed cases (empty lists, another user's row), wrong units,
     races between two requests, code that doesn't do what its name says.
   - **Security, when it touches access, input or an outside service:** the `security` skill's review,
     and privacy's below where it holds personal data.
   - **Privacy, when it keeps, shows or sends** personal data: the `privacy` skill's checklist, and
     security's above for the access checks that guard it.
   - **Performance, when it adds** a query, a page, a dependency or a client script: one query rather
     than one per row; what runs on every request.
   - **Architecture, when it adds or changes an interface others call, a part, a job or an outside
     service:** the
     layers kept, no rule of the product left in a page or a form's action, and
     the project's architecture skill with its diagrams in step.
   - **Legal statements, when it states or relies on law,** in code, a message, a doc or a skill: each
     with its source, read in this session or said to be carried over, including a sentence stating
     law with no section.
   - **Consistency, when it adds or changes a page:** the `design` skill's Finishing a change, each
     piece that recurs the project's shared component or pattern, not the page's own.
   - **Simplicity, always:** code repeating what exists, dead code, more layers than one use needs,
     a second way to do the same thing, in the code or in what people are offered (`principles`); a
     flow told in prose that a diagram would show (`documentation`, Diagrams).

   Its findings come back to the session, which fixes each one that holds, as commits of their own,
   asks the person about one that's their call, and gives one that doesn't hold a line in the PR.
3. **Look back** over the whole session for what's wow's, beyond what Building's **Watch for what's
   wow's** already raised: a workaround, a limit hit, a refusal (a tool's, the sandbox's, a hook's), a
   step of a skill skipped or done differently, a question no skill answered, a correction from the
   person. An open issue that has the finding is searched for first, in the repository `lesson.ts` names and here
   (`issues`, Issues). Each is then proposed to the person, with its why, as one of: a wow issue,
   as Building says; "seen again" commented on the issue that has it, opening as
   `handoff-comment.md` gives it so a grooming can count them, with how many sessions have hit it
   (the issue's such comments, and this one) and its Priority kept, or a raise asked of the product
   owner with one recommended: never set by the session, and not asked where the issue waits on a
   decision rather than on work (digib/wow#296); or dropped. The person agrees
   before anything is opened, commented or dropped, and before "nothing for wow" is written (digib/wow#294).
   The PR's **Review** *Way of working* line and the handoff's **Found** come from it, or say "nothing".

   **It stays open until the session ends.** What a later step meets (steps 4 to 7) is raised when
   it's seen, proposed the same way, and recorded where the record is still open: the PR's *Way of working* line
   while the PR is open (its body edited once it's opened), the handoff's **Found** before it's
   posted, a short comment under the handoff after that (`handoff-comment.md`). Said only in the
   conversation, it reaches neither the next session nor the retro.
4. Once the person asks (commits, pushes and PRs only when asked): commit, run `WOW.md`'s `check` by
   `node .wow/scripts/check.ts`, which records it passed (the gate refuses a PR before it,
   `git`), push with `-u` (where a sandbox refuses writing the upstream to `.git/config`,
   `git branch -u origin/<branch>` runs outside it, or the editor offers to publish a branch already
   pushed), and open the PR with its body from `.github/pull_request_template.md`, saying what was run and
   seen, which reviews ran and what they found, and how to try it. The body is written to a file with
   the file tool and passed to `--body-file` by its literal path (`git`, Pull requests). Where
   `WOW.md` names `agents:`, the PR is the agents' account's: where `gh api user` names anyone else,
   stop and ask. The person who approves it reads every line before approving and merging it; without
   it, the person who opens it has, before asking for a review. The review asks the same questions
   either way (`principles`, whoever typed it).
5. **Leave a handoff comment** (`handoff-comment.md` beside this skill): done, decided, left, found, scope.
   What the start found in the checkout and is still there is named in it again, so it isn't forgotten
   across sessions. Tick the issue on its epic's checklist; give each issue opened in the session a type, a milestone only if
   it serves that milestone's goal (`issues`, Milestone), labels, an assignee only if someone starts it now, and the Priority the product owner gave, asked for with one
   proposed when they haven't (`node .wow/scripts/issue-field.ts <n> Priority <option>`, who decided and when on the issue,
   `issues`, Types and fields); this sprint's iteration only if the team put it in this sprint.
6. **Once the PR is merged,** delete its branch, locally and on GitHub (`git`, After the
   merge), in the same session that hears it's merged. The merge is checked by the command there,
   which fails unless the PR has merged, not taken from being told. Then, where the sprint's plan is a
   checklist, tick the issue there with its PR and any issue the session added beside it. What this step
   meets (a switch or a pull refused or half-applied) is the look back's (step 3): it's the first time
   the checkout changes after the handoff.
7. Suggest a fresh session for the next issue, naming the plan's next open item no one else has taken:
   "Next: #45; start a fresh session with 'work on #45'". With none left, the plan is done early
   (`sprint`, Grooming in between).
