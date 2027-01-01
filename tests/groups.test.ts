/**
 * @userStory Story 25: An epic is a goal the sprint sees
 * @covers AC.25.1.8
 */
// A group's PR closes its parent and each of its open sub-issues (digib/wow-core#285): the body check
// (.wow/scripts/check-message.ts pr, in the gate and in pr-body.yml) asks gh for each issue the body
// closes, and refuses a group's body that leaves an open sub-issue unclosed
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, filled, node, wow } from './helpers.ts';

// A fake gh: issue n's labels and sub-issues are the file named n in `issues`, as gh prints them, or gh
// fails saying what `fail` holds
const gh = fakeGh((fake) => `if [ -f "${fake}/fail" ]; then cat "${fake}/fail" >&2; exit 1; fi
cat "${fake}/issues/$3"
`);
mkdirSync(join(gh.dir, 'issues'));
const sub = (number: number, state: 'OPEN' | 'CLOSED', repo = 'example/events') => ({ id: `I_${number}`, number, state, title: `Made-up part ${number}`, url: `https://github.com/${repo}/issues/${number}` });
const issue = (n: number, subs: (ReturnType<typeof sub> | null)[], labels: string[] = [], totalCount = subs.length) =>
  writeFileSync(join(gh.dir, `issues/${n}`), `${JSON.stringify({ labels: labels.map((name) => ({ id: `L_${name}`, name, description: '', color: 'ededed' })), subIssues: { nodes: subs, totalCount }, url: `https://github.com/example/events/issues/${n}` })}\n`);
// 20 a group: two open parts and one closed; 30 an epic; 40 a group whose parts gh gave only in part;
// 12, 21 and 22 issues with no sub-issues; 50 an answer that isn't gh's; 60 a group with an open part in another
// repository; 70 one whose part gh gave as null
issue(20, [sub(21, 'OPEN'), sub(22, 'OPEN'), sub(23, 'CLOSED')]);
issue(60, [sub(21, 'OPEN'), sub(61, 'OPEN', 'example/other')]);
issue(70, [null]);
issue(30, [sub(31, 'OPEN')], ['epic']);
issue(40, [sub(41, 'OPEN'), sub(42, 'OPEN')], [], 3);
for (const n of [12, 21, 22]) issue(n, []);
writeFileSync(join(gh.dir, 'issues/50'), '\n');

const body = filled(readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8'));
const closing = (lines: string) => body.replace('Closes #12', lines);
const says = (text: string) => {
  const { status, out } = node(wow, '.wow/scripts/check-message.ts', ['pr', '-'], `${text}\n`, gh.env);
  assert.equal(status, out ? 1 : 0, out);
  return out;
};

test("AC.25.1.8: a group's body closing only its parent is refused, naming each open sub-issue it doesn't close", () => {
  gh.forget();
  const out = says(closing('Closes #20'));
  assert.match(out, /#20 has open sub-issues .*#21 and #22 aren't closed by a 'Closes #<n>' of their own/);
  assert.match(out, /Closes #21/);
  assert.doesNotMatch(out, /#23/);
  assert.match(gh.calls(), /^issue view 20 --json labels,subIssues,url$/m);
  // one left out is named alone
  assert.match(says(closing('Closes #20\nCloses #21')), /#22 isn't closed by a 'Closes #<n>' of its own/);
});

test("AC.25.1.8: a group's body closing each open sub-issue is accepted, asking gh once for each", () => {
  gh.forget();
  assert.equal(says(closing('Closes #20\nCloses #21\nCloses #22\ncloses #21')), '');
  assert.deepEqual(gh.calls().trim().split('\n').sort(), ['issue view 20 --json labels,subIssues,url', 'issue view 21 --json labels,subIssues,url', 'issue view 22 --json labels,subIssues,url']);
  // a number written with leading zeros is the same issue
  assert.equal(says(closing('Closes #20\nCloses #021\nCloses #0022')), '');
});

test("AC.25.1.8: only its own 'Closes' closes a sub-issue: a list after one keyword, or another keyword, is named", () => {
  assert.match(says(closing('Closes #20, #21, #22')), /#21 and #22 aren't closed by a 'Closes #<n>' of their own.*one 'Closes #<n>' to each issue/);
  assert.match(says(closing('Closes #20\nFixes #21\nFixes #22')), /#21 and #22 aren't closed by a 'Closes #<n>' of their own/);
});

test("AC.25.1.8: a 'Closes' quoted in a comment or in code closes nothing, and isn't asked about", () => {
  gh.forget();
  const quoted = closing('Closes #12\n\nIts body said only `Closes #20`, as <!-- Closes #20 --> and:\n\n```text\nCloses #20\n```');
  assert.equal(says(quoted), '');
  assert.doesNotMatch(gh.calls(), /issue view 20/);
  assert.match(says(closing('Its body said `Closes #12`.')), /names no issue/);
});

test("AC.25.1.8: an epic's PR, an issue with no sub-issues, and a part in another repository aren't held to it", () => {
  assert.equal(says(closing('Closes #30')), '');
  assert.equal(says(body), '');
  // another repository's #61 is never asked for as this one's #61: closing across repositories is out of scope
  const across = says(closing('Closes #60'));
  assert.match(across, /#21 isn't closed/);
  assert.doesNotMatch(across, /#61/);
  assert.equal(says(closing('Closes #60\nCloses #21')), '');
});

test('AC.25.1.8: gh refusing, not answering, answering in part or not as gh is said, never read as no sub-issues', () => {
  assert.match(says(closing('Closes #40')), /Couldn't read all of #40's sub-issues \(gh gave 2 of 3\)/);
  assert.match(says(closing('Closes #50')), /Couldn't read #50's sub-issues/);
  const nulled = says(closing('Closes #70'));
  assert.match(nulled, /Couldn't read #70's sub-issues/);
  assert.doesNotMatch(nulled, /TypeError|at .*\.ts:\d+/);
  try {
    writeFileSync(join(gh.dir, 'fail'), 'GraphQL: Resource not accessible by integration (repository.issue)\n');
    assert.match(says(body), /gh was refused reading #12 .*issues: read/);
    writeFileSync(join(gh.dir, 'fail'), 'error connecting to api.github.com\n');
    assert.match(says(body), /Couldn't check #12's sub-issues \(gh: error connecting to api\.github\.com\): try again once gh answers/);
    writeFileSync(join(gh.dir, 'fail'), 'GraphQL: Could not resolve to an issue or pull request with the number of 99. (repository.issueOrPullRequest)\n');
    assert.match(says(body), /#12 isn't an issue here: 'Closes' names an issue of this repository/);
  } finally {
    rmSync(join(gh.dir, 'fail'));
  }
});

test("AC.25.1.8: session's group rule and git's Pull requests say the body closes each issue of the group", () => {
  /** A file's paragraph starting with a lead, its lines joined */
  const paragraph = (path: string, lead: string) => readFileSync(join(wow, path), 'utf8').split(/\n\s*\n/).find((text) => text.includes(lead))?.replace(/\s+/g, ' ') ?? '';
  assert.match(paragraph('.agents/skills/session/SKILL.md', '**A group made at grooming is the one issue**'), /one PR, its body a `Closes #<n>` for the parent and each open sub-issue/);
  assert.match(paragraph('.agents/skills/git/SKILL.md', '- Body from `.github/pull_request_template.md`'), /A group's PR closes its parent and each of its open sub-issues, a `Closes #<n>` to each/);
});
