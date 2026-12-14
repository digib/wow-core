# Accessibility

**Aims at:** WCAG 2.2, level AA  
**A person's first pass is due:** 2099-12-31

A made-up site's record, which playwright-accessibility's test scans against.

## Readings

| Day | Reader | Who | With | Journeys | Found |
| --- | --- | --- | --- | --- | --- |

## Known failures

| Rule | Page | State | Element | Issue | Why | Alternative |
| --- | --- | --- | --- | --- | --- | --- |
| `image-alt` | `/listed.html` | | `img` | #1 | The poster's text waits on the organizer | The event's name is the page's heading |
| `image-alt` | `/gone.html` | | `img` | #2 | The poster's text waits on the organizer | The event's name is the page's heading |
| `image-alt` | `/menu-known.html` | the menu open | `img` | #4 | The menu's poster waits on the organizer | The menu's links name each event |
| `image-alt` | `/menu-gone.html` | the menu open | `img` | #5 | The menu's poster waits on the organizer | The menu's links name each event |

## Rules off for one page

| Rule | Page | Issue | Why |
| --- | --- | --- | --- |
| `image-alt` | `/off.html` | #3 | The rows get new markup on every load, so no element can be listed |

## Reporting a barrier

By the feedback link on every page, answered within two working days.
