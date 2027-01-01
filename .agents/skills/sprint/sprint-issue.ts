#!/usr/bin/env node
// The sprint's issue (sprint, The sprint's issue; session, Starting), found where the Project's repositories
// keep it (digib/wow-core#219). Run from the project's root:
//   node .agents/skills/sprint/sprint-issue.ts
// The open issues labelled `sprint` in each repository on this Project (repos.ts's onProject: this one and
// each listed one whose WOW.md names the same `project:`), each repository asked on its own. Each title is
// matched to the sprint of the Project whose title it starts with, the longest where several do
// (Week 12 isn't Week 1's). The sprint's issue is the current sprint's; one of a later sprint is
// being prepared; one of an earlier is to close, its sprint ended. Told by the Project's sprint, never by a
// title's number or when it was opened, so Week 1 follows Week 53, and next week's issue, opened while
// preparing, never takes this week's check-ins. Two open for one sprint are refused, and so is a title
// that starts with no sprint's. Where WOW.md names no Project, the sprint's issue is this repository's
// newest open one, as it always was, and an older open one is said to be open too: with no Project,
// whether its sprint ended can't be told.
// One to close, or open too, is said with its Review or Retro still empty, each a section of its body
// as the form renders it: a bare heading, `_No response_`, or only the Retro's line the form prefills,
// unticked. So is
// the current sprint's, on the line of the one being prepared, since the next planning comes after its
// retro (sprint, preparing.md, step 1). A meeting WOW.md's sprint: drops (review: none) is never empty.
// The bodies come in the same list of issues, one call for each repository (digib/wow-core#188).
// It only reads. A listed clone that can't be read fails it, since whether that repository is on the
// Project can't be told; GitHub refusing a repository is said with the permission it needs, and one it
// doesn't find as absent or not visible to this account; neither is ever taken for a repository with no
// sprint's issue, and no sprint's issue is named while one can't be read.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse, projectOf, type Settings } from '../../../.wow/scripts/front-matter.ts';
import { notRead, onProject } from '../../../.wow/scripts/repos.ts';
import { current, gh as projectGh, iterationField, plus, Refused } from '../../../.wow/scripts/status.ts';

interface Found { repo: string; number: number; title: string; createdAt: string; body?: string }
interface Iteration { title: string; startDate: string; duration: number }

const QUERY = `query($owner:String!,$number:Int!){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){
  fields(first:50){nodes{__typename ... on ProjectV2FieldCommon{id name}
    ... on ProjectV2IterationField{configuration{iterations{title startDate duration} completedIterations{title startDate duration}}}}}}}}}`;

/** A repository's open sprint's issues; what GitHub refuses or doesn't find, a line saying so */
function sprintIssues(repo: string): Found[] | string {
  try {
    const out = execFileSync('gh', ['issue', 'list', '-R', repo, '--label', 'sprint', '--state', 'open', '--limit', '100', '--json', 'number,title,createdAt,body'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return (JSON.parse(out) as Omit<Found, 'repo'>[]).map((i) => ({ repo, ...i }));
  } catch (error) {
    return notRead(repo, 'issues', String((error as { stderr?: string }).stderr ?? ''), `gh issue list -R ${repo}`);
  }
}

/** The sprint a title starts with, followed by its end or a character that's no letter or digit; the
 * longest where several do, and of those with one title (Week 1, a year apart), the latest */
const matched = (title: string, iterations: Iteration[]) => iterations
  .filter((it) => title.startsWith(it.title) && !/^[\p{L}\p{N}]/u.test(title.slice(it.title.length)))
  .sort((a, b) => b.title.length - a.title.length || b.startDate.localeCompare(a.startDate))[0];

/** The form's labels, each a `### ` heading in the body it renders (.github/ISSUE_TEMPLATE/sprint.yml) */
const LABELS = ['Last sprint', "This sprint's plan", 'Open decisions', 'Check-ins', 'Review', 'Retro'];

/** A section of a body as the form renders it, from its heading to the next of the form's, so a `### `
 * of its own text stays in it; the last where the heading is quoted earlier; undefined where there's none */
const sectionOf = (body: string, heading: string) => [...body.matchAll(new RegExp(
  `^### ${heading}[ \\t]*\\r?$([\\s\\S]*?)(?=^### (?:${LABELS.join('|')})[ \\t]*\\r?$|(?![\\s\\S]))`, 'gm'))].at(-1)?.[1];

/** Whether a section holds nothing written: no section, a bare heading, `_No response_`, or only the
 * Retro's line the form prefills (`- [ ] Rules said twice…`), unticked, its wrapped lines with it */
function blank(text: string | undefined): boolean {
  let prefilled = false;
  return !text?.split(/\r?\n/).filter((l) => {
    if (/^\s*[-*] \[ \] Rules said twice\b/.test(l)) return !(prefilled = true);
    if (prefilled && /^\s+\S/.test(l)) return false;
    prefilled = false;
    return !/^\s*_No response_\s*$/.test(l);
  }).join('').trim();
}

/** The sections of an issue's body still empty, of the meetings WOW.md's sprint: doesn't drop */
const emptyOf = (issue: Found, kept: string[]) => kept.filter((h) => blank(sectionOf(issue.body ?? '', h)));

/** What an issue to close still lacks, as its line's end */
const lacking = (issue: Found, kept: string[]) => {
  const empty = emptyOf(issue, kept);
  return empty.length ? `; its ${empty.join(' and ')} ${empty.length > 1 ? 'are' : 'is'} empty, written before it closes (sprint, The sprint's issue)` : '';
};

function main(): void {
  const text = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
  const here: Settings = { data: parse(text).data, text, from: text ? 'file' : 'none', note: '' };
  const own = (here.data.get('repo') as string | undefined)
    || projectGh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], 'the repository').trim();
  const ref = (i: Found) => `${i.repo === own ? '' : i.repo}#${i.number}`;
  const line = (i: Found) => `${ref(i)} ${i.title}`;
  const project = projectOf('', undefined, text);
  const sprint = here.data.get('sprint') as { [key: string]: string } | undefined;
  const kept = ['Review', 'Retro'].filter((h) => sprint?.[h.toLowerCase()]?.trim() !== 'none');

  if (!project) {
    const found = sprintIssues(own);
    if (typeof found === 'string') throw new Refused(found);
    const [newest, ...older] = found.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    console.log(newest ? `The sprint's issue: ${line(newest)}` : `No open sprint's issue in ${own} (sprint, The sprint's issue).`);
    for (const issue of older.reverse()) console.log(`Also open: ${line(issue)}${lacking(issue, kept)}`);
    return;
  }

  const on = onProject('.', here, own);
  if (on.unread.length) throw new Refused(on.unread.join('\n'));
  const name = `${project.owner}/${project.number}`;
  const data = JSON.parse(projectGh(['api', 'graphql', '-f', `query=${QUERY}`, '-f', `owner=${project.owner}`, '-F', `number=${project.number}`], name)).data;
  const fields = data?.repositoryOwner?.projectV2?.fields?.nodes;
  if (!fields) throw new Refused(`${name}: GitHub has no such Project, or this account can't see it.`);
  const field = iterationField(fields as { __typename?: string; name?: string }[], name) as
    { name?: string; configuration?: { iterations?: Iteration[]; completedIterations?: Iteration[] } } | undefined;
  if (!field) throw new Refused(`${name} has no Sprint field, so its sprints can't be told: setting up GitHub makes one (adoption, github.md).`);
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
      failed.push(`${ref(issue)} "${issue.title}": its title starts with no sprint's of ${name}: retitle it as WOW.md's sprint: issue: says (sprint, The sprint's issue)`);
      continue;
    }
    byIteration.set(it, [...byIteration.get(it) ?? [], issue]);
  }
  for (const [it, found] of byIteration) {
    if (found.length > 1) failed.push(`Two open sprint's issues for ${it.title}: ${found.map(ref).join(', ')}: close the one that isn't the sprint's`);
  }
  if (failed.length) throw new Refused(failed.join('\n'));

  const theOne = now ? byIteration.get(now)?.[0] : undefined;
  if (!now) console.log(`No sprint of ${name} holds today: the planning gives it one (sprint, Planning)`);
  else {
    console.log(theOne ? `The sprint's issue: ${line(theOne)}` : `No open sprint's issue for ${now.title} in ${on.repos.join(', ')}: open one from the form (sprint, The sprint's issue)`);
  }
  const sorted = [...byIteration].filter(([it]) => it !== now).sort(([a], [b]) => a.startDate.localeCompare(b.startDate));
  // The current sprint's empty sections, said once, on the next sprint's line: it's that planning that waits
  let empty = theOne && now ? emptyOf(theOne, kept) : [];
  for (const [it, [issue]] of sorted) {
    if (it.startDate > day) {
      const waits = empty.length ? `; ${now?.title}'s ${ref(theOne as Found)} has its ${empty.join(' and ')} empty: ${it.title}'s planning comes after ${empty.length > 1 ? 'them' : 'it'} (sprint, preparing.md, step 1)` : '';
      console.log(`Being prepared: ${line(issue)}${waits}`);
      empty = [];
    } else console.log(`To close, ${it.title} ended ${plus(it.startDate, it.duration - 1)}: ${line(issue)}${lacking(issue, kept)}`);
  }
}

try {
  main();
} catch (error) {
  if (!(error instanceof Refused) && !(error instanceof Error && /WOW\.md's (project|repos)/.test(error.message))) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
