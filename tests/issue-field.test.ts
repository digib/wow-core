// issue-field.ts against a fake gh: GitHub's answers are files in the fake's directory (the
// organisation's fields, an issue's values), each call logged, so a test reads what was sent.
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, node } from './helpers.ts';

const gh = fakeGh((fake) => `case "$*" in
  "repo view"*) echo '{"nameWithOwner":"example/events"}' ;;
  *organization*) [ -f "${fake}/forbidden" ] && { echo "gh: Resource not accessible by personal access token" >&2; exit 1; }
    [ -f "${fake}/fields.json" ] || { echo "Could not resolve to an Organization" >&2; exit 1; }; cat "${fake}/fields.json" ;;
  *mutation*) echo '{"data":{"setIssueFieldValue":{"clientMutationId":null}}}' ;;
  *issue-field-values) cat "${fake}/values.json" ;;
  "api repos/"*) echo '{"node_id":"I_12"}' ;;
esac
`);
const fake = gh.dir;

const FIELDS = { data: { organization: { issueFields: { nodes: [
  { __typename: 'IssueFieldSingleSelect', id: 'F_P', name: 'Priority', options: [{ id: 'O_U', name: 'Urgent' }, { id: 'O_H', name: 'High' }] },
  { __typename: 'IssueFieldDate', id: 'F_T', name: 'Target date' },
  { __typename: 'IssueFieldText', id: 'F_N', name: 'Notes' },
] } } } };

function answers(fields: unknown = FIELDS, values: unknown = []) {
  gh.forget();
  rmSync(join(fake, 'fields.json'), { force: true });
  rmSync(join(fake, 'forbidden'), { force: true });
  if (fields) writeFileSync(join(fake, 'fields.json'), JSON.stringify(fields));
  writeFileSync(join(fake, 'values.json'), JSON.stringify(values));
}
const calls = gh.calls;
const field = (...args: string[]) => node(fake, '.wow/scripts/issue-field.ts', args, undefined, gh.env);

test("reads an issue's values, one a line, on the current repository", () => {
  answers(FIELDS, [
    { issue_field_name: 'Priority', value: 1, single_select_option: { name: 'High' } },
    { issue_field_name: 'Target date', value: '2026-12-15', single_select_option: null },
  ]);
  const r = field('12');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, 'Priority: High\nTarget date: 2026-12-15\n');
  assert.match(calls(), /^api repos\/example\/events\/issues\/12\/issue-field-values$/m);
});

test('says when an issue has no values', () => {
  answers();
  assert.equal(field('#12').out, '#12 has no issue fields set.\n');
});

test("sets a single-select field's option by their names, looking up the ids", () => {
  answers();
  const r = field('12', 'priority', 'high');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '#12 Priority: High\n');
  assert.match(calls(), /mutation.*singleSelectOptionId:\$o.* -f i=I_12 -f f=F_P -f o=O_H$/m);
});

test('sets a date, and refuses one the calendar has not', () => {
  answers();
  assert.equal(field('12', 'Target date', '2026-12-15').out, '#12 Target date: 2026-12-15\n');
  assert.match(calls(), /dateValue:\$d.* -f d=2026-12-15$/m);
  const r = field('12', 'Target date', '2026-02-30');
  assert.equal(r.status, 1);
  assert.match(r.err, /YYYY-MM-DD, not "2026-02-30"/);
});

test('clears a field', () => {
  answers();
  assert.equal(field('12', 'Priority', '--clear').out, '#12 Priority: cleared\n');
  assert.match(calls(), /delete:true.* -f f=F_P$/m);
});

test("acts on another repository's issue with --repo, its owner's fields", () => {
  answers();
  assert.equal(field('--repo', 'other/site', '7', 'Priority', 'Urgent').status, 0);
  assert.doesNotMatch(calls(), /repo view/);
  assert.match(calls(), /organization\(login:\$login\)[^]* -f login=other$/m);
  assert.match(calls(), /^api repos\/other\/site\/issues\/7$/m);
});

test('refuses an unknown field or option, listing the ones there are, and sets nothing', () => {
  answers();
  let r = field('12', 'Prio', 'High');
  assert.equal(r.status, 1);
  assert.match(r.err, /No issue field "Prio"\. There are: "Priority", "Target date", "Notes"\./);
  r = field('12', 'Priority', 'Highest');
  assert.equal(r.status, 1);
  assert.match(r.err, /Priority has no option "Highest"\. It has: "Urgent", "High"\./);
  r = field('12', 'Notes', 'text');
  assert.equal(r.status, 1);
  assert.match(r.err, /Notes is a text field/);
  assert.doesNotMatch(calls(), /mutation/);
});

test('fails clearly where the owner has no issue fields', () => {
  answers(null);
  let r = field('12', 'Priority', 'High');
  assert.equal(r.status, 1);
  assert.match(r.err, /example has no issue fields to set: it's no organisation/);
  answers({ data: { organization: { issueFields: { nodes: [] } } } });
  r = field('12', 'Priority', 'High');
  assert.equal(r.status, 1);
  assert.match(r.err, /example has no issue fields/);
});

test("says when the token may not read the organisation's fields, rather than that it has none", () => {
  answers();
  writeFileSync(join(fake, 'forbidden'), '');
  const r = field('12', 'Priority', 'High');
  assert.equal(r.status, 1);
  assert.match(r.err, /The token may not read example's issue fields: it needs the organisation's Issue fields: Read/);
  assert.doesNotMatch(r.err, /no issue fields/);
  assert.doesNotMatch(calls(), /mutation/);
});

test('refuses arguments it cannot read, with its usage', () => {
  answers();
  for (const args of [[], ['twelve'], ['12', 'Priority'], ['12', 'Priority', 'High', 'extra'], ['12', '--repo', 'events']]) {
    const r = field(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.err, /^Usage: issue-field\.ts/);
  }
  assert.equal(calls(), '');
});
