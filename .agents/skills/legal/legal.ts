#!/usr/bin/env node
// Reads law from its source (the `legal` skill): a section of an act in a version, printed with its act's
// title, the version and the days it's in force, and the address that opens at it; each one printed is
// recorded in the repository's docs/legal/read.jsonl, which legal-check.ts compares a source marked `read`
// against. One interface, a source per place WOW.md lists under `places:` (places.ts): how each names
// its acts and sections is its place's skill's (`<code>-legal`).
//   node .agents/skills/legal/legal.ts <place> <act> <section>... [--on <day>] [--lang <language>]
//       a section in the version in force today, or on --on's day (YYYY-MM-DD); later versions are named
//   node .agents/skills/legal/legal.ts <place> <act> --find <words>
//       each line of the act's sections holding the words, under its section; nothing is recorded
import { execFileSync } from 'node:child_process';
import { setGlobalProxyFromEnv } from 'node:http';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { type Act, day, type Get, type Source } from './legal-source.ts';
import { places } from './places.ts';

/** Where a repository keeps what its sessions read, from its root */
export const RECORD = 'docs/legal/read.jsonl';

/** One line of the record: a section read, in a version, on a day */
export interface Reading {
  read: string;
  source: string;
  act: string;
  section: string;
  version: string;
  from?: string;
  to?: string;
  url: string;
}

export const fetchText: Get = async (url, headers = {}) => {
  // Behind a proxy (a sandboxed session's, a company's), as curl and git are
  if (process.env.HTTPS_PROXY || process.env.https_proxy) setGlobalProxyFromEnv();
  const response = await fetch(url, { headers: { 'user-agent': 'wow-legal-reader', ...headers }, signal: AbortSignal.timeout(30_000) });
  const text = response.ok ? await response.text() : '';
  // A publisher may answer a script 202 with nothing: an empty answer is no answer
  if (!response.ok || !text.trim()) throw new Error(`${url} answered ${response.status}${text.trim() ? '' : ' with nothing'}`);
  return text;
};

/** The record's readings, from its text */
export function readings(text: string): Reading[] {
  return text.split('\n').filter((line) => line.trim()).flatMap((line) => {
    try { return [JSON.parse(line) as Reading]; } catch { return []; }
  });
}

/** The run: what it prints, and the exit code */
export async function main(args: string[], { get = fetchText, root = repositoryRoot() as string | null, now = undefined as string | undefined, sources = undefined as Record<string, Source> | undefined, print = console.log, warn = console.error } = {}): Promise<number> {
  const [name, act, ...rest] = args.filter((arg, i) => !/^--(on|lang|find)$/.test(arg) && !/^--(on|lang|find)$/.test(args[i - 1] ?? ''));
  const option = (flag: string) => { const at = args.indexOf(flag); return at < 0 ? undefined : args[at + 1]; };
  const listed = sources ? { sources, missing: [] } : await places(root ?? process.cwd());
  const readable = Object.keys(listed.sources);
  const find = option('--find');
  if (!name || !act || (!rest.length && !find)) {
    warn(`Usage: node .agents/skills/legal/legal.ts <${readable.join('|') || 'place'}> <act> <section>... [--on YYYY-MM-DD] [--lang <language>] | --find <words>`);
    return 2;
  }
  const source = listed.sources[name];
  if (!source) {
    const can = readable.length ? `it reads ${readable.join(', ')}` : 'it reads none';
    const lacking = listed.missing.length ? `; ${listed.missing.join(', ')} listed, with no <code>-legal skill to read it` : '';
    warn(`✗ ${name} isn't a place this repository reads: ${can}, the places WOW.md lists under places:${lacking} (\`legal\` skill)`);
    return 2;
  }
  const on = option('--on');
  if (on && !/^\d{4}-\d{2}-\d{2}$/.test(on)) {
    warn(`--on takes a day as YYYY-MM-DD, not ${on}`);
    return 2;
  }
  let opened: Act;
  try {
    opened = await source.open(act, { on, lang: option('--lang') }, get);
  } catch (error) {
    warn(`✗ ${(error as Error).message}`);
    return 1;
  }
  const inForce = opened.from ? `, in force ${opened.from}${opened.to ? ` to ${opened.to}` : ''}` : '';
  print(`# ${opened.act}: ${opened.title}\nVersion ${opened.version}${inForce}`);
  for (const note of opened.notes) print(`Note: ${note}`);

  if (find) {
    const words = find.toLowerCase();
    for (const section of opened.sections()) {
      const lines = section.text.split('\n').filter((line) => line.toLowerCase().includes(words));
      if (lines.length) print(`\n## ${section.cited} <${section.url}>\n${lines.join('\n')}`);
    }
    return 0;
  }

  const read: Reading[] = [];
  let missing = 0;
  for (const asked of rest) {
    const section = opened.section(source.id(asked));
    if (!section) {
      warn(`✗ ${opened.act} version ${opened.version} has no section ${asked} (${source.id(asked)}): --find a word of it`);
      missing++;
      continue;
    }
    print(`\n## ${opened.act} ${section.cited}\n<${section.url}>\n\n${section.text}`);
    read.push({ read: now ?? day(new Date(), source.zone), source: name, act: opened.act, section: section.id, version: opened.version, ...(opened.from ? { from: opened.from } : {}), ...(opened.to ? { to: opened.to } : {}), url: section.url });
  }
  record(read, root, warn);
  return missing ? 1 : 0;
}

/** The readings added to the record, each once a day */
function record(read: Reading[], root: string | null, warn: (line: string) => void): void {
  if (!read.length) return;
  if (!root) {
    warn(`Not in a repository: nothing recorded, so a source citing this is marked carried over (\`legal\` skill)`);
    return;
  }
  const file = join(root, RECORD);
  const key = (r: Reading) => [r.read, r.source, r.act, r.section, r.version].join(' ');
  const had = new Set(existsSync(file) ? readings(readFileSync(file, 'utf8')).map(key) : []);
  const fresh = read.filter((r) => !had.has(key(r)));
  if (!fresh.length) return;
  mkdirSync(dirname(file), { recursive: true });
  // Each branch appends to its end: kept as a union when two merge, never a conflict; and collapsed in a
  // PR's diff on GitHub, as a record no reviewer reads line by line
  const attributes = join(dirname(file), '.gitattributes');
  if (!existsSync(attributes)) writeFileSync(attributes, 'read.jsonl merge=union linguist-generated=true\n');
  appendFileSync(file, fresh.map((r) => `${JSON.stringify(r)}\n`).join(''));
  warn(`Recorded in ${RECORD} as read on ${[...new Set(fresh.map((r) => r.read))].join(', ')}, the day its source row gives: commit it with what cites it`);
}

function repositoryRoot(): string | null {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

// By the exit code, never process.exit, which on Linux drops what a pipe hasn't taken yet: an act's text, read
// through a pipe, arrives whole
if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
