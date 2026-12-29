// Claude Code's adapter (.wow/scripts/coding-agents.ts): its PreToolUse hooks, in .claude/settings.json,
// call the gate before a Bash command and before an Edit or a Write, giving it the tool's name, its input
// (a Bash command's text, an edit's absolute file_path) and the session's directory on stdin, as JSON;
// exit 2 refuses, its stderr read by Claude as the reason; another failure doesn't block, so the hooks
// end in `|| exit 2` (https://code.claude.com/docs/en/hooks, read 13 December 2026).
import type { Adapter } from '../../.wow/scripts/coding-agents.ts';

interface Input { tool_name?: string; tool_input?: { command?: string; file_path?: string }; cwd?: string }

const adapter: Adapter = {
  name: 'Claude Code',
  settings: ['.claude/settings.json'],
  // Claude Code reads skills from .claude/skills/, wow's are in .agents/skills/
  links: { '.claude/skills': '../.agents/skills' },
  // The product's other clones, by their paths from the project, which Claude Code resolves against the
  // directory it starts in; its deny rules of a bare file name anchor at each of them from 2.1.325
  // (https://code.claude.com/docs/en/permissions, read 29 December 2026; digib/wow-core#217)
  directories: { settings: '.claude/settings.json', key: ['permissions', 'additionalDirectories'] },
  action(input) {
    const { tool_name: tool = '', tool_input: { command = '', file_path: file = '' } = {}, cwd = '.' } = input as Input;
    if (tool === 'Edit' || tool === 'Write') return { kind: 'edit', files: file ? [file] : [], cwd };
    return { kind: 'command', command, cwd };
  },
};
export default adapter;
