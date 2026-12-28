---
name: eu-legal
description: The EU's law as any project working in a member state reads it, covering whose it is (the EU's regulations and directives, its Court of Justice, the Commission and the European Data Protection Board), where each is read by a program (the reader's eu source, the Publications Office's text by CELEX number and language, a consolidated version, what amended or corrected an act through its SPARQL endpoint, a judgment by its CELEX number, the Board's guidelines), its kinds of acts and how each is cited, and its abbreviations. Use beside the legal skill when a decision, a rule or a text rests on an EU regulation, directive, judgment or guideline.
---

# The EU's law

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, lists `eu` under `places:` and replaces the rules it names. Where they disagree, `WOW.md` wins;
where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into this
file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

What's true of the EU's law for any project working in a member state, beside the `legal` skill,
which says how any source is read, cited and checked, and wins where the two differ. A member state's
own skill (`ee-legal`) assumes this one; the project's own (`<project>-legal`) holds the acts its rules
rest on.

## Whose law

The EU's regulations and its directives, each directive read beside the member state's act that
transposes it, which a reading of the directive alone can miss; the judgments of the EU's Court of
Justice on either. The Commission's and the European Data Protection Board's guidelines are an
authority's reading, not the law.

**A brief for a legal reading** (`legal`, Reading) may open `eur-lex.europa.eu`,
`publications.europa.eu`, `curia.europa.eu`, `commission.europa.eu` and `edpb.europa.eu`.

## Reading

The `legal` skill's reader reads the EU's acts with [eu-legal.ts](eu-legal.ts), beside this skill,
where `WOW.md` lists `eu` under `places:`:

```bash
node .agents/skills/legal/legal.ts eu 02006L0112-20250101 14  # Art. 14 of the consolidated text
node .agents/skills/legal/legal.ts eu 32016R0679 6 --lang et  # as adopted, in Estonian
node .agents/skills/legal/legal.ts eu 32016R0679 --find 'legitimate interest'
```

- **An act by its CELEX number;** an article as printed (`14`, `Art. 14`, `Article 14`) or by its id
  (`art_14`). `--lang` takes `en` (the default), `et`, `de`, `fr`, `fi`, `lv`, `lt` or `sv`.
- **The law in force is a consolidated text,** `0` and the day it's consolidated to in its CELEX
  number; the act as adopted (`3…`) says so when read.
- **EUR-Lex's pages answer a program 202 with nothing,** so the reader asks the Publications Office's
  Cellar, which serves the same documents by CELEX number. A source's address is EUR-Lex's, with the
  CELEX number and the article's anchor (`CELEX:02006L0112-20250101#art_14`): the check reads the
  version from it.
- **A reading is recorded on the day in Brussels,** whatever the machine's time zone.

What the reader doesn't read yet:

| Source | How | Notes |
| --- | --- | --- |
| What amended or corrected an act | The Publications Office's SPARQL endpoint, `https://publications.europa.eu/webapi/rdf/sparql`, with `format=application/sparql-results+json`: `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?celex WHERE { ?g cdm:resource_legal_id_celex ?gc . FILTER(str(?gc)="32016R0679") ?w ?p ?g . FILTER(?p IN (cdm:resource_legal_amends_resource_legal, cdm:resource_legal_corrects_resource_legal, cdm:resource_legal_repeals_resource_legal)) ?w cdm:resource_legal_id_celex ?celex }` | The CELEX id is compared as `str()`: matched as a typed literal, the query answered nothing. The GDPR had three corrigenda (`…R(01)` to `R(03)`) and no amendment on 4 December 2026 |
| A judgment of the Court of Justice | The Publications Office's text by the case's CELEX number and language, `http://publications.europa.eu/resource/celex/62017CJ0040.ENG` for C-40/17 (`6`, the year, `CJ`, the number in four digits), asked with `Accept: application/xhtml+xml, text/html` | Cited by paragraph and the judgment's day. A judgment quoted in guidelines is read itself before a reading rests on it: read whole, one has turned a reading the guidelines had seemed to settle |
| The European Data Protection Board's guidelines | Its PDF from `edpb.europa.eu`, a plain fetch, read with `pdftotext -layout` | Say the version and the day adopted (Guidelines 07/2020 is version 2.1, 7 July 2021) |

## Kinds of acts and how each is cited

| Kind | Its CELEX number | Cited as |
| --- | --- | --- |
| A regulation | `3`, the year, `R`, the number: `32016R0679` | Regulation (EU) 2016/679, its article, paragraph and point: `Art. 6(1)(b)` |
| A directive | `3`, the year, `L`, the number: `32006L0112` | Directive 2006/112/EC, its article, beside the member state's section that transposes it |
| Either, consolidated | `0` in place of `3`, then the day: `02006L0112-20250101` | As the act, saying the consolidation's day |
| A judgment | `6`, the year, `CJ`, the number: `62017CJ0040` | Its case number and name (C-40/17, Fashion ID), the paragraph and the day |

The address opens at the article (`#art_14`), as the `legal` skill's Citing asks.

## Abbreviations

| Abbreviation | Act | CELEX |
| --- | --- | --- |
| GDPR | Regulation (EU) 2016/679, on the protection of personal data | `32016R0679` |
| The VAT Directive | Council Directive 2006/112/EC, on the common system of value added tax | `32006L0112` |
| DAC7 | Council Directive (EU) 2021/514, amending Directive 2011/16/EU on administrative cooperation in taxation | `32021L0514` |

The titles and numbers as the reader printed them from the Publications Office, 20 December 2026. A
row is added as a project first cites the act.
