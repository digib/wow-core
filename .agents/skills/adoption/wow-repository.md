# wow's repository

Beside the [`adoption` skill](SKILL.md), 2. WOW.md. No file of wow's names the repository it came
from: a copy's stamp says `Synced from wow` and a commit, and the skills say "wow". Which repository
that is, for this one, is one setting in `WOW.md`:

```yaml
wow: <owner>/<name>
```

**It means the same wherever it's set:** the repository this one takes wow from, and where its lessons
for wow go.

## What it is at each tier

wow travels down a chain, and lessons travel back up it, one hop at a time. No repository needs
access to the one beyond the next.

| Repository | Takes wow from | Its `wow:` | Its lessons for wow go to |
| --- | --- | --- | --- |
| Where wow is developed | Nowhere | Itself | Its own issues |
| wow's public repository | Where it's developed, as a release | Set by whoever releases it | Its own issues, open to anyone, carried into where wow is developed in general words |
| An organisation's own wow repository | wow's public repository | wow's public repository | wow's public repository, in general words; what's the organisation's alone stays in its own layer |
| A project | Its organisation's wow repository, or wow's public one | The one it syncs from | The one it syncs from |

A project in an organisation with no wow repository of its own names wow's public one, which
`templates/WOW.md` starts with. One that syncs from its organisation's wow repository names that
repository instead: the template's line is changed when `WOW.md` is filled in, or its lessons skip a
tier, and its organisation's wow repository never sees them as its own issues.

## What reads it, and what else assumes whose wow it is

To check when adopting wow outside the organisation it came from:

- **Companions.** A companion links wow's issue as `<wow>#<n>` or its URL, in its body's
  `Waits on:` line (`sprint`'s `lessons-for-wow.md`), and
  `node .wow/scripts/companions.ts` follows only links to the repository `wow:` names. Without the
  setting it refuses, saying so. Where whoever `gh` is signed in as can't read that repository, it
  says that too, never "none": the account needs read access to it.
- **The search across projects.** `companions.ts --owner <organisation>` reads every repository of
  one owner's that the account sees: the owner is its argument, your organisation's, never a setting.
  It follows links to the repository this one's `wow:` names and, for another repository's companion,
  to this repository itself (`repo:`). So run in an organisation's wow repository it reads both that
  repository's own companions, which link the one it takes wow from, and its projects', which link
  it. A companion linking neither reads as "no wow issue linked": one in a repository that takes wow
  from a third one is read from there. Run in a project, it counts another repository's link to that
  project as a wow issue too: it can't tell a project from a repository others take wow from. A
  companion whose `Waits on:` line leaves that link out isn't counted so.
- **Where a lesson is searched for and opened:** wow's repository's issues (`session`, Watch for
  what's wow's; `sprint`, The retro). Someone on the team needs to be able to open an issue there.
- **Where a `Projects:` footer's answer goes:** the issue it names, `<repo>#<n>`, in the repository
  whose change asked ([below](#what-a-change-asks-of-the-projects-that-sync-it)), which is the one
  `wow:` names for whoever reads it after a sync.
- **The commands "from a clone of wow"** (`scripts/sync.ts`, `pnpm run skills:overlap`) run from a
  clone of the repository `wow:` names.
- **Links to wow's own files:** none. A synced file links only what's synced with it, by a relative
  path, so a copy reads the same wherever it is.
- **Copies stamped before the stamp stopped naming a repository** are still read as synced: the next
  sync restamps a copy when its content changes, and reports none as edited for its stamp alone.

## Taking the core: the hop

A repository others take wow from, other than the one the core is developed in, takes the core by a
**hop**: a merge of one of the core's tags, with its record (digib/wow#498). It's a person's branch and
PR, one version at a time:

```bash
git switch -c GH-<n>-core-<version>
git fetch --no-tags <the core's address> refs/tags/<version>:refs/core/<version>
git merge --no-commit --no-ff refs/core/<version>    # the first time also --allow-unrelated-histories
node .wow/scripts/core.ts take <version>             # the first time, the own paths after it: WOW.md README.md AGENTS.md ROADMAP.md
git commit -m "Merge wow-core <version>"
```

`take` puts back the repository's own paths as they were, takes the core's side of any other conflict,
says how it resolved each, and writes the record, `.wow/core`: the version, its commit, and each path of the core's kept as the
repository's own, one `own <path>` line each. The PR's title names the version
(`GH-<n>: Take wow-core <version>`), since the core's changes reach the projects' `--asks` under it.

- **It merges by a merge commit, never squashed or rebased:** a squash leaves the core's commit out of
  every clone. Squash and rebase merges are turned off in the repository's settings.
- **The core is changed where it's developed, never here.** The pre-commit hook refuses a staged change
  to a core path that isn't the record's own, so only a hop's commit, which stages the record it
  matches, changes one. Before `WOW.md`'s check, the runner checks the core paths equal the recorded
  commit's, that the commit is merged, and that no tag of the core's is in `refs/tags`. A shallow clone
  fetches the commit first, as the refusal says.
- **The own paths** are the repository's root `WOW.md`, `README.md`, `AGENTS.md` and `ROADMAP.md`, and any other
  file it must hold differently (an organisation's `.claude/settings.json`, whose commit line names
  its own agents' account). Each is an `own` line: one given after `take`'s version is added to the
  record HEAD has, and one is dropped by editing the record on the hop's branch after `take`, which
  writes it whole. An own folder (`own docs/`) is
  kept whole as it was, what the core adds or removes in it aside. The record isn't removed but with the
  core itself.
- **The core's tags stay out of the repository's own:** fetched only as above, or from a remote added
  with `git remote add --no-tags`; never `git fetch --tags` from it, nor `git push --tags` here. Its
  versions would be counted from the core's.
- **Projects learn which core they hold:** the sync copies the record's first line into a project's
  `.wow/version`, and names the versions taken since its last sync.

Where the record and the guard grow past about 100 lines, a small script releasing the core into an
organisation's repository replaces the merge there, and the merge stays for wow's own.

## What a change asks of the projects that sync it

Only in a repository others take wow from, never in a project's own commits. What a change there
asks of the projects that sync it goes in a `Projects:` footer of its commit, one for each ask, beside
`BREAKING CHANGE:` (`git`, Versions), wrapped as the body is (a line may start `agents:`) and ended by
a blank line, a Git trailer or a `type(scope):` subject: what a project does beyond taking the copy
(`Projects: run scripts/setup-github.ts again for the needs: wow label.`), a `WOW.md` setting new or
renamed, a skill to weigh before taking it. A change from one project's lesson also asks the others
whether it held: `Projects: at the next retro, check that <what it changes> held; answer on
<repo>#<n>.` The Release puts each under its PR, and a project reads them at its next sync
(`SKILL.md`, 3. Sync).
