# Roadmap

Where wow-core is going, as Now, Next and Later. Now is what's being worked on, Next is what comes
after it, and Later is the direction beyond. Dates aren't promised, and nothing here is tied to a
version: every merge is tagged with the next version, so the version a piece of work ends at is known
only when it ends. The work itself is in this repository's issues and milestones, and on [its public board](https://github.com/orgs/digib/projects/6), where the current sprint's issues are.

wow-core `1.0.0` is the first public version: the core skills, the scripts a project receives, the
templates, and the checks that hold them. It's in use in its author's own projects.

## Now

**The core skills read as a set.** They were written one at a time, as lessons came:

- each skill is shorter, in common English, and stands on its own without the modules;
- the descriptions are led by the words people search for;
- there's one glossary, and the skills are worded as the Agent Skills specification and agents' best
  practice ask;
- the rules that point to a lesson's source point to the repository a project syncs from;
- the language of each kind of text can be set (docs, messages, the product's own).

Lessons waiting from projects that already use wow are taken in before each skill is rewritten, so
each one is rewritten once.

## Next

**A second team.** A team outside the author's own organisation, four or five people on one project,
adopts the core. wow then changes until nothing is left outstanding for them:

- **Real team work:** the roles held by different people, so reviews are independent and planning is
  shared. Work runs in parallel without people and agents changing the same thing.
- **Codex held as Claude Code is:** the skills and the workflow already work under Codex. This work
  tries Codex's adapter (its hooks, the gate, its rules) and says each rule's home for any agent.
- **Jira and Confluence beside GitHub:** Jira for the decisions a team keeps there, and the docs
  written so they can be published to Confluence. GitHub's issues stay the record of the work.
- **What working with agents asks of a team:**
  - what an agent's work costs, and which model each step needs;
  - how much of an agent's output a person can review well;
  - keeping each session's context small;
  - what an agent may do alone, and what waits for a person;
  - its risks, and how they're kept apart: an agent's own account and tokens with the least access
    its work needs, a person's credentials out of its reach, and a sandbox, container or separate
    user where the work calls for one.
- **Technologies' skills:** Drupal and TypeScript among them, and a minimal stack listed in one place
  (what wow needs, what a project can replace, what it doesn't choose).
- **An organisation's own wow repository** taking wow-core's versions by a merge, with its own rules
  beside them.
- **Requirements a project is checked against:** user stories indexed, and quality requirements as
  numbers.

**The `architecture` module:** a project's architecture written as its own skill, with its diagrams
and quality requirements as numbers.

## Later

**More modules.** Skills that wow-core mentions but doesn't ship yet are published as modules, each
once it's ready: `legal` (reading what a team must follow from its source: acts,
regulations, standards, an organisation's governing documents), `upgrades`, and more of
`stack/` and `places/`. A project takes a module as it takes the core, and skips what it doesn't need.
