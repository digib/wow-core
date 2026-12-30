# Contributing to wow

Questions, problems and proposals are welcome as issues, and changes as pull requests. This page says
what happens to an issue once you open it, what its labels mean for you, and how to send a pull
request.

To report a security problem, use [a private report](https://github.com/digib/wow-core/security/advisories/new),
not an issue.

## Opening an issue

Open it from [the issue forms](https://github.com/digib/wow-core/issues/new/choose): a bug, a feature,
or a question to analyse. Write in your own words what you need and why. You don't need to know how
wow is built.

Search the [open issues](https://github.com/digib/wow-core/issues) first. If one already asks the same
thing, add what you know there.

## Who reads it, and within how long

Each new issue is read by the **technical lead** and the **product owner**, two of the roles wow names
(the `sprint` skill's Roles). [`WOW.md`'s `roles`](WOW.md) says who holds each one. Today one person
holds them all.

You get a first answer **within a week.** That's one sprint, and the grooming before each sprint's planning
reads every issue opened since the last one. The answer may be a question back to you. It may also be a decision
about what happens next (below).

## What its labels mean for you

A label starting `needs:` says who the issue is waiting on before work can start. None of them asks
anything of you unless a comment addressed to you does.

| Label | What you're waiting on | Asked of you |
| --- | --- | --- |
| `needs: assessment` | The technical lead, to say whether it fits one sprint (or split it) and what it depends on. Every new bug and feature starts with it | Nothing. Answer if they ask you a question |
| `assessed: agent` | The technical lead, to confirm or correct an assessment a coding agent drafted as a comment | Nothing. You may say if the draft misreads your issue |
| `needs: product owner` | The product owner, to decide its priority, its scope or what counts as done | Nothing, unless they ask you what you meant |
| `needs: designer` | The designer, to say how it looks or how people use it | Nothing |
| `needs: sponsor` | The sponsor, to decide something beyond the team: budget, another team, a legal question | Nothing |
| `needs: wow` | Not used here. In a project that uses wow, it marks an issue waiting on a change in the core | Nothing |

When the person it waits on has answered on the issue, the label comes off.

## What happens next

Once it's read, an issue goes one of these ways:

- **Into a milestone.** A milestone is a stage of wow with a goal, such as
  [The core skills as a set](https://github.com/digib/wow-core/milestone/1). An issue goes into one
  only if it serves that goal.
- **Kept without a milestone.** That isn't a no: it's not planned for a stage yet. It's read again
  before each sprint.
- **Taken into a sprint.** The issue gets the sprint's iteration on
  [the board](https://github.com/orgs/digib/projects/6), whose This sprint view shows each issue's
  state, and is assigned to whoever works on it. A pull request then closes it.
- **Closed, with a comment saying why:**
  - *Completed:* what it asked is done: a pull request, or for a question, its decisions.
  - *Duplicate:* another issue asks the same, and the comment links it.
  - *Not planned:* it won't be done here. Sometimes its question is worked on first somewhere else,
    for example in the developing team's own repository, which is private. Then the comment says so in
    general words, and the core gets an issue of its own once there's something to change.

## Sending a pull request

Every change starts from an issue. Open one first, or say on an existing one that you'd like to take
it. That way you know it's wanted before you write it.

1. **Fork** this repository, clone your fork and run `pnpm install`. You need Node 26 or later and
   pnpm 11 or later, which runs the pnpm `package.json` pins. `pnpm install` also installs the git hooks,
   which check each commit and push.
2. **Branch** from `main`, named for the issue: `GH-<issue>-short-description`, for example
   `GH-42-event-date-in-search`.
3. **Commit** as `type(GH-<issue>): Description`, for example
   `docs(GH-42): Say what the search shows`. The types are Conventional Commits'
   (`feat`, `fix`, `docs` and so on), and the hook refuses a message in another form. The
   [`git` skill](.agents/skills/git/SKILL.md) has the rest.
4. **Run the check:** `pnpm run check`. The hook before a push runs it too.
5. **Open the pull request** against `main`:
   - its title `GH-<issue>: Description`, with no commit type;
   - its body from the template that GitHub fills in: `Closes #<issue>`, what changed, how you tested
     it, the review's lines, where "not needed" and why is a fine answer, and Try it: how to see it
     working, or why there's nothing to see.

On your pull request, the `wow check` workflow runs the same check again, and it must pass before the
pull request can merge. `pr-body.yml` reports what's missing from its title and body. On your first
pull request, the workflows wait until someone on the team lets them run. A person on the team reads
every line before approving and merging it.

If you work with a coding agent, it reads [`AGENTS.md`](AGENTS.md) and the skills as a person does.
You answer for what it writes.

After a few pull requests, you may be asked whether you'd like write access, so you can branch here
rather than in a fork.

## Licence

wow is under the [MIT licence](LICENSE). What you contribute comes under it too, by GitHub's terms:
content added to a repository with a licence comes under that licence, and the person adding it
agrees they have the right to give it
([Terms of Service, D.6](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#6-contributions-under-repository-license)).
There's no separate agreement to sign.

So send only what you wrote yourself, or what's already under a licence that lets you contribute it
under MIT.

You keep the rights to what you wrote
([Terms of Service, D.3](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#3-ownership-and-license-grants)):
MIT gives others a licence to it, not its ownership.
