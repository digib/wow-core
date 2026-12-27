---
description: What a project's records (its issues, PRs, comments and repository) hold, and what they may cite
---

# Records

What a project's records hold, and what they may cite: held by the `principles` skill (1, The
project's record) and `documentation` (Where things go), and for citations by the `issues` skill (Citing
issues) and its gate, which checks a PR's body in CI and every body an agent sends to GitHub through
`gh`.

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

## Story 4: What the project needs is in its record, not on one computer

**As a** developer, continuing work another person or session started  
**I want to** find what the work rests on (its sources, the settings it depends on, who holds a
contact) in the issue and the repository, never only on one computer or in one session  
**So that** I can check a decision and carry the work on without asking the person who left it

- [ ] `AC.4.1.1` A source a decision rests on is in the repository where its licence and
  confidentiality allow, otherwise linked at a lasting address; one that can't be shown is cited by a
  description and the role that holds it
- [ ] `AC.4.1.2` No record cites a source by a path on a member's computer
- [ ] `AC.4.1.3` A setting the work depends on is in a committed file, never only in one computer's
  configuration
- [ ] `AC.4.1.4` An outside person's contact details are where the project keeps personal data, and
  the record names the role that holds them
