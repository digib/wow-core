#!/usr/bin/env node
// An issue's sprint on the Project WOW.md's `project:` names, set alone, its Status left as it is, and
// the Project's next sprints added (sprint, Planning and preparing.md; issues, project.md):
//   node .wow/scripts/sprint.ts <n> "Week 53"     into that sprint, by its title
//   node .wow/scripts/sprint.ts <n> --current     into the one holding today
//   node .wow/scripts/sprint.ts <n> --none        out of its sprint
//   node .wow/scripts/sprint.ts --add [count]     the next sprints, four where no count is given
// On the current repository's issue, or another's with --repo <owner>/<name>; an issue not on the
// Project yet is added to it. Setting one goes through status.ts's set(), which sets a Status and the
// sprint in one step for a planning (status.ts <n> Ready --sprint "<title>"). The field's sprints are
// what GitHub's API calls its iterations, the word the code keeps where it reads or writes them.
// --add follows the field, not WOW.md, since one Project is several repositories': the new sprints
// come after the last one, with its length, titled as it is ("Week <n>" by ISO week, "Sprint <n>" by
// the next number). Where no sprint holds today, the one holding it comes first: before a new
// Project's first one, or after a field that lapsed, whose weeks nobody planned aren't made; a break
// between two sprints is left as it is. GitHub replaces the field's whole list (updateProjectV2Field),
// so every sprint, the completed ones too, is sent back with its id: one sent without is made again,
// and its items lose their sprint. What each sprint held is said before the write, and afterwards
// every sprint is checked by its id, every new one to be there as sent, and every item to be in the
// same one (digib/wow-core#15).
import { existsSync, readFileSync } from 'node:fs';
import { parse, projectOf } from './front-matter.ts';
import { CURRENT, current, gh, iterationField, plus, Refused, set, type Wanted } from './status.ts';

const USAGE = 'Usage: sprint.ts <issue> (<title> | --current | --none) [--repo <owner>/<name>]\n       sprint.ts --add [count]';

/** The weekdays from Monday, the week's first day as ISO 8601 counts it, as the ISO weeks the titles use */
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** The sprint's length in days and its first day's ISO weekday (1 Monday to 7 Sunday), from WOW.md's `sprint` settings
 * (`sprint` skill, The sprint's length and days): a week from Monday where it says neither */
export function sprintOf(wowMd: string): { days: number; starts: number } {
  const data = parse(wowMd).data;
  const sprint = data.get('sprint');
  // Never taken for a week: the setting before digib/wow#439, or the sprint written on one line
  if (sprint === undefined && data.has('iteration')) throw new Error("WOW.md's iteration is now its sprint settings: length and starts, each on a line under sprint: (templates/WOW.md)");
  if (typeof sprint === 'string' || Array.isArray(sprint)) throw new Error("WOW.md's sprint is its settings, each on a line under it: length, starts (templates/WOW.md)");
  const settings = sprint ?? {};
  const length = settings.length ?? '1 week';
  const weeks = /^(\d+) weeks?$/i.exec(length.trim());
  if (!weeks || !Number(weeks[1])) throw new Error(`WOW.md's sprint's length "${length}": write it as 1 week, 2 weeks, …`);
  const first = settings.starts ?? 'Monday';
  const starts = WEEKDAYS.findIndex((day) => day.toLowerCase() === first.trim().toLowerCase()) + 1;
  if (!starts) throw new Error(`WOW.md's sprint's first day "${first}": a weekday, e.g. Monday`);
  return { days: Number(weeks[1]) * 7, starts };
}

/** A date's ISO week number */
export function isoWeek(day: string): number {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7);
}

export interface Iteration { id?: string; title: string; startDate: string; duration: number }

/** Whole days from one day to another, each YYYY-MM-DD */
const days = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/** The sprints to add to those there are, and what's said of them: the sprint holding today where
 * none does, then those after the last, on its cadence and titled as it is */
export function next(existing: Iteration[], count: number, today: string, field = 'The Sprint field'): { added: Iteration[]; said: string[] } {
  if (!existing.length) throw new Refused(`${field} has no sprint to continue from: add its first in the Project's settings.`);
  const last = existing.reduce((a, b) => (b.startDate > a.startDate ? b : a));
  const length = last.duration;
  const numbered = /^Sprint (\d+)$/.test(last.title);
  if (!numbered && !(/^Week \d+$/.test(last.title) && length === 7)) {
    throw new Refused(`${field}'s last sprint is "${last.title}", ${length} days: neither a week titled "Week <n>" nor "Sprint <n>", so the next one's title can't be told; add them in the Project's settings.`);
  }
  let number = Math.max(...existing.map((i) => Number(/^Sprint (\d+)$/.exec(i.title)?.[1] ?? 0)));
  const at = (slot: number): Iteration => {
    const startDate = plus(last.startDate, slot * length);
    return { title: numbered ? `Sprint ${++number}` : `Week ${isoWeek(plus(startDate, 3))}`, startDate, duration: length };
  };
  const said: string[] = [];
  const added: Iteration[] = [];
  // Today's place on the last one's cadence: 0 is the last itself, past it the field has lapsed
  const todays = Math.floor(days(last.startDate, today) / length);
  if (todays < 0 && !existing.some((i) => current(i, today))) {
    const start = plus(last.startDate, todays * length);
    const first = existing.reduce((a, b) => (b.startDate < a.startDate ? b : a));
    if (first.startDate <= today) said.push(`${field}: no sprint holds today (${today}), a break between two that's left as it is`);
    else if (numbered) said.push(`${field}: no sprint holds today (${today}), and none is numbered before "${first.title}": add it in the Project's settings`);
    else if (plus(start, length) > first.startDate) said.push(`${field}: no sprint holds today (${today}), and one from ${start} would run into "${first.title}": add it in the Project's settings`);
    else added.push(at(todays));
  }
  if (todays > 1) said.push(`${field} lapsed after "${last.title}": the new ones start from the sprint holding today, and the ${todays - 1} before it that nobody planned ${todays === 2 ? "isn't" : "aren't"} made`);
  for (let slot = Math.max(1, todays); added.length < count; slot++) added.push(at(slot));
  return { added: added.sort((a, b) => a.startDate.localeCompare(b.startDate)), said };
}

const FIELD = `query($owner:String!,$number:Int!){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){id
  fields(first:50){nodes{__typename ... on ProjectV2FieldCommon{id name}
  ... on ProjectV2IterationField{configuration{iterations{id title startDate duration} completedIterations{id title startDate duration}}}}}}}}}`;

const ITEMS = `query($owner:String!,$number:Int!,$after:String){repositoryOwner(login:$owner){... on ProjectV2Owner{projectV2(number:$number){
  items(first:100,after:$after,archivedStates:[ARCHIVED,NOT_ARCHIVED]){pageInfo{hasNextPage endCursor} nodes{id
    content{__typename ... on Issue{number repository{nameWithOwner}} ... on PullRequest{number repository{nameWithOwner}}}
    fieldValues(first:50){nodes{__typename ... on ProjectV2ItemFieldIterationValue{iterationId field{... on ProjectV2FieldCommon{id}}}}}}}}}}}`;

const UPDATE = `mutation($fieldId:ID!,$config:ProjectV2IterationFieldConfigurationInput!){updateProjectV2Field(input:{fieldId:$fieldId,iterationConfiguration:$config}){
  projectV2Field{... on ProjectV2IterationField{configuration{iterations{id title startDate duration} completedIterations{id title startDate duration}}}}}}`;

/** Each item on the Project that's in a sprint, the archived ones too: its name (#12, or owner/name#12 in another
 * repository; a draft by its id) and its sprint's id */
function held(owner: string, number: string, fieldId: string, repo: string): Map<string, { name: string; iteration: string }> {
  const found = new Map<string, { name: string; iteration: string }>();
  let after: string | undefined;
  do {
    const args = ['api', 'graphql', '-f', `query=${ITEMS}`, '-f', `owner=${owner}`, '-F', `number=${number}`, ...(after ? ['-f', `after=${after}`] : [])];
    const items = JSON.parse(gh(args, `${owner}/${number}`)).data?.repositoryOwner?.projectV2?.items;
    if (!items) throw new Refused(`${owner}/${number}: GitHub has no such Project, or this account can't see it.`);
    for (const node of items.nodes) {
      const value = node.fieldValues.nodes.find((v: { iterationId?: string; field?: { id?: string } }) => v.iterationId && v.field?.id === fieldId);
      if (!value) continue;
      const c = node.content;
      const name = c?.number ? `${c.repository.nameWithOwner === repo ? '' : c.repository.nameWithOwner}#${c.number}` : `a draft (${node.id})`;
      found.set(node.id, { name, iteration: value.iterationId });
    }
    after = items.pageInfo.hasNextPage ? items.pageInfo.endCursor : undefined;
  } while (after);
  return found;
}

const NONE = "No Project: WOW.md names none (project:), so there's no sprint to set.";

/** Adds the Project's next sprints, saying each line as it's known, so what was held is said before
 * the write */
export function add(wowMd: string, count: number, repo: string, say: (line: string) => void = console.log): void {
  const where = projectOf('', undefined, wowMd);
  if (!where) return say(NONE);
  const name = `${where.owner}/${where.number}`;
  const project = JSON.parse(gh(['api', 'graphql', '-f', `query=${FIELD}`, '-f', `owner=${where.owner}`, '-F', `number=${where.number}`], name)).data?.repositoryOwner?.projectV2;
  if (!project) throw new Refused(`${name}: GitHub has no such Project, or this account can't see it.`);
  const field = iterationField(project.fields.nodes as { id?: string; name?: string; __typename?: string }[], name);
  if (!field) throw new Refused(`${name} has no Sprint field: setup-github.ts makes it (issues, project.md).`);
  const { iterations, completedIterations } = (field as { configuration: { iterations: Iteration[]; completedIterations: Iteration[] } }).configuration;
  const existing = [...completedIterations, ...iterations].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const today = new Date().toLocaleDateString('sv');
  const { added, said } = next(existing, count, today, field.name);
  said.forEach(say);
  const length = added[0].duration;
  let agreed: number | undefined;
  try { agreed = sprintOf(wowMd).days; } catch { /* WOW.md's sprint settings are setup-github.ts's to refuse */ }
  if (agreed !== undefined && agreed !== length) say(`WOW.md's sprint is ${agreed} days and ${field.name}'s last sprint ${length}: the field is followed, being the one the Project's repositories share`);

  const before = held(where.owner, where.number, field.id!, repo);
  for (const it of existing) {
    const names = [...before.values()].filter((v) => v.iteration === it.id).map((v) => v.name);
    if (names.length) say(`${it.title} (${it.id}) holds ${names.join(', ')}`);
  }
  const config = { startDate: existing[0].startDate, duration: length, iterations: [...existing, ...added].sort((a, b) => a.startDate.localeCompare(b.startDate)) };
  const sent = JSON.stringify({ query: UPDATE, variables: { fieldId: field.id, config } });
  const answered = JSON.parse(gh(['api', 'graphql', '--input', '-'], name, true, undefined, sent));
  const now = answered.data?.updateProjectV2Field?.projectV2Field?.configuration;
  const kept: Iteration[] = now ? [...now.completedIterations, ...now.iterations] : [];
  const as = (a: Iteration, b: Iteration) => a.title === b.title && a.startDate === b.startDate && a.duration === b.duration;
  const lost = existing.filter((it) => !kept.some((k) => k.id === it.id && as(k, it)))
    .map((it) => `${it.title} (${it.id}, from ${it.startDate}) isn't there as it was`);
  const after = held(where.owner, where.number, field.id!, repo);
  const title = (id?: string) => (id ? kept.find((k) => k.id === id)?.title ?? existing.find((k) => k.id === id)?.title ?? id : 'none');
  for (const [id, was] of before) {
    const is = after.get(id)?.iteration;
    if (is !== was.iteration) lost.push(`${was.name} was in ${title(was.iteration)} (${was.iteration}) and is in ${title(is)}`);
  }
  // What's added is read from GitHub's answer, never from what was sent
  const made = added.filter((it) => kept.some((k) => as(k, it) && !existing.some((e) => e.id === k.id)));
  if (made.length) say(`${field.name}: added ${made.map((it) => `${it.title} (from ${it.startDate})`).join(', ')}`);
  lost.push(...added.filter((it) => !made.includes(it)).map((it) => `${it.title} (from ${it.startDate}) wasn't added as it was sent`));
  if (lost.length) {
    throw new Refused(`${field.name} isn't as it was before the sprints were added; set each back (sprint.ts <n> "<title>"), from what's said above:\n${lost.join('\n')}`);
  }
  say(`${existing.length} sprint${existing.length === 1 ? '' : 's'} kept by id, ${before.size} item${before.size === 1 ? '' : 's'} still in the same one`);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  try {
    const wowMd = existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : '';
    // Where there's no Project, GitHub is asked nothing, not even which repository this is
    const own = () => (parse(wowMd).data.get('repo') as string | undefined)
      || JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner'], 'the repository')).nameWithOwner as string;
    if (args[0] === '--add') {
      if (args.length > 2 || (args[1] !== undefined && !/^[1-9]\d?$/.test(args[1]))) throw new Refused(USAGE);
      if (projectOf('', undefined, wowMd)) add(wowMd, Number(args[1] ?? 4), own());
      else console.log(NONE);
    } else {
      let repo: string | undefined;
      let iteration: Wanted['sprint'];
      const rest: string[] = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '--repo' && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) repo = args[++i];
        else if (args[i] === '--current' && iteration === undefined) iteration = CURRENT;
        else if (args[i] === '--none' && iteration === undefined) iteration = null;
        else if (args[i].startsWith('--')) throw new Refused(USAGE);
        else rest.push(args[i]);
      }
      if (iteration === undefined && rest.length === 2) iteration = rest.pop();
      if (rest.length !== 1 || iteration === undefined || !/^#?\d+$/.test(rest[0]) || (repo !== undefined && !/^[^/\s]+\/[^/\s]+$/.test(repo))) throw new Refused(USAGE);
      console.log(projectOf('', undefined, wowMd) ? set(repo ?? own(), rest[0].replace(/^#/, ''), wowMd, { sprint: iteration }).join('\n') : NONE);
    }
  } catch (error) {
    if (!(error instanceof Refused) && !(error instanceof Error && /WOW\.md's project/.test(error.message))) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
