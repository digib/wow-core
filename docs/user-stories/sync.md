---
description: What the sync says of a project's files where wow no longer has them, so nothing a project wrote is removed on its word, and what it prints of git's, which is nothing
---

# The sync

`scripts/sync.ts` copies wow's files into a project and records each in `.wow/version` (`adoption`
skill, 3. Sync). It never deletes. Where wow moved a file or no longer ships it, the sync names what
the project still holds there, and what it says decides what the project removes.

What a project does about each line is the `adoption` skill's
[sync.md](../../.agents/skills/adoption/sync.md); this file holds every case the tests check.

## Story 21: The sync never calls a project's own work gone

**As a** developer, syncing a project that changed a copy, or keeps a file of its own, at a path wow
has since moved or dropped  
**I want to** be told the file is edited, or the project's own, and what to do with it  
**So that** removing what the sync names never loses the project's change or its own skill

- [x] `AC.21.1.1` A copy at a path wow moved that differs from what the sync recorded is named
  `edited`, with where wow has it now and where its change goes, by `--check` and by a plain sync,
  which exits 1 until it's resolved; nothing is overwritten or deleted, and the file at its new path
  is still copied. `--force` passes and still names it. A copy as the sync wrote it is `gone`, as
  before
- [x] `AC.21.1.2` Where wow split the folder in two, the line names both halves
- [x] `AC.21.1.3` A file at a path wow moved that the record has no hash for is named `own`, never
  `gone`. Wow's renamed skill is held back as the project's decision: nothing of it is copied, the
  line says how to keep its own or take wow's, `--check` lists it to weigh, and the sync exits 1
  until then, at every sync. Both halves of a split folder are held; wow's scripts never are
- [x] `AC.21.1.4` A file wow no longer ships at all (dropped, or its technology taken out of
  `stack:`) is compared the same way: edited is named `edited` at every sync, exiting 1; the
  project's own is named `own`. The project's own file at the path of a technology's or a place's
  `README.md` is never named
- [x] `AC.21.1.5` Where the project skips the skill wow has the file in now, or the edited file
  itself, the file is named once as kept and the sync passes; it's the project's own from then on, no
  longer recorded as a copy. One half of a split folder skipped, the other is still held, and the
  line names only that one. A path wow moved a file to and ships nothing at is never named as where
  wow has it, and wow's scripts are never offered to skip
- [x] `AC.21.1.6` An edited copy of the old gate keeps its advice: removed only once no settings call
  it, after a restart of the agent's session

## Story 22: The sync prints only its own lines

**As a** developer, syncing a project last synced from an older commit of wow  
**I want to** read only the sync's own lines, and be stopped where git really fails  
**So that** a line of git's never reads as a failed sync, and a failure never reads as a file that
wasn't there

- [x] `AC.22.1.1` Where a commit of wow lacks a file the sync looks for there (an agent's settings
  before adapters, `.wow/core` before a hop or in the core itself), a sync and `--check` print
  nothing of git's: their error output is empty
- [x] `AC.22.1.2` Where git can't read a file the commit has, the sync stops before it writes
  anything, with git's words and a line of its own, never taking it as a file that wasn't there
- [x] `AC.22.1.3` A `.wow/core` at wow's HEAD that isn't a record stops the sync before it writes
  anything, saying how to write one
