#!/usr/bin/env node
// Whether a project's user stories, journeys and tests agree (ux skill), run by its `check` from its root:
//   node .agents/skills/ux/check-stories.ts
// It refuses, naming each:
//   - a story in a file and not in the index, under another file there, or in the index with no file;
//   - a story whose "As a" starts with no role from the index's list, and a role on no journey's step;
//   - a criterion a journey's step names that no story has; a test its Tests line lists that doesn't
//     exist or tags none of its criteria;
//   - where the index keeps a story's journeys or tests, any but the journeys whose steps name its
//     criteria and the tests whose @covers tags do;
//   - a criterion ticked that no test tags, and a tag that names no criterion.
// A tag is a comment's line (` * @covers …` or `// @covers …`), so a test's text naming one isn't read
// as one; a `fixtures` folder (made-up data, not tests of this project) and node_modules aren't read.
// Where they are: WOW.md's `stories` (docs/user-stories) and `tests` (tests; several, between spaces).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { list, setting } from '../../../.wow/scripts/front-matter.ts';

const SEP = '\u0000';
const key = (...parts: string[]) => parts.join(SEP);
const split = (k: string) => k.split(SEP);

const trim = (s: string) => s.trim();
const bare = (s: string) => trim(s).toLowerCase().replace(/^(an?|the) /, '');
/** Whether text starts with role r, as a word or its plural ("background jobs" for "a background job") */
function startsWithRole(text: string, role: string): boolean {
  const t = bare(text);
  if (!t.startsWith(role)) return false;
  const rest = t.slice(role.length);
  return !/^[a-z]/.test(rest) || /^s([^a-z]|$)/.test(rest);
}
const codes = (s: string) => s.match(/AC\.[0-9]+\.[0-9]+\.[0-9]+/g) ?? [];
const path = (p: string) => p.replace(/^\.\//, '');
/** What's between backticks */
const quoted = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map((m) => path(m[1]));
const storyOf = (code: string) => code.split('.')[1];
/** A heading's anchor, as GitHub makes it */
const slug = (s: string) => trim(s).toLowerCase().replace(/[\][!"#$%&'()*+,./:;<=>?@\\^`{|}~]/g, '').replace(/ /g, '-');
/** awk's split on |: the text before the first | is cell 1 */
const cells = (line: string) => ['', ...line.split('|')];

/** A comment's line holding a test's tags */
const TAG = /^\s*(?:\*|\/\/)\s*@covers\b/;
/** Files under a directory holding @covers, as grep -rl finds them, its fixtures and node_modules left out */
function covering(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== 'fixtures' && entry.name !== 'node_modules') found.push(...covering(p)); }
    else if (entry.isFile() && readFileSync(p, 'utf8').includes('@covers')) found.push(p);
  }
  return found;
}

/** The disagreements, and the number of stories */
export function check(dir: string, testDirs: string[]): { errors: string[]; stories: number } {
  const idx = `${dir}/README.md`;
  const jrn = `${dir}/journeys.md`;
  const errors: string[] = [];
  const err = (where: string, what: string) => errors.push(`${where}: ${what}`);

  const roles: string[] = [], roleName: string[] = [];
  const listed = new Set<string>(), listedFile = new Map<string, string>();
  const listedJourney = new Set<string>(), listedTest = new Set<string>();
  let keepsJourneys = false, keepsTests = false;
  const fileOf = new Map<string, string>(), asA = new Map<string, string>();
  const criterion = new Map<string, string>(), ticked = new Set<string>();
  const journey = new Map<string, string>(), who: string[] = [];
  const names = new Set<string>(), walks = new Set<string>();
  const covers = new Set<string>(), tagAt = new Map<string, string>(), testsOf = new Set<string>();

  // The index
  let section = '', header = false;
  let col = new Map<string, number>();
  for (const line of readFileSync(idx, 'utf8').split('\n')) {
    if (line.startsWith('## ')) { section = trim(line.slice(3)).toLowerCase(); continue; }
    if (section === 'roles' && /^- \*\*[^*]+:\*\*/.test(line)) {
      const r = line.replace(/^- \*\*/, '').replace(/:\*\*.*/, '');
      roles.push(bare(r)); roleName.push(r);
      continue;
    }
    if (section === 'stories' && line.startsWith('|')) {
      const c = cells(line);
      if (!header) { col = new Map(); for (let i = 2; i < c.length - 1; i++) col.set(trim(c[i]).toLowerCase(), i); header = true; continue; }
      const num = /^[0-9]+/.exec(trim(c[2]))?.[0];
      if (!num) continue;
      listed.add(num);
      const fileCell = col.has('file') ? c[col.get('file')!] : undefined;
      const link = fileCell && /\]\(([^)]+)\)/.exec(fileCell);
      if (link) listedFile.set(num, path(link[1].replace(/#.*/, '')));
      if (col.has('journeys')) {
        keepsJourneys = true;
        for (const m of c[col.get('journeys')!].matchAll(/\]\([^)]*#([^)]+)\)/g)) listedJourney.add(key(num, m[1]));
      }
      if (col.has('tests')) { keepsTests = true; for (const t of quoted(c[col.get('tests')!])) listedTest.add(key(num, t)); }
    }
  }

  // The stories, one file per area
  const storyFiles = readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md' && f !== 'journeys.md').sort();
  for (const f of storyFiles.map((name) => `${dir}/${name}`)) {
    let story = '';
    for (const line of readFileSync(f, 'utf8').split('\n')) {
      const heading = /^## Story ([0-9]+)/.exec(line);
      if (heading) {
        story = heading[1];
        if (fileOf.has(story)) err(f, `Story ${story} is in ${basename(fileOf.get(story)!)} too`);
        fileOf.set(story, f);
        continue;
      }
      if (line.startsWith('## ')) { story = ''; continue; }
      if (story && line.startsWith('**As') && !asA.has(story)) { asA.set(story, trim(line.replace(/^\*\*As( an?)?\*\* */, ''))); continue; }
      if (/^- \[[ xX]\] `AC\./.test(line)) {
        const [code] = codes(line);
        if (!code) continue;
        criterion.set(code, f);
        if (/^- \[[xX]\]/.test(line)) ticked.add(code);
      }
    }
  }

  // The journeys
  if (existsSync(jrn)) {
    let j = '';
    for (const line of readFileSync(jrn, 'utf8').split('\n')) {
      if (line.startsWith('## ')) { j = slug(line.slice(3)); journey.set(j, trim(line.slice(3))); continue; }
      if (j && line.startsWith('|')) {
        const c = cells(line);
        if (!/^[0-9]+$/.test(trim(c[2] ?? ''))) continue;
        who.push(trim(c[3] ?? ''));
        for (const code of codes(line)) names.add(key(j, code));
        continue;
      }
      if (j && line.startsWith('**Tests**')) for (const t of quoted(line)) walks.add(key(j, t));
    }
  }

  // The tests' @covers tags
  for (const d of testDirs) {
    const base = d.replace(/\/$/, '');
    if (!existsSync(base) || !statSync(base).isDirectory()) continue;
    for (const f of covering(base)) {
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (!TAG.test(line)) return;
        for (const code of codes(line)) { covers.add(key(f, code)); tagAt.set(code, `${f}:${i + 1}`); testsOf.add(key(storyOf(code), f)); }
      });
    }
  }

  for (const [s, f] of fileOf) {
    if (!listed.has(s)) err(f, `Story ${s} isn't in the index`);
    else if (listedFile.has(s) && listedFile.get(s) !== basename(f)) err(idx, `Story ${s} is under ${listedFile.get(s)}, but in ${basename(f)}`);
  }
  for (const s of listed) if (!fileOf.has(s)) err(idx, `Story ${s} has no file`);

  if (!roles.length) err(idx, 'no roles under ## Roles, each a bullet starting **A role:**');
  for (const [s, f] of fileOf) {
    if (!asA.has(s)) { err(f, `Story ${s} has no **As a**`); continue; }
    if (roles.length && !roles.some((r) => startsWithRole(asA.get(s)!, r))) err(f, `Story ${s}'s **As a** "${asA.get(s)}" starts with no role from the index's list`);
  }
  roles.forEach((r, i) => { if (!who.some((w) => startsWithRole(w, r))) err(idx, `the role "${roleName[i]}" is on no journey's step`); });

  const onJourney = new Set<string>();
  for (const k of names) {
    const [j, code] = split(k);
    if (!criterion.has(code)) err(jrn, `"${journey.get(j)}" names ${code}, which no story has`);
    else onJourney.add(key(storyOf(code), j));
  }
  for (const k of walks) {
    const [j, test] = split(k);
    if (!existsSync(test)) { err(jrn, `"${journey.get(j)}" lists ${test}, which doesn't exist`); continue; }
    const tags = [...covers].some((c) => { const [f, code] = split(c); return f === test && names.has(key(j, code)); });
    if (!tags) err(jrn, `"${journey.get(j)}" lists ${test}, which tags none of its criteria`);
  }

  if (keepsJourneys) {
    for (const k of onJourney) { const [s, j] = split(k); if (listed.has(s) && !listedJourney.has(k)) err(idx, `Story ${s}'s journeys miss "${journey.get(j)}", whose steps name its criteria`); }
    for (const k of listedJourney) {
      const [s, j] = split(k);
      if (!journey.has(j)) err(idx, `Story ${s}'s journeys list #${j}, which is no journey's heading`);
      else if (!onJourney.has(k)) err(idx, `Story ${s}'s journeys list "${journey.get(j)}", whose steps name none of its criteria`);
    }
  }
  if (keepsTests) {
    for (const k of testsOf) { const [s, f] = split(k); if (listed.has(s) && !listedTest.has(k)) err(idx, `Story ${s}'s tests miss ${f}, which tags its criteria`); }
    for (const k of listedTest) { const [s, f] = split(k); if (!testsOf.has(k)) err(idx, `Story ${s}'s tests list ${f}, which tags none of its criteria`); }
  }

  for (const code of ticked) if (!tagAt.has(code)) err(criterion.get(code)!, `${code} is ticked, but no test's @covers tags it`);
  for (const [code, at] of tagAt) if (!criterion.has(code)) err(at, `@covers ${code} names no criterion`);

  return { errors: errors.sort(), stories: fileOf.size };
}

if (import.meta.main) process.exitCode = main();

/** The check of WOW.md's stories: its exit code */
function main(): number {
  const dir = setting('stories', 'docs/user-stories').replace(/\/$/, '');
  const testDirs = list('tests');
  if (!existsSync(dir)) {
    console.log(`No ${dir}/: no stories to check (WOW.md's stories says where they are)`);
    return 0;
  }
  if (!existsSync(`${dir}/README.md`)) {
    console.error(`${dir}/README.md: no index of the stories`);
    return 1;
  }
  const { errors, stories } = check(dir, testDirs.length ? testDirs : ['tests']);
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`${errors.length} disagreement${errors.length === 1 ? '' : 's'} between the stories, journeys and tests`);
    return 1;
  }
  console.log(`Stories, journeys and tests agree: ${stories} stories in ${dir}/`);
  return 0;
}
