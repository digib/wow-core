/**
 * @userStory Story 17: A session finds the sprint in every repository on its Project
 */
// sprint's sprint-issue.ts against a fake gh, in a made-up project with a sibling beside it on the same
// Project: the Project's sprints from one file, each repository's open sprint's issues from its own.
// The current sprint is the one holding today, so the fixtures' dates are made from today.
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, git, node, scratch, sibling } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  *graphql*) [ -f "${fake}/project-refused" ] && { cat "${fake}/project-refused" >&2; exit 1; }
    cat "${fake}/project.json" ;;
  *"issue list"*) repo=$(printf '%s' "$*" | sed 's/.*-R \\([^ ]*\\).*/\\1/' | tr / -)
    [ -f "${fake}/refused-$repo" ] && { cat "${fake}/refused-$repo" >&2; exit 1; }
    cat "${fake}/issues-$repo.json" 2>/dev/null || echo '[]' ;;
esac
`);
const fake = gh.dir;

/** A day some days from today, in local time: from noon, so a change of clocks never moves it */
const day = (offset: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv');
};
const WEEK_53 = { title: 'Week 53', startDate: day(-9), duration: 7 };
const WEEK_1 = { title: 'Week 1', startDate: day(-2), duration: 7 };
const WEEK_2 = { title: 'Week 2', startDate: day(5), duration: 7 };
const WEEK_12 = { title: 'Week 12', startDate: day(-300), duration: 7 };

const front = (lines: string[]) => ['---', ...lines, '---', '', '# How it works', ''].join('\n');

/** The made-up project, example/events, with example/infra beside it on the same Project, and the
 * Project's sprints, current and completed */
function setup(wowLines = ['repo: example/events', 'project: example/3', 'repos:', '  example/infra:'],
  iterations = [WEEK_1, WEEK_2], completed = [WEEK_53, WEEK_12]): string {
  const root = scratch();
  const p = join(root, 'events');
  mkdirSync(p);
  git(p, 'init', '-q');
  writeFileSync(join(p, 'WOW.md'), front(wowLines));
  sibling(join(root, 'infra'), 'git@github.com:example/infra.git', { 'WOW.md': front(['repo: example/infra', 'project: example/3', 'repos:', '  example/events:']) });
  gh.forget();
  for (const f of ['project-refused', 'refused-example-events', 'refused-example-infra', 'issues-example-events.json', 'issues-example-infra.json']) rmSync(join(fake, f), { force: true });
  writeFileSync(join(fake, 'project.json'), JSON.stringify({ data: { repositoryOwner: { projectV2: { url: 'https://github.com/orgs/example/projects/3', fields: { nodes: [
    { __typename: 'ProjectV2Field', id: 'F_T', name: 'Title' },
    { __typename: 'ProjectV2IterationField', id: 'F_IT', name: 'Sprint', configuration: { iterations, completedIterations: completed } },
  ] } } } } }));
  return p;
}

/** A sprint's issue's body as the form renders it, its Review and Retro as given */
const body = (review: string, retro: string) =>
  ['### Last sprint', '', 'Week 52: six closed.', '', "### This sprint's plan", '', 'This sprint on the board: <link>', '',
    '### Review', '', review, '', '### Retro', '', retro, ''].join('\n');
const FILLED = body('Each closed issue shown and accepted; #30 opened for what was missing.',
  '- [ ] Rules said twice, before the retro: 4 pairs, each decided, at abc1234\n\nHelped: small PRs. Action: #31 (@ana).');

/** A repository's open sprint's issues, as gh issue list gives them, each written up unless a body is given */
const issues = (repo: string, list: { number: number; title: string; createdAt?: string; body?: string }[]) =>
  writeFileSync(join(fake, `issues-${repo.replace('/', '-')}.json`), JSON.stringify(list.map((i) => ({ createdAt: '2026-01-01T00:00:00Z', body: FILLED, ...i }))));
const find = (p: string) => node(p, '.agents/skills/sprint/sprint-issue.ts', [], undefined, gh.env);

// @covers AC.17.1.2
test("the sprint's issue is the one of the sprint holding today, in any repository on the Project; a later one is being prepared, an earlier one to close", () => {
  const p = setup();
  issues('example/events', [{ number: 13, title: 'Week 2: planning, review and retro' }, { number: 11, title: 'Week 53: planning, review and retro' }]);
  issues('example/infra', [{ number: 4, title: 'Week 1: planning, review and retro' }, { number: 2, title: 'Week 12: planning, review and retro' }]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^The sprint's issue: example\/infra#4 Week 1: planning, review and retro$/m);
  assert.match(r.out, /^Being prepared: #13 Week 2: planning, review and retro$/m);
  assert.match(r.out, new RegExp(`^To close, Week 53 ended ${day(-3)}: #11 Week 53: planning, review and retro$`, 'm'));
  assert.match(r.out, /^To close, Week 12 ended .*: example\/infra#2 Week 12: planning, review and retro$/m, 'Week 12 read as Week 1');
  assert.match(gh.calls(), /issue list -R example\/events --label sprint --state open/);
  assert.match(gh.calls(), /issue list -R example\/infra --label sprint --state open/);
});

// @covers AC.17.1.2
test('says when no open issue is the current sprint\'s, and when no sprint holds today', () => {
  const p = setup();
  issues('example/events', [{ number: 13, title: 'Week 2: planning, review and retro' }]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^No open sprint's issue for Week 1 in example\/events, example\/infra: open one from the form \(sprint, The sprint's issue\)$/m);
  assert.match(r.out, /^Being prepared: #13/m);
  const q = setup(undefined, [WEEK_2], [WEEK_53]);
  const none = find(q);
  assert.equal(none.status, 0, none.err);
  assert.match(none.out, /^No sprint of example\/3 holds today: the planning gives it one \(sprint, Planning\)$/m);
});

// @covers AC.17.1.3
test('two open issues of one sprint are refused, and so is a title that starts with no sprint\'s', () => {
  const p = setup();
  issues('example/events', [{ number: 12, title: 'Week 1: planning, review and retro' }]);
  issues('example/infra', [{ number: 4, title: 'Week 1: planning, review and retro' }, { number: 5, title: 'Sprint planning' }]);
  const r = find(p);
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.out, /^The sprint's issue/m);
  assert.match(r.err, /^Two open sprint's issues for Week 1: #12, example\/infra#4: close the one that isn't the sprint's$/m);
  assert.match(r.err, /^example\/infra#5 "Sprint planning": its title starts with no sprint's of example\/3: retitle it as WOW\.md's sprint: issue: says \(sprint, The sprint's issue\)$/m);
});

// @covers AC.17.1.3
test("where WOW.md names no Project, the sprint's issue is this repository's newest open one, the Project not asked", () => {
  const p = setup(['repo: example/events']);
  issues('example/events', [
    { number: 11, title: 'Week 53: planning, review and retro', createdAt: '2026-12-20T00:00:00Z' },
    { number: 12, title: 'Week 1: planning, review and retro', createdAt: '2026-12-27T00:00:00Z' },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, "The sprint's issue: #12 Week 1: planning, review and retro\nAlso open: #11 Week 53: planning, review and retro\n");
  assert.doesNotMatch(gh.calls(), /graphql|example\/infra/);
});

// @covers AC.17.1.5
test("a repository GitHub refuses is said with the permission it needs, one it doesn't find as absent or not visible, and neither as one with no sprint's issue", () => {
  const p = setup();
  issues('example/events', [{ number: 12, title: 'Week 1: planning, review and retro' }]);
  writeFileSync(join(fake, 'refused-example-infra'), 'HTTP 403: Resource not accessible by personal access token');
  const r = find(p);
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.out, /^The sprint's issue|^No open/m);
  assert.match(r.err, /^GitHub refused to read example\/infra's issues: the token needs Issues: Read on it\.$/m);
  rmSync(join(fake, 'refused-example-infra'));
  writeFileSync(join(fake, 'refused-example-infra'), "GraphQL: Could not resolve to a Repository with the name 'example/infra'. (repository)");
  const gone = find(p);
  assert.equal(gone.status, 1);
  assert.doesNotMatch(gone.out, /^The sprint's issue|^No open/m);
  assert.match(gone.err, /^example\/infra: GitHub doesn't find it: it's absent, or not visible to this account \(a private repository answers so to an account that can't read it\)\.$/m);
});

// @covers AC.17.1.1 AC.17.1.5
test("a listed clone that can't be read fails it, named, before GitHub is asked for any sprint's issue; a Project GitHub refuses names the permission", () => {
  const p = setup(['repo: example/events', 'project: example/3', 'repos:', '  example/infra:', '  example/docs:']);
  const r = find(p);
  assert.equal(r.status, 1);
  assert.match(r.err, /^example\/docs: can't be read, no clone at \.\.\/docs/m);
  assert.doesNotMatch(gh.calls(), /issue list/);
  const q = setup();
  writeFileSync(join(fake, 'project-refused'), 'HTTP 403: Resource not accessible by personal access token (INSUFFICIENT_SCOPES)');
  const refused = find(q);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /GitHub refused to read example\/3's Project: the token needs read access to Projects/);
});

// @covers AC.17.1.2
test("of two sprints with one title, a year apart, a title is the latest's, whatever order GitHub lists them in", () => {
  const p = setup(undefined, [WEEK_2], [{ title: 'Week 1', startDate: day(-366), duration: 7 }, WEEK_1, WEEK_53]);
  issues('example/events', [{ number: 12, title: 'Week 1: planning, review and retro' }]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^The sprint's issue: #12 Week 1: planning, review and retro$/m);
  assert.doesNotMatch(r.out, /To close/);
});

// @covers AC.26.2.1 AC.26.2.4
test("an ended sprint's issue is said to close with its empty Review or Retro named: a bare heading, _No response_, or only the form's unticked line", () => {
  const p = setup();
  issues('example/events', [
    { number: 12, title: 'Week 1: planning, review and retro' },
    { number: 11, title: 'Week 53: planning, review and retro', body: body('', '- [ ] Rules said twice, before the retro (`skills:overlap --since` the last sprint\'s commit): pairs found, each decided, the commit it ran at') },
  ]);
  issues('example/infra', [{ number: 2, title: 'Week 12: planning, review and retro', body: body('_No response_', 'Helped: pairing.') }]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, new RegExp(`^To close, Week 53 ended ${day(-3)}: #11 Week 53: planning, review and retro; its Review and Retro are empty, written before it closes \\(sprint, The sprint's issue\\)$`, 'm'));
  assert.match(r.out, /^To close, Week 12 ended .*: example\/infra#2 Week 12: planning, review and retro; its Review is empty, written before it closes \(sprint, The sprint's issue\)$/m);
  assert.match(gh.calls(), /issue list -R example\/events --label sprint --state open --limit 100 --json number,title,createdAt,body/);
  assert.equal(gh.calls().match(/issue list/g)?.length, 2, 'one call for each repository');
});

// @covers AC.26.2.1
test("a Retro written only as unticked actions is written; the form's line wrapped over two lines is still empty", () => {
  const p = setup();
  issues('example/events', [
    { number: 12, title: 'Week 1: planning, review and retro' },
    { number: 11, title: 'Week 53: planning, review and retro', body: body('Shown.', '- [ ] #31 the hook refuses a commit with no issue (@ana)') },
    { number: 10, title: 'Week 12: planning, review and retro', body: body('Shown.', "- [ ] Rules said twice, before the retro (`skills:overlap --since` the last\n  sprint's commit): pairs found, each decided, the commit it ran at") },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^To close, Week 53 ended .*: #11 Week 53: planning, review and retro$/m);
  assert.match(r.out, /^To close, Week 12 ended .*: #10 Week 12: planning, review and retro; its Retro is empty/m);
});

// @covers AC.26.2.1
test("a `### ` heading of a section's own text stays in it, and a heading quoted earlier isn't taken for the form's", () => {
  const p = setup();
  issues('example/events', [
    { number: 12, title: 'Week 1: planning, review and retro' },
    { number: 11, title: 'Week 53: planning, review and retro', body: body('### Shown\n\nThe event search, accepted.', 'Helped: pairing.') },
    { number: 10, title: 'Week 12: planning, review and retro', body: '```\n### Review\n\nquoted\n```\n\n' + body('', 'Helped: pairing.') },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^To close, Week 53 ended .*: #11 Week 53: planning, review and retro$/m);
  assert.match(r.out, /^To close, Week 12 ended .*: #10 Week 12: planning, review and retro; its Review is empty/m);
});

// @covers AC.26.2.1
test("while the next sprint's issue is open, the current one's empty Review or Retro is said once, on the next one's line: its planning waits for them", () => {
  const p = setup(undefined, [WEEK_1, WEEK_2, { title: 'Week 3', startDate: day(12), duration: 7 }]);
  issues('example/events', [
    { number: 12, title: 'Week 1: planning, review and retro', body: body('Shown and accepted.', '') },
    { number: 13, title: 'Week 2: planning, review and retro' },
    { number: 14, title: 'Week 3: planning, review and retro' },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^The sprint's issue: #12 Week 1: planning, review and retro$/m);
  assert.match(r.out, /^Being prepared: #13 Week 2: planning, review and retro; Week 1's #12 has its Retro empty: Week 2's planning comes after it \(sprint, preparing\.md, step 1\)$/m);
  assert.match(r.out, /^Being prepared: #14 Week 3: planning, review and retro$/m);
  issues('example/events', [{ number: 12, title: 'Week 1: planning, review and retro', body: body('', '') }]);
  const alone = find(p);
  assert.equal(alone.status, 0, alone.err);
  assert.equal(alone.out, "The sprint's issue: #12 Week 1: planning, review and retro\n", 'nothing said while nothing is being prepared');
});

// @covers AC.26.2.2
test('a meeting WOW.md drops is never called empty', () => {
  const p = setup(['repo: example/events', 'project: example/3', 'sprint:', '  review: none', 'repos:', '  example/infra:']);
  issues('example/events', [
    { number: 12, title: 'Week 1: planning, review and retro' },
    { number: 11, title: 'Week 53: planning, review and retro', body: body('', 'Helped: pairing.') },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, new RegExp(`^To close, Week 53 ended ${day(-3)}: #11 Week 53: planning, review and retro$`, 'm'));
});

// @covers AC.26.2.3
test("where WOW.md names no Project, an older open sprint's issue is said to be open too, with its empty sections", () => {
  const p = setup(['repo: example/events']);
  issues('example/events', [
    { number: 11, title: 'Week 53: planning, review and retro', createdAt: '2026-12-20T00:00:00Z', body: body('Shown.', '_No response_') },
    { number: 12, title: 'Week 1: planning, review and retro', createdAt: '2026-12-27T00:00:00Z' },
  ]);
  const r = find(p);
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, "The sprint's issue: #12 Week 1: planning, review and retro\n"
    + "Also open: #11 Week 53: planning, review and retro; its Retro is empty, written before it closes (sprint, The sprint's issue)\n");
  assert.doesNotMatch(gh.calls(), /graphql|example\/infra/);
});
