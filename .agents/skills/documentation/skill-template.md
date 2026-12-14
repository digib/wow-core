# A project's own skill

What's only the project's in an area wow or the stack has a skill for: its own skill beside it, in
`.agents/skills/{project}-{area}/` (`event-search-testing` beside `testing`), named in `WOW.md`'s
Additions (`documentation` skill, A rule's home, 3). Copy what's below the line into its `SKILL.md`,
`{project}`, `{area}` and `{Area}` (the area capitalised, for the heading) filled in, and replace each
line in braces. As copied it meets the Agent Skills specification's limits (`documentation` skill,
Skills), and `check-skills.ts` keeps it within them as it grows.

**An area only the product has** (A rule's home, 4) starts from the same lines, changed in three
places:

- **Its name** is the area's, plain, with no `{project}-` before it (`ticket-pricing`), and one
  neither wow nor the stack uses: the sync refuses two skills of one name.
- **Its description** says what the area is in the product, with no "beside wow's".
- **Its opening** says whose it is, in place of "Beside wow's": "**Only {project}'s:** {why no other
  product has this area}. `WOW.md`'s Additions names this skill."

Its line in Additions says the same why; where it can't, the skill is a candidate for wow or the
stack.

**Laid out as the specification reads a skill,** the most important first:

- **`description`** is all an agent has before choosing the skill: what it covers and when to use
  it, in the words a task brings.
- **`SKILL.md`** holds what every task in the area needs, and is read whole each time.
- **`references/`** holds detail only some tasks need, one thing a file, named for it;
  **`assets/`** templates and data; **`scripts/`** what's run. Each is linked from `SKILL.md` by its
  path from the skill's folder, one level deep, with when to read it: a file `SKILL.md` doesn't
  link is never read.

The front matter takes only the specification's fields; `name` and `description` are the two it
needs.

---

```markdown
---
name: {project}-{area}
description: What's only {project}'s in {area} - {its parts, in the words a task brings (its files, commands, tables, services)}. Use beside wow's {area} skill when {the tasks it's for}.
---

# {Area} in {project}

**Beside wow's `{area}` skill:** read with it; this one never repeats it. It holds only what's
{project}'s: {its parts}. A rule of wow's that {project} does differently is a difference in `WOW.md`,
not here. `WOW.md`'s Additions names this skill.

## {One of its parts}

{What it is here and how to use it: the real commands, paths and names, as the code has them.}

{Only where some tasks need more than this file holds, a line for each file, and the file in
`references/`: "For {what it holds}, read `references/{name}.md` when {the task}."}
```
