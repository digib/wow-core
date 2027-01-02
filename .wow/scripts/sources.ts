// What every reader of a source shares, and every check of a source marked read (digib/wow-core#208): the record of what
// was read (docs/sources/read.jsonl, one reading a line), the fetch a reader asks its publisher with, text
// read out of a publisher's markup, and the lines a check reads (what's staged at a commit, what the
// branch adds, a body for GitHub), each with what it links to. Each kind keeps its own reader and what
// its sources look like: `legal`'s acts by place (legal.ts, legal-check.ts), `accessibility`'s WCAG
// (wcag.ts, wcag-check.ts). Shared, since a skill a project may skip needs it (digib/wow-core#140).
import { execFileSync } from 'node:child_process';
import { setGlobalProxyFromEnv } from 'node:http';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { recorded } from './gates.ts';

/** Where a repository keeps what its sessions read, from its root */
export const RECORD = 'docs/sources/read.jsonl';
/** Where it was kept before digib/wow-core#208, when only `legal` read */
export const LEGACY = 'docs/legal/read.jsonl';
/** The sync's record of what it wrote, in a project */
const SYNCED = '.wow/version';

/** One line of the record: a part of a source read, in a version, on a day */
export interface Reading {
  read: string;
  /** Whose reader: a place's code (ee, eu), or w3c */
  source: string;
  act: string;
  section: string;
  version: string;
  from?: string;
  to?: string;
  url: string;
}

/** An outside call's answer as text; tests give recorded ones */
export type Get = (url: string, headers?: Record<string, string>) => Promise<string>;

export const fetchText: Get = async (url, headers = {}) => {
  // Behind a proxy (a sandboxed session's, a company's), as curl and git are
  if (process.env.HTTPS_PROXY || process.env.https_proxy) setGlobalProxyFromEnv();
  const response = await fetch(url, { headers: { 'user-agent': 'wow-source-reader', ...headers }, signal: AbortSignal.timeout(30_000) });
  const text = response.ok ? await response.text() : '';
  // A publisher may answer a script 202 with nothing: an empty answer is no answer
  if (!response.ok || !text.trim()) throw new Error(`${url} answered ${response.status}${text.trim() ? '' : ' with nothing'}`);
  return text;
};

/** A day in a time zone, whatever the machine's (YYYY-MM-DD) */
export function day(date: Date, zone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Digits as superscript: 1 → ¹ */
export const superscript = (digits: string) => [...digits].map((d) => SUP[Number(d)]).join('');

/** Superscript digits as plain ones: ¹ → 1 */
export const unsuperscript = (text: string) => [...text].map((c) => (SUP.includes(c) ? String(SUP.indexOf(c)) : c)).join('');

/** Text with a markup's tags taken out and its entities read, its whitespace one space */
export function plain(markup: string): string {
  return markup
    .replace(/<sup>\s*(\d+)\s*<\/sup>/g, (_, digits: string) => superscript(digits))
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The element an opening tag at `at` starts, to its matching close, the same tag nested inside counted */
export function element(text: string, at: number, tag: string): string {
  const tags = new RegExp(`<(/?)${tag}\\b[^>]*?(/?)>`, 'g');
  tags.lastIndex = at;
  let depth = 0;
  for (let m = tags.exec(text); m; m = tags.exec(text)) {
    if (m[2]) continue;
    depth += m[1] ? -1 : 1;
    if (!depth) return text.slice(at, m.index + m[0].length);
  }
  return text.slice(at);
}

/** The record's readings, from its text */
export function readings(text: string): Reading[] {
  return text.split('\n').filter((line) => line.trim()).flatMap((line) => {
    try { return [JSON.parse(line) as Reading]; } catch { return []; }
  });
}

/** The readings added to the record at root, each once a day; outside a repository, none, said so */
export function record(read: Reading[], root: string | null, warn: (line: string) => void): void {
  if (!read.length) return;
  if (!root) {
    warn('Not in a repository: nothing recorded, so a source citing this is marked carried over');
    return;
  }
  const file = join(root, RECORD);
  carryOver(root, warn);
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

export function repositoryRoot(): string | null {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/** A record left where it was kept before, its readings moved into the record, before a reader adds to
 * it: the check refuses the old one, and a reader that wrote beside it would leave it to merge by hand */
function carryOver(root: string, warn: (line: string) => void): void {
  const old = join(root, LEGACY);
  if (!existsSync(old)) return;
  const file = join(root, RECORD);
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, readFileSync(old, 'utf8'));
  rmSync(old);
  // Its folder's attributes named only it, as legal.ts wrote them
  const attributes = join(dirname(old), '.gitattributes');
  if (existsSync(attributes) && readFileSync(attributes, 'utf8').trim() === 'read.jsonl merge=union linguist-generated=true') rmSync(attributes);
  warn(`Moved the readings in ${LEGACY} into ${RECORD}, where every reader records now: commit both`);
}

/** What a record left where it was kept before says, where there's one */
export const moved = (there: boolean) => (there ? [`${LEGACY}: the record of what was read is ${RECORD} now: git mv it there (or, where that's there already, append its lines to it and git rm it), and its line in docs/legal/.gitattributes to docs/sources/.gitattributes; a reader run does it for you`] : []);

/** --commit run by hand: the files given as the index names them, from the root wherever it's run, and
 * those with nothing staged said, a moved file's old name included; a run that read nothing fails */
export async function byHand(script: string, given: string[], check: (files: string[]) => string[] | Promise<string[]>, warn = console.error): Promise<string[]> {
  const prefix = git('rev-parse', '--show-prefix').trim();
  const files = given.map((file) => normalize(join(prefix, file)));
  const changed = new Set(git('diff', '--cached', '--no-renames', '--name-only', '--no-color').split('\n').filter(Boolean));
  const empty = files.filter((file) => !changed.has(file));
  if (empty.length) warn(`${script} --commit reads only what's staged, and there's nothing staged in ${empty.join(', ')}: for lines already committed, run --since <base>`);
  return empty.length === files.length ? ['nothing read: no file given has anything staged'] : check(files);
}

/** A text a check reads: a file's or a body's lines */
export interface Text {
  /** As said in a problem: a path, or "the body" */
  name: string;
  lines: string[];
  markdown: boolean;
  /** The lines added (1-based); all when null */
  added: Set<number> | null;
  /** A file a line links to, its lines, where it exists */
  linked: (target: string) => string[] | undefined;
  /** Whether a line holding a skip marker outside code skips it: a file's, never a body's */
  skippable: boolean;
}

/** What a check is given: the texts, and the record as they'd be committed with it */
export interface Gathered {
  texts: Text[];
  read: Reading[];
  /** Whether a record is left where it was kept before */
  legacy: boolean;
}

/** The lines with code taken out where it's an example: Markdown's and a body's fenced blocks and `…` */
export function prose(lines: string[], markdown: boolean): string[] {
  if (!markdown) return lines;
  let fence = '';
  return lines.map((line) => {
    const opens = /^\s*(```+|~~~+)/.exec(line);
    if (fence) {
      if (opens && opens[1][0] === fence[0] && opens[1].length >= fence.length) fence = '';
      return '';
    }
    if (opens) {
      fence = opens[1];
      return '';
    }
    return line.replace(/(`+)[\s\S]*?\1/g, '');
  });
}

export const git = (...args: string[]) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const markdownFile = (file: string) => /\.(md|mdx|markdown)$/i.test(file);
const textual = (content: string) => !content.includes('\0');
/** What a check never reads as a text: the records themselves */
const isRecord = (file: string) => file === RECORD || file === LEGACY;

/** The lines a diff adds, by each file's path and line number in the new version; a moved file's
 * lines aren't added (the diff is run with -M), a deleted file isn't there */
function addedLines(diff: string): Map<string, Set<number>> {
  const files = new Map<string, Set<number>>();
  let added = new Set<number>();
  let line = 0;
  for (const row of diff.split('\n')) {
    const file = /^\+\+\+ (?:b\/(.*)|\/dev\/null)$/.exec(row);
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(row);
    if (file) {
      added = new Set();
      if (file[1] !== undefined) files.set(file[1], added);
    } else if (hunk) line = Number(hunk[1]);
    else if (row.startsWith('+')) added.add(line++);
    else if (row.startsWith(' ')) line++;
  }
  return files;
}

/** A file a line of `from` links to, read by `read` from where the link leads, or from the root */
function linker(from: string, read: (path: string) => string | undefined) {
  return (target: string) => {
    for (const path of [normalize(join(dirname(from), target)), normalize(target.replace(/^\.\//, ''))]) {
      const content = read(path);
      if (content !== undefined) return content.split('\n');
    }
    return undefined;
  };
}

/** What's staged in the files, against the staged record */
export function staged(files: string[]): Gathered {
  const show = (path: string) => { try { return git('show', `:${path}`); } catch { return undefined; } };
  const synced = recorded(show(SYNCED) ?? '');
  const diff = addedLines(git('diff', '--cached', '-M', '-U0', '--no-color'));
  const texts = files.filter((file) => !isRecord(file) && !synced.has(file)).flatMap((file) => {
    const content = show(file);
    if (content === undefined || !textual(content)) return [];
    return [{ name: file, lines: content.split('\n'), markdown: markdownFile(file), added: diff.get(file) ?? new Set<number>(), linked: linker(file, show), skippable: true }];
  });
  return { texts, read: readings(show(RECORD) ?? ''), legacy: show(LEGACY) !== undefined };
}

/** The commit the branch left its base at (the one given, or main, else origin/main), or '' where there's no base */
export function branchBase(base?: string): string {
  for (const ref of base ? [base] : ['main', 'origin/main']) {
    try { return git('merge-base', 'HEAD', ref).trim(); } catch { /* no such ref */ }
  }
  return '';
}

/** What the branch adds since its base (main, else origin/main), the working directory included; nothing where there's no base */
export function since(base?: string): Gathered {
  const root = git('rev-parse', '--show-toplevel').trim();
  // Only a regular file, a link to one included: git lists a link to a directory as a file, and a
  // link to itself throws ELOOP
  const file = (at: string) => { try { return statSync(at).isFile(); } catch { return false; } };
  const disk = (path: string) => { const at = join(root, path); return file(at) ? readFileSync(at, 'utf8') : undefined; };
  const gathered = { read: readings(disk(RECORD) ?? ''), legacy: disk(LEGACY) !== undefined };
  const from = branchBase(base);
  if (!from) return { texts: [], ...gathered };
  const synced = recorded(disk(SYNCED) ?? '');
  const diff = addedLines(git('-C', root, 'diff', '-M', '-U0', '--no-color', from));
  const untracked = git('-C', root, 'ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
  const texts = [...diff.keys(), ...untracked].filter((path) => !isRecord(path) && !synced.has(path)).flatMap((path) => {
    const content = disk(path);
    if (content === undefined || !textual(content)) return [];
    return [{ name: path, lines: content.split('\n'), markdown: markdownFile(path), added: untracked.includes(path) ? null : diff.get(path) ?? null, linked: linker(path, disk), skippable: true }];
  });
  return { texts, ...gathered };
}

/** A body for GitHub, whole, against the working directory's record. A link in it isn't followed, since
 * GitHub doesn't open a relative one: only the files given, from the root, count for it */
export function body(text: string, root = '.', followed: string[] = []): Gathered {
  const at = join(root, RECORD);
  const linked = (target: string) => (followed.includes(target) && existsSync(join(root, target)) ? readFileSync(join(root, target), 'utf8').split('\n') : undefined);
  return {
    texts: [{ name: 'the body', lines: text.split('\n'), markdown: true, added: null, linked, skippable: false }],
    read: readings(existsSync(at) ? readFileSync(at, 'utf8') : ''),
    legacy: false,
  };
}
