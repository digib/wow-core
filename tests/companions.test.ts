// companions.ts against a fake gh: the companions are list.json (the current repository's) or
// search.json (an owner's), and each wow issue's state is wow-<n>.json; one with no file can't be read.
// wow's repository is the one WOW.md's `wow:` names there: example/wow, which no file of wow's names.
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakeGh, node } from './helpers.ts';

const gh = fakeGh((dir) => `case "$*" in
  "issue list"*) cat "${dir}/list.json" ;;
  "search issues"*) cat "${dir}/search.json" ;;
  "issue view "*" -R other/wow "*) echo "GraphQL: Could not resolve to a Repository with the name 'other/wow'. (repository)" >&2; exit 1 ;;
  "issue view "*" -R example/wow "*) f="${dir}/wow-$3.json"; [ -f "$f" ] || { echo "Could not resolve to an issue" >&2; exit 1; }; cat "$f" ;;
esac
`);

const WOW = { 97: ['CLOSED', 'COMPLETED'], 98: ['CLOSED', 'COMPLETED'], 120: ['CLOSED', 'NOT_PLANNED'], 143: ['OPEN', null] } as const;

function answers(list: unknown[], search: unknown[] = []) {
  gh.forget();
  writeFileSync(join(gh.dir, 'list.json'), JSON.stringify(list));
  writeFileSync(join(gh.dir, 'search.json'), JSON.stringify(search));
  for (const [n, [state, stateReason]] of Object.entries(WOW)) writeFileSync(join(gh.dir, `wow-${n}.json`), JSON.stringify({ state, stateReason }));
}
writeFileSync(join(gh.dir, 'WOW.md'), '---\nrepo: example/events\nwow: example/wow\n---\n');
const companions = (...args: string[]) => node(gh.dir, '.wow/scripts/companions.ts', args, undefined, gh.env);

test('lists each wow issue a body links, once and in number order, in either form', () => {
  answers([{ number: 12, title: 'Search by date', body: 'Waits on https://github.com/example/wow/issues/98 and example/wow#97.\nSee Example/WOW#98 again.' }]);
  const r = companions();
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, [
    '#12 Search by date',
    '  example/wow#97: closed as completed',
    '  example/wow#98: closed as completed',
    '  → every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate',
    '',
  ].join('\n'));
  assert.equal(gh.calls().match(/^issue view 98 /gm)?.length, 1, 'each wow issue asked once');
});

test('says what follows from each state: completed, not planned, open', () => {
  answers([
    { number: 14, title: 'Dropped', body: 'example/wow#120' },
    { number: 13, title: 'Waiting', body: 'example/wow#143' },
    { number: 15, title: 'Half done', body: 'example/wow#97, example/wow#143' },
  ]);
  const r = companions();
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^#13 Waiting\n {2}example\/wow#143: open\n {2}→ wait: a wow issue it links is still open$/m);
  assert.match(r.out, /^#14 Dropped\n {2}example\/wow#120: closed as not planned\n {2}→ a wow issue it links closed without its change: to the product owner, to drop or rework$/m);
  assert.match(r.out, /^#15 Half done\n(?: {2}example.*\n){2} {2}→ wait/m);
  assert.ok(r.out.indexOf('#13') < r.out.indexOf('#14'), 'companions in number order');
});

test('says a link is missing, for a body without one and an empty body', () => {
  answers([
    { number: 16, title: 'No link', body: 'Waits on wow, example/wowsers#3, other/wow#4 and an-example/wow#5.' },
    { number: 17, title: 'Empty', body: null },
    { number: 18, title: 'Blank', body: '' },
  ]);
  const r = companions();
  assert.equal(r.status, 0, r.err);
  for (const n of [16, 17, 18]) assert.match(r.out, new RegExp(`^#${n} .*\\n {2}→ no wow issue linked: add the link, from its source$`, 'm'));
  assert.doesNotMatch(gh.calls(), /issue view/);
});

test("with --owner, reads every repository's companions, each named with its repository", () => {
  answers([], [
    { number: 9, title: 'Site', body: 'example/wow#143', repository: { nameWithOwner: 'example/site' } },
    { number: 30, title: 'Events', body: 'example/wow#97', repository: { nameWithOwner: 'example/events' } },
    { number: 4, title: 'Events too', body: 'example/wow#97', repository: { nameWithOwner: 'example/events' } },
  ]);
  const r = companions('--owner', 'example');
  assert.equal(r.status, 0, r.err);
  assert.deepEqual(r.out.split('\n').filter((l) => /^\S/.test(l)), ['example/events#4 Events too', 'example/events#30 Events', 'example/site#9 Site']);
  assert.match(gh.calls(), /^search issues --owner example --label needs: wow --state open /m);
  assert.doesNotMatch(gh.calls(), /^issue list/m);
});

test('says when there are none', () => {
  answers([]);
  assert.equal(companions().out, 'No open `needs: wow` issues.\n');
  assert.equal(companions('--owner', 'example').out, "No open `needs: wow` issues in example's repositories.\n");
});

test('only reads: every call is a list, a search or a view', () => {
  answers([{ number: 12, title: 'A', body: 'example/wow#97 example/wow#120 example/wow#143' }, { number: 13, title: 'B', body: '' }]);
  companions();
  companions('--owner', 'example');
  for (const call of gh.calls().trim().split('\n')) assert.match(call, /^(issue list|search issues|issue view) /, call);
});

test("fails clearly where a wow issue can't be read", () => {
  answers([{ number: 12, title: 'A', body: 'example/wow#999' }]);
  rmSync(join(gh.dir, 'wow-999.json'), { force: true });
  const r = companions();
  assert.equal(r.status, 1);
  assert.match(r.err, /^gh issue view 999 failed: Could not resolve to an issue$/m);
});

test("reads wow's repository from WOW.md's `wow:`, and refuses without it", () => {
  answers([{ number: 12, title: 'A', body: 'example/wow#97, other/wow#143' }]);
  const at = (wow: string) => {
    const dir = join(gh.dir, wow ? 'named' : 'unnamed');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'WOW.md'), `---\nrepo: example/events\n${wow}---\n`);
    return node(dir, '.wow/scripts/companions.ts', [], undefined, gh.env);
  };
  const none = at('');
  assert.equal(none.status, 1);
  assert.match(none.err, /^WOW\.md has no `wow:`: the repository this one takes wow from, as <owner>\/<name>/);
  const unreadable = at('wow: wow\n');
  assert.equal(unreadable.status, 1);
  assert.match(unreadable.err, /^WOW\.md has no `wow:` this can read \(wow\)/);
  assert.doesNotMatch(gh.calls(), /issue view/);

  // Another repository named: its links are the ones followed, and one it can't read is said, never "none"
  const other = at('wow: other/wow\n');
  assert.equal(other.status, 1);
  assert.match(other.err, /^other\/wow can't be read as whoever `gh` is signed in as, so other\/wow#143's state isn't known: it needs read access to other\/wow/);
  assert.equal(other.out, '');
  assert.doesNotMatch(gh.calls(), /-R example\/wow/);
});

test('refuses arguments it cannot read, with its usage', () => {
  answers([]);
  for (const args of [['--owner'], ['example'], ['--owner', 'a b'], ['--owner', 'example', 'extra']]) {
    const r = companions(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.err, /^Usage: companions\.ts \[--owner <org>\]/);
  }
  assert.equal(gh.calls(), '');
});
