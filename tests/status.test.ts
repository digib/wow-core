/**
 * @userStory Story 2: The board shows where each issue is
 * @covers AC.2.1.1 AC.2.1.2 AC.2.1.3 AC.2.1.4 AC.2.1.5 AC.2.1.6
 * @covers AC.2.2.1 AC.2.2.2 AC.2.2.4 AC.2.2.11
 */
// status.ts against a fake gh: the Project's fields and the issue's items are files in the fake's
// directory, each call logged, so a test reads what was sent and what wasn't.
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, node } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  "repo view"*) echo '{"nameWithOwner":"example/events"}' ;;
  *mutation*) [ -f "${fake}/write-refused" ] && { cat "${fake}/write-refused" >&2; exit 1; }
    case "$*" in *addProjectV2ItemById*) echo '{"data":{"addProjectV2ItemById":{"item":{"id":"ITEM_NEW"}}}}' ;; *) echo '{"data":{}}' ;; esac ;;
  *repositoryOwner*) [ -f "${fake}/refused" ] && { cat "${fake}/refused" >&2; exit 1; }; cat "${fake}/project.json" ;;
  *issue\\(number*) [ -f "${fake}/no-issue" ] && { echo "GraphQL: Could not resolve to an Issue with the number of 12. (repository.issue)" >&2; exit 1; }
    [ -f "${fake}/issue-refused" ] && { echo "GraphQL: Resource not accessible by personal access token (repository.issue)" >&2; exit 1; }
    cat "${fake}/issue.json" ;;
esac
`);
const fake = gh.dir;
const status = (...args: string[]) => node(fake, '.wow/scripts/status.ts', args, undefined, gh.env);

const STATUS = { __typename: 'ProjectV2SingleSelectField', id: 'F_S', name: 'Status', options: ['Backlog', 'Ready', 'In progress', 'In review', 'Done', 'Parked'].map((name, i) => ({ id: `O${i}`, name })) };
const SPRINT = { __typename: 'ProjectV2IterationField', id: 'F_IT', name: 'Sprint', configuration: { iterations: [{ id: '101', title: 'Week 7' }, { id: '102', title: 'Week 8' }] } };
/** A day some days from today, in local time: from noon, so a change of clocks never moves it */
const day = (offset: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv');
};
/** The sprints by their dates: Week 8 is today's, Week 9 a later one; Week 7 is over, so GitHub lists it
 * among the completed ones, not here */
const DATED = { ...SPRINT, configuration: { iterations: [{ id: '102', title: 'Week 8', startDate: day(-2), duration: 7 }, { id: '103', title: 'Week 9', startDate: day(5), duration: 7 }] } };
const FIELDS = [{ __typename: 'ProjectV2Field', id: 'F_T', name: 'Title' }, STATUS, SPRINT];

/** The issue on the Project, or not, with its Status and sprint as GitHub answers them */
function answers({ on = true, was, sprint, fields = FIELDS, wowMd = '---\nrepo: example/events\nproject: example/3\n---\n' }:
  { on?: boolean; was?: string; sprint?: string; fields?: unknown[]; wowMd?: string } = {}) {
  gh.forget();
  for (const f of ['refused', 'write-refused', 'no-issue', 'issue-refused']) rmSync(join(fake, f), { force: true });
  writeFileSync(join(fake, 'WOW.md'), wowMd);
  writeFileSync(join(fake, 'project.json'), JSON.stringify({ data: { repositoryOwner: { projectV2: { id: 'P_3', fields: { nodes: [...fields, {}] } } } } }));
  const values = [
    { __typename: 'ProjectV2ItemFieldTextValue' },
    ...(was ? [{ __typename: 'ProjectV2ItemFieldSingleSelectValue', name: was, field: { id: 'F_S' } }] : []),
    ...(sprint ? [{ __typename: 'ProjectV2ItemFieldIterationValue', title: sprint, field: { id: 'F_IT' } }] : []),
  ];
  const items = [{ id: 'ITEM_OTHER', project: { id: 'P_9' }, fieldValues: { nodes: [] } }, ...(on ? [{ id: 'ITEM_12', project: { id: 'P_3' }, fieldValues: { nodes: values } }] : [])];
  writeFileSync(join(fake, 'issue.json'), JSON.stringify({ data: { repository: { issue: { id: 'I_12', projectItems: { nodes: items } } } } }));
}
const mutations = () => gh.calls().split('\n').filter((l) => /mutation/.test(l));

test('moves an issue forward by the option\'s name, on the Project WOW.md names', () => {
  answers({ was: 'Ready', sprint: 'Week 7' });
  const r = status('12', 'in progress');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Status: In progress (was Ready)\n');
  assert.match(gh.calls(), /-f owner=example -F number=3/);
  assert.match(gh.calls(), /-f owner=example -f name=events -F n=12/);
  const [m] = mutations();
  assert.match(m, /singleSelectOptionId:\$o.* -f p=P_3 -f i=ITEM_12 -f f=F_S -f o=O2$/);
  assert.equal(mutations().length, 1);
  assert.equal(r.err, '');
});

test("adds an issue that isn't on the Project yet, then sets it", () => {
  answers({ on: false });
  const r = status('#12', 'Ready');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 added to example/3\n#12 Status: Ready\n');
  const [add, set] = mutations();
  assert.match(add, /addProjectV2ItemById.* -f p=P_3 -f c=I_12$/);
  assert.match(set, /-f i=ITEM_NEW -f f=F_S -f o=O1$/);
});

test('writes nothing where the issue already has that Status', () => {
  answers({ was: 'In review', sprint: 'Week 7' });
  const r = status('12', 'In review');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Status: already In review\n');
  assert.deepEqual(mutations(), []);
});

test('skips a move back and says so, writing nothing', () => {
  answers({ was: 'In progress' });
  const r = status('12', 'Ready');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^#12 Status: In progress, not moved back to Ready \(it moves only forward/);
  assert.deepEqual(mutations(), []);
  answers({ was: 'Done' });
  assert.match(status('12', 'In review').out, /Done, not moved back to In review/);
  assert.deepEqual(mutations(), []);
});

test("sets an option outside the order, a project's own, without a guard", () => {
  answers({ was: 'In review' });
  assert.equal(status('12', 'Parked').out, '#12 Status: Parked (was In review)\n');
  answers({ was: 'Parked' });
  assert.equal(status('12', 'Ready').out, '#12 Status: Ready (was Parked)\n');
});

test('refuses Done, an unknown status and a Project with no Status field, writing nothing', () => {
  answers({ was: 'In review' });
  let r = status('12', 'Done');
  assert.equal(r.status, 1);
  assert.match(r.err, /Done is set by the Project's workflows/);
  r = status('12', 'Doing');
  assert.equal(r.status, 1);
  assert.match(r.err, /Status has no option "Doing"\. It has: "Backlog", "Ready", "In progress", "In review", "Done", "Parked"\./);
  answers({ fields: [SPRINT] });
  r = status('12', 'Ready');
  assert.equal(r.status, 1);
  assert.match(r.err, /example\/3 has no Status field/);
  assert.deepEqual(mutations(), []);
});

test('brings an issue into a sprint: Ready and the sprint by its title, in one step', () => {
  answers({ was: 'Backlog' });
  const r = status('12', 'Ready', '--sprint', 'week 8');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Status: Ready (was Backlog)\n#12 Sprint: Week 8\n');
  assert.match(mutations()[1], /iterationId:\$it.* -f f=F_IT -f it=102$/);
});

test("moves the sprint of an issue already further on, leaving its Status", () => {
  answers({ was: 'In progress', sprint: 'Week 7' });
  const r = status('12', 'Ready', '--sprint', 'Week 8');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /not moved back to Ready/);
  assert.match(r.out, /^#12 Sprint: Week 8 \(was Week 7\)$/m);
  assert.equal(mutations().length, 1);
  answers({ was: 'Ready', sprint: 'Week 8' });
  assert.equal(status('12', 'Ready', '--sprint', 'Week 8').out, '#12 Status: already Ready\n#12 Sprint: already Week 8\n');
  assert.deepEqual(mutations(), []);
});

test('takes an issue out of a sprint: back to Ready, its sprint cleared', () => {
  answers({ was: 'In progress', sprint: 'Week 7' });
  const r = status('12', 'Ready', '--no-sprint');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Status: Ready (was In progress)\n#12 Sprint: none (was Week 7)\n');
  assert.match(mutations()[1], /clearProjectV2ItemFieldValue.* -f f=F_IT$/);
  answers({ was: 'Ready' });
  assert.equal(status('12', 'Ready', '--no-sprint').out, '#12 Status: already Ready\n#12 Sprint: already none\n');
  assert.deepEqual(mutations(), []);
  answers({ was: 'Done', sprint: 'Week 7' });
  const done = status('12', 'Ready', '--no-sprint');
  assert.match(done.out, /^#12 Status: Done, not moved back to Ready/m);
  assert.match(done.out, /^#12 Sprint: none \(was Week 7\)$/m);
  assert.equal(mutations().length, 1);
});

test('refuses an unknown sprint, listing those there are, and a Project with none or two', () => {
  answers({ was: 'Backlog' });
  let r = status('12', 'Ready', '--sprint', 'Week 9');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no sprint "Week 9"\. It has: "Week 7", "Week 8"; add the next with node \.wow\/scripts\/sprint\.ts --add\./);
  // An empty title, a variable that held nothing, is no title either
  r = status('12', 'Ready', '--sprint', '');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no sprint ""/);
  answers({ fields: [STATUS] });
  r = status('12', 'Ready', '--no-sprint');
  assert.equal(r.status, 1);
  assert.match(r.err, /example\/3 has no Sprint field/);
  answers({ fields: [STATUS, SPRINT, { ...SPRINT, id: 'F_Q', name: 'Quarter' }] });
  r = status('12', 'Ready', '--sprint', 'Week 8');
  assert.equal(r.status, 1);
  assert.match(r.err, /more than one field of GitHub's iteration type \(Sprint, Quarter\)/);
  assert.deepEqual(mutations(), []);
});

test("acts on another repository's issue with --repo", () => {
  answers({ was: 'Ready' });
  const r = status('--repo', 'other/site', '7', 'In progress');
  assert.equal(r.status, 0, r.err);
  assert.match(gh.calls(), /-f owner=other -f name=site -F n=7/);
});

test('says there is nothing to set where WOW.md names no Project, asking GitHub nothing', () => {
  for (const wowMd of ['---\nrepo: example/events\n---\n', '---\ncheck: pnpm test\n---\n']) {
    answers({ wowMd });
    const r = status('12', 'Ready');
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /No Project: WOW\.md names none/);
    assert.equal(gh.calls(), '');
  }
});

test('names the permission when GitHub refuses to read or to change the Project', () => {
  answers({ was: 'Ready' });
  writeFileSync(join(fake, 'refused'), "gh: Your token has not been granted the required scopes to execute this query. The 'projectV2' field requires one of the following scopes: ['read:project']");
  let r = status('12', 'In progress');
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to read example\/3's Project: the token needs read access to Projects/);
  answers({ was: 'Ready' });
  writeFileSync(join(fake, 'write-refused'), 'GraphQL: Resource not accessible by personal access token (updateProjectV2ItemFieldValue)');
  r = status('12', 'In progress');
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to change example\/3's Project: the token needs write access to Projects .*Projects: Read and write/);
});

test('refuses arguments it cannot read, with its usage', () => {
  answers();
  for (const args of [[], ['12'], ['twelve', 'Ready'], ['12', 'Ready', 'extra'], ['12', 'Ready', '--sprint', 'Week 8', '--no-sprint'], ['12', 'Ready', '--sprint', '--no-sprint'], ['12', 'Ready', '--all'], ['12', 'Ready', '--repo', 'events']]) {
    const r = status(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.err, /^Usage: status\.ts/);
  }
  assert.equal(gh.calls(), '');
});

test("says an issue GitHub has no record of isn't there, and an issue it refuses needs Issues: Read", () => {
  answers({ was: 'Ready' });
  writeFileSync(join(fake, 'no-issue'), '');
  let r = status('12', 'In progress');
  assert.equal(r.status, 1);
  assert.match(r.err, /^example\/events has no issue #12, or this account can't see it/m);
  answers({ was: 'Ready' });
  writeFileSync(join(fake, 'issue-refused'), '');
  r = status('12', 'In progress');
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to read example\/events's issue #12: the token needs Issues: Read on the repository/);
  assert.deepEqual(mutations(), []);
});

test("finds the Status field by its exact name, as plan.ts reads it", () => {
  answers({ fields: [{ ...STATUS, name: 'status' }, SPRINT] });
  const r = status('12', 'Ready');
  assert.equal(r.status, 1);
  assert.match(r.err, /example\/3 has no Status field/);
});

test("says which of wow's options the Project's Status lacks, unguarded, and still sets the one asked for", () => {
  const github = { ...STATUS, options: ['Todo', 'In Progress', 'Done'].map((name, i) => ({ id: `G${i}`, name })) };
  answers({ was: 'In Progress', fields: [github, SPRINT] });
  const r = status('12', 'Todo');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Status: Todo (was In Progress)\n');
  assert.match(r.err, /^example\/3's Status has no "Backlog", "Ready", "In review": they aren't guarded; rename the Project's options to wow's \(adoption, github\.md\)$/m);
  assert.equal(mutations().length, 1);
});

test('puts an issue taken with no sprint into the current sprint, and says so', () => {
  for (const to of ['In progress', 'In review']) {
    answers({ was: 'Ready', fields: [STATUS, DATED] });
    const r = status('12', to);
    assert.equal(r.status, 0, r.err);
    assert.equal(r.out, `#12 Status: ${to} (was Ready)\n#12 Sprint: Week 8, the current one (it had none): the sprint\'s issue records it as taken outside the plan\n`);
    assert.match(mutations()[1], /iterationId:\$it.* -f f=F_IT -f it=102$/);
  }
  answers({ was: 'In review', fields: [STATUS, DATED] });
  const back = status('12', 'In progress');
  assert.match(back.out, /^#12 Status: In review, not moved back to In progress/m);
  assert.match(back.out, /^#12 Sprint: Week 8, the current one/m);
  assert.equal(mutations().length, 1);
  answers({ was: 'In review', fields: [STATUS, DATED] });
  assert.equal(status('12', 'In review').out, '#12 Status: already In review\n#12 Sprint: Week 8, the current one (it had none): the sprint\'s issue records it as taken outside the plan\n');
  assert.equal(mutations().length, 1);
  answers({ on: false, fields: [STATUS, DATED] });
  assert.equal(status('12', 'In progress').out, '#12 added to example/3\n#12 Status: In progress\n#12 Sprint: Week 8, the current one (it had none): the sprint\'s issue records it as taken outside the plan\n');
  assert.match(mutations()[2], /-f i=ITEM_NEW -f f=F_IT -f it=102$/);
});

test("leaves the sprint of an issue taken that has one, naming a later sprint to ask about", () => {
  for (const sprint of ['Week 8', 'Week 7']) {
    answers({ was: 'Ready', sprint, fields: [STATUS, DATED] });
    assert.equal(status('12', 'In progress').out, '#12 Status: In progress (was Ready)\n');
    assert.equal(mutations().length, 1);
  }
  answers({ was: 'Ready', sprint: 'Week 9', fields: [STATUS, DATED] });
  const r = status('12', 'In progress');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^#12 Sprint: Week 9, a later sprint than Week 8: it moves only once the product owner agrees \(status\.ts 12 "In progress" --sprint "Week 8"\)$/m);
  assert.equal(mutations().length, 1);
});

test('gives no sprint to an issue taken where none is current, nor where the Project has no Sprint field, nor where it is Ready', () => {
  const ended = { ...DATED, configuration: { iterations: [{ id: '103', title: 'Week 9', startDate: day(5), duration: 7 }] } };
  answers({ was: 'Ready', fields: [STATUS, ended] });
  assert.equal(status('12', 'In progress').out, '#12 Status: In progress (was Ready)\n#12 Sprint: none is current, so it stays in none\n');
  assert.equal(mutations().length, 1);
  answers({ was: 'Ready', fields: [STATUS] });
  assert.equal(status('12', 'In progress').out, '#12 Status: In progress (was Ready)\n');
  answers({ was: 'Backlog', fields: [STATUS, DATED] });
  assert.equal(status('12', 'Ready').out, '#12 Status: Ready (was Backlog)\n');
  answers({ was: 'Ready', fields: [STATUS, SPRINT, { ...SPRINT, id: 'F_Q', name: 'Quarter' }] });
  let r = status('12', 'In progress');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, "#12 Status: In progress (was Ready)\n#12: example/3 has more than one field of GitHub's iteration type, so its sprint isn't set (issues, project.md)\n");
  assert.equal(mutations().length, 1);
  answers({ was: 'Done', fields: [STATUS, DATED] });
  assert.match(status('12', 'In progress').out, /^#12 Status: Done, not moved back to In progress[^\n]*\n$/);
  assert.deepEqual(mutations(), []);
});

test('AC.2.2.11: refuses --iteration and --no-iteration, each naming the flag that replaced it, asking GitHub nothing', () => {
  answers();
  const one = status('12', 'Ready', '--iteration', 'Week 8');
  assert.equal(one.status, 1);
  assert.match(one.err, /^--iteration is now --sprint, as the Project's field is named Sprint\.\nUsage: status\.ts <issue> <status> \[--sprint <title> \| --no-sprint\]/);
  const none = status('12', 'Ready', '--no-iteration');
  assert.equal(none.status, 1);
  assert.match(none.err, /^--no-iteration is now --no-sprint, as the Project's field is named Sprint\.\nUsage: status\.ts/);
  assert.equal(gh.calls(), '');
});

test('AC.2.2.11: a word every object has is not taken for a flag that was renamed', () => {
  answers();
  const r = status('12', 'Ready', 'toString');
  assert.equal(r.status, 1);
  assert.match(r.err, /^Usage: status\.ts/);
});
