// The YAML front matter of a Markdown file (a skill's SKILL.md, a project's WOW.md), read as wow writes
// it: `key: value` with plain, "double" or 'single' quoted strings and # comments; lists in block
// (`  - item`) or flow (`[a, b]`) style; one level of map (`metadata:` and `  key: value`, a key an owner/name
// and a value empty too, as `repos:` has them). A folded or
// literal block (`>`, `|`) is kept as its indicator, not read, so a check can name it. Anything else is
// refused with its line, rather than read wrongly. Used by the skills' and stories' checks and sync.ts.
// The gate and git's hooks read WOW.md through settings(), which never throws (GH-5).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';

export type Value = string | string[] | { [key: string]: string };

/** A folded or literal block's indicator (`>`, `|-`), which parse keeps as the value, unread */
export const BLOCK = /^[>|][-+0-9]*$/;

export interface Parsed {
  /** The front matter's keys in order; empty when the file has none */
  data: Map<string, Value>;
  /** What follows the closing ---, the whole text when there's no front matter */
  body: string;
}

/** A plain or quoted scalar, its trailing comment dropped */
function scalar(raw: string, line: number): string {
  const text = raw.trim();
  const quote = text[0];
  if (quote === '"' || quote === "'") {
    let value = '';
    let i = 1;
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote === "'" && c === "'" && text[i + 1] === "'") { value += "'"; i++; continue; }
      if (quote === '"' && c === '\\' && i + 1 < text.length) { value += text[++i]; continue; }
      if (c === quote) break;
      value += c;
    }
    if (i >= text.length) throw new Error(`line ${line}: the quote isn't closed`);
    const rest = text.slice(i + 1).trim();
    if (rest && !rest.startsWith('#')) throw new Error(`line ${line}: text after the closing quote`);
    return value;
  }
  // A comment starts at # after a space, as YAML reads it
  const plain = text.replace(/(^|\s)#.*$/, '').trim();
  // YAML reads `: ` as another key, so a parser refuses it: an agent's would too
  if (/:(\s|$)/.test(plain)) throw new Error(`line ${line}: ": " in a value that isn't quoted; quote it`);
  return plain;
}

/** Items of a flow list, `[a, "b", c]` */
function flow(raw: string, line: number): string[] {
  const text = raw.replace(/(^|\s)#.*$/, '').trim();
  if (!text.endsWith(']')) throw new Error(`line ${line}: a [ list ends on its own line`);
  const inner = text.slice(1, -1).trim();
  return inner ? inner.split(',').map((item) => scalar(item, line)).filter((item) => item !== '') : [];
}

export function parse(text: string): Parsed {
  const lines = text.split(/\r?\n/);
  const data = new Map<string, Value>();
  if (lines[0] !== '---') return { data, body: text };
  const end = lines.indexOf('---', 1);
  if (end === -1) throw new Error('line 1: the front matter has no closing ---');
  for (let i = 1; i < end; i++) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const match = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line);
    if (!match) throw new Error(`line ${i + 1}: not a key: value at the line's start ("${line.trim()}")`);
    const [, key, rawValue = ''] = match;
    const value = rawValue.replace(/(^|\s)#.*$/, '').trim();
    if (BLOCK.test(value)) {
      data.set(key, value);
      while (i + 1 < end && (/^\s/.test(lines[i + 1]) || !lines[i + 1].trim())) i++;
    } else if (value.startsWith('[')) {
      data.set(key, flow(rawValue, i + 1));
    } else if (value) {
      data.set(key, scalar(rawValue, i + 1));
    } else {
      // A block list or a map under it, or nothing
      const items: string[] = [];
      const map: { [key: string]: string } = {};
      let indent = '';
      while (i + 1 < end && /^\s+\S/.test(lines[i + 1])) {
        const nested = lines[++i];
        if (nested.trimStart().startsWith('#')) continue;
        // One level only: a line indented otherwise than the first is a deeper map's, refused, never flattened
        const at = /^\s*/.exec(nested)?.[0] ?? '';
        indent ||= at;
        if (at !== indent) throw new Error(`line ${i + 1}: under ${key}, only - items or key: value pairs, not both or deeper`);
        const item = /^\s+-\s+(.*)$/.exec(nested);
        // A key may be a repository's owner/name (repos:, digib/wow-core#217), and its value empty for a default
        const pair = /^\s+([A-Za-z0-9_./-]+):(?:\s+(.*))?$/.exec(nested);
        if (item && !Object.keys(map).length) items.push(scalar(item[1], i + 1));
        else if (pair && !items.length) {
          if (pair[1] in map) throw new Error(`line ${i + 1}: ${pair[1]} twice under ${key}`);
          const value = scalar(pair[2] ?? '', i + 1);
          // YAML reads these as null, which wow never writes: an agent's parser and this one would disagree
          if (/^(~|null|Null|NULL)$/.test(value)) throw new Error(`line ${i + 1}: ${value} under ${key} is YAML's null; leave the value empty`);
          map[pair[1]] = value;
        } else throw new Error(`line ${i + 1}: under ${key}, only - items or key: value pairs, not both or deeper`);
      }
      data.set(key, items.length ? items : Object.keys(map).length ? map : '');
    }
  }
  return { data, body: lines.slice(end + 1).join('\n') };
}

/** WOW.md's settings as the gate and git's hooks read them (GH-5): never by throwing */
export interface Settings {
  data: Map<string, Value>;
  /** The text they were read from: '' where there's no file, or where they're unknown */
  text: string;
  /** The working tree's file; HEAD's, where that doesn't parse; none; or unknown, where neither parses */
  from: 'file' | 'head' | 'none' | 'unknown';
  /** One line saying what didn't parse and what was read instead, '' where the file parsed */
  note: string;
}

const read = new Map<string, Settings>();

/** WOW.md's settings: where the working tree's doesn't parse (a merge's conflict markers, a line
 * mistyped), HEAD's, said in `note`; where HEAD's doesn't either, or there's none, unknown, each
 * setting left to its reader's strictest. Read once a file in a process */
export function settings(file = 'WOW.md'): Settings {
  const path = resolve(file);
  const known = read.get(path);
  if (known) return known;
  let found: Settings;
  if (!existsSync(path)) found = { data: new Map(), text: '', from: 'none', note: '' };
  else {
    const text = readFileSync(path, 'utf8');
    const name = basename(path);
    try {
      found = { data: parse(text).data, text, from: 'file', note: '' };
    } catch (error) {
      const why = `${name} doesn't parse (${(error as Error).message})`;
      let head: string | null = null;
      try {
        head = execFileSync('git', ['show', `HEAD:./${name}`], { cwd: dirname(path), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      } catch { /* no HEAD, no repository, or HEAD has no such file */ }
      try {
        if (head === null) throw new Error('none');
        found = { data: parse(head).data, text: head, from: 'head', note: `${why}: read as HEAD has it until it's fixed` };
      } catch {
        found = { data: new Map(), text: '', from: 'unknown', note: `${why}${head === null ? '' : ", nor does HEAD's"}: fix that line, or git checkout HEAD -- ${name}` };
      }
    }
  }
  read.set(path, found);
  return found;
}

/** A string setting of WOW.md in the working directory, or its default; from settings already read, where given */
export function setting(key: string, fallback: string, file: string | Settings = 'WOW.md'): string {
  if (typeof file === 'string' && !existsSync(file)) return fallback;
  const value = (typeof file === 'string' ? parse(readFileSync(file, 'utf8')) : file).data.get(key);
  return typeof value === 'string' && value ? value : fallback;
}

/** Whether a WOW.md's text has the check run in CI (`ci`, digib/wow#505): on where it says on or nothing,
 * off where it says off, its why among the differences; anything else is an error, never taken for either */
export function ciOn(wowMd: string): boolean {
  const value = parse(wowMd).data.get('ci') ?? 'on';
  if (value === 'on' || value === '') return true;
  if (value === 'off') return false;
  throw new Error(`WOW.md's ci "${typeof value === 'string' ? value : '…'}": on, or off with why below (templates/WOW.md)`);
}

/** The Project the repository plans in: the number given, under the repository's owner, otherwise WOW.md's
 * `project:` (`<owner>/<number>`); undefined where there's neither, as for a project planning by milestone.
 * A `project:` that names none (the template's line left as it is, a bare number, an address) is an
 * error, never taken for no Project. Read by setup-github.ts and sprint's plan.ts */
export function projectOf(owner: string, number: string | undefined, wowMd: string): { owner: string; number: string } | undefined {
  if (number) return { owner, number };
  const setting = parse(wowMd).data.get('project');
  if (setting === undefined) return undefined;
  const named = typeof setting === 'string' ? /^([\w.-]+)\/(\d+)$/.exec(setting.trim()) : null;
  if (!named) throw new Error(`WOW.md's project "${typeof setting === 'string' ? setting : '…'}": write it as <owner>/<number>, e.g. example/3, or remove the line where the project plans by milestone`);
  return { owner: named[1], number: named[2] };
}

/** A list setting of WOW.md (`skip`): a list, or a string's words; from settings already read, where given */
export function list(key: string, file: string | Settings = 'WOW.md'): string[] {
  if (typeof file === 'string' && !existsSync(file)) return [];
  const value = (typeof file === 'string' ? parse(readFileSync(file, 'utf8')) : file).data.get(key);
  if (Array.isArray(value)) return value;
  return typeof value === 'string' && value ? value.split(/\s+/) : [];
}
