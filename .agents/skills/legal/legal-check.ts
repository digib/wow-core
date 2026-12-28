#!/usr/bin/env node
// A legal reference added has its source, and a source marked read was read (the `legal` skill). A
// reference is a section sign with a number (§ 10¹), or an article with one (Art. 6, Article 6,
// artikkel 6) on a line naming an EU act (Regulation, Directive, GDPR, määrus, 2016/679, CELEX). Its
// source is a line holding the reference, an address, a day (YYYY-MM-DD) and `read` or `carried over`:
// that line itself, another in the same file citing the same section, or one in a file the line links
// to. A source marked read names its version in its address, as a place's source beside this skill knows
// it (places.ts), and docs/legal/read.jsonl, which legal.ts writes, has that section read in that version on one of its
// days. A file that can't hold its sources (a message file in JSON) has them in docs/legal/sources.md,
// which counts for every file. What a machine can't tell, a sentence stating law with no section, stays
// the skill's and the review's. In Markdown and in a body, code (`…` and fenced blocks) is an example,
// not a reference. A file holding `legal-check: skip-file` outside code isn't read (a body always is):
// an act's own text recorded for a test, or the reader's and the check's own examples, this file's among them. A
// file the sync wrote (.wow/version lists it) is wow's, checked there. The check's runner and the gate run
// these through gate.ts beside this file, where the skill is taken (.wow/scripts/gates.ts).
//   node .agents/skills/legal/legal-check.ts --commit <file>...   what's staged in them, as the pre-commit hook reads it
//                                                       (check.ts --commit, through gate.ts); run by hand, it names
//                                                       the files with nothing staged, and fails when none has any
//   node .agents/skills/legal/legal-check.ts --since [<base>]     what the branch adds since main, or <base>, the working
//                                                       directory included (check.ts before WOW.md's check)
//   node .agents/skills/legal/legal-check.ts --body <file>        a body for GitHub, whole (agent-gate.ts, before gh posts it)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { recorded } from '../../../.wow/scripts/gates.ts';
import { type Reading, readings, RECORD } from './legal.ts';
import { type Source, unsuperscript } from './legal-source.ts';
import { every, version } from './places.ts';

const SKIP = 'legal-check: skip-file';
/** The sync's record of what it wrote, in a project */
const SYNCED = '.wow/version';
const ACT = /\b(Regulation|Directive|Treaty|GDPR|TFEU|TEU|määrus\w*|direktiiv\w*|ELTL|CELEX)\b|\b\d{4}\/\d{1,4}\b/i;
/** Where sources for every file are kept: one that can't hold its own (a message file in JSON) */
export const SOURCES = 'docs/legal/sources.md';
/** A further number in a list or a range after one sign: a section's number, never a version's id or a
 * day (§ 43⁶, 130062026010 or § 5 - 2026-12-28 name one section) */
const ITEM = String.raw`\d{1,4}(?![\d.\-–])`;
/** What joins the numbers of a list or a range: 5 and 6, 3–5, 5, 6 ja 7, 44 to 49 */
const JOIN = String.raw`,|–|-|\band\b|\bja\b|\bor\b|\bvõi\b|\bto\b`;
const RANGE = /^(–|-|to)$/;

/** The numbers a list or a range names, a range's between its ends included: 44–46 is 44, 45 and 46 */
function numbers(first: string, rest: string): string[] {
  const found = [first];
  for (const m of rest.matchAll(new RegExp(String.raw`(${JOIN})\s*(\d+)`, 'g'))) {
    const [from, to] = [Number(found.at(-1)), Number(m[2])];
    // A range is counted out only where it's ascending and short: anything else is its ends alone
    if (RANGE.test(m[1].trim()) && to > from && to - from <= 100) for (let n = from + 1; n < to; n++) found.push(String(n));
    found.push(m[2]);
  }
  return found;
}

/** The sections a line refers to, each as a key the record's sections share: 10b1, art6 */
export function references(line: string): string[] {
  const keys = [...line.matchAll(new RegExp(String.raw`§§?\s*-?\s*(\d+)\s*([⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^\d+|b\d+)?((?:\s*(?:${JOIN})\s*${ITEM})*)`, 'g'))].flatMap((m) => {
    const index = m[2] ? unsuperscript(m[2]).replace(/^[\^b]/, '') : '';
    const [, ...more] = numbers(m[1], m[3]);
    return [`${m[1]}${index ? `b${index}` : ''}`, ...more];
  });
  // An act's number in an address (a blog's /2024/12/) names no act
  if (ACT.test(line.replace(/https?:\/\/\S+/g, ''))) {
    for (const m of line.matchAll(new RegExp(String.raw`\b(?:Art\.?|Articles?|artikl?\w*)\s*(\d+)((?:\s*(?:${JOIN})\s*${ITEM})*)`, 'gi'))) {
      for (const n of numbers(m[1], m[2])) keys.push(`art${n}`);
    }
  }
  return [...new Set(keys)];
}

/** The key of a section as the record names it: para10b1lg7p3 and para10b1p3 are 10b1, art_14 is art14 */
export const key = (section: string) => section.replace(/^para/, '').replace(/(?:lg|p)\d.*$/, '').replace(/^art_(\d+).*$/, 'art$1');

/** Whether a line is a source: a reference, an address, a day, and read or carried over */
export function isSource(line: string): boolean {
  return references(line).length > 0 && /https?:\/\//.test(line) && /\b\d{4}-\d{2}-\d{2}\b/.test(line) && /\bread\b|carried over/i.test(line);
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

export interface Text {
  /** As said in a problem: a path, or "the body" */
  name: string;
  lines: string[];
  markdown: boolean;
  /** The lines added (1-based); all when null */
  added: Set<number> | null;
  /** A file a line links to, its lines, where it exists */
  linked: (target: string) => string[] | undefined;
  /** Whether a line holding the skip marker outside code skips it: a file's, never a body's */
  skippable: boolean;
}

/** Each problem with a text's added references and sources, against the record's readings and the
 * addresses the places' sources know */
export function problems(text: Text, read: Reading[], sources: Source[]): string[] {
  const lines = prose(text.lines, text.markdown);
  if (text.skippable && lines.some((line) => line.includes(SKIP))) return [];
  const sourced = (all: string[]) => all.filter(isSource).flatMap(references);
  const here = new Set(sourced(lines));
  const found: string[] = [];
  lines.forEach((line, i) => {
    if (text.added && !text.added.has(i + 1)) return;
    const keys = references(line);
    if (!keys.length) return;
    const at = `${text.name}:${i + 1}`;
    if (isSource(line)) {
      if (/carried over/i.test(line)) return;
      const named = version(line, sources);
      if (!named) {
        const forms = sources.map((source) => source.address).join(', or ');
        found.push(`${at}: a source marked read names no version: link the version read${forms ? ` (${forms})` : ' at a place\'s address, where its <code>-legal skill is taken (none is)'}, or mark it carried over`);
        return;
      }
      const days: string[] = line.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
      for (const k of keys) {
        if (!read.some((r) => r.version === named && key(r.section) === k && days.includes(r.read))) {
          found.push(`${at}: ${shown(k)} is marked read, but ${RECORD} has no reading of it in version ${named} on ${days.join(' or ')}: read it with node .agents/skills/legal/legal.ts, or mark it carried over`);
        }
      }
      return;
    }
    const linked = new Set([...links(line), SOURCES].flatMap((target) => sourced(prose(text.linked(target) ?? [], target.endsWith('.md')))));
    for (const k of keys.filter((k) => !here.has(k) && !linked.has(k))) {
      found.push(`${at}: ${shown(k)} has no source: beside it, or in a source row of this file or one it links to, give the act, the section, the version, the day read and the address, marked read or carried over, or in ${SOURCES} (\`legal\` skill)`);
    }
  });
  return found;
}

const shown = (k: string) => (k.startsWith('art') ? `Art. ${k.slice(3)}` : `§ ${k.replace(/b(\d+)$/, '^$1')}`);

/** The files a line links to: a Markdown link's target, or a path with a folder, as written */
function links(line: string): string[] {
  const markdown = [...line.matchAll(/\]\(([^)#\s]+)/g)].map((m) => m[1]);
  const bare = [...line.matchAll(/(?:^|[\s(`'"])((?:\.{1,2}\/)?[\w.-]+(?:\/[\w.-]+)+\.\w+)/g)].map((m) => m[1]);
  return [...new Set([...markdown, ...bare])].filter((target) => !/^[a-z]+:/i.test(target));
}

const git = (...args: string[]) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
const markdownFile = (file: string) => /\.(md|mdx|markdown)$/i.test(file);
const textual = (content: string) => !content.includes('\0');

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

/** A file a line of `from` links to, read by `read` from where the link leads */
function linker(from: string, read: (path: string) => string | undefined) {
  return (target: string) => {
    const paths = target === SOURCES ? [SOURCES] : [normalize(join(dirname(from), target)), normalize(target.replace(/^\.\//, ''))];
    for (const path of paths) {
      const content = read(path);
      if (content !== undefined) return content.split('\n');
    }
    return undefined;
  };
}

/** What's staged in the files, against the staged record */
export async function staged(files: string[]): Promise<string[]> {
  const sources = await every();
  const show = (path: string) => { try { return git('show', `:${path}`); } catch { return undefined; } };
  const read = readings(show(RECORD) ?? '');
  const synced = recorded(show(SYNCED) ?? '');
  const diff = addedLines(git('diff', '--cached', '-M', '-U0', '--no-color'));
  return files.filter((file) => file !== RECORD && !synced.has(file)).flatMap((file) => {
    const content = show(file);
    if (content === undefined || !textual(content)) return [];
    const added = diff.get(file) ?? new Set<number>();
    return problems({ name: file, lines: content.split('\n'), markdown: markdownFile(file), added, linked: linker(file, show), skippable: true }, read, sources);
  });
}

/** The files given by hand as the index names them: from the root, wherever the command is run */
function fromRoot(files: string[]): string[] {
  const prefix = git('rev-parse', '--show-prefix').trim();
  return files.map((file) => normalize(join(prefix, file)));
}

/** The files given with nothing staged in them, a moved file's old name included: run by hand on those,
 * --commit reads nothing */
function unstaged(files: string[]): string[] {
  const changed = new Set(git('diff', '--cached', '--no-renames', '--name-only', '--no-color').split('\n').filter(Boolean));
  return files.filter((file) => !changed.has(file));
}

/** What the branch adds since its base (main, else origin/main), the working directory included; nothing where there's no base */
export async function since(base?: string): Promise<string[]> {
  const root = git('rev-parse', '--show-toplevel').trim();
  const sources = await every();
  let from = '';
  for (const ref of base ? [base] : ['main', 'origin/main']) {
    try { from = git('merge-base', 'HEAD', ref).trim(); break; } catch { /* no such ref */ }
  }
  if (!from) return [];
  // Only a regular file, a link to one included: git lists a link to a directory as a file, and a
  // link to itself throws ELOOP
  const file = (at: string) => { try { return statSync(at).isFile(); } catch { return false; } };
  const disk = (path: string) => { const at = join(root, path); return file(at) ? readFileSync(at, 'utf8') : undefined; };
  const read = readings(disk(RECORD) ?? '');
  const synced = recorded(disk(SYNCED) ?? '');
  const diff = addedLines(git('-C', root, 'diff', '-M', '-U0', '--no-color', from));
  const untracked = git('-C', root, 'ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
  return [...diff.keys(), ...untracked].filter((file) => file !== RECORD && !synced.has(file)).flatMap((file) => {
    const content = disk(file);
    if (content === undefined || !textual(content)) return [];
    const added = untracked.includes(file) ? null : diff.get(file) ?? null;
    return problems({ name: file, lines: content.split('\n'), markdown: markdownFile(file), added, linked: linker(file, disk), skippable: true }, read, sources);
  });
}

/** A body for GitHub, whole, against the working directory's record */
export async function body(text: string, root = '.'): Promise<string[]> {
  const sources = await every();
  const record = join(root, RECORD);
  const read = readings(existsSync(record) ? readFileSync(record, 'utf8') : '');
  const shared = join(root, SOURCES);
  const linked = (target: string) => (target === SOURCES && existsSync(shared) ? readFileSync(shared, 'utf8').split('\n') : undefined);
  return problems({ name: 'the body', lines: text.split('\n'), markdown: true, added: null, linked, skippable: false }, read, sources);
}

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  let found: string[] | null = null;
  if (mode === '--commit' && rest.length) {
    // Run by hand, a file with nothing staged is said, not passed: --since reads what's committed
    const files = fromRoot(rest);
    const empty = unstaged(files);
    if (empty.length) console.error(`legal-check --commit reads only what's staged, and there's nothing staged in ${empty.join(', ')}: for lines already committed, run --since <base>`);
    found = empty.length === files.length ? ['nothing read: no file given has anything staged'] : await staged(files);
  } else found = mode === '--since' ? await since(rest[0])
    : mode === '--body' && rest[0] ? await body(readFileSync(rest[0], 'utf8'))
    : null;
  if (!found) {
    console.error('Usage: node .agents/skills/legal/legal-check.ts --commit <file>... | --since [<base>] | --body <file>');
    process.exitCode = 2;
  } else {
    for (const problem of found) console.error(`✗ ${problem}`);
    process.exitCode = found.length ? 1 : 0;
  }
}
