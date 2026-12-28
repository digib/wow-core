/**
 * @userStory Story 13: The Priorities are groomed the same way at every planning
 * @covers AC.13.1.1 AC.13.1.2 AC.13.1.3 AC.13.1.4 AC.13.1.5 AC.13.1.6 AC.13.2.1 AC.13.2.2 AC.13.2.3 AC.13.2.4 AC.13.2.5
 */
// sprint's Priority step, read from its files, and priorities.ts against a fake gh whose answers are
// files in its directory, as gh gives them after the script's --jq: one JSON value a line.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse } from '../.wow/scripts/front-matter.ts';
import { fakeGh, node, wow } from './helpers.ts';

const gh = fakeGh((fake) => `
path=$(printf '%s\\n' "$@" | grep '^repos/.*/issues/[0-9]*/comments' | sed 's/?.*//; s#/#_#g')
if [ -n "$path" ]; then
  [ -f "${fake}/refused_$path" ] && { echo 'HTTP 403: Resource not accessible by integration' >&2; exit 1; }
  cat "${fake}/$path" 2>/dev/null; exit 0
fi
case "$*" in
  *no:field.priority*) cat "${fake}/none.json" ;;
  *field.priority:*) level=$(printf '%s' "$*" | sed 's/.*field\\.priority:\\([A-Za-z]*\\).*/\\1/'); cat "${fake}/level-$level.json" 2>/dev/null || echo '[]' ;;
  *issues/comments*) cat "${fake}/comments.txt" ;;
  *search/issues*) owner=$(printf '%s' "$*" | sed 's/.*org:\\([A-Za-z0-9-]*\\).*/\\1/')
    [ -f "${fake}/refused_search_$owner" ] && { echo 'HTTP 403: Resource not accessible by integration' >&2; exit 1; }
    [ -f "${fake}/unknown_search_$owner" ] && { echo 'HTTP 422: Validation Failed' >&2; exit 1; }
    cat "${fake}/search-$owner.txt" 2>/dev/null || true ;;
esac
`);
const fake = gh.dir;
const SCRIPT = '.agents/skills/sprint/priorities.ts';
const priorities = (...args: string[]) => node(fake, SCRIPT, args, undefined, gh.env);
const WOW = (more = '') => `---\nrepo: example/events\nwow: wowco/wow\ncite-private: on\n${more}---\n`;

const line = (value: unknown) => JSON.stringify(value);
interface Hit { repo: string; n: number; labels?: string[]; body?: string; seen: (string | { body: string; at: string })[] }

/** The fake's answers: the open issues with no Priority, each level's, the repository's comments since
 * the day, and each owner's search hits with their comments */
function given({ none = [], levels = {}, comments = [], hits = {}, refused = [], wowMd = WOW() }: {
  none?: { number: number; title: string; createdAt: string }[]; levels?: Record<string, number[]>;
  comments?: { issue: number; body: string; pr?: boolean; at?: string; by?: string }[];
  hits?: Record<string, Hit[]>; refused?: string[]; wowMd?: string;
}) {
  gh.forget();
  for (const f of readdirSync(fake)) if (f !== 'bin') rmSync(join(fake, f), { force: true });
  writeFileSync(join(fake, 'WOW.md'), wowMd);
  writeFileSync(join(fake, 'none.json'), JSON.stringify(none));
  for (const [level, numbers] of Object.entries(levels)) writeFileSync(join(fake, `level-${level}.json`), JSON.stringify(numbers.map((number) => ({ number }))));
  writeFileSync(join(fake, 'comments.txt'), comments.map((c) => line([
    `https://api.github.com/repos/example/events/issues/${c.issue}`,
    `https://github.com/example/events/${c.pr ? 'pull' : 'issues'}/${c.issue}#issuecomment-${c.issue}0`,
    c.at ?? '2026-12-22T09:00:00Z', c.by ?? 'po', c.body,
  ])).join('\n'));
  for (const [owner, list] of Object.entries(hits)) {
    writeFileSync(join(fake, `search-${owner}.txt`), list.map((h) => line([`https://api.github.com/repos/${h.repo}`, h.n, h.labels ?? [], h.body ?? ''])).join('\n'));
    for (const h of list) writeFileSync(join(fake, `repos_${h.repo.replace('/', '_')}_issues_${h.n}_comments`), h.seen.map((c) => line(typeof c === 'string' ? [c, '2026-12-22T09:00:00Z'] : [c.body, c.at])).join('\n'));
  }
  for (const what of refused) writeFileSync(join(fake, `refused_${what}`), '');
}

const OLD = [
  { number: 31, title: 'Newest', createdAt: '2026-11-01T10:00:00Z' },
  { number: 4, title: 'Oldest', createdAt: '2025-02-01T10:00:00Z' },
  { number: 12, title: 'Middle', createdAt: '2026-01-15T10:00:00Z' },
];

test('lists the open issues with no Priority oldest first, as many as WOW.md says, leaving out epics and the sprint', () => {
  given({ none: OLD, wowMd: WOW('sprint:\n  priorities: 2\n') });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /3 open issues have no Priority: the oldest 2 for this planning \(WOW\.md's sprint: priorities: 2\)/);
  assert.match(r.out, /#4 +2025-02-01 +Oldest\n +#12 +2026-01-15 +Middle\n/);
  assert.doesNotMatch(r.out, /Newest/);
  assert.match(gh.calls(), /no:field\.priority -label:sprint -label:epic/);
});

test('takes 10 where WOW.md sets no number', () => {
  given({ none: OLD });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /the oldest 10 for this planning \(the default; WOW\.md's sprint: priorities: sets another\)/);
  assert.match(r.out, /Newest/);
});

test("lists the comments since the day naming a Priority the open issue doesn't have", () => {
  given({
    none: [{ number: 7, title: 'Unset', createdAt: '2026-10-01T10:00:00Z' }],
    levels: { High: [6, 8], Medium: [5] },
    comments: [
      { issue: 5, body: '**Priority `High`** (2026-12-22): raised from `Medium` by @po (product owner).' },
      { issue: 6, body: '**Priority `High`** (2026-12-22): set by @po.' },
      { issue: 7, body: 'Agreed: Priority Low for this one.', by: 'lead' },
      { issue: 9, body: '**Priority `Urgent`**: closed since.' },
      { issue: 5, body: 'Priority `Urgent`, on the PR.', pr: true },
      { issue: 6, body: 'No level named here.' },
      // Raised since: the latest comment naming one is the Priority asked for
      { issue: 8, body: '**Priority `Medium`** (2026-12-21): set by @po.', at: '2026-12-21T09:00:00Z' },
      { issue: 8, body: '**Priority `High`** (2026-12-23): raised from `Medium` by @po.', at: '2026-12-23T09:00:00Z' },
    ],
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  const named = r.out.split('Priorities named in comments since 2026-12-20')[1]?.split('\n\n')[0] ?? '';
  assert.match(named, /#5 +names High \(2026-12-22, @po\), has Medium: https:\/\/github\.com\/example\/events\/issues\/5#issuecomment-50/);
  assert.match(named, /#7 +names Low \(2026-12-22, @lead\), has none/);
  assert.doesNotMatch(named, /#6|#8|#9|Urgent/);
});

test('reads only the latest comment naming a Priority on each issue', () => {
  given({
    levels: { High: [8] },
    comments: [
      { issue: 8, body: '**Priority `Medium`** (2026-12-21): set by @po.', at: '2026-12-21T09:00:00Z' },
      { issue: 8, body: '**Priority `Low`** (2026-12-22): lowered by @po.', at: '2026-12-22T09:00:00Z' },
    ],
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /#8 +names Low \(2026-12-22, @po\), has High/);
  assert.doesNotMatch(r.out, /names Medium/);
});

test("counts Seen again across the organisation and wow:'s owner, a companion's toward the issue it waits on", () => {
  given({
    hits: {
      example: [
        { repo: 'example/events', n: 80, seen: ['**Seen again in #81\'s session (2026-12-21):** a workaround.', 'Seen again in #82\'s session.', 'Not one: seen again later.'] },
        { repo: 'example/shop', n: 12, labels: ['needs: wow'], body: 'Context.\n\nWaits on: example/events#80', seen: ['**Seen again in #3\'s session (2026-12-22):** the same.'] },
      ],
      wowco: [{ repo: 'wowco/wow', n: 5, seen: ['**Seen again in #9\'s session:** hit.'] }],
    },
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /Seen again since 2026-12-20, across example's and wowco's repositories:/);
  assert.match(r.out, /#80 +3 +\(example\/events 2, example\/shop 1\)/);
  assert.match(r.out, /wowco\/wow#5 +1 +\(wowco\/wow 1\)/);
  assert.doesNotMatch(r.out, /example\/shop#12/);
  assert.match(r.out, /A search shows only what this account can read/);
  assert.match(gh.calls(), /org:example "Seen again" in:comments updated:>=2026-12-20 is:issue is:open/);
});

test('names another repository only where cite-private is on', () => {
  given({
    wowMd: '---\nrepo: example/events\nwow: wowco/wow\n---\n',
    hits: {
      example: [
        { repo: 'example/events', n: 80, seen: ['Seen again.'] },
        { repo: 'example/shop', n: 12, labels: ['needs: wow'], body: 'Waits on: example/events#80', seen: ['Seen again.'] },
      ],
      wowco: [{ repo: 'wowco/wow', n: 5, seen: ['Seen again.'] }],
    },
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /#80 +2 +\(example\/events 1, another repository 1\)/);
  assert.match(r.out, /another repository's issue +1/);
  assert.doesNotMatch(r.out, /shop|wowco\/wow/);
});

test('says each repository whose comments GitHub refused, with the permission, and fails', () => {
  given({
    hits: { example: [{ repo: 'example/events', n: 80, seen: ['Seen again.'] }, { repo: 'example/secret', n: 3, seen: ['Seen again.'] }] },
    refused: ['repos_example_secret_issues_3_comments', 'search_wowco'],
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 1);
  assert.match(r.out, /#80 +1/);
  assert.match(r.err, /example\/secret: GitHub refused its comments: the token needs Issues: Read on it/);
  assert.match(r.err, /wowco: GitHub refused the search of its repositories' issues: the token needs Issues: Read on them/);
});

test("a Priority cleared or set in other words replaces the one an older comment named", () => {
  // As one epic's comments ran: set Urgent, cleared, then set to High in a sentence
  given({
    levels: { High: [49], Medium: [50] },
    comments: [
      { issue: 49, body: '**Priority `Urgent`** (2026-12-21): set by @po (product owner).', at: '2026-12-21T09:00:00Z' },
      { issue: 49, body: '**Priority cleared** (2026-12-21): an epic has no Priority.', at: '2026-12-21T10:00:00Z' },
      { issue: 49, body: 'Priority set to High by @po (product owner), the same as its sub-issue.', at: '2026-12-22T09:00:00Z' },
      { issue: 50, body: 'Priority raised from `Low` to `Medium` by @po.', at: '2026-12-21T09:00:00Z' },
      { issue: 50, body: '**Priority cleared** (2026-12-22): set by mistake.', at: '2026-12-22T09:00:00Z' },
    ],
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(r.out, /#49/);
  assert.match(r.out, /#50 +names none \(2026-12-22, @po\), has Medium/);
});

test('reads no comment written before the day, though edited since', () => {
  given({
    levels: { Low: [5] },
    comments: [{ issue: 5, body: '**Priority `High`** (2026-12-01): set by @po.', at: '2026-12-01T09:00:00Z' }],
    hits: { example: [{ repo: 'example/events', n: 80, seen: [{ body: '**Seen again in #3\'s session:** a workaround.', at: '2026-12-02T09:00:00Z' }, 'Seen again in #4\'s session.'] }] },
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(r.out, /names High/);
  assert.match(r.out, /#80 +1 +\(example\/events 1\)/);
});

test("reads a companion's links as companions.ts does: every link where it has no Waits on: line, each once", () => {
  given({
    hits: {
      example: [
        { repo: 'example/shop', n: 12, labels: ['needs: wow'], body: 'Found in a session. See example/events#80 and https://github.com/example/events/issues/81.', seen: ['Seen again.'] },
        { repo: 'example/shop', n: 13, labels: ['needs: wow'], body: 'Waits on: example/events#80\nWaits on: example/events#80', seen: ['Seen again.'] },
      ],
    },
  });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /#80 +2 +\(example\/shop 2\)/);
  assert.match(r.out, /#81 +1 +\(example\/shop 1\)/);
});

test("says an owner GitHub can't search as that, and still prints the rest", () => {
  given({ none: OLD, hits: { example: [{ repo: 'example/events', n: 80, seen: ['Seen again.'] }] }, refused: [] });
  writeFileSync(join(fake, 'unknown_search_wowco'), '');
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 1);
  assert.match(r.out, /Oldest/);
  assert.match(r.out, /#80 +1/);
  assert.match(r.err, /wowco: GitHub can't search its repositories' issues: there's no such owner, or this account can't see it/);
});

test("refuses a priorities: that isn't a whole number, rather than taking 10", () => {
  given({ none: OLD, wowMd: WOW('sprint:\n  priorities: ten\n') });
  const r = priorities('--since', '2026-12-20');
  assert.equal(r.status, 1);
  assert.match(r.err, /WOW\.md's sprint: priorities: is "ten": how many issues with no Priority a planning takes, a whole number/);
});

test('refuses a missing or malformed day, asking GitHub nothing', () => {
  given({});
  for (const args of [[], ['--since'], ['--since', '20.12.2026'], ['--since', '2026-02-30']]) {
    const r = priorities(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.err, /Usage: priorities\.ts --since <YYYY-MM-DD>/);
  }
  assert.equal(gh.calls(), '');
});

// The step, as the skills say it
const preparing = readFileSync(join(wow, '.agents/skills/sprint/preparing.md'), 'utf8');
const step = preparing.match(/\*\*Priorities:\*\*[\s\S]*?(?=\n {3}\*\*Seen again|\n\d\. )/)?.[0] ?? '';

test("preparing.md's Priority step names its sources, its table, its record and its share", () => {
  assert.ok(step, 'no **Priorities:** step in preparing.md');
  for (const source of ['handoffs', '**Found**', 'comments naming a Priority', 'Seen again', 'advisories', 'every open issue with no Priority']) {
    assert.ok(step.includes(source), `the step names no ${source}`);
  }
  assert.match(step, /node \.agents\/skills\/sprint\/priorities\.ts --since <date>/);
  assert.match(step, /\| Issue \| Priority now \| Proposed \| Why \|/);
  assert.match(step, /row by row/);
  assert.match(step, /issue-field\.ts <n> Priority <option>/);
  assert.match(step, /\*\*Priority `<option>`\*\* \(YYYY-MM-DD\): set by @<login> \(<role>\), at <where>/);
  assert.match(step, /oldest first/);
  assert.match(step, /`priorities:`/);
  assert.match(step, /`Urgent`[^.]*current iteration[^.]*\[Grooming in between\]\(SKILL\.md#grooming-in-between\)/);
});

test('the template sets priorities: 10 under sprint:, and issues links the step', () => {
  const sprint = parse(readFileSync(join(wow, 'templates/WOW.md'), 'utf8')).data.get('sprint') as Record<string, string>;
  assert.equal(String(sprint.priorities), '10');
  const issues = readFileSync(join(wow, '.agents/skills/issues/SKILL.md'), 'utf8');
  const setting = issues.match(/### Setting Priority\n[\s\S]*?(?=\n##|$(?![\s\S]))/)?.[0] ?? '';
  assert.match(setting, /\.\.\/sprint\/preparing\.md/);
});
