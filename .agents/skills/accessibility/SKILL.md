---
name: accessibility
description: What a product's pages are checked against so people can use them whatever their sight, hearing, hands or device - WCAG 2.2 at level AA as the level aimed at, each criterion read with wcag.ts and listed with its check in criteria.md, what the core adds beside WCAG's criteria (flashing, images of text, a passage's language, zoom, text spacing, keyboard and focus, pointer, page titles, ways to a page), the checks that fail (a scan of every public page and revealed state, reflow, each journey by keyboard, each page's language), known failures with their issues, what a test can't judge read by an agent and a person with a screen reader, the record in docs/accessibility.md, check-accessibility.ts, wcag-check.ts. Use when building or changing a page, a form, a menu, a dialog, media or a sign-in, writing an accessibility test, recording a known failure or a pass with a screen reader, starting docs/accessibility.md, or writing an accessibility statement.
---

# Accessibility

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`check`, `languages`, `roles`) and replaces the rules it names. Where they
disagree, `WOW.md` wins; where it's silent, this skill holds. A difference found on the way goes into
`WOW.md`, never into this file, which the next sync overwrites. A project with no interface for people
skips this skill, saying why in `WOW.md`.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-accessibility` skill** holds what's only that project's: its scanner
and where its tests and snapshots are, its journeys' seed scenarios, and what its law asks (whether an
accessibility statement is owed, and its form). `WOW.md` names it (Additions); read it beside this one.
It never repeats what this one says. Quality assurance owns this skill, the technical lead where
there's none (`sprint`, Roles). The examples are made up (an event search, its organizers and
visitors).

## The level

- **WCAG 2.2 at level AA** is what a product aims at: Web Content Accessibility Guidelines (WCAG) 2.2,
  W3C Recommendation of 12 December 2024, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/>, each
  criterion read with this skill's reader (Reading the standard). A project needing another level (a
  contract's, its law's) writes it as a difference in `WOW.md`, with why.
- **"Aims at" and "checked against", never "conforms":** the standard counts a level as met in full
  or not at all, on every page, at each width and through each whole process. No check here shows that.
- **Every criterion is listed:** [criteria.md](criteria.md) lists the 55 at levels A and AA, each
  with what checks it, its source, and where the core adds to it, if anywhere (this skill's What
  the core adds, or a section of `ux` or `design`).
  Read it when asking which check answers for a criterion.

## Reading the standard

**What a criterion asks is read from the standard,** never from a skill, from memory or from a
summary: a paraphrase drifts from what it shortens, and a page it accepts fails the standard
(digib/wow-core#36). A skill names a criterion and says only what WCAG doesn't: which check judges
it, and what the core adds (What the core adds).

```bash
node .agents/skills/accessibility/wcag.ts 2.5.8         # a criterion, as the standard words it
node .agents/skills/accessibility/wcag.ts 2.5.8 1.4.11  # several
```

- **Each criterion printed** comes with its name, its level, its text with its exceptions and notes,
  the address that opens at it and its Understanding page's, which explains it with examples.
  Nothing else is read as the criterion: an answer that isn't the Recommendation's page is refused.
- **Each one printed is recorded** in `docs/sources/read.jsonl`, on the machine's day, committed with
  what cites it, as `legal`'s readings are (`legal` skill, Reading).
- **Its source is one line:** the standard, the criterion, the version, the day read, the address
  with the criterion's anchor, and `read` or `carried over`:

  ```markdown
  | WCAG 2.2 | 2.5.8 | REC-WCAG22-20241212 | 2026-12-29 | <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#target-size-minimum> | read |
  ```

- **It's checked:** [gate.ts](gate.ts) runs [wcag-check.ts](wcag-check.ts) in the pre-commit hook,
  on what the branch adds and on a body `gh` posts, where this skill is taken, `legal` or not. A
  source line marked `read` is refused where the record has no reading of that criterion on one of
  its days, and where it links an address that names no version (`/TR/WCAG22/`). What wasn't read
  in the session is `carried over`.

## What the core adds

WCAG's criteria are listed in [criteria.md](criteria.md), each with its check, and read with the
reader (Reading the standard): never restated here, since the core doesn't interpret the standard.
Where its words need explaining, its Understanding page explains them; where a product's law reads
them, the project's own skill cites it (`legal` skill). What follows is only what the core asks
beside a criterion, named by its number and name: a stricter choice with its reason, or a way of
meeting it the standard doesn't give. Additions for forms are in the `ux` skill (The interface for
people), and those the style page draws in the `design` skill (What's seen of accessibility).

- **Beside 1.4.4 Resize Text:** zooming is never blocked.
- **Beside 1.4.5 Images of Text:** a logo is the only image of text; neither of the criterion's
  exceptions is taken for anything else. Text in a picture can't be translated into the product's other languages
  (`languages` skill), searched, or read by a scan.
- **Beside 1.4.12 Text Spacing:** nothing that holds text has a fixed height.
- **Beside 2.1.2 No Keyboard Trap:** a dialog closes by Escape, and focus returns to what opened it.
- **Beside 2.3.1 Three Flashes or Below Threshold:** the criterion's second way, a flash below the
  general flash and red flash thresholds, isn't taken. No test measures those thresholds, and a
  person judging by eye can count flashes but not measure them.
- **Beside 2.4.1 Bypass Blocks:** a skip link first on the page, and landmarks.
- **Beside 2.4.2 Page Titled:** the specific part first: "Jazz on the square – Beta".
- **Beside 2.4.5 Multiple Ways:** the navigation, and a search or a sitemap.
- **Beside 2.5.2 Pointer Cancellation:** an action happens on release.
- **Beside 3.1.2 Language of Parts:** text people wrote carries the language it was written in, kept
  with the text when it's saved (`languages` skill), since a page can mark only a language the
  product stored.
- **Beside 3.2.2 On Input:** a list that navigates has a button.

## The checks that fail

Each is part of the project's `check` and fails it. They're said here in words, for any technology;
the skill of the project's testing technology holds the worked check: for Playwright,
`playwright-accessibility` (wow's `stack/playwright/`, taken with `stack: [playwright]`).

1. **A scan of every public page** for the level's rules, at each width, theme and language. The
   pages come from the routes or the sitemap, never a list kept by hand.
2. **Each journey's revealed states** (an open menu, a dialog, a form's errors), scanned once the
   test has opened them: a scan sees only what's on the page at that moment.
3. **Reflow:** every public page at 320 CSS px, measured as the `testing` skill measures sideways
   scrolling: a check, not a fourth width to design for.
4. **Each journey by keyboard alone,** the focused element visible at every step.
5. **Each language's page carrying its own language.**
6. **Each journey's accessibility tree, as a snapshot:** a change fails the test until it's accepted.

**What a scan can't decide** it lists as undecided. That list fails nothing; it's where the agent's
reading starts.

**The tests see only seed content.** What editors publish later (an image's alt text, the order of
headings, a quote's language) is never in them. So the same scan also runs against the live public
pages, read-only, at each pass by a person. What it finds becomes issues and gates nothing: an
editor's page can't fail a developer's push.

**An issue for each cause, not each element:** a style on a hundred links is one bug. Each is a Bug naming
the criterion with its source, the element as the scan reports it and what was measured (the two
colours and their ratio, a target's size), and the address it was seen on. It carries the project's
label for accessibility, proposed to the product owner where there's none yet (digib/wow#331), and links the
project's issue that gathers its accessibility work, where there is one.

## Known failures

A site that starts with failures lists them in the record: the rule, the page, the revealed state it
shows in where it's one (the filter dialog open, as the journey's test names it), the element, and for
each its issue, why, and the alternative offered meanwhile. A state's failure is held to the scan of
that state, and the page's to the page as it loads.

- **The check fails on one not listed, and on a listed one that's gone,** so the list only shrinks.
- **No rule is off for a whole site.** One is off for a single page, with its issue and why, only
  where the markup changes at every load, so no element can be listed.
- **Excluding an element from the scan isn't a way:** it switches every rule off for it and for
  all inside it.

## What a test can't judge: three readers

- **The test** walks each journey by keyboard and keeps its snapshot (checks 4 and 6): what changed
  in what a screen reader is given.
- **An agent, at each change to a journey's pages,** reads the snapshots and the change for
  meaning: an alt text that describes, a heading that names its section, a link's target, captions,
  a title. It starts from the scan's undecided items and writes its reading into the record.
- **A person, at each milestone's end,** goes through the journeys with a real screen reader, in
  each language: quality assurance, or the technical lead where there's none (`sprint` skill,
  Roles). A snapshot is the tree a screen reader is given, not what one says; only this pass hears
  it. The same pass looks at what only eyes judge: each page as 1.4.4 Resize Text, 1.4.12 Text
  Spacing, 1.3.4 Orientation, 1.4.1 Use of Color and 2.3.1 Three Flashes or Below Threshold ask.

[criteria.md](criteria.md) says which of the three answers for each criterion.

## The record

`docs/accessibility.md`, started from [record-template.md](record-template.md):

- **The level aimed at,** and the day a person's first pass is due (the first milestone's end).
- **Each reading,** an agent's or a person's: the day, who, for a person the browser and screen
  reader, the journeys, and what was found with its issue.
- **The known failures,** and the rules off for one page.
- **How a person reports a barrier** (`ux` skill, Hearing from people), and how soon they're answered.

**It's checked:** the project's `check` runs `node .agents/skills/accessibility/check-accessibility.ts`
from its root. It reads only the record and refuses a missing one, a known failure without its
issue, why or alternative, a rule off for more than one page, and a person's pass over a year old
or, with none yet, the day the first is due gone by.

**An accessibility statement, where one is owed, is written from the record.** Whether one is owed,
and in what form, is the project's law, read and cited in the project's own skill.

## Stories and tests

- **The site-wide checks stand alone:** named in the stories' index as tests on no journey, as a
  security header's is (`ux` skill, Journeys).
- **Behaviour that's one story's own** (a dialog closed by Escape, an error read out) is a numbered
  criterion of that story, tagged by its test like any other.
- **A pass by a person is never a ticked criterion:** only a test ticks one. It goes in the record.
- **Not a criterion for accessibility on every story:** the same site-wide test would tick each,
  which says nothing of the story.

## Finishing a change

Before its PR, for each page the branch added or changed:

- **Its criteria:** [criteria.md](criteria.md)'s, read with the reader for what the change touches
  (media, a form, a menu, a dialog, a sign-in), and what the core adds beside them.
- **The checks pass,** a new state the change reveals scanned; a snapshot's change looked at before
  it's accepted, never updated unseen.
- **The agent's reading** is in the record, each finding fixed or an issue.
- **A failure that can't be fixed in the branch** is in the record's list with its issue, why and
  the alternative.
