# A lesson for wow

Beside `sprint`'s `SKILL.md`, whose For whom first links here: read it when a lesson, from a retro or
a session, is for more than this project, before writing its issues.

- **wow's, never worked around:** a lesson that improves one of wow's skills or a technology's, or
  would want one, is wow's. It's never an edit of the synced file, nor a difference in `WOW.md` that
  works around it.
- **wow's issue, in general words,** so it reads and applies without this project, searched for first
  in wow's repository (`WOW.md`'s `wow:`; `issues`, Issues). One already open takes the case as a
  comment.
- **Its companion here,** labelled `needs: wow` and `retro`, linking wow's issue, which links it back
  once it's opened. It holds the lesson's source (the files, the issues, the session) and what this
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
- **Only what's this project's alone** goes into its own skill, check or `WOW.md`, by an issue here
  labelled `retro`. Either way a lesson that changes something is an issue, so the next retro finds it.
- **Found in a working session,** it isn't kept for the retro: whoever finds it opens both issues then
  (`session`, Building), and the retro reads them with the rest.
- **The companions open in every project,** as far as one can see, and what each waits on:
  `node .wow/scripts/companions.ts --owner <organisation>`, your organisation's.
