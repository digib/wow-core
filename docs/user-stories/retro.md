---
description: What quality assurance gets before a retro from comparing the skills for rules said twice, how each pair is decided, and where the run is recorded
---

# Before a retro

Before each retro, quality assurance compares the skills by meaning with `pnpm run skills:overlap`,
from a clone of wow (`sprint` skill, retro.md, Rules said twice). The report lists pairs of
paragraphs that may say one rule twice. It's a report, never a gate: a person reads both paragraphs
of each pair and decides (`documentation` skill, references/overlap.md).

## Story 31: Rules said twice are found and decided before each retro

**As** quality assurance, before a retro  
**I want to** get the pairs of paragraphs that may say one rule twice, changed since the last retro,
and record what I decided for each  
**So that** each rule keeps one home as the skills grow, and the next run starts where this one ended

- [x] `AC.31.1.1` The report's pairs are of paragraphs, list items and table rows, each known by its
  file and its line there, so both sides of a pair can be opened and read
- [x] `AC.31.1.2` What's read: each skill's `SKILL.md`, wow's own with its technologies' and places',
  or a project's. Two paragraphs of one skill are never a pair, nor in a project two copies of wow's
- [x] `AC.31.1.3` Given the commit the last retro recorded (`--since`), only the pairs with a
  paragraph changed after it, a new skill counting whole; without one, every pair
- [x] `AC.31.1.4` A commit git doesn't know is refused, naming it, never read as nothing changed
- [x] `AC.31.2.1` `overlap.md` says what a pair becomes: the same rule gets one home; a rule of wow's
  done differently in a project is a difference in its `WOW.md`; a lesson wow lacks is wow's issue
  with its companion; what isn't one rule, nothing
- [x] `AC.31.2.2` Quality assurance reads both paragraphs before deciding, and each issue is opened
  by the person who read the pair, never by the script
- [x] `AC.31.3.1` The sprint's issue's form starts its Retro with a line for the run: the pairs
  found, each decided, and the commit it ran at
- [x] `AC.31.3.2` `sprint`'s `retro.md` says the run is recorded under the sprint's issue's Retro (the numbers,
  the decisions, the commit), and that the next run starts from the commit the last sprint's issue
  recorded, the first without one
- [ ] `AC.31.4.1` What the models computed is kept by text on the machine, so a run after a small
  change computes only what changed
