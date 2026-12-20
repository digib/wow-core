---
name: countries
description: Building a product that serves several countries - each setting from the country of the party it describes (a place's time zone and map, a seller's currency and calendar day, the reader's legal text), never the page address's, the language's or the server's; a country the product doesn't serve refused, never read as another; one list of countries with a stage before serving; what every country must have told apart from what's optional by the type check; money stored as integers in minor units, a day as YYYY-MM-DD, a moment in its party's time zone; rates and rules that change carrying the day they take effect; each national source with its licence and attribution; a page's country from its content, never from where the reader is; and the checklist for adding a country, its legal sources included. No country's facts, which are its place's. Use when storing money, a day or a moment, choosing a time zone, currency or map, adding a rate or a rule that changes, reading a national source, or adding a country.
---

# Countries

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-countries` skill** holds what's only that project's: its countries'
list and where it's kept, what each of its countries does its own way that no place's skill holds
yet, and the places in its code that still assume its first country. `WOW.md` names it (Additions);
read it beside this one. It never repeats what this one says.

**The rules, not a country's facts.** This skill holds how a product serving several countries is
built, and no one country's facts. What's true of one place for any project there (its registers, its
address service, its map source, its legal sources) is that place's, in wow's `places/<code>/`, whose
skills a project gets by listing the place under `WOW.md`'s `places:` (the glossary's *place*). A
country is one kind of place; the EU is a place that isn't a country. The languages a page is written
in are the `languages` skill's; the policy for the reader's country, `privacy`'s. The examples are made
up (an event search, its organizers, venues and visitors, in Finland and Sweden).

## Each setting from its party's country

Each setting comes from the country of the party it describes, never the page address's, the
language's or the server's. Each view takes only its party's settings, from the countries' list:

| Whose country | Gives | For |
| --- | --- | --- |
| A place: a venue, an address, a point | its time zone, its map | an event's start, a venue's opening hours, its map |
| The seller: an organizer | its currency, the languages it writes in, its calendar day on its own clock | prices, its text, when sales close, reminders |
| The reader | its legal text, a phone number's default country code, where search starts | the policy, forms, search |

- **Rows carry their place's country,** so a venue across a border shows its times on its own clock,
  and its organizer's sales close on the organizer's.
- **A place carries its own time zone** (an IANA name, `Europe/Helsinki`), taken from its country only
  where the country has one zone.
- **A country the product doesn't serve is refused,** never read as another: a form's schema refuses
  it, an import stops at the row, an address with it answers 404, and reading a party's settings for
  it throws an error of its own. It's looked up as the list's own key, never with `in`, and tested
  with a code not served, a lower-case one, an empty one and `toString`.
- **No default country read in its place:** where the product has a default (the first country, for
  a new form), a lint rule refuses importing it outside the few files allowed, its message saying to
  read the country from its party. A default hides a wrong answer until a party in another country
  meets it.
- **Tests add a second country on another clock,** so a time read on the wrong one fails.

## The countries' list

- **One list,** read by the code and the tests alike: each country's code (ISO 3166-1 alpha-2), its
  name's message, currency, time zones, the languages its people write in (each one the product has,
  `languages` skill) and its map, each entry typed as one country's settings so none lacks one. Its
  codes are a type (`CountryCode`), as the languages' list's are (`languages` skill, Messages).
- **A country as a fact isn't a served one:** a product's origin or a buyer's nationality can be any
  country, validated against ISO 3166-1 (a library's list, never a pattern alone); a served country is
  one in the product's list.
- **A stage before serving:** a country being added is in the list as not yet served, offered outside
  production only, so it's tried with real settings before anyone can choose it; a test says which
  countries each environment serves.
- **What every country must have is told apart from what's optional by the type check:** a required
  setting is a map typed by country, so a country without it fails the check; an optional one is a
  partial map, and the code says what happens without it (the feature isn't offered there).
- **What one country does its own way** (a payment reference, an address service, a phone number's
  format, its registers, its map source) is a row of that map, its facts from the country's place
  where it has a skill for them, and from the project's own skill until it does.

## Money, days and moments

- **Money is stored as an integer in minor units** (cents), with its currency beside it; formatted
  only for display (`languages` skill). A currency's minor units come from
  `new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits`
  (CLDR's, which differ from ISO 4217's for a few currencies), used alike by storing, formatting and
  reading back; rounded to what's paid in cash, where the country rounds.
- **Quantities likewise,** as integers in their smallest unit (grams).
- **A day without a time** (an event's date) is stored as `YYYY-MM-DD` and written the same in every time
  zone, never as a moment at midnight that turns into the day before.
- **A moment is stored as an instant** and written in the time zone of the party it describes, never
  the server's or the browser's.

## Rates and rules that change

- **Each carries the day it takes effect:** a tax rate, a fee, a limit set by law is a row with its
  country and its first day, never a constant overwritten. A sale reads the rate of its own day, so a
  past receipt shows what was charged then.
- **Known ahead:** a change announced for a later day is added on the day it's known, with that day.
- **Tests cross the day,** with one case before it and one on it.

## National sources

- **Each one with its licence and attribution:** a register, map data, a list of public holidays.
  The licence is read before the source is used, and the attribution is shown where its terms say
  (beside a map, on an about page).
- **Named in its place's skill** where a place has one, with where it's published and how a program
  reads it; the project's own skill names only what it uses and its key.

## A page's country

- **The country is the content's:** a venue's page carries its venue's country, a seller's its
  seller's, never one taken from where the reader is (an IP address, the browser's region).
- **A reader chooses where a choice is needed** (where search starts), remembered as their own choice,
  never guessed again over it.

## Adding a country

```mermaid
stateDiagram-v2
  [*] --> not_served: listed
  not_served --> not_served: tried outside production
  not_served --> served: steps done
```

1. **Its entry in the countries' list,** not yet served: code, currency, time zones, the languages
   its people write in (any missing one added first, `languages` skill, Adding a language) and its map.
2. **Its required settings,** each a row of the maps typed by country, so the check fails until it
   has them; its optional ones, or what's left off there.
3. **Its place:** listed under `WOW.md`'s `places:` where wow has it, and what it does its own way
   taken from there; what no place holds yet goes in the project's own skill, and wow's issue is
   proposed for it (`documentation` skill, A rule's home).
4. **Its legal sources:** the law its rules rest on (its rates, what must be shown, what's kept and
   how long), cited as the `documentation` skill says (Principles); its legal text in its languages
   (`privacy` skill, The privacy policy).
5. **People choosing it:** where the country is a hidden default, it becomes a choice. Wherever a
   country is read, check that the party's own reaches it.
6. **Places that assume the first country** (a phone read without a country code, search starting
   there, legal text, a border crossed), listed in the project's own skill so this step finds them.
7. **Another currency,** where it brings one: its minor units and rounding (Money, days and moments).
8. **Seed data and tests** for a party in it, its times on its own clock; then it's served.
