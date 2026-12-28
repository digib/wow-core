#!/usr/bin/env node
// Reads WCAG 2.2 from its source (the `accessibility` skill, digib/wow-core#208): a success criterion by its number, from
// the dated Recommendation the skill cites, printed as the standard words it (its name, its level, its
// text with its exceptions and notes) with the address that opens at it and its Understanding page's.
// Each one printed is recorded in the repository's docs/sources/read.jsonl (.wow/scripts/sources.ts),
// which wcag-check.ts compares a source marked `read` against. Never a summary: a fetch through a model
// can return one, and a rule written from it drifts (digib/wow-core#36).
//   node .agents/skills/accessibility/wcag.ts <criterion>...    2.5.8, or several
import { day, element, fetchText, type Get, plain, type Reading, record, repositoryRoot } from '../../../.wow/scripts/sources.ts';

/** The Recommendation the skill cites, by its dated address, which names its version */
export const RECOMMENDATION = 'https://www.w3.org/TR/2024/REC-WCAG22-20241212/';
export const VERSION = 'REC-WCAG22-20241212';
const ACT = 'WCAG 2.2';
/** What the Recommendation's page says it is, so another page (a summary, an error) isn't read as it */
const STATE = /<p id="w3c-state">[\s\S]*?W3C Recommendation[\s\S]*?datetime="2024-12-12"/;

/** Text read out of markup, the space a tag taken out leaves before punctuation closed up */
const text = (markup: string) => plain(markup).replace(/ ([,.;:)])/g, '$1').replace(/\( /g, '(');

/** A criterion's section as lines: its paragraphs, each exception or item a line of its own, each note */
export function lines(section: string): string[] {
  const breaks = '\u0001';
  let body = section
    .replace(/<div class="header-wrapper">[\s\S]*?<\/div>/, '')
    .replace(/<div class="doclinks">[\s\S]*?<\/div>/, '')
    .replace(/<p class="(conformance-level|change)">[\s\S]*?<\/p>/g, '');
  // A note whole, its title before its text: Note 1: …
  for (let at = body.search(/<div class="note"/); at >= 0; at = body.search(/<div class="note"/)) {
    const note = element(body, at, 'div');
    const title = /<span>([^<]*)<\/span>/.exec(note)?.[1] ?? 'Note';
    const said = text(note.replace(/<div role="heading"[\s\S]*?<\/div>/, ''));
    body = body.slice(0, at) + `${breaks}${title}: ${said}${breaks}` + body.slice(at + note.length);
  }
  body = body
    .replace(/<dd[^>]*>([\s\S]*?)<\/dd>/g, (_, dd: string) => `${text(dd)}${breaks}`)
    .replace(/<dt[^>]*>([\s\S]*?)<\/dt>\s*/g, (_, dt: string) => `${breaks}- ${text(dt)}: `)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/g, (_, li: string) => `${breaks}- ${text(li)}${breaks}`)
    .replace(/<\/?(p|ul|ol|dl)\b[^>]*>/g, breaks);
  return body.split(breaks).map(text).filter(Boolean);
}

/** The run: what it prints, and the exit code */
export async function main(args: string[], { get = fetchText as Get, root = repositoryRoot() as string | null, now = undefined as string | undefined, print = console.log, warn = console.error } = {}): Promise<number> {
  if (!args.length) {
    warn('Usage: node .agents/skills/accessibility/wcag.ts <criterion>...  (a success criterion\'s number, 2.5.8)');
    return 2;
  }
  let page: string;
  try {
    page = await get(RECOMMENDATION);
  } catch (error) {
    warn(`✗ ${(error as Error).message}`);
    return 1;
  }
  if (!STATE.test(page)) {
    warn(`✗ ${RECOMMENDATION} didn't answer with the Recommendation of 12 December 2024: nothing read, so a source citing it stays carried over`);
    return 1;
  }
  // The table of contents names each criterion's section by its number
  const ids = new Map([...page.matchAll(/<a class="tocxref" href="#([\w-]+)"><bdi class="secno">(\d+\.\d+\.\d+) <\/bdi>/g)].map((m) => [m[2], m[1]] as const));
  const read: Reading[] = [];
  let missing = 0;
  for (const asked of args) {
    const number = asked.replace(/^SC\s*/i, '');
    if (!/^\d+\.\d+\.\d+$/.test(number)) {
      warn(`✗ ${asked} isn't a success criterion's number, as 2.5.8 is`);
      missing++;
      continue;
    }
    const id = ids.get(number);
    const at = id ? page.indexOf(`<section id="${id}"`) : -1;
    if (!id || at < 0) {
      warn(`✗ ${ACT} has no success criterion ${number}`);
      missing++;
      continue;
    }
    const section = element(page, at, 'section');
    const name = text(/<h4[^>]*>[\s\S]*?<\/bdi>([\s\S]*?)<\/h4>/.exec(section)?.[1] ?? '');
    const level = /<p class="conformance-level">\(Level (A+)\)<\/p>/.exec(section)?.[1];
    const understanding = /<div class="doclinks"><a href="([^"]+)"/.exec(section)?.[1];
    const url = `${RECOMMENDATION}#${id}`;
    const removed = /\(Obsolete and removed\)$/.test(name);
    if (!level && !removed) {
      warn(`✗ ${number} ${name} names no level on the Recommendation's page: its markup may have changed, so nothing is read as it`);
      missing++;
      continue;
    }
    print(`\n# ${ACT}: ${number} ${name}\n${removed ? 'No level: removed' : `Level ${level}`}, version ${VERSION}\n<${url}>${understanding ? `\nUnderstanding: <${understanding}>` : ''}\n`);
    print(lines(section).join('\n'));
    read.push({ read: now ?? day(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone), source: 'w3c', act: ACT, section: number, version: VERSION, url });
  }
  record(read, root, warn);
  return missing ? 1 : 0;
}

// By the exit code, never process.exit, which on Linux drops what a pipe hasn't taken yet
if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
