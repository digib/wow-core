---
name: documentation
description: How docs and skills are written - where each thing goes (README.md, AGENTS.md, WOW.md, docs/, skills, tools and skill packs for agents, issues for plans), one word for one thing (the glossary, a new concept's row, a rename in one change, wow's own glossary), a rule's home, adding or changing a skill (the Agent Skills specification's fields and limits, files beside it, one home for each rule, skills:overlap's pairs), Mermaid diagrams, sentence case and proper names, Markdown that passes markdownlint. Use when writing README.md, AGENTS.md, WOW.md, docs/glossary.md, a skill or other Markdown, naming or renaming a concept, drawing a diagram, adding an MCP server or a skill pack, or reading skills:overlap.
---

# Documentation

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`check`, `languages`) and replaces the rules it names. Where they disagree,
`WOW.md` wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`,
never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](references/glossary.md).

**The project's own `<project>-documentation` skill** holds what's only that project's: its documents
and what each one covers, where text people read in the product lives, its proper names. `WOW.md` names
it (Additions); read it beside this one. It never repeats what this one says.

Docs are in the language `WOW.md`'s `languages` gives them (`docs en`). The examples are made up (an
event search, its venues and tickets).

## Where things go

- `README.md`: what the project is, how to set it up, links to the rest.
- `AGENTS.md` and `.agents/skills/`: how to work here, for people and agents alike. `AGENTS.md` is what
  every agent reads first: what the project is, its commands, the working agreements. `CLAUDE.md` only
  includes `AGENTS.md`; for Claude Code, `.claude/skills/` links to `.agents/skills/` (its adapter, `adoption`'s `gate.md`).
- `WOW.md`: where the project differs from wow's defaults, and its own skills by name (A
  rule's home, below).
- **Tools and skill packs for agents** (an MCP server, a CLI agents run, a framework's published
  skills): where each is written, and how a pack is pinned and read before it's installed, are in
  [references/tools-and-packs.md](references/tools-and-packs.md). Read it before adding one.
- `docs/`: what's built, indexed in one place (`docs/README.md`, or `README.md`'s table while they're
  few); each new document gets its line there. One
  document per area (the data model, background jobs), linking the skill for how to
  work in that area rather than repeating it.
- `docs/glossary.md`: the product's words, one row a concept (One word for one thing, below).
- **Plans, ideas, one-off analyses and status reports go in issues**, not in the repository. Only what's
  built is documented as built; what's planned is an issue until it is. What a plan asks of today's
  code is a line in the project's architecture skill linking that issue: "Event search keeps venues in one table until #31 decides on maps".
- **A source a decision rests on** goes in the repository where its licence and confidentiality allow,
  and is otherwise linked at a lasting address. One that can't be shown there (a private document cited
  from a public repository) is cited by a description and the role that holds it ("the venues' contract,
  held by the product owner"), never by a path on a member's computer (`principles`, 1).
- **A setting the work depends on** goes in a committed file, never only in one computer's
  configuration.
- **An outside person's contact details** (a supplier's) go where the project keeps personal data
  (`privacy`, What's personal data), and the record names the role that holds them.
- **Another place the project agrees on** (a shared drive, a wiki) is a difference in `WOW.md`.
- **The architecture is the project's own skill,** `<project>-architecture`, not a document in
  `docs/`: the index links it.

### A rule's home

A rule or a skill about to be written is asked these in order, and goes to the first that answers yes:

| Asked in order | Home | Named |
| --- | --- | --- |
| 1. Would any project want it, whatever its technology? | wow's skill of its area, or a new one | `<area>` |
| 2. Would any project on this technology, or in this place, want it? | That technology's skill in wow's `stack/`, or that place's in `places/` (the glossary's *place*) | `<technology>-<part>`, `<place>-<part>` |
| 3. Is it this project's facts (its files, commands, names, numbers) in an area wow or the stack has a skill for? | The project's own skill beside it | `<project>-<area>` |
| 4. Is it an area only this product has (its domain, its business rules)? | A skill of the project's own | A plain name neither wow nor the stack uses |
| 5. Does the project do one of wow's or the stack's rules differently, on purpose? | A difference in `WOW.md`, with why | |

- **1 and 2 are wow's:** wow's issue in general words, with its companion in the project (`sprint`
  skill's `retro.md`, Where each lesson goes). Until it merges, the rule waits in the project's own skill (`adoption` skill,
  3. Sync).
- **3 and 4 are the project's,** each skill started from [skill-template.md](skill-template.md) and
  given its line in `WOW.md`'s Additions: its name in backticks, and for 3 the skill it's beside and
  what it holds, for 4 why the area is only this product's. One that can't say why is a candidate
  for 1 or 2, and gets wow's issue. `check-skills.ts` refuses a skill that isn't wow's and that
  Additions doesn't name; one under `skip` is answered for by Skills not taken.
- **In doubt, the project's own first:** a rule whose reach isn't clear yet starts in 3 or 4, its
  line in Additions saying "candidate for wow" or "candidate for the stack". A second project
  wanting it is what moves it, so wow doesn't fill with one project's guesses.
- **Asked again each month, and 5 for a technology's skill:** in
  [references/rules-home.md](references/rules-home.md).

## One word for one thing

Each thing the product has is called by one word, the same in issues, code, data, messages and docs:
the glossary's (`docs/glossary.md`, started by wow's sync). Once a word is in use, changing it takes a
rename (below), so a concept's word is chosen before it's used.

- **Its row:** the term, in the docs' language (`WOW.md`'s `languages: docs`), and what it is; its name in the code and the data;
  its message key; the words not to use for it; its term in a standard vocabulary, where one fits
  (the project names which, as schema.org for a web product's things). A term naming a legal concept
  is the act's own word, its row citing the section that defines it, in the version read.
- **Each language's word is its message,** under that key in the message files, never
  a column here: the message files already hold every language and are checked for each key, so a
  new language adds messages, not columns.
- **A new concept gets its row** in the branch that introduces it, before its table, its messages or
  its story use the word.
- **A rename is one change:** the glossary and everything using the word, code, data, messages and
  docs, in the same branch.
- **The roles are listed once, at the top of the stories' index** (`ux` skill). The glossary links
  that list rather than repeating it.
- **wow keeps the rule too:** its own words are in [references/glossary.md](references/glossary.md),
  each once, and every skill uses them as the glossary defines them.

## Skills

Skills follow the open [Agent Skills specification](https://agentskills.io/specification), so any coding
agent that reads it can use them. Where a new one goes is asked first ([A rule's
home](#a-rules-home)); a project's own starts from
[skill-template.md](skill-template.md). [check-skills.ts](check-skills.ts), which `WOW.md`'s `check`
runs (`node .agents/skills/documentation/check-skills.ts` from the root), refuses a skill in
`.agents/skills/` that breaks a limit below on its front matter, its body or its files, and one of the
project's own that `WOW.md`'s Additions doesn't name; the rest is checked by hand. Its
[gate.ts](gate.ts) refuses the same at a commit, of the own skills it touches as staged, and on the branch. The limits are
wow's choice, from the specification's recommendations. When adding or changing one, check:

- **Its folder** is `.agents/skills/<name>/`, linked into `.claude/skills/` for Claude Code (once, for the whole folder).
- **`name`** is the folder's name: lowercase letters, digits and single hyphens, at most 64 characters.
- **`description`** is at most 1024 characters, saying what it covers and when to use it, with the words
  a task would bring (a file, a command, a table): it's all an agent reads before choosing the skill. A
  new section changes it too.
- **Its body** stays under 500 lines and about 5000 tokens (its characters after the front matter, / 4): it's read whole each time the
  skill is used. Detail only some tasks need goes in a file beside it, named in `SKILL.md` by its path
  (`session/handoff-comment.md`), so it's one level from it; where there are several, in the
  specification's `references/`, each file one thing and its line in `SKILL.md` saying when to read
  it. The check refuses a Markdown file beside `SKILL.md` that it doesn't name (a README, LICENSE or
  CHANGELOG, and what's under `node_modules/` or a hidden folder, aside), and a link or an image, in
  `SKILL.md` or a file beside it, to a file of the skill that isn't there, its name's case included.
  A link is read from the file it's in, as Markdown reads it, or from the skill's root, as the
  specification writes it; one in code or a comment is an example, not followed.
- **Its room:** the check warns, and passes, where a skill of the repository's own is over 90 % of
  either limit (`check-skills.ts --near` lists them), and its split into files beside it is planned at
  grooming (`sprint`'s `preparing.md`). A branch that would cross a limit doesn't trim other text to
  fit: it says the least it can, its detail in a file beside `SKILL.md`, and the split is an issue of
  its own.
- **Its scripts** sit beside `SKILL.md` when only this skill uses them, importing the synced scripts by path
  (`../../../.wow/scripts/`); what it refuses at a commit, on the branch or in a body for GitHub is its
  `gate.ts` (`adoption` skill, gate.md's A skill's gate). A `package.json` of `{ "type": "module" }`
  beside them lets Node run them quietly whatever the project's own says (digib/wow#202).
- **One home for each rule,** in docs as in skills: link to what says it instead of repeating it. A
  rule lives in the skill of its area, and others name that skill
  (`testing` skill, Verify against main) rather than repeating it. Another may say what to do in a few words beside
  the name, never the rule's detail (its lists, values and exceptions), which is what drifts. A new
  skill gets its line in `AGENTS.md`'s skills. A copy that gets in anyway is found by comparing the
  skills by meaning (`pnpm run skills:overlap`); how its pairs are read is in
  [references/overlap.md](references/overlap.md).
- **Its opening** is the others' word for word, and so is its paragraph on the project's own skill
  where an area has one to add: "**The project's own `<project>-<name>` skill** holds what's only that
  project's: …", ending "`WOW.md` names it (Additions); read it beside this one. It never repeats what
  this one says." wow's tests refuse a skill of its own that differs, naming the skill.
- **Front matter only of the specification's fields** (`name`, `description`, `license`,
  `compatibility`, `metadata`, `allowed-tools`), in its shapes: `metadata` a map of keys to text, the
  rest text on one line, `compatibility` at most 500 characters. The check refuses any other. The
  skill stays neutral about the agent: what to do and check, not only one agent's command or tool,
  and no field only one tool reads where the text can say the same.
- **A practice grown in a project is looked at there first:** before it moves into a skill, check how it
  held up, counting what it links or lists by hand and whether those still agree. A hand-kept index
  that no longer matches its files moves as a rule a check holds, or as a list made from the files,
  never as it was written.
- `WOW.md`'s `check` passes.

## Diagrams

- Mermaid in a fenced `mermaid` block, which GitHub renders: `flowchart` for a system or a flow,
  `sequenceDiagram` for who calls whom, `stateDiagram-v2` for statuses, `erDiagram` for tables.
- A diagram where it explains more than prose: how pieces connect, an order of steps, statuses. Not for
  lists.
- **Drawn, not only told:** steps in order, a choice with branches, statuses or how things link are
  drawn beside their text, which keeps the rules a diagram can't hold. A paragraph telling one without
  its diagram is a finding of the review's simplicity check (`session` skill, Finishing).
- Real names in it (functions, tables, statuses), so it can be checked against the code, and kept in
  step with the code like the text around it.
- Short labels; quote one with punctuation (`a["Tickets (sold out)"]`). Check that it renders in the
  PR's view of the file.

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> published: publish
  published --> cancelled: cancel
```

## Principles

- **Docs change with the code:** a change that alters or removes behaviour updates or deletes its docs in
  the same branch.
- **Real values in examples** (the actual file paths, commands and ids from the code), not placeholders,
  and only examples that work.
- **A fact from outside names its source** where it's written into a skill or a doc: a provider's
  offer, terms or status, a price, a date. A link to where it's said, and the day it was read; where
  only a third party reports it, that party; where no source was found, that too. A skill is read as
  true by every later session, so a fact without a source spreads unchecked. A decision's source is the
  issue it was made on. Law and a standard are cited by the act or standard, its section, the version
  in force that was read and the day it was read.

## Style

- Headings and titles in sentence case: "Testing and quality assurance", not "Testing and Quality
  Assurance".
- Proper names spelled as their owners do: JavaScript, TypeScript, Node.js, PostgreSQL, GitHub,
  Playwright. Commands in code stay as typed (`git`, `pnpm`). The project's own skill lists its names.
- Active voice; the present tense for what the code does, the imperative for instructions.
- Full URLs, with `https://`.

## Markdown

- A language on every fenced code block (`ts`, `bash`, `json`, `yaml`, `text`, …).
- Blank lines around headings, lists, code blocks and tables; headings in order, no level skipped; `-`
  for bullets.
- No markdownlint warnings, at its defaults without line length (`.markdownlint-cli2.jsonc`), as
  `WOW.md`'s `check` runs it; `markdownlint-cli2 --fix` fixes most.
