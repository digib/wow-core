# The retro's preparation and its lessons

Beside `sprint`'s `SKILL.md`, which holds the retro's meeting. This file holds what's prepared before
it (the record, the checks a sync brought, and the rules said twice) and where its lessons go after it.

## The record

Prepare what the record shows: the last retros' actions (`label:retro`, closed since the last one),
done or not, and whether the done ones worked (a rule that didn't is put forward to drop); then, from
the sprint's issue's daily check-ins (what was blocked, and how long) and the sprint's closed issues and
PRs: "found on the way" and handoff
comments, PRs' **Review** sections, PRs that needed a second round of a person's review, bugs that came back, checks that
refused something, flaky tests. And the Project's Insights' chart of what closed per sprint (`issues`,
`project.md`): where it changed, the retro asks why (what was taken in, what was blocked); it's
never a pace or a cap on the next plan. The issues sessions ran into again, from the grooming's list
(`preparing.md`, step 2, Seen again), are the cases for "a pattern seen twice". For each group made for a shared cause: whether it closed in fewer sessions than its parts would have. And the
permission prompts that kept interrupting the coding agent's sessions, from the sessions' transcripts or the tool's own list of them,
are sorted into rules in the project's shared settings: what was always allowed is allowed, what was
refused is denied, and what leaves the machine (a push, a PR, a comment on an issue) keeps asking,
in any mode (digib/wow#340). Group what repeats; don't judge people. It's read from the record, so
the meeting starts from it (`principles`, What the record shows, nobody reports).

## The checks a sync brought

Each check a sync brought from wow (on the sprint's issue, under its retro): whether the change held
here, answered on wow's issue, linking this project's issue where there is one ("Held: the hook
refused two commits without an issue"). For an action this project took to wow: whether wow's
change merged, and what the other projects answered on wow's issue.

## Rules said twice

Before the retro: quality assurance (`roles`) compares the skills by meaning
from a clone of wow, `pnpm run skills:overlap ../<project> --since <commit>` (wow's own:
`pnpm run skills:overlap --since <commit>`), `<commit>` the one the last sprint's issue recorded; the first
time, without `--since`. Each pair is read and decided as the `documentation` skill's
`references/overlap.md` says. On the sprint's issue, under its Retro (its form asks for it): the numbers,
the decisions and the commit it ran at; on wow's in general words, on the project's for what it found
there. A change it decides in a project is an issue there, linked from the sprint's issue and labelled
`retro`.

## Where each lesson goes

Each lesson goes where it changes something someone or something reads next time: "we should be
more careful" changes nothing.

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
- **Each action** has an owner and is done before the next retro: an issue labelled `retro`, assigned to
  its owner, or a merged change, never only a line on the sprint's issue, which has no assignee, no
  state and no place on the Project. An open one comes to that planning as a candidate, listed first (`preparing.md`,
  step 1); the product owner orders it with the rest. The sprint's issue records it under its Retro,
  with its owner and a link to where it landed (the PR, the rule, the issue) (digib/wow-core#188).
- **What worked**, kept on the sprint's issue, so it isn't changed by accident.
- **The process itself:** a step no one needed, or one missing, goes into `WOW.md` as a difference.
  One that every project would want goes to wow, as **For whom first** says.

Never only on the sprint's issue, which no one reads next month.
