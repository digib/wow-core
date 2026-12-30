# What the sync records and says

Beside `adoption`'s `SKILL.md`, whose 3. Sync links here: what `scripts/sync.ts` records in a
project, what each line it prints means, and what the project does about it.

## What it records

Each copy is stamped with wow's commit, and `.wow/version` holds what it wrote, so `--check` tells a
copy edited in the project from one that's only behind, and a sync refuses to overwrite an edited
copy (`--force` does).

It records wow's commit too, so each later run prints what wow merged since, every change with what
it asks of the project beyond the copy (its `Projects:` lines). `--asks` prints only those lines,
each a task under its PR and the version it was released in, oldest first, for the sync's PR.

Where the repository it syncs from took the core by a hop
([wow-repository.md](wow-repository.md#taking-the-core-the-hop)), it records the core's version and
commit, and names the versions taken since the last sync.

## The first run

The first run starts `WOW.md`, `lefthook.yml`, `.markdownlint-cli2.jsonc` and `docs/glossary.md` from
`templates/`, and makes each coding agent's links (Claude Code's `.claude/skills` to
`.agents/skills`); those are the project's from then on. A file the project already had counts as
edited: list it under `skip` in `WOW.md` to keep its own, or `--force` to take wow's.

## Its lines

Each line starts with the file's state. `--check` prints one for every file and exits 1 unless all
are current; a plain sync prints what it did, and exits 1 where it refused something.

| Line | What it means | What the project does |
| --- | --- | --- |
| `current` | The copy is wow's | Nothing |
| `behind` | wow changed it since the last sync | The sync copies it |
| `new` | Never synced here: a skill wow added, or one held back (below) | Weighs it (1. Weigh): takes it, or lists it under `skip` |
| `edited` | The project changed its copy, or had the file before wow | Moves the change to `WOW.md`'s differences or a lesson for wow, or lists the file under `skip`; `--force` takes wow's, where wow still ships the file |
| `skipped` | Listed under `skip`, or left out by `ci: off` | Nothing |
| `gone` | wow moved the file or no longer ships it, and the copy is as the sync wrote it | Removes it, in its own branch |
| `kept` | An old copy the agent's settings still call | Removes it once they don't, then restarts the agent's session |
| `own` | The project's own file at a path wow had | Nothing, unless the line says wow's skill is held back (below) |

## A path wow moved or no longer ships

Sync never deletes: a skill synced before and skipped now stays until the project removes it in its
own branch. A renamed skill is taken at its new path, a `skip` of the old one holding, and a copy
left at the old path is named at every sync until it's removed. **Only `gone` is removed as it is**
(digib/wow-core#256):

- **`edited` there:** the project changed the copy before wow moved or dropped it. The sync exits 1
  until the change is moved (to `WOW.md`'s differences, or a lesson for wow) and the copy removed, or
  the path the line names is listed under `skip`, which makes the copy the project's own. Where wow
  split the folder in two, part of the change may belong to each half.
- **`own` there, wow's renamed skill held back:** the file is the project's own, there before wow's.
  Nothing of wow's renamed skill is copied beside it, and the sync exits 1 until the project decides:
  it lists wow's under `skip` to keep its own, or renames or removes its own to take wow's, read
  beside wow's first ([SKILL.md](SKILL.md#3-sync), A skill the project already had).

Every case, as the tests hold it, is wow-core's Story 21 (`docs/user-stories/sync.md`).
