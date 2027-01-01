#!/usr/bin/env node
// Whether a project's skills meet the Agent Skills specification's limits (documentation skill, Skills),
// run by its `check` from its root:
//   node .agents/skills/documentation/check-skills.ts
// It refuses, naming each, a skill in .agents/skills/ whose:
//   - front matter isn't YAML an agent can read (a `: ` in an unquoted value, a quote not closed);
//   - `name` isn't its folder's, or isn't lowercase letters, digits and single hyphens, or is over 64
//     characters;
//   - `description` isn't on its own line of the front matter, or is over 1024 characters;
//   - body, after the front matter, isn't under 500 lines, or is over about 5000 tokens (characters / 4);
//   - front matter has a field the specification doesn't (it has name, description, license,
//     compatibility, metadata, allowed-tools), a `compatibility` over 500 characters, or one of those
//     in another shape than the specification's (`metadata` a map of keys to text, the rest text on
//     one line);
//   - SKILL.md, or a Markdown file beside it, links to a file of the skill that isn't there, its
//     name's case included (links in code or a comment are examples, left out);
//   - Markdown file beside SKILL.md isn't named there by its path: nothing tells an agent when to read
//     it. A README, LICENSE or CHANGELOG, and what's under node_modules/ or a hidden folder, aren't asked.
// Synced copies are checked as they are, stamp included: that's what an agent reads.
// And a skill of the project's own that `WOW.md`'s Additions doesn't name (documentation skill, A
// rule's home): one no line there answers for is a rule whose home no one asked.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { BLOCK, list, parse } from '../../../.wow/scripts/front-matter.ts';
import { recorded } from '../../../.wow/scripts/gates.ts';

const SKILLS = '.agents/skills';

/** The specification's front matter fields */
const FIELDS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];

/** A skill's body in tokens, about: the characters / 4 of what follows its front matter, as an agent
 * reads it (the file's last newline ends a line) */
export function tokens(body: string): number {
  return Math.floor((Buffer.byteLength(body.replace(/\n$/, '')) + 1) / 4);
}

/** Each rule the skill in a folder breaks */
export function broken(dir: string): string[] {
  const folder = basename(dir);
  let front;
  try {
    front = parse(readFileSync(join(dir, 'SKILL.md'), 'utf8'));
  } catch (error) {
    return [`front matter: ${(error as Error).message}`];
  }
  const name = String(front.data.get('name') ?? '');
  const description = front.data.get('description') ?? '';
  // The body as an agent reads it: the lines after the closing --- (the file's last newline ends one)
  const body = front.body.replace(/\n$/, '');
  const lines = body ? body.split('\n').length : 0;
  const size = tokens(front.body);
  const rules: string[] = [];
  if (name !== folder) rules.push(`name "${name}" isn't its folder's, ${folder}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) rules.push(`name "${name}" isn't lowercase letters, digits and single hyphens`);
  if (name.length > 64) rules.push(`name is ${name.length} characters, over 64`);
  if (typeof description !== 'string' || !description || BLOCK.test(description)) {
    rules.push("description isn't on its line of the front matter");
  } else if (characters(description) > 1024) {
    rules.push(`description is ${characters(description)} characters, over 1024`);
  }
  if (lines >= 500) rules.push(`body is ${lines} lines, not under 500`);
  if (size > 5000) rules.push(`body is about ${size} tokens (characters / 4), over 5000`);
  const others = [...front.data.keys()].filter((key) => !FIELDS.includes(key));
  if (others.length) rules.push(`${others.join(', ')}: not the specification's fields (${FIELDS.join(', ')})`);
  for (const key of ['license', 'compatibility', 'allowed-tools']) {
    const value = front.data.get(key);
    if (value === undefined) continue;
    if (typeof value !== 'string' || !value || BLOCK.test(value)) {
      rules.push(`${key} isn't text on its line${key === 'allowed-tools' ? ', the tools separated by spaces' : ''}`);
    } else if (key === 'compatibility' && characters(value) > 500) {
      rules.push(`compatibility is ${characters(value)} characters, over 500`);
    }
  }
  const metadata = front.data.get('metadata');
  if (metadata !== undefined && (typeof metadata !== 'object' || Array.isArray(metadata))) rules.push("metadata isn't a map of keys to text");
  return [...rules, ...files(dir, front.body)];
}

/** A text's length as the specification counts it, in characters, not UTF-16's units */
const characters = (text: string) => [...text].length;

/** A Markdown text with its fenced code blocks and HTML comments blanked: a fence indented, in a
 * quote, longer than three, or never closed (it then runs to the end) included */
export function prose(text: string): string {
  const out: string[] = [];
  let close: RegExp | undefined;
  for (const line of text.split('\n')) {
    const bare = line.replace(/^\s*(>\s*)*/, '');
    if (close) {
      if (close.test(bare)) close = undefined;
      out.push('');
      continue;
    }
    const open = /^(`{3,}|~{3,})/.exec(bare);
    if (open) close = new RegExp(`^\\${open[1][0]}{${open[1].length},}\\s*$`);
    out.push(open ? '' : line);
  }
  return out.join('\n').replace(/<!--[\s\S]*?-->/g, '');
}

/** The files a Markdown text links to by a relative path (inline, an image, or a reference's
 * definition), its anchor and query dropped and decoded (`%20`): a link in code (a fenced block, a
 * code span) or a comment is an example, left out */
export function links(text: string): string[] {
  const plain = prose(text).replace(/(`+)(?:(?!\n\s*\n)[\s\S])*?\1/g, '');
  const inline = [...plain.matchAll(/(?<!\\)\]\(\s*(?:<([^>\n]*)>|((?:[^()\s]|\([^()\s]*\))+))/g)];
  const defined = [...plain.matchAll(/^ {0,3}\[(?!\^)[^\]\n]+\]:\s*(?:<([^>\n]*)>|(\S+))/gm)];
  return [...inline, ...defined]
    .map((match) => (match[1] ?? match[2]).replace(/[?#].*$/, ''))
    .filter((path) => path && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(path))
    .map((path) => { try { return decodeURIComponent(path); } catch { return path; } });
}

/** Whether a path inside a folder is there, each name's case as written: a Mac's disk ignores case,
 * a Linux CI's doesn't */
function there(dir: string, path: string): boolean {
  let at = dir;
  try {
    for (const name of path.split('/')) {
      if (!readdirSync(at).includes(name)) return false;
      at = join(at, name);
    }
    return true;
  } catch {
    return false;
  }
}

/** Under a skill, what's not for an agent: a folder a tool fills or hides (node_modules/, .cache/),
 * another SKILL.md, and the files a folder has for people browsing it */
const NOT_READ = /(^|\/)(node_modules|\.[^/]+)\/|(^|\/)SKILL\.md$|(^|\/)(README|LICENSE|CHANGELOG)\.md$/i;

/** What a skill's files break: a link, in SKILL.md or a Markdown file beside it, to a file of the
 * skill that isn't there, read from the linking file as Markdown does or from the skill's root as
 * the specification says (one leaving the folder, to another skill, isn't followed: a project may not
 * take that one); and a Markdown file beside SKILL.md that it doesn't name by its path, so no agent is
 * told when to read it. That also keeps every file one level from SKILL.md. */
function files(dir: string, body: string): string[] {
  const rules: string[] = [];
  const beside = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((path) => path.endsWith('.md') && !NOT_READ.test(path))
    .sort();
  for (const from of ['SKILL.md', ...beside]) {
    const text = from === 'SKILL.md' ? body : readFileSync(join(dir, from), 'utf8');
    for (const link of new Set(links(text))) {
      const readings = [join(dirname(from), link), link].map((path) => relative(dir, resolve(dir, path)).split(sep).join('/'));
      if (readings.some((to) => to.startsWith('..'))) continue;
      if (!readings.some((to) => there(dir, to))) rules.push(`${from} links to ${link}, which isn't there`);
    }
  }
  const named = prose(body);
  for (const path of beside) {
    const as = [path, encodeURI(path)].map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    if (!new RegExp(`(^|[^\\w./-]|\\./)(${as})(?![\\w.-])`).test(named)) {
      rules.push(`${path} isn't named in SKILL.md: say when to read it there, or remove it`);
    }
  }
  return rules;
}

/** The folders in .agents/skills/ holding a skill */
function skills(root: string): string[] {
  const dir = join(root, SKILLS);
  const folders = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [];
  return folders.filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'SKILL.md'))).map((entry) => entry.name);
}

/** The skills that aren't wow's and that `WOW.md`'s Additions doesn't name in backticks, anywhere in
 * it, its comments and code blocks aside: by its name, or by a start several share (`drupal-*`, a
 * pack's). Not wow's are those the record of the sync (.wow/version) doesn't list: neither wow's
 * copies nor one kept from before wow. One under `skip` isn't asked either: Skills not taken answers
 * for it. With no record (wow itself, a project before its first sync) none is asked. */
export function unlisted(root = '.'): string[] {
  const record = join(root, '.wow/version');
  if (!existsSync(record)) return [];
  const synced = recorded(readFileSync(record, 'utf8'));
  const file = join(root, 'WOW.md');
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const skipped = list('skip', file);
  const plain = text.replace(/<!--[\s\S]*?-->/g, '').replace(/^```[\s\S]*?^```/gm, '');
  const from = /^## Additions[ \t]*$/m.exec(plain);
  const after = from ? plain.slice(from.index + from[0].length) : '';
  const end = after.search(/^## /m);
  const named = [...(end < 0 ? after : after.slice(0, end)).matchAll(/`([a-z0-9-]+\*?)`/g)].map((match) => match[1]);
  return skills(root).filter((name) => {
    const dir = `${SKILLS}/${name}/`;
    if (synced.has(`${dir}SKILL.md`) || skipped.some((entry) => entry === dir || entry === `${dir}SKILL.md`)) return false;
    return !named.some((n) => (n.endsWith('*') ? name.startsWith(n.slice(0, -1)) : n === name));
  });
}

if (import.meta.main) {
  let failed = false;
  for (const name of skills('.')) {
    for (const rule of broken(join(SKILLS, name))) {
      console.error(`${name}: ${rule}`);
      failed = true;
    }
  }
  for (const name of unlisted()) {
    console.error(`${name}: isn't wow's, and isn't in \`WOW.md\`'s Additions: its line there says why it's this project's, or which pack's it is (documentation skill, A rule's home)`);
    failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}
