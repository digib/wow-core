// The product's other repositories (digib/wow-core#217): WOW.md's `repos:`, each `owner/name` with its clone's path from
// this repository, `../<name>` where none is written; whether each clone can be read, never taken for an
// empty repository; and its WOW.md as its origin/HEAD has it, compared with this one's where both plan on
// one Project. Read by sync.ts, which opens each listed clone to the coding agents, cloned on the machine or
// not, so the settings committed are the same on every machine, as each one's adapter says (.wow/scripts/coding-agents.ts); setup-github.ts, grooming and the gate read it next (digib/wow-core#181).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse, type Settings, type Value } from './front-matter.ts';

/** A repository's name as GitHub gives it, owner/name */
export const NAME = /^[\w.-]+\/[\w.-]+$/;

/** WOW.md's `repos:`, each repository with its clone's path from this one, in WOW.md's order; none where
 * it lists none, or where WOW.md is unknown (it doesn't parse), the gate's strictest. An entry that isn't
 * owner/name, or a repos: that isn't a map, is an error, never read as no repository */
export function repos(from: string | Settings): Map<string, string> {
  const data = typeof from === 'string' ? (existsSync(from) ? parse(readFileSync(from, 'utf8')).data : new Map<string, Value>()) : from.data;
  const value = data.get('repos');
  if (value === undefined || value === '') return new Map();
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error("WOW.md's repos: write each as owner/name: path, or owner/name: with no path for ../<name> (templates/WOW.md)");
  }
  return new Map(Object.entries(value).map(([name, path]) => {
    if (!NAME.test(name)) throw new Error(`WOW.md's repos: "${name}" isn't an owner/name, e.g. example/infra`);
    return [name, path || `../${name.split('/')[1]}`];
  }));
}

/** The owner/name an origin's address names, by SSH, HTTPS or with .git; undefined where it names none */
export function named(url: string): string | undefined {
  const match = /(?::|\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url.trim());
  return match ? `${match[1]}/${match[2]}` : undefined;
}

// A clone's own config runs no program of its own here (core.fsmonitor)
const git = (dir: string, ...args: string[]) => execFileSync('git', ['-C', dir, '-c', 'core.fsmonitor=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** Why a listed repository's clone can't be read: none at its path, not a repository's root, no origin,
 * or an origin of another repository; undefined where it can */
export function unreadable(root: string, name: string, path: string): string | undefined {
  const dir = resolve(root, path);
  if (!existsSync(dir)) return `no clone at ${path}: git clone it there, or write its path in WOW.md's repos:`;
  let top: string;
  try { top = git(dir, 'rev-parse', '--show-toplevel'); } catch { return `${path} isn't a git repository: clone ${name} there`; }
  if (realpathSync(top) !== realpathSync(dir)) return `${path} isn't a repository's root, but inside ${top}: clone ${name} there`;
  let origin: string;
  try { origin = git(dir, 'remote', 'get-url', 'origin'); } catch { return `${path} has no origin: git -C ${path} remote add origin <${name}'s address>`; }
  const is = named(origin);
  if (is?.toLowerCase() !== name.toLowerCase()) return `${path}'s origin is ${is ?? origin}, not ${name}`;
  return undefined;
}

/** A clone's WOW.md as its origin/HEAD has it, as last fetched: its text, none where it has none, or why
 * it can't be read */
export function siblingWow(dir: string): { text: string } | { none: true } | { why: string } {
  try { git(dir, 'rev-parse', '-q', '--verify', 'origin/HEAD'); } catch {
    return { why: `has no origin/HEAD: git -C ${dir} remote set-head origin --auto` };
  }
  try { return { text: git(dir, 'show', 'origin/HEAD:WOW.md') }; } catch { return { none: true }; }
}

/** A setting's value as it's compared, a map's keys in order */
const shown = (value: Value | undefined): string => value === undefined ? 'none'
  : typeof value === 'object' && !Array.isArray(value) ? Object.entries(value).sort().map(([k, v]) => `${k}: ${v}`).join(', ') : String(value);

/** Where a sibling's WOW.md differs from this one's, both on one Project: the product's repositories
 * (each set counting its own repository), `sprint` and `roles`, each a line; none where they agree */
export function differences(here: Settings, there: Settings): string[] {
  const set = (s: Settings) => new Set([String(s.data.get('repo') ?? ''), ...repos(s).keys()].filter(Boolean));
  const ours = set(here);
  const theirs = set(there);
  const lacks = [...ours].filter((r) => !theirs.has(r));
  const adds = [...theirs].filter((r) => !ours.has(r));
  const found: string[] = [];
  if (lacks.length || adds.length) {
    found.push(`repos: ${[lacks.length && `lacks ${lacks.join(', ')}`, adds.length && `adds ${adds.join(', ')}`].filter(Boolean).join('; ')}`);
  }
  for (const key of ['sprint', 'roles']) {
    const a = shown(here.data.get(key));
    const b = shown(there.data.get(key));
    if (a !== b) found.push(`${key}: ${b} there, ${a} here`);
  }
  return found;
}
