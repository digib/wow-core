# wow

A way of working for product teams on GitHub, where people and coding agents follow the same rules:

- Every change starts from an issue, and the issue is the record between sessions.
- Sprints are a week by default.
- A written check-in replaces the daily standup.
- Each sprint ends in a review and a retro, and the retro's lessons become rules a machine can check.

The rules are written as [Agent Skills](https://agentskills.io), which an agent reads and a person can
read too. Scripts, git hooks and GitHub workflows hold everyone to them.

It's for small teams working with coding agents. Its users so far range from one person with agents to
a team of a few. It's opinionated: every rule is a default, and a project writes where it differs in a
file of its own, `WOW.md`.

wow is written and held by Tormi Tabor under the MIT licence. It's in Digib's organisation on GitHub for
the organisation's features, and Digib's own projects run on it.

## What's in it

| Skill | What it's for |
| --- | --- |
| [principles](.agents/skills/principles/SKILL.md) | The principles the rest follows from, and how much to build |
| [sprint](.agents/skills/sprint/SKILL.md) | The roles and the sprint: planning, the check-in, refinement, review, retro |
| [session](.agents/skills/session/SKILL.md) | One issue from start to handoff, with the Definitions of Ready and Done |
| [analysis](.agents/skills/analysis/SKILL.md) | A question ending in decisions, with an independent second reading |
| [git](.agents/skills/git/SKILL.md) | Branches, commits, versions, PRs |
| [issues](.agents/skills/issues/SKILL.md) | Issues, their types, fields and labels, milestones, the Project |
| [testing](.agents/skills/testing/SKILL.md) | How a change is shown to work |
| [documentation](.agents/skills/documentation/SKILL.md) | How docs and skills are written, and the glossary |
| [adoption](.agents/skills/adoption/SKILL.md) | Taking wow into a project and keeping it current |
| [ux](.agents/skills/ux/SKILL.md) | User stories, journeys, feedback, the interface for people |
| [design](.agents/skills/design/SKILL.md) | How the product looks: tokens, components, contrast |
| [accessibility](.agents/skills/accessibility/SKILL.md) | WCAG 2.2 at level AA: each criterion's check, what the core adds, the checks that fail, the record |
| [privacy](.agents/skills/privacy/SKILL.md) | Personal data and the GDPR |
| [legal](.agents/skills/legal/SKILL.md) | What a team must follow, read from its source and cited, and checked |
| [ownership](.agents/skills/ownership/SKILL.md) | Who owns and answers for each piece of data |
| [languages](.agents/skills/languages/SKILL.md) | The product's languages: written natively, messages, formatting, addresses |
| [countries](.agents/skills/countries/SKILL.md) | A product serving several countries: each setting from its party's country |
| [security](.agents/skills/security/SKILL.md) | What a security review checks |

Beside them:

- [`stack/playwright/`](stack/playwright/): the accessibility check, worked in Playwright.
- [`places/`](places/): the places a project can list, the EU ([`eu`](places/eu/)) and Estonia
  ([`ee`](places/ee/)), each with what's true of it for any project there: how `legal` reads its acts.
- [`templates/`](templates/): what a project starts as its own, `WOW.md` among them.
- [`.github/`](.github/): the issue forms, the PR template and the workflows.
- [`.wow/scripts/`](.wow/scripts/): the scripts a project receives. They check commits and PR bodies,
  run its check, tag versions and write release notes, and include the gate.
- [`coding-agents/`](coding-agents/): each coding agent's adapter, for Claude Code and Codex.
- [`scripts/sync.ts`](scripts/sync.ts): what copies all of this into a project.

The core's skills mention a few others in words (`architecture`, `upgrades`). Those
aren't published yet. A rule that names a skill a project doesn't have doesn't apply there.

## Requirements

- **Node 26 or later.** The scripts are TypeScript, which Node runs as it is. An older Node stops the
  sync with `ERR_UNKNOWN_FILE_EXTENSION`.
- **[pnpm](https://pnpm.io/installation) 10 or later.** wow's `package.json` names the version it's
  tested with.
- **The [GitHub CLI](https://cli.github.com),** signed in with the `project` and `workflow` scopes:
  `gh auth refresh -s project,workflow`.
- **[lefthook](https://lefthook.dev/installation/),** installed on each person's machine (`brew install
  lefthook`, for example). It runs the git hooks.
- **A coding agent:** wow is used daily with Claude Code and Codex, each in the terminal and in its
  VS Code extension. The skills and the workflow work under both. Claude Code's adapter (its hooks,
  the gate, its deny rules) is tried. Codex's is written from Codex's documentation and not yet tried.
- **A repository on GitHub,** ideally in an organisation. Issue types and fields are an organisation's
  features. A personal account works without them.

## The first ten minutes

Clone wow beside your project and install it:

```bash
git clone https://github.com/digib/wow-core.git wow
cd wow
pnpm install
```

Your project is cloned beside wow, as `../<project>`. It needs a default branch with one commit,
`main`, so that the sync's PR has a base. A new repository gets it from a README:

```bash
cd ..                                                        # the folder holding wow
gh repo create <owner>/<project> --private --add-readme --clone   # clones into ./<project>
cd wow
```

Then follow [`adoption`](.agents/skills/adoption/SKILL.md), from step 1:

1. **Weigh** each skill for your project, and say which ones it skips and why.
2. **Start `WOW.md`** from the template, and fill in its settings. Its comments say what each one is:

   ```bash
   cp templates/WOW.md ../<project>/
   ```

   `check:` is what a branch passes before its PR. A project with no tests yet can start with its
   Markdown lint, `pnpm exec markdownlint-cli2 "**/*.md"`. Then give the project an `AGENTS.md` that
   points agents to it ("How this project works: `WOW.md`, over the defaults of wow."), and a
   `CLAUDE.md` holding only `@AGENTS.md` if anyone uses Claude Code.

3. **Sync:**

   ```bash
   node scripts/sync.ts ../<project>
   ```

   This copies the skills, the issue forms, the PR template, the workflows and the scripts. It also
   starts `lefthook.yml`, the Markdown lint's settings and `docs/glossary.md`. Each copy is stamped
   with wow's commit. A copy isn't edited in the project: the next sync overwrites it, and the hooks
   refuse an edit.
4. **Commit on a branch, through the hooks.** In the project, install what the hooks run, then commit
   and push:

   ```bash
   cd ../<project>
   printf 'node_modules/\n' >> .gitignore
   pnpm init                                   # where there's no package.json yet
   pnpm pkg set engines.node='>=26' devEngines.runtime.name=node devEngines.runtime.version=26.x devEngines.runtime.onFail=download
   pnpm add -D markdownlint-cli2
   lefthook install
   node .wow/scripts/doctor.ts                 # what this machine still lacks, and what to do for each
   git switch -c GH-1-take-wow
   git add -A
   git commit -m "chore(GH-1): Take wow"
   git push -u origin GH-1-take-wow
   ```

   `package.json` names Node 26, which the synced workflows read. pnpm downloads that Node for the
   project if yours is older. The lockfile `pnpm add` writes is committed: `wow check` installs from
   both. The branch is named for an issue: open one first, or let issue 1 be wow's adoption. The
   pre-push hook runs `WOW.md`'s `check`. Once this PR has merged, the hook also refuses any push to
   `main`. Until then, `main` has no `lefthook.yml`.
5. **Set GitHub up** as [`adoption`'s `github.md`](.agents/skills/adoption/github.md) says, and open
   the PR.

After that, a session starts from an issue: "work on #12", and the `session` skill takes it from
there.

## What holds where

Some rules are held on every machine, others only under a coding agent with an adapter.

- **Git's hooks, on every machine where they're installed:**
  - a commit's message and the Markdown it adds;
  - a synced file left unedited;
  - the check passing before a push;
  - no push to `main`.

  Anyone can skip them with `--no-verify`.
- **GitHub, for every PR,** where `WOW.md` says `ci: on` and the default branch's ruleset is set up
  as [`github.md`](.agents/skills/adoption/github.md) says:
  - `wow-check.yml` runs the check again;
  - `pr-body.yml` holds the PR's body to the template, and its title to `<key>-<issue>: Description`.

  This covers a PR from a machine without the hooks, a fork's included.
- **The gate, only under a coding agent whose adapter runs it.** Claude Code's adapter is tried;
  Codex's isn't yet (its `README.md`).
  The gate refuses:
  - skipping the hooks;
  - a PR before the check has passed;
  - the check run with another command after it, whose exit code would be reported in its place;
  - deleting an open PR's branch;
  - force-pushing the default branch;
  - deleting outside the repository and the clones of its product's other repositories;
  - editing a synced file.

  Under another agent, only git's hooks and GitHub hold.
- **Keeping secrets out of an agent's reach:** Claude Code's deny rules do this. Codex has no rules for
  files. Either way, these rules stop the usual slip, not an agent set on getting round them.

The full table is in [`adoption`'s `gate.md`](.agents/skills/adoption/gate.md), and what doesn't hold
under each agent is in its adapter's `README.md`.

## Versions and updating

wow follows [semantic versioning](https://semver.org). The public interface is the synced files,
`WOW.md`'s settings and the scripts' commands. Every merge to `main` is tagged and released by
`version-tag.yml`, from its commits' types, and a breaking change raises the major version.

Each release's notes list what it asks of the projects that take it, beyond taking the copies. To
update a project, run these from your clone of wow:

```bash
git pull
node scripts/sync.ts ../<project> --check   # what's behind, edited or new, and what wow merged since
node scripts/sync.ts ../<project> --asks    # only what it asks of the project, as tasks for the sync's PR
node scripts/sync.ts ../<project>
```

## Working on wow itself

How wow is developed is in [`AGENTS.md`](AGENTS.md), and where it's going is in
[`ROADMAP.md`](ROADMAP.md). To send a change from outside, start with
[`CONTRIBUTING.md`](CONTRIBUTING.md). What's being worked on now is on
[the core's public Project](https://github.com/orgs/digib/projects/6), where each sprint is planned.
Planning it there, in public, is a trial until Week 2 of 2027, whose retro decides whether
it stays (#126).

- **Run the check** before a PR, with `pnpm run check`.
  - One of the sync's tests needs the network when pnpm's store is empty.
  - The overlap report (`pnpm run skills:overlap`) downloads two models the first time, about 690 MB,
    into `node_modules/.cache/`.
- **References like `digib/wow#123`** in the skills, comments and tests point to the tracker where wow was developed
  before this repository. That tracker is private. The reason is always said beside the reference, so
  you don't need to open it.

## Where to write

Questions, problems and proposals go to this repository's
[issues](https://github.com/digib/wow-core/issues). [`CONTRIBUTING.md`](CONTRIBUTING.md) says who
reads them and within how long, what their labels mean for you, and how to send a pull request. To
report a security problem, use
[a private report](https://github.com/digib/wow-core/security/advisories/new), not an issue.

## Licence

[MIT](LICENSE), © 2026 Tormi Tabor and contributors. A contribution comes in under the same licence
([CONTRIBUTING.md](CONTRIBUTING.md#licence)).
