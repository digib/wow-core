---
description: What a team must follow, read from its source and cited where a rule rests on it
---

# Legal

What a team must follow, read from its publisher and cited beside what rests on it: held by the
`legal` skill, its reader (`legal.ts`) and its check (`legal-check.ts`), and by each place's
`<code>-legal` skill, which says how that place's acts are read.

## Story 10: What the team must follow is read from its source

**As a** developer, writing a rule, a text or an issue that rests on an act  
**I want to** read the act's section from its publisher, in its version in force, and have a
reference refused that cites no source or claims a reading that wasn't recorded  
**So that** what's built rests on the law's words, never on memory or a summary, and the next session
finds what was read

- [x] `AC.10.1.1` `legal.ts eu <CELEX> <article>` reads an article of an EU act from the Publications
  Office, never EUR-Lex's pages, which answer a program with nothing: with the act's title, its
  version, the day a consolidated version starts and an address that opens at the article, and a
  note where the act read is the one as adopted
- [x] `AC.10.1.2` `legal.ts ee <act> <section>` reads a section of an Estonian act from Riigi
  Teataja by its abbreviation or a version's id: the version in force, or on `--on`'s day, with its
  days and the later versions named; a section as printed or by its id
- [x] `AC.10.1.3` Each section read is recorded in `docs/sources/read.jsonl`, once a day, on the place's
  day whatever the machine's time zone; `--find` records nothing, and outside a repository nothing is
  recorded and it says so
- [x] `AC.10.1.4` Only the places `WOW.md` lists under `places:` are read; another is refused, naming
  those it reads and those listed with no skill to read them
- [x] `AC.10.1.5` A legal reference added with no source beside it, in its file, in a file it links to
  or in `docs/legal/sources.md` is refused, naming the line: in what's staged at a commit, in what the
  branch adds, in a body sent to GitHub with `gh` and in a PR's body in CI
- [x] `AC.10.1.6` A source marked `read` is refused where the record has no reading of that section,
  in the version its address names, on its day; one marked `carried over` needs none
- [x] `AC.10.1.7` Only added lines count, a moved file's included; code in Markdown is an example, and
  a file holding the skip marker isn't read, though a body always is
- [x] `AC.10.1.8` Where `WOW.md` skips the skill, nothing is refused for a legal reference
- [x] `AC.10.1.9` A project listing places gets each one's `<code>-legal` skill beside `legal` on its
  sync, and its reader and check find them there
- [x] `AC.10.1.10` A record left at `docs/legal/read.jsonl` from before is refused by the check, naming
  `docs/sources/read.jsonl`, where it moves
