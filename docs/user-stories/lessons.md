---
description: Where a lesson for wow goes, named by who owns each file it would change, so a lesson about wow's file reaches the repository that can fix it
---

# Lessons for wow

`node .wow/scripts/lesson.ts <file>...` names the repository each lesson goes to, given the files it
would change (`sprint`'s [lessons-for-wow.md](../../.agents/skills/sprint/references/lessons-for-wow.md)).
This file holds the cases the tests check.

## Story 23: A lesson about wow's file reaches wow

**As a** developer, routing a lesson about a file of wow's that the project doesn't hold (the sync
script, a template, a skill the project didn't take)  
**I want to** be told the repository that has the file  
**So that** the lesson becomes an issue where someone can fix it, not one in the project that wow
never hears of

- [x] `AC.23.1.1` In a project, a path it doesn't hold is looked for in the repository it takes wow
  from, on GitHub, as given and where the sync would have taken it from, the tree read once for the
  run and only when such a path is asked. Found there, it's that repository's, or the core's behind
  it by the rule a synced file follows; a path not there whose folder is wow's goes with the folder.
  A file not there yet in a folder of the project's own, or one it skips and holds, is its own
- [x] `AC.23.1.2` Where GitHub refuses that read, or its tree is more than one answer lists, the
  script says so, naming the access it needs, and routes nothing. A path the project doesn't hold is
  never called its own
- [x] `AC.23.1.3` A path in neither the project nor its wow repository, nor in a folder of wow's, is
  said as that, with what to do (check the path; a new file of the project's is an issue there; a
  rule wow is missing is a lesson about no file), and nothing is routed for it. The run's other paths
  are still routed, and it exits 0
- [x] `AC.23.1.4` A file the project holds, that its sync wrote, and that its wow repository added
  inside a core skill's folder (the core's commit lacks it) goes to that wow repository, not to the
  core
- [x] `AC.23.1.5` In a repository that takes the core by a hop, a path that's neither there nor the
  core's, nor in an `own` path or a folder of the core's or its own, is said as in `AC.23.1.3`, never
  its own
- [x] `AC.23.1.6` A path under `WOW.md`'s `skip:` that the project doesn't hold is looked for as in
  `AC.23.1.1`; a skipped file it holds stays its own
