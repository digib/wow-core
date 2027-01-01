/**
 * @userStory Story 2: The board shows where each issue is
 * @covers AC.2.2.3 AC.2.2.11 AC.2.2.12 AC.2.2.13 AC.2.2.14
 */
// sprint's plan.ts against a fake gh: the Project's items are pages in the fake's directory, in the
// cards' order, each call logged. The current sprint is the one holding today, so the fixtures' dates
// are made from today.
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, node, scratch, sibling } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  *graphql*) [ -f "${fake}/refused" ] && { cat "${fake}/refused" >&2; exit 1; }
    case "$*" in *after=*) cat "${fake}/page2.json" ;; *) cat "${fake}/page1.json" ;; esac ;;
esac
`);
const fake = gh.dir;
const SCRIPT = '.agents/skills/sprint/plan.ts';
const plan = (...args: string[]) => node(fake, SCRIPT, args, undefined, gh.env);

/** A day some days from today, in local time: from noon, so a change of clocks never moves it */
const day = (offset: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv');
};
const FIELD = { id: 'F_IT', name: 'Sprint' };
const THIS = { title: 'Week 7', startDate: day(-2), duration: 7, field: FIELD };
const NEXT = { title: 'Week 8', startDate: day(5), duration: 7, field: FIELD };
/** The Project's fields of the iteration type, by name; any other field is a plain one */
const ITERATIONS: Record<string, { id: string; name: string }> = { Sprint: FIELD, Quarter: { id: 'F_Q', name: 'Quarter' } };

/** An issue's parent, as GitHub answers it, with its own parent */
interface Parent { n: number; repo?: string; labels?: string[]; parent?: Parent }
const up = (p?: Parent): unknown => p && { number: p.n, repository: { nameWithOwner: p.repo ?? 'example/events' }, labels: { nodes: (p.labels ?? []).map((name) => ({ name })) }, parent: up(p.parent) ?? null };

interface Card {
  parent?: Parent;
  n: number; title?: string; state?: string; reason?: string; repo?: string; assignees?: string[]; labels?: string[];
  priority?: string; select?: boolean; sprint?: typeof THIS; also?: typeof THIS; type?: string; status?: string | null;
}

/** An item as GitHub answers it: the sprint among its field values, named anything (found by its
 * type); Priority as the organisation's issue field, or with select as a Project's own single select; Status
 * Ready unless given, null for none */
const item = ({ parent, n, title = `Issue ${n}`, state = 'OPEN', reason, repo = 'example/events', assignees = [], labels = [], priority, select, sprint, also, type = 'Issue', status = 'Ready' }: Card) => ({
  content: type === 'Issue'
    ? { __typename: 'Issue', number: n, title, state, stateReason: reason ?? (state === 'OPEN' ? null : 'COMPLETED'), repository: { nameWithOwner: repo }, assignees: { nodes: assignees.map((login) => ({ login })) }, labels: { nodes: labels.map((name) => ({ name })) }, parent: up(parent) ?? null }
    : { __typename: type, number: n },
  fieldValues: { nodes: [{ __typename: 'ProjectV2ItemFieldTextValue' }, ...[sprint, also].filter(Boolean).map((it) => ({ __typename: 'ProjectV2ItemFieldIterationValue', ...it }))] },
  status: status ? { __typename: 'ProjectV2ItemFieldSingleSelectValue', name: status } : null,
  priority: !priority ? null : select ? { __typename: 'ProjectV2ItemFieldSingleSelectValue', name: priority } : { __typename: 'ProjectV2ItemIssueFieldValue', issueFieldValue: { name: priority } },
});

const page = (cards: Card[], next?: string, fields = ['Title', 'Status', 'Priority', 'Sprint']) => ({ data: { repositoryOwner: { projectV2: {
  title: 'Events', url: 'https://github.com/orgs/example/projects/3', fields: { nodes: [...fields.map((name) => (ITERATIONS[name] ? { __typename: 'ProjectV2IterationField', ...ITERATIONS[name] } : { __typename: 'ProjectV2Field', id: `F_${name}`, name })), {}] },
  items: { pageInfo: { hasNextPage: Boolean(next), endCursor: next ?? null }, nodes: cards.map(item) },
} } } });

function project(cards: Card[], more: Card[] = [], wowMd = '---\nrepo: example/events\nproject: example/3\ncite-private: on\n---\n', fields?: string[]) {
  gh.forget();
  rmSync(join(fake, 'refused'), { force: true });
  writeFileSync(join(fake, 'WOW.md'), wowMd);
  writeFileSync(join(fake, 'page1.json'), JSON.stringify(page(cards, more.length ? 'CUR1' : undefined, fields)));
  writeFileSync(join(fake, 'page2.json'), JSON.stringify(page(more, undefined, fields)));
}

test('says there is no Project where WOW.md names none, asking GitHub nothing', () => {
  project([], [], '---\nrepo: example/events\n---\n');
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /No Project: WOW\.md names none \(project:\), so the plan is the sprint's issue's checklist/);
  assert.equal(gh.calls(), '');
});

test("refuses a project: line that names no Project, rather than reading it as none", () => {
  project([], [], '---\nproject: <owner>/<number>\n---\n');
  const r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /WOW\.md's project "<owner>\/<number>"/);
});

test("lists the current sprint's open issues by Priority, then the cards' position, and names the next", () => {
  project([
    { n: 5, priority: 'Medium', sprint: THIS },
    { n: 6, priority: 'High', sprint: THIS, assignees: ['ana'] },
    { n: 7, priority: 'Medium', sprint: NEXT },
    { n: 8, sprint: THIS },
    { n: 9, priority: 'High', sprint: THIS, assignees: ['ben'], labels: ['needs: product owner'] },
    { n: 10, priority: 'Urgent', sprint: THIS, state: 'CLOSED' },
    { n: 11, priority: 'High', select: true, sprint: THIS },
    { n: 12, priority: 'Low' },
    { n: 13, type: 'PullRequest', sprint: THIS },
    { n: 14, priority: 'High', sprint: THIS, state: 'CLOSED', reason: 'NOT_PLANNED' },
  ]);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  const lines = r.out.trim().split('\n');
  assert.match(lines[0], new RegExp(`^Week 7 \\(${THIS.startDate} to ${day(4)}\\) of example/3, by Priority, then the cards' position:$`));
  assert.deepEqual(lines.slice(1, 6).map((l) => l.trim()), [
    '#6   High     Issue 6, taken by @ana',
    '#9   High     Issue 9, waiting: needs: product owner',
    '#11  High     Issue 11',
    '#5   Medium   Issue 5',
    '#8   (none)   Issue 8',
  ]);
  assert.match(r.out, /^Closed: #10, #14 \(not planned\)$/m);
  assert.doesNotMatch(r.out, /#13\b/);
  assert.match(r.out, /^Next: #11$/m);
  assert.doesNotMatch(r.out, /#7\b|#12\b/);
  assert.match(gh.calls(), /owner=example/);
  assert.match(gh.calls(), /number=3/);
});

test("reads every page of the Project's items", () => {
  project([{ n: 5, priority: 'Medium', sprint: THIS }], [{ n: 6, priority: 'High', sprint: THIS }]);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /#6 +High[\s\S]*#5 +Medium/);
  assert.match(gh.calls(), /after=CUR1/);
});

test("names another repository's issue by its reference alone, never its title", () => {
  project([{ n: 4, title: 'Something private', repo: 'example/internal', sprint: THIS }, { n: 5, sprint: THIS }]);
  const r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /example\/internal#4/);
  assert.doesNotMatch(r.out, /Something private/);
});

test("names another repository's issue not even by its reference where WOW.md's cite-private is off", () => {
  project([{ n: 4, title: 'Something private', repo: 'example/internal', sprint: THIS }], [], '---\nrepo: example/events\nproject: example/3\n---\n');
  const r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^1\. another repository's issue \(no Priority\)$/m);
  assert.doesNotMatch(r.out, /internal|Something private/);
});

test('refuses a Project whose issues carry two fields of the iteration type, since which is the sprint is unclear', () => {
  const QUARTER = { title: 'Q1', startDate: day(-30), duration: 90, field: { id: 'F_Q', name: 'Quarter' } };
  const both = ['Title', 'Status', 'Priority', 'Sprint', 'Quarter'];
  project([{ n: 5, sprint: THIS, also: QUARTER }], [], undefined, both);
  let r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /more than one field of GitHub's iteration type \(Sprint, Quarter\)/);
  project([{ n: 5, sprint: THIS }, { n: 6, sprint: QUARTER }], [], undefined, both);
  r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /more than one field of GitHub's iteration type/);
});

test("prints the plan's snapshot for the sprint's issue: dated, ordered, each issue's Priority and state", () => {
  project([
    { n: 5, priority: 'Medium', sprint: THIS },
    { n: 6, priority: 'High', sprint: THIS, assignees: ['ana'] },
    { n: 10, priority: 'Urgent', sprint: THIS, state: 'CLOSED' },
    { n: 14, sprint: THIS, state: 'CLOSED', reason: 'NOT_PLANNED' },
  ]);
  const r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, new RegExp(`^\\*\\*The plan at planning, ${day(0)} \\d\\d:\\d\\d \\(UTC[+-]\\d\\d:\\d\\d\\)\\*\\*, from \\[the Project\\]\\(https://github.com/orgs/example/projects/3\\)'s Week 7`, 'm'));
  const list = r.out.split('\n').filter((l) => /^\d+\. /.test(l));
  assert.deepEqual(list, ['1. #10 (`Urgent`, closed)', '2. #6 (`High`)', '3. #5 (`Medium`)', '4. #14 (no Priority, closed as not planned)']);
});

test('takes a sprint by its title, for a planning before its first day', () => {
  project([{ n: 5, sprint: THIS }, { n: 7, priority: 'Medium', sprint: NEXT }]);
  const r = plan('--sprint', 'Week 8');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^Week 8 /);
  assert.match(r.out, /#7 /);
  assert.doesNotMatch(r.out, /#5 /);
});

test('says when no issue is in the sprint, and when none is left to take', () => {
  project([{ n: 7, sprint: NEXT }]);
  let r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /No issue of example\/3 is in the current sprint/);
  project([{ n: 6, sprint: THIS, assignees: ['ana'] }]);
  r = plan();
  assert.match(r.out, /^Next: none open and untaken: the plan is done early \(sprint, Grooming in between\)$/m);
});

test('refuses an unknown argument with its usage', () => {
  project([]);
  const r = plan('--everything');
  assert.equal(r.status, 1);
  assert.match(r.err, /Usage: plan\.ts/);
});

test("says GitHub refused, naming the permission, and never takes it for an empty plan", () => {
  project([]);
  writeFileSync(join(fake, 'refused'), "gh: Your token has not been granted the required scopes to execute this query. The 'projectV2' field requires one of the following scopes: ['read:project']");
  const r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to read example\/3's Project: the token needs read access to Projects/);
  assert.doesNotMatch(r.out, /No issue/);
});

test('says a Project GitHub has no record of is not there', () => {
  project([]);
  writeFileSync(join(fake, 'refused'), 'gh: Could not resolve to a ProjectV2 with the number 3.');
  const r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /example\/3: GitHub has no such Project, or this account can't see it/);
});

test("warns where the Project shows no Priority, its order then the cards' position alone", () => {
  project([{ n: 5, sprint: THIS }, { n: 6, sprint: THIS }], [], undefined, ['Title', 'Status', 'Sprint']);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.err, /example\/3 shows no Priority field, so the order is the cards' position alone/);
  assert.match(r.out, /#5[\s\S]*#6/);
  project([{ n: 5, sprint: THIS }]);
  assert.doesNotMatch(plan().err, /no Priority field/);
});

test('names each open issue of the plan still in Backlog or No Status, with the command that sets it Ready', () => {
  project([
    { n: 5, priority: 'High', sprint: THIS, status: 'Backlog' },
    { n: 6, priority: 'High', sprint: THIS, status: 'In progress', assignees: ['ana'] },
    { n: 7, priority: 'Medium', sprint: THIS, status: null },
    { n: 8, priority: 'Low', sprint: THIS, status: 'backlog' },
    { n: 4, repo: 'example/internal', sprint: THIS, status: 'Backlog' },
    { n: 9, sprint: THIS, status: 'Backlog', state: 'CLOSED' },
    { n: 10, status: 'Backlog' },
  ]);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  const after = r.out.slice(r.out.indexOf('Not Ready'));
  assert.match(after, /^Not Ready on the board, though planned: set each Ready \(sprint, Planning\)$/m);
  assert.match(after, /^ {2}#5 +Backlog +node \.wow\/scripts\/status\.ts 5 Ready$/m);
  assert.match(after, /^ {2}#7 +no Status +node \.wow\/scripts\/status\.ts 7 Ready$/m);
  assert.match(after, /^ {2}#8 +backlog +node \.wow\/scripts\/status\.ts 8 Ready$/m);
  assert.match(after, /^ {2}example\/internal#4 +Backlog +node \.wow\/scripts\/status\.ts --repo example\/internal 4 Ready$/m);
  assert.doesNotMatch(after, /#6\b|#9\b|#10\b/);
  project([{ n: 5, sprint: THIS }, { n: 6, sprint: THIS, status: 'In review' }]);
  assert.doesNotMatch(plan().out, /Not Ready/);
  project([{ n: 5, sprint: THIS, status: 'Backlog' }]);
  assert.doesNotMatch(plan('--snapshot').out, /Not Ready|status\.ts/);
});

test("names another repository's issue left in Backlog without its reference where cite-private is off", () => {
  project([{ n: 4, title: 'Something private', repo: 'example/internal', sprint: THIS, status: 'Backlog' }], [], '---\nrepo: example/events\nproject: example/3\n---\n');
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^ {2}another repository's issue +Backlog +set it Ready from its own repository$/m);
  assert.doesNotMatch(r.out, /internal|Something private/);
});

/** A sibling clone, example/infra, whose WOW.md names the Project given; the project's WOW.md lists it by
 * its path, with cite-private off */
function withSibling(project = 'example/3', more = ''): string {
  const dir = join(scratch(), 'infra');
  sibling(dir, 'git@github.com:example/infra.git', { 'WOW.md': `---\nrepo: example/infra\nproject: ${project}\n---\n` });
  return `---\nrepo: example/events\nproject: example/3\nrepos:\n  example/infra: ${dir}\n${more}---\n`;
}

// @covers AC.17.1.4
test("names a repository's issues as its own where its WOW.md names the same Project, by owner/name#n, title and fix command, even with cite-private off", () => {
  project([
    { n: 5, priority: 'High', sprint: THIS },
    { n: 4, title: 'Servers moved', repo: 'example/infra', priority: 'Medium', sprint: THIS, status: 'Backlog' },
    { n: 6, title: 'Something private', repo: 'example/internal', priority: 'Low', sprint: THIS },
  ], [], withSibling());
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^ {2}example\/infra#4 +Medium +Servers moved$/m);
  assert.match(r.out, /^ {2}example\/infra#4 +Backlog +node \.wow\/scripts\/status\.ts --repo example\/infra 4 Ready$/m);
  assert.match(r.out, /^ {2}another repository's issue +Low *$/m);
  assert.doesNotMatch(r.out, /internal|Something private/);
  const snapshot = plan('--snapshot');
  assert.match(snapshot.out, /^2\. example\/infra#4 \(`Medium`\)$/m);
  assert.match(snapshot.out, /^3\. another repository's issue \(`Low`\)$/m);
});

// @covers AC.17.1.4
test("a listed repository on another Project stays another repository's issue", () => {
  project([{ n: 4, title: 'Servers moved', repo: 'example/infra', sprint: THIS }], [], withSibling('example/9'));
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^ {2}another repository's issue/m);
  assert.doesNotMatch(r.out, /Servers moved/);
});

// @covers AC.17.1.1
test("a listed clone that can't be read fails the plan, named, since whether it's on the Project can't be told", () => {
  project([{ n: 5, sprint: THIS }], [], '---\nrepo: example/events\nproject: example/3\nrepos:\n  example/infra: /nowhere/infra\n---\n');
  const r = plan();
  assert.equal(r.status, 1);
  assert.match(r.err, /^example\/infra: can't be read, no clone at \/nowhere\/infra/m);
});

test('AC.2.2.11: refuses --iteration, naming --sprint, the flag that replaced it', () => {
  project([]);
  const r = plan('--iteration', 'Week 8');
  assert.equal(r.status, 1);
  assert.match(r.err, /^--iteration is now --sprint, as the Project's field is named Sprint\.\nUsage: plan\.ts \[--snapshot\] \[--sprint <title>\]/);
  assert.equal(gh.calls(), '');
});

test("AC.2.2.12: a field of another name is read by its type, and said with the flag that renames it", () => {
  const quarter = { ...THIS, field: ITERATIONS.Quarter };
  project([{ n: 12, sprint: quarter, priority: 'High' }], [], undefined, ['Title', 'Status', 'Priority', 'Quarter']);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /#12/);
  assert.match(r.err, /^example\/3's sprints are in a field named "Quarter", not "Sprint": wow's views filter by sprint:, so they aren't made or compared until it's renamed, once for the Project, with setup-github\.ts's --rename-sprint-field \(adoption, github\.md\)\.$/m);
  // Named Sprint, in any case, nothing is said
  project([{ n: 12, sprint: THIS, priority: 'High' }]);
  assert.doesNotMatch(plan().err, /field named/);
});

test('AC.2.2.13: names the epic each issue serves, the nearest ancestor labelled epic, in the plan and its snapshot', () => {
  const EPIC = { n: 40, labels: ['epic'] };
  project([
    { n: 5, priority: 'High', sprint: THIS, parent: EPIC },
    { n: 6, priority: 'High', sprint: THIS, parent: { n: 41, labels: ['epic'], parent: EPIC } },
    { n: 7, priority: 'Medium', sprint: THIS, parent: { n: 42, parent: EPIC } },
    { n: 8, priority: 'Medium', sprint: THIS },
    { n: 9, priority: 'Low', sprint: THIS, parent: { n: 43 } },
  ]);
  let r = plan();
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.out.trim().split('\n').slice(1, 6).map((l) => l.trim()), [
    '#5  High     Issue 5, epic #40',
    '#6  High     Issue 6, epic #41',
    '#7  Medium   Issue 7, epic #40',
    '#8  Medium   Issue 8',
    '#9  Low      Issue 9',
  ]);
  r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.out.split('\n').filter((l) => /^\d+\. /.test(l)), [
    '1. #5 (`High`, epic #40)', '2. #6 (`High`, epic #41)', '3. #7 (`Medium`, epic #40)', '4. #8 (`Medium`)', '5. #9 (`Low`)',
  ]);
  assert.match(gh.calls(), /parent\{number repository\{nameWithOwner\} labels/);
});

test("AC.2.2.13: names another repository's epic as it names that repository's issues", () => {
  const theirs = { n: 40, repo: 'example/internal', labels: ['epic'] };
  project([{ n: 5, sprint: THIS, parent: theirs }]);
  let r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^1\. #5 \(no Priority, epic example\/internal#40\)$/m);
  project([{ n: 5, sprint: THIS, parent: theirs }], [], '---\nrepo: example/events\nproject: example/3\n---\n');
  r = plan('--snapshot');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^1\. #5 \(no Priority, epic in another repository\)$/m);
  assert.doesNotMatch(r.out, /internal/);
});

test("AC.2.2.14: names each open issue in the sprint whose parent is a group, with the command that takes it out", () => {
  project([
    { n: 4, priority: 'High', sprint: THIS, parent: { n: 40, labels: ['epic'] } },
    { n: 5, priority: 'High', sprint: THIS, parent: { n: 4, parent: { n: 40, labels: ['epic'] } } },
    { n: 6, priority: 'High', sprint: THIS, parent: { n: 4 }, state: 'CLOSED' },
    { n: 7, priority: 'High', sprint: THIS, parent: { n: 40, labels: ['epic'] } },
    { n: 8, priority: 'High', sprint: THIS, repo: 'example/internal', parent: { n: 3, repo: 'example/internal' } },
  ]);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  const at = r.out.indexOf("In the sprint though its parent isn't labelled epic");
  assert.ok(at > 0, r.out);
  const lines = r.out.slice(at).split('\n').slice(1).filter((l) => /^ {2}\S/.test(l)).map((l) => l.trim().replace(/ +/g, ' '));
  assert.deepEqual(lines, [
    '#5 of #4 node .wow/scripts/status.ts 5 Backlog --no-sprint',
    'example/internal#8 of example/internal#3 node .wow/scripts/status.ts --repo example/internal 8 Backlog --no-sprint',
  ]);
  assert.match(r.out.slice(at, r.out.indexOf('\n', at)), /worked as one issue \(sprint, preparing\.md\)/);
});

test("AC.2.2.14: a group's member is only named to take out: never to set Ready, nor as the next to take", () => {
  project([
    { n: 5, priority: 'High', sprint: THIS, status: 'Backlog', parent: { n: 4 } },
    { n: 6, priority: 'Medium', sprint: THIS, parent: { n: 4 } },
    { n: 7, priority: 'Low', sprint: THIS, parent: { n: 40, labels: ['Epic'] } },
  ]);
  const r = plan();
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(r.out, /status\.ts 5 Ready/);
  assert.match(r.out, /status\.ts 5 Backlog --no-sprint/);
  assert.match(r.out, /^Next: #7$/m);
  assert.match(r.out, /#7 +Low +Issue 7, epic #40/);
  assert.match(r.out, /its parent isn't labelled epic: a group, worked as one issue \(sprint, preparing\.md\), so take each out, or an epic missing its label, so label it/);
});
