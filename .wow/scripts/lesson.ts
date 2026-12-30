#!/usr/bin/env node
// Where a lesson for wow goes: the repository that owns each file it would change, said with why
// (`sprint`'s lessons-for-wow.md; `session`, Watch for what's wow's). Run from the
// repository's root, before wow's issue is written:
//   node .wow/scripts/lesson.ts <file>...    each file's owner
//   node .wow/scripts/lesson.ts              a lesson about no file yet (a rule that's missing)
// Who owns a file is already recorded at every tier, so no person decides it:
// - In a project (.wow/version, the record of its sync): a file it holds that the sync didn't write, or
//   that WOW.md skips, is the project's own. A synced one is its wow repository's (WOW.md's `wow:`),
//   unless that repository took it from the core unchanged: its .wow/core lists the paths it keeps as its
//   own, and the core's commit named there has the rest. Then it's the core's, the repository that one's
//   `wow:` names. A path the project doesn't hold, skipped or not, is looked for in its wow repository's
//   tree, as given and where the sync would have taken it from, and owned by the same rule (#83).
// - In a repository that takes the core by a hop (.wow/core): an `own` path, or one it holds that the
//   core's commit doesn't have, is its own. Any other is the core's, its `wow:`.
// - With neither record (the repository the core is developed in): its own.
// A file not there yet goes with its skill's folder, the scripts' or an adapter's. A path in neither
// repository, nor in such a folder, is said as that, and nothing is routed for it: a typo, or a file of
// the project's to come. A lesson about no file goes to `wow:`, whose quality assurance decides. It only
// reads: this repository's files and, where a project asks about a path it doesn't hold or its wow
// repository took a core, that repository's tree, .wow/core and WOW.md and the core's tree on GitHub, as
// whoever `gh` is signed in as. What it can't read there it says, and routes nothing.
// A path both hold (a README.md) is the project's: a lesson about wow's is asked with no file.
// It reads the wow repository's record as it is now, which can be a later core than the project holds,
// and the paths as the project has them: where wow renamed a skill since, the project syncs first.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { codingAgents } from './coding-agents.ts';
import { gh, held, Refused, upstream, wowRepository } from './companions.ts';
import { type Core, missing, parse as parseCore, RECORD } from './core.ts';
import { list, setting } from './front-matter.ts';
import { isSkipped, recorded } from './gates.ts';

const VERSION = '.wow/version';
const SKILLS = '.agents/skills/';

/** What changes together, so a file not there yet has an owner: a skill's folder (wow's, a technology's
 * or a place's), the scripts, an adapter; any other file by itself */
export const unit = (file: string) => /^(\.agents\/skills\/[^/]+\/|(?:stack|places)\/[^/]+\/[^/]+\/|(?:\.wow\/)?coding-agents\/[^/]+\/|\.wow\/scripts\/)/.exec(file)?.[0] ?? file;

/** Whether a file not there yet goes with a folder this repository holds */
const inFolderHere = (file: string) => !existsSync(file) && unit(file) !== file && existsSync(unit(file));

/** Where a project's synced path can have come from in the repository it syncs from, by the sync's own
 * rules (scripts/sync.ts's synced()): an adapter from coding-agents/, a skill from wow's own or from a
 * technology of the project's stack or one of its places, wow's GitHub files, scripts and hook from the
 * same path, and any other file from the project/ folder of one of its coding agents' adapters */
export function sources(file: string, stack: string[], agents: string[], places: string[] = []): string[] {
  if (file.startsWith('.wow/coding-agents/')) return [file.slice('.wow/'.length)];
  if (file.startsWith(SKILLS)) {
    const skill = file.slice(SKILLS.length);
    return [file, ...stack.map((technology) => `stack/${technology}/${skill}`), ...places.map((place) => `places/${place}/${skill}`)];
  }
  if (/^(\.github|\.wow\/scripts|\.lefthook)\//.test(file)) return [file];
  return agents.map((agent) => `coding-agents/${agent}/project/${file}`);
}

/** Why a path is the repository's own, where it takes the core by a hop, or '' where it's the core's:
 * `has` says whether the core's commit has a path, a folder's without its slash. A file not there yet
 * goes with its folder; one that's there and the core lacks is the repository's own */
export function own(paths: string[], core: Core, has: (path: string) => boolean, exists = false): string {
  const kept = paths.find((path) => isSkipped(path, core.own));
  if (kept) return `an \`own\` path in its ${RECORD}`;
  const there = (path: string) => has(path) || (!exists && unit(path) !== path && has(unit(path).replace(/\/$/, '')));
  return paths.some(there) ? '' : `the core's ${core.version} has no such path`;
}

/** The record of a hop read, or refused where the text isn't one */
function record(text: string, where: string): Core {
  const core = parseCore(text);
  if (!core) throw new Refused(`${where} doesn't start with core <version> <commit>, so which paths are the core's isn't known`);
  return core;
}

/** What a repository's wow repository took from the core, read on GitHub: its record, the repository
 * the core is developed in ('' where it names none but itself) and the paths the core's commit has */
function taken(wow: string): { core: Core; from: string; has: (path: string) => boolean } {
  let text: string;
  try {
    text = gh('api', `repos/${wow}/contents/${RECORD}`, '-H', 'Accept: application/vnd.github.raw');
  } catch (error) {
    throw unreadable(error, `${wow}'s ${RECORD}`, wow, `, though this project's ${VERSION} says it took a core`);
  }
  const core = record(text, `${wow}'s ${RECORD}`);
  const from = upstream(wow);
  if (!from) return { core, from, has: () => true };
  const paths = tree(from, core.commit, `${from}'s tree at ${core.version}`);
  return { core, from, has: (path) => paths.has(path) };
}

/** The paths a repository's tree has at a commit, its folders' among them, read on GitHub: refused where
 * it can't be read, or where it's more than GitHub lists in one answer */
function tree(repository: string, ref: string, what: string, why = ''): Set<string> {
  let answer: { truncated?: boolean; tree: { path: string }[] };
  try {
    answer = JSON.parse(gh('api', `repos/${repository}/git/trees/${ref}?recursive=1`));
  } catch (error) {
    throw unreadable(error, what, repository, why);
  }
  if (answer.truncated) throw new Refused(`${what} is more than GitHub lists in one answer, so which paths it has isn't known`);
  return new Set(answer.tree.map((entry) => entry.path));
}

/** A read GitHub refused, said as that: a 404 is also its answer for a private repository the account
 * can't read, so it names the access needed; any other refusal is said as it came */
function unreadable(error: unknown, what: string, repository: string, why = ''): Refused {
  const message = (error as Error).message;
  if (!/HTTP 404|Not Found/i.test(message)) return new Refused(message);
  return new Refused(`${what} can't be read as whoever \`gh\` is signed in as${why}: it needs Contents: Read on ${repository}, or WOW.md's \`wow:\` names the wrong repository. (${message})`);
}

/** Whether a commit of this clone has a path */
function inCommit(commit: string, path: string): boolean {
  try { execFileSync('git', ['cat-file', '-e', `${commit}:${path}`], { stdio: 'ignore' }); return true; } catch { return false; }
}

/** A file as the records name it: from the root, a skill by its folder, not by an agent's link to it */
const named = (file: string) => file.replace(/^\.\//, '').replace(/^\.claude\/skills\//, SKILLS);

/** The report: each file with the repository its lesson goes to and why, then what's written there */
export function routes(given: string[]): string {
  const files = given.map(named);
  const here = setting('repo', 'this repository');
  const wow = wowRepository();
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const out: string[] = [];
  const to = new Map<string, string>();
  const route = (file: string, repository: string, why: string, follows: string) => {
    out.push(`${file}\n  → ${repository}: ${why}`);
    to.set(repository, follows);
  };
  // A path no repository has, nor a folder of theirs: a typo, or a file of this one's to come (#83)
  const nowhere = (file: string, neither: string) => out.push(`${file}\n  in neither ${neither}: check the path. A new file of this repository's is an issue here; a rule wow is missing is a lesson about no file (lesson.ts with no file)`);
  const mine = `${here}: an issue here${same(here, wow) ? '' : ', labelled `retro`, and no wow issue'}`;
  const wows = `${wow}: wow's issue there, in general words, searched for first; its companion here, labelled \`needs: wow\` and \`retro\`, waits on it`;
  const cores = (core: string, below: string[]) => `${core}: the issue there, in general words, searched for first, never naming or linking ${below.join(' or ')} (links go up only); its companion here, labelled \`needs: wow\` and \`retro\`, waits on it`;

  if (existsSync(RECORD)) {
    // A repository that takes the core by a hop: the core's commit is in this clone
    const core = record(readFileSync(RECORD, 'utf8'), RECORD);
    // Without the core's commit every path would read as one the core lacks
    const gone = missing(core);
    if (gone) throw new Refused(gone);
    if (!files.length) return `No file: ${here}, whose quality assurance decides whether it's the core's (${wow}).`;
    for (const file of files) {
      const there = existsSync(file);
      const why = own([file], core, (path) => inCommit(core.commit, path), there);
      if (why && !there && !isSkipped(file, core.own) && !inFolderHere(file)) nowhere(file, `${here} nor the core's ${core.version}`);
      else if (why) route(file, here, `its own (${why})`, mine);
      else if (same(here, wow)) route(file, here, `the core's (${core.version}), but WOW.md's \`wow:\` names this repository: quality assurance carries it to where the core is developed, and \`wow:\` names that repository (\`adoption\`, wow-repository.md)`, mine);
      else route(file, wow, `the core's (${core.version}), taken unchanged`, cores(wow, [here]));
    }
  } else if (existsSync(VERSION)) {
    // A project: what its sync wrote is its wow repository's, or the core's behind it
    const lock = readFileSync(VERSION, 'utf8');
    if (!files.length) return `No file: ${wow}, whose quality assurance decides.`;
    const written = [...recorded(lock).keys()];
    const skips = list('skip');
    const stack = list('stack');
    const places = list('places');
    const { agents } = codingAgents('WOW.md');
    let behind: ReturnType<typeof taken> | undefined;
    let wowPaths: Set<string> | undefined;
    // A path of wow's: its wow repository's, or the core's behind it. `exists`: the path itself is wow's,
    // not only its folder; `synced`: the sync wrote it (though it may be deleted here since), or a file
    // not there yet in a folder the sync wrote
    const onward = (file: string, paths: string[], exists: boolean, synced: boolean) => {
      const lead = synced ? '' : 'not in this project; ';
      const how = synced ? 'synced from it' : `${wow} has it`;
      // An agent's settings are merged: only wow's entries in them came from there
      const merged = file.endsWith('.json') && !file.startsWith('.wow/') ? "; only wow's entries in it, as the project's own are this project's" : '';
      if (!held(VERSION)) { route(file, wow, `${lead}${how}, and it holds no core taken from another repository${merged}`, wows); return; }
      behind ??= taken(wow);
      const why = own(paths, behind.core, behind.has, exists);
      if (why) route(file, wow, `${lead}${how}, and its own there (${why.replace('its ', '')})${merged}`, wows);
      else if (!behind.from) route(file, wow, `${lead}the core's (${behind.core.version}), but its WOW.md's \`wow:\` names no other repository: its quality assurance carries it on${merged}`, wows);
      else route(file, behind.from, `${lead}the core's (${behind.core.version}), which ${wow} takes unchanged${merged}`, cores(behind.from, [here, wow]));
    };
    for (const file of files) {
      const skipped = isSkipped(file, skips);
      const recordedHere = written.includes(file);
      // One that's there and the sync didn't write, or WOW.md skips, is the project's
      if (existsSync(file) && (skipped || !recordedHere)) { route(file, here, 'the project\'s own: not synced from wow', mine); continue; }
      // One the sync wrote is wow's, though deleted here since; one not there yet goes with its folder
      if (!skipped && (recordedHere || (unit(file) !== file && written.some((path) => path.startsWith(unit(file)))))) {
        onward(file, sources(file, stack, agents, places), recordedHere, true);
        continue;
      }
      // One not there yet in a folder of the project's own, or one it skips, goes with that folder
      if (inFolderHere(file)) { route(file, here, 'the project\'s own: not synced from wow', mine); continue; }
      // Not here, skipped or never synced: the repository it takes wow from is asked whether it has it
      wowPaths ??= tree(wow, 'HEAD', `${wow}'s tree`, `, so where a path this project doesn't hold comes from isn't known`);
      const has = wowPaths;
      const paths = [...new Set([file, ...sources(file, stack, agents, places)])];
      const found = paths.filter((path) => has.has(path));
      if (found.length) onward(file, found, true, false);
      // Only a path that goes with a folder here (a skill's, the scripts', an adapter's): any other one's
      // source is in an adapter's project/ folder, which every adapter has
      else if (unit(file) !== file && paths.some((path) => unit(path) !== path && has.has(unit(path).replace(/\/$/, '')))) onward(file, paths, false, false);
      else nowhere(file, `${here} nor ${wow}`);
    }
  } else {
    if (!files.length) return `No file: ${here}, its own issue.`;
    for (const file of files) route(file, here, `nothing here is synced or taken by a hop (no ${VERSION}, no ${RECORD}): its own`, mine);
  }
  return [...out, '', ...to.values()].join('\n');
}

if (import.meta.main) {
  try {
    console.log(routes(process.argv.slice(2)));
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
