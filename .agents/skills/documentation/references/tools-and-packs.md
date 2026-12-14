# Tools and skill packs for agents

Beside `documentation`'s `SKILL.md`, whose Where things go links here: read it before adding an MCP
server (`.mcp.json`), a CLI for agents or a skill pack from elsewhere, or taking one a technology's
`stack/` records.

## A tool for agents

An MCP server or a CLI agents run. The branch that adds the tool writes three things:

- **How it starts,** in its config (`.mcp.json`).
- **What it's for and where it stops,** one line in `AGENTS.md` (a local database only, read only).
- **When to use it,** in the skill of its area. It gets a skill of its own only where using it takes
  steps.

## A skill pack from elsewhere

A framework's published skills, or its guidance for agents.

- **Named in `WOW.md`'s Additions** with its source and its pin: a version, a commit where it has no
  release, or each skill's digest from its catalog. Where it installs into `.agents/skills/`, the line
  names its skills or the start they share (`<framework>-*`), which `check-skills.ts` looks for.
- **Read before it's installed,** never piped from a URL into a shell unread (`security` skill,
  Dependencies).
- **Where it repeats or contradicts one of wow's skills,** `WOW.md` says which holds.
- **A skill of the pack's not taken** is skipped by the pack's own means, in a committed file, so it
  holds for everyone, not one person's checkout.
- **Where it writes into `AGENTS.md` or `CLAUDE.md`,** `WOW.md` says which part is the pack's. The line
  linking `WOW.md` stays outside it.
- **Its upgrades come by its package manager,** not wow's sync.

## A technology's tools and packs

Where wow's `stack/<technology>/README.md` records them (its From elsewhere: the MCP server's config,
the pack's pin, its skills taken, which rule holds), the project follows that rather than weighing
them again. It still installs and pins them and writes the lines above. `WOW.md` says only where it
differs, and why. Something every project on the technology would want goes into that `README.md`,
proposed in wow.
