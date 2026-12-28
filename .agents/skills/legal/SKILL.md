---
name: legal
description: How what a team must follow is read from its source and cited - acts and the regulations under them, a local government's regulations and decisions, an authority's guidance, standards, and an organisation's own governing documents; the text in its version in force read in the session, never memory or a summary; the law's words, an authority's guidance and an adviser's call told apart; sources by rank and by jurisdiction, another state's never; reading with .agents/skills/legal/legal.ts through each listed place's <code>-legal skill, a subagent's brief; a source beside every legal reference (act, section, version, day read, address, read or carried over); docs/sources/read.jsonl and legal-check.ts refusing a reference without one; what a person confirms. Not legal advice, and no sign anything is complied with. Use when a change, an issue, a contract, a message or a glossary entry states or relies on what an act, a regulation, a local rule, guidance or a standard says, or cites a section (§) or an article.
---

# Legal

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

**The project's own `<project>-legal` skill** holds what's only that project's: the acts its rules rest
on, with the section each rule cites, the country each applies in, and what an authority or a lawyer
confirmed. `WOW.md` names it (Additions); read it beside this one. It never repeats what this one says.

A product's rules rest on what its team must follow: acts and the regulations under them (the tax on
an invoice, how long a record is kept, what a platform reports), a local government's regulations and
decisions, an authority's guidance, standards, and an organisation's own governing documents (its
statutes, a policy its board adopted). Read from memory or from a summary, a date or a section comes
out wrong and is built on. This skill says how they're read, cited and checked. It isn't legal advice,
and nothing it records shows that anything is complied with. What personal data the law asks for is
the `privacy` skill's; a fact from outside that isn't law (a provider's price, its status) names its
source as the `documentation` skill says.

## The text, never memory

- **A statement about what a law says quotes the section in its version in force,** with that
  version's id and days, read in the session that writes it: into code, a message people read, a
  skill, a doc, an issue, or a document someone signs or files.
- **Everything else is a pointer to what to read:** memory; a web page's summary; an earlier
  session's note on an issue, even one written from the act; another repository's analysis marked
  "read that day". Each holds until it's read again, and what it dropped (a condition, a later
  version) is found only then.
- **What's read now and what's carried over are told apart,** in the answer and in the source: a
  reference not read in this session is marked carried over, with where it came from.

## Three kinds of statement

| Kind | What it is | Holds as |
| --- | --- | --- |
| The law's own words | The act's or the regulation's section, quoted | The rule, in that version |
| An authority's guidance or confirmation | The tax board's page, an answer to a question asked | How the authority applies it; cited with its address and day |
| A lawyer's or an adviser's call | A reading of the words for a case | Advice, theirs; named with who and when |

A summary of a web page is none of them.

## Sources by rank, in one jurisdiction

1. The act and the regulations made under it, of the state whose law applies.
2. The law above the state's that it applies as it is or transposes: a union's regulation, or the
   directive the act transposes.
3. That state's authority's guidance.
4. Commentary: a court's reading, an adviser's article.

The state is the one where the duty falls (where the company is registered, where the sale is taxed).
Another state's law and guidance are never a source for it: a search in a widely spoken language ranks
a larger state's authority and advisers first, and they can't verify anything for this one.

**A standard is cited as an act is** (WCAG 2.2, a national accounting standard's guidelines): its
version, the clause or the code, the day read and the address. A standard is read by its own
reader, in the skill whose rules rest on it: WCAG 2.2's by `accessibility`'s (Reading the standard).
A standard with no reader yet has its sources marked carried over.

## Reading

The publishers' pages are often scripts a fetch gets only the shell of: the interface behind such a
page is found by reading its scripts for the addresses it calls before a browser is opened, and is
asked only what the public page asks, at a person's pace, nothing behind a sign-in. The reader,
`.agents/skills/legal/legal.ts`, asks those interfaces, through a source for each place
`WOW.md` lists under `places:`: its `<code>-legal` skill, beside this one, which says how that place's
acts and sections are named, and what its reader doesn't read yet. A place listed without one, or one
not listed, is refused, naming the places it reads.

```bash
node .agents/skills/legal/legal.ts <place> <act> <section>...  # the version in force, each section whole
node .agents/skills/legal/legal.ts <place> <act> <section> --on 2027-01-01 # the version in force on a day
node .agents/skills/legal/legal.ts <place> <act> --find 'words' # every line holding the words, under its section
```

- **Each section printed** comes with the act's title, the version's id and days in force, and the
  address that opens at it, and is appended to `docs/sources/read.jsonl`, committed with what cites
  it (marked `merge=union` beside it, so two branches' readings merge, and `linguist-generated`, so
  GitHub collapses it in a PR's diff). Every reader records there: a standard's too. `--find`
  records nothing.
- **A later version is named** when one is published: a rule that outlives it is read in it too
  (`--on` its first day), and says which version holds from when.
- **A reading is recorded on the place's day,** in its time zone, whatever the machine's.
- **A place with no source yet** has its acts read by hand from its publisher, each source marked
  carried over, until its `<code>-legal` skill brings one.

**A subagent given a legal reading,** or a round on one (`session`, Building), gets a brief whose
first lines name the jurisdiction and the domains it may open (that state's gazette and authorities,
and those of the law above it, as the place's skill names them), forbid a general web search, give it
the reader and the place's skill, and ask for every address it opened, listed. Its answer is carried
over until the session reads the sections it cites.

## Citing

A source is one line: the act, the section, the version, the day read, the address with the
section's anchor, and `read` or `carried over`. It stands beside the reference, or in a Sources table
of the same file, or of a file the reference links to:

```markdown
An event's ticket is refunded within 14 days of its cancellation (EVA § 12 lg 2).

| Act | Section | Version | Read | Address | |
| --- | --- | --- | --- | --- | --- |
| EVA | § 12 lg 2 | 2026-117 (2026-10-01 to 2026-12-31) | 2026-12-08 | <https://gazette.example/act/2026-117#s12-2> | read |
| EVA | § 12 lg 4 | 2026-117 | 2026-11-27 | <https://gazette.example/act/2026-117#s12-4> | carried over from an analysis on the issue |
```

```ts
// EVA § 12 lg 2, version 2026-117, read 2026-12-08: https://gazette.example/act/2026-117#s12-2
```

The act, its address and its sections here are made up (the Events Act, EVA); how a place's are
written is its `<code>-legal` skill's.

- **Everywhere a legal statement lands:** code comments, the text a product shows, skills, docs,
  issues' bodies and comments, a contract's draft. A file that can't hold a source (a message file in
  JSON) has its sources in `docs/legal/sources.md`, which counts for every file.
- **A body for GitHub** (an issue, a PR, a comment) has its sources beside its references or in
  `docs/legal/sources.md`: a link in it isn't followed, since GitHub doesn't open a relative one.
- **A range or a list in a source** (`Art. 44–49`, `§ 5 and 6`) claims each section in it, and each
  is read.
- **A glossary entry naming a legal concept** is a legal statement: its word is the act's, with the
  section that defines it (`documentation` skill, One word for one thing).
- **The address opens at the section:** the version's address with the section's anchor,
  never the act's front page or a link that moves to whatever version
  is in force.

## What's checked

[legal-check.ts](legal-check.ts), beside this skill, reaches the check's runner and the gate
through [gate.ts](gate.ts), which they load where the skill is taken (`adoption` skill, gate.md's A skill's gate):
in the pre-commit hook (`check.ts --commit`), before `WOW.md`'s `check` on what the branch adds since
`main`, and in the gate on a body `gh` posts (an issue, a PR, a comment). A project that skips the
skill is held to none of it. It refuses, naming the line:

- **A legal reference without its source:** a section sign with a number, or an article with one on a
  line naming an act by its kind, its name or its number (the check's list: a regulation, a directive,
  a treaty, a number as 2016/679), added with no
  source for that section beside it, in its file, in a file it links to, or in `docs/legal/sources.md`.
- **A source marked read that wasn't:** `docs/sources/read.jsonl` has no reading of that section, in the
  version its address names, on one of its days. Which version an address names is its place's source's
  to say, a place listed or not: an address no place's skill taken knows is refused. `read` can't be written from memory; what wasn't read
  in a session is `carried over`.
- **A record left at `docs/legal/read.jsonl`,** where it was kept before every reader shared it: it's
  moved to `docs/sources/read.jsonl` with `git mv`, its `.gitattributes` line with it. A reader run
  moves its readings itself.

Only added lines count, a moved file's included, so a file's old references are read when they're
next changed. Code in Markdown and in a body (`…` and fenced blocks) is an example, not a reference.
A file holding the marker `legal-check: skip-file` outside code isn't read (an act's own text recorded
for a test); a body always is. What a machine can't tell,
a sentence stating law with no section, is the review's (`session`, Finishing 2).

**By hand** (`node .agents/skills/legal/legal-check.ts`), the modes read different lines, so the mode
is chosen for what the run is to show:

- **`--commit <file>...`** reads what's staged in the files given, as the hook does. It names a file
  with nothing staged, and fails when none has any, since it read nothing.
- **`--since [<base>]`** reads what the branch adds since `main` (else `origin/main`), or `<base>`, the
  working directory included: lines already committed.
- **`--body <file>`** reads a body for GitHub (an issue, a PR, a comment), whole.

## What stays a person's

**A reading that money, a contract or a duty to an authority rests on** is confirmed by the authority
or a lawyer before it's relied on. The question is asked as "is this reading right", the sections
quoted, never as an open question: what the act answers isn't asked. Who confirmed it, and when, is
recorded beside the source, as the second or the third kind of statement.

## Where it's recorded

- **On the issue,** as it's read: the sections, their versions and the day, so the next session finds
  what was read rather than reading it again, and reads it again before building on it.
- **A product's own law** (the acts its rules rest on, by country) in its `<project>-legal` skill, each
  rule's sources in the table beside it.
