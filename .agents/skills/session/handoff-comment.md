# Handoff comment

Left on the issue when a session, a day or a person's work on it ends, so the next one starts from
here without asking. The comment is the block below, its placeholders filled in; the fields of an
issue opened in the session are at this file's end:

```markdown
## Handoff (YYYY-MM-DD)

**Done:** what was finished, with the PR or commits (#{pr}); a review round's report posted on this
issue, linked, where no PR is open yet (`review.md`, Its report).

**Decided:** what was decided on the way, by whom (`@login`), and why; the description is updated to
match.

**Left:** the checklist's open items, in order, and anything to know before starting them; while the
PR is open, its approval and merge, by whom (`@login`).

**Found:** what belongs to another issue (linked, and commented there), or a new issue opened for it;
what the checkout still holds that isn't this issue's (uncommitted changes, unpushed commits, something
running); what's wow's from the session's look back (`SKILL.md`, Finishing 3, Look back), its issue
and the companion here, "seen again" on an issue, what was dropped and why, or "nothing for wow",
each as the person agreed it.

**Scope:** unchanged | grew by … | shrank by …
```

What the session meets for wow once this comment is posted (after the merge, most often) goes in a
short comment under it (`SKILL.md`, Finishing 3):

```markdown
**Found after the handoff (YYYY-MM-DD):** what was met and at which step; its wow issue and the
companion here, "seen again" on an issue, or dropped and why.
```

"Seen again", on the open issue that already has the finding (`SKILL.md`, Finishing 3), opens with
these words, so a grooming counts the comments and not every mention of the phrase (`sprint`'s
`preparing.md`, step 2). Its issues are cited as `issues` says (Citing issues), the session's own
included:

```markdown
**Seen again in #{issue}'s session (YYYY-MM-DD):** what was hit and what it cost (a workaround, a
lost record, a blocked step). Sessions that have hit it: N. Priority: keep, or a raise to … asked of
`@login`, with why; or "waits on a decision".
```

## An issue opened in the session

Give each issue opened in the session a type, a milestone only if
it serves that milestone's goal, otherwise none for the grooming to place (`issues`, Milestone), labels, an assignee only if someone starts it now, and the Priority the product owner gave, asked for with one
proposed when they haven't (`node .wow/scripts/issue-field.ts <n> Priority <option>`, who decided and when on the issue,
`issues`, Types and fields); this sprint only if the team put it there.
