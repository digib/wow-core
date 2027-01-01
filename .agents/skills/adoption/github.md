# GitHub's setup

Beside `adoption`'s `SKILL.md`, whose 5. GitHub links here: what a project sets up on GitHub once, at
its adoption, by script where GitHub's API allows and by hand where it doesn't.

- [ ] The organisation's issue types and fields, as `issues` names them
      ([Types and fields](../issues/SKILL.md#types-and-fields)), in Organization settings →
      Planning. GitHub gives new organisations these; an organisation's admin turns them on where
      they're missing.
- [ ] The Project, made by an organisation admin before the setup, where the team has none: in the
      organisation's Projects page (New project, from a blank table), or
      `gh project create --owner <org> --title "<product>"`. Its number goes in `WOW.md`'s
      `project: <org>/<number>`, in each repository whose issues go on it, and each lists the others
      in `repos:` ([repos.md](repos.md)). The setup makes the rest. A team keeps one Project, whatever
      the organisation calls it ([`issues`' project.md](../issues/project.md#its-views)).
- [ ] `node scripts/setup-github.ts <owner>/<repo> [project number] ../<project>/WOW.md`: checks the types and fields, the
      labels (`milestone: none` and `milestone: no goal yet` among them; type labels only where the organisation has no types;
      `epic`, which the epic form sets and the setup puts on no issue, a group's parent having sub-issues too), a `team:` label for each role `WOW.md`'s `roles` agreed (run again after a
      role is added), and the ruleset requiring `wow check` where `WOW.md` says `ci: on`. Where there's a Project (the number,
      or `WOW.md`'s `project:`), it adds the organisation's Priority to it, makes wow's Status options and the `Sprint`
      field from `WOW.md`'s `sprint`, makes each of [`issues`' views](../issues/project.md#its-views) it hasn't (`.wow/scripts/project.ts`), and names a
      view that differs and a workflow that's off. Where the Project's sprints are in a field named otherwise (`Iteration`, as wow
      made it before digib/wow-core#134), it says so and leaves the views that filter by it; run once more with
      `--rename-sprint-field` to rename it, once for a Project several repositories share, then rewrite in the Project's page
      each view's filter it lists ([`issues`' project.md](../issues/project.md#the-sprint)). It links its repository to the Project, names each other repository
      on the Project that isn't set up yet (run it there, from that checkout), and counts its own open issues
      that aren't on the Project. The file is the checkout's `WOW.md`: without it the script
      reads the default branch's, which has none until the adoption's PR merges, so no `team:` labels or Project.
      Its user stories are wow-core's Stories 7 and 8 (`docs/user-stories/setup.md`).
- [ ] The `role:` labels for the project's kinds of user, by hand.
- [ ] Two milestones open, the current stage and the next, each with its goal in one sentence in its
      description, prepared by the product owner and the technical lead and agreed by the sponsor
      (`issues`, Milestone).
- [ ] The Project's `Status` options, in order: Backlog, Ready, In progress, In review, Done.
      `setup-github.ts` makes them, keeping each option there with its id and renaming GitHub's
      defaults; a column of the project's own stays beside them. `status.ts` guards only these.
- [ ] What `setup-github.ts` leaves by hand, as it names at its end, since no API sets them
      ([`issues`' project.md](../issues/project.md#what-githubs-apis-make-of-it)): the workflows
      (Project → ⋯ → Workflows) on: `Auto-add to project: <repo>` for each repository on the Project, its
      filter `is:issue is:open` in place of GitHub's example, matched by that name only, since GitHub's API
      shows neither its filter nor its repository (the first is GitHub's `Auto-add to project` renamed
      for its repository, by the pencil beside its name; a repository that joins an existing Project adds its own,
      and its open issues by hand; past the plan's limit, `status.ts` adds an issue, or a person does);
      Item added to project, Item closed, Pull request merged, and Item reopened for issues only
      (Auto-archive items stays off: [`issues`' project.md](../issues/project.md#its-workflows-and-insights)
      says why, with each plan's limit); the Roadmap's dates and zoom; and Insights' chart.
- [ ] The default branch's ruleset, made by an organisation's owner (agents' Write can't make one).
      An organisation on GitHub Team or Enterprise makes it once for all its repositories
      (Organization settings → Rules → Rulesets, by custom property where it sets them); a personal
      account, or the Free plan, makes one in each repository (Settings → Rules → Rulesets). Target
      the default branch; restrict deletions; block force pushes; require a pull request with one
      approval, approval of the most recent reviewable push, a code owner's review, and stale
      approvals dismissed on a new push; and, in a repository's own ruleset, its CI's checks, the PR
      body's workflow among them. Where `WOW.md` says `ci: on`, `setup-github.ts` makes a ruleset of
      its own requiring `wow check` on the default branch, run by an admin (agents' Write can't): one
      the organisation already has requiring it is read first and kept. A project with `ci: off`
      requires its own workflow's checks here. Why: nothing a session runs rewrites or deletes `main`, and no agent's
      work reaches it without a person's approval. The bypass list holds the organisation's admins,
      "for pull requests only", so a PR a person wrote or pushed to last can merge before there's a
      second person to approve it (an admin can then merge any PR unapproved: the merge is still a
      person's); and GitHub Actions where a project has `changelog: file`, for its `CHANGELOG.md`
      commit; never the agents' account. Branches deleted after merge (Settings → General →
      Automatically delete head branches). An agent never approves, and the gate refuses
      `gh pr review --approve` in its session.
- [ ] `.github/CODEOWNERS` in every repository the ruleset covers, before it's turned on, naming
      people only (`* @alice @bob`), never the agents' account: where there's no code owner, GitHub
      counts any approval by someone with Write, an agent's among them. Each name needs Write on the
      repository, or GitHub ignores it.
- [ ] A tag ruleset (all tags, versions being `X.Y.Z` with no `v`; restrict deletions and updates,
      block force pushes), so a release deleted by mistake can be made again from its tag. Creating
      a tag stays allowed, since the tagging workflow pushes them as `github-actions[bot]`. With no
      one on its bypass list, a wrong tag goes only by turning the ruleset off for it.
- [ ] Versions: a project already versioned tags its current version as `X.Y.Z` first (no
      `v`); one that isn't gets `0.1.0` on its first merge.
- [ ] Managed settings: an Owner sets the organisation's, once ([agents' account](agents-account.md#managed-settings)).
- [ ] Access: a product owner can write issues (Triage is enough); the sponsor reads; agents have
      [their own account](agents-account.md).
