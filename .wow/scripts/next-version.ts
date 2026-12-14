#!/usr/bin/env node
// The next version for HEAD by semantic versioning, from the Conventional Commits since the last tag
// (X.Y.Z), or nothing when nothing came since. Run by .github/workflows/version-tag.yml after a merge.
//   a breaking change (`type!:` or a `BREAKING CHANGE:` footer): MAJOR, or MINOR before 1.0.0
//   feat: MINOR
//   anything else: PATCH
// A squashed PR's body lists its commits as `* type(…): …`, read as well. With no tag yet: 0.1.0.
import { breaking, git, lastTag, lines } from './commits.ts';

export function nextVersion(): string {
  const last = lastTag();
  if (!last) return '0.1.0';
  if (!git('rev-list', `${last}..HEAD`)) return '';
  const [major, minor, patch] = last.split('.').map(Number);
  const messages = lines(git('log', '--format=%s%n%b', `${last}..HEAD`));
  if (breaking(messages)) return major === 0 ? `0.${minor + 1}.0` : `${major + 1}.0.0`;
  if (messages.some((line) => /^feat(\([^)]*\))?:/.test(line))) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

if (import.meta.main) {
  const version = nextVersion();
  if (version) console.log(version);
}
