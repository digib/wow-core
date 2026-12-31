#!/usr/bin/env node
// An issue's Status on the Project WOW.md's `project:` names, set by the option's name, and its sprint
// with it (session, Starting and Finishing; sprint, Planning and Grooming in between; issues, project.md):
//   node .wow/scripts/status.ts <n> "In progress"                    its Status; taken during a sprint, its sprint too
//   node .wow/scripts/status.ts <n> Ready --sprint "Week 53"         Ready, in that sprint: brought into it
//   node .wow/scripts/status.ts <n> Ready --no-sprint                Ready, in none: taken out of a sprint
// On the current repository's issue, or another's with --repo <owner>/<name>. An issue not on the
// Project yet is added to it. Status moves only forward, Backlog, Ready, In progress, In review: a move
// back is skipped and said, except with --no-sprint, since leaving a sprint is meant; Done is
// refused, being the Project's workflows'. An option outside that order, a project's own, isn't guarded.
// An issue taken (In progress or In review) in no sprint is put in the current one, so the sprint's
// view shows it; one in a later sprint is left there and said, since moving it changes the plan (digib/wow-core#223).
// The sprints are the Project's one field of GitHub's iteration type, named Sprint: found by its type,
// so a Project that hasn't renamed its field yet still works (iterationField, which plan.ts shares;
// setup-github.ts --rename-sprint-field renames it). It reads before it writes, and writes nothing
// already so. The sprint alone, its Status left as it is, is sprint.ts's, which goes through set() here.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse, projectOf } from './front-matter.ts';
import { ORDER } from './project.ts';
import { tokenRefused } from './issue-field.ts';

const USAGE = 'Usage: status.ts <issue> <status> [--sprint <title> | --no-sprint] [--repo <owner>/<name>]';
/** The flags before digib/wow-core#134, each refused with the one that replaced it */
export const RENAMED: Record<string, string> = { '--iteration': '--sprint', '--no-iteration': '--no-sprint' };
export const renamed = (flag: string) => `${flag} is now ${RENAMED[flag]}, as the Project's field is named Sprint.`;

export class Refused extends Error {}

/** wow's Status options a Project's lacks, by name in any case: unguarded where they're missing
 * (setup-github.ts makes them at setup) */
export const lacks = (options: string[]) => ORDER.filter((name) => !options.some((o) => o.toLowerCase() === name.toLowerCase()));

interface Field {
  __typename?: string; id?: string; name?: string; options?: { id: string; name: string }[];
  configuration?: { iterations: Iteration[] };
}
interface Iteration { id: string; title: string; startDate?: string; duration?: number }

/** A day as YYYY-MM-DD, in local time, some days after another (plan.ts shares it) */
export const plus = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('sv');
};
/** Whether a sprint holds the day, YYYY-MM-DD */
export const current = (it: { startDate?: string; duration?: number }, day: string) =>
  Boolean(it.startDate && it.duration) && it.startDate! <= day && day < plus(it.startDate!, it.duration!);

/** The Project's one field of GitHub's iteration type, its sprints, or none; a Project with two is
 * refused, since which is the sprint can't be told */
export function iterationField<T extends Field>(fields: T[], project: string): T | undefined {
  const found = fields.filter((f) => f.__typename === 'ProjectV2IterationField');
  if (found.length > 1) throw new Refused(`${project} has more than one field of GitHub's iteration type (${found.map((f) => f.name).join(', ')}): which is the sprint can't be told; keep one (issues, project.md).`);
  return found[0];
}

/** What's said when GitHub refuses the token on a Project */
export const projectsRefused = (project: string, write: boolean) => write
  ? `GitHub refused to change ${project}'s Project: the token needs write access to Projects (a classic token's project scope, gh auth refresh -s project; a fine-grained token's organisation Projects: Read and write).`
  : `GitHub refused to read ${project}'s Project: the token needs read access to Projects (a classic token's read:project scope, gh auth refresh -s read:project; a fine-grained token's organisation Projects: Read).`;

/** An issue read, so its refusals name the issue and the permission on its repository */
interface Read { repo: string; n: string }

/** gh, run for a Project, its refusals said with the permission they need (plan.ts and setup-github.ts
 * go through it too); with issue, an issue's read, refused for the repository's Issues rather than
 * Projects; with input, what gh reads (--input -) */
export function gh(args: string[], project: string, write = false, issue?: Read, input?: string): string {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/Could not resolve to a ProjectV2/.test(err)) throw new Refused(`${project}: GitHub has no such Project, or this account can't see it.\n${err}`);
    if (issue && /Could not resolve to an? (Issue|Repository)/.test(err)) throw new Refused(`${issue.repo} has no issue #${issue.n}, or this account can't see it.\n${err}`);
    if (tokenRefused(err) || /required scopes|INSUFFICIENT_SCOPES|HTTP 40[13]/.test(err)) {
      const lacks = issue ? `GitHub refused to read ${issue.repo}'s issue #${issue.n}: the token needs Issues: Read on the repository.` : projectsRefused(project, write);
      throw new Refused(`${lacks}\n${err}`);
    }
    throw new Refused(`gh ${args.slice(0, 2).join(' ')} failed${err ? `: ${err}` : ''}`);
  }
}

/** The variables that are GraphQL's Int, sent typed (-F); every other one a string, ids of digits too */
const INTS = new Set(['number', 'n']);

const graphql = (query: string, vars: Record<string, string>, project: string, write = false, issue?: Read) =>
  JSON.parse(gh(['api', 'graphql', '-f', `query=${query}`, ...Object.entries(vars).flatMap(([k, v]) => [INTS.has(k) ? '-F' : '-f', `${k}=${v}`])], project, write, issue)).data;

const PROJECT = `query($owner:String!,$number:Int!){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){id
  fields(first:50){nodes{__typename ... on ProjectV2FieldCommon{id name} ... on ProjectV2SingleSelectField{options{id name}}
  ... on ProjectV2IterationField{configuration{iterations{id title startDate duration}}}}}}}}}`;

const ISSUE = `query($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){issue(number:$n){id
  projectItems(first:50){nodes{id project{id} fieldValues(first:50){nodes{__typename
    ... on ProjectV2ItemFieldSingleSelectValue{name field{... on ProjectV2FieldCommon{id}}}
    ... on ProjectV2ItemFieldIterationValue{title field{... on ProjectV2FieldCommon{id}}}}}}}}}}`;

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const quoted = (names: string[]) => names.map((name) => `"${name}"`).join(', ');

const NONE = "No Project: WOW.md names none (project:), so there's no Status to set.";

/** What's asked: a Status, or none to leave it; a sprint by its title, CURRENT for the one holding
 * today, null for none */
export const CURRENT = Symbol('the current sprint');
export interface Wanted { status?: string; sprint?: string | typeof CURRENT | null }
/** How sprints are added, said where one is missing */
export const ADD = 'add the next with node .wow/scripts/sprint.ts --add';

/** Sets an issue's Status where one is wanted, and its sprint where wanted (null: none), and says
 * what it did, a line each */
export function set(repo: string, issue: string, wowMd: string, wanted: Wanted): string[] {
  const where = projectOf('', undefined, wowMd);
  if (!where) return [NONE];
  const name = `${where.owner}/${where.number}`;
  const project = graphql(PROJECT, { owner: where.owner, number: where.number }, name).repositoryOwner?.projectV2;
  if (!project) throw new Refused(`${name}: GitHub has no such Project, or this account can't see it.`);
  const fields: Field[] = project.fields.nodes;

  // By its exact name, as plan.ts reads it (fieldValueByName)
  const statusField = fields.find((f) => f.__typename === 'ProjectV2SingleSelectField' && f.name === 'Status');
  let option: { id: string; name: string } | undefined;
  if (wanted.status !== undefined) {
    if (!statusField) throw new Refused(`${name} has no Status field (issues, project.md).`);
    const options = statusField.options ?? [];
    option = options.find((o) => same(o.name, wanted.status!));
    if (!option) throw new Refused(`Status has no option "${wanted.status}". It has: ${quoted(options.map((o) => o.name))}.`);
    const missing = lacks(options.map((o) => o.name));
    if (missing.length) console.error(`${name}'s Status has no ${quoted(missing)}: they aren't guarded; rename the Project's options to wow's (adoption, github.md)`);
    if (same(option.name, 'Done')) throw new Refused(`Done is set by the Project's workflows, when the issue closes or its PR merges (issues, project.md).`);
  }

  // Taken: put in the current sprint where it's in none, so the sprint's view shows it
  const taking = option !== undefined && wanted.sprint === undefined && ['In progress', 'In review'].some((s) => same(s, option!.name));
  // Two fields of the iteration type refuse a move of the sprint, never a take: its Status is still set
  const several = taking && fields.filter((f) => f.__typename === 'ProjectV2IterationField').length > 1;
  const itField = wanted.sprint === undefined && (!taking || several) ? undefined : iterationField(fields, name);
  if (wanted.sprint !== undefined && !itField) throw new Refused(`${name} has no Sprint field: setup-github.ts makes it (issues, project.md).`);
  const iterations = itField?.configuration?.iterations ?? [];
  const today = new Date().toLocaleDateString('sv');
  const iteration = typeof wanted.sprint === 'string' ? iterations.find((i) => same(i.title, wanted.sprint as string))
    : wanted.sprint === CURRENT ? iterations.find((i) => current(i, today)) : undefined;
  if (wanted.sprint !== undefined && wanted.sprint !== null && !iteration) {
    const lacking = wanted.sprint === CURRENT ? `no sprint holding today (${today})` : `no sprint "${wanted.sprint as string}"`;
    throw new Refused(`${itField!.name} has ${lacking}. It has: ${quoted(iterations.map((i) => i.title))}; ${ADD}.`);
  }

  const [owner, repoName] = repo.split('/');
  const found = graphql(ISSUE, { owner, name: repoName, n: issue }, name, false, { repo, n: issue }).repository?.issue;
  if (!found) throw new Refused(`${repo} has no issue #${issue}, or this account can't see it.`);
  type Value = { __typename: string; name?: string; title?: string; field?: { id?: string } };
  const item = found.projectItems.nodes.find((i: { project: { id: string } }) => i.project.id === project.id) as
    { id: string; fieldValues: { nodes: Value[] } } | undefined;
  const value = (field?: Field) => item?.fieldValues.nodes.find((v) => v.field?.id === field?.id);
  const was = value(statusField)?.name;
  const wasIn = itField ? value(itField)?.title : undefined;

  const said: string[] = [];
  const at = (s?: string) => ORDER.findIndex((o) => same(o, s ?? ''));
  // Leaving a sprint may move an issue back, but never out of Done, which only reopening undoes
  const back = option !== undefined && was !== undefined && at(was) >= 0 && at(option.name) >= 0 && at(option.name) < at(was) && (wanted.sprint !== null || same(was, 'Done'));
  const setStatus = option !== undefined && !back && !(was && same(was, option.name));
  // Whether the Status moved or not, a taken issue joins the sprint, unless it's Done
  const open = taking && !(was && same(was, 'Done'));
  const now = open ? iterations.find((i) => current(i, today)) : undefined;
  const later = open && wasIn ? iterations.find((i) => same(i.title, wasIn) && i.startDate && i.startDate > today) : undefined;
  const joins = open && itField && !wasIn ? now : undefined;
  const setIteration = wanted.sprint === null ? Boolean(wasIn) : iteration ? !(wasIn && same(wasIn, iteration.title)) : Boolean(joins);

  let itemId = item?.id;
  if (!itemId && (setStatus || setIteration)) {
    itemId = graphql('mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}', { p: project.id, c: found.id }, name, true)
      .addProjectV2ItemById.item.id;
    said.push(`#${issue} added to ${name}`);
  }
  if (!option) { /* its Status is left as it is */ } else if (back) said.push(`#${issue} Status: ${was}, not moved back to ${option.name} (it moves only forward; --no-sprint takes an issue out of a sprint)`);
  else if (!setStatus) said.push(`#${issue} Status: already ${option.name}`);
  else {
    graphql(`mutation($p:ID!,$i:ID!,$f:ID!,$o:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{singleSelectOptionId:$o}}){projectV2Item{id}}}`,
      { p: project.id, i: itemId!, f: statusField!.id!, o: option.id }, name, true);
    said.push(`#${issue} Status: ${option.name}${was ? ` (was ${was})` : ''}`);
  }
  if (wanted.sprint === null) {
    if (setIteration) {
      graphql('mutation($p:ID!,$i:ID!,$f:ID!){clearProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f}){projectV2Item{id}}}',
        { p: project.id, i: itemId!, f: itField!.id! }, name, true);
      said.push(`#${issue} ${itField!.name}: none (was ${wasIn})`);
    } else said.push(`#${issue} ${itField!.name}: already none`);
  } else if (iteration) {
    if (setIteration) {
      graphql(`mutation($p:ID!,$i:ID!,$f:ID!,$it:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{iterationId:$it}}){projectV2Item{id}}}`,
        { p: project.id, i: itemId!, f: itField!.id!, it: iteration.id }, name, true);
      said.push(`#${issue} ${itField!.name}: ${iteration.title}${wasIn ? ` (was ${wasIn})` : ''}`);
    } else said.push(`#${issue} ${itField!.name}: already ${iteration.title}`);
  } else if (joins) {
    graphql(`mutation($p:ID!,$i:ID!,$f:ID!,$it:String!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:{iterationId:$it}}){projectV2Item{id}}}`,
      { p: project.id, i: itemId!, f: itField!.id!, it: joins.id }, name, true);
    said.push(`#${issue} ${itField!.name}: ${joins.title}, the current one (it had none): the sprint's issue records it as taken outside the plan`);
  } else if (open && itField && !wasIn) said.push(`#${issue} ${itField.name}: none is current, so it stays in none`);
  else if (several) said.push(`#${issue}: ${name} has more than one field of GitHub's iteration type, so its sprint isn't set (issues, project.md)`);
  else if (later) {
    said.push(`#${issue} ${itField!.name}: ${later.title}, a later sprint than ${now?.title ?? 'the current one'}: it moves only once the product owner agrees`
      + (now ? ` (status.ts ${issue} "${option!.name}" --sprint "${now.title}")` : ''));
  }
  return said;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  try {
    let repo: string | undefined;
    let sprint: string | null | undefined;
    const rest: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const value = args[i + 1] !== undefined && !args[i + 1].startsWith('--');
      if (args[i] === '--repo' && value) repo = args[++i];
      else if (args[i] === '--sprint' && value && sprint === undefined) sprint = args[++i];
      else if (args[i] === '--no-sprint' && sprint === undefined) sprint = null;
      else if (Object.hasOwn(RENAMED, args[i])) throw new Refused(`${renamed(args[i])}\n${USAGE}`);
      else if (args[i].startsWith('--')) throw new Refused(USAGE);
      else rest.push(args[i]);
    }
    const [issue, status] = rest;
    if (rest.length !== 2 || !/^#?\d+$/.test(issue) || (repo !== undefined && !/^[^/\s]+\/[^/\s]+$/.test(repo))) throw new Refused(USAGE);
    const wowMd = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
    // Where there's no Project, GitHub is asked nothing, not even which repository this is
    const own = () => (parse(wowMd).data.get('repo') as string | undefined)
      || JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner'], 'the repository')).nameWithOwner as string;
    console.log(projectOf('', undefined, wowMd) ? set(repo ?? own(), issue.replace(/^#/, ''), wowMd, { status, sprint }).join('\n') : NONE);
  } catch (error) {
    if (!(error instanceof Refused) && !(error instanceof Error && /WOW\.md's project/.test(error.message))) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
