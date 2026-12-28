---
description: What the GDPR asks of a feature holding personal data, as the privacy skill says it
---

# Privacy

What the GDPR asks of a feature that holds personal data, and what its code must do about it: held
by the `privacy` skill, each article it cites read from its source as the `legal` skill says
(`privacy`'s `sources.md`).

## Story 11: A feature holding personal data does what the GDPR's articles ask

**As a** developer, building a feature that keeps, imports or passes on personal data  
**I want to** find in the `privacy` skill each duty the GDPR's articles set for it, read from their
text: when people are told, what they may ask for and what an answer holds  
**So that** the feature tells people in time, answers a request in full and keeps what it's asked to
keep, rather than following a summary that left a duty out

- [ ] `AC.11.1.1` People whose data came from elsewhere are told what Art. 14 lists by the earliest
  of its three deadlines: within a reasonable period and at the latest a month, at the first message
  to them, and at the first disclosure to another recipient
- [ ] `AC.11.1.2` Restriction is among the rights: the data kept and otherwise used only as Art. 18(2)
  allows, and lifted only after telling the person; in the code, skipped by the retention job until
  it's lifted, kept in the person's own access and export, and lifted by an erasure they ask for; in
  the checklist for a new feature too
- [ ] `AC.11.1.3` A correction, an erasure or a restriction is passed to each recipient the data was
  disclosed to, and the person told who they are when they ask (Art. 19)
- [ ] `AC.11.1.4` An access response confirms whether anything is kept, and gives the copy and the
  information Art. 15(1)–(2) lists, saying which part the privacy policy answers and which is the
  person's own
- [ ] `AC.11.1.5` Each article the skill cites has its source in `sources.md`, marked read only where
  `docs/sources/read.jsonl` records the reading
