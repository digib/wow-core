#!/usr/bin/env node
// Sets a repository up for the way of working (adoption skill): checks the organisation's issue types
// and fields, makes the labels (type labels only where there are no issue types), labels the open
// issues with sub-issues `epic`, makes a `team:` label for each role the WOW.md agreed
// (and `needs: designer` with a designer), and makes its Project's Sprint field of the sprint's
// length, from its next first day (WOW.md's sprint), the organisation's Priority on it, wow's Status
// options and views, and names the workflows wow needs that are off (#141); and for each tracker's key the autolink that
// links it there (WOW.md's keys), and where WOW.md's ci is on, the ruleset requiring wow's check (wow-check.yml) on
// the default branch. Safe to run again: what exists is left as it is,
// but a week label, the sprint's before digib/wow#439, is renamed sprint.
// Where the Project has several repositories (WOW.md's repos: whose WOW.md names the same project:), each is
// set up from its own checkout: this one names each other that isn't set up yet, links its own repository to
// the Project, names each one's Auto-add to project: <repo> that's missing or off, and counts its own open
// issues that aren't on the Project (digib/wow-core#218).
//
//   node scripts/setup-github.ts <owner>/<repo> [project number] [WOW.md file]
//
// The roles and the sprint come from the WOW.md file when it's given (a project still on its adoption
// branch, whose WOW.md isn't on the default branch yet), otherwise from the repository's default branch.
// The Project is the number given, otherwise WOW.md's `project:`; a project planning by milestone has
// neither, and the Project's step is skipped (digib/wow#387).
//
// Needs the GitHub CLI signed in, with the project scope where there's a Project: gh auth refresh -s project
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { keysOf } from '../.wow/scripts/check-message.ts';
import { ciOn, parse, projectOf } from '../.wow/scripts/front-matter.ts';
import { tokenLacks, tokenRefused } from '../.wow/scripts/issue-field.ts';
import { isoWeek, sprintOf } from '../.wow/scripts/sprint.ts';
import { AUTO_ADD, AUTO_ADD_FILTER, autoAdd, bySprint, filtersBy, OFF, ORDER, otherName, SPRINT, type View, VIEWS, WORKFLOWS as NEEDED } from '../.wow/scripts/project.ts';
import { repos as listed, sameProject } from '../.wow/scripts/repos.ts';
import { gh as projectGh, lacks } from '../.wow/scripts/status.ts';

const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' }).trim();

/** The organisation's issue types or fields, their names one a line: '' only where GitHub answers there
 * are none (404: a personal account); any other failure, the token refused among them, is an error,
 * never taken for none */
export function orgNames(owner: string, what: 'issue-types' | 'issue-fields'): string {
  try {
    return execFileSync('gh', ['api', `orgs/${owner}/${what}`, '--jq', '.[].name'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/\(HTTP 404\)/.test(err)) return '';
    if (tokenRefused(err)) throw new Error(tokenLacks(owner, what === 'issue-types' ? 'Issue types' : 'Issue fields'));
    throw new Error(`Couldn't read ${owner}'s ${what.replace('-', ' ')}: ${err || (error as Error).message}`);
  }
}

/** The node id of an organisation's issue field by its name: '' where there's none, or the owner is a
 * personal account (404); a refused read names the permission it needs, never taken for none */
export function orgFieldId(owner: string, name: string): string {
  try {
    return execFileSync('gh', ['api', `orgs/${owner}/issue-fields`, '--jq', `.[] | select(.name == "${name}") | .node_id`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/\(HTTP 404\)/.test(err)) return '';
    if (tokenRefused(err)) throw new Error(tokenLacks(owner, 'Issue fields'));
    throw new Error(`Couldn't read ${owner}'s issue fields: ${err || (error as Error).message}`);
  }
}

/** The Project's first four sprints: those from the next first day after today, as YYYY-MM-DD,
 * a one-week sprint titled by the ISO week most of it falls in ("Week 45"), which is its fourth day's,
 * a longer one by its number ("Sprint 1") */
export function firstSprints({ days, starts }: { days: number; starts: number }, today = new Date()) {
  const first = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  const weekday = first.getUTCDay() || 7;
  first.setUTCDate(first.getUTCDate() + ((starts - weekday + 7) % 7 || 7));
  return [0, 1, 2, 3].map((i) => {
    const day = new Date(first);
    day.setUTCDate(day.getUTCDate() + i * days);
    const startDate = day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 3);
    return { title: days === 7 ? `Week ${isoWeek(day.toISOString().slice(0, 10))}` : `Sprint ${i + 1}`, startDate, duration: days };
  });
}

/** The labels for the roles a WOW.md's `roles` agreed (`sprint`, Roles; issues, Labels):
 * `team: <role>` for each but the developer's, set at grooming, and `needs: designer` with a designer */
export function teamLabels(wowMd: string): [name: string, description: string][] {
  const roles = parse(wowMd).data.get('roles');
  if (!roles || typeof roles !== 'object' || Array.isArray(roles)) return [];
  const labels: [string, string][] = [];
  for (const key of Object.keys(roles).filter((key) => key !== 'developer')) {
    const role = key.replace(/-/g, ' ');
    labels.push([`team: ${role}`, `Involves the ${role}, beyond the developer: set at grooming`]);
  }
  if ('designer' in roles) labels.push(['needs: designer', "Waits on the designer's answer or sketch"]);
  return labels;
}

/** The arguments after the repository: a Project's number, a WOW.md file, both in that order, or neither.
 * Anything else is undefined: a placeholder where the number goes ("none"), before a file, is never
 * taken for one; alone, it's a file that isn't there */
export function argsOf(all: string[]): { number?: string; wowMdFile?: string; rename?: boolean } | undefined {
  const rename = all.includes(RENAME);
  const rest = all.filter((arg) => arg !== RENAME);
  if (rest.some((arg) => arg.startsWith('--'))) return undefined;
  const [first, second, ...more] = rest;
  if (more.length) return undefined;
  if (first === undefined) return { rename };
  if (/^\d+$/.test(first)) return { number: first, wowMdFile: second, rename };
  return second === undefined ? { wowMdFile: first, rename } : undefined;
}

/** The repository's autolinks for its trackers' keys (WOW.md's keys, git's The issue's key), so GitHub links
 * APP-42 to its tracker as it links GH-42 to its issue unasked. Each made where it isn't there, all read
 * first: one with another address is said, never changed; a refusal names the permission it needs (digib/wow#235) */
export function autolinks(repo: string, wowMd: string): string[] {
  const trackers = keysOf(wowMd).filter((key) => key.address);
  if (!trackers.length) return ["Keys: GH alone, which GitHub links to its issues without an autolink"];
  const call = (...args: string[]) => {
    try {
      return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    } catch (error) {
      const err = String((error as { stderr?: string }).stderr ?? '').trim();
      if (tokenRefused(err) || /\(HTTP 404\)/.test(err)) throw new Error(`Couldn't ${args.includes('POST') ? 'make' : 'read'} ${repo}'s autolinks (${err}): they need the repository's Administration permission, an admin's`);
      throw new Error(`Couldn't read or make ${repo}'s autolinks: ${err || (error as Error).message}`);
    }
  };
  // GitHub matches a prefix in any case, so one is looked up as it does
  const there = new Map(call('api', `repos/${repo}/autolinks`, '--jq', '.[] | .key_prefix + " " + .url_template + " " + (.is_alphanumeric | tostring)')
    .split('\n').filter(Boolean).map((line) => line.split(' ')).map(([prefix, template, alphanumeric]) => [prefix.toUpperCase(), { prefix, template, alphanumeric: alphanumeric === 'true' }]));
  return trackers.map(({ key, address, alphanumeric }) => {
    const prefix = `${key}-`;
    // GitHub's template has <num> for either kind of id
    const template = address!.replace('<id>', '<num>');
    const existing = there.get(prefix);
    const wanted = `${template}${alphanumeric ? ', letters and digits' : ', numbers'}`;
    if (existing?.template === template && existing.alphanumeric === alphanumeric && existing.prefix === prefix) return `Autolink ${prefix} exists`;
    if (existing) return `Autolink ${existing.prefix} exists as ${existing.template}, ${existing.alphanumeric ? 'letters and digits' : 'numbers'}: change it in the repository's settings (Autolink references) to ${prefix}, ${wanted}`;
    call('api', '-X', 'POST', `repos/${repo}/autolinks`, '-f', `key_prefix=${prefix}`, '-f', `url_template=${template}`, '-F', `is_alphanumeric=${alphanumeric}`);
    return `Autolink ${prefix} created: ${prefix}<${alphanumeric ? 'id' : 'n'}> links to ${template}`;
  });
}

/** The check a ruleset requires where WOW.md's ci is on: the job's name in wow-check.yml, which never changes */
export const CHECK = 'wow check';
/** GitHub Actions' app: the check's source, and what commits CHANGELOG.md to main where WOW.md has changelog: file */
const ACTIONS = 15368;

/** The repository's ruleset requiring wow's check on its default branch (digib/wow#505), where WOW.md's ci is
 * on, written there: made only where no ruleset, the organisation's included, requires it already, all read first. GitHub
 * Actions bypasses it where WOW.md has `changelog: file`, for its commit to main. A refusal names the
 * permission it needs (digib/wow#235) */
export function requireCheck(repo: string, wowMd: string): string {
  // Never taken as on from a WOW.md that doesn't say: a ruleset requiring a check nothing runs blocks every PR
  if (!parse(wowMd).data.has('ci')) return `CI: WOW.md says no ci, so no ruleset is made; give the checkout's WOW.md with ci: on, or off with why, and run again`;
  if (!ciOn(wowMd)) return `CI: off in WOW.md, so no ruleset requires ${CHECK}; the project's own workflow's checks go in its ruleset by hand`;
  const call = (args: string[], input?: string) => {
    try {
      return execFileSync('gh', args, { encoding: 'utf8', input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] }).trim();
    } catch (error) {
      const err = String((error as { stderr?: string }).stderr ?? '').trim();
      if (tokenRefused(err) || /\(HTTP 404\)/.test(err)) throw new Error(`Couldn't ${input === undefined ? 'read' : 'make'} ${repo}'s rulesets (${err}): making one needs the repository's Administration permission, an admin's`);
      throw new Error(`Couldn't read or make ${repo}'s rulesets: ${err || (error as Error).message}`);
    }
  };
  const branch = call(['api', `repos/${repo}`, '--jq', '.default_branch']);
  // The rules in force on the branch, from every ruleset that covers it
  const required = call(['api', `repos/${repo}/rules/branches/${branch}`, '--paginate', '--jq', '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context']).split('\n');
  if (required.includes(CHECK)) return `Ruleset: ${branch} requires ${CHECK} already`;
  const changelog = parse(wowMd).data.get('changelog') === 'file';
  call(['api', '-X', 'POST', `repos/${repo}/rulesets`, '--input', '-'], JSON.stringify({
    name: CHECK,
    target: 'branch',
    enforcement: 'active',
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
    rules: [{ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: false, required_status_checks: [{ context: CHECK, integration_id: ACTIONS }] } }],
    bypass_actors: changelog ? [{ actor_id: ACTIONS, actor_type: 'Integration', bypass_mode: 'always' }] : [],
  }));
  return `Ruleset ${CHECK} created: ${branch} takes a PR only once ${CHECK} passes${changelog ? ', GitHub Actions bypassing it for CHANGELOG.md' : ''}`;
}

interface Option { id?: string; name: string; color: string; description: string }
interface Field { id: string; databaseId: number; name: string; dataType: string; options?: Option[] }
interface ProjectView { name: string; layout: View['layout']; filter: string; groupBy?: string; columns?: string; sort: [string, string][] }
interface Project { id: string; owner: 'Organization' | 'User'; userId?: number; fields: Field[]; views: ProjectView[]; workflows: { name: string; enabled: boolean }[]; repositories: string[] }

/** What setup-github.ts reads of a Project, in one query: its fields, views, workflows and the repositories it's linked to */
const PROJECT = `query($owner:String!,$number:Int!){repositoryOwner(login:$owner){__typename ... on User{databaseId} ... on ProjectV2Owner{projectV2(number:$number){id
  fields(first:50){nodes{... on ProjectV2FieldCommon{id databaseId name dataType} ... on ProjectV2SingleSelectField{options{id name color description}}}}
  views(first:50){nodes{name layout filter groupByFields(first:1){nodes{... on ProjectV2FieldCommon{name}}}
    verticalGroupByFields(first:1){nodes{... on ProjectV2FieldCommon{name}}} sortByFields(first:5){nodes{direction field{... on ProjectV2FieldCommon{name}}}}}}
  workflows(first:50){nodes{name enabled}} repositories(first:100){nodes{nameWithOwner}}}}}}`;

/** The Project read from GitHub's answer to PROJECT */
export function readProject(answer: string): Project {
  const owner = JSON.parse(answer).data?.repositoryOwner;
  if (!owner?.projectV2) throw new Error("GitHub has no such Project, or this account can't see it");
  const p = owner.projectV2;
  const first = (list: { nodes: { name: string }[] }) => list.nodes[0]?.name;
  return {
    id: p.id,
    owner: owner.__typename,
    // A personal account's views are made at its numeric id (GitHub's REST reference)
    ...(owner.databaseId ? { userId: owner.databaseId } : {}),
    fields: p.fields.nodes.filter((f: Field) => f.name).map(({ id, databaseId, name, dataType, options }: Field) => ({ id, databaseId, name, dataType, ...(options ? { options } : {}) })),
    views: p.views.nodes.map((v: { name: string; layout: string; filter: string | null; groupByFields: never; verticalGroupByFields: never; sortByFields: { nodes: { direction: string; field: { name: string } }[] } }) => ({
      name: v.name,
      layout: v.layout.replace(/_LAYOUT$/, '').toLowerCase() as View['layout'],
      filter: v.filter ?? '',
      groupBy: first(v.groupByFields),
      columns: first(v.verticalGroupByFields),
      sort: v.sortByFields.nodes.map((s) => [s.field.name, s.direction.toLowerCase()] as [string, string]),
    })),
    workflows: p.workflows.nodes,
    repositories: (p.repositories?.nodes ?? []).map((r: { nameWithOwner: string }) => r.nameWithOwner),
  };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The flag that renames the Project's field of GitHub's iteration type Sprint (digib/wow-core#134) */
export const RENAME = '--rename-sprint-field';

/** The field to rename Sprint, with the name it had, or why it's refused: read before anything is
 * written. Nothing to do where it's named Sprint already (AC.8.1.12) */
export function renameStep(project: Project): { field?: Field; was?: string; refused?: string } {
  const sprints = project.fields.filter((f) => f.dataType === 'ITERATION');
  if (!sprints.length) return {};
  if (sprints.length > 1) return { refused: `${RENAME}: the Project has more than one field of GitHub's iteration type (${sprints.map((f) => f.name).join(', ')}), so which is the sprint can't be told; keep one (issues, project.md).` };
  const [field] = sprints;
  if (same(field.name, SPRINT)) return {};
  const taken = project.fields.find((f) => f !== field && same(f.name, SPRINT));
  if (taken) return { refused: `${RENAME}: the Project has another field named ${taken.name}, which isn't its sprints; rename or remove that one first, in the Project's settings.` };
  return { field, was: field.name };
}

/** A line for each view, a project's own too, whose filter still names the field by the name it had:
 * as <name>:, no:<name> or has:<name> (project.ts's filtersBy); none is rewritten (AC.8.1.4), and until one is, <name>:@current finds nothing and no:<name> every item */
export function staleFilters(views: ProjectView[], was: string): string[] {
  // A filter names a field in lower case, its spaces as hyphens
  const qualifier = was.trim().toLowerCase().replace(/\s+/g, '-');
  return views.filter((v) => filtersBy(v.filter, was)).map((v) =>
    `View "${v.name}" still filters by ${qualifier}: ("${v.filter}"): write ${SPRINT.toLowerCase()}: in its place, in the Project's page; until then ${qualifier}:@current finds nothing and no:${qualifier} every item`);
}

/** How a view that's there differs from wow's, a phrase each: its layout, filter, grouping, columns and sort */
function differences(there: ProjectView, wanted: View): string[] {
  const named = (a?: string, b?: string) => (a ?? '').toLowerCase() === (b ?? '').toLowerCase();
  const out: string[] = [];
  if (there.layout !== wanted.layout) out.push(`its layout is ${there.layout}, wow's ${wanted.layout}`);
  if (there.filter.trim() !== wanted.filter) out.push(`its filter is "${there.filter}", wow's "${wanted.filter}"`);
  if (!named(there.groupBy, wanted.groupBy)) out.push(`it's grouped by ${there.groupBy ?? 'nothing'}, wow's by ${wanted.groupBy ?? 'nothing'}`);
  if (!named(there.columns, wanted.columns)) out.push(`its columns are ${there.columns ?? 'none'}, wow's ${wanted.columns ?? 'none'}`);
  if (there.sort.length) out.push(`it's sorted by ${there.sort.map(([field]) => field).join(', ')}, wow's by nothing, which keeps the order by hand`);
  return out;
}

/** The views to make on a Project, each with the body GitHub's REST views endpoint takes, and a line for
 * each of wow's that's there and differs, or can't be made: a view there is never changed (AC.8.1.4).
 * Where no field of GitHub's iteration type is named Sprint, one with another name or several, the
 * views whose filter names it are neither made nor compared, and one line says why: such a filter
 * shows the wrong issues (AC.8.1.11) */
export function viewSteps(project: Project, views = VIEWS, name = 'The Project'): { make: { name: string; body: Record<string, unknown> }[]; lines: string[] } {
  const field = (name: string) => project.fields.find((f) => same(f.name, name));
  const make: { name: string; body: Record<string, unknown> }[] = [];
  const lines: string[] = [];
  const sprints = project.fields.filter((f) => f.dataType === 'ITERATION');
  const unnamed = sprints.length > 0 && !sprints.some((f) => same(f.name, SPRINT));
  if (unnamed) {
    lines.push(sprints.length === 1 ? otherName(name, sprints[0].name)
      : `${name} has more than one field of GitHub's iteration type (${sprints.map((f) => f.name).join(', ')}), none named "${SPRINT}": wow's views filter by sprint:, so they aren't made or compared until one is kept and named so (issues, project.md).`);
  }
  for (const view of views) {
    if (unnamed && bySprint(view.filter)) continue;
    const there = project.views.find((v) => same(v.name, view.name));
    if (there) {
      const differs = differences(there, view);
      if (differs.length) lines.push(`View "${view.name}" differs from wow's: ${differs.join('; ')}; change it in the Project's page (issues, project.md)`);
      continue;
    }
    const missing = [...new Set([...(view.fields ?? []), view.groupBy, view.columns].filter((name): name is string => !!name && !field(name)))];
    if (missing.length) {
      lines.push(`View "${view.name}" not made: the Project has no ${missing.join(', ')} field${missing.length > 1 ? 's' : ''}`);
      continue;
    }
    const id = (name: string) => field(name)!.databaseId;
    make.push({ name: view.name, body: {
      name: view.name, layout: view.layout, filter: view.filter,
      // A Roadmap's visible fields don't apply (GitHub's REST reference)
      ...(view.fields && view.layout !== 'roadmap' ? { visible_fields: view.fields.map(id) } : {}),
      ...(view.groupBy ? { group_by: [id(view.groupBy)] } : {}),
      ...(view.columns ? { vertical_group_by: [id(view.columns)] } : {}),
    } });
  }
  if (!make.length && !lines.length) lines.push("The Project's views are wow's");
  return { make, lines };
}

const COLORS: Record<string, string> = { Backlog: 'GRAY', Ready: 'BLUE', 'In progress': 'YELLOW', 'In review': 'ORANGE', Done: 'PURPLE' };
/** A new Project's Status options, as GitHub makes them, and wow's they become */
const DEFAULTS = ['Todo', 'In Progress', 'Done'];

/** Status's options made wow's, or undefined where wow's five are there in any case (AC.2.1.7): each
 * option there kept as it is, with its id, so its items keep their Status; a new Project's three
 * defaults renamed to Backlog, In progress and Done; wow's missing ones added in order, a project's own after */
export function statusOptions(options: Option[]): Option[] | undefined {
  if (options.length === DEFAULTS.length && options.every((o, i) => o.name === DEFAULTS[i])) {
    options = options.map((o, i) => ({ ...o, name: ['Backlog', 'In progress', 'Done'][i], color: COLORS[['Backlog', 'In progress', 'Done'][i]] }));
  } else if (!lacks(options.map((o) => o.name)).length) return undefined;
  const wows = ORDER.map((name) => options.find((o) => same(o.name, name)) ?? { name, color: COLORS[name], description: '' });
  return [...wows, ...options.filter((o) => !ORDER.some((name) => same(o.name, name)))];
}

const WORKFLOWS = "(the Project's ⋯ → Workflows; issues, project.md)";
/** A line for each workflow wow needs that's off, or that GitHub's API doesn't read yet (it reads one only
 * once it's been set up in the page), and for Auto-archive on; no API turns one on or off (AC.8.1.6). Auto-add
 * is one for each repository on the Project, told apart by its name alone, since the API shows neither its
 * repository nor its filter: one missing or off is named, and GitHub's own name, which says neither, is
 * named to be renamed for its repository (AC.18.1.4) */
export function workflowLines(workflows: { name: string; enabled: boolean }[], repos: string[]): string[] {
  const lines: string[] = [];
  for (const repo of repos) {
    const there = workflows.find((w) => same(w.name, autoAdd(repo)));
    if (!there) lines.push(`Workflow ${autoAdd(repo)}: make it, adding ${repo}'s issues, filtered ${AUTO_ADD_FILTER} in place of GitHub's example ${WORKFLOWS}`);
    else if (!there.enabled) lines.push(`Workflow ${autoAdd(repo)} is off: turn it on ${WORKFLOWS}`);
  }
  if (workflows.some((w) => same(w.name, AUTO_ADD))) {
    const as = repos.length === 1 ? autoAdd(repos[0]) : `${autoAdd('<repo>')} for the repository it adds from`;
    lines.push(`Workflow ${AUTO_ADD} has GitHub's own name, which says neither its repository nor its filter: rename it ${as} (the pencil beside its name) ${WORKFLOWS}`);
  }
  for (const [name, what] of NEEDED) {
    const there = workflows.find((w) => same(w.name, name));
    if (!there) lines.push(`Workflow ${name}: turn it on, ${what} ${WORKFLOWS}`);
    else if (!there.enabled) lines.push(`Workflow ${name} is off: turn it on, ${what} ${WORKFLOWS}`);
  }
  if (workflows.some((w) => same(w.name, OFF) && w.enabled)) lines.push(`Workflow ${OFF} is on: turn it off, since Insights doesn't count archived items ${WORKFLOWS}`);
  return lines.length ? lines : ["The Project's workflows wow needs are on"];
}

/** Why gh failed, from its standard error */
const stderrOf = (error: unknown) => String((error as { stderr?: string }).stderr ?? '').trim();

/** A repository's node id, read before it's linked; GitHub's 404, a refusal and any other failure each said */
export function repoId(repo: string): string {
  try {
    return execFileSync('gh', ['api', `repos/${repo}`, '--jq', '.node_id'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    const err = stderrOf(error);
    if (/\(HTTP 404\)/.test(err)) throw new Error(`${repo}: GitHub has no such repository, or this account can't see it (a private repository the token wasn't given): fix WOW.md's repos:, or give the token access to it`);
    if (tokenRefused(err)) throw new Error(`${repo}: GitHub refused to read it: the token needs Metadata: Read on it (adoption skill, agents-account.md)`);
    throw new Error(`Couldn't read ${repo}: ${err || (error as Error).message}`);
  }
}

/** The repository's open issues that aren't on the Project, by number: what tells an Auto-add's filter works,
 * which its name can't (AC.18.1.5). A refused read names the permission it needs */
export function strays(repo: string, projectId: string): number[] {
  const [owner, name] = repo.split('/');
  try {
    return execFileSync('gh', ['api', 'graphql', '--paginate', '-f', `owner=${owner}`, '-f', `name=${name}`, '-f',
      'query=query($owner:String!,$name:String!,$endCursor:String){repository(owner:$owner,name:$name){issues(states:OPEN,first:100,after:$endCursor){nodes{number projectItems(first:50){nodes{project{id}}}} pageInfo{hasNextPage endCursor}}}}',
      '--jq', `.data.repository.issues.nodes[] | select(any(.projectItems.nodes[]; .project.id == ${JSON.stringify(projectId)}) | not) | .number`],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split('\n').filter(Boolean).map(Number);
  } catch (error) {
    const err = stderrOf(error);
    if (tokenRefused(err)) throw new Error(`GitHub refused to read ${repo}'s issues: the token needs Issues: Read on the repository`);
    throw new Error(`Couldn't read ${repo}'s open issues: ${err || (error as Error).message}`);
  }
}

/** The line that names the open issues not on the Project, and how they're added (AC.18.1.5) */
export function strayLine(repo: string, numbers: number[]): string {
  if (!numbers.length) return `Every open issue of ${repo} is on the Project`;
  const shown = numbers.slice(0, 20).map((n) => `#${n}`).join(', ') + (numbers.length > 20 ? `, and ${numbers.length - 20} more` : '');
  return `${numbers.length} open issue${numbers.length > 1 ? 's' : ''} of ${repo} not on the Project: ${shown}. Add each with node .wow/scripts/status.ts <n> Backlog, or in the Project's page, and check ${autoAdd(repo)} is on, filtered ${AUTO_ADD_FILTER} (adoption skill, github.md)`;
}

/** The Project's setup, a line said as each step is done: its Priority, Status's options, Sprint field,
 * views and workflows, read before anything is made. A refused read stops it; a refused change is said
 * with the permission it needs and the rest still done, and it answers false at its end (AC.8.1.9) */
function setupProject(where: { owner: string; number: string }, sprint: ReturnType<typeof sprintOf>, repo: string, onIt: string[], rename: boolean, say: (line: string) => void, warn: (line: string) => void): boolean {
  let done = true;
  const step = (change: () => void) => { try { change(); } catch (error) { warn((error as Error).message); done = false; } };
  const name = `${where.owner}/${where.number}`;
  const mutate = (query: string, variables: Record<string, unknown>) =>
    JSON.parse(projectGh(['api', 'graphql', '--input', '-'], name, true, undefined, JSON.stringify({ query, variables }))).data;
  const project = readProject(projectGh(['api', 'graphql', '-f', `query=${PROJECT}`, '-f', `owner=${where.owner}`, '-F', `number=${where.number}`], name));

  // The organisation's Priority, which plan.ts orders by (#126)
  if (project.fields.some((f) => same(f.name, 'Priority'))) say("The Project's Priority: there");
  else step(() => {
    const issueFieldId = orgFieldId(where.owner, 'Priority');
    if (issueFieldId) {
      const made = mutate('mutation($projectId:ID!,$issueFieldId:ID!){createProjectV2IssueField(input:{projectId:$projectId,issueFieldId:$issueFieldId}){projectV2Field{... on ProjectV2FieldCommon{databaseId name}}}}', { projectId: project.id, issueFieldId });
      project.fields.push({ id: '', databaseId: made.createProjectV2IssueField.projectV2Field.databaseId, name: 'Priority', dataType: 'SINGLE_SELECT' });
      say("The Project's Priority added, the organisation's issue field");
    } else say(`The Project's Priority: not added, since ${where.owner} has no Priority issue field (a personal account has none)`);
  });

  // Status's options, each one there keeping its id (AC.2.1.7)
  const status = project.fields.find((f) => same(f.name, 'Status') && f.options);
  const options = status && statusOptions(status.options!);
  if (!status) say("The Project has no Status field: its options are skipped");
  else if (!options) say("The Project's Status has wow's options");
  else step(() => {
    mutate('mutation($fieldId:ID!,$options:[ProjectV2SingleSelectFieldOptionInput!]){updateProjectV2Field(input:{fieldId:$fieldId,singleSelectOptions:$options}){projectV2Field{... on ProjectV2FieldCommon{name}}}}', { fieldId: status.id, options });
    say(`The Project's Status options made wow's: ${options.map((o) => o.name).join(', ')}; check the Item closed and Pull request merged workflows still set Done (the Project's ⋯ → Workflows)`);
  });

  // The Sprint field, the sprints (issues, project.md, The sprint)
  const sprintFields = project.fields.filter((f) => f.dataType === 'ITERATION');
  const renaming = rename ? renameStep(project) : {};
  if (renaming.refused) { warn(renaming.refused); done = false; }
  else if (renaming.field) step(() => {
    const { field, was } = renaming as Required<typeof renaming>;
    // Its name alone: the field's sprints and each item's are kept (tried on a Project, digib/wow-core#134)
    mutate('mutation($fieldId:ID!,$name:String!){updateProjectV2Field(input:{fieldId:$fieldId,name:$name}){projectV2Field{... on ProjectV2FieldCommon{name}}}}', { fieldId: field.id, name: SPRINT });
    field.name = SPRINT;
    say(`The Project's "${was}" field renamed ${SPRINT}: its sprints and every item's are kept`);
    for (const line of staleFilters(project.views, was)) say(line);
  });
  if (sprintFields.some((f) => same(f.name, SPRINT))) say(`The Project's ${SPRINT} field exists`);
  else if (sprintFields.length) { /* another name, or several: the views' line says it */ } else step(() => {
    const sprints = firstSprints(sprint);
    mutate('mutation($projectId:ID!,$config:ProjectV2IterationFieldConfigurationInput!){createProjectV2Field(input:{projectId:$projectId,dataType:ITERATION,name:"Sprint",iterationConfiguration:$config}){projectV2Field{... on ProjectV2IterationField{databaseId name}}}}',
      { projectId: project.id, config: { startDate: sprints[0].startDate, duration: sprint.days, iterations: sprints } });
    say(`The Project's ${SPRINT} field created: four sprints of ${sprint.days / 7} week${sprint.days > 7 ? 's' : ''} from ${sprints[0].startDate}; add more before they run out: node .wow/scripts/sprint.ts --add`);
  });

  // The views, made by REST, the only API that sets a view's grouping and columns (#141)
  const { make, lines } = viewSteps(project, VIEWS, name);
  const views = project.userId ? `users/${project.userId}` : `orgs/${where.owner}`;
  for (const { name: view, body } of make) step(() => {
    projectGh(['api', '-X', 'POST', `${views}/projectsV2/${where.number}/views`, '--input', '-'], name, true, undefined, JSON.stringify(body));
    say(`View "${view}" made`);
  });
  for (const line of lines) say(line);

  // The repository linked, so its Projects tab lists the Project (AC.18.1.3)
  if (project.repositories.some((r) => same(r, repo))) say(`The Project is linked to ${repo}`);
  else if (!same(repo.split('/')[0], where.owner)) say(`The Project isn't linked to ${repo}: GitHub links a Project only to its owner's repositories`);
  else step(() => {
    const repositoryId = repoId(repo);
    mutate('mutation($projectId:ID!,$repositoryId:ID!){linkProjectV2ToRepository(input:{projectId:$projectId,repositoryId:$repositoryId}){repository{nameWithOwner}}}', { projectId: project.id, repositoryId });
    say(`The Project linked to ${repo}: its Projects tab lists it`);
  });

  for (const line of workflowLines(project.workflows, onIt)) say(line);
  // Whether the Auto-add's filter works, which its name can't tell (AC.18.1.5)
  step(() => say(strayLine(repo, strays(repo, project.id))));
  say(`By hand (GitHub's API can't): ${autoAdd('<repo>')} for each repository on the Project, a Roadmap's dates, markers and zoom, and Insights' chart, as the adoption skill's github.md says`);
  return done;
}

/** WOW.md's text as the settings repos.ts reads */
const settingsOf = (wowMd: string) => ({ data: parse(wowMd).data, text: wowMd, from: 'file' as const, note: '' });

/** wow's labels every repository gets, beside the type labels and the team's (the issues skill, Labels):
 * what an issue needs before Ready, by whose move it is, then the rest */
export const WOW_LABELS: [name: string, color: string, description: string][] = [
  ['needs: assessment', 'fef2c0', 'The technical lead: fits a sprint or split, and what it depends on'],
  ['assessed: agent', 'd4c5f9', 'An agent drafted the assessment; the technical lead confirms it'],
  ['needs: product owner', 'f9d0c4', "Waits on the product owner's answer"],
  ['needs: sponsor', 'e99695', "Waits on the sponsor's decision"],
  ['needs: wow', 'd4e8c5', "Waits on wow's change, the issue it links"],
  ['sprint', 'bfd4f2', "The sprint's issue: its plan, check-ins, review and retro"],
  ['retro', 'c5def5', 'Decided at a retro: a lesson made into a rule, template, check or work'],
  ['area:security', 'b60205', 'A security issue: its Priority from the advisory (the security skill, Dependencies)'],
  ['epic', '5319e7', 'A goal bigger than a sprint, its work as sub-issues'],
  ['milestone: none', 'ededed', 'How the repository is worked: serves no milestone (the issues skill, Milestone)'],
  ['milestone: no goal yet', 'fef2c0', "New work that ships, not upkeep, which no open milestone's goal fits (the issues skill, Milestone)"],
];

/** The other repositories WOW.md's repos: lists, each read from GitHub rather than a clone, since the setup is
 * often run from a checkout beside none of them (AC.18.1.1, AC.18.1.2): the repositories on the Project, this
 * one first and each whose WOW.md names the same Project; a line for each, saying whether it's set up; and why
 * each that couldn't be read wasn't, a refusal with the permission it needs, which fails the setup */
export function siblings(repo: string, wowMd: string, project: { owner: string; number: string }): { onIt: string[]; lines: string[]; unread: string[] } {
  const onIt = [repo];
  const lines: string[] = [];
  const unread: string[] = [];
  for (const name of listed(settingsOf(wowMd)).keys()) {
    if (onIt.some((r) => same(r, name))) continue;
    try {
      repoId(name);
      const text = repoWowMd(name);
      if (!text) {
        lines.push(`${name}: no WOW.md on its default branch, its adoption not merged yet, so whether it's on this Project can't be told: run the setup again once it is`);
        continue;
      }
      let theirs: string | undefined;
      try {
        const named = projectOf(name.split('/')[0], undefined, text);
        theirs = named && `${named.owner}/${named.number}`;
      } catch (error) {
        throw new Error(`${name}: its WOW.md on its default branch doesn't read: ${(error as Error).message}`);
      }
      if (!sameProject(theirs, `${project.owner}/${project.number}`)) {
        lines.push(`${name}: its WOW.md names ${theirs ?? 'no Project'}, so it's read only, not on this Project`);
        continue;
      }
      onIt.push(name);
      let there: string[];
      try {
        there = execFileSync('gh', ['label', 'list', '-R', name, '--limit', '200', '--json', 'name', '--jq', '.[].name'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split('\n');
      } catch (error) {
        const err = stderrOf(error);
        if (tokenRefused(err)) throw new Error(`${name}: GitHub refused to read its labels: the token needs Issues: Read on it (adoption skill, agents-account.md)`);
        throw new Error(`${name}: couldn't read its labels: ${err || (error as Error).message}`);
      }
      const lacks = WOW_LABELS.map(([label]) => label).filter((label) => !there.some((t) => same(t, label)));
      lines.push(lacks.length
        ? `${name}: on this Project, not set up yet (no ${lacks.slice(0, 3).join(', ')}${lacks.length > 3 ? ', …' : ''} label): node scripts/setup-github.ts ${name}, from its checkout`
        : `${name}: on this Project, set up`);
    } catch (error) {
      unread.push((error as Error).message);
    }
  }
  return { onIt, lines, unread };
}

/** The WOW.md on the repository's default branch: '' only where GitHub answers there's none (404: an
 * adoption not merged yet); any other failure is an error, never taken for a WOW.md without settings */
export function repoWowMd(repo: string): string {
  try {
    return execFileSync('gh', ['api', `repos/${repo}/contents/WOW.md`, '-H', 'Accept: application/vnd.github.raw'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/\(HTTP 404\)/.test(err)) return '';
    if (tokenRefused(err)) throw new Error(`${repo}: GitHub refused to read its WOW.md: the token needs Contents: Read on it (adoption skill, agents-account.md)`);
    throw new Error(`Couldn't read ${repo}'s WOW.md: ${err || (error as Error).message}`);
  }
}

if (import.meta.main) process.exitCode = main() ?? process.exitCode;

/** The setup of the repository given: its exit code where it stops early, the exit code set along the way where it runs to its end */
function main(): number | undefined {
  const [repo, ...rest] = process.argv.slice(2);
  const args = argsOf(rest);
  if (!repo?.includes('/') || !args) {
    console.error(`usage: setup-github.ts <owner>/<repo> [project number] [WOW.md file] [${RENAME}]`);
    return 2;
  }
  const wowMdFile = args.wowMdFile;
  if (wowMdFile && !existsSync(wowMdFile)) {
    console.error(`No such file: ${wowMdFile}`);
    return 2;
  }
  const [owner, repoName] = repo.split('/');
  // The organisation's issue types and fields (the issues skill, Types and fields), read before
  // anything is made: a token that may not read them stops here
  let types: string, fields: string[];
  try {
    types = orgNames(owner, 'issue-types');
    fields = orgNames(owner, 'issue-fields').split('\n');
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  // The WOW.md given, or the repository's: its roles, its sprint and its Project, read before anything is made
  let wowMd: string;
  try { wowMd = wowMdFile ? readFileSync(wowMdFile, 'utf8') : repoWowMd(repo); } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  let sprint: ReturnType<typeof sprintOf>, project: ReturnType<typeof projectOf>;
  try { sprint = sprintOf(wowMd); project = projectOf(owner, args.number, wowMd); keysOf(wowMd); ciOn(wowMd); listed(settingsOf(wowMd)); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  const labels = gh('label', 'list', '-R', repo, '--limit', '200', '--json', 'name', '--jq', '.[].name').split('\n');
  // A label GitHub refuses (a description over its 100 characters, #186) is said in one line and the
  // rest still made, the setup failing at its end
  const labelGh = (name: string, ...args: string[]) => {
    try {
      execFileSync('gh', ['label', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return true;
    } catch (error) {
      const err = String((error as { stderr?: string }).stderr ?? '').trim().replace(/\s*\n\s*/g, ' ');
      console.error(`Label ${name} not ${args[0] === 'edit' ? 'renamed' : 'created'}: ${err || (error as Error).message}`);
      process.exitCode = 1;
      return false;
    }
  };
  const label = (name: string, color: string, description: string) => {
    if (labels.includes(name)) { console.log(`Label ${name} exists`); return; }
    if (!labelGh(name, 'create', name, '-R', repo, '--color', color, '--description', description)) return;
    labels.push(name);
    console.log(`Label ${name} created`);
  };

  // Labels stand in for issue types only where the organisation has none
  if (types) {
    console.log(`Issue types: ${types.split('\n').join(',')}`);
  } else {
    console.log(`No issue types for ${owner}: type labels stand in`);
    label('bug', 'd73a4a', "Something doesn't work as it should");
    label('enhancement', 'a2eeef', 'Something new people can do');
    label('documentation', '0075ca', 'Docs, decisions, analysis');
    label('technical-debt', 'fbca04', 'Cleaning up, no new behaviour');
  }
  for (const field of ['Priority', 'Target date']) {
    console.log(fields.includes(field) ? `Issue field ${field}: there`
      : `Issue field ${field}: missing; an organisation admin adds it in Organization settings → Planning`);
  }
  // wow's labels (the issues skill, Labels), the sprint's renamed from week where it's there
  const sprintLabel = WOW_LABELS.find(([name]) => name === 'sprint')!;
  for (const [name, color, description] of WOW_LABELS) {
    if (name !== 'sprint') { label(name, color, description); continue; }
    // The sprint's issue's label was week before digib/wow#439: renamed, so the issues it's on keep it
    if (labels.includes('week') && !labels.includes('sprint')) {
      // Refused, sprint isn't made beside week: the next run renames it
      if (labelGh('week', 'edit', 'week', '-R', repo, '--name', 'sprint', '--description', sprintLabel[2])) {
        labels.push('sprint');
        console.log('Label week renamed sprint, the issues it was on with it');
      }
    } else {
      if (labels.includes('week')) console.log("Labels week and sprint both exist: relabel week's issues sprint, then delete week (a session looks for sprint)");
      label(name, color, description);
    }
  }
  // The roles the team agreed, from the given WOW.md or the repository's (the issues skill, Labels)
  const team = teamLabels(wowMd);
  if (!team.length) console.log("No roles in the WOW.md: run again once they're there (or give the file), for the team: labels");
  for (const [name, description] of team) label(name, name.startsWith('needs:') ? 'f9d0c4' : 'c2e0c6', description);
  // Epics opened before the label: the open issues with sub-issues (the issues skill, Issues); not
  // where the label was refused, said above
  const epics = !labels.includes('epic') ? '' : gh('api', 'graphql', '--paginate', '-f', `owner=${owner}`, '-f', `name=${repoName}`, '-f',
    'query=query($owner:String!,$name:String!,$endCursor:String){repository(owner:$owner,name:$name){issues(states:OPEN,first:100,after:$endCursor){nodes{number subIssuesSummary{total}} pageInfo{hasNextPage endCursor}}}}',
    '--jq', '.data.repository.issues.nodes[] | select(.subIssuesSummary.total > 0) | .number');
  for (const epic of epics.split('\n').filter(Boolean)) {
    gh('issue', 'edit', epic, '-R', repo, '--add-label', 'epic');
    console.log(`Issue #${epic} has sub-issues: labelled epic`);
  }
  // Each tracker's key linked on GitHub (git, The issue's key): an admin's, so a refusal is said and
  // the rest still made, the setup failing at its end
  try { for (const line of autolinks(repo, wowMd)) console.log(line); } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
  // wow's check required where WOW.md's ci is on: an admin's too, said the same way
  try { console.log(requireCheck(repo, wowMd)); } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }

  if (!project) {
    console.log("No Project: its step is skipped (no number given, and no project: in the WOW.md), as for a project planning by milestone");
    if (args.rename) {
      console.error(`${RENAME}: there's no Project whose field to rename: give its number, or name it in the WOW.md's project:`);
      process.exitCode = 1;
    }
    return;
  }
  // The Project's other repositories, each set up from its own checkout: named, never set up from here
  let found: ReturnType<typeof siblings>;
  try { found = siblings(repo, wowMd, project); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  for (const line of found.lines) console.log(line);
  for (const line of found.unread) console.error(line);
  if (found.unread.length) process.exitCode = 1;
  try { if (!setupProject(project, sprint, repo, found.onIt, args.rename === true, (line) => console.log(line), (line) => console.error(line))) process.exitCode = 1; } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
