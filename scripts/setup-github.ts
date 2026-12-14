#!/usr/bin/env node
// Sets a repository up for the way of working (adoption skill): checks the organisation's issue types
// and fields, makes the labels (type labels only where there are no issue types), labels the open
// issues with sub-issues `epic`, makes a `team:` label for each role the WOW.md agreed
// (and `needs: designer` with a designer), and makes its Project's Iteration field of the sprint's
// length, from its next first day (WOW.md's sprint), and for each tracker's key the autolink that
// links it there (WOW.md's keys), and where WOW.md's ci is on, the ruleset requiring wow's check (wow-check.yml) on
// the default branch. Safe to run again: what exists is left as it is,
// but a week label, the sprint's before digib/wow#439, is renamed sprint.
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
import { ciOn, parse } from '../.wow/scripts/front-matter.ts';
import { tokenLacks, tokenRefused } from '../.wow/scripts/issue-field.ts';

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

/** The Project's first four iterations: sprints from the next first day after today, as YYYY-MM-DD,
 * a one-week sprint titled by the ISO week most of it falls in ("Week 45"), which is its fourth day's,
 * a longer one by its number ("Sprint 1") */
export function iterations({ days, starts }: { days: number; starts: number }, today = new Date()) {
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

/** A date's ISO week number */
export function isoWeek(day: string): number {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7);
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
export function argsOf(rest: string[]): { number?: string; wowMdFile?: string } | undefined {
  const [first, second, ...more] = rest;
  if (more.length) return undefined;
  if (first === undefined) return {};
  if (/^\d+$/.test(first)) return { number: first, wowMdFile: second };
  return second === undefined ? { wowMdFile: first } : undefined;
}

/** The Project the repository plans in: the number given, under the repository's owner, otherwise WOW.md's
 * `project:` (`<owner>/<number>`); undefined where there's neither, as for a project planning by milestone.
 * A `project:` that names none (the template's line left as it is, a bare number, an address) is an
 * error, never taken for no Project */
export function projectOf(owner: string, number: string | undefined, wowMd: string): { owner: string; number: string } | undefined {
  if (number) return { owner, number };
  const setting = parse(wowMd).data.get('project');
  if (setting === undefined) return undefined;
  const named = typeof setting === 'string' ? /^([\w.-]+)\/(\d+)$/.exec(setting.trim()) : null;
  if (!named) throw new Error(`WOW.md's project "${typeof setting === 'string' ? setting : '…'}": write it as <owner>/<number>, e.g. example/3, or remove the line where the project plans by milestone`);
  return { owner: named[1], number: named[2] };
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

/** The WOW.md on the repository's default branch: '' only where GitHub answers there's none (404: an
 * adoption not merged yet); any other failure is an error, never taken for a WOW.md without settings */
export function repoWowMd(repo: string): string {
  try {
    return execFileSync('gh', ['api', `repos/${repo}/contents/WOW.md`, '-H', 'Accept: application/vnd.github.raw'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const err = String((error as { stderr?: string }).stderr ?? '').trim();
    if (/\(HTTP 404\)/.test(err)) return '';
    throw new Error(`Couldn't read ${repo}'s WOW.md: ${err || (error as Error).message}`);
  }
}

if (import.meta.main) process.exitCode = main() ?? process.exitCode;

/** The setup of the repository given: its exit code where it stops early, the exit code set along the way where it runs to its end */
function main(): number | undefined {
  const [repo, ...rest] = process.argv.slice(2);
  const args = argsOf(rest);
  if (!repo?.includes('/') || !args) {
    console.error('usage: setup-github.ts <owner>/<repo> [project number] [WOW.md file]');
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
  try { sprint = sprintOf(wowMd); project = projectOf(owner, args.number, wowMd); keysOf(wowMd); ciOn(wowMd); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  const labels = gh('label', 'list', '-R', repo, '--limit', '200', '--json', 'name', '--jq', '.[].name').split('\n');
  const label = (name: string, color: string, description: string) => {
    if (labels.includes(name)) { console.log(`Label ${name} exists`); return; }
    gh('label', 'create', name, '-R', repo, '--color', color, '--description', description);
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
  // What an issue needs before Ready, by whose move it is (the issues skill, Labels)
  label('needs: assessment', 'fef2c0', 'The technical lead: fits a sprint or split, and what it depends on');
  label('assessed: agent', 'd4c5f9', 'An agent drafted the assessment; the technical lead confirms it');
  label('needs: product owner', 'f9d0c4', "Waits on the product owner's answer");
  label('needs: sponsor', 'e99695', "Waits on the sponsor's decision");
  label('needs: wow', 'd4e8c5', "Waits on wow's change, the issue it links");
  // The sprint's issue's label was week before digib/wow#439: renamed, so the issues it's on keep it
  const sprintLabel = "The sprint's issue: its plan, check-ins, review and retro";
  if (labels.includes('week') && !labels.includes('sprint')) {
    gh('label', 'edit', 'week', '-R', repo, '--name', 'sprint', '--description', sprintLabel);
    labels.push('sprint');
    console.log('Label week renamed sprint, the issues it was on with it');
  } else if (labels.includes('week')) {
    console.log("Labels week and sprint both exist: relabel week's issues sprint, then delete week (a session looks for sprint)");
  }
  label('sprint', 'bfd4f2', sprintLabel);
  label('retro', 'c5def5', 'Decided at a retro: a lesson made into a rule, template, check or work');
  label('area:security', 'b60205', 'A security issue: its Priority from the advisory (the security skill, Dependencies)');
  label('epic', '5319e7', 'A goal bigger than a sprint, its work as sub-issues');
  // The roles the team agreed, from the given WOW.md or the repository's (the issues skill, Labels)
  const team = teamLabels(wowMd);
  if (!team.length) console.log("No roles in the WOW.md: run again once they're there (or give the file), for the team: labels");
  for (const [name, description] of team) label(name, name.startsWith('needs:') ? 'f9d0c4' : 'c2e0c6', description);
  // Epics opened before the label: the open issues with sub-issues (the issues skill, Issues)
  const epics = gh('api', 'graphql', '--paginate', '-f', `owner=${owner}`, '-f', `name=${repoName}`, '-f',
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
    console.log("No Project: its Iteration field is skipped (no number given, and no project: in the WOW.md), as for a project planning by milestone");
    return;
  }
  const projectId = gh('project', 'view', project.number, '--owner', project.owner, '--format', 'json', '--jq', '.id');
  const projectFields = gh('project', 'field-list', project.number, '--owner', project.owner, '--format', 'json', '--jq', '.fields[].name').split('\n');
  if (projectFields.includes('Iteration')) {
    console.log("The Project's Iteration field exists");
    return;
  }
  const sprints = iterations(sprint);
  const listed = sprints.map((it) => `{title:"${it.title}",startDate:"${it.startDate}",duration:${it.duration}}`).join(',');
  gh('api', 'graphql', '-f', `query=mutation{createProjectV2Field(input:{projectId:"${projectId}",dataType:ITERATION,name:"Iteration",
  iterationConfiguration:{startDate:"${sprints[0].startDate}",duration:${sprint.days},iterations:[${listed}]}}){projectV2Field{... on ProjectV2IterationField{name}}}}`,
  '--jq', '.data.createProjectV2Field.projectV2Field.name');
  console.log(`The Project's Iteration field created: four sprints of ${sprint.days / 7} week${sprint.days > 7 ? 's' : ''} from ${sprints[0].startDate}; add more in the Project's settings before they run out`);
  console.log("By hand (GitHub's API can't): the Status options, the views and the workflows, as the adoption skill's github.md says");
}
