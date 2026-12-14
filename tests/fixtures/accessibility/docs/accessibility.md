# Accessibility

**Aims at:** WCAG 2.2, level AA  
**A person's first pass is due:** 2027-03-01

Checked against the level by the project's check at every change, read by an agent at each change to
a journey's pages, and by a person with a screen reader at each milestone's end. Nothing here says
the site conforms.

## Readings

| Day | Reader | Who | With | Journeys | Found |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | person | @mari (quality assurance) | Firefox with NVDA | Buying a ticket, in English and Estonian | The date on an event's card is too faint (#41) |
| 2026-12-10 | agent | A coding agent | The journeys' snapshots and the scan's undecided items | Buying a ticket | Nothing new |

## Known failures

| Rule | Page | Element | Issue | Why | Alternative |
| --- | --- | --- | --- | --- | --- |
| `contrast` | `/en/events` | `.card > .date` | #41 | The brand's grey on white is 3.9:1; a new token waits on the designer | The date is in the event's own page, at 7:1 |
| `passage-language` | `/et/kontakt` | `footer a[lang\|=xx]` | <https://example.test/issues/42> | The footer comes from a shared template another team owns | The same link is in the page's menu |

## Rules off for one page

| Rule | Page | Issue | Why |
| --- | --- | --- | --- |
| `field-name` | `/en/programme` | #43 | The programme's rows get new ids on every load, so no element can be listed |

## Reporting a barrier

By the form at the foot of every page, which sends the page with the message; answered within five
working days.
