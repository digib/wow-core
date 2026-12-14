#!/usr/bin/env node
// An issue's fields, the organisation's own (Priority, Target date), read or set by their names, since
// gh has no command for them (issues, Setting Priority):
//   node .wow/scripts/issue-field.ts <n>                          its values, one a line
//   node .wow/scripts/issue-field.ts <n> Priority High             a single-select field's option
//   node .wow/scripts/issue-field.ts <n> "Target date" 2026-12-15  a date
//   node .wow/scripts/issue-field.ts <n> Priority --clear          the field emptied
// On the current repository's issue, or another's with --repo <owner>/<name>. The ids are looked up
// each time: the field's and its options' from the organisation, the issue's own. An unknown field or
// option is refused with the ones there are.
import { execFileSync } from 'node:child_process';

interface Field { __typename: string; id: string; name: string; options?: { id: string; name: string }[] }
interface Value { issue_field_name: string; value: unknown; single_select_option?: { name: string } | null }

const USAGE = 'Usage: issue-field.ts <issue> [<field> <value> | <field> --clear] [--repo <owner>/<name>]';

class Refused extends Error {}

function gh(...args: string[]): string {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const err = (error as { stderr?: string }).stderr?.trim();
    throw new Refused(`gh ${args.slice(0, 2).join(' ')} failed${err ? `: ${err}` : ''}`);
  }
}

const graphql = (query: string, vars: Record<string, string> = {}) =>
  JSON.parse(gh('api', 'graphql', '-f', `query=${query}`, ...Object.entries(vars).flatMap(([k, v]) => ['-f', `${k}=${v}`])));

const quoted = (names: string[]) => names.map((name) => `"${name}"`).join(', ');

/** Whether gh's error is GitHub refusing the token, rather than the thing not being there */
export const tokenRefused = (message: string) => /Resource not accessible by (personal access token|integration)/.test(message);

/** What's said when the token may not read an organisation's issue fields or types (`adoption`, agents-account.md) */
export const tokenLacks = (owner: string, permission: 'Issue fields' | 'Issue types') =>
  `The token may not read ${owner}'s ${permission.toLowerCase()}: it needs the organisation's ${permission}: Read (adoption skill, agents-account.md).`;

/** The organisation's issue fields; refused where it has none, the owner is no organisation, or the
 * token may not read them */
function fields(owner: string): Field[] {
  let nodes: Field[] | undefined;
  try {
    nodes = graphql(`query($login:String!){organization(login:$login){issueFields(first:50){nodes{__typename
      ... on IssueFieldSingleSelect{id name options{id name}}
      ... on IssueFieldDate{id name} ... on IssueFieldText{id name} ... on IssueFieldNumber{id name}}}}}`, { login: owner })
      .data?.organization?.issueFields?.nodes;
  } catch (error) {
    const { message } = error as Error;
    if (tokenRefused(message)) throw new Refused(`${tokenLacks(owner, 'Issue fields')}\n${message}`);
    throw new Refused(`${owner} has no issue fields to set: it's no organisation, or they aren't enabled (Organization settings → Planning).\n${message}`);
  }
  if (!nodes?.length) throw new Refused(`${owner} has no issue fields (Organization settings → Planning).`);
  return nodes;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** A date as GitHub takes it, YYYY-MM-DD, and one the calendar has */
function isDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().startsWith(text);
}

/** The issue's values, one a line: `Priority: High` */
export function read(repo: string, issue: string): string {
  const values: Value[] = JSON.parse(gh('api', `repos/${repo}/issues/${issue}/issue-field-values`));
  if (!values.length) return `#${issue} has no issue fields set.`;
  return values.map((v) => `${v.issue_field_name}: ${v.single_select_option?.name ?? v.value}`).join('\n');
}

/** Sets a field to a value, or empties it where value is null, and says what it set */
export function set(repo: string, issue: string, name: string, value: string | null): string {
  const all = fields(repo.split('/')[0]);
  const field = all.find((f) => same(f.name, name));
  if (!field) throw new Refused(`No issue field "${name}". There are: ${quoted(all.map((f) => f.name))}.`);
  const issueId: string = JSON.parse(gh('api', `repos/${repo}/issues/${issue}`)).node_id;
  const mutation = (input: string, decl = '') =>
    `mutation($i:ID!,$f:ID!${decl}){setIssueFieldValue(input:{issueId:$i,issueFields:[{fieldId:$f,${input}}]}){clientMutationId}}`;
  const vars = { i: issueId, f: field.id };
  if (value === null) {
    graphql(mutation('delete:true'), vars);
    return `#${issue} ${field.name}: cleared`;
  }
  if (field.__typename === 'IssueFieldSingleSelect') {
    const options = field.options ?? [];
    const option = options.find((o) => same(o.name, value));
    if (!option) throw new Refused(`${field.name} has no option "${value}". It has: ${quoted(options.map((o) => o.name))}.`);
    graphql(mutation('singleSelectOptionId:$o', ',$o:ID!'), { ...vars, o: option.id });
    return `#${issue} ${field.name}: ${option.name}`;
  }
  if (field.__typename === 'IssueFieldDate') {
    if (!isDate(value)) throw new Refused(`${field.name} is a date: YYYY-MM-DD, not "${value}".`);
    graphql(mutation('dateValue:$d', ',$d:String!'), { ...vars, d: value });
    return `#${issue} ${field.name}: ${value}`;
  }
  throw new Refused(`${field.name} is a ${field.__typename.replace('IssueField', '').toLowerCase()} field: this sets single-select fields and dates.`);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--repo');
  let repo = at >= 0 ? args.splice(at, 2)[1] : undefined;
  const [issue, name, value, ...rest] = args;
  try {
    if (!issue || !/^#?\d+$/.test(issue) || (name && !value) || rest.length || (at >= 0 && !/^[^/\s]+\/[^/\s]+$/.test(repo ?? ''))) throw new Refused(USAGE);
    repo ??= JSON.parse(gh('repo', 'view', '--json', 'nameWithOwner')).nameWithOwner as string;
    const n = issue.replace(/^#/, '');
    console.log(name ? set(repo, n, name, value === '--clear' ? null : value) : read(repo, n));
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
