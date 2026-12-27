# A review round

Beside `session`'s `SKILL.md`, read when starting its review round of a diff (Finishing 2). What
every round shares (who reads, what it isn't given, how many, where a disagreement goes) is the
skill's (Building, A round).

## Its brief

The reader, a subagent on the most capable model, is given the issue, its acceptance criteria, the
diff (`git diff main...HEAD`) and the list below with the skills it names. The long session stays on
the cheaper model.

## What it looks for

- **Correctness, always:** logic errors, missed cases (empty lists, another user's row), wrong units,
  races between two requests, code that doesn't do what its name says.
- **Security, when it touches access, input or an outside service:** the `security` skill's review,
  and privacy's below where it holds personal data.
- **Privacy, when it keeps, shows or sends** personal data: the `privacy` skill's checklist, and
  security's above for the access checks that guard it.
- **Performance, when it adds** a query, a page, a dependency or a client script: one query rather
  than one per row; what runs on every request.
- **Architecture, when it adds or changes an interface others call, a part, a job or an outside
  service:** the layers kept, no rule of the product left in a page or a form's action, and the
  project's architecture skill with its diagrams in step.
- **Legal statements, when it states or relies on law,** in code, a message, a doc or a skill: each
  with its source, read in this session or said to be carried over, including a sentence stating law
  with no section.
- **Consistency, when it adds or changes a page:** the `design` skill's Finishing a change, each piece
  that recurs the project's shared component or pattern, not the page's own.
- **Simplicity, always:** code repeating what exists, dead code, more layers than one use needs, a
  second way to do the same thing, in the code or in what people are offered (`principles`); a flow
  told in prose that a diagram would show (`documentation`, Diagrams).
