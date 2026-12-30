#!/usr/bin/env node
// A stage read across the repositories on one Project (digib/wow-core#246), for grooming and the review
// (sprint, preparing.md and The review). Run from the project's root:
//   node .wow/scripts/milestones.ts
// Each repository on this Project (repos.ts's onProject; this one alone where WOW.md names no Project)
// is asked for its milestones by GitHub's REST API, each on its own. Each open stage, open until its
// milestone is closed in every repository, is printed with its open and closed counts in each repository
// and summed, the earliest due first, and with GitHub's issue search across them, its issues as a person
// reads them on GitHub. A stage closed in every one is history, not shown.
// Each repository's milestones stay its own (digib/wow-core#164): this only reads and names what
// differs, never makes or changes one. Named: an open stage a repository has no milestone for, a title
// written in other letter case, one open in one repository and closed in another, and a description
// or due date that differs. A listed clone that can't be read, or a repository GitHub refuses or doesn't
// find, fails it, named, never counted as one with no milestones.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse, type Settings } from './front-matter.ts';
import { notRead, onProject } from './repos.ts';

interface Milestone { title: string; state: 'open' | 'closed'; open_issues: number; closed_issues: number; description: string | null; due_on: string | null }
interface Held { repo: string; milestone: Milestone }

/** A repository's milestones, open and closed; what GitHub refuses or doesn't find, a line saying so */
function read(repo: string): Milestone[] | string {
  try {
    // One milestone a line, every page's, as priorities.ts reads issues
    const out = execFileSync('gh', ['api', '--paginate', `repos/${repo}/milestones?state=all&per_page=100`, '--jq', '.[] | @json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out.split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line) as Milestone);
  } catch (error) {
    return notRead(repo, 'milestones', String((error as { stderr?: string }).stderr ?? ''), `gh api repos/${repo}/milestones`);
  }
}

/** GitHub's issue search for a title across the repositories, its issues as a person reads them there:
 * the milestone's counts include its pull requests, which the search lists apart */
export const search = (title: string, repos: string[]) =>
  `https://github.com/search?type=issues&q=${encodeURIComponent([`milestone:"${title}"`, ...repos.map((r) => `repo:${r}`)].join(' '))}`;

const list = (held: Held[]) => held.map((h) => h.repo).join(', ');
const day = (due: string | null) => due ? due.slice(0, 10) : 'none';

/** Each stage, its title as the first repository writes it, with its lines; and what differs, each a line */
export function compare(repos: string[], read: Map<string, Milestone[]>): { stages: string[]; named: string[] } {
  const byTitle = new Map<string, Held[]>();
  for (const repo of repos) {
    for (const milestone of read.get(repo) ?? []) {
      const key = milestone.title.toLowerCase();
      byTitle.set(key, [...byTitle.get(key) ?? [], { repo, milestone }]);
    }
  }
  // The open stages, a stage being open until it's closed in every repository; the earliest due first,
  // as the current milestone is (issues, Milestone). A closed stage is history, not shown
  const firstDue = (held: Held[]) => held.filter((h) => h.milestone.state === 'open').map((h) => h.milestone.due_on ?? '9999').sort()[0];
  const groups = [...byTitle.values()].filter((held) => held.some((h) => h.milestone.state === 'open'))
    .sort((a, b) => firstDue(a).localeCompare(firstDue(b)));

  const stages: string[] = [];
  const named: string[] = [];
  for (const held of groups) {
    const title = held[0].milestone.title;
    const sum = (key: 'open_issues' | 'closed_issues') => held.reduce((n, h) => n + h.milestone[key], 0);
    const each = held.map((h) => `${h.repo} ${h.milestone.open_issues} and ${h.milestone.closed_issues}`).join('; ');
    stages.push(`${title}: ${sum('open_issues')} open and ${sum('closed_issues')} closed (${each})`);
    stages.push(`  On GitHub: ${search(title, repos)}`);
    if (repos.length < 2) continue;

    for (const repo of repos.filter((r) => !held.some((h) => h.repo === r))) {
      named.push(`${repo} has no milestone "${title}": every repository on the Project carries every open stage (issues, Milestone)`);
    }
    const spellings = new Map<string, Held[]>();
    for (const h of held) spellings.set(h.milestone.title, [...spellings.get(h.milestone.title) ?? [], h]);
    if (spellings.size > 1) {
      named.push(`${[...spellings].reverse().map(([t, hs]) => `"${t}" in ${list(hs)}`).join(', ')}: write the title as one`);
    }
    const closed = held.filter((h) => h.milestone.state === 'closed');
    if (closed.length) {
      named.push(`"${title}" is closed in ${list(closed)}, open in ${list(held.filter((h) => h.milestone.state === 'open'))}: the stage is open until it's closed in every one`);
    }
    const descriptions = new Map<string, Held[]>();
    for (const h of held) {
      const d = (h.milestone.description ?? '').trim();
      descriptions.set(d, [...descriptions.get(d) ?? [], h]);
    }
    if (descriptions.size > 1) {
      named.push(`"${title}"'s description differs between ${[...descriptions.values()].map(list).join(' and ')}: each is a copy of the goal the sponsor agreed (sprint, A milestone's end)`);
    }
    const dues = new Map<string, Held[]>();
    for (const h of held) dues.set(day(h.milestone.due_on), [...dues.get(day(h.milestone.due_on)) ?? [], h]);
    if (dues.size > 1) named.push(`"${title}"'s due date differs: ${[...dues].map(([d, hs]) => `${d} in ${list(hs)}`).join(', ')}`);
  }
  return { stages, named };
}

function main(): void {
  const text = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
  const here: Settings = { data: parse(text).data, text, from: text ? 'file' : 'none', note: '' };
  const own = (here.data.get('repo') as string | undefined)
    || execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const on = onProject('.', here, own);
  if (on.unread.length) {
    console.error(on.unread.join('\n'));
    process.exitCode = 1;
    return;
  }
  const found = new Map<string, Milestone[]>();
  const failed: string[] = [];
  for (const repo of on.repos) {
    const milestones = read(repo);
    if (typeof milestones === 'string') failed.push(milestones);
    else found.set(repo, milestones);
  }
  if (failed.length) {
    console.error(failed.join('\n'));
    process.exitCode = 1;
    return;
  }
  const { stages, named } = compare(on.repos, found);
  console.log(stages.length ? stages.join('\n') : `No open milestones in ${on.repos.join(', ')}.`);
  if (on.repos.length > 1) {
    console.log('');
    console.log(named.length ? named.join('\n') : 'Nothing differs between the repositories on the Project.');
  }
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error((error as Error).message.split('\n')[0]);
    process.exitCode = 1;
  }
}
