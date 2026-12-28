#!/usr/bin/env node
// Reads law from its source (the `legal` skill): a section of an act in a version, printed with its act's
// title, the version and the days it's in force, and the address that opens at it; each one printed is
// recorded in the repository's docs/sources/read.jsonl (.wow/scripts/sources.ts), which legal-check.ts
// compares a source marked `read` against. One interface, a source per place WOW.md lists under `places:` (places.ts): how each names
// its acts and sections is its place's skill's (`<code>-legal`).
//   node .agents/skills/legal/legal.ts <place> <act> <section>... [--on <day>] [--lang <language>]
//       a section in the version in force today, or on --on's day (YYYY-MM-DD); later versions are named
//   node .agents/skills/legal/legal.ts <place> <act> --find <words>
//       each line of the act's sections holding the words, under its section; nothing is recorded
import type { Act, Source } from './legal-source.ts';
import { places } from './places.ts';
// The record and its reading are every source's, shared (digib/wow-core#208)
import { day, fetchText, type Reading, record, repositoryRoot } from '../../../.wow/scripts/sources.ts';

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

// By the exit code, never process.exit, which on Linux drops what a pipe hasn't taken yet: an act's text, read
// through a pipe, arrives whole
if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
