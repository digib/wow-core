---
name: ownership
description: Data ownership, who owns and answers for each piece of data and so who may change it - a party's own records edited only by its people, facts an outside source answers for imported read only, data a source already keeps reused rather than collected again (one master, its id kept, a copy only as a cache, asking people once; for Estonia's state registers the Public Information Act's core data, põhiandmed), what's shared across owners worked out when it's read rather than curated, a shared thing claimed explicitly by the party that answers for it, the warning sign of a design needing flags, moderation or an admin queue, and forms that offer only choices their user can answer. Use when designing a data model, a table, an import, a role or permissions, a form's fields and options, a catalogue or list shared across users, or when a design starts needing flags, reviews, moderation or an admin queue.
---

# Data ownership

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

Shared data no one answers for needs someone to keep it right forever: usually an admin, reviewing
flags. Data with an owner keeps itself right. Whether a feature is worth that cost at all is the
`principles` skill's; how the data is stored is the project's database skill's; what of it is
personal data, why and how long it's kept, and what people may ask for, the `privacy` skill's. The
examples are made up (an event search, its organizers, venues and tickets).

## Every record has an owner

Each record is kept by whoever knows it, and only they change it:

- **A party's own records:** an organizer's events and ticket prices are its people's to edit; a
  visitor's saved searches are the visitor's.
- **Facts an outside source answers for are imported, read only:** a business register's companies, an
  address register's addresses, a transport authority's stops. Their source is the truth; the product
  doesn't retype or correct them (Reuse what's there).
- **What's shared across owners is worked out when it's read,** never a catalogue the product curates:
  the same venue across organizers' events by an address's source id, an outside id or distance.
- **A party that answers for a shared thing claims it explicitly** (a venue's own staff take over its
  page), and then it's theirs, not the product's.

## Reuse what's there

Data another source already keeps and answers for is taken from it, never collected or typed in again:
one master, and the product refers to it.

- **Look for the source first:** before a table or a form field, ask who already keeps this (a
  register, an outside service, another of the product's own tables). An address comes from the address
  register, a company's name from the business register, not from a field the organizer fills in.
- **A new table or field is named from the glossary,** a standard vocabulary's term first where one
  fits, and a new concept gets its row there in the same branch (`documentation` skill, One word for
  one thing).
- **Ask people once:** what a person or a source has already given isn't asked again (the EU's
  once-only principle). A form prefills from the source and asks only what's missing.
- **The source's id is kept** with what's taken from it, so it's updated from the source and joined to
  others by the same id, rather than matched by name.
- **A copy is a cache, not a second master:** kept only where reading the source each time can't work
  (speed, availability, terms), refreshed from it, and never edited here.
- **For Estonia's state registers it's law:** a register's core data (põhiandmed), unique to it and
  arising from its holder's public tasks, is what any other state register processing the same data
  must use (Public Information Act, AvTS § 43⁶ lg 1 and 2; [Sources](#sources)).
  That's one state's case of the rule, which holds as good practice everywhere; whether another
  state's own act requires it is the project's to find and cite in its own skill.

## The warning sign

A design that needs flags, proposals, objections, moderation or an admin queue to keep shared data
right. Step back and look for an owner instead. A shared list of venues, with a flag for "closed" that
admins review, becomes each organizer's own venues, grouped by address when read, with addresses
imported from the register.

## Offer only choices people can answer

A form asks its user only what they're the authority on. An organizer knows "doors open at 19:00"; it
isn't the authority on the nearest stop, which comes from the transport authority's list. Options the
code treats alike are one option (a workshop and a class both sell a fixed number of seats at a set
time: one kind). Fewer choices are fewer wrong answers, and less to translate, test and explain.

## Sources

Where the legal reference above was read, in which version and when; the section reads the same in
all three versions; the last column says it was read at that address, not carried over. A project
relying on it reads it again in the version in force on its own day and cites it in its own skill
the same way.

| Act | Section | Version | Read | Address | |
| --- | --- | --- | --- | --- | --- |
| AvTS | § 43⁶ lg 1 and 2 | 130062026010 (2026-12-01 to 2026-12-31) | 2026-12-12 | <https://www.riigiteataja.ee/akt/130062026010#para43b6> | read |
| AvTS | § 43⁶ lg 1 and 2 | 109072026077 (2027-01-01 to 2030-04-23) | 2026-12-12 | <https://www.riigiteataja.ee/akt/109072026077#para43b6> | read |
| AvTS | § 43⁶ lg 1 and 2 | 109072026078 (from 2030-04-24) | 2026-12-13 | <https://www.riigiteataja.ee/akt/109072026078#para43b6> | read |
