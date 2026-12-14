---
description: What a project's records on GitHub (issues, PRs, comments) may cite
---

# Records

What a project's records on GitHub may cite, held by the `issues` skill (Citing issues) and its gate,
which checks a PR's body in CI and every body an agent sends to GitHub through `gh`.

## Story 1: No private issue cited from a public repository

**As a** product owner, of a public repository whose work spans a private one  
**I want to** have a record citing the private repository's issue refused before it's posted  
**So that** nothing private is published, and no reader is sent to a page they can't open

- [x] `AC.1.1.1` In a public repository, a body citing a private repository's issue, as `owner/repo#n`
  or as its address, is refused, naming the citation and saying to write what was decided in general
  words
- [x] `AC.1.1.2` A citation of a repository GitHub can't find is refused too
- [x] `AC.1.1.3` A public repository's issue passes, and so does any citation from a private
  repository; a body citing no other repository is let through without asking GitHub
- [x] `AC.1.1.4` When GitHub refuses to say or doesn't answer, the body is refused saying so, with
  the permission it needs, never let through
- [x] `AC.1.1.5` With `WOW.md`'s `cite-private` on, a private repository's issue is let through without
  asking GitHub; a value other than on or off is refused
