# A lesson for wow

Beside `sprint`'s `SKILL.md`, whose For whom first links here: read it when a lesson, from a retro or
a session, is for more than this project, before writing its issues.

- **wow's, never worked around:** a lesson that improves one of wow's skills or a technology's, or
  would want one, is wow's. It's never an edit of the synced file, nor a difference in `WOW.md` that
  works around it.
- **Where it goes is decided by who owns its file,** not by a person:
  `node .wow/scripts/lesson.ts <file>...`, given the files the lesson would change, says for each the
  repository it goes to and why. A file this project holds and owns (not synced, or skipped in
  `WOW.md`) is its own issue, labelled `retro`. A synced one goes to `WOW.md`'s `wow:`, unless that
  repository takes it from the core unchanged (its `.wow/core`): then to the core's repository, and the
  issue there names and links neither this project nor its wow repository. A file of wow's the project
  doesn't hold (the sync script, a skill it didn't take) is looked for in `wow:` and goes the same way.
  A path in neither is said as that, with nothing routed: check it. A lesson about no file yet (a rule
  that's missing), or about wow's copy of a path the project has its own of (a `README.md`), goes to
  `wow:`, whose quality assurance decides. In a repository others take wow from, its own paths and
  those it holds that the core doesn't have stay its own issues, and a core file goes to its `wow:`.
- **wow's issue, in general words,** so it reads and applies without this project, searched for first
  in the repository `lesson.ts` names (`issues`, Issues). One already open takes the case as a
  comment.
- **Its companion here,** labelled `needs: wow` and `retro`, linking wow's issue wherever it went. The
  issue links it back once it's opened, unless it's in the core, which a project's issue is never
  linked from: links go up only. It holds the lesson's source (the files, the issues, the session) and what this
  project does once wow's change merges (reducing its own copy, its `WOW.md`).
- **What it waits on, in a line of its body** starting `Waits on:`, with each of wow's issues its
  change needs on that same line, not listed under it:

  ```markdown
  Waits on: example/wow#143, example/wow#150

  Related: example/wow#120, closed as a duplicate of example/wow#143.
  ```

  `companions.ts` reads only such lines, so a wow issue named anywhere else (a related one, a
  duplicate, where the lesson came from) is context and changes nothing. It never reads a comment:
  a link written only there reads as no link. A companion without the line has every link in its
  body read as a wait, and its report says so where there's more than one: the line is added then.
  It follows the core's issues too, where this project's wow repository took the core from another.
  A change done in the core arrives here only once that repository takes a core version with it and
  this project syncs (`.wow/version`'s `core` line), so a companion waiting on the core closes then.
- **Only what's this project's alone** goes into its own skill, check or `WOW.md`, by an issue here
  labelled `retro`. Either way a lesson that changes something is an issue, so the next retro finds it.
- **Found in a working session,** it isn't kept for the retro: whoever finds it opens both issues then
  (`session`, Building), and the retro reads them with the rest.
- **The companions open in every project,** as far as one can see, and what each waits on:
  `node .wow/scripts/companions.ts --owner <organisation>`, your organisation's.
