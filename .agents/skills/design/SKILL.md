---
name: design
description: How the product looks and holds together visually - tokens rather than one-off values (every colour a step of a scale, every theme defined together), an organisation's given colours, type and logo as the scales' fixed points, type, spacing and section types, the widths designed for, shared components with variants named by what they're for, the style page that draws every one with made-up data in each theme and language (its screenshots a test, every component on it or named as left off), contrast computed and tested at 4.5:1, visible focus, touch targets, icons, images and the logo, and a sketch on the issue before a new page or pattern. Not what to build (the principles skill) or how people use it (ux). Use when styling a page or component, choosing a colour, size or spacing, adding a token, a component, an icon or an image, taking in a brand's visual identity, working on dark mode, the style page or its screenshots, checking contrast, or designing a new page or pattern.
---

# Design

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`languages`) and replaces the rules it names. Where they disagree, `WOW.md`
wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into
this file, which the next sync overwrites. A project with no interface for people skips this skill,
saying why in `WOW.md`. A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

**The project's own `<project>-design` skill** holds what's only that project's: its stack (the CSS
framework, the component library, a component workshop if it keeps one), its scales and the table mapping its tokens to their steps, its
components, its style page's address and its tests. `WOW.md` names it (Additions); read it beside this
one. It never repeats what this one says. The designer owns this skill, the technical lead where
there's none (`sprint`, Roles). What people can do and understand, and accessibility beyond
what's seen, is the `ux` skill's; the level aimed at and its checks, the `accessibility` skill's; how a
test and a look by eye are run, the `testing` skill's. The
examples are made up (an event search, its organizers and visitors).

## Tokens, never one-off values

How a product looks stays one look only while every value comes from a short list: one-off colours and
sizes creep in a branch at a time, and a token change then misses the page no one looked at.

- **Every colour is a step of a scale:** a neutral scale for backgrounds, text, borders and surfaces;
  the brand's colours as full scales on the same lightness steps; a scale each for notices and errors.
- **Pages use tokens named by role** (`background`, `foreground`, `primary`, `muted`, `border`,
  `destructive`), each mapped to a step in every theme, together in one file. A page never names a
  colour's value, and a scale's step directly only where no token fits.
- **A new colour is a new token,** in every theme at once, and goes on the style page in the same branch.
- **A dark theme, where the product has one, redefines the tokens,** not the components: one switch
  (the person's choice, else the device's), applied before the first paint, and nothing else reads the
  device's setting on its own. A dark band on a light page does the same for what's on it, so
  components work there unchanged. A product with one theme still names its tokens by role and maps
  them in one place, so a second theme is a second mapping, not a rewrite of its pages.
- **Printing is always light.**

```css
.notice { border-inline-start: 4px solid var(--notice); }  /* ✅ a notice, by token */
.promo  { background: #2a5a3a; color: #fff; }              /* ❌ no scale's step, breaks a theme */
.lead   { background: color-mix(in srgb, var(--primary) 30%, transparent); }
                                                           /* ❌ a one-off shade: a token is the step */
```

## A given visual identity

The colours, typefaces and logo an organisation arrives with, often in a brand book, enter as fixed
points of the system, never as values beside it.

- **Each given colour is a step of its scale:** the step nearest its lightness takes its exact value,
  and the rest of the scale is built around it.
- **A given colour too light for text** stays for what it passes at (a surface, large text, a border),
  and a darker step of its scale takes the text; the brand's owner is told why, rather than the
  contrast bent.
- **Its typefaces** are the type scale's families, and **its logo's versions** are those the style
  page draws.

## Type, spacing and layout

- **Type from one scale:** a few named roles (a hero's title, a page's title, a section's heading, a
  lead, body text, small print), each one style, written down in the project's skill and drawn
  on the style page. Lines of text no longer than about 60 characters; numbers that line up tabular.
- **Spacing from one scale:** a section's padding, the gap between a heading and what follows, between
  blocks, inside cards and between rows, each one value, not chosen again on each page.
- **Section types:** a page is built from a few kinds of section (plain, a tinted band, a dark hero, a
  card that asks to act, the footer), each a component, with rules for what may sit next to what (two
  coloured sections never touching).
- **Widths designed for:** a phone's first, then a tablet's and a big screen's (`ux` skill, Phone first),
  with a few column widths (a form's, a page's, two columns) rather than a width per page; long words
  wrap.

## Components

- **Each shared piece is a component,** with its variants named by what they're for (a button's size
  for a main action, for most, for a row of choices; a notice's kind for done, failed, a hint), never by
  how they look.
- **A look used a second time becomes a component** before that second use, not a copy of its classes
  restyled: the next page finds it and the next change reaches both.
- **Named by what it does,** with the feature's part a thin wrapper around it, so a reusable piece isn't
  hidden under one feature's name.
- **Small labels and statuses** are one component each, their colours by meaning and the same on every
  page that shows them, never a span styled by hand.
- **From a library, then made the product's:** a component added from a library has its icons, sizes
  and words swapped for the product's, its screen-reader texts translated.
- **A pattern a machine can check is checked** by a rule in the project's linter (an element or a
  class a page mayn't draw for itself, its message naming the component to use and why), since a
  pattern kept only by review is missed one page at a time (`principles`, What a tool can find).

## The style page

The living reference: every token, text on its background with its contrast, the type, the section types
and every shared component as the product draws it, in the theme and language chosen in its header.
It's a page of the product itself, at an address of its own, drawn by the product's code from the
components its pages use, so what it shows is what they show.

- **Its data is made up** (an event called "Jazz on the square", an organizer "Beta"), kept beside it,
  never read from the database; it's kept out of search and the sitemap.
- **A new or changed token, pair or component goes on it** in the same branch, in the group of its kind.
- **Every component is on it or named as left off, and a test checks that:** it lists the project's
  shared components from the code itself, however the project keeps them, and fails on one that's
  neither drawn there nor on the test's list of exceptions, each with why (a part only its parent
  draws). A rule kept by hand drifts: components go missing one branch at a time.
- **Its parts link to themselves,** by ids the same in every language, so a review or an issue points at
  one; the project's skill points at the page rather than listing its parts again.
- **Its screenshots, in each theme, are a test:** a change to how something looks fails it until the
  new look is accepted, in the branch that made it, after looking at the difference.

## What's seen of accessibility

What the style page shows of it; the rest is the `accessibility` skill's.

- **Text on its background at least 4.5:1, computed, never eyeballed** (3:1 for large text and for an
  icon or a border that carries meaning): each pair in use is on the style page with its ratio, and a
  test fails below it in each theme. A new pair joins the test's list.
- **Visible focus** on everything that takes it, the same ring everywhere, by token, and never wholly
  hidden by what the page keeps on top, a fixed header or a banner (`accessibility` skill, Keyboard and
  focus).
- **Touch targets:** 44 by 44 CSS px for main actions, the core's own, a button's size variant rather
  than a height of its own; every other target meets 2.5.8 Target Size (Minimum) (`accessibility`
  skill, Pointer); space between links in a row.
- **Colour is never the only signal:** a status has its words, an error its text and icon, a link its
  underline in running text.

## Icons, images and the logo

- **One icon set,** at one size beside text and in its colour, hidden from screen readers where a word
  says the same; an icon alone has an accessible name.
- **Images at set ratios and sizes** (a hero, a card, a thumbnail), cut around a focus point, served at
  the sizes the widths need, each with its alt text (`ux` skill).
- **The logo's versions** (on light, on dark, one colour, the app icon) and where each goes, all on the
  style page; a provisional logo says so until a designer's replaces it.

## Checking the look

- **On the style page first,** in each theme, for a change to a token or a shared component, then on
  every page that uses it.
- **Changed pages looked at** in each theme, at the widths designed for, in each language
  (`testing` skill, Looking at pages), with room for the longest language's text.
- **The style page's screenshots** fail on a change no one meant; a change meant is accepted with the
  diff looked at, never by updating the baselines unseen.

## Designing before building

A new page or pattern is decided once, on its issue, before it's built: a sketch or a screenshot, from
existing components where they fit, and what's new named (a token, a section type, a component). The
designer draws or answers it on the issue (`needs: designer` while it waits on them), so the branch
builds what was agreed rather than a look reargued in review.

## Finishing a change

Before its PR, for each thing the branch changed in how the product looks:

- **No one-off values:** every colour, size and space a token or a scale's step.
- **Shared pieces:** each list, menu, form, row that opens or other piece that recurs is the project's
  shared component or pattern, not the page's own; a new one designed on its issue first.
- **The style page:** new and changed tokens, pairs and components on it; its tests pass, a new look
  accepted after looking at the difference.
- **Its pages:** looked at in each theme, at the widths designed for, in each language.
