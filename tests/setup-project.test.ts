/**
 * @userStory Story 2: The board shows where each issue is
 * @covers AC.2.1.7
 * @userStory Story 8: The Project is set up by API
 * @covers AC.8.1.1 AC.8.1.2 AC.8.1.3 AC.8.1.4 AC.8.1.5 AC.8.1.6 AC.8.1.7 AC.8.1.8 AC.8.1.9 AC.8.1.10
 * @covers AC.8.1.11 AC.8.1.12 AC.8.1.13
 */
// setup-github.ts's Project: what it reads of it in one GraphQL query, the views it makes (REST's
// views endpoint, the only one that sets a view's grouping, columns and sort), the ones it compares and
// never changes, Status's options made with each option's id kept, the organisation's Priority added,
// and the workflows read, against a fake gh. What GitHub's APIs make was tried on a Project (#141).
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { bySprint, VIEWS } from '../.wow/scripts/project.ts';
import { readProject, renameStep, staleFilters, statusOptions, viewSteps, workflowLines } from '../scripts/setup-github.ts';
import { fakeGh, node, wow } from './helpers.ts';

// A Project's answer as GitHub's GraphQL gives it
const LAYOUTS = { table: 'TABLE_LAYOUT', board: 'BOARD_LAYOUT', roadmap: 'ROADMAP_LAYOUT' } as const;
const names = (list: string[] = []) => ({ nodes: list.map((name) => ({ name })) });
type RawView = { name: string; layout: keyof typeof LAYOUTS; filter?: string | null; groupBy?: string; columns?: string; sort?: [string, string][] };
const view = ({ name, layout, filter = null, groupBy, columns, sort = [] }: RawView) => ({
  name, layout: LAYOUTS[layout], filter,
  groupByFields: names(groupBy ? [groupBy] : []), verticalGroupByFields: names(columns ? [columns] : []),
  sortByFields: { nodes: sort.map(([field, direction]) => ({ direction, field: { name: field } })) },
});
const option = (id: string, name: string) => ({ id, name, color: 'GRAY', description: '' });
const WOW_OPTIONS = [option('a1', 'Backlog'), option('a2', 'Ready'), option('a3', 'In progress'), option('a4', 'In review'), option('a5', 'Done')];
const DEFAULT_OPTIONS = [option('f75ad846', 'Todo'), option('47fc9ee4', 'In Progress'), option('98236657', 'Done')];
const field = (databaseId: number, name: string, dataType: string, extra = {}) => ({ id: `F_${databaseId}`, databaseId, name, dataType, ...extra });
const NEW_FIELDS = [
  field(1, 'Title', 'TITLE'), field(2, 'Assignees', 'ASSIGNEES'),
  field(3, 'Status', 'SINGLE_SELECT', { options: DEFAULT_OPTIONS }), field(4, 'Labels', 'LABELS'),
  field(5, 'Linked pull requests', 'LINKED_PULL_REQUESTS'), field(6, 'Milestone', 'MILESTONE'),
  field(7, 'Sub-issues progress', 'SUB_ISSUES_PROGRESS'), field(10, 'Updated', 'UPDATED'),
];
const PRIORITY = field(8, 'Priority', 'SINGLE_SELECT', { options: [option('p1', 'Urgent'), option('p2', 'High')] });
const WOW_FIELDS = [...NEW_FIELDS.map((f) => f.name === 'Status' ? { ...f, options: WOW_OPTIONS } : f), PRIORITY, field(9, 'Sprint', 'ITERATION')];
const workflow = (name: string, enabled = true) => ({ name, enabled });
// A new Project's, as GitHub made one on 27 December 2026 (#141)
const NEW_WORKFLOWS = ['Auto-add sub-issues to project', 'Auto-close issue', 'Item added to project', 'Item closed', 'Pull request linked to issue', 'Pull request merged'].map((n) => workflow(n));
const WOW_WORKFLOWS = [...NEW_WORKFLOWS, workflow('Auto-add to project: example/events'), workflow('Item reopened'), workflow('Auto-archive items', false)];
const WOW_VIEWS = VIEWS.map((v) => view({ name: v.name, layout: v.layout, filter: v.filter, groupBy: v.groupBy, columns: v.columns }));

function answer({ fields = WOW_FIELDS, views = WOW_VIEWS, workflows = WOW_WORKFLOWS, user = false, repositories = ['example/events'] }: { fields?: object[]; views?: object[]; workflows?: object[]; user?: boolean; repositories?: string[] } = {}) {
  const owner = user ? { __typename: 'User', databaseId: 4242 } : { __typename: 'Organization' };
  return JSON.stringify({ data: { repositoryOwner: { ...owner, projectV2: { id: 'PVT_1', fields: { nodes: fields }, views: { nodes: views }, workflows: { nodes: workflows },
    repositories: { nodes: repositories.map((nameWithOwner) => ({ nameWithOwner })) } } } } });
}
const NEW = { fields: NEW_FIELDS, views: [view({ name: 'View 1', layout: 'table' })], workflows: NEW_WORKFLOWS, repositories: [] };

test("reads the Project's fields, views and workflows from GitHub's answer", () => {
  const project = readProject(answer({ views: [view({ name: 'Ready', layout: 'table', filter: 'status:Ready', groupBy: 'Priority', sort: [['Title', 'ASC']] })] }));
  assert.equal(project.id, 'PVT_1');
  assert.equal(project.owner, 'Organization');
  assert.deepEqual(project.fields.find((f) => f.name === 'Priority'), { id: 'F_8', databaseId: 8, name: 'Priority', dataType: 'SINGLE_SELECT', options: [option('p1', 'Urgent'), option('p2', 'High')] });
  assert.deepEqual(project.views, [{ name: 'Ready', layout: 'table', filter: 'status:Ready', groupBy: 'Priority', columns: undefined, sort: [['Title', 'asc']] }]);
  assert.deepEqual(project.workflows.find((w) => w.name === 'Auto-archive items'), { name: 'Auto-archive items', enabled: false });
  assert.deepEqual(project.repositories, ['example/events']);
});

test("a new Project gets each of wow's views, with its layout, filter, visible fields, grouping and columns", () => {
  // Priority added first, as the setup does
  const { make, lines } = viewSteps(readProject(answer({ ...NEW, fields: [...NEW_FIELDS, PRIORITY] })));
  assert.deepEqual(make.map((m) => m.name), VIEWS.map((v) => v.name));
  const body = (name: string) => make.find((m) => m.name === name)!.body;
  assert.deepEqual(body('This sprint'), { name: 'This sprint', layout: 'board', filter: 'sprint:@current', visible_fields: [1, 2, 3, 5, 7], vertical_group_by: [3] });
  assert.deepEqual(body('Ready'), { name: 'Ready', layout: 'table', filter: 'status:Ready no:sprint -label:sprint -label:epic', visible_fields: [1, 2, 3, 4, 6, 8], group_by: [8] });
  // A Roadmap's visible fields don't apply (GitHub's REST reference): none sent
  assert.deepEqual(body('Roadmap'), { name: 'Roadmap', layout: 'roadmap', filter: '-closed:<@today-14d -label:sprint -label:epic -label:"milestone: none" -label:"milestone: no goal yet"', group_by: [6] });
  // A Project's own view, not wow's, is left alone and not named
  assert.doesNotMatch(lines.join('\n'), /View 1/);
});

test('AC.8.1.13: epics are out of the Ready and Backlog views, and the Epics view is the issues labelled epic, without Priority', () => {
  const { make } = viewSteps(readProject(answer({ ...NEW, fields: [...NEW_FIELDS, PRIORITY] })));
  const body = (name: string) => make.find((m) => m.name === name)!.body as { filter: string; visible_fields: number[] };
  for (const name of ['Ready', 'Backlog', 'Roadmap']) assert.match(body(name).filter, /(^| )-label:epic( |$)/, name);
  const epics = VIEWS.find((v) => v.name === 'Epics')!;
  assert.equal(epics.filter, 'label:epic');
  assert.ok(!epics.fields!.includes('Priority'));
  assert.ok(epics.fields!.includes('Sub-issues progress'));
});

test("a view that's there is never made again, a name in another case included", () => {
  const { make, lines } = viewSteps(readProject(answer()));
  assert.deepEqual(make, []);
  assert.deepEqual(lines, ["The Project's views are wow's"]);
  const lower = WOW_VIEWS.map((v) => v.name === 'Ready' ? { ...v, name: 'ready' } : v);
  assert.deepEqual(viewSteps(readProject(answer({ views: lower }))).make, []);
});

test("a view that's there is compared with wow's, each difference named, and never changed", () => {
  const changed = WOW_VIEWS.map((v) => v.name !== 'Ready' ? v
    : view({ name: 'Ready', layout: 'board', filter: 'status:Ready', columns: 'Status', sort: [['Title', 'ASC']] }));
  const { make, lines } = viewSteps(readProject(answer({ views: changed })));
  assert.deepEqual(make, []);
  assert.equal(lines.length, 1);
  const [line] = lines;
  assert.match(line, /^View "Ready" differs from wow's: /);
  assert.match(line, /its layout is board, wow's table/);
  assert.match(line, /its filter is "status:Ready", wow's "status:Ready no:sprint -label:sprint -label:epic"/);
  assert.match(line, /it's grouped by nothing, wow's by Priority/);
  assert.match(line, /its columns are Status, wow's none/);
  assert.match(line, /it's sorted by Title, wow's by nothing, which keeps the order by hand/);
  assert.match(line, /change it in the Project's page \(issues, project\.md\)$/);
});

test("a view whose field the Project lacks isn't made, and the field is named", () => {
  const { make, lines } = viewSteps(readProject(answer({ ...NEW, fields: NEW_FIELDS })));
  assert.ok(!make.some((m) => m.name === 'Ready' || m.name === 'Backlog'));
  assert.ok(make.some((m) => m.name === 'This sprint'));
  assert.match(lines.join('\n'), /^View "Ready" not made: the Project has no Priority field$/m);
});

test("project.md's views table names project.ts's views, in their order, and no others", () => {
  const text = readFileSync(join(wow, '.agents/skills/issues/project.md'), 'utf8');
  const section = text.split(/^## Its views$/m)[1].split(/^## /m)[0];
  const rows = section.split('\n').filter((line) => line.startsWith('|')).slice(2).map((line) => line.split('|')[1].trim());
  assert.deepEqual(rows, VIEWS.map((v) => v.name));
  assert.match(section, /`\.wow\/scripts\/project\.ts`/, 'project.md points to project.ts for what each view is');
});

test("project.ts prints wow's views, Status's order and its workflows", () => {
  const r = node(wow, '.wow/scripts/project.ts');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^\| Ready \| table \| Priority \| `status:Ready no:sprint -label:sprint -label:epic` \|$/m);
  assert.match(r.out, /^\| This sprint \| board \| Status \(columns\) \| `sprint:@current` \|$/m);
  assert.match(r.out, /^Status: Backlog, Ready, In progress, In review, Done$/m);
});

test("Status's options: none written where wow's five are there, in any case", () => {
  assert.equal(statusOptions(WOW_OPTIONS), undefined);
  assert.equal(statusOptions(WOW_OPTIONS.map((o) => ({ ...o, name: o.name.toUpperCase() }))), undefined);
});

test("Status's options: a new Project's three defaults renamed to wow's, keeping their ids, and Ready and In review added", () => {
  assert.deepEqual(statusOptions(DEFAULT_OPTIONS)!.map(({ id, name }) => ({ id, name })), [
    { id: 'f75ad846', name: 'Backlog' }, { id: undefined, name: 'Ready' }, { id: '47fc9ee4', name: 'In progress' },
    { id: undefined, name: 'In review' }, { id: '98236657', name: 'Done' },
  ]);
});

test("Status's options: each one there kept as it is, with its id, wow's missing ones added in order and a project's own kept after", () => {
  const theirs = [option('b1', 'Backlog'), option('b2', 'Blocked'), option('b3', 'in progress'), option('b4', 'Done')];
  assert.deepEqual(statusOptions(theirs)!.map(({ id, name }) => ({ id, name })), [
    { id: 'b1', name: 'Backlog' }, { id: undefined, name: 'Ready' }, { id: 'b3', name: 'in progress' },
    { id: undefined, name: 'In review' }, { id: 'b4', name: 'Done' }, { id: 'b2', name: 'Blocked' },
  ]);
});

test("the workflows: on as wow needs says so; one off or not read is named with its page; Auto-archive on is warned of", () => {
  assert.deepEqual(workflowLines(WOW_WORKFLOWS, ['example/events']), ["The Project's workflows wow needs are on"]);
  const lines = workflowLines([...NEW_WORKFLOWS.map((w) => w.name === 'Item closed' ? workflow('Item closed', false) : w), workflow('Auto-archive items')], ['example/events']).join('\n');
  assert.match(lines, /^Workflow Item closed is off: turn it on, setting Done \(the Project's ⋯ → Workflows; issues, project\.md\)$/m);
  // GitHub's API reads a workflow only once it's been set up in the page
  assert.match(lines, /^Workflow Auto-add to project: example\/events: make it, adding example\/events's issues, filtered is:issue is:open in place of GitHub's example \(the Project's ⋯ → Workflows; issues, project\.md\)$/m);
  assert.match(lines, /^Workflow Item reopened: turn it on, setting In progress, for issues only /m);
  assert.match(lines, /^Workflow Auto-archive items is on: turn it off, since Insights doesn't count archived items /m);
  assert.doesNotMatch(lines, /Item added to project|Pull request merged/);
});

// The whole setup against a fake gh: the Project's read answered from project.json, what's made recorded
const gh = fakeGh((fake) => `case "$*" in
  *projectItems*) if [ -f "${fake}/strays" ]; then cat "${fake}/strays"; fi ;;
  "api repos/example/events --jq .node_id") echo R_1 ;;
  *issue-fields*select*) if [ -f "${fake}/fields" ] && ! grep -q Priority "${fake}/fields"; then :; else echo IFSS_1; fi ;;
  "api orgs/"*issue-fields*) if [ -f "${fake}/fields" ]; then cat "${fake}/fields"; else printf 'Priority\\nTarget date\\n'; fi ;;
  "api orgs/"*) printf 'Task\\nBug\\n' ;;
  "label list"*) ;;
  *repositoryOwner*) if [ -f "${fake}/refused" ]; then echo "gh: Your token has not been granted the required scopes to execute this query. (INSUFFICIENT_SCOPES)" >&2; exit 1; fi; cat "${fake}/project.json" ;;
  "api graphql --input -")
    input=$(cat); printf '%s\\n' "$input" >> "${fake}/mutations"
    if [ -f "${fake}/no-write" ]; then echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1; fi
    case "$input" in
      *createProjectV2IssueField*) echo '{"data":{"createProjectV2IssueField":{"projectV2Field":{"databaseId":8,"name":"Priority"}}}}' ;;
      *createProjectV2Field*) echo '{"data":{"createProjectV2Field":{"projectV2Field":{"databaseId":9,"name":"Sprint"}}}}' ;;
      *) echo '{"data":{}}' ;;
    esac ;;
  *projectsV2/*/views*) [ -f "${fake}/no-write" ] && { echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1; }; cat >> "${fake}/views"; printf '\\n' >> "${fake}/views"; echo '{"number":2}' ;;
esac
`);

function setup(project: string, wowMd = '---\nrepo: example/events\nproject: example/7\n---\n') {
  gh.forget();
  for (const file of ['mutations', 'views', 'refused', 'fields', 'no-write', 'strays']) rmSync(join(gh.dir, file), { force: true });
  writeFileSync(join(gh.dir, 'project.json'), project);
  writeFileSync(join(gh.dir, 'WOW.md'), wowMd);
  const read = (file: string) => { try { return readFileSync(join(gh.dir, file), 'utf8'); } catch { return ''; } };
  return { run: (...flags: string[]) => node(gh.dir, 'scripts/setup-github.ts', ['example/events', join(gh.dir, 'WOW.md'), ...flags], undefined, gh.env), read };
}

test("a new Project gets the organisation's Priority, wow's Status options, the Sprint field and wow's views, each said", () => {
  const { run, read } = setup(answer(NEW));
  const r = run();
  assert.equal(r.status, 0, r.err);
  const mutations = read('mutations');
  assert.match(mutations, /createProjectV2IssueField[^\n]*"issueFieldId":"IFSS_1"/);
  assert.match(r.out, /^The Project's Priority added, the organisation's issue field$/m);
  // The options there keep their ids, so their items keep their Status
  const update = JSON.parse(mutations.split('\n').find((line) => line.includes('updateProjectV2Field'))!);
  assert.equal(update.variables.fieldId, 'F_3');
  assert.deepEqual(update.variables.options.map((o: { id?: string; name: string }) => [o.id, o.name]),
    [['f75ad846', 'Backlog'], [undefined, 'Ready'], ['47fc9ee4', 'In progress'], [undefined, 'In review'], ['98236657', 'Done']]);
  assert.match(r.out, /^The Project's Status options made wow's: Backlog, Ready, In progress, In review, Done; check the Item closed and Pull request merged workflows still set Done \(the Project's ⋯ → Workflows\)$/m);
  assert.match(r.out, /^The Project's Sprint field created: four sprints of 1 week from /m);
  // Each view made by REST, Priority's id from its making
  const views = read('views').trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(views.map((v) => v.name), VIEWS.map((v) => v.name));
  assert.deepEqual(views.find((v) => v.name === 'Ready').group_by, [8]);
  assert.match(gh.calls(), /^api -X POST orgs\/example\/projectsV2\/7\/views --input -$/m);
  assert.match(r.out, /^View "This sprint" made$/m);
  // What's left by hand, at the end
  const last = r.out.trim().split('\n').at(-1)!;
  assert.match(last, /^By hand \(GitHub's API can't\): Auto-add to project: <repo> for each repository on the Project, a Roadmap's dates, markers and zoom, and Insights' chart, as the adoption skill's github\.md says$/);
});

test("a Project already wow's has nothing made, and says so", () => {
  const { run, read } = setup(answer());
  const r = run();
  assert.equal(r.status, 0, r.err);
  assert.equal(read('mutations'), '');
  assert.equal(read('views'), '');
  assert.match(r.out, /^The Project's Priority: there$/m);
  assert.match(r.out, /^The Project's Status has wow's options$/m);
  assert.match(r.out, /^The Project's Sprint field exists$/m);
  assert.match(r.out, /^The Project's views are wow's$/m);
  assert.match(r.out, /^The Project's workflows wow needs are on$/m);
});

test("without the organisation's Priority, none is added to the Project, and the views grouped by it aren't made", () => {
  const { run, read } = setup(answer(NEW));
  writeFileSync(join(gh.dir, 'fields'), 'Target date\n');
  const r = run();
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(read('mutations'), /createProjectV2IssueField/);
  assert.match(r.out, /^Issue field Priority: missing; an organisation admin adds it in Organization settings → Planning$/m);
  assert.match(r.out, /^The Project's Priority: not added, since example has no Priority issue field \(a personal account has none\)$/m);
  assert.match(r.out, /^View "Ready" not made: the Project has no Priority field$/m);
});

test("a personal account's Project gets its views at the user's numeric id, as GitHub's REST reference asks", () => {
  const { run, read } = setup(answer({ ...NEW, fields: [...NEW_FIELDS, PRIORITY], user: true }));
  const r = run();
  assert.equal(r.status, 0, r.err);
  assert.match(gh.calls(), /^api -X POST users\/4242\/projectsV2\/7\/views --input -$/m);
  assert.ok(read('views'));
});

test("a refused change is said with the permission it needs, the rest still read and said, and the setup fails at its end", () => {
  const { run } = setup(answer(NEW));
  writeFileSync(join(gh.dir, 'no-write'), '');
  const r = run();
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to change example\/7's Project: the token needs write access to Projects/);
  // Every step is tried, and what's only read is still said
  assert.match(r.out, /^Workflow Auto-add to project: example\/events: make it/m);
  assert.match(r.out.trim().split('\n').at(-1)!, /^By hand \(GitHub's API can't\)/);
});

test("a Project GitHub refuses to read names the project scope, after the rest is made, and the setup fails", () => {
  const { run } = setup(answer());
  writeFileSync(join(gh.dir, 'refused'), '');
  const r = run();
  assert.equal(r.status, 1);
  assert.match(r.err, /gh auth refresh -s/);
  assert.match(gh.calls(), /^label create needs: assessment /m);
});

test("where WOW.md names no Project, its step is said to be skipped and the setup passes", () => {
  const { run } = setup(answer(), '---\nrepo: example/events\n---\n');
  const r = run();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^No Project: its step is skipped/m);
  assert.doesNotMatch(gh.calls(), /repositoryOwner|projectsV2/);
});

test("adoption's github.md says how the organisation admin makes the Project before the setup, which makes none", () => {
  const steps = readFileSync(join(wow, '.agents/skills/adoption/github.md'), 'utf8').replace(/\s+/g, ' ');
  const made = /- \[ \] The Project, made by an organisation admin before the setup.*?(?=- \[ \])/.exec(steps)?.[0] ?? '';
  assert.match(made, /organisation's Projects page/);
  assert.match(made, /`gh project create --owner <org> --title "<product>"`/);
  assert.match(made, /`project: <org>\/<number>`/);
  // It comes before the setup's own step
  assert.ok(steps.indexOf(made) < steps.indexOf('node scripts/setup-github.ts'));
  const source = readFileSync(join(wow, 'scripts/setup-github.ts'), 'utf8');
  assert.doesNotMatch(source, /createProjectV2\b|project', 'create'/, 'the setup makes no Project');
});

// A Project set up before the field was named Sprint (digib/wow-core#134): its field and its views' filters say Iteration
const OLD_FIELDS = WOW_FIELDS.map((f) => (f.dataType === 'ITERATION' ? { ...f, name: 'Iteration' } : f));
const OLD_VIEWS = [
  ...VIEWS.map((v) => view({ name: v.name, layout: v.layout, filter: v.filter.replace('sprint:@current', 'iteration:@current').replace('no:sprint', 'no:iteration'), groupBy: v.groupBy, columns: v.columns })),
  view({ name: 'Mine', layout: 'table', filter: 'assignee:@me -no:iteration' }),
];
const OTHER = /^example\/7's sprints are in a field named "Iteration", not "Sprint": wow's views filter by sprint:, so they aren't made or compared until it's renamed, once for the Project, with setup-github\.ts's --rename-sprint-field \(adoption, github\.md\)\.$/m;

test("AC.8.1.11: a field of another name: the views that filter by it are neither made nor compared, and one line says why", () => {
  // None of wow's views there: those naming the field aren't made, the rest are
  const fresh = viewSteps(readProject(answer({ fields: OLD_FIELDS, views: [] })), VIEWS, 'example/7');
  assert.deepEqual(fresh.make.map((m) => m.name), ['To assess', 'Waiting on me', 'Roadmap', 'Epics']);
  assert.match(fresh.lines.join('\n'), OTHER);
  // All there, their filters still the old word: none is said to differ, and nothing claims they're wow's
  const there = viewSteps(readProject(answer({ fields: OLD_FIELDS, views: OLD_VIEWS })), VIEWS, 'example/7');
  assert.deepEqual(there.make, []);
  assert.equal(there.lines.length, 1);
  assert.match(there.lines[0], OTHER);
  // Named Sprint in another case, it's the field: a filter's word is read in any case
  const lower = viewSteps(readProject(answer({ fields: WOW_FIELDS.map((f) => (f.dataType === 'ITERATION' ? { ...f, name: 'sprint' } : f)) })));
  assert.deepEqual(lower.lines, ["The Project's views are wow's"]);
});

test("AC.8.1.11: the setup makes no second field beside one of another name, and says the line", () => {
  const { run, read } = setup(answer({ fields: OLD_FIELDS, views: OLD_VIEWS }));
  const r = run();
  assert.equal(r.status, 0, r.err);
  assert.equal(read('mutations'), '');
  assert.equal(read('views'), '');
  assert.match(r.out, OTHER);
  assert.doesNotMatch(r.out, /Sprint field (exists|created)|differs from wow's/);
});

test("AC.8.1.12: the field to rename is read first: none where it's Sprint or missing, refused with two or with another field named Sprint", () => {
  const fields = (list: object[]) => readProject(answer({ fields: list }));
  assert.deepEqual(renameStep(fields(WOW_FIELDS)), {});
  assert.deepEqual(renameStep(fields(NEW_FIELDS)), {});
  const one = renameStep(fields(OLD_FIELDS));
  assert.equal(one.was, 'Iteration');
  assert.equal(one.field?.id, 'F_9');
  assert.match(renameStep(fields([...OLD_FIELDS, field(11, 'Quarter', 'ITERATION')])).refused!, /^--rename-sprint-field: the Project has more than one field of GitHub's iteration type \(Iteration, Quarter\), so which is the sprint can't be told/);
  assert.match(renameStep(fields([...OLD_FIELDS, field(12, 'Sprint', 'TEXT')])).refused!, /^--rename-sprint-field: the Project has another field named Sprint, which isn't its sprints/);
});

test("AC.8.1.12: each view whose filter still says the old word is named, a project's own too, and no other", () => {
  const lines = staleFilters(readProject(answer({ fields: OLD_FIELDS, views: OLD_VIEWS })).views, 'Iteration');
  assert.deepEqual(lines.map((l) => /^View "([^"]+)"/.exec(l)![1]), ['This sprint', 'Ready', 'Backlog', 'Mine']);
  assert.match(lines[0], /^View "This sprint" still filters by iteration: \("iteration:@current"\): write sprint: in its place, in the Project's page; until then iteration:@current finds nothing and no:iteration every item$/);
  // A word that only holds the old one isn't it, and a name of two words is a filter's hyphenated one
  const own = [view({ name: 'A', layout: 'table', filter: 'label:iteration reiteration:x' }), view({ name: 'B', layout: 'table', filter: 'status:Ready no:work-cycle' }), view({ name: 'C', layout: 'table' })];
  assert.deepEqual(staleFilters(readProject(answer({ views: own })).views, 'Iteration'), []);
  assert.deepEqual(staleFilters(readProject(answer({ views: own })).views, 'Work cycle').map((l) => l.slice(0, 8)), ['View "B"']);
  // has: names a field as no: does, and a name may be quoted
  const forms = ['has:iteration', '-has:iteration status:Ready', 'no:"iteration"', '"iteration":@current', 'status:Ready,iteration:"Week 7"'].map((filter, at) => view({ name: `V${at}`, layout: 'table', filter }));
  assert.equal(staleFilters(readProject(answer({ views: forms })).views, 'Iteration').length, forms.length);
  assert.equal(staleFilters(readProject(answer({ views: [view({ name: 'Q', layout: 'table', filter: 'no:"work cycle"' })] })).views, 'Work cycle').length, 1);
});

test("AC.8.1.11: a view filters by the sprint where its filter names the field, not where a label, free text or a longer name holds the word", () => {
  assert.deepEqual(VIEWS.filter((v) => bySprint(v.filter)).map((v) => v.name), ['This sprint', 'Ready', 'Backlog']);
  for (const filter of ['sprint:@current', '-sprint:"Week 7"', 'status:Ready no:sprint', 'has:sprint', 'Sprint:@next']) assert.ok(bySprint(filter), filter);
  for (const filter of ['-label:sprint', 'sprint', 'sprint review', 'sprint-review:x', 'no:sprint-week', 'label:"needs: sprint"']) assert.ok(!bySprint(filter), filter);
});

test("AC.8.1.12: asked to, the setup renames the field by its name alone, names the stale filters and rewrites none", () => {
  const { run, read } = setup(answer({ fields: OLD_FIELDS, views: OLD_VIEWS }));
  const r = run('--rename-sprint-field');
  assert.equal(r.status, 0, r.err);
  const sent = read('mutations').trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(sent.length, 1);
  assert.match(sent[0].query, /updateProjectV2Field\(input:\{fieldId:\$fieldId,name:\$name\}\)/);
  assert.deepEqual(sent[0].variables, { fieldId: 'F_9', name: 'Sprint' });
  assert.equal(read('views'), '');
  assert.match(r.out, /^The Project's "Iteration" field renamed Sprint: its sprints and every item's are kept$/m);
  assert.match(r.out, /^View "Mine" still filters by iteration: /m);
  assert.match(r.out, /^The Project's Sprint field exists$/m);
  // Renamed, wow's views are compared again: each still saying the old word differs
  assert.match(r.out, /^View "This sprint" differs from wow's: its filter is "iteration:@current", wow's "sprint:@current"/m);
  assert.doesNotMatch(r.out, OTHER);
});

test("AC.8.1.12: a rename that's refused writes nothing and fails the setup; one not needed says the field exists", () => {
  const two = setup(answer({ fields: [...OLD_FIELDS, field(11, 'Quarter', 'ITERATION')], views: [] }));
  const r = two.run('--rename-sprint-field');
  assert.equal(r.status, 1);
  assert.match(r.err, /^--rename-sprint-field: the Project has more than one field of GitHub's iteration type/m);
  assert.equal(two.read('mutations'), '');
  // Two such fields, neither named Sprint: the views that filter by it aren't made either, and that's said
  assert.deepEqual(two.read('views').trim().split('\n').map((line) => JSON.parse(line).name), ['To assess', 'Waiting on me', 'Roadmap', 'Epics']);
  assert.match(r.out, /^example\/7 has more than one field of GitHub's iteration type \(Iteration, Quarter\), none named "Sprint": wow's views filter by sprint:, so they aren't made or compared until one is kept and named so \(issues, project\.md\)\.$/m);
  // With one of the two named Sprint, the filters name a field that's there
  const one = viewSteps(readProject(answer({ fields: [...WOW_FIELDS, field(11, 'Quarter', 'ITERATION')] })));
  assert.deepEqual(one.lines, ["The Project's views are wow's"]);
  const named = setup(answer());
  const again = named.run('--rename-sprint-field');
  assert.equal(again.status, 0, again.err);
  assert.equal(named.read('mutations'), '');
  assert.match(again.out, /^The Project's Sprint field exists$/m);
});

test("AC.8.1.12: asked to rename where there's no Project, the setup says so and fails", () => {
  const { run } = setup(answer(), '---\nrepo: example/events\n---\n');
  assert.equal(run().status, 0);
  const r = run('--rename-sprint-field');
  assert.equal(r.status, 1);
  assert.match(r.err, /^--rename-sprint-field: there's no Project whose field to rename: give its number, or name it in the WOW\.md's project:$/m);
});
