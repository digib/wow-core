// Codex's adapter (.wow/scripts/coding-agents.ts), written from its documentation as read on 13 December
// 2026 and not yet tried under Codex (digib/wow#444): its PreToolUse hooks, in .codex/hooks.json, call the gate
// before a shell command (Bash) and before apply_patch, giving it the tool's name, its input and the
// session's directory on stdin; both tools' text is tool_input.command; exit 2 refuses, its stderr the
// reason (https://learn.chatgpt.com/docs/hooks). The page doesn't say where a patch names its files:
// they're read from its "*** Add File:", "*** Update File:", "*** Delete File:" and "*** Move to:" lines,
// the patch format Codex writes, to be confirmed under Codex. The hooks and the rules in .codex/ load only in a project
// the person trusts, and only after they've reviewed them with /hooks.
import type { Adapter } from '../../.wow/scripts/coding-agents.ts';

interface Input { tool_name?: string; tool_input?: { command?: string | string[] }; cwd?: string }

const adapter: Adapter = {
  name: 'Codex',
  settings: ['.codex/hooks.json'],
  // Its read-only and workspace-write sandboxes read the whole file system, and write only in the
  // workspace and its writable roots, which a project sets in .codex/config.toml (TOML, not merged here)
  // or a session with --add-dir (https://learn.chatgpt.com/docs/agent-approvals-security, read 29 December
  // 2026; digib/wow-core#217)
  directories: {
    instead: (paths) => `Codex reads ${paths.join(', ')} already; to edit there, start it with ${paths.map((p) => `--add-dir ${p}`).join(' ')}`,
  },
  action(input) {
    const { tool_name: tool = '', tool_input: { command = '' } = {}, cwd = '.' } = input as Input;
    const text = Array.isArray(command) ? words(command) : command;
    if (tool === 'apply_patch') {
      const files = [...text.matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm)].map((m) => m[1].trim());
      return { kind: 'edit', files, cwd };
    }
    return { kind: 'command', command: text, cwd };
  },
};
export default adapter;

/** A command given as its words, as the gate reads a command's text: a shell's script (sh -c, bash -lc)
 * as the script itself, so the gate reads what it runs; other words quoted where the shell would split
 * them */
function words(argv: string[]): string {
  const [shell, flag, script] = argv;
  if (argv.length === 3 && /(^|\/)(sh|bash|zsh)$/.test(shell) && /^-l?c$/.test(flag)) return script;
  return argv.map((word) => /^[\w@%+=:,./-]+$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`).join(' ');
}
