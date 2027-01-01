# A review round

Beside `session`'s `SKILL.md`, read when starting its review round of a branch (Finishing 2). What
every round shares (who reads, what it isn't given, how many, where a disagreement goes) is the
skill's (Building, A round).

## Before it reads

- **The work is committed** on its branch and not pushed, one change per commit (`git`, Commits), so
  the round reads what the PR will hold and its fixes show apart from it. Starting the round is the
  person's ask for these commits and for its fixes', as it is for the round itself; a push and the PR
  stay theirs to ask for.
- **The check has passed** (`node .wow/scripts/check.ts`): a round on work that fails it is spent
  for nothing.

## Its brief

The reader, a subagent on the most capable model, is given the issue, its acceptance criteria, the
diff of what's committed (`git diff main...HEAD`) and the list below with the skills it names. It's
asked for its findings, what it checked and found sound, and what it couldn't read. It changes nothing
in the checkout, its branch included: an earlier commit is read with `git show`, or run from a copy
(`git archive`) outside it. The long session
stays on the cheaper model.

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

## Its fixes

- **Each finding that holds is fixed in a commit of its own, its message naming the finding,** so the
  history shows what the review changed. A fix to an earlier commit's test or story is a new commit
  too.
- **A commit a round has read is never amended, squashed or rebased,** or what the round read is no
  longer there to compare. A branch behind `main` takes it by a merge (`git merge main`), once no round is left to
  read it: a later round's diff would hold what `main` brought.
- **The check runs again after the fixes:** its record is what the gate reads before the PR, and it
  has to cover what's pushed.

## Its report

Each round's report is a comment of its own on the PR, so the person approving sees what the round
covered and not only what was fixed. The session posts it once the PR is open, in the same step
(`gh pr comment <n> --body-file <file>`), as the account that opens the PR:

```markdown
**The review round (YYYY-MM-DD):** who read what (a subagent on the most capable model, the commits
`main..<sha>`, the issue), what it wasn't given, and what it couldn't read.

**Its findings**

1. **The finding, as it came.** **Fixed** in `<sha>`: what the fix does.
2. **Another.** **Not changed:** why.

**What it checked and found sound**

- Each thing, as it came.
```

The findings and what it checked and found sound are the reader's, as they came; what was done about
each finding is the session's. A round that found nothing still has its comment.

The PR's **Review** names the round on a line under **Correctness**, which every round reads, and
keeps a line for each finding under its label, so the body reads alone. The commits of the fixes are
named in the comment only. The line is in the body when the PR opens, saying what the round read, since
the PR body check refuses a label with nothing under it; its link is added once the comment has its
address (`gh pr edit <n> --body-file <file>`):

```markdown
- **Correctness:**
  - review round 1 read `main..<sha>`: [its report](<the comment's address>)
```

**Where the PR is already open** when the round runs, its report is posted once its fixes are
committed, and pushing them waits for the person's ask as any push does.

**Where the session ends before a PR is asked for,** the report is a comment on the issue, named in
the handoff's **Done**, and the PR's line links it there once it opens.

## Another round

Where the work changed enough after a round for another (the skill's Building, A round), the next
reader is given the issue, the report of the one before and only what changed since
(`git diff <sha>..HEAD`, from the last commit that one read). It posts a comment of its own, naming
the earlier one, and has its own line under **Correctness** (`review round 2 read <sha>..<sha>`), so
the PR shows how many rounds ran and what each found.
