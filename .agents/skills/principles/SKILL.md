---
name: principles
description: The principles every change follows, before the other skills say how - how the team works (the issue and the repository as the record, never one computer or session, what the record shows nobody reports, the sprint as the rhythm, the order the product owner's, small finished pieces, lessons into rules, verifying, a rule in a skill once, spending no more than the work needs (models, subagents, long output)), keeping it simple (KISS, YAGNI, no abstraction before a second use, reuse before writing, DRY in the code and in what people are offered, what a tool can find it finds, no lock-in), weighing what a feature costs once it runs (who keeps it right, what lands on admins, what the product answers for) before building it, and honest trade-offs over work already done. Use when planning an issue, choosing between approaches, adding an abstraction, a dependency, a provider, a role or an admin page, a second way to do something, or when a concept is doubted.
---

# Core principles

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-principles` skill** holds what's only that project's: whom it serves
first, the order its features come in. `WOW.md` names it (Additions); read it beside this one. It never
repeats what this one says.

The rest follows from the principles below: first how the team works, then how much to build. Who owns
each piece of data is the `ownership` skill's. The examples are made up (an event search, its
organizers, venues and tickets).

## How the team works

When a rule gets in the way, change the rule, in writing, rather than working around it. Each principle
names the skill that says how.

1. **The project's record: the issue and the repository.** Chats, meetings and sessions end, and a
   computer is one person's; the record outlasts them all. What the project needs (decisions, findings,
   sources, settings the work depends on, what's left) lives in the issue tracker and the repository,
   or a place `WOW.md` names, never only on one computer, in one session or in an agent's memory. An
   issue's description says the problem and the decision, its checklist what's left, its comments what
   changed and why; a decision made in a meeting is written on it the same day (`session`, `issues`).
   An agent's own memory, which wow turns off where it can, keeps nothing: what it would have saved is
   proposed for the repository or an issue (`documentation`, A rule's home). What stays local is what
   the project mayn't or needn't keep: secrets, personal data that isn't the project's, scratch output,
   personal tooling, and a source the project may use but mayn't publish, which the record cites by a
   description and the role that holds it (`documentation`, Where things go).
2. **What the record shows, nobody reports.** What a machine can read from the record (PRs merged,
   opened or waiting, issues closed, the plan's order) is read, never asked of people; people say what
   it can't know: what's stopping them, what they've decided, what they doubt. A meeting spent
   reporting what the record already shows is spent twice. The check-in in place of a standup, the
   planning's preparation and the retro's record are written this way (`sprint`).
3. **The sprint is the rhythm.** Work is chosen for one sprint at a time, in planning, and shown at its
   end, in the sprint's review. A milestone says which stage the work belongs to; the sprint says when
   (`sprint`).
4. **The order is the product owner's, the how is the team's.** The technical lead and the developers
   decide how and say what it costs; a choice between valid approaches goes to the person who owns it
   (`session`).
5. **Small, finished pieces.** An issue fits in a sprint, or it's split (`sprint`). Done means
   merged, tested and documented, not "mostly working on my machine" (`session`).
6. **Lessons become rules.** A mistake made twice becomes a rule in a skill and, where a machine can
   check it, a check that refuses it: rules only written down drift (`sprint`, its retro).
7. **Verify, don't assume.** A change is shown to work, and a failure is fixed at its root cause
   (`testing`).
8. **Simple first.** The simplest thing that meets the need, then more when it's needed; a process step
   no one needs is removed at the next retro. What it means for what's built: the rest of this skill.
9. **A rule lives in a skill, once.** People and agents follow the same rules, and agents read them as
   skills: every rule anyone follows is in a skill that projects get, said in one place and named from
   the others (`documentation`). An agent leaves the same record as a person (1). The person who
   commits or opens the PR answers for it, whoever typed it.
10. **Spend no more than the work needs.** Each step uses the cheapest tool that does it well: a
   cheaper model for mechanical work, the most capable one for judgement (readiness, decisions, design,
   review), with the session's model switched once at most, since after a switch the new model reads
   the whole conversation again, uncached; judgement after it on a subagent, a search on one on a
   cheaper model, and no subagent for what one command answers; a long output, a check's or a log's, read for what counts rather than whole, since
   what an agent's conversation holds is paid for again by every later message (`session`, The
   model and the context; `testing`, Judging a check).

A product that has to run for years with a small team should keep itself right: every feature that
needs someone to look after it is a cost paid every day after it ships. The rest of this skill says how
much to build.

## Keep it simple

The how of "Simple first":

- **YAGNI:** what the issue needs, not what it might one day. More comes when it's needed.
- **No abstraction before a second use,** and the second use refactors the first into a shared piece,
  in the same branch, rather than copying it.
- **Reuse before writing,** and remove what a decision made unnecessary in the same branch.
- **One way to each thing, including what people are offered.** A dialog that repeats a page (a
  shortcut with the page's defaults) shows less than the page, is a second thing to keep right and
  costs code of its own: link to the page.
- **What a tool can find, it finds:** the check fails on unused files, exports and dependencies, and a
  report of copied code is read at grooming. A second way to one thing that only a person sees is a
  review's to find (`session` skill, the review's simplicity).
- **No lock-in:** open standards first, a provider chosen by configuration rather than written into the
  code.

## Weigh what it costs once it runs

Before building something that keeps data or adds a role, answer at planning, not after the code:

- Who keeps it right, and how do they notice when it's wrong?
- What lands on admins, and how does that grow with every organizer, venue or ticket?
- What does the product answer for if it's wrong (a visitor sent to a cancelled event, personal data
  shown)?

If the answers point to a queue of reviews or disputes, offer a simpler model first, usually data with
an owner (`ownership` skill). Personal data costs more than other data: a basis, a period that
ends, people's rights and the policy (`privacy` skill), so it's kept only where the feature needs it.
The decision goes on the issue (`session` skill).

## Honest trade-offs over work already done

When a concept is doubted ("maybe this is overthought"), stop and lay out the options' benefits and
weaknesses with a recommendation, even if it discards work already done. Work already done is no reason
to keep a model that costs more every day it runs: a branch recut early is cheaper than a feature looked
after for years. The choice is the person's who owns it.
