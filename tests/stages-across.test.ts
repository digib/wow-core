/**
 * @userStory Story 20: A stage is read across the repositories on one Project
 */
// .wow/scripts/milestones.ts against a fake gh, in a made-up project, example/events, with example/infra
// beside it on the same Project: each repository's milestones from its own file, as GitHub's REST API
// gives them. The skills' words are read from the files they're in.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, git, node, scratch, sibling, wow } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  *milestones*) repo=$(printf '%s' "$*" | sed 's/.*repos\\/\\([^/]*\\)\\/\\([^/]*\\)\\/milestones.*/\\1-\\2/')
    [ -f "${fake}/refused-$repo" ] && { cat "${fake}/refused-$repo" >&2; exit 1; }
    cat "${fake}/milestones-$repo.json" 2>/dev/null || true ;;
esac
`);
const fake = gh.dir;

const front = (lines: string[]) => ['---', ...lines, '---', '', '# How it works', ''].join('\n');

interface Milestone { title: string; state?: 'open' | 'closed'; open_issues?: number; closed_issues?: number; description?: string | null; due_on?: string | null }

/** The made-up project, example/events, with example/infra beside it on the same Project */
function setup(wowLines = ['repo: example/events', 'project: example/3', 'repos:', '  example/infra:']): string {
  const root = scratch();
  const p = join(root, 'events');
  mkdirSync(p);
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), front(wowLines));
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'project: example/3', 'repos:', '  example/events:']) });
  gh.forget();
  for (const f of ['refused-example-events', 'refused-example-infra', 'milestones-example-events.json', 'milestones-example-infra.json']) rmSync(join(fake, f), { force: true });
  return p;
}

/** A repository's milestones, as gh api --jq '.[] | @json' gives GitHub's REST API's: one a line */
const milestones = (repo: string, list: Milestone[]) => writeFileSync(join(fake, `milestones-${repo.replace('/', '-')}.json`),
  list.map((m) => `${JSON.stringify({ state: 'open', open_issues: 0, closed_issues: 0, description: 'Beta is open to the first organisers.', due_on: null, ...m })}\n`).join(''));
const read = (p: string) => node(p, '.wow/scripts/milestones.ts', [], undefined, gh.env);
const flat = (text: string) => text.replace(/\s+/g, ' ');
const skill = (path: string) => flat(readFileSync(join(wow, '.agents/skills', path), 'utf8'));

// @covers AC.20.1.1
test("each title's counts are read in every repository on the Project and summed, with GitHub's search across them", () => {
  const p = setup();
  milestones('example/events', [{ title: 'Beta', open_issues: 10, closed_issues: 25 }]);
  milestones('example/infra', [{ title: 'Beta', open_issues: 2, closed_issues: 5 }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Beta: 12 open and 30 closed \(example\/events 10 and 25; example\/infra 2 and 5\)$/m);
  const q = encodeURIComponent('milestone:"Beta" repo:example/events repo:example/infra');
  assert.ok(r.out.includes(`  On GitHub: https://github.com/search?type=issues&q=${q}\n`), r.out);
  assert.match(r.out, /^Nothing differs between the repositories on the Project\.$/m);
  assert.match(gh.calls(), /api --paginate repos\/example\/events\/milestones\?state=all&per_page=100 --jq \.\[\] \| @json/);
  assert.match(gh.calls(), /api --paginate repos\/example\/infra\/milestones\?state=all&per_page=100/);
});

// @covers AC.20.1.1
test("where WOW.md names no Project, this repository's milestones alone are read, and nothing is compared", () => {
  const p = setup(['repo: example/events']);
  milestones('example/events', [{ title: 'Beta', open_issues: 3, closed_issues: 1 }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Beta: 3 open and 1 closed \(example\/events 3 and 1\)$/m);
  assert.doesNotMatch(gh.calls(), /example\/infra/);
  assert.doesNotMatch(r.out, /differs/);
});

// @covers AC.20.1.1
test('grooming and the review read the stage across the repositories from the command', () => {
  assert.match(skill('sprint/preparing.md'), /node \.wow\/scripts\/milestones\.ts/);
  const review = skill('sprint/SKILL.md').match(/## The review.*?(?=## )/)?.[0] ?? '';
  assert.match(review, /node \.wow\/scripts\/milestones\.ts/);
});

// @covers AC.20.1.2
test('a title is matched exactly: one missing from a repository on the Project, or written there in other letter case, is named', () => {
  const p = setup();
  milestones('example/events', [{ title: 'Beta' }, { title: 'Launch' }]);
  milestones('example/infra', [{ title: 'beta' }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^example\/infra has no milestone "Launch": every repository on the Project carries every open stage \(issues, Milestone\)$/m);
  assert.match(r.out, /^"beta" in example\/infra, "Beta" in example\/events: write the title as one$/m);
  assert.doesNotMatch(r.out, /has no milestone "Beta"/);
});

// @covers AC.20.1.2
test('a stage closed in every repository is history: neither shown nor named, though a repository lacks it', () => {
  const p = setup();
  milestones('example/events', [{ title: 'Alpha', state: 'closed', description: 'Alpha.' }]);
  milestones('example/infra', []);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(r.out, /Alpha/);
  assert.match(r.out, /^No open milestones in example\/events, example\/infra\.$/m);
});

// @covers AC.20.1.1
test("open stages come first by the earliest due date of their open milestones, a closed copy's date not counted", () => {
  const p = setup();
  milestones('example/events', [{ title: 'Launch', due_on: '2027-06-01T00:00:00Z' }, { title: 'Beta', due_on: '2027-03-01T00:00:00Z' }]);
  milestones('example/infra', [{ title: 'Launch', state: 'closed', due_on: '2027-01-01T00:00:00Z' }, { title: 'Beta', due_on: '2027-03-01T00:00:00Z' }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Beta: [\s\S]*^Launch: /m);
});

// @covers AC.20.1.3
test('a title open in one repository and closed in another is named, and the stage is open until it is closed in every one', () => {
  const p = setup();
  milestones('example/events', [{ title: 'Beta', open_issues: 1 }]);
  milestones('example/infra', [{ title: 'Beta', state: 'closed', closed_issues: 4 }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Beta: 1 open and 4 closed/m);
  assert.match(r.out, /^"Beta" is closed in example\/infra, open in example\/events: the stage is open until it's closed in every one$/m);
});

// @covers AC.20.1.4
test('a description or a due date that differs between the repositories is named', () => {
  const p = setup();
  milestones('example/events', [{ title: 'Beta', due_on: '2027-03-01T08:00:00Z' }]);
  milestones('example/infra', [{ title: 'Beta', description: 'Servers for Beta.', due_on: null }]);
  const r = read(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^"Beta"'s description differs between example\/events and example\/infra: each is a copy of the goal the sponsor agreed \(sprint, A milestone's end\)$/m);
  assert.match(r.out, /^"Beta"'s due date differs: 2027-03-01 in example\/events, none in example\/infra$/m);
});

// @covers AC.20.1.5
test("a listed clone that can't be read fails it, named, before GitHub is asked", () => {
  const p = setup(['repo: example/events', 'project: example/3', 'repos:', '  example/infra:', '  example/docs:']);
  const r = read(p);
  assert.equal(r.status, 1);
  assert.match(r.err, /^example\/docs: can't be read, no clone at \.\.\/docs/m);
  assert.doesNotMatch(gh.calls(), /milestones/);
});

// @covers AC.20.1.5
test("a repository GitHub refuses is said with the permission it needs, one it doesn't find as absent or not visible, and neither counted", () => {
  const p = setup();
  milestones('example/events', [{ title: 'Beta', open_issues: 1 }]);
  writeFileSync(join(fake, 'refused-example-infra'), 'gh: Resource not accessible by personal access token (HTTP 403)');
  const r = read(p);
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.out, /^Beta:/m);
  assert.match(r.err, /^GitHub refused to read example\/infra's milestones: the token needs Issues: Read on it\.$/m);
  writeFileSync(join(fake, 'refused-example-infra'), 'gh: Not Found (HTTP 404)');
  const gone = read(p);
  assert.equal(gone.status, 1);
  assert.doesNotMatch(gone.out, /^Beta:/m);
  assert.match(gone.err, /^example\/infra: GitHub doesn't find it: it's absent, or not visible to this account \(a private repository answers so to an account that can't read it\)\.$/m);
  writeFileSync(join(fake, 'refused-example-infra'), 'gh: Bad credentials (HTTP 401)');
  const out = read(p);
  assert.equal(out.status, 1);
  assert.match(out.err, /^GitHub didn't take gh's sign-in reading example\/infra's milestones: gh auth login, or gh auth refresh\.$/m);
});

// @covers AC.20.2.1
test("issues' Milestone: every repository on the Project carries every open stage, a copy of the agreed goal, compared, never made; a milestone's end closes it in each", () => {
  const rule = flat(readFileSync(join(wow, '.agents/skills/issues/SKILL.md'), 'utf8').match(/^- \*\*Milestone:\*\*[\s\S]*?(?=^- \*\*|^#)/m)?.[0] ?? '');
  assert.match(rule, /every repository on the Project carries every open stage's milestone, empty included/);
  assert.match(rule, /a copy of the goal the sponsor agreed/);
  assert.match(rule, /milestones\.ts/);
  assert.match(rule, /never makes one/);
  const end = skill('sprint/SKILL.md').match(/\*\*A milestone's end:\*\*.*?(?=- \*\*Monthly)/)?.[0] ?? '';
  assert.match(end, /closed in each repository on the Project/);
});

// @covers AC.20.2.2
test("repos.md: a repository serving several products names no one product's project:, left out of the comparison, its issues still added to each Project", () => {
  const doc = skill('adoption/repos.md');
  assert.match(doc, /A repository serving several products.*names no one product's `project:`/);
  assert.match(doc, /left out of .*milestones/);
  assert.match(doc, /its issues can still be added to each product's Project/);
});
