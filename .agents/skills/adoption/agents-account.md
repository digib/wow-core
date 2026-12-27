# Agents' own account

Beside `adoption`'s `SKILL.md`; its [GitHub setup](github.md) links here. Agents act on GitHub as an account of their
own, never as a person's login. The deny rules ([gate.md](gate.md)) stop a slip; what holds is an
identity that can't do the harm, since GitHub refuses what its role and its token don't allow, whatever
the command.

- **The agents' account:** a GitHub account for the organisation's agents (GitHub calls it a machine user), with a seat of its own. Its
  email is a group the owners belong to, and its 2FA is on. Its password, TOTP and token are kept
  where more than one person can reach them, and its recovery codes somewhere else, so it doesn't
  hang on one person.
- **A team `agents`** with Write on the repositories agents work on and on the Projects, never Admin or
  Maintain. With Write, it can't delete a repository or an issue, or change a repository's
  visibility, a ruleset or its keys.
- **A fine-grained token** of the agents' account's, the organisation as its resource owner (which allows
  fine-grained tokens, and may need to approve it: until an owner does, a private repository answers
  "Could not resolve to a Repository"), expiring in 90 days, the date in a calendar. A change to
  its permissions waits for the same approval, under the organisation's Settings → Personal access
  tokens → Pending requests. Least access, each for what agents do (digib/wow#235):
  - **On the repositories:** Contents, Issues and Pull requests read and write; Metadata,
    Commit statuses, Actions and Dependabot alerts read only. Actions and Commit statuses let agents
    read a pull request's CI; Dependabot alerts, grooming's security advisories where `WOW.md` names
    them (`sprint`).
  - **On the organisation:** Projects read and write, for a session to move its issue's Status
    (`status.ts`); Issue fields and Issue types read only. Without
    Issue fields an agent can't look up Priority to set it (`issue-field.ts`); without either,
    `setup-github.ts` couldn't tell the organisation's types and fields from none.
  - **Never:** Administration; Secrets, Variables, Workflows and Environments; Members; write on Issue
    fields or Issue types, which would change the organisation's definitions; Agent tasks, which starts
    GitHub's own coding agent, spending the organisation's Copilot requests; Agent secrets, Agent
    variables and Copilot agent settings, which hold that agent's environment and its secrets.
  - **Checks isn't offered** to fine-grained tokens, only to GitHub Apps: `gh pr checks`, and
    `gh pr view`'s `statusCheckRollup`, are refused. Agents read CI run by GitHub Actions with
    `gh run list --branch <branch>` and `gh run view <id> --log-failed`, and outside CI that reports
    a commit status from that status. CI that reports only check runs is read in its own interface.
- **Agents' `gh` from a config of its own,** a folder at an absolute path. A person signs it in first,
  in their own terminal, since the deny rules keep `gh auth login` from agents:
  `GH_CONFIG_DIR=<path> gh auth login --with-token`, then, with the same `GH_CONFIG_DIR`,
  `gh config set git_protocol https` and `gh auth setup-git`. Without the variable it signs the
  person's own config in instead. Only then is `GH_CONFIG_DIR` set to that path in Claude Code's user
  settings (`env`): Claude Code takes it at once, and a session's `gh` with the variable but no login
  in the folder can't act. The token goes into the system keyring like the person's, told apart only
  by the account; the folder holds which account is signed in. Where `gh` answers another account,
  or none, the gate refuses an agent's PR, naming the account it needs ([gate.md](gate.md)).
- **Named in `WOW.md`** as `agents: <login> <<id>+<login>@users.noreply.github.com>` (its id from
  `gh api users/<login> --jq .id`). The sync makes it co-author of agents' commits, and the skills
  read it to know that the account opens agents' PRs and a person approves and merges them
  (`git`, Commits and Pull requests).
- **The person's own login out of agents' reach,** their `gh` token and their SSH key alike: otherwise
  `env -u GH_CONFIG_DIR gh …`, or a push to a `git@github.com:` remote, acts as them. Checkouts agents
  work in have HTTPS remotes (`git remote set-url origin https://github.com/<owner>/<repo>.git`). A
  separate OS user, a container, or the person signed out of `gh` and without an SSH key for GitHub on
  that machine holds it. Claude Code's sandbox doesn't: on macOS, a `GH_CONFIG_DIR` folder whose
  `hosts.yml` names the person reads their token from the keychain inside it (digib/wow#253). It's shown when `env -u GH_CONFIG_DIR gh auth status` in an agent session
  finds no account.
- **What Write still allows:** deleting or force-pushing a branch no ruleset covers, editing or
  deleting comments, closing issues and PRs, deleting a release, a label, a tag or a workflow run.
  A ruleset on the default branch and on tags covers the worst, and backups, where the organisation
  keeps them, the rest. Write also lets it approve a PR, which the default branch's ruleset doesn't
  count ([github.md](github.md)). A workflow file pushed would run with the repository's secrets, which is why
  the token has no Workflows permission.

## Managed settings

What an agent can't change from inside a repository comes from outside it: the organisation's
managed settings, set by an Owner in Claude's admin console (Organization settings → Claude Code →
Managed settings, on a Team or Enterprise plan). They take precedence over a user's, a project's and a local
file, reach cloud sessions as well as the CLI and the IDE, and are fetched at a session's start and
hourly. A `managed-settings.json` on one machine doesn't reach cloud sessions, so it isn't used. They
apply only to a session signed in to the organisation's account: one on a personal account has
none of them.

- **Managed:** the deny rules on commands, the same `Bash(…)` rules as in wow's
  `.claude/settings.json` (the `gh` commands that delete for good or change who can reach a
  repository, the account or its secrets, and the commands that print a token), and
  `permissions.disableBypassPermissionsMode: "disable"`. Deny rules merge with a project's own, and
  an `allow` rule in any file can't open one.
- **Not managed:** the secret files' path rules, which stay in the synced settings, since a project's
  `!` exception (`Read(!.env.test)`) can't open a managed rule. A project's own deny rules go in its
  own `.claude/settings.json`, as the `security` skill says. Never managed: the sandbox, which isn't a
  default (`security`, digib/wow#253). Not managed yet: the gate's hooks, until it's decided whether they belong there.
- **Kept in step:** a rule added to wow's `Bash(…)` deny list is added to the managed settings by
  an Owner. The JSON to paste is made from wow's file, run at the root of a checkout of wow (a
  project's file holds its own rules too):

  ```bash
  node -e 'const d=JSON.parse(require("fs").readFileSync(".claude/settings.json","utf8")).permissions.deny.filter(r=>r.startsWith("Bash("));console.log(JSON.stringify({permissions:{deny:d,disableBypassPermissionsMode:"disable"}},null,2))'
  ```

- **Shown,** in a session signed in to the organisation, in the CLI and a cloud session: `/status`
  names the managed source; `gh issue delete` and starting with bypass permissions are refused, and
  so is the same command with the rule removed from the project's settings, or an `allow` rule for it
  in a local file.

**Shown once,** by a person in their own terminal with `GH_CONFIG_DIR` set (the deny rules refuse
these in an agent session): `gh issue delete <n> --yes`, `gh repo delete <owner>/<repo> --yes`,
`gh repo edit <owner>/<repo> --visibility public --accept-visibility-change-consequences` and changing
a ruleset each fail with a permissions error.

**Weighed and rejected:**

- **A person's own token without Administration:** no approval can be required of their own PRs.
- **A GitHub App:** its private key on disk is worth more than the token it replaces.
