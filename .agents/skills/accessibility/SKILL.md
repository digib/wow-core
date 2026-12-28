---
name: accessibility
description: What a product's pages are checked against so people can use them whatever their sight, hearing, hands or device - WCAG 2.2 at level AA as the level aimed at, each criterion read with wcag.ts and given a home and a check in criteria.md, the rules no other skill says (media, a page's and a passage's language, reflow at 320 CSS px, target size, focus, pointer and keyboard, time limits, the same navigation and help on every page, status messages, sign-in), the checks that fail (a scan of every public page and revealed state, reflow, each journey by keyboard, each page's language), known failures with their issues, what a test can't judge read by an agent and a person with a screen reader, the record in docs/accessibility.md, check-accessibility.ts, wcag-check.ts. Use when building or changing a page, a form, a menu, a dialog, media or a sign-in, writing an accessibility test, recording a known failure or a pass with a screen reader, starting docs/accessibility.md, or writing an accessibility statement.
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
- **Every criterion has a home:** [criteria.md](criteria.md) lists the 55 at levels A and AA, each
  with the skill that says its rule and what checks it. Read it when asking where a rule is, or
  which check answers for a criterion. A form's rules are the `ux` skill's and what the style page
  draws is the `design` skill's, each checked by that skill's own test; the rest are below, each
  with its criterion's number.

## Reading the standard

**A rule names its criterion; what the criterion asks is read from the standard,** never from a rule
here, from memory or from a summary: a paraphrase drifts from what it shortens, and a page it accepts
fails the standard (digib/wow-core#36). A rule keeps what WCAG doesn't say: which check judges it, and where the
core asks more, said as the core's own.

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

## The rules said here

### Media and movement

- **Recorded video with sound** has captions (1.2.2), and what's only seen is described in its
  sound: a text saying the same is enough at level A, not at AA (1.2.3, 1.2.5). Recorded audio
  alone has a transcript, silent video a text or a sound track saying the same (1.2.1). Live video
  with sound has captions (1.2.4).
- **Sound that starts by itself** and lasts over 3 seconds can be paused or stopped, or has its
  own volume (1.4.2).
- **What moves, blinks or scrolls by itself** for over 5 seconds beside other content, and what
  updates by itself for any length, can be paused, stopped or hidden, unless the movement is the
  point (2.2.2). Nothing flashes more than three times a second; the standard also lets a faint
  flash through, and this rule doesn't (2.3.1).

### Reading and seeing

- **A page says its language,** and a passage in another language says its own, names and terms
  aside (3.1.1, 3.1.2): each language's page carries that language's code on its root element, and
  text people wrote carries the language it was written in.
- **The order in the markup is the order it's read in,** wherever order carries meaning (1.3.2).
  An instruction never rests on shape, colour, size, place or sound alone: "Buy tickets", not "the
  green button on the right" (1.3.3).
- **Text is text,** never a picture of it, a logo aside (1.4.5).
- **Reflow at 320 CSS px:** nothing is lost and nothing scrolls sideways, except what needs two
  dimensions (a map, a data table, a video) (1.4.10). It's a check, not a fourth width to design for.
- **Text resized to 200%** loses nothing, and zooming is never blocked (1.4.4). The same holds when
  a reader sets the line height to 1.5 times the font size, the space after paragraphs to 2, between
  letters to 0.12 and between words to 0.16 (1.4.12): no fixed height on what holds text.
- **Either way up:** a page works in portrait and in landscape, unless one is essential (1.3.4).
- **What appears on hover or focus** (a tooltip, a submenu) and covers other content can be
  dismissed without moving the pointer or the focus. It can itself be hovered, and it stays until
  the pointer or focus leaves, it's dismissed or it no longer holds. What the browser draws
  itself is aside (1.4.13).

### Keyboard and focus

- **No trap:** focus that enters a part leaves it by keyboard (2.1.2). Here, a dialog closes by
  Escape and focus returns to what opened it.
- **Focus moves in the order the page means** (2.4.3), and what has focus is never wholly hidden
  under a fixed header, a banner or a dialog (2.4.11).
- **A way past what repeats on every page** (2.4.1). Here, a skip link first on the page, and
  landmarks.
- **Focus alone changes nothing:** no page opens and no form is sent when a control takes focus
  (3.2.1), nor when its value changes, unless the page said so first. A list that navigates has its
  button (3.2.2).
- **A one-key shortcut** can be turned off or changed, or works only while its control has focus
  (2.1.4).

### Pointer

- **Every target meets 2.5.8 Target Size (Minimum)** as the criterion words it, its exceptions
  included, and as its Understanding page measures a target. It's the floor: a larger target for
  main actions is the core's own, the `design` skill's.
- **One tap is enough:** what's done by several fingers, by a traced path or by dragging can also
  be done by single taps (2.5.1, 2.5.7). An action happens on release, not on press, so it can be
  called off (2.5.2). What shaking or tilting does a control does too, and the motion can be turned
  off (2.5.4). Each holds unless the gesture or the motion is essential to what's done.
- **A control's name holds the words seen on it,** so a person speaking them reaches it (2.5.3).

### Finding the way

- **Each page has a title saying what it is,** the specific first: "Jazz on the square – Beta"
  (2.4.2). A heading says what its section holds, a label what its field asks (2.4.6).
- **More than one way to a page:** the navigation and a search or a sitemap, a step of a process
  aside (2.4.5).
- **The same on every page:** the navigation in the same order, the same name for the same thing,
  help and contact in the same place (3.2.3, 3.2.4, 3.2.6).

### Forms, time and signing in

- **A field asking for a person's own details says its purpose** to the browser (`autocomplete`), so
  it can be filled in (1.3.5).
- **An error says how to put it right,** where that's known and safe to say (3.3.3).
- **Nothing is asked twice in one process:** what was given is filled in or offered to pick,
  except for security (a password typed again) or where it no longer holds (3.3.7).
- **Before a commitment** (a legal one, money, changing or deleting a person's data, a test's
  answers) it can be undone, or it's checked with a chance to correct, or reviewed and confirmed
  first (3.3.4).
- **A time limit** can be turned off or set to ten times as long, or the person is warned, with at
  least 20 seconds to extend it by one simple action, at least ten times. Aside: a real-time
  event, a limit the activity needs, and one over 20 hours (2.2.1).
- **Signing in asks no test of memory or puzzle** without another way: a password manager and
  pasting work (3.3.8).
- **A status message** (saved, 3 results, an error) is announced without taking focus (4.1.3).

## The checks that fail

Each is part of the project's `check` and fails it. They're said here in words, for any technology;
the skill of the project's testing technology holds the worked check: for Playwright,
`playwright-accessibility` (wow's `stack/playwright/`, taken with `stack: [playwright]`).

1. **A scan of every public page** for the level's rules, at each width, theme and language. The
   pages come from the routes or the sitemap, never a list kept by hand.
2. **Each journey's revealed states** (an open menu, a dialog, a form's errors), scanned once the
   test has opened them: a scan sees only what's on the page at that moment.
3. **Reflow:** every public page at 320 CSS px, measured as the `testing` skill measures sideways
   scrolling.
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
  it. The same pass looks at what only eyes judge: each page at 200%, with the text spacing set,
  turned the other way up, for colour as the only signal, and for flashing.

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

- **Its rules:** [criteria.md](criteria.md) read for what the change touches (media, a form, a
  menu, a dialog, a sign-in).
- **The checks pass,** a new state the change reveals scanned; a snapshot's change looked at before
  it's accepted, never updated unseen.
- **The agent's reading** is in the record, each finding fixed or an issue.
- **A failure that can't be fixed in the branch** is in the record's list with its issue, why and
  the alternative.
