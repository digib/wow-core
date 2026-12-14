// What next-version.ts and release-notes.ts read from git: Conventional Commits' types, breaking changes
// and Projects: footers, in a commit's or a squashed PR's messages (a squash lists its commits as
// `* type(…): …`).
import { execFileSync } from 'node:child_process';

export const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).replace(/\n$/, '');

/** Whether git knows a revision */
export function exists(revision: string): boolean {
  try {
    execFileSync('git', ['rev-parse', '-q', '--verify', revision], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** The lines of messages, a squash's list markers removed */
export const lines = (messages: string) => messages.split('\n').map((line) => line.replace(/^[*-] +/, ''));

const SCOPE = '\\([^)]*\\)';
const BREAKING = 'BREAKING[ -]CHANGE';
export const breaking = (l: string[]) => l.some((line) => new RegExp(`^[a-z]+(${SCOPE})?!:|^${BREAKING}:`).test(line));
export const ofType = (l: string[], type: string) => l.some((line) => new RegExp(`^${type}(${SCOPE})?!?:`).test(line));
// Where a wrapped Projects: footer ends: only a known trailer, or a commit's subject with its type and
// scope, since a wrapped line may start with any word and a colon, a WOW.md key such as `agents:` or
// `ci:` among them (digib/wow#271)
const TRAILER = new RegExp(`^(${BREAKING}|Co-authored-by|Co-developed-by|Signed-off-by|Reviewed-by|Reviewed-on|Acked-by|Tested-by|Reported-by|Suggested-by|Helped-by|Assisted-by|Cc|Link|Refs|Fixes|Closes|Resolves|See-also|Change-Id|Release-As): `, 'i');
const SUBJECT = new RegExp(`^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)${SCOPE}!?: `);

/** What a change asks of the projects that sync it: each Projects: footer with the lines it wraps onto,
 * up to a blank line, a known trailer or the next commit's subject (digib/wow#168, digib/wow#271) */
export function asks(l: string[]): string[] {
  const found: string[][] = [];
  let ask: string[] | null = null;
  for (const line of l) {
    if (/^Projects: /.test(line)) found.push((ask = [line.replace(/^Projects: +/, '')]));
    else if (/^\s*$/.test(line) || TRAILER.test(line) || SUBJECT.test(line)) ask = null;
    else ask?.push(line.trim());
  }
  return found.map((parts) => parts.join(' '));
}

/** The first version tag (X.Y.Z) holding a commit, the one it was released in, or '' if none does yet */
export const releasedIn = (commit: string) =>
  git('tag', '-l', '--contains', commit, '--sort=v:refname', '[0-9]*.[0-9]*.[0-9]*').split('\n')[0];

/** The last version tag (X.Y.Z), or '' */
export function lastTag(): string {
  const tags = git('tag', '-l', '[0-9]*.[0-9]*.[0-9]*').split('\n').filter(Boolean);
  const value = (tag: string) => tag.split('.').map(Number);
  tags.sort((a, b) => { const [x, y] = [value(a), value(b)]; return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  return tags.at(-1) ?? '';
}
