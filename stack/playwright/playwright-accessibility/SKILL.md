---
name: playwright-accessibility
description: The accessibility skill's checks that fail, worked in Playwright with @axe-core/playwright - helpers a project's tests import from this folder (expectPageAccessible scanning every public page at each width and theme for WCAG 2.2 AA's tags against the record's known failures, expectAccessible for a revealed menu, dialog or form's errors by its state, expectReflow at 320 CSS px, tabTo walking a journey by keyboard with the focus visible, expectLanguage, expectTree as an accessibility-tree snapshot, sitemap for the pages), the undecided items written out for the pass by hand, live.ts scanning live pages read-only, and the gate refusing a test's own scan. Use when writing a project's accessibility tests in Playwright, listing a known failure the scan found, accepting a changed tree snapshot, or scanning a live site before a person's pass.
---

# Playwright: the accessibility checks

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, lists `playwright` under `stack:`, fills in its settings (`check`, `languages`) and replaces the
rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A difference
found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

The `accessibility` skill says what fails a project's check, in words for any tool. This one is that
check, worked in Playwright with `@axe-core/playwright`: helpers in [accessibility.ts](accessibility.ts)
that the project's own end-to-end tests import, so each check has one home and comes with the sync.
The examples are made up (an event search).

## Setting it up

- **The packages:** `@playwright/test` and `@axe-core/playwright` as the project's devDependencies,
  pinned. wow wrote and ran this against `@playwright/test` 1.65.2 and
  `@axe-core/playwright` 4.14.1 (axe-core 4.14.1), on 13 December 2026.
- **The browser:** `pnpm exec playwright install chromium-headless-shell`, again after each upgrade of
  `@playwright/test`. `node .wow/scripts/doctor.ts` says when the one its version runs is missing.
- **The record:** `docs/accessibility.md`, as the `accessibility` skill starts it. The helpers read
  its known failures and rules off through that skill's `check-accessibility.ts`, so both read one table
  one way.
- **Imported, never copied:**

  ```ts
  import { expectPageAccessible, sitemap, type Variant } from '../.agents/skills/playwright-accessibility/accessibility.ts';
  ```

## The scan

`expectPageAccessible` opens one page in a new context at each variant, scans it with axe for the
level's tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`), and holds what it finds against
the record:

- **A finding the record doesn't list fails,** at any variant, and so does **a known failure on that
  page that no variant finds any more**, so the list only shrinks.
- **`target-size` runs under those tags** (it's tagged `wcag22aa`): wow's test fails a page of 12 px
  links on it.
- **A finding is its fingerprint:** the rule as axe names it, the page by its path, the element as
  axe's target. A record's row is copied from the failure's message. The page is the address it ends
  at: a path that redirects is listed under the one it reaches.

```ts
const variants: Variant[] = [
  { name: 'phone, light', options: { ...devices['Pixel 7'], colorScheme: 'light' } },
  { name: 'desktop, dark', options: { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' } },
];

for (const path of await sitemap(process.env.BASE_URL!)) {
  test(`accessible: ${path}`, ({ browser, baseURL }) => expectPageAccessible({ browser, baseURL }, path, variants));
}
```

- **The pages come from the sitemap** (`sitemap`: those `robots.txt` names, or `/sitemap.xml`, an index
  followed), or from the framework's routes, which the project's own testing skill names. An answer
  that isn't a sitemap is refused, never read as no pages. Each language's pages are pages of their
  own, by their paths.
- **The variants are the widths and themes** the project agreed (`testing` skill, End-to-end tests;
  `design` skill), each width its emulated device.
- **A revealed state** is scanned by the journey's test once it's opened it, by the name the record's
  State column gives it: `await expectAccessible(page, 'the filter dialog open')` after the dialog shows,
  the menu opens or the form's errors appear. It fails on a finding listed for neither that state nor
  the page as loaded, and on one listed for that state that's gone. The page's scan leaves a state's
  rows to it.
- **A rule off for one page** (the record's second table) is left out of that page's scan. Nothing is
  excluded by element: the helpers can't, and **the skill's gate** ([gate.ts](gate.ts)) refuses a file
  that imports `@axe-core/playwright` or `axe-core` itself, in what's staged at a commit and in what
  the branch changes before the check. A project's own axe tests from before go when they're next
  changed.

## What a scan can't judge

- **Reflow:** `await expectReflow(page)` sets the viewport 320 CSS px wide and fails when the page
  scrolls sideways, measured by scrolling, as the `testing` skill measures it.
- **By keyboard alone:** `await tabTo(page, 'button', 'Buy tickets')` presses Tab until that element is
  focused. At every step something is focused, it's in the viewport, nothing covers it entirely (a
  sticky header, a cookie banner: its centre or a corner is the element itself), and it looks
  different focused than not (a screenshot of it and 8 px around it, each way). The journey then
  presses Enter or Space itself, and never clicks. Inside a web component, the element focused within
  it is read; one inside an iframe isn't.
- **The page's own language:** `await expectLanguage(page, 'et')` passes `lang="et"` and `lang="et-EE"`.
- **The accessibility tree, as a snapshot:** `await expectTree(page, 'buy-ticket-2-seat')` at each
  journey step, the file `buy-ticket-2-seat.aria.yml` beside the tests' other snapshots (the project's
  `snapshotPathTemplate`). A change fails until it's accepted with `--update-snapshots`, in the same
  commit as the change, which shows it in the diff; the agent reads each changed file for meaning
  (`accessibility` skill, What a test can't judge).

## The undecided items

What axe can't decide (contrast over an image or a gradient, text hidden by overflow) fails nothing. Each
scan in a test appends it to `accessibility-undecided.jsonl` in the Playwright project's output
directory (`undecidedFile()`), one JSON line an element with its rule, page, element, axe's help and
the variant it was seen at. It is the agent's and the person's starting list for the pass by hand.

## Live pages, read-only

The tests see only seed content, so the same scan runs against the live site at each pass by a person:

```bash
node .agents/skills/playwright-accessibility/live.ts https://example.org --limit 50
node .agents/skills/playwright-accessibility/live.ts https://example.org /et/ /en/events
```

It opens each page once and clicks, types and submits nothing; the page's own scripts run, as for any
visitor. It writes Markdown to stdout: each page's
violations, marked `(listed)` where the record has them, then its undecided items. What it finds
becomes issues and gates nothing: it exits 1 only when it could read no page.

## Fingerprints on generated markup

axe's target is the shortest selector it finds unique: an id, else classes, `nth-child` and attributes
(`a[href$="contact"]`, `[aria-label="…"]`). Tried on 13 December 2026, each site scanned twice: two
live sites, one built with Next.js and one with Astro, and a third on its dev server with seed data.
Every fingerprint was the same in both runs. They change when the markup does: a menu item added
shifts each `nth-child` after it, and a link's new address changes its selector. In the tests, on
seed content, that's a change in the branch that made it.

- **An id made from a record's** (the third site's search results, as `#result-1a2b3c4d`, made up here) is the same on
  one database and another on a database seeded afresh: the tests' seed keeps its records' ids fixed.
- **A live scan's fingerprints are read, never listed:** editors change the markup.
- **Where the markup changes at every load** (ids generated per request), no element can be listed,
  and the rule is off for that one page, with its issue.
