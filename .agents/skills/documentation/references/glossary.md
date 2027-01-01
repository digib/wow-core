# wow's glossary

Beside `documentation`'s `SKILL.md`, which links here from One word for one thing, as every core skill's opening does: wow's own words,
each once, as its skills use them. Read it when a skill uses a word it doesn't explain. These are the
words of the way of working, not of a product: a project's own are in its `docs/glossary.md`. Each
row gives the word, what it is, and the words not used for it or how it's told apart from its
neighbours. A skill named in backticks (`session`) is the skill of that name.

## wow and a project

| Term | What it is | Not, or told apart |
| --- | --- | --- |
| wow | The default way of working on GitHub: skills, templates and scripts, in one repository that projects sync from (`WOW.md`'s `wow:`) | |
| project | A repository that takes wow's defaults; its own settings and differences are in its `WOW.md` | The Project, GitHub's board ([The work](#the-work)) |
| `WOW.md` | The file at a project's root: its settings in the front matter, then its differences, the skills it doesn't take and its additions | |
| default | What wow offers every project: a skill, a template, a script, a setting's value. A project takes it as it is, or replaces it with a difference | A rule of the project's own |
| difference | A line in `WOW.md` naming a default (the skill and its heading), what the project does instead, and why | A synced file edited in the project, which the gate refuses |
| addition | A skill of the project's own, named with its line under `WOW.md`'s Additions | |
| skip | `WOW.md`'s list of the skills a project doesn't take and the synced files it keeps its own of; Skills not taken says why for each | |
| sync | `scripts/sync.ts`, run from a clone of wow, copying the defaults into a project; a project's sync is a branch and a PR. `--check` says what a sync would change, `--asks` what wow's changes since the last one ask | |
| synced file | A file the sync wrote, listed in the project's `.wow/version` with wow's commit; never edited in the project | "Synced copy" |
| ask | What a change to wow asks of the projects that sync it beyond taking the copy, one `Projects:` footer of its commit each; `sync.ts --asks` lists them | |
| the core | What wow-core publishes, of which a project receives the skills published first, the synced scripts, the templates | The synced scripts alone (`.wow/scripts/`) |
| hop | How a repository others take wow from takes the core: a merge of one of its tags, with its record, `.wow/core` (`adoption`'s `wow-repository.md`) | The sync, which copies wow into a project |
| module | A skill outside the core, which a project takes or skips, published when it's ready | A module of a product's code |
| `legal` | The skill for reading and citing, from their source, what a team must follow: acts and the regulations under them, a local government's regulations and decisions, an authority's guidance, standards, and an organisation's own governing documents. A project's own skill of it is `<project>-legal` | Legal advice; a sign that anything is complied with |
| stack | The technologies a project lists under `WOW.md`'s `stack:`, each with its skills in wow's `stack/<technology>/` | |
| place | Where a project works, listed under `WOW.md`'s `places:`: `eu`, or a country by its ISO 3166-1 alpha-2 code in lower case (`ee`). Its folder, wow's `places/<code>/`, holds what's true of that place for any project there, as skills named `<place>-<part>`. A union such as the EU is a set a country belongs to, listed only where it has sources of its own; what's below a country (a county, a municipality) is a row in the country's part | The `countries` skill, the rules for building a product that serves several countries, which holds no country's facts. A country is one kind of place; the EU is a place that isn't a country |
| `countries` | The skill holding the rules for building a product that serves several countries: each setting from its party's country, one list of countries, money, days and rates that change. A project's own skill of it is `<project>-countries` | A place, which holds one place's facts; `countries` holds no country's facts and points to `places/<code>/` |
| sector | The field an organisation works in (health, schools, transport), whose organisations can share rules: a concept, with no form in wow yet. How its rules grow is in `adoption`'s `wow-repository.md` | A place |
| the product's languages | The languages people use the product in, `WOW.md`'s `languages: ui` (`languages: docs en ui et en`); the first is the one a new message is written in first. Each is written natively where the team has someone who writes it well, else translated (`languages`) | The docs' language, `languages: docs`: the repository's docs, glossary and code's names. Not "i18n", which also takes in countries |
| the project's own skill | `<project>-<area>`: the project's facts beside wow's skill of that area, named under Additions | |
| companion | An issue in a project, labelled `needs: wow`, linking wow's issue for a lesson the project found; the label comes off once wow's change merges | "A `needs: wow` issue": the label is its mark, not its name |
| quality circle | How a lesson travels: a project's companion, wow's issue in general words, wow's change, the next sync, and its ask, answered at the project's retro | |

## The work

| Term | What it is | Not, or told apart |
| --- | --- | --- |
| issue | One piece of work, small enough for a sprint; its checklist and comments are the record between sessions | "Ticket" |
| epic | A goal bigger than a sprint, labelled `epic`: an issue whose sub-issues are its work, in the order GitHub's list keeps; in no sprint, with no Priority | A group |
| group | Issues sharing one cause, made at grooming: a parent issue without the `epic` label, worked as one issue, the parent in the sprint and its sub-issues out of it (`sprint`, Preparing the planning, step 2) | An epic |
| sub-issue | An issue under an epic or a group, as GitHub's sub-issues | |
| analysis | An issue whose result is decisions, not a diff (`analysis` skill) | |
| type | What kind of work an issue is: the organisation's issue types (Bug, Feature, Task) | A label |
| Priority | An issue field the product owner sets: Urgent, High, Medium, Low | |
| milestone | A stage of the product, with a goal: what has to be true when it closes, in one sentence in its description. It holds the work its goal needs and the upkeep done while it's current | A sprint |
| current milestone | The earlier of the two open milestones (by due date, else the first made): the stage the team works toward now, and where upkeep goes | The next milestone, whose goal is agreed but not yet worked |
| upkeep | Keeping what already ships working: a shipped feature's bug, upgrades, security fixes, what the product runs on. It goes into the current milestone (`issues`, Milestone) | How the repository is worked (`milestone: none`); new work (a goal's) |
| `milestone: none` | The label of an issue about how the repository is worked, serving no milestone; with no milestone and neither label, an issue isn't placed yet | A status |
| `milestone: no goal yet` | The label of new work that ships, which no open milestone's goal fits: the list the next milestones are proposed from | A status, a priority; upkeep |
| the Project | GitHub's board across issues, with its `Status` and `Sprint` fields and views | A project ([wow and a project](#wow-and-a-project)) |
| `needs:` label | That an issue waits on someone's answer (`needs: product owner`) or on wow's change (`needs: wow`); whoever it waits on is assigned | A status: status is the Project's `Status` |
| assessment | The technical lead's judgement that an issue fits a sprint (or its split) and what it depends on, on the issue | |
| Definition of Ready | What an issue meets before its work starts (`session`, Starting) | |
| Definition of Done | What an issue meets before it's closed (`session`, Finishing) | |
| outside service | A system the product calls that someone else runs (a payment service, a map) | "Provider", which is the company behind it |

## The sprint

| Term | What it is | Not, or told apart |
| --- | --- | --- |
| sprint | The project's cycle of work, one week from Monday by default (`WOW.md`'s `sprint:`): planning, check-ins, refinement, review and retro. The Project's `Sprint` field holds it. Its plan is the candidates in order, judged, not counted | "Iteration", GitHub's word for the field's type, kept only where its API is named. No story points, no velocity, no commitment beyond the plan; "week" is one length |
| the sprint's issue | One issue per sprint, labelled `sprint`, holding its plan, check-ins, review and retro | Work: it isn't one |
| planning | The sprint's first meeting, choosing its plan from the candidates | |
| grooming | Bookkeeping on the backlog before planning: labels, Priorities, milestones, groups (`sprint`, Preparing the planning, step 2); a grooming in between changes the plan mid-sprint when something sets it off | Refinement |
| refinement | The weekly meeting where the next sprint's candidates are brought to meet the Definition of Ready | Grooming |
| candidate | An issue proposed for the next sprint's plan, in order | |
| check-in | A comment on the sprint's issue each working day, in place of a daily standup: what happened since the last one, and what's stopping me | A commit |
| the sprint's review | The meeting at the sprint's end, showing what was done | A PR's review |
| retro | The meeting after the review: what the team changes in how it works | |
| lesson | Something a session or a retro learned about the work; it becomes a rule in a skill, a check, or a difference | An action |
| rule | What a skill says to do, one home each (`documentation`, A rule's home) | |
| action | A retro's to-do, with its owner, done before the next retro | A lesson |
| role | A part someone takes in the team: technical lead, developer, product owner, sponsor, quality assurance, designer. `WOW.md`'s `roles` names who; `team:` labels say a role takes part | A kind of user, the product's people (`role:` labels) |
| decider | The person whose call a question is, by their role | |

## A session

| Term | What it is | Not, or told apart |
| --- | --- | --- |
| session | One agent's conversation working one issue, from taking it to the handoff (`session` skill) | |
| handoff | The comment a session leaves on its issue: done, decided, left, found, scope | |
| checkout | The working copy on a machine, with its branches and uncommitted changes | A clone, the copy of a repository |
| clone | A copy of a repository on a machine, as in "a clone of wow" | |
| footer | A line at the end of a commit message, as Conventional Commits names it (`Projects:`, `BREAKING CHANGE:`) | "Trailer", only for what git or a tool appends (`Co-authored-by`) |
| agents' account | The organisation's own GitHub account the agents work as, named by `WOW.md`'s `agents:` | "Machine user", GitHub's name for it |
| round | One reading by a reader who didn't write the work: a subagent on the most capable model | |
| review round | A round reading a branch's commits before its PR; its report is a comment on the PR, which the PR's **Review** section links | A person's review |
| analysis round | A round reading a decision's options before they reach the decider: an analysis's, or a session's questions that are someone else's call | |
| second opinion | An analysis round a person asks for | |
| constraint | What an analysis takes as given, confirmed by the decider before options are compared | An option |
| review | A person reading a PR and approving it or asking for changes; that person is its reviewer, anyone but its author whom the project's review asks for, whatever their role, and merges it once approved (`git`, Review) | The sprint's review; a review round, whose reader isn't a reviewer |
| look back | A session's last pass over itself for what's wow's, before its handoff | The retro |

## Checks and refusals

| Term | What it is | Not, or told apart |
| --- | --- | --- |
| check | What `WOW.md`'s `check` runs before a PR (`pnpm run check`), through the runner `.wow/scripts/check.ts`, which records that it passed | A test, a hook, CI's checks |
| CI's checks | GitHub's status checks on a PR | The check |
| wow check | The CI's check running the check on every PR (`.github/workflows/wow-check.yml`), where `WOW.md` says `ci: on`, required by the default branch's ruleset | The check itself; a project's own workflow |
| git's hooks | What lefthook runs at a commit and a push (`lefthook.yml`): the commit's lint, message and skills' gates, and a push to `main` or one the check hasn't passed on refused | The gate |
| gate | `.wow/scripts/agent-gate.ts`, run by each coding agent's hooks before its commands and file edits, through its adapter: refusing a skipped hook, a PR without a passing check or a full body, an edited synced file | Git's hooks; a skill's gate. Not named after one agent |
| adapter | A coding agent's folder in wow, `coding-agents/<agent>/`, synced into `.wow/coding-agents/<agent>/` for each agent `WOW.md`'s `coding-agents:` names: how the gate reads its hooks' input, its settings and rules for a project, what doesn't hold under it | A stack's technology (`stack/`); a skill |
| a skill's gate | A skill's `gate.ts`, loaded by the check's runner and by the gate, refusing what that skill refuses at a commit, a branch or a body for GitHub | |
| deny rules | Paths and commands a coding agent's settings keep it out of, from its adapter (Claude Code's `.claude/settings.json`; Codex's command rules, `.codex/rules/wow.rules`) | The gate |
| real check | Where there's no test environment, a run against the real system that changes nothing, which the PR reports (`testing`) | The check |
| doctor | `.wow/scripts/doctor.ts`: what a machine lacks for wow's scripts and hooks, and what to do; it refuses nothing | A check |
