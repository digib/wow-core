// playwright-accessibility's gate, which the check's runner and the gate load where the skill is
// taken (.wow/scripts/gates.ts): a test scans through the skill's helpers only. A file importing
// @axe-core/playwright or axe-core itself is refused, in what's staged at a commit and in what the branch
// changes since main, since its own scan can exclude an element, which switches every rule off for it
// and for all inside it (accessibility skill, Known failures). The skill's own folder is excepted.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { SkillGate } from '../../../.wow/scripts/gates.ts';

const OWN = '.agents/skills/playwright-accessibility/';
const CODE = /\.(?:[cm]?[jt]sx?)$/;
/** The packages that scan, imported or required: their names in a pattern built here, so no line reads as an import */
const SCANNERS = ['@axe-core/playwright', 'axe-core'];
const IMPORTS = new RegExp(`(?:\\bfrom|\\bimport\\s*\\(?|\\brequire\\s*\\()\\s*(["'])(${SCANNERS.join('|')})\\1`);

/** Each of the files that scans by itself, one line a file */
export function ownScans(files: string[]): string[] {
  return files.filter((f) => CODE.test(f) && !f.startsWith(OWN) && !f.includes('node_modules/') && existsSync(f))
    .map((f) => [f, IMPORTS.exec(readFileSync(f, 'utf8'))?.[2]] as const)
    .filter(([, imported]) => imported)
    .map(([f, imported]) => `${f} imports ${imported}: scan through ${OWN}accessibility.ts, whose scan excludes nothing; a rule off for one page goes in the record with its issue`);
}

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** What the branch changes since its base (main, else origin/main), untracked files included; nothing where there's no base */
export function changed(): string[] {
  let base = '';
  for (const ref of ['main', 'origin/main']) {
    try { base = git('merge-base', 'HEAD', ref); break; } catch { /* no such ref */ }
  }
  if (!base) return [];
  return [...git('diff', '--name-only', '--diff-filter=AMR', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean);
}

export default { commit: ownScans, branch: () => ownScans(changed()) } satisfies SkillGate;
