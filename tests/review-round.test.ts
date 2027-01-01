/**
 * @userStory Story 24: A review round's reading and its fixes are on the PR
 * @covers AC.24.1.1 AC.24.1.2 AC.24.1.3 AC.24.1.4 AC.24.2.1 AC.24.2.2 AC.24.2.3 AC.24.2.4
 */
// session's review round, read from its files: what's committed and checked before it reads, its
// fixes as commits, and each round's report as a comment on the PR (#237, #263).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { problems } from '../.wow/scripts/check-message.ts';
import { groupless, wow } from './helpers.ts';

// the body check asks gh for the sub-issues of the issue a body closes (digib/wow-core#285): a fake's answer, never the real gh's
process.env.PATH = groupless().env.PATH;

const read = (file: string) => readFileSync(join(wow, file), 'utf8');
/** A file's text as one line a sentence can be matched in, whatever its wrapping */
const flat = (text: string) => text.replace(/\s+/g, ' ');
const review = read('.agents/skills/session/review.md');
/** A part of review.md, from its heading to the next */
const part = (heading: string) => flat(review.match(new RegExp(`\\n## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`))?.[0] ?? '');
const skill = read('.agents/skills/session/SKILL.md');
/** A numbered step of session's Finishing */
const step = (n: number) => flat(skill.match(new RegExp(`\\n## Finishing\\n[\\s\\S]*?\\n(${n}\\. [\\s\\S]*?)(?=\\n\\d\\. |$)`))?.[1] ?? '');
const template = read('.github/pull_request_template.md');

test('before a review round reads, the work is committed, not pushed, and the check has passed (AC.24.1.1)', () => {
  const before = part('Before it reads');
  assert.ok(before, 'no "Before it reads" in review.md');
  assert.match(before, /committed/);
  assert.match(before, /not pushed/);
  assert.match(before, /[Oo]ne change per commit/);
  assert.match(before, /node \.wow\/scripts\/check\.ts/);
  assert.match(before, /the person's ask for these commits and for its fixes'/);
  assert.match(before, /push and the PR stay theirs to ask for/);
});

test("the round reads what's committed, and each fix is a commit of its own, never a rewrite of one it read (AC.24.1.2)", () => {
  assert.match(part('Its brief'), /what's committed \(`git diff main\.\.\.HEAD`\)/);
  const fixes = part('Its fixes');
  assert.ok(fixes, 'no "Its fixes" in review.md');
  assert.match(fixes, /a commit of its own, its message naming the finding/);
  assert.match(fixes, /never amended, squashed or rebased/);
  assert.match(fixes, /`git merge main`\), once no round is left to read it/);
});

test('the check runs again after the fixes (AC.24.1.3)', () => {
  assert.match(part('Its fixes'), /check runs again after the fixes/);
  assert.ok(step(4).indexOf('check.ts') > 0 && step(4).indexOf('check.ts') < step(4).indexOf('push with'), 'Finishing 4 pushes before the check');
});

test("session's Finishing 2 and 4 keep the order: commits and the check, the round, then the push and the PR (AC.24.1.4)", () => {
  assert.match(step(2), /committed first, not pushed/);
  assert.match(step(2), /\[review\.md\]\(review\.md\)/);
  assert.match(step(2), /commits of their own/);
  assert.doesNotMatch(step(4), /: commit, /, 'Finishing 4 still commits, after the round');
  assert.match(step(4), /other commits, pushes and PRs only when asked/);
  assert.match(step(4), /each round's report/);
});

test("each round's report is a comment of its own on the PR, with what it holds (AC.24.2.1)", () => {
  const report = part('Its report');
  assert.ok(report, 'no "Its report" in review.md');
  assert.match(report, /a comment of its own on the PR/);
  assert.match(report, /gh pr comment/);
  assert.match(report, /as (it|they) came/);
  assert.match(report, /\*\*Fixed\*\* in/);
  assert.match(report, /\*\*Not changed:\*\*/);
  assert.match(report, /checked and found sound/);
  assert.match(report, /couldn't read/);
  assert.match(part('Its brief'), /checked and found sound, and what it couldn't read/);
});

test("the PR's Review names each round under Correctness, with no label of its own (AC.24.2.2)", () => {
  assert.match(part('Its report'), /under \*\*Correctness\*\*/);
  assert.match(part('Its report'), /in the body when the PR opens.*its link is added once the comment has its address/);
  const comment = flat(template.match(/## Review\n\n<!--[\s\S]*?-->/)?.[0] ?? '');
  assert.match(comment, /review round.*under Correctness.*what it read.*link/i);
  assert.doesNotMatch(template, /\*\*Rounds?:\*\*/);
  const body = template
    .replace('Closes #', 'Closes #12').replace('## What changed\n', '## What changed\n\nThe date shows.\n')
    .replace('## Testing\n', '## Testing\n\nThe check passed.\n').replace(/^1\.$/m, '1. Open the page.')
    .replace(/^- \*\*(?!Correctness)(.*):\*\*$/gm, '- **$1:** not needed: no page.')
    .replace(/^- \*\*Correctness:\*\*$/m, '- **Correctness:**\n  - review round 1 read `main..abc1234`: [its report](https://github.com/example/events/pull/13#issuecomment-1)');
  assert.deepEqual(problems('pr', body), []);
});

test('a later round reads only what changed since, and its comment names the earlier one (AC.24.2.3)', () => {
  const another = part('Another round');
  assert.ok(another, 'no "Another round" in review.md');
  assert.match(another, /`git diff <sha>\.\.HEAD`/);
  assert.match(another, /a comment of its own/);
  assert.match(another, /nam(es|ing) the (earlier|one before)/);
});

test("where the session ends before a PR, the report is on the issue and in the handoff (AC.24.2.4)", () => {
  assert.match(part('Its report'), /ends before a PR is asked for.*comment on the issue.*handoff/);
  assert.match(part('Its report'), /PR is already open.*posted once its fixes are committed.*waits for the person's ask/);
  assert.match(flat(read('.agents/skills/session/handoff-comment.md')), /review round's report/);
});
