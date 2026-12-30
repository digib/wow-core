#!/usr/bin/env node
// Runs WOW.md's `check` (what a branch passes before its PR) and records the tree it passed on in .git/
// (gates.ts), so a change makes it stale and the same tree isn't checked twice; Claude Code's hook
// (agent-gate.ts) refuses a PR on a tree it hasn't passed.
//   node .wow/scripts/check.ts          run the check, unless it passed on the working directory as it is
//   node .wow/scripts/check.ts --push   the pre-push hook (.lefthook/pre-push/wow.sh, use_stdin): nothing
//                                       goes to main, and what's pushed passed, or is checked now when it's
//                                       the working directory as it is
//   node .wow/scripts/check.ts --commit <file>...
//                                       the pre-commit hook (lefthook.yml, {staged_files}): no staged
//                                       file the sync wrote differs from what it wrote, no core path
//                                       differs from the core a hop took (core.ts), a staged
//                                       pnpm-lock.yaml is as the pinned pnpm writes it (lockfile.ts),
//                                       and what's staged passes the gate of each skill taken
// Before WOW.md's check, the core a hop took is checked exact (core.ts), and what the branch adds since
// main is held to the skills' gates too, so a push and a PR are. A skill's gate is its gate.ts, loaded
// where the skill is there and not under WOW.md's `skip` (gates.ts).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { checkCommand, content, git, lastPassed, oneLine, recorded, recordPassed, RUNNER, type SkillGate, skillGates, workingTree } from './gates.ts';
import { parse, settings } from './front-matter.ts';
import { exactness, guard } from './core.ts';
import { lockfileProblems } from './lockfile.ts';

process.chdir(git('rev-parse', '--show-toplevel'));
// Exiting by the code rather than process.exit, which on Linux drops what a pipe hasn't taken yet, the
// last problems of a long list among them. Anything it didn't expect is said in one line, never a stack
// trace (GH-5)
process.exitCode = await main().catch((error: unknown) => {
  console.error(`✗ ${oneLine('The check', error)}`);
  return false;
}) ? 0 : 1;

/** The runner's steps for its arguments: whether they passed */
async function main(): Promise<boolean> {
  // WOW.md as HEAD has it where it doesn't parse, said; neither parsing, nothing passes (GH-5)
  const wow = settings();
  if (wow.from === 'unknown') {
    console.error(`✗ ${wow.note}`);
    return false;
  }
  if (wow.note) console.error(`› ${wow.note}`);
  // HEAD's copy is read only until WOW.md is mended: a WOW.md that doesn't parse is never committed
  if (process.argv[2] === '--commit' && process.argv.includes('WOW.md')) {
    try { parse(git('show', ':WOW.md')); } catch (error) {
      console.error(`✗ WOW.md as staged doesn't parse (${(error as Error).message}): fix that line, then git add WOW.md`);
      return false;
    }
  }
  // The sync's copies first: a synced gate.ts staged with a change is refused before any is run
  if (process.argv[2] === '--commit') return commit(process.argv.slice(3)) && said(guard()) && said(lockfileProblems(process.argv.slice(3))) && await skills((gate) => gate.commit?.(process.argv.slice(3)));
  // Git's lines on stdin when pushing: <local ref> <local sha> <remote ref> <remote sha>, a deletion's sha all zeros
  const pushing = process.argv.includes('--push');
  const pushed = pushing ? readFileSync(0, 'utf8').split('\n').filter(Boolean).map((line) => line.split(' ')) : [];
  // Where each ref goes, so HEAD:main from a branch too (digib/wow#261)
  if (pushed.some(([, , remote]) => remote === 'refs/heads/main')) {
    console.error('✗ Push a branch and open a PR; main takes PRs only.');
    return false;
  }
  const command = checkCommand();
  if (!command) {
    console.error('✗ WOW.md names no check: set `check:` to the command a branch passes before its PR');
    return false;
  }
  // WOW.md's check calling this script again (`pnpm run check`, where package.json's check is this) would never end
  if (process.env.WOW_CHECK) {
    console.error(`✗ WOW.md's check (${command}) runs ${RUNNER} again: set it to the check's own steps`);
    return false;
  }
  return pushing ? push(pushed, command) : check(workingTree(), command);
}

async function check(tree: string, command: string): Promise<boolean> {
  // Before the record of a passed tree: a tag in refs/tags isn't in the tree
  if (!said(exactness())) return false;
  if (lastPassed() === tree) {
    console.log(`✓ Checked already: ${tree.slice(0, 7)}`);
    return true;
  }
  if (!await skills((gate) => gate.branch?.())) return false;
  console.log(`› ${command}`);
  if (spawnSync(command, { shell: true, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, WOW_CHECK: '1' } }).status !== 0) {
    console.error(`✗ ${command} failed: fix it, then ${RUNNER} again`);
    return false;
  }
  if (workingTree() !== tree) {
    console.error(`✗ Files changed while the check ran: ${RUNNER} again`);
    return false;
  }
  recordPassed(tree);
  console.log(`✓ Checked ${tree.slice(0, 7)}`);
  return true;
}

async function push(pushed: string[][], command: string): Promise<boolean> {
  const commits = pushed.map(([, sha]) => sha).filter((sha) => sha && !/^0+$/.test(sha));
  const trees = new Set(commits.map((sha) => git('rev-parse', `${sha}^{tree}`)));
  trees.delete(lastPassed());
  if (!trees.size) return true;
  const [tree] = trees;
  if (trees.size === 1 && tree === git('rev-parse', 'HEAD^{tree}') && tree === workingTree()) return check(tree, command);
  console.error(`✗ ${command} hasn't passed on what's pushed: commit or stash what's left, ${RUNNER}, then push`);
  return false;
}

/** No staged file the project's record of the sync (.wow/version) lists differs, its stamp aside, from
 * what the sync wrote: however it was changed, by an agent or a person. The sync's own commit, which
 * stages the record too, passes; so do the project's settings, whose hash is the gate's hooks only, a
 * technology's or a place's README, which stays in wow, and a copy the project kept from before wow (no hash). wow,
 * whose files are the sources, has no record. */
function commit(files: string[]): boolean {
  const record = '.wow/version';
  if (!existsSync(record) || files.includes(record)) return true;
  const hashes = recorded(readFileSync(record, 'utf8'));
  const changed = files.filter((file) => {
    const was = hashes.get(file);
    if (!was || file === '.claude/settings.json' || /^(stack|places)\//.test(file)) return false;
    // What's staged, not the working copy; a deletion has nothing staged
    let staged: string;
    try { staged = execFileSync('git', ['show', `:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return false; }
    return content(staged) !== was;
  });
  for (const file of changed) {
    console.error(`✗ ${file} is synced from wow: a difference goes in \`WOW.md\`, or propose wow's issue (\`session\`)`);
  }
  return !changed.length;
}

/** Whether there are no problems, each one said */
function said(problems: string[]): boolean {
  for (const problem of problems) console.error(`✗ ${problem}`);
  return !problems.length;
}

/** Whether the taken skills' gates refused nothing at one moment, each problem they found said */
async function skills(run: (gate: SkillGate) => string[] | Promise<string[]> | undefined): Promise<boolean> {
  return said(await skillGates('.', run));
}
