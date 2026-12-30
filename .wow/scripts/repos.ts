#!/usr/bin/env node
// The product's other repositories (digib/wow-core#217): WOW.md's `repos:`, each `owner/name` with its clone's path from
// this repository, `../<name>` where none is written; whether each clone can be read, never taken for an
// empty repository; and its WOW.md as its origin/HEAD has it, compared with this one's where both plan on
// one Project. Read by sync.ts, which opens each listed clone to the coding agents, cloned on the machine or
// not, so the settings committed are the same on every machine, as each one's adapter says (.wow/scripts/coding-agents.ts).
// The repositories on this Project, this one and each listed one whose WOW.md names the same `project:`,
// are read here once, for sync.ts, sprint's plan.ts and sprint-issue.ts, and printed for grooming's
// searches (sprint, preparing.md), one a line (digib/wow-core#219):
//   node .wow/scripts/repos.ts
// A listed clone that can't be read fails it, named, since whether it's on the Project can't be told.
// setup-github.ts reads the list too, each repository from GitHub (digib/wow-core#218), and so does the
// gate, which lets a session delete within a listed clone whose origin is that repository (digib/wow-core#220).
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

/** Whether two WOW.md's project: settings name one Project, owner/number in any letter case: the one rule
 * sync.ts, onProject and setup-github.ts tell a repository on this Project by (digib/wow-core#218) */
export function sameProject(a: Value | undefined, b: Value | undefined): boolean {
  return typeof a === 'string' && typeof b === 'string' && a.trim() !== '' && a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** This repository and its WOW.md, read where a script runs: its name WOW.md's `repo:`, otherwise
 * GitHub's; GitHub refusing it said with the permission the token needs (repos.ts, milestones.ts) */
export function local(): { here: Settings; own: string } {
  const text = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
  const here: Settings = { data: parse(text).data, text, from: text ? 'file' : 'none', note: '' };
  const repo = here.data.get('repo') as string | undefined;
  if (repo) return { here, own: repo };
  try {
    return { here, own: execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() };
  } catch {
    throw new Error("GitHub refused to read this repository, and WOW.md names no repo:: the token needs Metadata: Read on it.");
  }
}

/** Why GitHub didn't give a repository's issues or milestones, from what gh wrote: one it doesn't find
 * as absent or not visible to this account, one it refuses with the permission the token needs, never
 * either as a repository with none (sprint-issue.ts, milestones.ts) */
export function notRead(repo: string, what: string, stderr: string, command: string): string {
  const err = stderr.trim();
  if (/Could not resolve to a Repository|HTTP 404/.test(err)) {
    return `${repo}: GitHub doesn't find it: it's absent, or not visible to this account (a private repository answers so to an account that can't read it).`;
  }
  if (/HTTP 401|Bad credentials/.test(err)) return `GitHub didn't take gh's sign-in reading ${repo}'s ${what}: gh auth login, or gh auth refresh.`;
  if (/HTTP 403|Resource not accessible|required scopes|INSUFFICIENT_SCOPES/.test(err)) return `GitHub refused to read ${repo}'s ${what}: the token needs Issues: Read on it.`;
  return `${command} failed${err ? `: ${err}` : ''}`;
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

/** A listed repository as its clone reads: why it can't be read (the clone, its origin/HEAD, or a WOW.md
 * there that doesn't parse, why then the parser's message), none where it has no WOW.md, or its WOW.md's
 * settings */
export type Clone = { name: string; path: string } & (
  { unread: 'clone' | 'head' | 'parse'; why: string } | { none: true } | { settings: Settings });

/** Each repository WOW.md's repos: lists, as its clone reads, in WOW.md's order (sync.ts and onProject) */
export function clones(root: string, here: Settings): Clone[] {
  return [...repos(here)].map(([name, path]): Clone => {
    const why = unreadable(root, name, path);
    if (why) return { name, path, unread: 'clone', why };
    const sibling = siblingWow(resolve(root, path));
    if ('why' in sibling) return { name, path, unread: 'head', why: `${path} ${sibling.why}` };
    if ('none' in sibling) return { name, path, none: true };
    try {
      const settings: Settings = { data: parse(sibling.text).data, text: sibling.text, from: 'file', note: '' };
      repos(settings); // its own list read now, so a sibling's that doesn't read is said here, not thrown later
      return { name, path, settings };
    } catch (error) {
      return { name, path, unread: 'parse', why: (error as Error).message };
    }
  });
}

/** The repositories on this one's Project: this one first, then each listed one whose WOW.md, at its
 * clone's origin/HEAD, names the same project:, in WOW.md's order, each once whatever its letter case;
 * and each listed one whose clone can't be read, a line saying why, since whether it's on the Project
 * can't be told. Only this one where WOW.md names no Project */
export function onProject(root: string, here: Settings, own: string): { repos: string[]; unread: string[] } {
  const project = here.data.get('project');
  if (project === undefined) return { repos: [own], unread: [] };
  const found = [own];
  const unread: string[] = [];
  // One repository however its letters are written, this one listed too
  const known = (name: string) => found.some((r) => r.toLowerCase() === name.toLowerCase());
  for (const clone of clones(root, here)) {
    if (known(clone.name)) continue;
    if ('unread' in clone) {
      const why = clone.unread === 'parse' ? `its WOW.md at origin/HEAD doesn't read: ${clone.why}` : clone.why;
      unread.push(`${clone.name}: can't be read, ${why}: whether it's on this Project can't be told`);
    } else if ('settings' in clone && sameProject(clone.settings.data.get('project'), project)) found.push(clone.name);
  }
  return { repos: found, unread };
}

if (import.meta.main) {
  try {
    const { here, own } = local();
    const on = onProject('.', here, own);
    for (const name of on.repos) console.log(name);
    for (const line of on.unread) console.error(line);
    if (on.unread.length) process.exitCode = 1;
  } catch (error) {
    console.error((error as Error).message.split('\n')[0]);
    process.exitCode = 1;
  }
}
