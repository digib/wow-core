# The Definition of Ready

Beside `session`'s `SKILL.md`, read when checking that an issue is ready before its work starts
(Starting 3). A project's own, in its `WOW.md`, stands in its place; the team changes it at a retro.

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
- **It has a type, a Priority and a milestone, `milestone: none` or
  `milestone: no goal yet`, and no `needs:` label is left.** A Priority missing is asked for with one proposed and why (`issues`, Types and fields),
  never asked bare; a milestone, with the one whose goal it serves proposed (`issues`, Milestone).

What's missing is a question, not a guess, asked in the session first of the
person whose call it is (who holds the role: `WOW.md`'s `roles`), with options and a recommendation
(a draft assessment to confirm or correct, a decision to make); their answer goes on the issue and
its label comes off. What they can't answer now stays a question on the issue, with the `needs:`
label of whose answer it waits on, and that person assigned (`issues`, Labels). Once it's ready,
its Status is Ready (`node .wow/scripts/status.ts <n> Ready`), where `WOW.md` names a `project:`, as
are the moves of `SKILL.md`'s later steps (`issues`, project.md).
