# The accessibility record

One file, `docs/accessibility.md`, with its line in the docs' index. Copy what's below the line and
fill in the day a person's first pass is due: the check refuses the record until it's there. The
headings, the two lines in bold and the tables' columns stay as they are: `check-accessibility.ts`
and the worked check read them.

A filled-in row of each table, made up:

| Table | A row |
| --- | --- |
| Readings | `2026-11-30`, `person`, `@mari (quality assurance)`, the browser and the screen reader by name and version, `Buying a ticket, in English and Estonian`, `The date on an event's card is too faint (#41)` |
| Known failures | `contrast`, `/en/events`, `the filter dialog open`, `.card > .date`, `#41`, `The brand's grey is 3.9:1; a new token waits on the designer`, `The date is on the event's own page, at 7:1` |
| Rules off for one page | `field-name`, `/en/programme`, `#43`, `The rows get new ids on every load, so no element can be listed` |

---

```markdown
# Accessibility

**Aims at:** WCAG 2.2, level AA  
**A person's first pass is due:** YYYY-MM-DD

Checked against the level by the project's check at every change, read by an agent at each change to
a journey's pages, and by a person with a screen reader at each milestone's end. Nothing here says
the site conforms.

## Readings

<!-- One row a reading, the newest last. Reader is agent or person. With: for a person, the browser
     and the screen reader. Found: "nothing", or each finding with its issue. -->

| Day | Reader | Who | With | Journeys | Found |
| --- | --- | --- | --- | --- | --- |

## Known failures

<!-- One row a failure the check finds and the branch can't fix: the rule as the scanner names it,
     the page by its path, the revealed state it shows in as the test names it (empty for the page as
     loaded), the element as the scanner reports it. The check fails on one not listed here, and on
     one listed that's gone. -->

| Rule | Page | State | Element | Issue | Why | Alternative |
| --- | --- | --- | --- | --- | --- | --- |

## Rules off for one page

<!-- Only where the markup changes at every load, so no element can be listed. One page a row, by
     its path; never a whole site. -->

| Rule | Page | Issue | Why |
| --- | --- | --- | --- |

## Reporting a barrier

How a person tells the team a page doesn't work for them, and how soon they're answered.
```
