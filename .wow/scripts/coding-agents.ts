// The coding agents a project works with, and each one's adapter (digib/wow#402): wow's coding-agents/<agent>/,
// synced into a project's .wow/coding-agents/<agent>/. An adapter's adapter.ts says what the gate needs
// to know of its agent: its name, the project's files holding its settings and how its hook's input
// reads. Its project/ folder holds what the sync writes into a project, by the path it's written to: a
// .json file, one of its settings, is merged (wow's entries, found by the gate's path, its deny rules and
// its keys, the project's own kept); any other file is copied. Its README.md says what the gate guards
// under that agent and what it can't. WOW.md's `coding-agents:` names the project's agents; where it
// names none, Claude Code's is taken, as before adapters, so no project loses its gate unnoticed.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { list, type Settings } from './front-matter.ts';

/** What the agent is about to do, as the gate reads it: run a command or edit files */
export type Action =
  | { kind: 'command'; command: string; cwd: string }
  | { kind: 'edit'; files: string[]; cwd: string };

export interface Adapter {
  /** The agent's name as people know it, e.g. Claude Code */
  name: string;
  /** The project's files holding the agent's settings, which the sync merges wow's entries into: the
   * .json files of its project/ folder */
  settings: string[];
  /** Links the sync makes where nothing is there yet, each path with where it leads */
  links?: Record<string, string>;
  /** How the agent's sessions reach the product's other clones (WOW.md's `repos:`, digib/wow-core#217): a list in one of
   * its settings files, by its keys' path, which the sync merges their paths into, the project's own
   * entries kept; or, where its settings have no such list, what its users do instead, given the paths */
  directories?: { settings: string; key: string[] } | { instead(paths: string[]): string };
  /** The agent's hook input, parsed from its JSON, as the gate reads it */
  action(input: unknown): Action;
}

/** The agents taken where WOW.md names none */
export const DEFAULT_AGENTS = ['claude-code'];

/** WOW.md's `coding-agents:`, or the default where it names none */
export function codingAgents(wowFile: string | Settings): { agents: string[]; named: boolean } {
  const named = list('coding-agents', wowFile);
  return named.length ? { agents: named, named: true } : { agents: DEFAULT_AGENTS, named: false };
}

/** An agent's adapter folder, beside the scripts: .wow/coding-agents/ in a project, which has a record
 * of its sync (.wow/version); in wow, which has none, its coding-agents/. A project's own
 * coding-agents/ folder is never loaded */
export function adapterDir(agent: string, scripts = import.meta.dirname): string | undefined {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(agent)) return undefined;
  const project = existsSync(join(scripts, '../version'));
  const dir = join(scripts, project ? '../coding-agents' : '../../coding-agents', agent);
  return existsSync(join(dir, 'adapter.ts')) ? dir : undefined;
}

/** An agent's adapter, or why it can't be loaded */
export async function adapter(agent: string, scripts = import.meta.dirname): Promise<Adapter | string> {
  const dir = adapterDir(agent, scripts);
  if (!dir) return `No adapter for the coding agent "${agent}" in .wow/coding-agents/: sync wow, or name one it has in WOW.md's coding-agents:`;
  return (await import(pathToFileURL(join(dir, 'adapter.ts')).href)).default as Adapter;
}
