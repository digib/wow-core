// Commit messages, PRs' titles and PRs' bodies (.wow/scripts/check-message.ts): agents' lines refused,
// the template's sections required, by the script as the hook and the workflow run it
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { keysOf, reviews } from '../.wow/scripts/check-message.ts';
import { fakeGh, filled, groupless, node, NO_SUB_ISSUES, scratch, wow } from './helpers.ts';

// A gh answering only that an issue a body closes has no sub-issues (digib/wow-core#285), refusing every other
// call: no test here asks the real one, whose answer depends on the machine, the repository's cite-private and
// CI's token (digib/wow-core#12). issues' gate has its own tests; a group's body has groups.test.ts.
const offline = groupless();

/** What the script says of a message, or '' when it accepts it */
function says(kind: 'commit' | 'pr', text: string): string {
  const { status, out } = node(wow, '.wow/scripts/check-message.ts', [kind, '-'], `${text}\n`, offline.env);
  assert.equal(status, out ? 1 : 0);
  return out;
}

const template = readFileSync(join(wow, '.github/pull_request_template.md'), 'utf8').replace(/^Closes #$/m, 'Closes #12');
const body = filled(template);

test("an agent's line in a commit is refused", () => {
  assert.match(says('commit', 'feat(GH-1): Add\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>'), /noreply@anthropic\.com/);
  assert.match(says('commit', 'feat(GH-1): Add\n\nCo-authored-by: Cursor <cursoragent@cursor.com>'), /cursor\.com/);
  assert.match(says('commit', 'feat(GH-1): Add\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)'), /Generated with/);
});

test("a person's, the agents' own account's, a mention, and git's comments are accepted", () => {
  assert.equal(says('commit', 'feat(GH-1): Add\n\nCo-Authored-By: A Person <person@example.test>'), '');
  // the organisation's own agents' account, as WOW.md's agents: names it
  assert.equal(says('commit', 'feat(GH-1): Add\n\nCo-authored-by: example-bot <123+example-bot@users.noreply.github.com>'), '');
  assert.equal(says('commit', 'feat(GH-1): Add\n\nAdds a filter, as copilot suggested in review.'), '');
  assert.equal(says('commit', 'feat(GH-1): Add\n# Co-Authored-By: Claude <noreply@anthropic.com>'), '');
  assert.equal(says('commit', 'feat(GH-1): Add\n# ------------------------ >8 ------------------------\n+Generated with Claude Code'), '');
});

test("a commit's subject: type, the key of any issue, an optional component, a capital (digib/wow#339, digib/wow#146)", () => {
  for (const subject of ['feat(GH-1): Add', 'fix(GH-42)!: Drop the old filter', 'docs(GH-365/mobile): Keep the name on one line',
    'refactor(GH-7/event_search-2): Split it', 'fix(GH-3): Ändern']) {
    assert.equal(says('commit', `${subject}\n\nWhy, in its body.`), '', subject);
  }
  // git's own subjects
  for (const subject of ['Merge branch \'main\' into GH-1-add', 'Revert "feat(GH-1): Add"', 'Reapply "feat(GH-1): Add"', 'fixup! feat(GH-1): Add', 'squash! feat(GH-1): Add', 'amend! feat(GH-1): Add']) {
    assert.equal(says('commit', subject), '', subject);
  }
  // git's comments above the subject aren't it
  assert.equal(says('commit', '# Please enter the commit message\nfeat(GH-1): Add'), '');
  // nor are the blank lines git drops above it
  assert.equal(says('commit', '\n  \nfeat(GH-1): Add'), '');
});

test("a commit's subject is refused, saying its files are still staged", () => {
  for (const subject of ['Add a filter', 'feat: Add', 'feat(GH-1): add', 'Feat(GH-1): Add', 'feature(GH-1): Add', 'feat(GH-0): Add',
    'feat(GH-01): Add', 'feat(GH-1/): Add', 'feat(GH-1/a b): Add', 'feat(gh-1): Add', 'feat(ABC-1): Add', 'feat(GH-1):Add', '']) {
    const out = says('commit', subject);
    assert.match(out, /'type\(GH-<issue>\): Description'/, subject);
    assert.match(out, /still staged/, subject);
  }
});

const keys = (lines: string) => `---\nkeys:\n${lines.split('\n').map((line) => `  ${line}`).join('\n')}\n---\n`;
const APP = 'APP: https://example.atlassian.net/browse/APP-<num>';
const INFRA = 'INFRA_2: https://example.atlassian.net/browse/INFRA_2-<num>';
const TR = 'TR: https://trello.com/c/<id>';

test("the commit's key is one of WOW.md's keys (digib/wow#365): several trackers, numbers or letters and digits", () => {
  const p = scratch();
  const subject = (wowMd: string, text: string) => {
    writeFileSync(join(p, 'WOW.md'), wowMd);
    const { status, out } = node(p, '.wow/scripts/check-message.ts', ['commit', '-'], `${text}\n`);
    assert.equal(status, out ? 1 : 0);
    return out;
  };
  const several = keys(`${APP}\n${INFRA}\n${TR}`);
  for (const text of ['feat(APP-42): Add', 'fix(INFRA_2-7/dns): Point it', 'docs(TR-aBc123): Say how']) assert.equal(subject(several, text), '', text);
  for (const text of ['feat(GH-42): Add', 'feat(APP-x1): Add', 'feat(OPS-1): Add']) {
    assert.match(subject(several, text), /'type\(<key>-<issue>\): Description'.*the key one of APP, INFRA_2, TR/, text);
  }
  // GitHub's issues beside a tracker, listed with it
  const both = keys(`GH: github\n${APP}`);
  assert.equal(subject(both, 'feat(GH-42): Add'), '');
  assert.equal(subject(both, 'feat(APP-42): Add'), '');
  // one key: named in the message as it is
  assert.match(subject(keys(APP), 'feat(GH-42): Add'), /'type\(APP-<issue>\): Description'/);
  assert.match(subject(keys('gh: github'), 'feat(GH-42): Add'), /^WOW\.md: WOW\.md's key "gh"/);
  assert.equal(subject('---\nrepo: example/events\n---\n', 'feat(GH-42): Add'), '');
});

/** What the script says of a PR's title under a WOW.md, or '' when it accepts it */
function saysTitle(title: string, wowMd = ''): string {
  const p = scratch();
  writeFileSync(join(p, 'WOW.md'), wowMd);
  const { status, out } = node(p, '.wow/scripts/check-message.ts', ['title', '-'], `${title}\n`);
  assert.equal(status, out ? 1 : 0);
  return out;
}

test("a PR's title is the issue's key and a description, with no commit type (digib/wow#529)", () => {
  // a capitalised first word that's also a type's name is a description; GitHub's revert of a PR is its own
  for (const title of ['GH-1: Add a filter', 'GH-42: Ändern', 'GH-7: Keep the name on one line, on phones', 'GH-12: CI: Run on Node 26',
    'GH-3: Docs: Say how to sync', 'Revert "GH-12: Add a filter"']) assert.equal(saysTitle(title), '', title);
  // a commit's type, before the key or after it, is refused as one
  for (const title of ['feat(GH-1): Add', 'fix(GH-42)!: Drop it', 'docs: Say how', 'feat: GH-1: Add', 'GH-1: feat: Add', 'GH-1: fix(GH-1): Add']) {
    const out = saysTitle(title);
    assert.match(out, /has a commit's type/, title);
    assert.match(out, /'GH-<issue>: Description'/, title);
  }
  // no key, a wrong one, no space, a small letter, nothing at all
  for (const title of ['Add a filter', 'GH-0: Add', 'gh-1: Add', 'GH-1 Add', 'GH-1:Add', 'GH-1: add', '#1: Add', 'GH-1', '']) {
    const out = saysTitle(title);
    assert.match(out, /^The PR's title must be 'GH-<issue>: Description'/, title);
    assert.doesNotMatch(out, /commit's type/, title);
  }
});

test("a PR's title takes any of WOW.md's keys, named in the refusal", () => {
  const several = keys(`${APP}\n${TR}`);
  for (const title of ['APP-42: Add', 'TR-aBc123: Say how']) assert.equal(saysTitle(title, several), '', title);
  assert.match(saysTitle('GH-42: Add', several), /'<key>-<issue>: Description'.*the key one of APP, TR/);
  assert.match(saysTitle('feat(APP-42): Add', keys(APP)), /'APP-<issue>: Description'.*commit's type/);
  assert.match(saysTitle('GH-1: Add', keys('gh: github')), /^WOW\.md: WOW\.md's key "gh"/);
});

test("WOW.md's keys: GH alone by default, each tracker's with an address holding <num> or <id>", () => {
  assert.deepEqual(keysOf(''), [{ key: 'GH', alphanumeric: false }]);
  assert.deepEqual(keysOf(keys('GH: github')), [{ key: 'GH', alphanumeric: false }]);
  assert.deepEqual(keysOf(keys(`${APP}\n${TR}`)), [
    { key: 'APP', address: 'https://example.atlassian.net/browse/APP-<num>', alphanumeric: false },
    { key: 'TR', address: 'https://trello.com/c/<id>', alphanumeric: true },
  ]);
  assert.throws(() => keysOf('---\nkeys: APP\n---\n'), /each key on a line under it/);
  assert.throws(() => keysOf(keys('A: https://example.test/<num>')), /WOW\.md's key "A"/);
  assert.throws(() => keysOf(keys('APP-: https://example.test/<num>')), /WOW\.md's key "APP-"/);
  assert.throws(() => keysOf(keys('APP: https://example.atlassian.net/browse/APP-1')), /<num>/);
  assert.throws(() => keysOf(keys('APP: https://example.test/<num>/<id>')), /<num>/);
  assert.throws(() => keysOf(keys('APP: http://example.test/<num>')), /https/);
  assert.throws(() => keysOf(keys('GH: https://example.test/<num>')), /GH: github/);
});

test("a PR's body from the template is accepted, with CRLF too", () => {
  assert.equal(says('pr', body), '');
  assert.equal(says('pr', body.replace(/\n/g, '\r\n')), '');
});

test("a PR's body is refused for an agent's line, no issue, or a missing section", () => {
  assert.match(says('pr', `${body}\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)`), /Generated with \[Claude Code\]/);
  assert.match(says('pr', body.replace('Closes #12', 'Closes #')), /Closes #<issue>/);
  assert.match(says('pr', body.replace('## Testing', '## Tests')), /## Testing/);
  assert.match(says('pr', body.replace('## Try it', '')), /## Try it/);
});

// A fake gh: issue n's state and address are the file named n in `state`, or gh fails saying what `fail` holds
const gh = fakeGh((fake) => `${NO_SUB_ISSUES}if [ -f "${fake}/fail" ]; then cat "${fake}/fail" >&2; exit 1; fi
cat "${fake}/state/$3"
`);
mkdirSync(join(gh.dir, 'state'));
writeFileSync(join(gh.dir, 'state/7'), 'CLOSED https://github.com/example/events/issues/7\n');
writeFileSync(join(gh.dir, 'state/8'), 'OPEN https://github.com/example/events/issues/8\n');
writeFileSync(join(gh.dir, 'state/9'), 'MERGED https://github.com/example/events/pull/9\n');
const follows = (n: number) => body.replace('Closes #12', `Follows #${n}`);
const saysWithGh = (text: string) => {
  const { status, out } = node(wow, '.wow/scripts/check-message.ts', ['pr', '-'], `${text}\n`, gh.env);
  assert.equal(status, out ? 1 : 0);
  return out;
};

/** gh's calls but for the sub-issues of the issues a body closes (groups.test.ts) */
const stateCalls = () => gh.calls().split('\n').filter((call) => call && !call.endsWith(' --json labels,subIssues,url')).join('\n');

test("a follow-up of a closed issue names it with 'Follows', asking gh its state only then (digib/wow#357)", () => {
  gh.forget();
  assert.equal(saysWithGh(body), '');
  assert.equal(stateCalls(), '');
  assert.equal(saysWithGh(follows(7)), '');
  assert.match(stateCalls(), /^issue view 7 --json state/);
  assert.match(saysWithGh(follows(8)), /#8 is open: close it with 'Closes #8'/);
  assert.match(saysWithGh(follows(9)), /#9 is a PR: 'Follows' names the closed issue/);
  try {
    writeFileSync(join(gh.dir, 'fail'), 'error connecting to api.github.com\n');
    assert.match(saysWithGh(follows(7)), /Couldn't check that #7 is closed \(gh: error connecting to api\.github\.com\)/);
    // a refusal names the permission it needs, never "try again" (digib/wow#235)
    writeFileSync(join(gh.dir, 'fail'), 'GraphQL: Resource not accessible by integration (repository.issue)\n');
    assert.match(saysWithGh(follows(7)), /gh was refused reading #7 .*issues: read/);
  } finally {
    rmSync(join(gh.dir, 'fail'));
  }
  assert.match(saysWithGh(body.replace('Closes #12', 'Closes #')), /'Closes #<issue>', 'Refs #<issue>' for one of several PRs on an open issue, or 'Follows #<issue>' for a follow-up of a closed one/);
});

test("a PR that's only part of an open issue names it with 'Refs', and 'Part of' is pointed to it (digib/wow#308)", () => {
  const refs = (n: number) => body.replace('Closes #12', `Refs #${n}`);
  gh.forget();
  assert.equal(saysWithGh(refs(8)), '');
  assert.match(gh.calls(), /^issue view 8 --json state/);
  assert.match(saysWithGh(refs(7)), /#7 is closed: 'Refs' names an open issue .*'Follows #7'/);
  assert.match(saysWithGh(refs(9)), /#9 is a PR: 'Refs' names the open issue/);
  try {
    writeFileSync(join(gh.dir, 'fail'), 'error connecting to api.github.com\n');
    assert.match(saysWithGh(refs(8)), /Couldn't check that #8 is open \(gh: error connecting to api\.github\.com\)/);
  } finally {
    rmSync(join(gh.dir, 'fail'));
  }
  writeFileSync(join(gh.dir, 'fail'), 'GraphQL: Could not resolve to an issue or pull request with the number of 99. (repository.issueOrPullRequest)\n');
  try {
    assert.match(saysWithGh(refs(99)), /#99 isn't an issue here: 'Refs' names an open issue/);
  } finally {
    rmSync(join(gh.dir, 'fail'));
  }
  // Closes wins, asking gh no state; a word ending in refs isn't Refs
  gh.forget();
  assert.equal(saysWithGh(body.replace('Closes #12', 'Closes #12\nRefs #7')), '');
  assert.match(saysWithGh(body.replace('Closes #12', 'Saved as prefs #8')), /names no issue/);
  assert.equal(stateCalls(), '');
  gh.forget();
  assert.match(saysWithGh(body.replace('Closes #12', 'Part of #8')), /'Part of #8' closes nothing and isn't checked: write 'Refs #8'/);
  assert.equal(gh.calls(), '');
});

test("a PR's body is refused for a section holding only space, the template's comments or empty list items", () => {
  const testing = (under: string) => body.replace(/## Testing\n[\s\S]*?(?=\n## )/, `## Testing\n${under}`);
  assert.match(says('pr', testing('\n  \n')), /'## Testing' says nothing/);
  assert.match(says('pr', testing('\n<!-- What was run\n     and what was seen. -->\n')), /'## Testing' says nothing/);
  assert.match(says('pr', testing('\n1.\n2)\n-\n* \n')), /'## Testing' says nothing/);
  assert.equal(says('pr', testing('\n<!-- What was run. -->\n- `pnpm run check`, it passed.\n')), '');
  // the last section, up to the body's end
  assert.match(says('pr', body.replace(/## Try it\n[\s\S]*$/, '## Try it\n\n1.\n')), /'## Try it' says nothing/);
  // every section untouched, as the template is
  const untouched = says('pr', template);
  for (const section of ['What changed', 'Testing', 'Try it']) assert.match(untouched, new RegExp(`'## ${section}' says nothing`));
  assert.doesNotMatch(untouched, /'## Review' says nothing/);
});

test("a PR's body is refused for a review its Review doesn't name, or names with nothing after it", () => {
  assert.match(says('pr', template), /\*\*Correctness:\*\*/);
  const line = /^- \*\*Way of working:\*\*.*$/m;
  assert.match(says('pr', body.replace(line, '')), /\*\*Way of working:\*\*/);
  assert.match(says('pr', body.replace(line, '- **Way of working:** <!-- what -->')), /\*\*Way of working:\*\*/);
  // a label below the next section isn't the Review's
  const moved = body.replace(line, '').replace('## Try it', '## Try it\n\n- **Way of working:** nothing');
  assert.match(says('pr', moved), /\*\*Way of working:\*\*/);
  assert.equal(says('pr', body.replace(line, "- **Way of working:** wow's issue and its companion #3")), '');
  // gh was asked only for the sub-issues of the issue the body closes: a body citing another repository's
  // issue is issues' gate's, tested there
  assert.deepEqual([...new Set(offline.calls().trim().split('\n'))], ['issue view 12 --json labels,subIssues,url']);
});

test("a review answered by the indented lines under its label, up to the next label (digib/wow#317)", () => {
  const line = /^- \*\*Simplicity:\*\*.*$/m;
  assert.equal(says('pr', body.replace(line, '- **Simplicity:**\n  - One helper shared, not copied.\n  - A dead branch removed.')), '');
  assert.equal(says('pr', body.replace(line, '- **Simplicity:**\n\n    The helper is shared.')), '');
  // nothing under it but comments, empty items or a line that isn't indented
  assert.match(says('pr', body.replace(line, '- **Simplicity:**\n  <!-- what -->\n  -')), /\*\*Simplicity:\*\*/);
  assert.match(says('pr', body.replace(line, '- **Simplicity:**\nNot indented, so not its answer.')), /\*\*Simplicity:\*\*/);
  // the next label's sub-bullets aren't its answer
  assert.match(says('pr', body.replace(/^- \*\*Consistency:\*\*.*$/m, '- **Consistency:**').replace(line, '- **Simplicity:**\n  - Its own.')), /\*\*Consistency:\*\*/);
});

test("a PR's body opened before the sync renamed wow's review line is accepted with the old label (digib/wow#456)", () => {
  const line = /^- \*\*Way of working:\*\*.*$/m;
  assert.equal(says('pr', body.replace(line, '- **wow:** nothing')), '');
  assert.match(says('pr', body.replace(line, '- **wow:**')), /\*\*Way of working:\*\*/);
});

test("the reviews a project without the template is held to are the template's", () => {
  assert.deepEqual(reviews(join(wow, '.github/pull_request_template.md')), reviews(join(wow, 'no-such-template.md')));
});

test("a PR's body is refused without its Consistency, which says why where it wasn't needed", () => {
  assert.match(says('pr', body.replace(/^- \*\*Consistency:\*\*.*$/m, '')), /\*\*Consistency:\*\*/);
  assert.match(says('pr', body.replace(/^- \*\*Consistency:\*\*.*$/m, '- **Consistency:**')), /\*\*Consistency:\*\*/);
  assert.equal(says('pr', body.replace(/^- \*\*Consistency:\*\*.*$/m, '- **Consistency:** not needed, no page changed.')), '');
});
