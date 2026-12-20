---
name: languages
description: The product's languages - each language written natively by someone who writes it well, translated only where the team has no such writer, messages kept in step by meaning; messages (no string in a page, every language's file checked against one shape, keys built from a value typed by what it can be, unused ones removed by a test), placeholders and plural forms by Intl.PluralRules, the product's name from one setting, every language from one list, shared words in a namespace, whole sentences; numbers, money and times written by the reader's locale; people's own text kept by language; addresses with each language under its code; and the checklist for adding a language. Use when adding or changing text people read, a message or its other languages, writing a price, number, date or time on a page, showing text people wrote, building a page's address by language, or adding a language.
---

# Languages

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`languages`) and replaces the rules it names. Where they disagree, `WOW.md`
wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into
this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-languages` skill** holds what's only that project's: which of its
languages are written natively and who writes each, its framework's routing, its message files and
functions, its formatters. `WOW.md` names it (Additions); read it beside this one. It never repeats
what this one says. A setting that comes from a party's country (a time zone, a currency, the legal
text a reader gets) is the `countries` skill's; looking at pages in each language, `ux`'s (Finishing a
change); a page's and a passage's language marked for screen readers, `accessibility`'s; the policy in
each language, `privacy`'s. The examples are made up (an event search, its organizers, venues and
visitors).

**The language follows the reader,** never their country: one Swedish page serves readers in Finland
and Sweden alike.

## Writing each language

- **Written natively first:** each language's messages are written by someone who writes that
  language well, in their own words, not translated from another language's sentence. A language is
  translated only where the team has no such writer, and it's rewritten natively once it has one. This
  rests on one product's result, where text written natively read better than translated text.
- **The project's own skill names them:** which languages are written natively, who writes each, and
  which are translated and from what.
- **The first language in `ui`** is the one a new message is written in first. It isn't the source the
  others are made from where they're written natively. The glossary's terms, like the code's names,
  are in the `docs` language, which may differ (`documentation` skill, One word for one thing).
- **Meaning stays in step:** a message whose meaning changes in one language is rewritten in every
  other language in the same change, each by its writer, in their own words; a translated one is
  translated again from the language the project's own skill names for it. The PR names the
  messages whose meaning changed, since the type check sees only keys. Tests and docs quoting the old
  wording change with it. A wording change that keeps the meaning stays in its own language.

## Messages

- **Never a string in a page:** every word people read, screen readers' texts and `alt` included, is a
  message in the language files, read by its key (`t('tickets.sold', { count })`).
- **Every language's file has one shape,** a type of its own that each language's file is typed as,
  so a missing or extra key fails the type check rather than a page. A message merges only once every
  language has it.
- **The same placeholders in every language,** checked by a test comparing each message's
  placeholders with the first language's: a native writer rewords freely, but never drops `{count}`.
- **A key built from a value takes the value's own type,** a union of what it can be:
  `` t(`events.status.${status}`) `` with `status: EventStatus`, so a value with no message fails the
  type check, not the page. A string from outside (an action's error, a query) is read against its list
  first, unknown as nothing; never cast into a key.
- **A message no code reads is removed** with what stopped reading it, found by a test: it sees a key
  the code names whole (`'tickets.sold'`) or a template starts (`` `events.status.${status}` ``). Keys
  are built those ways, never from parts joined with `+`, which no test can follow.
- **Placeholders** are `{name}`, a missing one an error. A number passed as a number is written as the
  language writes numbers; money and quantities are passed already formatted (below).
- **The product's name** is a placeholder filled from one setting, never written out, so renaming it is
  one line (a test checks every language). It takes no case ending: where a language declines names
  (Estonian, Finnish), the sentence keeps it in the nominative ("in the app {product}") rather than
  `{product}-is`. The product's addresses (its email, its URL) come from settings too.
- **Plural forms** are an object of `Intl.PluralRules` categories, `other` required:
  `{ one: '{count} ticket', other: '{count} tickets' }`, its key typed to need `count`. Each language
  has the categories it needs: English `one` and `other`, Russian or Polish `one`, `few` and `many`.
- **A count in a page's script** gets the forms from the server (a `data-*` attribute) and picks one with
  `new Intl.PluralRules(tag).select(n)`; never a message rendered with a fake count, which gives only
  `other`.
- **Every language from one list,** a constant whose codes are a type (`Locale`): code and tests
  covering the languages loop over it, never a list of codes of their own. Whatever is kept for each
  language (its messages, its name, a category's name) is a map typed by it
  (`Record<Locale, string>`), so a new language fails the type check until each one has it.
- **Words several features use** go in a namespace of their own (`comments.*`), not under the first
  feature's key; when a second feature needs a first one's words, they move there in the same change.
- **Whole sentences, not pieces:** word order differs between languages, so the variable part is a
  placeholder rather than fragments joined.

## Numbers, money and times

- **Formatters by the reader's locale,** one each, built on `Intl` (`NumberFormat`, `DateTimeFormat`):
  money (`4,50 €`, `€4.50`), quantities with their unit (a no-break space before it), a day, a moment, a
  range written with its day once (`Sat 13 Aug 19:10–19:30`). A page's script uses the same ones.
- **What they're given comes from elsewhere:** the amount and its currency, the day, and the time zone
  a moment is written in are stored and chosen as the `countries` skill says. A formatter never falls
  back to the server's or the browser's time zone.

## People's own text

- **Saved by language:** what people write (an event's name, its description) is kept as text by
  language (`{"en": "…", "fi": "…"}`), in the language they write in, the others kept, an empty one
  dropped.
- **Shown in the page's language,** else the writer's, else any it has; the lookup says which it found,
  so the page can mark its language (`accessibility` skill).
- **Never machine-translated on the way out,** unless the product says so: what isn't written in a
  language falls back.
- **A message to one reader** (an email, a notification) is in that reader's language: the one the
  account chose, set only by their own choice.

## Addresses

- **Each language under its code:** `/en/`, `/fi/`; a code the product doesn't have answers 404.
- **Built by functions, never written:** `localePath(locale, '/account')`, `eventPath(locale, event)`;
  one function takes the language off an address, for the language menu.
- **A thing's slug is in the page's language,** from its name there; how a thing's address is made
  and kept is the `ux` skill's (The interface for people).
- **Route words in one language** for all (`/fi/events/…`): translating them later means redirects.
- **An address without a language** (`/`, a short link) opens in the one last chosen (a cookie every
  page sets), then the account's, then the browser's, else the first in `ui`.

## Adding a language

Each step fails a check until it's done, where it can:

1. **Who writes it:** someone who writes it well, named in the project's own skill; or, where there's
   no one yet, which language it's translated from, named there too.
2. **Its code** in the languages' list, with its name and BCP 47 tag; the routing and the sitemap's
   alternates read them. It goes into `WOW.md`'s `languages: ui`.
3. **Its messages file,** typed as the shape: the type check fails until every message is there. Plural
   forms by the language's own categories.
4. **What else is kept by language:** names the product itself gives (categories, types), typed so each
   needs the new one; full-text search's stemmer for it, where the database has one.
5. **Tests:** the home page in it, and a browser asking for it opening it; the language menu lists it by
   itself.
6. **Its pages looked at** at a phone's width (`ux` skill), its longer words above all.
