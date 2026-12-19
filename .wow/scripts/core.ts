#!/usr/bin/env node
// The core a repository takes from the repository it's developed in, by a merge of one of its tags (the
// hop, digib/wow#498; adoption's wow-repository.md gives its commands). Its record, .wow/core, names the
// version and its commit, then each path of the core's the repository keeps as its own:
//
//   core 1.1.0 <commit>
//   own WOW.md
//
// check.ts reads it twice: before a commit, what's staged mayn't differ from the commit's tree at a core
// path (the guard), so the hop's own commit passes by staging the record it matches; and before WOW.md's
// check, the working tree mayn't either, the commit is merged into HEAD, and no tag of the core's is in
// refs/tags (exactness). Without a record (a project, the core's own repository) neither checks anything.
//
//   node .wow/scripts/core.ts take <version> [<own path>...]
//       after `git merge --no-commit` of refs/core/<version>: the own paths as HEAD has them, any other
//       conflict the core's side, each said, and the record written and staged. Own paths given are
//       added to the record's; one is dropped by editing the record on the hop's branch.
//   node .wow/scripts/core.ts check     exactness alone
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setting } from './front-matter.ts';
import { git, isSkipped } from './gates.ts';

export const RECORD = '.wow/core';

export interface Core { version: string; commit: string; own: string[] }

/** A record's text read, or undefined where its first line isn't `core <version> <commit>` */
export function parse(text: string): Core | undefined {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const first = /^core (\S+) ([0-9a-f]{40})$/.exec(lines[0] ?? '');
  if (!first) return undefined;
  return { version: first[1], commit: first[2], own: lines.filter((line) => line.startsWith('own ')).map((line) => line.slice(4).trim()) };
}

/** git's output, or null where it fails (a path or commit that isn't there), saying nothing */
const tried = (...args: string[]) => { try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
/** Paths git lists with -z, each as it is: a name git would quote otherwise (ä, a quote) included */
const paths = (command: string, ...args: string[]) => git(command, '-z', ...args).split('\0').filter(Boolean);

/** The record as staged, or as the working tree has it: undefined where there's none, an error where it isn't one */
function read(staged: boolean): Core | string | undefined {
  const text = staged ? tried('show', `:${RECORD}`) : existsSync(RECORD) ? readFileSync(RECORD, 'utf8') : null;
  if (text === null) return undefined;
  return parse(text) ?? `${RECORD} doesn't start with core <version> <commit>: write it with node .wow/scripts/core.ts take <version>`;
}

/** Why the record's commit can't be read in this clone, or '' */
export function missing({ version, commit }: Core): string {
  if (tried('cat-file', '-e', `${commit}^{commit}`) !== null) return '';
  const from = setting('wow', '<the core\'s repository>');
  return `the core's commit for ${version} isn't in this clone: git fetch --unshallow, or git fetch --no-tags https://github.com/${from}.git refs/tags/${version}:refs/core/${version}`;
}

/** The core's paths that differ from the record's commit, staged or in the working tree, the own paths aside */
const changed = (core: Core, staged: boolean) =>
  paths('diff', ...(staged ? ['--cached'] : []), '--name-only', '--no-renames', '--diff-filter=MDT', core.commit, '--')
    .filter((file) => file !== RECORD && !isSkipped(file, core.own));

/** What the guard refuses in what's staged; a record HEAD has and the commit removes, too */
export function guard(): string[] {
  const core = read(true);
  if (!core && tried('cat-file', '-e', `HEAD:${RECORD}`) !== null) return [`${RECORD} is removed: it goes only with the core itself, never to change a core path`];
  if (!core || typeof core === 'string') return core ? [core] : [];
  const gone = missing(core);
  if (gone) return [gone];
  return changed(core, true).map((file) => `${file} is the core's (${core.version}): change it where the core is developed, and take it here by a hop (adoption)`);
}

/** What exactness finds in the working tree and the refs */
export function exactness(): string[] {
  const core = read(false);
  if (!core || typeof core === 'string') return core ? [core] : [];
  const gone = missing(core);
  if (gone) return [gone];
  const found = changed(core, false).map((file) => `${file} differs from the core's ${core.version}: take the core's (git checkout ${core.commit.slice(0, 7)} -- ${file}), and change it where the core is developed`);
  if (tried('merge-base', '--is-ancestor', core.commit, 'HEAD') === null) {
    found.push(`the core's ${core.version} (${core.commit.slice(0, 7)}) isn't merged into HEAD: a hop's PR merges by a merge commit, never squashed or rebased`);
  }
  // Reachable from the recorded commit or a later one fetched into refs/core/, which a fetch that follows tags brings in too
  const from = [core.commit, ...git('for-each-ref', '--format=%(refname)', 'refs/core/').split('\n').filter(Boolean)];
  const strays = [...new Set(from.flatMap((ref) => git('tag', '--merged', ref).split('\n').filter(Boolean)))].sort();
  if (strays.length) found.push(`the core's tags in refs/tags: ${strays.join(', ')}; delete them (git tag -d), and fetch the core with --no-tags`);
  return found;
}

/** The record HEAD has, never what a merge left in the working tree, which can be the other side's:
 * undefined where HEAD has none, an error where it isn't one */
function previous(): Core | undefined {
  const text = tried('show', `HEAD:${RECORD}`);
  if (text === null) return undefined;
  const core = parse(text);
  if (!core) throw new Error(`HEAD's ${RECORD} doesn't start with core <version> <commit>: git merge --abort, mend it on the hop's branch, then hop again`);
  return core;
}

/** The merge of refs/core/<version> finished for its commit: the own paths (the record's, and any
 * given) as HEAD has them, any other conflict the core's side, and the record written and staged. Says
 * how each conflict was resolved */
export function take(version: string, own: string[] = []): string[] {
  const commit = tried('rev-parse', '-q', '--verify', `refs/core/${version}^{commit}`);
  if (!commit) throw new Error(`refs/core/${version} isn't here: git fetch --no-tags <the core's address> refs/tags/${version}:refs/core/${version}`);
  const kept = [...new Set([...(previous()?.own ?? []), ...own])];
  // The record is written below, whatever the merge left of it
  const conflicts = paths('diff', '--name-only', '--diff-filter=U').filter((file) => file !== RECORD);
  for (const path of kept) {
    git('rm', '-r', '-q', '-f', '--ignore-unmatch', '--', path);
    if (tried('cat-file', '-e', `HEAD:${path}`) !== null) git('checkout', 'HEAD', '--', path);
  }
  const said = conflicts.map((file) => {
    if (isSkipped(file, kept)) return `${file}: the repository's own, as it was`;
    if (tried('cat-file', '-e', `${commit}:${file}`) === null) { git('rm', '-q', '--', file); return `${file}: removed, as the core has`; }
    git('checkout', commit, '--', file);
    return `${file}: the core's`;
  });
  mkdirSync('.wow', { recursive: true });
  writeFileSync(RECORD, [`core ${version} ${commit}`, ...kept.map((path) => `own ${path}`)].join('\n') + '\n');
  git('add', RECORD);
  return said;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));

/** The command line's command: its exit code */
function main([command, version, ...own]: string[]): number {
  process.chdir(git('rev-parse', '--show-toplevel'));
  if (command === 'take' && version) {
    try {
      for (const line of take(version, own)) console.log(`  ${line}`);
    } catch (error) {
      console.error(`✗ ${(error as Error).message}`);
      return 1;
    }
    console.log(`✓ ${RECORD}: the core's ${version}. Commit the merge: git commit -m "Merge wow-core ${version}"`);
    return 0;
  }
  if (command === 'check' && !version) {
    const found = exactness();
    for (const problem of found) console.error(`✗ ${problem}`);
    return found.length ? 1 : 0;
  }
  console.error('usage: core.ts take <version> [<own path>...] | core.ts check');
  return 2;
}
