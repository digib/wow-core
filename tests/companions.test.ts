// companions.ts against a fake gh: the companions are list.json (the current repository's) or
// search.json (an owner's), and each wow issue's state is wow-<n>.json; one with no file can't be read.
// wow's repository is the one WOW.md's `wow:` names there: example/wow, which no file of wow's names.
// example/core is the repository example/wow takes wow from in turn, its issues' states core-<n>.json.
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
  "api repos/example/wow/contents/WOW.md "*) [ -f "${dir}/wow-WOW.md" ] || { echo "gh: Not Found (HTTP 404)" >&2; exit 1; }; cat "${dir}/wow-WOW.md" ;;
  "issue view "*" -R example/core "*) f="${dir}/core-$3.json"; [ -f "$f" ] || { echo "Could not resolve to an issue" >&2; exit 1; }; cat "$f" ;;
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
    '  no "Waits on:" line: every link is read as a wait',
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
  assert.match(r.out, /^#15 Half done\n(?: {2}example.*\n){2} {2}no "Waits on:" line: every link is read as a wait\n {2}→ wait/m);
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
  for (const n of [16, 17, 18]) assert.match(r.out, new RegExp(`^#${n} .*\\n {2}→ no wow issue linked in its body \\(a link in a comment isn't read\\): add the link, from its source$`, 'm'));
  assert.doesNotMatch(gh.calls(), /issue view/);
});

test('reads only the lines marked `Waits on:` where a body has one, and every link where it has none (#49)', () => {
  answers([
    // A closed duplicate cited for context, beside the open issue it waits on
    { number: 20, title: 'Marked', body: 'Waits on: example/wow#143\n\nFrom example/wow#120, closed as a duplicate, and https://github.com/example/wow/issues/97.' },
    // Several marked lines add up: after a list marker, in bold either way, in any case, by its URL
    { number: 21, title: 'Several', body: '- **Waits on:** example/wow#98\n  * __waits on__: https://github.com/example/wow/issues/97, done\n1. WAITS ON: Example/WOW#98\nSee example/wow#143.' },
    // Not marked lines: the colon elsewhere, another verb, the words inside a sentence
    { number: 22, title: 'Unmarked', body: 'Waits on example/wow#97: the fix\nWaits for: example/wow#98\nIt waits on: example/wow#143' },
    { number: 23, title: 'One link', body: 'See example/wow#143.' },
  ]);
  const r = companions();
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, [
    '#20 Marked',
    '  example/wow#143: open',
    '  → wait: a wow issue it links is still open',
    '#21 Several',
    '  example/wow#97: closed as completed',
    '  example/wow#98: closed as completed',
    '  → every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate',
    '#22 Unmarked',
    '  example/wow#97: closed as completed',
    '  example/wow#98: closed as completed',
    '  example/wow#143: open',
    '  no "Waits on:" line: every link is read as a wait',
    '  → wait: a wow issue it links is still open',
    '#23 One link',
    '  example/wow#143: open',
    '  → wait: a wow issue it links is still open',
    '',
  ].join('\n'));
  assert.doesNotMatch(gh.calls(), /^issue view 120 /m, 'an issue cited for context is never asked for');
});

test('says a marked line names no wow issue, never reading every link in its place (#49)', () => {
  answers([
    { number: 24, title: 'Elsewhere', body: 'Waits on: other/wow#4\n\nRelated: example/wow#120 and example/wow#143.' },
    { number: 25, title: 'Unfilled', body: 'Waits on:\n' },
  ]);
  const r = companions();
  assert.equal(r.status, 0, r.err);
  for (const n of [24, 25]) assert.match(r.out, new RegExp(`^#${n} .*\\n {2}→ its "Waits on:" line names no issue of example/wow: the one it waits on there goes on that line$`, 'm'));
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

test("with --owner, follows links to the repository's own `repo:` as well as to its `wow:`", () => {
  // example/wow is an organisation's wow repository: its projects' companions link it, and its own
  // link example/core, which it takes wow from
  const mine = { number: 3, title: 'This repository waits on the core', body: 'https://github.com/example/core/issues/7, and example/wow#143 for context' };
  const theirs = [
    { number: 9, title: 'A project waits on this repository', body: 'example/wow#143', repository: { nameWithOwner: 'example/site' } },
    { ...mine, repository: { nameWithOwner: 'Example/WOW' } },
    { number: 5, title: 'Both', body: 'example/core#7 and Example/WOW#97', repository: { nameWithOwner: 'example/site' } },
    { number: 6, title: 'Neither', body: 'other/wow#4 and example/events#2', repository: { nameWithOwner: 'example/site' } },
  ];
  answers([mine], theirs);
  writeFileSync(join(gh.dir, 'core-7.json'), JSON.stringify({ state: 'CLOSED', stateReason: 'COMPLETED' }));
  const at = (name: string, settings: string, ...args: string[]) => {
    const dir = join(gh.dir, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'WOW.md'), `---\n${settings}---\n`);
    return node(dir, '.wow/scripts/companions.ts', args, undefined, gh.env);
  };
  const organisation = 'repo: example/wow\nwow: example/core\n';
  const r = at('organisation', organisation, '--owner', 'example');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, [
    'example/site#5 Both',
    '  example/wow#97: closed as completed',
    '  example/core#7: closed as completed',
    '  no "Waits on:" line: every link is read as a wait',
    '  → every wow issue it links is done, but a change done in example/core reaches example/site only once example/wow takes a version of the core with it, and example/site syncs that (its .wow/version\'s `core` line): then remove `needs: wow` with a comment, and put it forward as a candidate',
    'example/site#6 Neither',
    "  → no wow issue linked in its body (a link in a comment isn't read): add the link, from its source",
    'example/site#9 A project waits on this repository',
    '  example/wow#143: open',
    '  → wait: a wow issue it links is still open',
    'Example/WOW#3 This repository waits on the core',
    '  example/core#7: closed as completed',
    '  → every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate',
    '',
  ].join('\n'));
  assert.equal(gh.calls().match(/^issue view 7 /gm)?.length, 1, 'each issue asked once');

  // This repository's own companion waits only on the one it takes wow from, the same with --owner
  // (above, its mention of its own #143 not followed) as without
  gh.forget();
  const own = at('organisation', organisation);
  assert.equal(own.status, 0, own.err);
  assert.equal(own.out, '#3 This repository waits on the core\n  example/core#7: closed as completed\n  → every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate\n');
  assert.doesNotMatch(gh.calls(), /-R example\/wow/);

  // `repo:` naming the repository `wow:` names, in any case, is followed once: where wow is developed
  const same = at('developed', 'repo: Example/Wow\nwow: example/wow\n', '--owner', 'example');
  assert.equal(same.status, 0, same.err);
  assert.match(same.out, /^example\/site#5 Both\n {2}example\/wow#97: closed as completed\n {2}→ every/m);

  // A marked line is read for both: a mention of this repository's issue outside it isn't a wait (#49)
  answers([], [{ number: 8, title: 'Marked', body: 'Waits on: example/core#7, Example/WOW#97\nSee example/wow#143 and example/core#9.', repository: { nameWithOwner: 'example/site' } },
    { number: 10, title: 'Elsewhere', body: 'Waits on: other/wow#4\nSee example/wow#143.', repository: { nameWithOwner: 'example/site' } }]);
  const marked = at('organisation', organisation, '--owner', 'example');
  assert.equal(marked.status, 0, marked.err);
  assert.equal(marked.out, [
    'example/site#8 Marked',
    '  example/wow#97: closed as completed',
    '  example/core#7: closed as completed',
    '  → every wow issue it links is done, but a change done in example/core reaches example/site only once example/wow takes a version of the core with it, and example/site syncs that (its .wow/version\'s `core` line): then remove `needs: wow` with a comment, and put it forward as a candidate',
    'example/site#10 Elsewhere',
    '  → its "Waits on:" line names no issue of example/wow or example/core: the one it waits on there goes on that line',
    '',
  ].join('\n'));
  answers([mine], theirs);

  // No `repo:` follows `wow:` alone; one written that can't be read is refused, never skipped
  const missing = at('missing', 'wow: example/core\n', '--owner', 'example');
  assert.equal(missing.status, 0, missing.err);
  assert.match(missing.out, /^example\/site#9 .*\n {2}→ no wow issue linked/m);
  for (const repo of ['wow', '<owner>/<name>']) {
    const unreadable = at('unreadable', `repo: ${repo}\nwow: example/core\n`, '--owner', 'example');
    assert.equal(unreadable.status, 1, repo);
    assert.match(unreadable.err, /^WOW\.md's `repo:` isn't one this can read \(/);
    assert.equal(at('unreadable', `repo: ${repo}\nwow: example/core\n`).status, 0, `${repo}, without --owner`);
  }

  // A `repo:` whose repository can't be read is said, never "none"
  const other = at('other', 'repo: other/wow\nwow: example/core\n', '--owner', 'example');
  assert.equal(other.status, 1);
  assert.match(other.err, /^other\/wow can't be read as whoever `gh` is signed in as, so other\/wow#4's state isn't known: .* `wow:` or `repo:` names the wrong repository/);
});

test("in a project whose wow repository took the core, follows the core's issues too, and says when a change done there arrives (#16)", () => {
  const dir = join(gh.dir, 'project');
  mkdirSync(join(dir, '.wow'), { recursive: true });
  writeFileSync(join(dir, 'WOW.md'), '---\nrepo: example/events\nwow: example/wow\n---\n');
  writeFileSync(join(dir, '.wow/version'), `sync 1234567\ncore 1.1.0 ${'a'.repeat(40)}\n`);
  // The fake answers example/wow's WOW.md, which names the core it takes wow from
  writeFileSync(join(gh.dir, 'wow-WOW.md'), '---\nrepo: example/wow\nwow: example/core\n---\n');
  answers([
    { number: 30, title: 'Waits on the core', body: 'Waits on: example/core#7, example/wow#97\n\nSee example/core#9.' },
    { number: 31, title: 'Waits on its wow repository', body: 'Waits on: example/wow#98' },
  ]);
  writeFileSync(join(gh.dir, 'core-7.json'), JSON.stringify({ state: 'CLOSED', stateReason: 'COMPLETED' }));
  const r = node(dir, '.wow/scripts/companions.ts', [], undefined, gh.env);
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, [
    '#30 Waits on the core',
    '  example/wow#97: closed as completed',
    '  example/core#7: closed as completed',
    "  → every wow issue it links is done, but a change done in example/core reaches this repository only once example/wow takes a version of the core with it, and this repository syncs that (its .wow/version's `core` line): then remove `needs: wow` with a comment, and put it forward as a candidate",
    '#31 Waits on its wow repository',
    '  example/wow#98: closed as completed',
    '  → every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate',
    '',
  ].join('\n'));
  assert.equal(gh.calls().match(/^api repos\/example\/wow\/contents\/WOW\.md /gm)?.length, 1, "the core's name read once");

  // Without a `core` line its wow repository took none: the core isn't followed, nor asked for
  gh.forget();
  writeFileSync(join(dir, '.wow/version'), 'sync 1234567\n');
  const plain = node(dir, '.wow/scripts/companions.ts', [], undefined, gh.env);
  assert.equal(plain.status, 0, plain.err);
  assert.match(plain.out, /^#30 Waits on the core\n {2}example\/wow#97: closed as completed\n {2}→ every wow issue it links is done: remove/m);
  assert.doesNotMatch(gh.calls(), /^api /m);

  // Its wow repository's WOW.md refused: said with the access it needs, never read as no core
  writeFileSync(join(dir, '.wow/version'), `sync 1234567\ncore 1.1.0 ${'a'.repeat(40)}\n`);
  rmSync(join(gh.dir, 'wow-WOW.md'));
  const refused = node(dir, '.wow/scripts/companions.ts', [], undefined, gh.env);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /^example\/wow's WOW\.md can't be read as whoever `gh` is signed in as, .*: it needs Contents: Read on example\/wow\. \(.*HTTP 404/);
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
