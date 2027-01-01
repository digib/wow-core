---
name: analysis
description: Analysis issues, research and decisions before building - a question that ends in decisions, worked on the most capable model, its constraints confirmed first, each reading a comment with its sources, the options read by an independent analysis round (a second opinion) before the decider sees them, asked once the decider has read them, and finished without a diff. Use when asked to analyse, compare options, research, or work an issue from the analysis form.
---

# An analysis

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-analysis` skill** holds what's only that project's: the sources its
analyses read, who decides what. `WOW.md` names it (Additions); read it beside this one. It never
repeats what this one says.

This skill is how an analysis issue (`issues` skill) is worked. One is known by its form's sections
(Question, Who decides, Findings, Decisions), not by a type. It says only where an analysis leaves the
`session` skill, which it reads for the rest: the sprint's issue, taking the issue, the look back and
the handoff. A choice hard to reverse is weighed against the quality requirements the project's
architecture skill gives, where it has one. The
examples are made up (an event search, its organizers and venues).

## The model and the readers

- **It stays on the most capable model** from start to finish: its work is judgement throughout, so
  `session`'s switch at the end of Starting is skipped. A mechanical step (a search, a fetch) goes to
  a subagent on a cheaper model.
- **A reading that's the result,** its sources and how they're weighed being what the decider needs,
  is read in the session, where the person sees and steers it, or as its own session on its own issue:
  a subagent's summary hides which sources it read. A subagent takes only a bounded question
  (`session`, Building), briefed with its scope ([reading.md](reading.md), when briefing one).
- **What a decision rests on is checked at its source** in the session before it's decided. A
  subagent's reading is carried over until then, and the findings say which is which.

## The steps

1. **Take it, without a branch.** Assigned as `session` says; a branch is made only when a file first
   changes. A change to a skill or a doc the analysis implies, a lesson raised on the way among them,
   goes on the follow-up that builds it; where nothing follows, the analysis branches and finishes as
   `session` says.
2. **What it takes as given, first.** Before any options are compared, the issue lists what the
   analysis assumes: how much time there is, what's live, what may be reworked, what it may cost. Each
   asks what is ("the search is live", "until the first organizers sign up"), which the decider answers
   without the findings; one that needs the findings is an option. The decider confirms or drops each,
   recorded with who and when; a dropped one becomes an option of its own (what it would take), never
   counted against another. While the decider hasn't answered, the readings go ahead with each marked
   unconfirmed, and no options are compared.
3. **Each reading is a comment, posted as it returns,** with its sources ([reading.md](reading.md),
   when posting one). The findings link
   the readings rather than repeating them. What the issue's readers can't open (another repository,
   a private document) is linked, not quoted (a private repository's issue isn't cited from a
   public one at all: `issues`, Citing issues); a reading wholly about it goes on an issue there.
4. **The options are drafted off the issue,** with a recommendation: the next step's reader reads the
   issue, and mustn't see the recommendation before its own findings.
5. **An analysis round, always, before the decider sees the result:** `session`'s round, its reader
   briefed as [round.md](round.md) says (when starting one). Its report is posted as a reading.
6. **Put to the decider on the issue,** in plain words, each question standing on its own: what the
   thing is, why it's a question, the options with what each changes for people and what it costs, the
   recommendation, what the round changed and where the two readings disagree. The findings are the
   evidence beside it, not required reading.
7. **Asked once they've read it.** The decider is told it's there, and asked after. An answer given
   before that is a first answer: noted, never recorded as a decision, and nothing is opened or changed
   from it. This is the exception to `session`'s "write the answers on the issue as they come".
8. **Each decision is recorded** in the description, with who decided (named as `issues` says), the
   role, the day, that they'd read it, and that a round ran and what it changed.
9. **The follow-ups are opened once the decider agrees,** each searched for first, typed, with its
   Priority and in order under its epic, as a sub-issue (`issues`, Issues). One in another repository
   is opened there, linked from the decisions and from its epic's Decisions, since GitHub's sub-issues
   don't cross owners; its Priority is that repository's product owner's.

## Finishing

**With no diff, an analysis is done when** its decisions are in its description as step 8 says, its
follow-ups are opened and linked, its acceptance criteria are ticked, and its findings link the
readings. That stands in for "merged" in `session`'s Definition of Done, whose checklist item holds;
the round of step 5 and the decider's reading stand in for its review, and its tests and test
environment don't apply. Committing, the PR and deleting the branch are skipped. The look back and the handoff hold: the handoff is the one closing comment, naming the
follow-ups. The session closes the issue as completed once the decider agrees; "decided to change
nothing" is completed too. The sprint's plan is ticked where it's a checklist, with the follow-ups
in place of a PR.

**Waiting for the decider.** Where the session ends before the decider has read it, the handoff's
**Left** names the decisions and whose each is, and the decider is assigned with the `needs:` label of
their role (`issues`, Labels). A later session records the decisions, opens the follow-ups and closes.
