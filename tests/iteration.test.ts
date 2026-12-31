/**
 * @userStory Story 2: The board shows where each issue is
 * @covers AC.2.2.5 AC.2.2.6 AC.2.2.7 AC.2.2.8 AC.2.2.9 AC.2.2.10
 */
// iteration.ts against a fake gh, as status.test.ts: the Project's fields, its items and the issue's
// are files in the fake's directory, each call logged, and what a mutation was sent on stdin kept.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { type Iteration, next } from '../.wow/scripts/iteration.ts';
import { fakeGh, node, wow } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  *--input*) cat > "${fake}/sent.json"
    [ -f "${fake}/write-refused" ] && { cat "${fake}/write-refused" >&2; exit 1; }
    cat "${fake}/updated.json" ;;
  *mutation*) echo '{"data":{}}' ;;
  *items\\(first*) if [ -f "${fake}/sent.json" ] && [ -f "${fake}/items-after.json" ]; then cat "${fake}/items-after.json"; else cat "${fake}/items.json"; fi ;;
  *repositoryOwner*) [ -f "${fake}/refused" ] && { cat "${fake}/refused" >&2; exit 1; }; cat "${fake}/project.json" ;;
  *issue\\(number*) cat "${fake}/issue.json" ;;
esac
`);
const fake = gh.dir;
const iteration = (...args: string[]) => node(fake, '.wow/scripts/iteration.ts', args, undefined, gh.env);

/** A day some days from today, in local time: from noon, so a change of clocks never moves it */
const day = (offset: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv');
};
const STATUS = { __typename: 'ProjectV2SingleSelectField', id: 'F_S', name: 'Status', options: ['Backlog', 'Ready'].map((name, i) => ({ id: `O${i}`, name })) };
/** Two-week sprints: Sprint 1 is over, Sprint 2 is today's, Sprint 3 the last */
const DONE = [{ id: '101', title: 'Sprint 1', startDate: day(-16), duration: 14 }];
const OPEN = [{ id: '102', title: 'Sprint 2', startDate: day(-2), duration: 14 }, { id: '103', title: 'Sprint 3', startDate: day(12), duration: 14 }];
const ADDED = [{ id: '104', title: 'Sprint 4', startDate: day(26), duration: 14 }, { id: '105', title: 'Sprint 5', startDate: day(40), duration: 14 }];
const item = (id: string, sprint: string | undefined, content: unknown) => ({ id, content,
  fieldValues: { nodes: [{ __typename: 'ProjectV2ItemFieldTextValue' }, ...(sprint ? [{ __typename: 'ProjectV2ItemFieldIterationValue', iterationId: sprint, field: { id: 'F_IT' } }] : [])] } });
const issue = (number: number, repo = 'example/events') => ({ __typename: 'Issue', number, repository: { nameWithOwner: repo } });
const ITEMS = [item('IT_1', '101', issue(7)), item('IT_2', '102', issue(12)), item('IT_3', '102', issue(4, 'example/site')), item('IT_4', undefined, issue(9)), item('IT_5', '103', { __typename: 'DraftIssue' })];
const page = (nodes: unknown[]) => JSON.stringify({ data: { repositoryOwner: { projectV2: { items: { pageInfo: { hasNextPage: false }, nodes } } } } });

/** The Project and the issue as GitHub answers them, and what the write answers */
function answers({ open = OPEN, done = DONE, was, sprint, wowMd = '---\nrepo: example/events\nproject: example/3\nsprint:\n  length: 2 weeks\n---\n', kept = [...DONE, ...OPEN] }:
  { open?: unknown[]; done?: unknown[]; was?: string; sprint?: string; wowMd?: string; kept?: unknown[] } = {}) {
  gh.forget();
  for (const f of ['refused', 'write-refused', 'sent.json', 'items-after.json']) rmSync(join(fake, f), { force: true });
  writeFileSync(join(fake, 'WOW.md'), wowMd);
  const field = { __typename: 'ProjectV2IterationField', id: 'F_IT', name: 'Sprint', configuration: { iterations: open, completedIterations: done } };
  writeFileSync(join(fake, 'project.json'), JSON.stringify({ data: { repositoryOwner: { projectV2: { id: 'P_3', fields: { nodes: [STATUS, field, {}] } } } } }));
  const values = [
    ...(was ? [{ __typename: 'ProjectV2ItemFieldSingleSelectValue', name: was, field: { id: 'F_S' } }] : []),
    ...(sprint ? [{ __typename: 'ProjectV2ItemFieldIterationValue', title: sprint, field: { id: 'F_IT' } }] : []),
  ];
  writeFileSync(join(fake, 'issue.json'), JSON.stringify({ data: { repository: { issue: { id: 'I_12', projectItems: { nodes: [{ id: 'ITEM_12', project: { id: 'P_3' }, fieldValues: { nodes: values } }] } } } } }));
  writeFileSync(join(fake, 'items.json'), page(ITEMS));
  writeFileSync(join(fake, 'updated.json'), JSON.stringify({ data: { updateProjectV2Field: { projectV2Field: { configuration: { completedIterations: kept.slice(0, 1), iterations: [...kept.slice(1), ...ADDED] } } } } }));
}
const mutations = () => gh.calls().split('\n').filter((l) => /mutation/.test(l));
const sent = () => JSON.parse(readFileSync(join(fake, 'sent.json'), 'utf8')).variables;

test("sets an issue's iteration alone by its title, its Status left as it is", () => {
  answers({ was: 'Backlog' });
  const r = iteration('12', 'sprint 3');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Sprint: Sprint 3\n');
  const [m, ...more] = mutations();
  assert.match(m, /iterationId:\$it.* -f p=P_3 -f i=ITEM_12 -f f=F_IT -f it=103$/);
  assert.deepEqual(more, []);
  answers({ was: 'Backlog', sprint: 'Sprint 3' });
  assert.equal(iteration('#12', 'Sprint 3').out, '#12 Sprint: already Sprint 3\n');
  assert.deepEqual(mutations(), []);
});

test('sets the current iteration without its title, and empties it', () => {
  answers({ was: 'In review', sprint: 'Sprint 3' });
  let r = iteration('12', '--current', '--repo', 'example/site');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Sprint: Sprint 2 (was Sprint 3)\n');
  assert.match(gh.calls(), /-f owner=example -f name=site -F n=12/);
  assert.match(mutations()[0], /-f it=102$/);
  answers({ was: 'In review', sprint: 'Sprint 2' });
  r = iteration('12', '--none');
  assert.equal(r.out, '#12 Sprint: none (was Sprint 2)\n');
  assert.match(mutations()[0], /clearProjectV2ItemFieldValue.* -f f=F_IT$/);
  assert.equal(mutations().length, 1);
});

test('refuses a title the field lacks, and the current one where none holds today, naming how they are added', () => {
  answers();
  let r = iteration('12', 'Sprint 9');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no iteration "Sprint 9"\. It has: "Sprint 2", "Sprint 3"; add the next with node \.wow\/scripts\/iteration\.ts --add\./);
  r = iteration('12', '');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no iteration ""/);
  answers({ open: [OPEN[1]] });
  r = iteration('12', '--current');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no iteration holding today \(\d{4}-\d\d-\d\d\)\. It has: "Sprint 3"; add the next with node \.wow\/scripts\/iteration\.ts --add\./);
  assert.deepEqual(mutations(), []);
  for (const args of [['12'], ['12', '--current', '--none'], ['Sprint 3'], ['12', 'Sprint 3', 'more'], ['--add', 'many'], ['12', '--soon']]) {
    r = iteration(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.err, /^Usage: iteration\.ts <issue>/);
  }
});

test('adds the next iterations after the last, every one there sent back with its id', () => {
  answers();
  const r = iteration('--add', '2');
  assert.equal(r.status, 0, r.err);
  assert.equal(sent().fieldId, 'F_IT');
  assert.deepEqual(sent().config, { startDate: DONE[0].startDate, duration: 14, iterations: [...DONE, ...OPEN, ...ADDED.map(({ id: _, ...rest }) => rest)] });
  assert.equal(r.out, [
    'Sprint 1 (101) holds #7', 'Sprint 2 (102) holds #12, example/site#4', 'Sprint 3 (103) holds a draft (IT_5)',
    `Sprint: added Sprint 4 (from ${ADDED[0].startDate}), Sprint 5 (from ${ADDED[1].startDate})`,
    '3 iterations kept by id, 4 items still in the same one', '',
  ].join('\n'));
  assert.equal(gh.calls().split('\n').filter((l) => /--input/.test(l)).length, 1);
  // The archived items are read too: one in an iteration loses it as any other would
  assert.match(gh.calls(), /items\(first:100,after:\$after,archivedStates:\[ARCHIVED,NOT_ARCHIVED\]\)/);
  // Four where no count is given; the fake answers with what it was sent, each new one given an id
  answers();
  const more = [...ADDED, { id: '106', title: 'Sprint 6', startDate: day(54), duration: 14 }, { id: '107', title: 'Sprint 7', startDate: day(68), duration: 14 }];
  writeFileSync(join(fake, 'updated.json'), JSON.stringify({ data: { updateProjectV2Field: { projectV2Field: { configuration: { completedIterations: DONE, iterations: [...OPEN, ...more] } } } } }));
  assert.equal(iteration('--add').status, 0);
  assert.deepEqual(sent().config.iterations.slice(3).map((i: Iteration) => i.title), ['Sprint 4', 'Sprint 5', 'Sprint 6', 'Sprint 7']);
});

test("says where WOW.md's sprint length differs from the field's, and follows the field", () => {
  answers({ wowMd: '---\nrepo: example/events\nproject: example/3\n---\n' });
  const r = iteration('--add', '1');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^WOW\.md's sprint is 7 days and Sprint's last iteration 14: the field is followed/);
  assert.equal(sent().config.iterations[3].duration, 14);
});

test("fails naming an iteration that isn't there as it was, and an item that left its own", () => {
  answers({ kept: [DONE[0], { ...OPEN[0], id: '999' }, OPEN[1]] });
  writeFileSync(join(fake, 'items-after.json'), page([ITEMS[0], item('IT_2', undefined, issue(12)), item('IT_3', '999', issue(4, 'example/site')), ITEMS[4]]));
  const r = iteration('--add', '2');
  assert.equal(r.status, 1);
  assert.match(r.out, /^Sprint 2 \(102\) holds #12, example\/site#4$/m);
  assert.match(r.err, /^Sprint isn't as it was before the iterations were added/);
  assert.match(r.err, /^Sprint 2 \(102, from \d{4}-\d\d-\d\d\) isn't there as it was$/m);
  assert.match(r.err, /^#12 was in Sprint 2 \(102\) and is in none$/m);
  assert.match(r.err, /^example\/site#4 was in Sprint 2 \(102\) and is in Sprint 2$/m);
  assert.doesNotMatch(r.err, /#7|IT_5/);
});

test("fails where GitHub's answer lacks an iteration it was sent, or holds it changed", () => {
  answers();
  const answer = { completedIterations: DONE, iterations: [{ ...OPEN[0], duration: 7 }, OPEN[1], ADDED[0]] };
  writeFileSync(join(fake, 'updated.json'), JSON.stringify({ data: { updateProjectV2Field: { projectV2Field: { configuration: answer } } } }));
  const r = iteration('--add', '2');
  assert.equal(r.status, 1);
  assert.match(r.out, /^Sprint: added Sprint 4 \(from \d{4}-\d\d-\d\d\)$/m);
  assert.match(r.err, /^Sprint 5 \(from \d{4}-\d\d-\d\d\) wasn't added as it was sent$/m);
  assert.match(r.err, /^Sprint 2 \(102, from \d{4}-\d\d-\d\d\) isn't there as it was$/m);
});

test('refuses a field with no iteration or a title it can\'t continue, writing nothing', () => {
  answers({ open: [], done: [] });
  let r = iteration('--add');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint has no iteration to continue from/);
  answers({ open: [{ id: '201', title: 'Kick-off', startDate: day(-1), duration: 7 }] });
  r = iteration('--add');
  assert.equal(r.status, 1);
  assert.match(r.err, /Sprint's last iteration is "Kick-off", 7 days: neither a week titled "Week <n>" nor "Sprint <n>"/);
  assert.equal(existsSync(join(fake, 'sent.json')), false);
});

test('names the permission when GitHub refuses, and asks nothing where there is no Project', () => {
  answers();
  writeFileSync(join(fake, 'write-refused'), 'gh: Resource not accessible by personal access token\n');
  let r = iteration('--add');
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to change example\/3's Project: the token needs write access to Projects/);
  answers();
  writeFileSync(join(fake, 'refused'), 'GraphQL: Your token has not been granted the required scopes to execute this query.\n');
  r = iteration('--add');
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to read example\/3's Project/);
  answers({ wowMd: '---\nrepo: example/events\n---\n' });
  for (const args of [['--add'], ['12', '--current']]) {
    r = iteration(...args);
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^No Project: WOW\.md names none/);
  }
  assert.equal(gh.calls(), '');
});

const week = (title: string, startDate: string, id = title): Iteration => ({ id, title, startDate, duration: 7 });
const starts = (its: Iteration[]) => its.map((i) => `${i.title} ${i.startDate}`);

test('titles a week by its ISO week, a year of 53 weeks too, and a numbered sprint by the next number', () => {
  const { added, said } = next([week('Week 52', '2026-12-21'), week('Week 53', '2026-12-28')], 2, '2026-12-31');
  assert.deepEqual(starts(added), ['Week 1 2027-01-04', 'Week 2 2027-01-11']);
  assert.deepEqual(said, []);
  assert.ok(added.every((i) => i.id === undefined && i.duration === 7));
  const sprints = [{ id: '1', title: 'Sprint 7', startDate: '2026-11-03', duration: 14 }, { id: '2', title: 'Sprint 3', startDate: '2026-12-15', duration: 14 }];
  assert.deepEqual(starts(next(sprints, 2, '2026-12-20').added), ['Sprint 8 2026-12-29', 'Sprint 9 2027-01-12']);
});

test('adds the sprint holding today first, where none holds it', () => {
  // A new Project: its first iteration starts next Monday
  const fresh = [week('Week 2', '2027-01-11'), week('Week 3', '2027-01-18')];
  assert.deepEqual(starts(next(fresh, 2, '2027-01-07').added), ['Week 1 2027-01-04', 'Week 4 2027-01-25']);
  // A field that lapsed: from today's sprint, the weeks nobody planned not made
  const lapsed = next([week('Week 45', '2026-11-02')], 2, '2026-12-31');
  assert.deepEqual(starts(lapsed.added), ['Week 53 2026-12-28', 'Week 1 2027-01-04']);
  assert.match(lapsed.said[0], /lapsed after "Week 45": the new ones start from the sprint holding today, and the 7 before it that nobody planned aren't made/);
  // The last one just over: the next is today's, and nothing lapsed
  const over = next([week('Week 52', '2026-12-21')], 1, '2026-12-29');
  assert.deepEqual([starts(over.added), over.said], [['Week 53 2026-12-28'], []]);
});

test("leaves a break between two iterations, and a numbered sprint before the first, to the Project's settings", () => {
  const broken = next([week('Week 51', '2026-12-14'), week('Week 2', '2027-01-11')], 1, '2026-12-30');
  assert.deepEqual(starts(broken.added), ['Week 3 2027-01-18']);
  assert.match(broken.said[0], /no iteration holds today \(2026-12-30\), a break between two that's left as it is/);
  const numbered = next([{ id: '1', title: 'Sprint 1', startDate: '2027-01-11', duration: 14 }], 1, '2027-01-07');
  assert.deepEqual(starts(numbered.added), ['Sprint 2 2027-01-25']);
  assert.match(numbered.said[0], /none is numbered before "Sprint 1": add it in the Project's settings/);
  // A first iteration off the last one's cadence: today's would run into it
  const off = next([week('Week 1', '2027-01-06'), week('Week 3', '2027-01-18')], 1, '2027-01-05');
  assert.deepEqual(starts(off.added), ['Week 4 2027-01-25']);
  assert.match(off.said[0], /one from 2027-01-04 would run into "Week 1"/);
});

test('the skills name the command where iterations run out', () => {
  const project = readFileSync(join(wow, '.agents/skills/issues/project.md'), 'utf8');
  const preparing = readFileSync(join(wow, '.agents/skills/sprint/preparing.md'), 'utf8');
  assert.match(project, /node \.wow\/scripts\/iteration\.ts --add/);
  assert.match(project, /node \.wow\/scripts\/iteration\.ts <n> --current/);
  assert.match(preparing, /node \.wow\/scripts\/iteration\.ts --add/);
});
