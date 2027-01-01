# Claude Code

wow's adapter for Claude Code, taken where `WOW.md`'s `coding-agents:` lists `claude-code`, or names
no agent. `adoption`'s `gate.md` says what the gate refuses and what holds for any agent; this says how
the gate is wired into Claude Code and what doesn't hold under it. Each fact about Claude Code is from
the page named, read on 13 December 2026.

## What Claude Code reads of wow's

- **Skills from `.claude/skills/`,** not `.agents/skills/`, hence the link below
  ([skills](https://code.claude.com/docs/en/skills)).
- **`AGENTS.md` only where there's no `CLAUDE.md`** ([memory](https://code.claude.com/docs/en/memory)):
  a project with a `CLAUDE.md` imports `AGENTS.md` from it (`@AGENTS.md`), as wow's does.

## What the sync writes

- **`.claude/settings.json`, merged:** the hooks before a Bash command (`git`, `gh pr`, `gh issue`,
  `LEFTHOOK`, `rm`, the check (`node .wow/scripts/check.ts`, `pnpm run check`, `pnpm check`), each an
  `if` rule; the check's are there so that the gate can refuse it with another command after it,
  digib/wow-core#257) and before an Edit or a Write that run `.wow/scripts/agent-gate.ts claude-code`
  from `$CLAUDE_PROJECT_DIR`, the project's root. A hook failing other than by exit 2, or timing out,
  doesn't block, so each ends in `|| exit 2`: a gate that can't run refuses rather than lets the
  command through ([hooks](https://code.claude.com/docs/en/hooks));
  wow's deny rules, keeping secret files, the home directory's token files, the commands that print a
  tool's token and the `gh` commands that can't be undone out of Claude Code's reach (`security`
  skill, Secrets), which apply as soon as the settings are read, and which no rule of the project's
  can allow back where managed settings hold them
  ([permissions](https://code.claude.com/docs/en/permissions)); and its `attribution`, which names no
  agent, its commit line the agents' own account where `WOW.md`'s `agents:` names one
  ([settings](https://code.claude.com/docs/en/settings-reference)); and its memory off
  (`principles`, 1): `"autoMemoryEnabled": false`, so `MEMORY.md` is neither loaded nor written, and
  the deny rule `Edit(~/.claude/projects/**/memory/**)`, meant to refuse a write the prompt may still
  ask for: whether it does with the memory off, and whether a deny rule outranks the memory's exemption
  from asking, aren't documented ([memory](https://code.claude.com/docs/en/memory),
  [permissions](https://code.claude.com/docs/en/permissions), read 26 and 27 December 2026). The rule
  also keeps the agent from editing what a person's memory already holds: they read it and move what
  the project needs to its records themselves. And the deny rule `mcp__claude-vscode__suggestSession`,
  for the editor's tool that offers the person a button starting a session with the agent's text: work
  for a later session goes on an issue first (`session`, Finishing 7), and a bare tool name in a deny
  rule takes the tool out of the agent's context
  ([permissions](https://code.claude.com/docs/en/permissions), read 27 December 2026). The tool isn't
  documented; its name is the one the VS Code extension's `claude-vscode` server gave a session that
  day, and the rule took it out of that session once added. Renamed, it's offered again with no
  warning. The project's own settings stay beside wow's entries.
- **The product's other clones,** `WOW.md`'s `repos:` (`adoption`'s repos.md): merged into
  `.claude/settings.json`'s `permissions.additionalDirectories` by their paths from the project, which
  Claude Code resolves against the directory it starts in. It applies them only once the person has
  trusted the project, and wow's deny rules of a bare file name (`Read(.env)`) or a home directory's
  path reach the files there from Claude Code 2.1.325
  ([permissions](https://code.claude.com/docs/en/permissions), read 29 December 2026; tried under
  2.1.358, digib/wow-core#217). Every listed path is written, cloned on the machine or not, so the
  file is the same for everyone: Claude Code passes over one that isn't there without a word (tried
  under 2.1.358; its docs don't say), and the sync names that clone `unread` on that machine.
- **`.claude/skills`,** a link to `.agents/skills`, where Claude Code reads skills.
- **`.wow/coding-agents/claude-code/`:** this adapter, from which the gate reads Claude Code's input.

## What doesn't hold under it

- **A command the hooks' `if` rules don't match:** they match the words above, a compound command's
  parts included ([hooks](https://code.claude.com/docs/en/hooks)), so a script that runs git reaches it
  without the gate. Git's own hooks still run.
- **The check written another way:** the check's `if` rules match its three spellings as they're
  written. `node ./.wow/scripts/check.ts`, a flag between `pnpm` and `check`, or a path in a variable
  isn't matched, so the gate isn't asked; whether a rule matches the check behind `time`, `env` or a
  variable set before it isn't documented, and wasn't tried. A check inside a script, or in the
  command `bash -c` is given, the gate doesn't read. What holds there is `testing`'s words.
- **The deny rules read a command's text:** they stop a slip, not a way round one (`gh api -X PATCH`,
  a flag before the subcommand: `Bash(git push *)` doesn't match `git -C . push`,
  [permissions](https://code.claude.com/docs/en/permissions)). What holds there is the agents' own account and the organisation's
  managed settings (`adoption`'s `agents-account.md`).
- **A file changed by a shell command** rather than an Edit or a Write isn't refused by the gate;
  the pre-commit hook refuses it when it's committed.
- **Its sandbox** covers Bash commands and what they start, not the file tools or the hooks, and "isn't
  a security boundary" ([sandboxing](https://code.claude.com/docs/en/sandboxing)); wow leaves it off
  (`security` skill).
- **Memory a person turns back on** in `.claude/settings.local.json`, which outranks the project's
  ([settings](https://code.claude.com/docs/en/settings)): it's loaded again, and only the deny rule
  stands before a write.
- **A moved memory folder:** `autoMemoryDirectory`, `CLAUDE_CONFIG_DIR` or
  `CLAUDE_CODE_PROJECT_DIR_NAME` puts the memory where the deny rule doesn't match
  ([memory](https://code.claude.com/docs/en/memory)); the setting still keeps it off, and the gate
  doesn't refuse writes there (simple first).
- **Settings the project skips** (`skip: [.claude/settings.json]`) are its own: the gate runs only
  if they call it.
