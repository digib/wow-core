// documentation's gate, which the check's runner loads where the skill is taken (.wow/scripts/gates.ts):
// what check-skills.ts refuses, for the skills in .agents/skills/ a commit or the branch touches, so a
// skill over a limit is refused before its commit exists (digib/wow-core#103). A commit's are read as
// staged, the branch's as the working directory has them. wow's copies, which .wow/version lists with a
// hash, are left to the whole check: a project can't mend one, and the sync's commit stages them all.
// A commit that only deletes a file is the branch's to refuse: lefthook runs no job with a glob or
// {staged_files} for it. So is a SKILL.md that's a link to a file outside its folder, which a commit's
// copy of the folder can't follow.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { recorded, type SkillGate } from '../../../.wow/scripts/gates.ts';
import { branchBase, git } from '../../../.wow/scripts/sources.ts';
import { refused } from './check-skills.ts';

const SKILLS = '.agents/skills';
const RECORD = '.wow/version';

const paths = (command: string, ...args: string[]) => git(command, '-z', ...args).split('\0').filter(Boolean);

/** The skills the files are in, by their folders' names */
function touched(files: string[]): string[] {
  return [...new Set(files.filter((file) => file.startsWith(`${SKILLS}/`)).map((file) => file.split('/')).filter((parts) => parts.length > 3).map((parts) => parts[2]))];
}

/** What's refused of the skills named, wow's copies aside, as the directory has them */
function problems(names: string[], root: string, as = ''): string[] {
  const record = join(root, RECORD);
  const synced = recorded(existsSync(record) ? readFileSync(record, 'utf8') : '');
  const own = names.filter((name) => !synced.get(`${SKILLS}/${name}/SKILL.md`));
  return refused(root, own).map(([name, rule]) => `${name}${as}: ${rule}`);
}

/** Of the skills staged, those a merge being concluded doesn't take as the other side has them: another
 * person's skill isn't this commit's to mend. All, where nothing is being merged */
function merging(names: string[]): string[] {
  let other: string;
  try { other = git('rev-parse', '--verify', '-q', 'MERGE_HEAD').trim(); } catch { return names; }
  const differs = touched(paths('diff', '--cached', '--no-renames', '--name-only', other));
  return names.filter((name) => differs.includes(name));
}

/** The skills with anything staged, the index's copy of each put in a directory of its own with the
 * WOW.md and the record the commit would have. git is asked what's staged: the hook's files leave out
 * a deletion */
function staged(): string[] {
  const names = merging(touched(paths('diff', '--cached', '--no-renames', '--name-only')));
  if (!names.length) return [];
  const dir = mkdtempSync(join(tmpdir(), 'wow-skills-'));
  try {
    // The tree the commit would have: the index also lists a file only marked to be added (git add -N)
    const files = paths('ls-tree', '-r', '--name-only', git('write-tree').trim(), '--', 'WOW.md', RECORD, ...names.map((name) => `${SKILLS}/${name}/`));
    execFileSync('git', ['checkout-index', '-z', '--stdin', `--prefix=${dir}${sep}`], { input: files.map((file) => `${file}\0`).join('') });
    return problems(names, dir, ', as staged');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The skills the branch changes since its base, the working directory included; none where there's no base */
function since(): string[] {
  const base = branchBase();
  if (!base) return [];
  return problems(touched([...paths('diff', '--no-renames', '--name-only', base), ...paths('ls-files', '--others', '--exclude-standard')]), '.');
}

export default { commit: staged, branch: since } satisfies SkillGate;
