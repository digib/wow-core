#!/usr/bin/env node
// A source of WCAG's marked read was read (the `accessibility` skill, digib/wow-core#208). A source is a line linking a
// criterion in a dated Recommendation (https://www.w3.org/TR/<year>/REC-WCAG2x-<day>/#<id>), with a day
// (YYYY-MM-DD) and `read` or `carried over`; marked read, docs/sources/read.jsonl, which wcag.ts writes,
// has that criterion read in that version on one of the line's days. Only added lines count; in Markdown
// and in a body, code (`…` and fenced blocks) is an example. A line linking a criterion with no day or no
// mark is a link, not a source; one marked read whose address moves with each version (/TR/WCAG22/,
// http:) is refused, since no reading can be told for it. The check's runner and the gate run these through gate.ts beside this
// file, where the skill is taken (.wow/scripts/gates.ts), whether or not `legal` is.
//   node .agents/skills/accessibility/wcag-check.ts --commit <file>...   what's staged in them
//   node .agents/skills/accessibility/wcag-check.ts --since [<base>]     what the branch adds since main, or <base>
//   node .agents/skills/accessibility/wcag-check.ts --body <file>        a body for GitHub, whole
import { readFileSync } from 'node:fs';
import { body as bodyOf, byHand, type Gathered, prose, type Reading, RECORD, since as branch, staged as stagedOf, type Text } from '../../../.wow/scripts/sources.ts';

/** A link to a criterion in a dated Recommendation: its version and the criterion's id */
const LINK = /https:\/\/www\.w3\.org\/TR\/\d{4}\/(REC-WCAG2\d-\d{8})\/#([\w-]+)/g;
/** A link to WCAG's text at any other address: the latest version's, or a criterion in another form of
 * the dated one (http:, no www). The dated one with no criterion is the whole document, no criterion's
 * source */
const UNDATED = /w3\.org\/TR\/(?:WCAG2\d\b|\d{4}\/REC-WCAG2\d-\d{8}\/#)/i;
/** The standard a version is: REC-WCAG22-20241212 is WCAG 2.2 */
const standard = (version: string) => `WCAG 2.${/^REC-WCAG2(\d)/.exec(version)?.[1]}`;

/** Each problem with a text's added sources of WCAG's, against the record's readings */
export function problems(text: Text, read: Reading[]): string[] {
  const found: string[] = [];
  prose(text.lines, text.markdown).forEach((line, i) => {
    if (text.added && !text.added.has(i + 1)) return;
    const links = [...line.matchAll(LINK)];
    const days: string[] = line.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
    if (!days.length || /carried over/i.test(line) || !/\bread\b/i.test(line)) return;
    if (!links.length) {
      if (UNDATED.test(line)) found.push(`${text.name}:${i + 1}: a source of WCAG's marked read links an address that names no version: link the criterion in the dated Recommendation (https://www.w3.org/TR/2024/REC-WCAG22-20241212/#<id>, as wcag.ts prints it), or mark it carried over`);
      return;
    }
    for (const [url, version, id] of links) {
      if (read.some((r) => r.version === version && r.url === url && days.includes(r.read))) continue;
      found.push(`${text.name}:${i + 1}: ${standard(version)}'s #${id} is marked read, but ${RECORD} has no reading of it in ${version} on ${days.join(' or ')}: read it with node .agents/skills/accessibility/wcag.ts, or mark it carried over`);
    }
  });
  return found;
}

const check = (gathered: Gathered) => gathered.texts.flatMap((text) => problems(text, gathered.read));

/** What's staged in the files, against the staged record */
export const staged = (files: string[]) => check(stagedOf(files));
/** What the branch adds since its base (main, else origin/main), the working directory included */
export const since = (base?: string) => check(branch(base));
/** A body for GitHub, whole, against the working directory's record */
export const body = (text: string, root = '.') => check(bodyOf(text, root));

if (import.meta.main) {
  const [mode, ...rest] = process.argv.slice(2);
  const found = mode === '--commit' && rest.length ? await byHand('wcag-check', rest, staged)
    : mode === '--since' ? since(rest[0])
    : mode === '--body' && rest[0] ? body(readFileSync(rest[0], 'utf8'))
    : null;
  if (!found) {
    console.error('Usage: node .agents/skills/accessibility/wcag-check.ts --commit <file>... | --since [<base>] | --body <file>');
    process.exitCode = 2;
  } else {
    for (const problem of found) console.error(`✗ ${problem}`);
    process.exitCode = found.length ? 1 : 0;
  }
}
