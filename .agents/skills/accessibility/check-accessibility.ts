#!/usr/bin/env node
// Whether a project's accessibility record holds (accessibility skill), run by its `check` from its root:
//   node .agents/skills/accessibility/check-accessibility.ts
// It reads docs/accessibility.md only, runs no scanner and names none. It refuses, naming each:
//   - no record, one that doesn't say the level it aims at, or one without its three tables;
//   - a known failure without its rule, its page by path, its element, its issue, why or the
//     alternative offered, and one listed twice (the same rule, page, state and element); its State,
//     an optional column, names the revealed state it shows in (a dialog open), empty for the page as loaded;
//   - a rule off without its one page by path, its issue or why, or listed twice: never off for a
//     list of pages, a pattern or a whole site;
//   - a reading without its day, its reader (agent or person), who read, which journeys and what
//     was found; a person's without the browser and screen reader;
//   - a person's last pass over a year old; with none yet, no day the first is due, or that day past.
// The worked check of the project's technology reads the same tables through known().
import { existsSync, readFileSync } from 'node:fs';

export const RECORD = 'docs/accessibility.md';
const LEVEL = /^\*\*Aims at:\*\*[ \t]*\S/m;
const FIRST = /^\*\*A person's first pass is due:\*\*[ \t]*(.*?)[ \t]*$/m;
const COLUMNS = {
  readings: ['day', 'reader', 'who', 'with', 'journeys', 'found'],
  'known failures': ['rule', 'page', 'element', 'issue', 'why', 'alternative'],
  'rules off for one page': ['rule', 'page', 'issue', 'why'],
};
type Section = keyof typeof COLUMNS;

/** A table's row: its line in the file, and each cell under its column's name in lowercase */
interface Row { line: number; cell: (column: string) => string }

/** A known failure as the worked check compares it with what its scan finds: `state` the revealed state it shows in, '' for the page as loaded */
export interface Failure { rule: string; page: string; state: string; element: string; issue: string }
/** A rule off for one page */
export interface Off { rule: string; page: string; issue: string }

/** A row's cells: split at each | not escaped, a cell wholly in backticks without them */
const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/)
  .map((cell) => cell.trim().replace(/\\\|/g, '|').replace(/^`(.*)`$/, '$1').trim());

/** The record as it's read: line endings as \n, comments and code blocks blanked, its lines kept in place */
function read(text: string): string {
  const blank = (found: string) => found.replace(/[^\n]/g, '');
  return text.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, blank).replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, blank);
}

/** The tables of a record already read, by the heading each is under, in lowercase: a section's first table */
function tables(record: string): Map<string, { columns: string[]; rows: Row[] }> {
  const found = new Map<string, { columns: string[]; rows: Row[] }>();
  let section = '', open = false;
  record.split('\n').forEach((line, i) => {
    const heading = /^#+ +(.*)$/.exec(line);
    if (heading) { section = heading[1].trim().toLowerCase(); open = false; return; }
    if (!section) return;
    const table = found.get(section);
    if (!line.trim().startsWith('|')) { if (table && line.trim()) open = false; return; }
    const values = cells(line);
    if (!table) { found.set(section, { columns: values.map((v) => v.toLowerCase()), rows: [] }); open = true; return; }
    if (!open || values.every((v) => /^:?-+:?$/.test(v))) return;
    table.rows.push({ line: i + 1, cell: (column) => values[table.columns.indexOf(column)] ?? '' });
  });
  return found;
}

/** An issue's cell as its reference: #41, or an address without its angle brackets */
const issue = (cell: string) => cell.replace(/^<(.*)>$/, '$1');

/** The known failures and the rules off for a page, as the record lists them */
export function known(text: string): { failures: Failure[]; off: Off[] } {
  const found = tables(read(text));
  const rows = (section: Section) => found.get(section)?.rows ?? [];
  return {
    failures: rows('known failures').map((r) => ({ rule: r.cell('rule'), page: r.cell('page'), state: r.cell('state'), element: r.cell('element'), issue: issue(r.cell('issue')) })),
    off: rows('rules off for one page').map((r) => ({ rule: r.cell('rule'), page: r.cell('page'), issue: issue(r.cell('issue')) })),
  };
}

/** Whether text is a day that exists, as YYYY-MM-DD */
const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);
/** The day it is where the check runs, as people there write it into the record */
export function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
/** The same day a year later, compared as text */
const yearAfter = (day: string) => `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
/** The whole cell an issue's reference: #41, or an address */
const isIssue = (cell: string) => /^(#\d+|https?:\/\/\S+)$/.test(issue(cell));
/** One page by its path: /en/events, never a list or a pattern */
const isPage = (text: string) => /^\/[\w\-./~%]*$/.test(text);

/** What the record lacks on the day `today` (YYYY-MM-DD), and a line saying what it holds */
export function check(raw: string, today: string): { errors: string[]; summary: string } {
  const errors: string[] = [];
  const err = (what: string, line?: number) => errors.push(`${RECORD}${line ? `:${line}` : ''}: ${what}`);
  const text = read(raw);
  const found = tables(text);
  const rows = (section: Section) => found.get(section)?.rows ?? [];

  if (!LEVEL.test(text)) err('doesn\'t say the level it aims at: a line starting "**Aims at:**"');
  for (const [section, columns] of Object.entries(COLUMNS)) {
    const table = found.get(section);
    const title = `${section[0].toUpperCase()}${section.slice(1)}`;
    if (!table) { err(`no table under "${title}"`); continue; }
    for (const column of columns.filter((c) => !table.columns.includes(c))) err(`the table under "${title}" has no column "${column[0].toUpperCase()}${column.slice(1)}"`);
  }

  const seen = new Set<string>();
  for (const r of rows('known failures')) {
    const [rule, page, state, element] = [r.cell('rule'), r.cell('page'), r.cell('state'), r.cell('element')];
    if (!rule) { err('a known failure names no rule', r.line); continue; }
    if (!isPage(page)) { err(`the known failure ${rule} names no page by its path (/en/events)`, r.line); continue; }
    const name = `the known failure ${rule} on ${page}${state ? ` with ${state}` : ''}`;
    if (!element) err(`${name} names no element`, r.line);
    if (!isIssue(r.cell('issue'))) err(`${name} has no issue`, r.line);
    if (!r.cell('why')) err(`${name} doesn't say why`, r.line);
    if (!r.cell('alternative')) err(`${name} offers no alternative`, r.line);
    const fingerprint = [rule, page, state, element].join('\u0000');
    if (seen.has(fingerprint)) err(`${name}, ${element} is listed twice`, r.line);
    seen.add(fingerprint);
  }

  for (const r of rows('rules off for one page')) {
    const [rule, page] = [r.cell('rule'), r.cell('page')];
    if (!rule) { err('a rule off isn\'t named', r.line); continue; }
    if (!isPage(page)) { err(`the rule ${rule} is off for more than one page, or names none by its path: a rule is off for a single page, never a site`, r.line); continue; }
    if (seen.has([rule, page].join('\u0000'))) err(`the rule ${rule} off on ${page} is listed twice`, r.line);
    seen.add([rule, page].join('\u0000'));
    if (!isIssue(r.cell('issue'))) err(`the rule ${rule} off on ${page} has no issue`, r.line);
    if (!r.cell('why')) err(`the rule ${rule} off on ${page} doesn't say why`, r.line);
  }

  const passes: string[] = [];
  for (const r of rows('readings')) {
    const [day, reader] = [r.cell('day'), r.cell('reader').toLowerCase()];
    if (!isDay(day)) { err('a reading has no day, as YYYY-MM-DD', r.line); continue; }
    if (day > today) { err(`the reading of ${day} is a day after today`, r.line); continue; }
    if (reader !== 'agent' && reader !== 'person') { err(`the reading of ${day} is neither an agent's nor a person's: its Reader is "${r.cell('reader')}"`, r.line); continue; }
    const name = `the ${reader}'s reading of ${day}`;
    if (!r.cell('who')) err(`${name} doesn't say who read`, r.line);
    if (!r.cell('journeys')) err(`${name} doesn't say which journeys`, r.line);
    if (!r.cell('found')) err(`${name} doesn't say what was found ("nothing", or each finding with its issue)`, r.line);
    if (reader === 'person') {
      if (!r.cell('with')) err(`${name} names no browser and screen reader`, r.line);
      passes.push(day);
    }
  }

  const last = passes.sort().at(-1);
  const due = FIRST.exec(text)?.[1] ?? '';
  let pass = '';
  if (last) {
    if (yearAfter(last) < today) err(`a person's last pass was ${last}, over a year ago: the journeys are due a pass with a screen reader`);
    pass = `a person's last pass ${last}`;
  } else if (!isDay(due)) {
    err('no person\'s pass, and no day the first is due: write it after "A person\'s first pass is due:", as YYYY-MM-DD');
  } else {
    if (due < today) err(`a person's first pass was due ${due}, and none is recorded`);
    pass = `a person's first pass due ${due}`;
  }

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const summary = `${count(rows('known failures').length, 'known failure', 'known failures')}, ${count(rows('rules off for one page').length, 'rule off for a page', 'rules off for a page')}, ${pass}`;
  return { errors, summary };
}

if (import.meta.main) process.exitCode = main();

/** The check of the accessibility record: its exit code */
function main(): number {
  if (!existsSync(RECORD)) {
    console.error(`${RECORD}: no record: start it from .agents/skills/accessibility/record-template.md`);
    return 1;
  }
  const { errors, summary } = check(readFileSync(RECORD, 'utf8'), today());
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`${errors.length} thing${errors.length === 1 ? '' : 's'} the accessibility record lacks`);
    return 1;
  }
  console.log(`Accessibility's record holds: ${summary}`);
  return 0;
}
