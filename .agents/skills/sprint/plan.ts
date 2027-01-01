#!/usr/bin/env node
// The sprint's plan as the Project holds it (sprint, Planning): the sprint's issues by Priority, then
// the cards' position (issues, project.md). Run from the project's root:
//   node .agents/skills/sprint/plan.ts                   the current sprint's open issues, each one
//                                                        taken or waiting said, and the next to take
//   node .agents/skills/sprint/plan.ts --snapshot        the plan as it stands, dated, for the sprint's
//                                                        issue at planning: posted by a person, never edited
//   node .agents/skills/sprint/plan.ts --sprint <title>   another sprint, as a planning before its first day
// The Project is WOW.md's `project:`; where it names none, the plan is the sprint's issue's checklist and
// this says so. The sprints are the Project's one field of GitHub's iteration type, found by its type; a
// Project with two is refused, since which is the sprint can't be told, and one whose field isn't named
// Sprint is said, with how it's renamed (project.ts's otherName, digib/wow-core#134). Taken is assigned for its work; an issue
// with a `needs:` label is waiting, whoever is assigned (session, Starting). The issues of the
// repositories on this Project (repos.ts's onProject: each listed one whose WOW.md names the same
// `project:`) are the plan's own, its title and fix command, even with `cite-private` off, each named
// owner/name#n (digib/wow-core#219); a listed clone that can't be read fails it. Another repository's issue
// is named by its reference alone, so its title never reaches a public post, and where WOW.md's
// `cite-private` is off, not even that (issues, Citing issues). PRs and draft items aren't the plan's. A
// Project that doesn't show Priority is said, its order then the cards' position alone. An open issue of
// the plan still in Backlog or No Status is named with status.ts's command that sets it Ready, since a
// planning or a grooming sets Ready with the sprint (sprint, Planning). Each issue's epic is named: its
// nearest ancestor labelled `epic`, in any case, within four levels, a group's parent passed over
// (issues, Epics), named as the plan names its repository's issues. An open issue in the sprint whose
// parent isn't labelled `epic` is a group's member, or an epic's missing its label: it's named with the
// command that takes it out of the sprint and back to Backlog, since the group is
// worked as one issue, its parent in the sprint (sprint, preparing.md, step 2; digib/wow-core#151).
// It only reads: GitHub refusing is said with the permission it needs, never taken for an empty plan.
import { existsSync, readFileSync } from 'node:fs';
import { parse, projectOf } from '../../../.wow/scripts/front-matter.ts';
import { otherName, SPRINT } from '../../../.wow/scripts/project.ts';
import { onProject } from '../../../.wow/scripts/repos.ts';
import { current, gh, iterationField, plus, Refused, RENAMED, renamed } from '../../../.wow/scripts/status.ts';

const USAGE = 'Usage: plan.ts [--snapshot] [--sprint <title>]';
/** The Priority's levels, first first (issues, Types and fields) */
const LEVELS = ['Urgent', 'High', 'Medium', 'Low'];

interface Iteration { title: string; startDate: string; duration: number; field: { id: string; name: string } }
/** An issue's parent as GitHub answers it, with its own */
interface Parent { number: number; repository: { nameWithOwner: string }; labels: { nodes: { name: string }[] }; parent: Parent | null }
interface Ref { number: number; repo: string }
interface Item {
  epic?: Ref; group?: Ref;
  number: number; title: string; state: string; notPlanned: boolean; repo: string; assignees: string[];
  labels: string[]; priority?: string; status?: string; iteration?: Iteration;
}

/** How far up an issue's parents are read for its epic */
const LEVELS_UP = 4;
const PARENT = (depth: number): string => (depth ? `parent{number repository{nameWithOwner} labels(first:30){nodes{name}} ${PARENT(depth - 1)}}` : '');
/** GitHub's labels are matched in any case */
const isEpic = (p: Parent) => p.labels.nodes.some((l) => l.name.toLowerCase() === 'epic');
/** The nearest ancestor labelled epic */
function epicOf(parent: Parent | null): Ref | undefined {
  for (let p = parent; p; p = p.parent) if (isEpic(p)) return { number: p.number, repo: p.repository.nameWithOwner };
  return undefined;
}

const QUERY = `query($owner:String!,$number:Int!,$after:String){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){
  url fields(first:50){nodes{__typename ... on ProjectV2FieldCommon{id name}}} items(first:100,after:$after,orderBy:{field:POSITION,direction:ASC}){pageInfo{hasNextPage endCursor} nodes{
    content{__typename ... on Issue{number title state stateReason repository{nameWithOwner} assignees(first:10){nodes{login}} labels(first:30){nodes{name}} ${PARENT(LEVELS_UP)}}}
    fieldValues(first:30){nodes{__typename ... on ProjectV2ItemFieldIterationValue{title startDate duration field{... on ProjectV2IterationField{id name}}}}}
    status:fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}}
    priority:fieldValueByName(name:"Priority"){__typename ... on ProjectV2ItemFieldSingleSelectValue{name}
      ... on ProjectV2ItemIssueFieldValue{issueFieldValue{... on IssueFieldSingleSelectValue{name}}}}}}}}}}`;

/** Every issue on the Project, in the cards' order, a page at a time */
function items(owner: string, number: string): { url: string; priority: boolean; field?: string; items: Item[] } {
  const found: Item[] = [];
  let url = '';
  let priority = false;
  let named: string | undefined;
  let after: string | undefined;
  do {
    const args = ['api', 'graphql', '-f', `query=${QUERY}`, '-f', `owner=${owner}`, '-F', `number=${number}`, ...(after ? ['-f', `after=${after}`] : [])];
    const project = JSON.parse(gh(args, `${owner}/${number}`)).data?.repositoryOwner?.projectV2;
    if (!project) throw new Refused(`${owner}/${number}: GitHub has no such Project, or this account can't see it.`);
    url = project.url;
    priority ||= project.fields.nodes.some((f: { name?: string }) => f.name === 'Priority');
    const field = iterationField(project.fields.nodes as { __typename?: string; id?: string; name?: string }[], `${owner}/${number}`);
    named = field?.name;
    for (const node of project.items.nodes) {
      const c = node.content;
      if (c?.__typename !== 'Issue') continue;
      const iteration = node.fieldValues.nodes.find((v: Iteration & { __typename: string }) => v.__typename === 'ProjectV2ItemFieldIterationValue' && v.field?.id === field?.id);
      const parent: Parent | null = c.parent ?? null;
      found.push({
        epic: epicOf(parent),
        group: parent && !isEpic(parent) ? { number: parent.number, repo: parent.repository.nameWithOwner } : undefined,
        number: c.number, title: c.title, state: c.state, notPlanned: c.stateReason === 'NOT_PLANNED', repo: c.repository.nameWithOwner,
        assignees: c.assignees.nodes.map((a: { login: string }) => a.login),
        labels: c.labels.nodes.map((l: { name: string }) => l.name),
        priority: node.priority?.name ?? node.priority?.issueFieldValue?.name,
        status: node.status?.name,
        iteration,
      });
    }
    after = project.items.pageInfo.hasNextPage ? project.items.pageInfo.endCursor : undefined;
  } while (after);
  return { url, priority, field: named, items: found };
}

const rank = (item: Item) => (item.priority && LEVELS.includes(item.priority) ? LEVELS.indexOf(item.priority) : LEVELS.length);
const waiting = (item: Item) => item.labels.filter((l) => l.startsWith('needs:'));
const taken = (item: Item) => item.assignees.length > 0 && waiting(item).length === 0;
const closedAs = (item: Item) => (item.notPlanned ? 'closed as not planned' : 'closed');

/** "UTC+02:00", the local offset */
function offset(date: Date): string {
  const minutes = -date.getTimezoneOffset();
  const abs = Math.abs(minutes);
  return `UTC${minutes < 0 ? '-' : '+'}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

function main(): void {
  const args = process.argv.slice(2);
  let snapshot = false;
  let wanted: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--snapshot') snapshot = true;
    else if (args[i] === '--sprint' && args[i + 1]) wanted = args[++i];
    else if (Object.hasOwn(RENAMED, args[i])) throw new Refused(`${renamed(args[i])}\n${USAGE}`);
    else throw new Refused(USAGE);
  }
  const wowMd = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
  const project = projectOf('', undefined, wowMd);
  if (!project) {
    console.log("No Project: WOW.md names none (project:), so the plan is the sprint's issue's checklist (sprint, The sprint's issue).");
    return;
  }
  const settings = parse(wowMd).data;
  const name = `${project.owner}/${project.number}`;
  const own = (settings.get('repo') as string | undefined) || gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], name).trim();
  const citeOthers = settings.get('cite-private') === 'on';
  const on = onProject('.', { data: settings, text: wowMd, from: 'file', note: '' }, own);
  if (on.unread.length) throw new Refused(on.unread.join('\n'));
  const all = items(project.owner, project.number);
  if (!all.priority) console.error(`${name} shows no Priority field, so the order is the cards' position alone: add the organisation's Priority to the Project (issues, project.md).`);
  if (all.field !== undefined && all.field.toLowerCase() !== SPRINT.toLowerCase()) console.error(otherName(name, all.field));
  const day = new Date().toLocaleDateString('sv');
  const chosen = all.items.filter((item) => item.iteration && (wanted ? item.iteration.title === wanted : current(item.iteration, day)));
  if (!chosen.length) {
    console.log(`No issue of ${name} is in ${wanted ?? 'the current sprint'}: the planning gives each chosen issue its sprint (sprint, Planning).`);
    return;
  }
  const it = chosen[0].iteration!;
  // Stable: within a level, the cards' order stays
  const plan = chosen.map((item, at) => ({ item, at })).sort((a, b) => rank(a.item) - rank(b.item) || a.at - b.at).map(({ item }) => item);
  const ours = (item: Ref) => on.repos.some((r) => r.toLowerCase() === item.repo.toLowerCase());
  const shown = (item: Ref) => item.repo === own || ours(item) || citeOthers;
  const ref = (item: Ref) => (item.repo === own ? `#${item.number}` : shown(item) ? `${item.repo}#${item.number}` : "another repository's issue");
  const epic = (item: Item) => (!item.epic ? [] : [shown(item.epic) ? `epic ${ref(item.epic)}` : 'epic in another repository']);

  if (snapshot) {
    const now = new Date();
    const time = `${now.toLocaleDateString('sv')} ${now.toTimeString().slice(0, 5)} (${offset(now)})`;
    console.log(`**The plan at planning, ${time}**, from [the Project](${all.url})'s ${it.title}, by ${all.priority ? 'Priority, then ' : ''}the cards' position. Not edited after: what comes in or leaves is a grooming's comment (sprint, Grooming in between).\n`);
    plan.forEach((item, i) => {
      const notes = [item.priority ? `\`${item.priority}\`` : 'no Priority', ...(item.state === 'OPEN' ? [] : [closedAs(item)]), ...epic(item)];
      console.log(`${i + 1}. ${ref(item)} (${notes.join(', ')})`);
    });
    return;
  }

  console.log(`${it.title} (${it.startDate} to ${plus(it.startDate, it.duration - 1)}) of ${name}, by Priority, then the cards' position:`);
  const open = plan.filter((item) => item.state === 'OPEN');
  const width = Math.max(...open.map((item) => ref(item).length)) + 1;
  for (const item of open) {
    const why = waiting(item).length ? `waiting: ${waiting(item).join(', ')}` : taken(item) ? `taken by ${item.assignees.map((a) => `@${a}`).join(', ')}` : '';
    const title = ours(item) ? item.title : '';
    console.log(`  ${ref(item).padEnd(width)} ${(item.priority ?? '(none)').padEnd(8)} ${[title, why, ...epic(item)].filter(Boolean).join(', ')}`);
  }
  const closed = plan.filter((item) => item.state !== 'OPEN');
  if (closed.length) console.log(`Closed: ${closed.map((item) => (item.notPlanned ? `${ref(item)} (not planned)` : ref(item))).join(', ')}`);
  // A group's member is named only to take out, below: never to set Ready, nor as the next to take
  const behind = open.filter((item) => !item.group && (!item.status || item.status.toLowerCase() === 'backlog'));
  if (behind.length) {
    console.log("Not Ready on the board, though planned: set each Ready (sprint, Planning)");
    const at = Math.max(...behind.map((item) => ref(item).length)) + 1;
    for (const item of behind) {
      const fix = item.repo === own ? `node .wow/scripts/status.ts ${item.number} Ready`
        : shown(item) ? `node .wow/scripts/status.ts --repo ${item.repo} ${item.number} Ready` : 'set it Ready from its own repository';
      console.log(`  ${ref(item).padEnd(at)} ${(item.status ?? 'no Status').padEnd(10)} ${fix}`);
    }
  }
  const grouped = open.filter((item) => item.group);
  if (grouped.length) {
    console.log("In the sprint though its parent isn't labelled epic: a group, worked as one issue (sprint, preparing.md), so take each out, or an epic missing its label, so label it");
    const at = Math.max(...grouped.map((item) => ref(item).length)) + 1;
    const of = Math.max(...grouped.map((item) => ref(item.group!).length)) + 4;
    for (const item of grouped) {
      const fix = item.repo === own ? `node .wow/scripts/status.ts ${item.number} Backlog --no-sprint`
        : shown(item) ? `node .wow/scripts/status.ts --repo ${item.repo} ${item.number} Backlog --no-sprint` : 'take it out from its own repository';
      console.log(`  ${ref(item).padEnd(at)} ${`of ${ref(item.group!)}`.padEnd(of)} ${fix}`);
    }
  }
  const next = open.find((item) => !item.group && !taken(item) && !waiting(item).length);
  console.log(next ? `Next: ${ref(next)}` : 'Next: none open and untaken: the plan is done early (sprint, Grooming in between)');
}

try {
  main();
} catch (error) {
  if (!(error instanceof Refused) && !(error instanceof Error && /WOW\.md's (project|repos)/.test(error.message))) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
