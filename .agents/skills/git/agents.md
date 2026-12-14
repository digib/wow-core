# Each agent's attribution setting

Beside `git`'s `SKILL.md`, whose Commits says that no agent's vendor signs a commit or a PR, and that
a setting adding such a line is turned off, never the hook skipped. Read when a hook refuses a line
you didn't write, or when setting an agent up.

- **Cursor:** its shell appends `--trailer "Co-authored-by: Cursor …"` to `git commit`, without a
  word. Turn that setting off.
- **Claude Code:** `attribution` in `.claude/settings.json`, which the sync merges into a project's
  settings: `"pr": ""`, and `"commit"` empty or, where `WOW.md`'s `agents:` names the agents' account,
  `Co-authored-by:` it.
- **Aider:** its "(aider)" after the person's name, which the hook doesn't check, is turned off with `--no-attribute-author --no-attribute-committer`.
