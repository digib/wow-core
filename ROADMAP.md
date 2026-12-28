# Roadmap

Where wow-core is going, as Now, Next and Later. Now and Next are its two open milestones, each a
stage whose goal is one sentence in the milestone's description: that sentence is the source, which
this file tells at more length and [digib.ee](https://digib.ee) is to tell in Estonian and English
(digib/web#176). How the copies are kept in step is in
[`WOW.md`](WOW.md#a-stages-goal-and-its-copies). Later is the direction beyond.

Dates aren't promised, and
nothing here is tied to a version: every merge is tagged with the next version, so the version a piece
of work ends at is known only when it ends. The work itself is in this repository's issues and
milestones, and on [its public board](https://github.com/orgs/digib/projects/6), where the current
sprint's issues are.

wow-core `1.0.0` is the first public version: the core skills, the scripts a project receives, the
templates, and the checks that hold them. It's in use in its author's own projects.

## Now

### The core skills as a set

[Its milestone](https://github.com/digib/wow-core/milestone/1): the core skills read as one set. They
were written one at a time, as lessons came:

- each skill is shorter, in common English, and stands on its own without the modules;
- the descriptions are led by the words people search for;
- there's one glossary, and the skills are worded as the Agent Skills specification and agents' best
  practice ask;
- the rules that point to a lesson's source point to the repository a project syncs from;
- the language of each kind of text can be set (docs, messages, the product's own).

Lessons waiting from projects that already use wow are taken in before each skill is rewritten, so
each one is rewritten once.

## Next

### A second team

[Its milestone](https://github.com/digib/wow-core/milestone/2): a team at an organisation other than
Digib, four or five people, adopts the core through its own wow repository. What it learns goes back
to the core through the quality circle, so wow keeps improving for every team. The stage ends
when that team has worked a month of sprints with wow and its wow repository has taken a core
version by a merge. That team has adopted the core, so this stage is worked while Now is still open:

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
- **The `architecture` module:** a project's architecture written as its own skill, with its diagrams
  and quality requirements as numbers.

## Later

The ideas for after the open milestones. None of them is a milestone yet: each becomes one when it's
the next stage, its goal and where it ends agreed by the sponsor.

**More teams.** wow spreads beyond its first team: to that organisation's other projects and teams,
and to pilots at other organisations. Each new team takes the core through its organisation's wow
repository, and its lessons go back through the quality circle. It's the stage after A second team.

**More modules.** Skills that wow-core mentions but doesn't ship yet are published as modules, each
once it's ready: `upgrades`, and more of `stack/` and `places/`. A project takes a module as it takes the core, and skips what it doesn't need.
