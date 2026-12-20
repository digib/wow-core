#!/usr/bin/env node
// Rules said twice across skills (documentation skill, One home for each rule; references/overlap.md): pairs of paragraphs from
// different skills close in meaning, closest first, each for a person to read. From wow's clone:
//
//   pnpm run skills:overlap                       wow's skills, its technologies' and places' included
//   pnpm run skills:overlap ../<project>          a project's: its own skills beside each other and
//                                                 beside its copies of wow's (stamped); never two copies
//   ... --since <ref>                             of those, only pairs with a paragraph changed after <ref>
//                                                 in the repository read (git diff, untracked files included)
//   pnpm run skills:overlap --beside <project's SKILL.md> <wow's SKILL.md>
//                                                 a project's skill there before wow's, beside wow's of its
//                                                 area: each paragraph with its closest, and those with none
//   pnpm run skills:overlap --eval                the cut-off's precision and recall on skills-overlap-pairs.json
//
// Two stages (digib/wow#67): multilingual-e5-small embeds each paragraph and the RETRIEVE closest pairs are read
// together, both ways, by the cross-encoder bge-reranker-v2-m3, whose score ranks them; pairs under CUT
// aren't listed. Both multilingual, both run on the machine: fetched once into node_modules/.cache/,
// where what they computed is kept by text, so a run after a small change takes seconds. A report,
// never a gate: whether two paragraphs disagree is for the person reading them.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { stamped } from '../.wow/scripts/gates.ts';

const wow = resolve(import.meta.dirname, '..');
const CACHE = join(wow, 'node_modules/.cache');
const EMBED = 'Xenova/multilingual-e5-small';
const RERANK = 'onnx-community/bge-reranker-v2-m3-ONNX';
/** Candidate pairs the reranker reads: digib/wow#67's six duplicates the embedding alone missed ranked 43rd to 97th */
const RETRIEVE = 300;
/** The reranker's score a pair is listed from, set by --eval (2026-11-03, 16 pairs that should match
 * and 33 that shouldn't, AUC 0.86): precision 0.57, recall 0.81; 57 pairs on wow's skills then. Higher
 * cut-offs miss too many: 1.5 gave 0.75 and 0.56, 2.0 gave 0.88 and 0.44. With --since an audit reads
 * only what changed, so recall is what's kept. The technical lead, 2026-11-03. */
export const CUT = 0;
/** Shorter paragraphs (a link alone, a line introducing a list) carry no rule of their own */
const SHORTEST = 60;

/** The paragraphs every skill shares by design, by how they start (tests/skills.test.ts holds them to
 * their exact text): the opening, its sentence on skipped skills, the paragraph naming the project's
 * own skill, and the one opening a project's own skill (documentation/skill-template.md) */
export const OPENING = [
  "**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its root,",
  "replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync overwrites.",
  "A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.",
];
export const OWN = "**The project's own ";
const BESIDE = "**Beside wow's `";
const SHARED = [OPENING[0], OPENING[2], OWN, BESIDE];

export interface Paragraph {
  /** From the root read, as git names it */
  file: string;
  skill: string;
  /** Its first and last lines */
  line: number;
  end: number;
  /** Its lines joined */
  text: string;
  /** One of wow's, or a project's copy of one */
  wows: boolean;
}

/** A table row's cells, its outer pipes off and an escaped one (`\|`) kept inside its cell */
const cells = (row: string) => row.replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());

/** A SKILL.md's paragraphs and list items, each with its lines joined, and a table's rows, each one
 * paragraph with its header's cells in front of its own ("What: … . Kept: …", digib/wow#93): outside its front
 * matter and code, headings and comments (a copy's stamp), and short of the shared ones and those too
 * short to hold a rule (a row by its own cells). Exported for digib/wow#61's pairing of two skills. */
export function paragraphs(text: string): { line: number; end: number; text: string }[] {
  const found: { line: number; end: number; text: string }[] = [];
  let current: { line: number; end: number; text: string } | undefined;
  let front = 0;
  let fence = false;
  /** The header row of the table being read */
  let header: string[] | undefined;
  const flush = () => {
    if (current && current.text.length > SHORTEST && !SHARED.some((s) => current!.text.startsWith(s))) found.push(current);
    current = undefined;
  };
  const lines = text.split('\n');
  /** A table's separator row, under its header (`| --- | :--: |`) */
  const separator = (n: number) => !!lines[n]?.trim().startsWith('|') && cells(lines[n]!.trim()).every((c) => /^:?-+:?$/.test(c));
  lines.forEach((raw, i) => {
    if (front < 2) {
      if (raw === '---') front++;
      return;
    }
    const line = raw.trim();
    // A table starts at a header with its separator under it, as GitHub reads one; a line starting
    // with | without one is a paragraph's text
    if (!fence && line.startsWith('|') && (header || separator(i + 1))) {
      flush();
      const row = cells(line);
      if (!header) header = row;
      else if (!separator(i) && row.join(' ').length > SHORTEST) {
        const said = row.map((c, n) => (header![n] && c ? `${header![n]}: ${c}` : c)).filter(Boolean);
        found.push({ line: i + 1, end: i + 1, text: said.join('. ') });
      }
      return;
    }
    header = undefined;
    if (line.startsWith('```')) {
      fence = !fence;
      flush();
      return;
    }
    if (fence || !line || line.startsWith('#') || line.startsWith('<!--')) {
      flush();
      return;
    }
    if (/^(- |\d+\. )/.test(line)) flush();
    current ??= { line: i + 1, end: i + 1, text: '' };
    current.end = i + 1;
    current.text += (current.text ? ' ' : '') + line;
  });
  flush();
  return found;
}

/** The skills' paragraphs under a root: wow's own, its technologies' and its places', or a project's, its copies of
 * wow's told by their stamp */
export function read(root: string, project: boolean): Paragraph[] {
  const folders = (folder: string) => existsSync(join(root, folder))
    ? readdirSync(join(root, folder), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${folder}/${e.name}`)
    : [];
  const files = [...folders('.agents/skills'), ...(project ? [] : ['stack', 'places'].flatMap((f) => folders(f).flatMap(folders)))]
    .map((dir) => `${dir}/SKILL.md`).filter((f) => existsSync(join(root, f)));
  return files.flatMap((file) => {
    const text = readFileSync(join(root, file), 'utf8');
    const skill = file.split('/').at(-2)!;
    const wows = !project || text.split('\n').some(stamped);
    return paragraphs(text).map((p) => ({ file, skill, wows, ...p }));
  });
}

/** Whether a paragraph has a line changed after a commit: by git diff against the working tree, a file
 * git doesn't track counting as changed whole */
export function changedSince(root: string, ref: string): (p: Paragraph) => boolean {
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  const lines = new Map<string, Set<number>>();
  let file = '';
  for (const line of git('diff', '--unified=0', '--no-color', '--no-renames', ref, '--', '.agents/skills', 'stack', 'places').split('\n')) {
    if (line.startsWith('+++ ')) file = line.replace(/^\+\+\+ (b\/)?/, '');
    const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!hunk) continue;
    const start = Number(hunk[1]);
    const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
    const set = lines.get(file) ?? new Set();
    // A removal has no lines of its own: the lines on either side of it changed their paragraph
    for (const n of count ? Array.from({ length: count }, (_, k) => start + k) : [start, start + 1]) set.add(n);
    lines.set(file, set);
  }
  const untracked = new Set(git('ls-files', '-o', '--exclude-standard', '--', '.agents/skills', 'stack', 'places').split('\n'));
  return (p) => untracked.has(p.file) || [...(lines.get(p.file) ?? [])].some((n) => n >= p.line && n <= p.end);
}

/** The pairs to compare: paragraphs of different skills, never two of wow's in a project (wow's own
 * report lists those) */
export function pairs(all: Paragraph[], project: boolean): [Paragraph, Paragraph][] {
  const found: [Paragraph, Paragraph][] = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!, all[j]!];
      if (a.skill === b.skill) continue;
      if (project && a.wows && b.wows) continue;
      found.push([a, b]);
    }
  }
  return found;
}

/** --beside's three groups (digib/wow#61), from each paragraph's closest on the other side and its score (score[i][j]:
 * the project's i read with wow's j). A pair is listed when it's either one's closest and scores CUT or
 * more, in the project's order; a paragraph in none is only its side's, beside its closest. Which of the
 * five cases each is stays a person's call: a close pair may still differ in a value or an exception. */
export function beside(score: number[][], wows: number): {
  matched: { mine: number; theirs: number; score: number }[];
  mine: { at: number; closest: number; score: number }[];
  theirs: { at: number; closest: number; score: number }[];
} {
  const best = (scores: number[]) => scores.reduce((b, s, k) => (s > scores[b]! ? k : b), 0);
  const column = (j: number) => score.map((row) => row[j]!);
  const found = new Map<string, { mine: number; theirs: number; score: number }>();
  const add = (i: number, j: number) => { if (score[i]![j]! >= CUT) found.set(`${i} ${j}`, { mine: i, theirs: j, score: score[i]![j]! }); };
  score.forEach((row, i) => add(i, best(row)));
  for (let j = 0; j < wows && score.length; j++) add(best(column(j)), j);
  const matched = [...found.values()].sort((x, y) => x.mine - y.mine || x.theirs - y.theirs);
  const alone = (count: number, scores: (k: number) => number[], side: 'mine' | 'theirs') => Array.from({ length: count }, (_, k) => k)
    .filter((k) => !matched.some((m) => m[side] === k))
    .map((at) => { const s = scores(at); const closest = s.length ? best(s) : -1; return { at, closest, score: s[closest] ?? -Infinity }; });
  return { matched, mine: alone(score.length, (i) => score[i]!, 'mine'), theirs: alone(wows, column, 'theirs') };
}

const hash = (...parts: string[]) => createHash('sha256').update(parts.join('\0')).digest('hex').slice(0, 32);
/** Markdown's emphasis and code marks, which a model reads as noise */
const plain = (text: string) => text.replace(/\*\*|`/g, '');

interface Kept { embeddings: Record<string, number[]>; scores: Record<string, number> }

/** The two models, and what they computed before for the folder read, kept by text; `save` keeps only
 * what this run used, so each folder's file stays the size of its skills */
async function models(root: string) {
  const { AutoModelForSequenceClassification, AutoTokenizer, env, pipeline } = await import('@huggingface/transformers');
  env.cacheDir = join(CACHE, 'huggingface');
  const file = join(CACHE, 'skills-overlap', `${hash(root)}.json`);
  const before: Kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { embeddings: {}, scores: {} };
  const used: Kept = { embeddings: {}, scores: {} };
  console.error('Loading the models (fetched once, about 690 MB, into node_modules/.cache/)…');
  const extractor = await pipeline('feature-extraction', EMBED, { dtype: 'q8' });
  const tokenizer = await AutoTokenizer.from_pretrained(RERANK);
  const reranker = await AutoModelForSequenceClassification.from_pretrained(RERANK, { dtype: 'q8' });

  /** Each text's normalised vector, as e5 embeds a passage */
  async function embed(texts: string[]): Promise<number[][]> {
    const keys = texts.map((t) => hash(EMBED, t));
    const missing = [...new Set(texts.filter((_, i) => !before.embeddings[keys[i]!]))];
    for (let i = 0; i < missing.length; i += 32) {
      const batch = missing.slice(i, i + 32);
      const vectors = (await extractor(batch.map((t) => `passage: ${t}`), { pooling: 'mean', normalize: true })).tolist() as number[][];
      batch.forEach((t, k) => { before.embeddings[hash(EMBED, t)] = vectors[k]!; });
    }
    return keys.map((k) => (used.embeddings[k] = before.embeddings[k]!));
  }

  /** One way: the first paragraph read with the second */
  async function score(a: string, b: string): Promise<number> {
    const { logits } = await reranker(tokenizer([plain(a)], { text_pair: [plain(b)], truncation: true }));
    return (logits.data as Float32Array)[0]!;
  }

  /** Each pair's score read together, the mean of both ways: a duplicate reads as one either way. A pair
   * at a time: batched, each is padded to the longest, which costs more than it saves */
  async function rerank(texts: [string, string][]): Promise<number[]> {
    const keys = texts.map(([a, b]) => hash(RERANK, ...[a, b].sort()));
    for (const [i, [a, b]] of texts.entries()) {
      before.scores[keys[i]!] ??= ((await score(a, b)) + (await score(b, a))) / 2;
    }
    return keys.map((k) => (used.scores[k] = before.scores[k]!));
  }

  function save() {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(used));
  }
  return { embed, rerank, save };
}

/** --eval: how the cut-off separates the pairs that should match from those that shouldn't */
async function evaluate() {
  const judged: { a: string; b: string; same: boolean }[] = JSON.parse(readFileSync(join(import.meta.dirname, 'skills-overlap-pairs.json'), 'utf8')).pairs;
  const m = await models('--eval');
  const scores = await m.rerank(judged.map((p) => [p.a, p.b]));
  m.save();
  const same = judged.filter((p) => p.same).length;
  let wins = 0;
  judged.forEach((p, i) => { if (p.same) judged.forEach((q, j) => { if (!q.same) wins += scores[i]! > scores[j]! ? 1 : scores[i] === scores[j] ? 0.5 : 0; }); });
  console.log(`${same} pairs that should match, ${judged.length - same} that shouldn't; AUC ${(wins / (same * (judged.length - same))).toFixed(2)}\n`);
  console.log('cut-off  precision  recall');
  for (const cut of [...new Set(scores.map((s) => Math.floor(s * 2) / 2))].sort((x, y) => y - x)) {
    const listed = judged.filter((_, i) => scores[i]! >= cut);
    const right = listed.filter((p) => p.same).length;
    console.log(`${cut.toFixed(1).padStart(7)}  ${(right / listed.length).toFixed(2).padStart(9)}  ${(right / same).toFixed(2).padStart(6)}${cut === CUT ? '  ← CUT' : ''}`);
  }
  console.log('\nScores, highest first (✓ should match):');
  judged.map((p, i) => ({ p, s: scores[i]! })).sort((x, y) => y.s - x.s)
    .forEach(({ p, s }) => console.log(`${s.toFixed(2).padStart(6)} ${p.same ? '✓' : ' '} ${p.a.slice(0, 60)} | ${p.b.slice(0, 60)}`));
}

/** --beside: every paragraph of one read with every one of the other. Two skills of one area are close
 * in topic throughout, which is all the embedding measures: on one project's six pairs (2026-11-04),
 * two matches were its 16th and 24th nearest. The six take about 22 minutes the first time. */
async function besideReport(projects: string, wows: string) {
  const [mine, theirs] = [projects, wows].map((f) => paragraphs(readFileSync(f, 'utf8')));
  const m = await models(`--beside\0${projects}\0${wows}`);
  const flat = await m.rerank(mine!.flatMap((a) => theirs!.map((b): [string, string] => [a.text, b.text])));
  m.save();
  const score = mine!.map((_, i) => flat.slice(i * theirs!.length, (i + 1) * theirs!.length));
  const { matched, mine: onlyMine, theirs: onlyTheirs } = beside(score, theirs!.length);
  const cut = (text: string) => (text.length > 160 ? `${text.slice(0, 160)}…` : text);
  const closest = (side: string, p: { line: number } | undefined, s: number) => (p ? `  closest ${side}:${p.line} at ${s.toFixed(2)}` : '');
  console.log(`project: ${relative(process.cwd(), projects)}\nwow:     ${relative(process.cwd(), wows)}\n`);
  console.log(`${mine!.length} paragraphs beside ${theirs!.length}, each read with each;`
    + ` a pair is listed when it's either one's closest and scores ${CUT} or more. Groups are suggestions: which case each is, a person reads.\n`);
  console.log(`${matched.length} matched: wow says the same (the project's copy goes once wow's is synced), or the project does it`
    + " differently (a difference in its WOW.md). Read both: a close pair may still differ in a value or an exception.\n");
  for (const { mine: i, theirs: j, score: s } of matched) {
    console.log(`${s.toFixed(2).padStart(6)}  project:${mine![i]!.line} · wow:${theirs![j]!.line}`);
    console.log(`        ${cut(mine![i]!.text)}\n        ${cut(theirs![j]!.text)}\n`);
  }
  console.log(`${onlyMine.length} only in the project: its own (into <project>-<area>, from the documentation skill's skill-template.md),`
    + ' or wow lacks it and every project would want it (a wow issue, and its companion in the project labelled needs: wow).\n');
  for (const { at, closest: k, score: s } of onlyMine) console.log(`        project:${mine![at]!.line}${closest('wow', theirs![k], s)}\n        ${cut(mine![at]!.text)}\n`);
  console.log(`${onlyTheirs.length} only in wow: new to the project, nothing to move.\n`);
  for (const { at, closest: k, score: s } of onlyTheirs) console.log(`        wow:${theirs![at]!.line}${closest('project', mine![k], s)}\n        ${cut(theirs![at]!.text)}\n`);
}

if (import.meta.main) process.exitCode = await main();

/** The command line's report: its exit code */
async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const at = args.indexOf('--since');
  const since = at >= 0 ? args.splice(at, 2)[1] : undefined;
  const [dir, ...rest] = args;
  if (args.includes('--eval')) {
    await evaluate();
    return 0;
  }
  if (dir === '--beside') {
    const files = rest.map((f) => resolve(f));
    if (files.length !== 2 || at >= 0 || files.some((f) => !existsSync(f))) {
      console.error("usage: skills-overlap.ts --beside <project's SKILL.md> <wow's SKILL.md>");
      return 2;
    }
    await besideReport(files[0]!, files[1]!);
    return 0;
  }
  if (rest.length || (at >= 0 && !since) || dir?.startsWith('-') || (dir && !existsSync(dir))) {
    console.error("usage: skills-overlap.ts [<project dir>] [--since <ref>] | --beside <project's SKILL.md> <wow's SKILL.md> | --eval");
    return 2;
  }
  const root = dir ? resolve(dir) : wow;
  const project = root !== wow;
  const all = read(root, project);
  let changed: ((p: Paragraph) => boolean) | undefined;
  try {
    changed = since ? changedSince(root, since) : undefined;
  } catch {
    console.error(`--since ${since}: not a commit git knows in ${root}`);
    return 2;
  }
  // --since lists the full report's pairs with a changed paragraph: the same pairs ranked the same, and
  // what a full run computed is reused
  const candidates = pairs(all, project);
  if (!candidates.length || (changed && !all.some(changed))) {
    console.log(`No pairs to compare${since ? ` with a paragraph changed since ${since}` : ''}.`);
    return 0;
  }
  const m = await models(root);
  const texts = [...new Set(candidates.flat())];
  const vectors = new Map(texts.map((p, i) => [p, i]));
  const embedded = await m.embed(texts.map((p) => p.text));
  const close = (a: Paragraph, b: Paragraph) => embedded[vectors.get(a)!]!.reduce((s, x, k) => s + x * embedded[vectors.get(b)!]![k]!, 0);
  const nearest = candidates.map((pair) => ({ pair, close: close(...pair) })).sort((x, y) => y.close - x.close).slice(0, RETRIEVE);
  const scores = await m.rerank(nearest.map(({ pair: [a, b] }) => [a.text, b.text]));
  m.save();
  const listed = nearest.map(({ pair }, i) => ({ pair, score: scores[i]! }))
    .filter(({ pair: [a, b], score }) => score >= CUT && (!changed || changed(a) || changed(b))).sort((x, y) => y.score - x.score);

  const where = relative(process.cwd(), root) || '.';
  console.log(`${listed.length} pairs of paragraphs from different skills${project ? ` in ${where}` : ''} that may say one rule twice, closest first`
    + ` (score ${CUT} or more, of the ${nearest.length} closest of ${candidates.length} pairs${since ? `; only those with a paragraph changed since ${since}` : ''}):\n`);
  const cut = (text: string) => (text.length > 160 ? `${text.slice(0, 160)}…` : text);
  for (const { pair: [a, b], score } of listed) {
    const kind = project ? (a.wows || b.wows ? "  its own beside wow's" : '  two of its own') : '';
    // A paragraph naming the other's skill may say what in a few words; only the rule's detail is a copy
    const names = [[a, b], [b, a]].filter(([x, y]) => x!.text.includes(`\`${y!.skill}\` skill`)).map(([x, y]) => `  ${x!.skill} names ${y!.skill}`).join('');
    console.log(`${score.toFixed(2).padStart(6)}  ${join(where, a.file)}:${a.line} · ${join(where, b.file)}:${b.line}${kind}${names}`);
    console.log(`        ${cut(a.text)}\n        ${cut(b.text)}\n`);
  }
  console.log('Read both of each: the same rule gets one home, the other naming it and saying what in a few words, never the detail'
    + " (documentation skill, references/overlap.md); done differently in a project, a difference in its WOW.md; a lesson every project would want, wow's issue"
    + " (sprint skill, The retro).");
  return 0;
}
