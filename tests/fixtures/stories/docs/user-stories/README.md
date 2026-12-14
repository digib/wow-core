# User stories

What the event search does today, by area.

## Roles

- **A visitor:** anyone looking for an event, signed in or not.
- **An organizer's staff:** runs its events.
- **A background job:** what runs on the clock.

## Stories

| Story | File | Journeys | Tests |
| --- | --- | --- | --- |
| 1: Publish an event | [events.md](events.md) | [An event's week](journeys.md#an-events-week) | `tests/e2e/events.spec.ts` |
| 2: Find an event by date | [search.md](search.md) | [An event's week](journeys.md#an-events-week) | `tests/e2e/events.spec.ts` |
| 3: Close past events | [events.md](events.md) | [An event's week](journeys.md#an-events-week) | `tests/integration/close-events.test.ts` |
