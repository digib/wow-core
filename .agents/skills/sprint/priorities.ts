#!/usr/bin/env node
// What the grooming before a planning reads of GitHub for the product owner's Priorities (sprint,
// preparing.md, Priorities). Run from the project's root, the day being the last planning's:
//   node .agents/skills/sprint/priorities.ts --since <YYYY-MM-DD>
// Three lists:
// - the open issues with no Priority, oldest first, epics and the sprint's issues left out (they have
//   none by rule: issues, Milestone), as many as WOW.md's sprint: priorities: says, 10 by default;
// - on each of the repository's open issues, the latest comment since the day that names a Priority,
//   where the issue has another or none, with the one it has now;
// - the "Seen again" comments since the day (session's handoff-comment.md) on the open issues of every
//   repository of this one's owner and of WOW.md's wow: owner, each issue with its total and the
//   repositories it was seen in. A companion's (labelled `needs: wow`) count toward each issue its
//   `Waits on:` line names, as companions.ts reads it; without one, it stays its own.
// Another repository is named only where WOW.md's cite-private is on (issues, Citing issues), and its
// issues' titles never. Comments are read from the day on by when they were written, an edit since
// not counting again, the day starting at midnight UTC. It only reads: what GitHub refused is said with
// the permission it needs, and the run fails, since a count missing a repository isn't the count; a
// refusal of the repository's own issues ends it, another repository's or owner's is said and the rest
// still printed.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { waits } from '../../../.wow/scripts/companions.ts';
import { parse } from '../../../.wow/scripts/front-matter.ts';

const USAGE = 'Usage: priorities.ts --since <YYYY-MM-DD>, the day of the last planning';
const LEVELS = ['Urgent', 'High', 'Medium', 'Low'];
/** How many issues with no Priority a planning takes, where WOW.md says none (sprint, preparing.md) */
export const TAKE = 10;
/** A comment naming a Priority: "**Priority `High`**", the form the step records, or in a sentence:
 * "Priority High", "Priority set to High", "Priority raised from `Low` to `Medium`" */
const NAMED = new RegExp(`\\bPriority\\**\\s+(?:(?:set|raised|lowered|changed)\\s+(?:from\\s+\`?\\w+\`?\\s+)?to\\s+)?\`?(${LEVELS.join('|')})\\b`);
/** A comment emptying it: "**Priority cleared**", "Priority was cleared" */
const CLEARED = /\bPriority\**\s+(?:was\s+)?cleared\b/;
/** A "Seen again" comment, by its opening (session's handoff-comment.md) */
const SEEN = /^\**Seen again\b/;
const REF = /(?<![\w.-])([\w.-]+\/[\w.-]+)(?:#|\/issues\/)(\d+)\b/g;

class Refused extends Error {}

/** gh, its refusal said as what's refused and the permission it needs, and GitHub not finding what's
 * asked for (a search's 422, a GraphQL "Could not resolve") as missing says */
function gh(args: string[], refused: string, missing?: string): string {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/HTTP 40[13]|Resource not accessible|required scopes|INSUFFICIENT_SCOPES/.test(err)) throw new Refused(`${refused}\n${err}`);
    if (missing && /HTTP 422|Could not resolve/.test(err)) throw new Refused(`${missing}\n${err}`);
    throw new Refused(`gh ${args.filter((a) => !a.startsWith('-')).slice(0, 2).join(' ')} failed${err ? `: ${err}` : ''}`);
  }
}

/** gh's output after --jq '... | @json': one JSON value a line */
const values = <T>(out: string): T[] => out.split('\n').filter(Boolean).map((l) => JSON.parse(l) as T);

/** A day GitHub and the calendar both have */
const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);

function main(): number {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--since' || !isDay(args[1])) throw new Refused(USAGE);
  const since = args[1];
  const settings = parse(existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '').data;
  const repo = (settings.get('repo') as string | undefined) || gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], 'GitHub refused to read this repository: the token needs Metadata: Read on it.').trim();
  const owner = repo.split('/')[0];
  const wow = settings.get('wow');
  const owners = [...new Set([owner, ...(typeof wow === 'string' && wow.includes('/') ? [wow.split('/')[0]] : [])].map((o) => o.toLowerCase()))];
  const sprint = settings.get('sprint');
  const set = sprint && typeof sprint === 'object' ? (sprint as Record<string, unknown>).priorities : undefined;
  if (set !== undefined && !/^\d+$/.test(String(set))) throw new Refused(`WOW.md's sprint: priorities: is "${set}": how many issues with no Priority a planning takes, a whole number (sprint, preparing.md).`);
  const take = set === undefined ? TAKE : Number(set);
  const cite = settings.get('cite-private') === 'on';
  const own = (r: string) => r.toLowerCase() === repo.toLowerCase();
  const ref = (r: string, n: number | string) => (own(r) ? `#${n}` : cite ? `${r}#${n}` : "another repository's issue");
  const where = (r: string) => (own(r) || cite ? r : 'another repository');
  const issues = `GitHub refused to read ${repo}'s issues: the token needs Issues: Read on it.`;
  let failed = 0;

  // The open issues with no Priority, oldest first
  const none: { number: number; title: string; createdAt: string }[] = JSON.parse(gh(['issue', 'list', '-R', repo, '--state', 'open', '--limit', '1000',
    '--search', 'no:field.priority -label:sprint -label:epic', '--json', 'number,title,createdAt'], issues));
  none.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const said = set === undefined ? "the default; WOW.md's sprint: priorities: sets another" : `WOW.md's sprint: priorities: ${take}`;
  console.log(`${none.length} open issues have no Priority: the oldest ${take} for this planning (${said}):`);
  const width = Math.max(0, ...none.map((i) => String(i.number).length)) + 2;
  for (const i of none.slice(0, take)) console.log(`  ${`#${i.number}`.padEnd(width)} ${i.createdAt.slice(0, 10)}  ${i.title}`);

  // Each open issue's Priority now; one in no list is closed
  const has = new Map<number, string>(none.map((i) => [i.number, 'none']));
  for (const level of LEVELS) {
    const list: { number: number }[] = JSON.parse(gh(['issue', 'list', '-R', repo, '--state', 'open', '--limit', '1000', '--search', `field.priority:${level}`, '--json', 'number'], issues));
    for (const i of list) has.set(i.number, level);
  }
  const from = `${since}T00:00:00Z`;
  const comments = values<[string, string, string, string, string]>(gh(['api', `repos/${repo}/issues/comments?since=${since}T00:00:00Z&per_page=100`, '--paginate',
    '--jq', '.[] | [.issue_url, .html_url, .created_at, .user.login, .body] | @json'], issues));
  console.log(`\nPriorities named in comments since ${since}, not set:`);
  // The latest comment naming one on each open issue, which a later raise or lowering replaces
  const latest = new Map<number, { level: string; url: string; at: string; by: string }>();
  for (const [issueUrl, url, at, by, body] of comments) {
    const level = NAMED.exec(body)?.[1] ?? (CLEARED.test(body) ? 'none' : undefined);
    const n = Number(issueUrl.split('/').pop());
    if (!level || at < from || url.includes('/pull/') || !has.has(n)) continue;
    if (!latest.has(n) || latest.get(n)!.at <= at) latest.set(n, { level, url, at, by });
  }
  let named = 0;
  for (const [n, c] of latest) {
    const now = has.get(n)!;
    if (now === c.level) continue;
    named++;
    console.log(`  #${n}  names ${c.level} (${c.at.slice(0, 10)}, @${c.by}), has ${now}: ${c.url}`);
  }
  if (!named) console.log('  none');

  // "Seen again", across the owners' repositories, by the issue each counts toward
  const counts = new Map<string, { repo: string; n: number; from: Map<string, number> }>();
  const count = (r: string, n: number, from: string, k: number) => {
    const key = `${r.toLowerCase()}#${n}`;
    const entry = counts.get(key) ?? { repo: r, n, from: new Map() };
    entry.from.set(from, (entry.from.get(from) ?? 0) + k);
    counts.set(key, entry);
  };
  for (const o of owners) {
    let hits: [string, number, string[], string][];
    try {
      hits = values(gh(['api', '-X', 'GET', 'search/issues', '-f', `q=org:${o} "Seen again" in:comments updated:>=${since} is:issue is:open`, '-f', 'per_page=100', '--paginate',
        '--jq', '.items[] | [.repository_url, .number, [.labels[].name], (.body // "")] | @json'], `${o}: GitHub refused the search of its repositories' issues: the token needs Issues: Read on them.`,
        `${o}: GitHub can't search its repositories' issues: there's no such owner, or this account can't see it.`));
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      console.error(error.message);
      failed = 1;
      continue;
    }
    for (const [repositoryUrl, n, labels, body] of hits) {
      const r = repositoryUrl.split('/').slice(-2).join('/');
      let seen: [string, string][];
      try {
        seen = values<[string, string]>(gh(['api', `repos/${r}/issues/${n}/comments?since=${from}&per_page=100`, '--paginate', '--jq', '.[] | [.body, .created_at] | @json'],
          `${r}: GitHub refused its comments: the token needs Issues: Read on it.`));
      } catch (error) {
        if (!(error instanceof Refused)) throw error;
        console.error(error.message);
        failed = 1;
        continue;
      }
      const k = seen.filter(([b, at]) => at >= from && SEEN.test(b)).length;
      if (!k) continue;
      // A companion's, toward what its Waits on: lines name, or every link where it has none, each once,
      // as companions.ts reads it
      const marked = waits(body);
      const read = labels.includes('needs: wow') ? (marked.length ? marked.join('\n') : body) : '';
      const targets = [...new Map([...read.matchAll(REF)].map((m) => [`${m[1].toLowerCase()}#${m[2]}`, { repo: m[1], n: Number(m[2]) }])).values()];
      if (!targets.length) count(r, n, r, k);
      for (const t of targets) count(t.repo, t.n, r, k);
    }
  }
  console.log(`\nSeen again since ${since}, across ${owners.map((o) => `${o}'s`).join(' and ')} repositories:`);
  const rows = [...counts.values()].map((e) => ({ ...e, total: [...e.from.values()].reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total);
  const at = Math.max(0, ...rows.map((e) => ref(e.repo, e.n).length)) + 1;
  for (const e of rows) {
    const from = new Map<string, number>();
    for (const [r, k] of e.from) from.set(where(r), (from.get(where(r)) ?? 0) + k);
    console.log(`  ${ref(e.repo, e.n).padEnd(at)} ${String(e.total).padEnd(3)} (${[...from].map(([r, k]) => `${r} ${k}`).join(', ')})`);
  }
  if (!rows.length) console.log('  none');
  console.log("  A search shows only what this account can read: a repository it can't see isn't counted, nor said.");
  return failed;
}

try {
  process.exitCode = main();
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
