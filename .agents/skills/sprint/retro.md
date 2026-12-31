# Preparing the retro

Beside `sprint`'s `SKILL.md`, which holds the retro's meeting and where its lessons go. This
file holds what's prepared before it: the record, the checks a sync brought, and the rules said twice.

## The record

Prepare what the record shows: the last retros' actions (`label:retro`, closed since the last one),
done or not, and whether the done ones worked (a rule that didn't is put forward to drop); then, from
the sprint's issue's daily check-ins (what was blocked, and how long) and the sprint's closed issues and
PRs: "found on the way" and handoff
comments, PRs' **Review** sections, PRs that needed a second round of a person's review, bugs that came back, checks that
refused something, flaky tests. And the Project's Insights' chart of what closed per sprint (`issues`,
`project.md`): where it changed, the retro asks why (what was taken in, what was blocked); it's
never a pace or a cap on the next plan. The issues sessions ran into again, from the grooming's list
(`preparing.md`, step 2, Seen again), are the cases for "a pattern seen twice". For each epic grouped
for a shared cause: whether it closed in fewer sessions than its parts would have. And the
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
