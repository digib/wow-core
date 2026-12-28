---
name: ee-legal
description: Estonia's law as any project working there reads it, covering whose it is (its acts and the regulations under them, an authority's guidance, the Riigikogu's bills), the reader's ee source over Riigi Teataja's API (an act by its abbreviation, the version in force or on a day, a section by its id, later versions named), what it doesn't read yet (the regulations under an act, a regulation's annex, the Data Protection Inspectorate's guidance, the Riigikogu's bills), and how a section is cited. Use beside the legal skill and eu-legal when a decision, a rule or a text rests on an Estonian act, regulation, authority's guidance or bill.
---

# Estonia's law

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, lists `ee` under `places:` and replaces the rules it names. Where they disagree, `WOW.md` wins;
where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into this
file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

What's true of Estonia's law for any project working there, beside the `legal` skill,
which says how any source is read, cited and checked, and wins where the two differ. It assumes
`eu-legal`, since Estonia is a member state; the project's own (`<project>-legal`) holds the acts its
rules rest on.

## Whose law

Estonia's acts and the regulations made under them, the EU's law behind them (`eu-legal`), and an
authority's guidance, cited as guidance (`legal`, Three kinds of statement). A bill in the Riigikogu
is read as a bill, with its status and its day, never cited as law. A local government's regulations
aren't read by a program yet.

**A brief for a legal reading** (`legal`, Reading) may open `riigiteataja.ee` and `riigikogu.ee`,
the site of the authority whose guidance the reading needs, named in the brief, and `eu-legal`'s.

## Reading

The `legal` skill's reader reads Estonia's acts from Riigi Teataja with [ee-legal.ts](ee-legal.ts),
beside this skill, where `WOW.md` lists `ee` under `places:`:

```bash
node .agents/skills/legal/legal.ts ee KMS 10¹                 # the version in force, § 10¹ whole
node .agents/skills/legal/legal.ts ee KMS '§ 10¹ lg 7 p 3'    # one subsection's point (or 10b1lg7p3, the act's own id)
node .agents/skills/legal/legal.ts ee KMS 10¹ --on 2027-01-01 # the version in force on a day
node .agents/skills/legal/legal.ts ee VÕS --find 'kauplemiskoht' # every line holding the words, under its section
```

- **An act by its abbreviation,** any Riigi Teataja lists, reads the version in force today. A pasted
  address names one version, often an old one: its id given instead of an abbreviation still reads
  the version in force. An address someone gives is checked for which act it is first.
- **A section as printed** (`10¹`, `§ 10¹ lg 7 p 3`) or as the act's own ids name it (`10b1`,
  `10b1lg7p3`). A section is checked for the chapter it's in before it's relied on: a chapter can
  apply to one field only.
- **Later versions are named,** since an act may have several ahead at once: a section a rule cites
  is read in each with `--on` its first day.
- **A source's address** is the version's, `riigiteataja.ee/akt/<version>#<section>`: the check reads
  the version from it.
- **A reading is recorded on the day in Tallinn,** whatever the machine's time zone.
- **Riigi Teataja publishes no documented interface for one section,** only yearly archives of every
  act. The reader uses the one its own pages call; where it changes, the reader's tests still pass
  on recorded answers, and a read fails, saying what answered.

What the reader doesn't read yet:

| Source | How | Notes |
| --- | --- | --- |
| The regulations made under an act | Riigi Teataja's API, `/public-api/api/v1/akt/<id>/rakendus-aktid` | Each read by its own id, as an act is |
| A regulation's annex | In the regulation's XML, as a PDF in base64 under `<fail>` (it starts `JVBERi0x`): decoded, then `pdftotext -layout` | A search of the XML's text finds nothing of an annex |
| The Data Protection Inspectorate's guidance | Its pages on `aki.ee` (`/isikuandmed/andmetootlejale/…`), plain HTML; its general guide a PDF linked from `/isikuandmed/juhendid-ja-abimaterjalid/isikuandmete-tootleja-uldjuhend` | A page has no version: say the day it was read |
| A bill in the Riigikogu | Its API: `api.riigikogu.ee/api/volumes/drafts?mark=<number>` | Several bills share a number across the Riigikogu's memberships, and it rate-limits: ask slowly. Its status and day, never as law |

## How a section is cited

By the act's abbreviation and its section, subsection and point, in Estonian: `KMS § 10¹ lg 7 p 3`
(*paragrahv*, *lõige*, *punkt*), a section's index written as a superscript. Its anchor is the id
the act's XML gives it: `#para10b1lg7p3`, `b` before an index, `lg` and `p` for the subsection and
the point. The version by its id in Riigi Teataja's address (`130062026129`) and its RT I reference
where a text people read cites it. A source row, as the `legal` skill's Citing asks:

```markdown
| KMS | § 10¹ lg 7 p 3 | 130062026129 (2026-10-01 to 2026-12-31) | 2026-12-08 | <https://www.riigiteataja.ee/akt/130062026129#para10b1lg7p3> | read |
```
