#!/usr/bin/env node
// The sprint's issue (sprint, The sprint's issue; session, Starting), found where the Project's repositories
// keep it (digib/wow-core#219). Run from the project's root:
//   node .agents/skills/sprint/sprint-issue.ts
// The open issues labelled `sprint` in each repository on this Project (repos.ts's onProject: this one and
// each listed one whose WOW.md names the same `project:`), each repository asked on its own. Each title is
// matched to the iteration of the Project whose title it starts with, the longest where several do
// (Week 12 isn't Week 1's). The sprint's issue is the current iteration's; one of a later iteration is
// being prepared; one of an earlier is to close, its iteration ended. Told by the iteration, never by a
// title's number or when it was opened, so Week 1 follows Week 53, and next week's issue, opened while
// preparing, never takes this week's check-ins. Two open for one iteration are refused, and so is a title
// that starts with no iteration's. Where WOW.md names no Project, the sprint's issue is this repository's
// newest open one, as it always was.
// It only reads. A listed clone that can't be read fails it, since whether that repository is on the
// Project can't be told; GitHub refusing a repository is said with the permission it needs, and one it
// doesn't find as absent or not visible to this account; neither is ever taken for a repository with no
// sprint's issue, and no sprint's issue is named while one can't be read.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse, projectOf, type Settings } from '../../../.wow/scripts/front-matter.ts';
import { onProject } from '../../../.wow/scripts/repos.ts';
import { current, gh as projectGh, iterationField, plus, Refused } from '../../../.wow/scripts/status.ts';

interface Found { repo: string; number: number; title: string; createdAt: string }
interface Iteration { title: string; startDate: string; duration: number }

const QUERY = `query($owner:String!,$number:Int!){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){
  fields(first:50){nodes{__typename ... on ProjectV2FieldCommon{id name}
    ... on ProjectV2IterationField{configuration{iterations{title startDate duration} completedIterations{title startDate duration}}}}}}}}}`;

/** A repository's open sprint's issues; what GitHub refuses or doesn't find, a line saying so */
function sprintIssues(repo: string): Found[] | string {
  try {
    const out = execFileSync('gh', ['issue', 'list', '-R', repo, '--label', 'sprint', '--state', 'open', '--limit', '100', '--json', 'number,title,createdAt'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return (JSON.parse(out) as Omit<Found, 'repo'>[]).map((i) => ({ repo, ...i }));
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/Could not resolve to a Repository|HTTP 404/.test(err)) {
      return `${repo}: GitHub doesn't find it: it's absent, or not visible to this account (a private repository answers so to an account that can't read it).`;
    }
    if (/HTTP 40[13]|Resource not accessible|required scopes|INSUFFICIENT_SCOPES/.test(err)) return `GitHub refused to read ${repo}'s issues: the token needs Issues: Read on it.`;
    return `gh issue list -R ${repo} failed${err ? `: ${err}` : ''}`;
  }
}

/** The iteration a title starts with, followed by its end or a character that's no letter or digit; the
 * longest where several do */
const matched = (title: string, iterations: Iteration[]) => iterations
  .filter((it) => title.startsWith(it.title) && !/^[\p{L}\p{N}]/u.test(title.slice(it.title.length)))
  .sort((a, b) => b.title.length - a.title.length)[0];

function main(): void {
  const text = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
  const here: Settings = { data: parse(text).data, text, from: text ? 'file' : 'none', note: '' };
  const own = (here.data.get('repo') as string | undefined)
    || execFileSync('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const ref = (i: Found) => `${i.repo === own ? '' : i.repo}#${i.number}`;
  const line = (i: Found) => `${ref(i)} ${i.title}`;
  const project = projectOf('', undefined, text);

  if (!project) {
    const found = sprintIssues(own);
    if (typeof found === 'string') throw new Refused(found);
    const newest = found.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    console.log(newest ? `The sprint's issue: ${line(newest)}` : `No open sprint's issue in ${own} (sprint, The sprint's issue).`);
    return;
  }

  const on = onProject('.', here, own);
  if (on.unread.length) throw new Refused(on.unread.map((l) => `${l}: whether it's on this Project can't be told`).join('\n'));
  const name = `${project.owner}/${project.number}`;
  const data = JSON.parse(projectGh(['api', 'graphql', '-f', `query=${QUERY}`, '-f', `owner=${project.owner}`, '-F', `number=${project.number}`], name)).data;
  const fields = data?.repositoryOwner?.projectV2?.fields?.nodes;
  if (!fields) throw new Refused(`${name}: GitHub has no such Project, or this account can't see it.`);
  const field = iterationField(fields as { __typename?: string; name?: string }[], name) as
    { name?: string; configuration?: { iterations?: Iteration[]; completedIterations?: Iteration[] } } | undefined;
  if (!field) throw new Refused(`${name} has no iteration field, so its sprints can't be told: setting up GitHub makes one (adoption, github.md).`);
  const iterations = [...field.configuration?.iterations ?? [], ...field.configuration?.completedIterations ?? []];

  const failed: string[] = [];
  const all: Found[] = [];
  for (const repo of on.repos) {
    const found = sprintIssues(repo);
    if (typeof found === 'string') failed.push(found);
    else all.push(...found);
  }
  if (failed.length) throw new Refused(failed.join('\n'));

  const day = new Date().toLocaleDateString('sv');
  const now = iterations.find((it) => current(it, day));
  const byIteration = new Map<Iteration, Found[]>();
  for (const issue of all) {
    const it = matched(issue.title, iterations);
    if (!it) {
      failed.push(`${ref(issue)} "${issue.title}": its title starts with no iteration's of ${name}: retitle it as WOW.md's sprint: issue: says (sprint, The sprint's issue)`);
      continue;
    }
    byIteration.set(it, [...byIteration.get(it) ?? [], issue]);
  }
  for (const [it, found] of byIteration) {
    if (found.length > 1) failed.push(`Two open sprint's issues for ${it.title}: ${found.map(ref).join(', ')}: close the one that isn't the sprint's`);
  }
  if (failed.length) throw new Refused(failed.join('\n'));

  if (!now) console.log(`No iteration of ${name} holds today: the planning gives it one (sprint, Planning)`);
  else {
    const theOne = byIteration.get(now)?.[0];
    console.log(theOne ? `The sprint's issue: ${line(theOne)}` : `No open sprint's issue for ${now.title} in ${on.repos.join(', ')}: open one from the form (sprint, The sprint's issue)`);
  }
  const sorted = [...byIteration].filter(([it]) => it !== now).sort(([a], [b]) => a.startDate.localeCompare(b.startDate));
  for (const [it, [issue]] of sorted) {
    if (it.startDate > day) console.log(`Being prepared: ${line(issue)}`);
    else console.log(`To close, ${it.title} ended ${plus(it.startDate, it.duration - 1)}: ${line(issue)}`);
  }
}

try {
  main();
} catch (error) {
  if (!(error instanceof Refused) && !(error instanceof Error && /WOW\.md's (project|repos)/.test(error.message))) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
