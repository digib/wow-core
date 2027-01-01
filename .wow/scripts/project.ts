#!/usr/bin/env node
// wow's Project, as data: its views, Status's options in order and the workflows it needs (issues,
// project.md, which says what each view is for). setup-github.ts makes the views and options from it,
// status.ts guards the order. Printed as a table:
//   node .wow/scripts/project.ts

/** A view: its layout, filter, the fields it shows, the field it's grouped by and a board's columns.
 * None has a sort, so a table keeps the order its items are dragged into (issues, project.md) */
export interface View { name: string; layout: 'table' | 'board' | 'roadmap'; filter: string; fields?: string[]; groupBy?: string; columns?: string }

/** The order Status moves in; Done is the Project's workflows' */
export const ORDER = ['Backlog', 'Ready', 'In progress', 'In review', 'Done'];

/** The name of the Project's field of GitHub's iteration type, which holds its sprints. The views'
 * filters name it (sprint:@current, no:sprint), and a filter naming a field the Project lacks shows
 * the wrong issues: no:sprint every item, under the page's warning of an invalid value; read by API,
 * sprint:@current finds nothing, with no warning (digib/wow-core#134) */
export const SPRINT = 'Sprint';
/** Whether a view's filter names a field, by the word a filter has for it, in lower case with its
 * spaces as hyphens, or quoted: <field>:, no:<field> or has:<field>, negated or not. A label, a word
 * of free text or a longer field's name that holds the word isn't it */
export function filtersBy(filter: string, field: string): boolean {
  const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const name = field.trim().toLowerCase();
  const word = `(?:"${escaped(name)}"|"?${escaped(name.replace(/\s+/g, '-'))}"?)`;
  return new RegExp(`(^|[\\s,-])((no|has):${word}(?![\\w-])|${word}:)`, 'i').test(filter);
}
/** Whether a view's filter names the sprints' field */
export const bySprint = (filter: string) => filtersBy(filter, SPRINT);
/** What's said where the field has another name: setup-github.ts and plan.ts say it */
export const otherName = (project: string, name: string) =>
  `${project}'s sprints are in a field named "${name}", not "${SPRINT}": wow's views filter by sprint:, so they aren't made or compared until it's renamed, once for the Project, with setup-github.ts's --rename-sprint-field (adoption, github.md).`;

const TABLE = ['Title', 'Assignees', 'Status', 'Labels', 'Milestone', 'Priority'];

/** wow's views, made by setup-github.ts where a Project has none of the name */
export const VIEWS: View[] = [
  { name: 'This sprint', layout: 'board', filter: 'sprint:@current', columns: 'Status', fields: ['Title', 'Assignees', 'Status', 'Linked pull requests', 'Sub-issues progress'] },
  { name: 'Ready', layout: 'table', filter: 'status:Ready no:sprint -label:sprint -label:epic', groupBy: 'Priority', fields: TABLE },
  { name: 'Backlog', layout: 'table', filter: 'status:Backlog no:sprint -label:sprint -label:epic', groupBy: 'Priority', fields: TABLE },
  { name: 'To assess', layout: 'table', filter: 'label:"needs: assessment"', fields: TABLE },
  { name: 'Waiting on me', layout: 'table', filter: 'label:"needs: product owner","needs: designer","needs: sponsor"', fields: TABLE },
  // What closed over two weeks ago leaves it; Auto-archive stays off, so Insights still counts it (digib/wow-core#167)
  { name: 'Roadmap', layout: 'roadmap', filter: '-closed:<@today-14d -label:sprint -label:epic -label:"milestone: none" -label:"milestone: no goal yet"', groupBy: 'Milestone' },
  // Epics by their label, not by having sub-issues, which a group's parent has too; an epic has no
  // Priority, so no column for one (digib/wow-core#151)
  { name: 'Epics', layout: 'table', filter: 'label:epic', fields: ['Title', 'Assignees', 'Status', 'Milestone', 'Sub-issues progress'] },
];

/** The workflows wow needs on, and what each does; no API turns one on. Auto-add is one for each
 * repository on the Project, named by autoAdd (digib/wow-core#218) */
export const WORKFLOWS: [name: string, what: string][] = [
  ['Item added to project', 'setting Backlog'], ['Item closed', 'setting Done'], ['Pull request merged', 'setting Done'],
  ['Item reopened', 'setting In progress, for issues only'],
];

/** GitHub's own name for an Auto-add workflow, which says nothing of its repository */
export const AUTO_ADD = 'Auto-add to project';
/** A repository's Auto-add workflow's name: the API shows neither its repository nor its filter, so the
 * name is all that tells them apart (digib/wow-core#218) */
export const autoAdd = (repo: string) => `${AUTO_ADD}: ${repo}`;
/** Its filter, in place of GitHub's example (is:issue,pr is:open label:bug) */
export const AUTO_ADD_FILTER = 'is:issue is:open';

/** The workflow that stays off: Insights doesn't count archived items */
export const OFF = 'Auto-archive items';

if (import.meta.main) {
  console.log('| View | Layout | Grouped by | Filter |\n| --- | --- | --- | --- |');
  for (const v of VIEWS) console.log(`| ${v.name} | ${v.layout} | ${v.columns ? `${v.columns} (columns)` : v.groupBy ?? ''} | \`${v.filter}\` |`);
  console.log(`\nStatus: ${ORDER.join(', ')}\nWorkflows on: ${autoAdd('<repo>')} for each repository on the Project, filtered ${AUTO_ADD_FILTER}; ${WORKFLOWS.map(([name]) => name).join(', ')}; ${OFF} off`);
}
