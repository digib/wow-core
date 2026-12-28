---
name: ee-legal
description: Estonia's law and public registers as any project working there reads them, covering whose they are (its acts and the regulations under them, its authorities' guidance, the Riigikogu's bills), where each is read by a program (the reader's ee source over Riigi Teataja's API for an act's versions, its text, a section by its id and a version not yet in force; the regulations under an act; a regulation's annex; the Agriculture and Food Board's and the Data Protection Inspectorate's guidance; the Riigikogu's API for bills; the Patent Office's trade mark register and its free consultations), finding the API behind a JavaScript page before a browser, how a section is cited, and the abbreviations read so far. Use beside the legal skill and eu-legal when a decision, a rule or a text rests on an Estonian act, regulation, authority's guidance, bill or trade mark.
---

# Estonia's law

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, lists `ee` under `places:` and replaces the rules it names. Where they disagree, `WOW.md` wins;
where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into this
file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

What's true of Estonia's law and registers for any project working there, beside the `legal` skill,
which says how any source is read, cited and checked, and wins where the two differ. It assumes
`eu-legal`, since Estonia is a member state; the project's own (`<project>-legal`) holds the acts its
rules rest on.

## Whose law

Estonia's acts and the regulations made under them, the EU's law behind them (`eu-legal`), and its
authorities' guidance: the Tax and Customs Board (EMTA), the Ministry of Finance, the Consumer
Protection and Technical Regulatory Authority (TTJA), the Data Protection Inspectorate (AKI) and the
Agriculture and Food Board (PTA). A bill in the Riigikogu is read as a bill, with its status and its
day, never cited as law. A local government's regulations: none read by a program yet; the first
reading adds its row.

**A brief for a legal reading** (`legal`, Reading) may open `riigiteataja.ee`, `emta.ee`, `fin.ee`,
`ttja.ee`, `aki.ee`, `pta.agri.ee`, `riigikogu.ee` and `epa.ee`, and `eu-legal`'s.

## Reading

The `legal` skill's reader reads Estonia's acts from Riigi Teataja with [ee-legal.ts](ee-legal.ts),
beside this skill, where `WOW.md` lists `ee` under `places:`:

```bash
node .agents/skills/legal/legal.ts ee KMS 10¹                 # the version in force, § 10¹ whole
node .agents/skills/legal/legal.ts ee KMS '§ 10¹ lg 7 p 3'    # one subsection's point (or 10b1lg7p3, the act's own id)
node .agents/skills/legal/legal.ts ee KMS 10¹ --on 2027-01-01 # the version in force on a day
node .agents/skills/legal/legal.ts ee VÕS --find 'kauplemiskoht' # every line holding the words, under its section
```

- **An act by its abbreviation** reads the version in force today. A pasted address names one
  version, often an old one: its id given instead of an abbreviation still reads the version in force.
- **A section as printed** (`10¹`, `§ 10¹ lg 7 p 3`) or as the act's own ids name it (`10b1`,
  `10b1lg7p3`).
- **A source's address** is the version's, `riigiteataja.ee/akt/<version>#<section>`: the check reads
  the version from it.
- **A reading is recorded on the day in Tallinn,** whatever the machine's time zone.
- **Riigi Teataja publishes no documented interface for one section,** only yearly archives of every
  act. The reader uses the one its own pages call; where it changes, the reader's tests still pass
  on recorded answers, and a read fails, saying what answered.

## Where each source is read

| Source | How | Notes |
| --- | --- | --- |
| An act | Riigi Teataja's API, as its pages are a JavaScript app a plain fetch can't read: `/public-api/api/v1/akt/lyhendid` for an act's id by its abbreviation, `/akt/<id>?leiaKehtiv=true` for the version in force and its dates, `/akt/<version id>/xml` for its text; `/akt/<grupiId>/redaktsioonid` for every version, those not yet in force too (`grupiId` from the act's metadata: asked by a version's id, it answered an empty list), and `/akt/<id>/rakendus-aktid` for the regulations made under it | Say which version was read: its RT I reference and the days it's in force, which can be a few weeks. An address someone gives is checked for which act it is first: one given as the Law of Obligations Act was the Consumer Protection Act. A section is checked for the chapter it's in before it's relied on: in the Personal Data Protection Act, a chapter for law enforcement only reads like general rules on controllers and processors |
| A section of it, linked | The anchor in a version's address, the ids the XML gives: `#para10b1lg7p3` is `§ 10¹ lg 7 p 3` (`b` before a section's index, then `lg` and `p`); a subsection's and a point's index the same way, `#para56lg1b1` for `§ 56 lg 1¹`, `#para53lg4p4b1` for `§ 53 lg 4 p 4¹` | A reference opens at the sentence it rests on. Each anchor written is looked up in the XML read (`id="…"`), as a mistyped one opens the act's top |
| A version not yet in force | Each later version from `/akt/<grupiId>/redaktsioonid` (the reader names them), its XML read and the sections cited compared with the one in force | An act may have several ahead at once, one of them changing a section a rule cites. A link inside the text carries its version's id, so the same wording differs by that alone: compare the text without it |
| A regulation's annex | In the regulation's XML, as a PDF in base64 under `<fail>` (it starts `JVBERi0x`): decoded, then `pdftotext -layout` | A search of the XML's text finds nothing of an annex |
| The Agriculture and Food Board's guidance | Its pages on `pta.agri.ee` (`/toidu-muuk`), plain HTML with "Viimati uuendatud" at the foot; its guides PDFs under `/media/<n>/download` | An authority's reading, not the law: say the page's day, a PDF's own (`pdfinfo`) |
| The Data Protection Inspectorate's guidance | Its pages on `aki.ee` (`/isikuandmed/andmetootlejale/…`), plain HTML; its general guide a PDF linked from `/isikuandmed/juhendid-ja-abimaterjalid/isikuandmete-tootleja-uldjuhend` | A page has no version: say the day it was read. Its page on controllers repeats the European Data Protection Board's test and adds no view of its own |
| A bill in the Riigikogu | Its API: `api.riigikogu.ee/api/volumes/drafts?mark=<number>` | Several bills share a number across the Riigikogu's memberships; it answered 429 after a few requests (29 November 2026). Its status and day, never as law |
| Trade marks | The Patent Office's public database's own API: `https://andmebaas.epa.ee/avalik/api/trademarks/search/findBySearchParameters?verbalElement=<word>&size=100` (`/avalik/api/trademarks/search` lists every parameter: `applicantOwner`, `status`, `goodsAndServicesSpecificationsNum`, `exactMatch`…). Each mark has `currentStatus`, `markKind`, `disclaimer`, its numbers and dates; its classes are under its `goodsAndServicesSpecifications` link, whose `127.0.0.1:8080` host is replaced with the site's | `verbalElement` matches inside words: read the list, don't count it. The EU's and other countries' marks are TMview's, not read by a program yet |

**The API behind a page first, a browser second.** A register's public search is often a JavaScript app
over a JSON API. Fetch the page, read its scripts for the addresses it calls (`grep` for `api`,
`search`), and ask the API's root what it offers, before opening a browser. The Patent Office's was
found so in a few requests. Ask only what the public page asks, at a person's pace, and nothing behind
a sign-in.

**The Patent Office's free consultations** come before a patent attorney for principles, classes,
grounds for refusal and next steps: trade marks by phone on weekdays 9 to 13 or by email (its page, 20 December 2026), on site or
online by arrangement, its page <https://www.epa.ee/ettevotjale-opilasele/konsultatsioonid-kusi-meilt-nou>.
They are not an examination or a legal service: strategy and infringement go to the attorney.

## How a section is cited

By the act's abbreviation and its section, subsection and point, in Estonian: `KMS § 10¹ lg 7 p 3`
(*paragrahv*, *lõige*, *punkt*), a section's index written as a superscript. The version by its id in
Riigi Teataja's address (`130062026129`) and its RT I reference where a text people read cites it. A
source row, as the `legal` skill's Citing asks:

```markdown
| KMS | § 10¹ lg 7 p 3 | 130062026129 (2026-10-01 to 2026-12-31) | 2026-12-08 | <https://www.riigiteataja.ee/akt/130062026129#para10b1lg7p3> | read |
```

## Abbreviations

| Abbreviation | Act |
| --- | --- |
| IKS | Isikuandmete kaitse seadus, the Personal Data Protection Act |
| KMS | Käibemaksuseadus, the Value Added Tax Act |
| TKS | Tarbijakaitseseadus, the Consumer Protection Act |
| VÕS | Võlaõigusseadus, the Law of Obligations Act |

Each as Riigi Teataja's API answered the reader, 20 December 2026. The reader takes any abbreviation the
API lists; a row is added here as a project first cites the act.
