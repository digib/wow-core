# Journeys

| Journey | Who | Tests |
| --- | --- | --- |
| [An event's week](#an-events-week) | an organizer's staff, visitors, background jobs | `events` |

## An event's week

An organizer's staff publish an event, visitors find it, and it closes once it's over.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | An organizer's staff | Publishes the event | `AC.1.1.1` |
| 2 | A visitor | Finds it by its date | `AC.2.1.1`, `AC.2.1.2` |
| 3 | Background jobs | Close it the night after (`tests/integration/close-events.test.ts`) | `AC.3.1.1` |

**Tests** (end-to-end, walking it): `tests/e2e/events.spec.ts`

### Try it: an event's week

From the `open` seed scenario.

1. As the organizer's staff, publish the event; it shows in the search.
2. In a private window, as a visitor, find it by its date.
