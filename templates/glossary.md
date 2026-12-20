# Glossary

<!-- Started by wow's scripts/sync.ts; the project's own from now on. The rule for keeping it is
     the documentation skill's (One word for one thing). Replace the made-up rows below with the
     product's. -->

One word for each thing the product has, used alike in issues, code, data, messages and docs. A new
concept is added here in the branch that introduces it; a rename changes this table and everything
using the word in the same change.

The terms are in the docs' language (`WOW.md`'s `languages: docs`), as the code's names are. Each
term's word in the product's languages is its message, under its key in the message files, written
first in the first language in `ui`, then in each other one by its own writer (`languages` skill),
every language holding every key: this table names the key rather than repeating the words, so a new language adds a message, not
a column.

The roles are listed once, at the top of the [stories' index](user-stories/README.md), not here: a
role is a kind of the product's users (`role:` labels). The team's roles, who builds it, are
`WOW.md`'s `roles` (`team:` labels).

| Term | What it is | In the code and data | Message | Not | Vocabulary |
| --- | --- | --- | --- | --- | --- |
| Event | Something an organizer holds at a venue, at a time, that visitors can buy tickets for | `event`, table `events` | `terms.event` | show, happening | [schema.org Event](https://schema.org/Event) |
| Organizer | The business or society that holds events and answers for them | `organizer`, table `organizers` | `terms.organizer` | host, promoter | [schema.org Organization](https://schema.org/Organization) |
| Venue | The place an event is held, its address from the address register | `venue`, table `venues` | `terms.venue` | location, place | [schema.org Place](https://schema.org/Place) |
| Ticket | A visitor's right to attend one event, bought or free | `ticket`, table `tickets` | `terms.ticket` | pass, booking | [schema.org Ticket](https://schema.org/Ticket) |
| Beta | The product's name, from its one setting | `PRODUCT_NAME` | | | |

The rows' words, in the message files of a product whose `WOW.md` gives its languages as `docs en` and
`ui et en de` (Estonian first, where a new message is written first). Where the files are and their format is
the project's; the keys are the table's:

```jsonc
// messages/et.json, written first, typed as the messages' shape
{ "terms": { "event": "üritus", "organizer": "korraldaja", "venue": "toimumiskoht", "ticket": "pilet" } }
```

```jsonc
// messages/de.json, written by its own writer, typed as the same shape
{ "terms": { "event": "Veranstaltung", "organizer": "Veranstalter", "venue": "Veranstaltungsort", "ticket": "Eintrittskarte" } }
```

A page reads the word by its key (`t('terms.event')`), never typing it, and a message that names an
event uses the same word as `terms.event` in its language.
