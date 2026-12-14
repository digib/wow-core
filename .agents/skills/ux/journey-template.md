# A journey

A section of `docs/user-stories/journeys.md`, with its line in the table at the top. Copy what's below
the line, and replace:

- **the heading and its paragraph** with the journey's own, and its line in the table at the top; the
  stories' index links to it by the heading's anchor;
- **the steps,** each with its role from the stories' list and the criteria it shows, every criterion
  one a story has;
- **the tests** that walk it: each exists and tags at least one of the steps' criteria;
- **Try it** with the project's seed command and the steps by hand.

---

````markdown
| Journey | Who | Tests |
| --- | --- | --- |
| [An event's week](#an-events-week) | an organizer's staff, visitors, background jobs | `events`, `tickets` |

## An event's week

One paragraph: who does what, in which order, over how long.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | An organizer's staff | Publishes the event | `AC.3.1.1` |
| 2 | A visitor | Buys two tickets from its link | `AC.7.1.1`, `AC.7.1.3` |
| 3 | Background jobs | Close sales at the cutoff (`tests/integration/close-sales.test.ts`) | `AC.9.1.1` |

**Tests** (end-to-end, walking it): `tests/e2e/events.spec.ts`, `tests/e2e/tickets.spec.ts`

### Try it: an event's week

From the `open` seed scenario; what runs on the clock (step 3) is checked by its tests, not by hand.

1. Seed and sign in as yourself:

   ```bash
   <seed command> you@example.com --scenario open
   ```

2. As the organizer, publish the event at …; you see …
3. In a private window, as a visitor, …
````
