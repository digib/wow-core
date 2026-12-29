# Codex

wow's adapter for OpenAI's Codex, taken where `WOW.md`'s `coding-agents:` lists `codex`. `adoption`'s
`gate.md` says what the gate refuses and what holds for any agent; this says how the gate is wired into
Codex and what doesn't hold under it.

**Written from Codex's documentation, not yet tried under Codex.** Each fact below is from the page
named, read on 13 December 2026; the pages moved from developers.openai.com/codex to
learn.chatgpt.com that month. A session under Codex trying each refusal is still to come.

## What Codex reads of wow's

- **`AGENTS.md` at the root** and **skills from `.agents/skills/`**, where wow's are, so no link is
  needed ([AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md),
  [skills](https://learn.chatgpt.com/docs/build-skills)). Codex reads a skill's `name` and
  `description`; the rest of the front matter isn't named there.

## What the sync writes

- **`.codex/hooks.json`, merged:** hooks before a shell command (`Bash`) and before `apply_patch` that
  run `.wow/scripts/agent-gate.ts codex`, found from the repository's root, as Codex runs a hook in
  the session's directory and sets no variable for the root
  ([hooks](https://learn.chatgpt.com/docs/hooks)). Codex has no rule narrowing a hook to some
  commands, as Claude Code's `if` does, so the gate starts on every shell command, tens of
  milliseconds each. The project's own hooks stay beside wow's.
- **`.codex/rules/wow.rules`, copied:** the commands that print a tool's token and the `gh` commands
  that can't be undone, forbidden, as Claude Code's deny rules forbid them
  ([rules](https://learn.chatgpt.com/docs/agent-configuration/rules)).
- **The product's other clones,** `WOW.md`'s `repos:` (`adoption`'s repos.md): nothing written.
  Codex's read-only and workspace-write sandboxes read the whole file system, so its sessions read the
  clones already; they write only in the workspace and its writable roots, so a session that edits in a
  clone starts with `--add-dir <path>`, which the sync names
  ([security](https://learn.chatgpt.com/docs/agent-approvals-security), read 29 December 2026). Its
  rules here forbid commands, not reading a file: no deny rule of wow's keeps a clone's `.env` from it
  (digib/wow-core#217).
- **`.wow/coding-agents/codex/`:** this adapter, from which the gate reads Codex's input.

## Before anything holds

- **Each person trusts the project:** Codex loads a project's `.codex/` (its config, hooks and rules)
  only in a project they trust
  ([config](https://learn.chatgpt.com/docs/config-file/config-basic)).
- **Each person reviews the hooks with `/hooks`:** a project's hooks run only once reviewed, and the
  review is tied to their hash, so a sync changing them asks for it again
  ([hooks](https://learn.chatgpt.com/docs/hooks)).

## What doesn't hold under it

- **No file is kept out of Codex's reach:** its rules govern commands, not reading a file such as
  `.env`. What holds is keeping secrets out of the checkout and Codex's sandbox, whose network is off
  by default ([security](https://learn.chatgpt.com/docs/agent-approvals-security)).
- **The rules match a command's first words exactly:** the deny rules of Claude Code's that match
  words further on (`gh api -X DELETE`, `gh api … rulesets`, `gh repo edit --visibility`,
  `gh auth status --show-token`, `aws configure get … aws_secret_access_key`) have no rule here. The
  page marks rules experimental, and says they govern commands run outside the sandbox.
- **A hook that fails** other than by exit 2 (a crash, a timeout) isn't documented as a refusal: wow's
  hooks end in `|| exit 2`, as Claude Code's do, so a gate that can't run refuses where Codex runs the
  hook through a shell, which its example implies but the page doesn't say. A timeout isn't covered.
- **Where a patch names its files** isn't documented: the adapter reads its `*** Update File:` lines
  and the like, to confirm under Codex.
- **Attribution:** no setting for a line naming Codex in a commit was found; the commit-msg hook's
  vendor check refuses one, as for any agent (`git`).
- **Its memories** (`principles`, 1): Codex's own, kept under `~/.codex`, are off by default and
  turned on by each person (`[features]`'s `memories`, or the app's settings), and wow leaves them
  off ([memories](https://learn.chatgpt.com/docs/customization/memories.md), read 27 December 2026).
  The sync writes no `.codex/config.toml`, so one a person turns on isn't covered.
- **A tool suggesting a session:** none is documented for Codex, only sessions and cloud tasks the
  person starts ([IDE extension](https://learn.chatgpt.com/docs/ide),
  [cloud](https://learn.chatgpt.com/codex/cloud), read 27 December 2026). So nothing is denied here,
  unlike Claude Code's adapter, which denies Claude Code's own; the `session` skill's rule (Finishing
  7) holds alone.
- **Choosing a model for a step and subagents** are Codex's own (`.codex/agents/`, a model per agent),
  not set by wow ([subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)).
