---
name: adoption
description: How a project takes wow's defaults and keeps them current - weighing each skill and its stack's and places' skills before the first sync (taken or skipped, with why), WOW.md's settings, differences, Skills not taken and its own skills' lines, scripts/sync.ts with --check and --asks, the gate and scripts/gate.local.ts, what .wow/ holds, moving a project's own skill onto wow's with skills:overlap --beside, a skill new in wow weighed rather than synced, GitHub's setup (types, fields, labels, milestones, the Project's Status, views and workflows, rulesets, versions, access, agents' own account and token), the team's hooks, roles and meetings, and the first weeks. Use when adopting wow in a repository, syncing a project or checking it against wow, weighing a skill --check shows as new, moving a project's own skill onto wow's, writing WOW.md's skip or differences, or setting a repository up on GitHub.
---

# Adopting wow

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`stack`, `places`, `skip`, `roles`) and replaces the rules it names. Where they
disagree, `WOW.md` wins; where it's silent, this skill holds. A difference found on the way goes into
`WOW.md`, never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

wow is a set of **defaults**. A project takes them with a script and writes only where it differs, in
its own `WOW.md`. The defaults improve in one place, and each project gets them by syncing again. The
commands below run from a clone of wow, with the project cloned beside it.

## Defaults and differences

| What | Where | Who changes it |
| --- | --- | --- |
| The default way of working: skills, templates, scripts | wow | A PR to wow, for what every project would want |
| Copies of the skills (wow's, and its technologies'), GitHub templates and wow's scripts | The project, stamped with wow's commit | Only `scripts/sync.ts`; never edited there |
| What's unique or different | The project's `WOW.md` | The project, in its own branches |
| The project's own skills, checks and hooks | The project (`.agents/skills/`, `lefthook.yml`) | The project |
| The product's words | The project's `docs/glossary.md` | The project, in the branch that adds or renames a concept |

`WOW.md` has two parts:

- **Settings**, in its front matter: the issues' repository, the Project, the iteration, the command a
  branch passes before its PR, CI, the languages, the changelog (Releases only, or a file too), `stack`,
  the technologies whose skills it takes too, `places`, where it works, and `skip`, the synced files the project keeps its own of
  and the skills it doesn't take. The skills read them instead of guessing.
- **Differences**, each naming the default it replaces (the skill and its heading), what the project
  does instead, and why. And **additions**: the project's own skills, each with its line, and rules
  (`documentation` skill, [A rule's home](../documentation/SKILL.md#a-rules-home)).

**wow's files name no project.** Its skills, templates and docs use made-up examples; a project's
details (its names, people, repositories, decisions) stay in its own repository, though wow's issues
and PRs may name and link them. A difference several projects share becomes a default, proposed to wow
in general words, with its companion issue in the project labelled `needs: wow`, each linking the other
([the retro](../sprint/SKILL.md#the-retro), which quality assurance runs).

## 1. Weigh

Before anything is copied, an agent reads the repository and proposes what to take; the people who
own the project decide.

- **wow's skills,** each taken or skipped, with why, from what the repository shows: who uses it (only
  the team, or people outside it), its languages, whose data it keeps, an interface for people or not,
  its stack, and its `.mcp.json`. `ux` with no users beyond the team, `design` with no interface for
  people and `privacy` with no personal data at all are the usual skips; `languages` and
  `countries` are taken even by a product in one language and one country, which still writes
  numbers and stores money and days. A skill skipped takes its gate with it ([gate.md](gate.md)).
- **Its technologies' skills,** for each of wow's `stack/` the project uses (its framework, its
  database, a library): listed under `stack:` in `WOW.md`, and their skills weighed as wow's are.
  Each one's `README.md` is read too: what it assumes, and its
  sources from elsewhere (a docs MCP server, a skill pack) with the pin wow last read, the skills
  taken and which rule holds where they overlap wow's (its From elsewhere).
- **Its places' skills,** for each place in wow's `places/` the project works in (the glossary's
  *place*): listed under `places:` in `WOW.md`, each one, since the sync doesn't follow what a place
  assumes (a member state's assumes `eu`, so a project there lists both). Each one's `README.md` is
  read, and its skills weighed, as a technology's are.
- **What it still lacks:** its stack's skills from the framework's or database's own community (a
  published skill pack, its agent guidance, a docs MCP server) where `stack/` doesn't record them yet,
  and the skills only it can write.

The answer goes into `WOW.md` (step 2) before the first sync.

## 2. WOW.md

Started from wow's `templates/WOW.md` (`cp templates/WOW.md ../<project>/`), before the sync, so the
sync copies only what was taken.

- [ ] Fill in the settings. [`wow:`](wow-repository.md) is the repository the project syncs from: its
      organisation's wow repository where there is one, not the template's. `ci: on` unless the
      project's check needs services and it keeps its own workflow (3. Sync, The check in CI).
- [ ] Each skill not taken in step 1, in two places: its directory under `skip`, ending in `/`, so a
      file wow adds to it later stays out too; and why, under **Skills not taken** in Differences, so
      the next person or agent reads it as a choice rather than a gap.
- [ ] Write the differences the project already has, each with why. One against a technology's
      skill is written the same way, naming its rule.
- [ ] Each skill of the project's own, its line under Additions
      ([A rule's home](../documentation/SKILL.md#a-rules-home)): `check-skills.ts` refuses one
      without it once the project is synced.
- [ ] `AGENTS.md` links to it: "How this project works: `WOW.md`, over the defaults of wow.
      The subagents a skill names (the review, a search) count as the person's request to start
      them." (A tool's default, such as no subagent unless asked, wins over a skill but not over
      `AGENTS.md`.) `CLAUDE.md` holds only `@AGENTS.md`.

A project whose only users are the team, without `ux`:

```markdown
---
skip:
  - .agents/skills/ux/
---

## Differences

### Skills not taken

- `ux`: its only users are the team.
```

## 3. Sync

Needs Node 26 or later, which `pnpm install` in wow brings (`package.json`'s `devEngines`), and the
[GitHub CLI](https://cli.github.com), signed in with the `project` scope for step 5 and the `workflow`
scope to push the sync's branch, which changes `.github/workflows/` (the person runs `gh auth refresh -s project,workflow`).
Once synced, `node .wow/scripts/doctor.ts` in the project checks these, pnpm, lefthook's hooks and
`WOW.md`'s `check`, saying what to do for each that fails, and warns where the pnpm on the PATH is of
another major than `package.json` pins; it changes nothing. A Node too old to run it
at all stops with `ERR_UNKNOWN_FILE_EXTENSION`.

**A new repository starts its default branch, `main`, first,** so the sync's PR has a base: the
pre-push hook refuses pushing `main` itself (digib/wow#351). The person creates it with a README, since the
agents' account may not create repositories:

```bash
gh repo create <owner>/<project> --private --add-readme --clone   # or GitHub's "Add a README file"
# one already created empty: its README through the contents API ("# Project" and a newline)
gh api -X PUT repos/<owner>/<project>/contents/README.md -f message='docs: Start the repository' -f content=IyBQcm9qZWN0Cg==
git fetch && git switch main
```

Where the organisation's default named it otherwise, it's renamed, since wow's push guard knows only
`main` (digib/wow#417): `gh api -X POST repos/<owner>/<project>/branches/<branch>/rename -f new_name=main`. A
sync already committed in the clone, with no history shared with `main`, moves onto it with
`git fetch && git rebase origin/main`.

```bash
node scripts/sync.ts ../<project>            # copies the skills and GitHub templates, starts lefthook.yml, .markdownlint-cli2.jsonc and docs/glossary.md (and WOW.md, if it isn't there)
node scripts/sync.ts ../<project> --check    # up to date, behind, edited in the project, or new, and what wow merged since; exit 1 if not current
node scripts/sync.ts ../<project> --asks     # only what wow asks since the last sync, as the sync PR's tasks (--json for a script); changes nothing
```

**What it copies:** the gate ([gate.md](gate.md)), every skill (with the files beside each: templates and
checks), the issue forms, the PR template, and the version tagging, PR body and check workflows with their
scripts: every file under `.agents/skills/` and `.wow/scripts/`, read from wow's folders, so a file
added to a skill goes with it. With `stack:` in `WOW.md`, each listed technology's skills too, from
`stack/<technology>/` into `.agents/skills/` beside wow's; a technology wow lacks, or two skills of one
name, is refused before anything is copied, as is a skip of a skill every project with code takes, in a
project with a package manifest. With `places:`, each listed place's skills the same way, from
`places/<code>/`. A technology's or a place's `README.md` isn't copied: it's named, to weigh, when it's
first listed and again once wow changes it.

**The check in CI** (`.github/workflows/wow-check.yml`, digib/wow#505) runs `WOW.md`'s `check` on every
PR through `.wow/scripts/check.ts`, so the taken skills' gates on the branch run too: what the hooks
hold on a machine where they're installed, for a PR from one where they aren't, a fork's among them,
with a read-only token. Its job, `wow check`, is what the default branch's ruleset requires (step 5);
it fails rather than skips when it can't run. It installs with pnpm (by Corepack) and runs on GitHub's
Ubuntu runner with Chromium where the project has Playwright, and nothing else, so a project whose check
needs services (a database, another browser, more runners than one) keeps its
own workflow, with its own file name (wow's never collides with a `ci.yml`), says `ci: off` in `WOW.md`
and why under Differences, and the sync leaves wow's out, as a skipped file; one synced while `ci` was
on is named, to remove with its line in the ruleset.

**What `wow check` can't hold:** it runs the PR's own code, its `WOW.md`, runner and gates as the
branch has them, since a workflow that ran wow's from `main` on a fork's code would hand that code a
writing token. A PR that changes its `check:`, `.wow/` or a skill's `gate.ts` can pass by changing
them, so the person approving reads a change there as a change to the check itself.

**What it records:** each copy is stamped with wow's commit, and `.wow/version` holds what it wrote, so
`--check` tells a copy edited in the project from one that's only behind, and a sync refuses to
overwrite an edited copy (`--force` does). It records wow's commit too, so each later run prints what
wow merged since, every change with what it asks of the project beyond the copy (its `Projects:`
lines); `--asks` prints only those lines, each a task under its PR and the version it was released in,
oldest first, for the sync's PR. A file a sync brought before and wow no longer ships is named, for
the project to remove. A renamed skill is taken at its new path, a `skip` of the old one holding;
its old copies are named `gone` until removed. Where the repository it syncs from took the core by a
hop ([wow-repository.md](wow-repository.md#taking-the-core-the-hop)), it records the core's version and
commit, and names the versions taken since the last sync.

**The first run** starts `WOW.md`, `lefthook.yml`, `.markdownlint-cli2.jsonc` and `docs/glossary.md` from `templates/`, and makes
each coding agent's links (Claude Code's `.claude/skills` to `.agents/skills`); those are the project's from then on. A file the project already
had counts as edited: list it under `skip` in `WOW.md` to keep its own, or `--force` to take wow's.
Sync never deletes: a skill synced before and skipped now stays until the project removes it in its
own branch.

**The gate** holds an agent to the checks a person is held to, and wow's deny rules keep
secrets and destructive `gh` commands out of its reach. The sync merges both into the settings of each
coding agent `WOW.md`'s `coding-agents:` names, through that agent's adapter (Claude Code's where it
names none); a project's own rule goes in `scripts/gate.local.ts`. What each refuses, what holds under
any agent and what only the gate guards: [gate.md](gate.md).

**The product's other repositories,** `WOW.md`'s `repos:`, are checked by the sync and opened to each
coding agent as its adapter says: [repos.md](repos.md).

**`.wow/` is wow's:** its scripts (`.wow/scripts/`, ES modules by their own `package.json`,
`documentation` skill), the coding agents' adapters (`.wow/coding-agents/`) and the sync's record (`.wow/version`), nothing the project edits; a
project's own file never goes there, an extension of wow's included. What wow syncs stays outside it only where a tool reads it from a fixed place: the skills in `.agents/skills/`, where
agents read them; the issue forms, the PR template and the workflows in `.github/`, where GitHub reads
them; each coding agent's settings and rules where it reads them (Claude Code's `.claude/settings.json`,
Codex's `.codex/hooks.json` and `.codex/rules/wow.rules`); and lefthook's pre-push script,
`.lefthook/pre-push/wow.sh`, where lefthook reads it. The project's own files stay at
its root too: `WOW.md` beside `README.md` and `AGENTS.md`, and `lefthook.yml`. A project synced before
`.wow/` existed has its scripts in `.github/scripts/` and its record in `.wow-version`: the next sync
takes both, moving the scripts as it moves a renamed skill, and the project points its `lefthook.yml`
at `.wow/scripts/check-message.ts`.

**A skill the project already had** (its own `testing` from before wow's) is read beside wow's before
its first sync, so no rule the project relies on is lost:

```bash
pnpm run skills:overlap --beside ../<project>/.agents/skills/testing/SKILL.md .agents/skills/testing/SKILL.md
```

It prints each paragraph (a table row by row, each with its header) with its closest on the other side
and their score, in three groups: **matched** (the project's copy goes, or it does it differently, a
difference in `WOW.md`), **only in the project** (where the `documentation` skill's
[A rule's home](../documentation/SKILL.md#a-rules-home) puts it: its own skill, or proposed to wow), and
**only in wow** (new to the project, nothing to move). The groups are suggestions, which a person reads
and decides, as the `documentation` skill says for every pair ([overlap.md](../documentation/references/overlap.md)).
Its report quotes the project's text, so it stays in the project, never in wow. Then, in the project's
branch, its own paragraphs are moved and its differences written, its old skill's directory is
removed, and the sync copies wow's as new. No `--force`, which would overwrite every edited copy at once.

**A rule proposed to wow waits in the project** until wow's change merges and a sync brings it: in its
`<project>-<area>` skill, in the project's terms, each such line naming the companion issue (`needs:
wow`) that removes it then. Dropped before wow says it, it's lost for weeks; kept with no issue named,
it's said twice once the sync brings wow's.

The copies pass markdownlint at its defaults, line length (MD013) aside, as wow's own check makes
sure: a project's Markdown lint needs no exceptions for them. One that fails there is a bug in wow,
fixed there rather than ignored in the project.

**Later syncs:** each sprint's grooming runs `--check` ([preparing the planning](../sprint/preparing.md), step 6);
a sync is a branch and a PR in the project like any other change, its tasks from `--asks`. **A skill
wow added since the last sync** shows as `new`, not `behind`: none of its files has been synced there,
so it's a decision rather than an update. It's weighed as in step 1, then synced or listed under `skip`.

- [ ] `WOW.md`'s `check`: what a branch passes before its PR (its tests, lint, the checks below), run by
      `node .wow/scripts/check.ts`, which the pre-push hook calls; `package.json`'s `check` may call
      the runner, never the other way round.
- [ ] `lefthook.yml`: the project's lint commands (the template's `lint` is commented out, so a project
      without eslint can commit its first sync; uncomment or replace it); `lefthook install`. A tool
      of the project's that installs git hooks of its own is called from lefthook's instead, its own
      off, as its technology's `README.md` in wow's `stack/` says (digib/wow#483).
- [ ] `markdownlint-cli2` as a dev dependency (`pnpm add -D markdownlint-cli2`), before the first
      sync's commit: the template's `markdown` command lints what the sync stages. The sync starts
      `.markdownlint-cli2.jsonc` (the defaults without line length, which the copies pass); it's the
      project's own from then on.
- [ ] `docs/glossary.md`: the made-up rows replaced by the product's concepts (`documentation` skill,
      One word for one thing).
- [ ] Where it has a product to describe, its own `<project>-architecture` skill, named in `WOW.md`'s
      Additions: the context, the parts and the layers as diagrams, and its first quality
      requirements, each a number. A `docs/architecture.md` it already has is moved into it, and the docs' index links the skill.
- [ ] `package.json` names Node 26 or later, which the synced scripts (TypeScript, run by Node as they
      are) need and the synced workflows read (`actions/setup-node`'s `node-version-file: package.json`):
      `"devEngines": { "runtime": { "name": "node", "version": "26.x", "onFail": "download" } }`, as
      wow's own does, and `"engines": { "node": ">=26" }`. With `ci: on`, its `packageManager` names pnpm
      (`"packageManager": "pnpm@<version>"`) and `pnpm-lock.yaml` is committed: `wow check` installs
      with them and fails without either.
- [ ] Its `check` runs the synced skills' checks: `documentation`'s `check-skills.ts`
      ([Skills](../documentation/SKILL.md#skills)) and, where it takes them, `ux`'s `check-stories.ts`
      and `accessibility`'s `check-accessibility.ts`.

## 4. Tools and the stack

- [ ] The tools for agents, the skill packs taken in step 1 and the project's own skills, each where
      the `documentation` skill puts it and named as it says ([Where things go](../documentation/SKILL.md#where-things-go)).
- [ ] Where it has end-to-end tests, the fixture that fails a test on a page's own errors, every spec
      importing from it and the lint rule refusing the runner's own `test`
      ([testing](../testing/SKILL.md#a-pages-own-errors-fail-its-test)).

## 5. GitHub

What a project sets up on GitHub once, by script and by hand, the rulesets and
[agents' own account](agents-account.md) among it: [github.md](github.md).

## 6. The team

- [ ] Each person installs [lefthook](https://lefthook.dev) and sets GitHub's notifications: email for
      mentions and assigned issues, at least. `node .wow/scripts/doctor.ts` in their checkout passes.
- [ ] The meetings in everyone's calendar ([the sprint](../sprint/SKILL.md)), or in `WOW.md` what
      replaces them (one person with agents plans and looks back alone, in one session).
- [ ] Who holds each [role](../sprint/SKILL.md#roles), by GitHub login, in `WOW.md`'s `roles`:
      the required ones always, quality assurance and the designer only where the team agreed them.
- [ ] The first sprint's issue, from its form.

## 7. The first sprints

- **Sprint 1:** plan only what's certain; the retro looks at the process more than the work.
- **Sprint 2:** the Definitions of Ready and Done adjusted, in `WOW.md`, from what sprint 1 showed.
- **Sprint 4:** a longer retro: which steps to keep, drop or add. What closed, from the Project's Insights,
  now over enough sprints to compare.
