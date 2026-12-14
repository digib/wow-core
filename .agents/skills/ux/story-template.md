# A story's file

One file per area in `docs/user-stories/`, its stories numbered across the product. Copy what's below
the line, and replace:

- **`N`** with the story's number, the next one free across the product, in its heading and each
  criterion's code;
- **the title, the role and its situation, what and why,** the role one from the index's list;
- **the criteria,** each ticked only once a test's `@covers` tag names it (`testing` skill);
- **`area.md`** in the index's line with the file's name, and its **Journeys** with the journeys whose
  steps name the story's criteria.

---

```markdown
---
description: One line on what the stories in this file cover
---

# Area

What part of the product this covers and how it works today.

## Story N: Story title

**As a** [role from the index's list, then the situation]  
**I want to** [what]  
**So that** [why]

- [x] `AC.N.1.1` A specific, testable requirement, built and checked by a test
- [ ] `AC.N.1.2` A requirement no test checks yet
```

Its tests aren't listed here: they're the tests whose `@covers` tags name its criteria (`testing`
skill).

And its line in `docs/user-stories/README.md`, below the roles' list. The list keeps only the roles the
product's permissions tell apart, each on some journey's step: `check-stories.ts` refuses a role on
none, so a first story's index lists only the roles its first journey walks. Its **Journeys** link to
each journey whose steps name the story's criteria, by its heading's anchor.

```markdown
## Roles

- **A visitor:** anyone buying a ticket, signed in or not.
- **An organizer's owner:** changes its details and people.
- **An organizer's staff:** runs its events.
- **An admin:** runs the product.
- **Anyone:** what every page does.
- **A background job:** what runs on the clock.

## Stories

| Story | File | Journeys |
| --- | --- | --- |
| N: Story title | [area.md](area.md) | [An event's week](journeys.md#an-events-week) |
```
