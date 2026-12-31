#!/usr/bin/env node
// Brings wow's defaults into a project (adoption skill): its skills, GitHub templates and workflows, each
// stamped with wow's commit and marked not to edit there. The first run also starts the project's
// WOW.md, lefthook.yml, .markdownlint-cli2.jsonc and docs/glossary.md from templates/, which are the project's own from then on.
//
//   node scripts/sync.ts <project dir>            copy what changed; refuses to overwrite a copy edited there
//   node scripts/sync.ts <project dir> --check    only report: up to date, behind, edited there, or new (exit 1 if not up to date)
//   node scripts/sync.ts <project dir> --force    copy, overwriting copies edited there
//   node scripts/sync.ts <project dir> --asks [--json]
//                                                 only what wow asks since the last sync (its Projects: footers), as tasks
//                                                 under each PR and its version for the sync's PR, or as JSON; changes nothing
//
// What's synced is read from wow's folders, so a file added to a skill goes with it: every file under
// .agents/skills/ and .wow/scripts/, lefthook's pre-push script (executable), the issue forms, the PR
// template and three workflows, the check's (wow-check.yml) left out where WOW.md says `ci: off`.
// Each coding agent WOW.md's `coding-agents:` names (Claude Code where it names none) gets its adapter, wow's coding-agents/<agent>/, into .wow/coding-agents/<agent>/, and what
// its project/ folder holds, by the path it's written to (.wow/scripts/coding-agents.ts, digib/wow#402): its
// settings (Claude Code's .claude/settings.json, Codex's .codex/hooks.json) are merged, its other files
// copied. Merged are the hooks that call the gate (.wow/scripts/agent-gate.ts), wow's deny rules keeping secret
// files, the commands printing a tool's token, the gh commands that can't be undone and Claude Code's memory folder out of an agent's reach, and its attribution: no line naming an agent, the commit's a
// `Co-authored-by:` of the agents' own account where WOW.md's `agents:` names one (digib/wow#211), and its
// other top-level settings, Claude Code's memory off (#152): wow's entries, found by the gate's path, that rule or that key, added or updated, the project's other settings kept, its own deny rules after wow's. A project
// whose WOW.md lists technologies under `stack:` also gets each one's skills, from stack/<technology>/,
// beside wow's in .agents/skills/, and the places it lists under `places:` theirs, from places/<code>/, the
// same way (#88); a technology or a place wow lacks, or two skills of one name, is refused. Each one's
// README.md stays in wow, named to weigh when it's first listed and again once wow changes it. A file the
// project keeps its own of is listed under `skip:` in its WOW.md, and left alone; an entry ending in /
// skips every file under it, a skill the project doesn't take; the upgrades skill skipped in a
// project with a package manifest at its root (package.json, pyproject.toml, …) is refused, where wow ships it. A skill (or other file) never synced
// there is new, for the project to weigh before it's taken or skipped. Sync never deletes: a file wow
// no longer ships is named, for the project to remove; a folder wow moved (a renamed skill) is taken at
// its new path, a skip of the old one still holding. A copy there the project changed is named edited
// and refused until its change is moved, and the project's own file there holds wow's renamed skill back
// as its decision (#256). What it wrote, and from which commit of wow, it
// records in .wow/version. The product's other repositories, WOW.md's `repos:`, are checked: each clone there
// and its origin that repository, its WOW.md at origin/HEAD compared where it plans on the same Project; each
// one listed is opened to each coding agent as its adapter says, an agent with no way named (#217).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { type Adapter, adapter, codingAgents } from '../.wow/scripts/coding-agents.ts';
import { releasedIn } from '../.wow/scripts/commits.ts';
import { problems } from '../.wow/scripts/check-message.ts';
import { ciOn, list, parse as parseFront, setting } from '../.wow/scripts/front-matter.ts';
import { clones, differences, repos, sameProject } from '../.wow/scripts/repos.ts';
import { content, fileAt, isSkipped, recorded as recordedIn, STAMP } from '../.wow/scripts/gates.ts';
import { changes, releaseNotes } from '../.wow/scripts/release-notes.ts';
import { parse as parseCore, RECORD as CORE } from '../.wow/scripts/core.ts';

const wow = resolve(import.meta.dirname, '..');

/** Every file under a folder of wow, as paths from wow's root */
function under(folder: string): string[] {
  return readdirSync(join(wow, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(wow, join(entry.parentPath, entry.name)))
    .sort();
}

/** What a project gets from wow, by its path there, each with the path in wow it's copied from: wow's
 * own, the skills of each technology of its stack and of each of its places beside wow's, and each coding
 * agent's adapter with the files it writes into a project, its settings (.json), which are merged rather
 * than copied, aside */
export function synced(stack: string[] = [], agents: string[] = [], places: string[] = []): Map<string, string> {
  const files = new Map([
    ...under('.agents/skills'),
    ...under('.github/ISSUE_TEMPLATE').filter((f) => f.endsWith('.yml') && !f.endsWith('/config.yml')),
    '.github/pull_request_template.md',
    '.github/workflows/version-tag.yml',
    '.github/workflows/pr-body.yml',
    CI_WORKFLOW,
    ...under('.wow/scripts'),
    '.lefthook/pre-push/wow.sh',
  ].map((f) => [f, f]));
  for (const [folder, names] of [[STACK, stack], [PLACES, places]] as const) {
    for (const name of names) {
      // Only what's in a skill's folder; a file beside them (its README) is the technology's or place's own
      for (const f of under(`${folder}/${name}`).filter((f) => f.split('/').length > 3)) {
        files.set(`.agents/skills/${f.split('/').slice(2).join('/')}`, f);
      }
    }
  }
  for (const agent of agents) {
    for (const f of under(`${ADAPTERS}/${agent}`)) {
      const into = f.slice(`${ADAPTERS}/${agent}/`.length);
      if (!into.startsWith('project/')) files.set(`.wow/${f}`, f);
      else if (!into.endsWith('.json')) files.set(into.slice('project/'.length), f);
    }
  }
  return files;
}

/** The workflow running WOW.md's check on every PR (digib/wow#505), left out where WOW.md's `ci` is off */
export const CI_WORKFLOW = '.github/workflows/wow-check.yml';

/** The coding agents' adapters in wow */
const ADAPTERS = 'coding-agents';

/** The coding agents wow has an adapter for */
export function codingAgentsKnown(): string[] {
  return readdirSync(join(wow, ADAPTERS), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** An agent's settings in a project, each with the path in wow its entries come from: its project/
 * folder's .json files */
export function agentSettings(agent: string): Map<string, string> {
  const project = `${ADAPTERS}/${agent}/project/`;
  return new Map(under(project).filter((f) => f.endsWith('.json')).map((f) => [f.slice(project.length), f]));
}

/** wow's folders of what a project lists in WOW.md, each by the key that lists it: its technologies, and
 * the places it works in, the EU or a country by its ISO 3166-1 alpha-2 code (#88) */
const STACK = 'stack';
const PLACES = 'places';

/** What one of those folders holds, by name */
function folders(folder: string): string[] {
  if (!existsSync(join(wow, folder))) return [];
  return readdirSync(join(wow, folder), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** The technologies in wow's stack/ */
export const technologies = () => folders(STACK);

/** The places in wow's places/ */
export const placesKnown = () => folders(PLACES);

/** Each skill of the stack's technologies or of the places named as one of wow's or of another
 * technology's or place's: both would be copied to one folder */
export function clashes(stack: string[], places: string[] = []): string[] {
  const seen = new Map(readdirSync(join(wow, '.agents/skills')).map((name) => [name, `wow's skill ${name}`]));
  const found: string[] = [];
  for (const [folder, names] of [[STACK, stack], [PLACES, places]] as const) {
    for (const name of names) {
      for (const skill of folders(`${folder}/${name}`)) {
        const here = `${folder}/${name}/${skill}/`;
        const other = seen.get(skill);
        if (other) found.push(`${here} has the name of ${other}`);
        else seen.set(skill, here);
      }
    }
  }
  return found;
}

/** A file as it's written into the project: the stamp after a skill's front matter, after a script's shebang, else on top */
function render(file: string, stamp: string): string {
  const text = readFileSync(join(wow, file), 'utf8');
  if (file.endsWith('/SKILL.md')) {
    const lines = text.split('\n');
    const end = lines.indexOf('---', 1);
    lines.splice(end + 1, 0, '', `<!-- ${stamp} -->`);
    return lines.join('\n');
  }
  if (file.endsWith('.yml') || file.endsWith('.rules')) return `# ${stamp}\n${text}`;
  if (file.endsWith('.md')) return `<!-- ${stamp} -->\n\n${text}`;
  if (file.endsWith('.ts') && text.startsWith('#!')) return text.replace(/\n/, `\n// ${stamp}\n`);
  if (file.endsWith('.ts')) return `// ${stamp}\n${text}`;
  if (file.endsWith('.sh') && text.startsWith('#!')) return text.replace(/\n/, `\n# ${stamp}\n`);
  return text;
}

/** The gate, and its path until digib/wow#402, by which a project's hooks still find it until their next sync */
const GATE = '.wow/scripts/agent-gate.ts';
const OLD_GATE = '.wow/scripts/claude-gate.ts';
interface Hook { command?: unknown }
interface Group { matcher?: string; hooks?: Hook[] }
type Attribution = Record<string, unknown>;
interface Settings {
  permissions?: { deny?: unknown[] } & Record<string, unknown>;
  hooks?: { PreToolUse?: Group[] } & Record<string, unknown>;
  attribution?: Attribution;
  [key: string]: unknown;
}
const isGate = (hook: Hook) => typeof hook?.command === 'string' && [GATE, OLD_GATE].some((path) => (hook.command as string).includes(path));

/** What a project got of an agent's settings at a commit of wow: its adapter's entries (`source`) or,
 * at a commit before adapters (digib/wow#402), wow's own file at the project's path, Claude Code's
 * .claude/settings.json then; none where neither is there or JSON */
export function settingsAt(revision: string, source: string, path: string): Settings {
  for (const from of [source, path]) {
    const text = fileAt(revision, from, wow);
    if (text === undefined) continue;
    try { return JSON.parse(text) as Settings; } catch { /* not JSON then */ }
  }
  return {};
}

const rules = (settings: Settings): unknown[] => Array.isArray(settings.permissions?.deny) ? settings.permissions.deny : [];
const oneOf = (list: string[]) => (rule: unknown): rule is string => typeof rule === 'string' && list.includes(rule);

/** wow's deny rules found in the project's settings, in the project's order: those in `wows` */
export function denied(settings: Settings, wows: string[]): string[] {
  return rules(settings).filter(oneOf(wows));
}

/** The settings with wow's deny rules first and the project's own after them, in their order, the rules wow
 * had and no longer has (`gone`) removed: a project's `!` rule carves its exception out of the rules before
 * it in the same file, and a stale one of wow's would go on carving (digib/wow#188) */
export function withDenied(settings: Settings, wows: string[], gone: string[] = []): Settings {
  if (!wows.length && !gone.length) return settings;
  const own = rules(settings).filter((rule) => !oneOf([...wows, ...gone])(rule));
  return { ...settings, permissions: { ...settings.permissions, deny: [...wows, ...own] } };
}

/** The settings' attribution, empty where it isn't an object */
const attributionOf = ({ attribution: a }: Settings): Attribution => a && typeof a === 'object' && !Array.isArray(a) ? a : {};

/** The settings' attribution, only the keys in `keys`; none if it has none of them */
export function attributed(settings: Settings, keys: string[]): Attribution | undefined {
  return keyed(attributionOf(settings), keys);
}

/** The settings with wow's attribution keys set to wow's values (empty: Claude Code adds no line naming
 * itself, git's "No agent's vendor signs a commit", digib/wow#198), the keys wow had and no longer has (`gone`)
 * removed, the project's other keys kept */
export function withAttribution(settings: Settings, wows: Attribution | undefined, gone: string[] = []): Settings {
  if (!wows && !gone.length) return settings;
  const kept = Object.fromEntries(Object.entries(attributionOf(settings)).filter(([key]) => !gone.includes(key)));
  const attribution = { ...kept, ...wows };
  if (Object.keys(attribution).length) return { ...settings, attribution };
  const { attribution: _, ...rest } = settings;
  return rest;
}

/** wow's other settings' keys: each top-level one but the hooks, the deny rules' and the attribution's (#152).
 * Each is replaced whole, so wow's are single values: an object (`env`) would take the project's own keys with it */
const othersOf = (settings: Settings): string[] => Object.keys(settings).filter((key) => !['hooks', 'permissions', 'attribution'].includes(key));

/** The settings' top-level values of `keys`, in their order; none if it has none of them */
export function keyed(settings: Settings, keys: string[]): Record<string, unknown> | undefined {
  const found = keys.filter((key) => key in settings);
  return found.length ? Object.fromEntries(found.map((key) => [key, settings[key]])) : undefined;
}

/** The settings with wow's other settings set to wow's values, those wow had and no longer has (`gone`)
 * removed, the project's own kept, as the attribution's keys are (#152) */
export function withOthers(settings: Settings, wows: Record<string, unknown> | undefined, gone: string[] = []): Settings {
  const kept = Object.fromEntries(Object.entries(settings).filter(([key]) => !gone.includes(key)));
  return { ...kept, ...wows };
}

/** WOW.md's `agents:`, the agents' own account as `<login> <address>`; '' where it names none. One that
 * isn't that shape, or that the commit-msg hook would refuse as a vendor's, is refused, since Claude Code
 * would write it into every agent's commit as it stands */
export function agentsOf(target: string): string {
  const agents = setting('agents', '', join(target, 'WOW.md'));
  if (agents && !/^[A-Za-z0-9-]+(\[bot\])? <[^<>\s]+@[^<>\s]+>$/.test(agents)) {
    throw new Error(`WOW.md's agents: "${agents}" isn't <login> <address>, e.g. example-bot <123+example-bot@users.noreply.github.com>`);
  }
  if (agents && problems('commit', `Co-authored-by: ${agents}`).length) {
    throw new Error(`WOW.md's agents: "${agents}" names an agent's vendor, which the commit-msg hook refuses: name the organisation's own account`);
  }
  return agents;
}

/** wow's attribution with its commit line made the project's: `Co-authored-by:` the agents' account,
 * or empty where there's none; a project wow gives no commit key keeps none */
export function coAuthored(wows: Attribution | undefined, agents: string): Attribution | undefined {
  if (!wows || !('commit' in wows)) return wows;
  return { ...wows, commit: agents ? `Co-authored-by: ${agents}` : '' };
}

/** The PreToolUse entries calling the gate, each group with only those */
export function gateHooks(settings: Settings): Group[] {
  return (settings.hooks?.PreToolUse ?? [])
    .map((group) => ({ ...group, hooks: (group.hooks ?? []).filter(isGate) }))
    .filter((group) => group.hooks.length);
}

/** The settings with the gate's entries replaced by `groups`, where the first of them was (or last),
 * everything else as it was: other hooks in a group with the gate's stay, a group left empty goes */
export function withGateHooks(settings: Settings, groups: Group[]): Settings {
  const before = settings.hooks?.PreToolUse ?? [];
  const at = before.findIndex((group) => (group.hooks ?? []).some(isGate));
  const kept = before.flatMap((group, i) => {
    const hooks = (group.hooks ?? []).filter((hook) => !isGate(hook));
    return hooks.length || !(group.hooks ?? []).length ? [{ ...group, hooks, i }] : [];
  });
  const place = at < 0 ? kept.length : kept.filter((group) => group.i < at).length;
  const list: Group[] = kept.map(({ i: _, ...group }) => group);
  list.splice(place, 0, ...groups);
  return { ...settings, hooks: { ...settings.hooks, PreToolUse: list } };
}

/** The list at a path of keys in an agent's settings (its adapter's `directories`); empty where there's none */
export function listAt(settings: Record<string, unknown>, keys: string[]): unknown[] {
  const value = keys.reduce<unknown>((at, k) => at && typeof at === 'object' && !Array.isArray(at) ? (at as Record<string, unknown>)[k] : undefined, settings);
  return Array.isArray(value) ? value : [];
}

/** The settings with the list at a path of keys replaced, the key removed where it's empty, the rest as it was */
export function withList(settings: Record<string, unknown>, keys: string[], list: unknown[]): Record<string, unknown> {
  const result = structuredClone(settings);
  const parent = keys.slice(0, -1).reduce<Record<string, unknown>>((at, k) => {
    if (!at[k] || typeof at[k] !== 'object' || Array.isArray(at[k])) at[k] = {};
    return at[k] as Record<string, unknown>;
  }, result);
  const key = keys.at(-1) as string;
  if (list.length) parent[key] = list;
  else delete parent[key];
  return result;
}

/** A package manifest at a project's root: a project with code, whose dependencies go stale (digib/wow#180) */
const MANIFESTS = ['package.json', 'pyproject.toml', 'requirements.txt', 'Gemfile', 'go.mod', 'Cargo.toml', 'composer.json',
  'pom.xml', 'build.gradle', 'build.gradle.kts'];
const UPGRADES = '.agents/skills/upgrades/';

/** Why WOW.md's skip can't stand: the upgrades skill skipped by a project with code, under its name or an old
 * one, named as WOW.md has it; none if it can, or where this wow doesn't ship it (wow-core, digib/wow#421) */
function untakeable(target: string, skips: string[]): string | undefined {
  if (!existsSync(join(wow, UPGRADES, 'SKILL.md'))) return undefined;
  const manifest = MANIFESTS.find((f) => existsSync(join(target, f)));
  const entry = skips.find((s) => isSkipped(`${UPGRADES}SKILL.md`, [moved(s)]));
  if (!manifest || !entry) return undefined;
  return `WOW.md's skip: ${entry} skips ${UPGRADES}, which every project with code takes, and this one has ${manifest}: ` +
    'its dependencies go stale however few they are. Take it out of skip.';
}

/** Paths wow moved, each old one with its new one, in order, so a path moved twice is carried both
 * times: .github/scripts/ before digib/wow#112, four core skills renamed before the first public release (digib/wow#420,
 * digib/wow#427), the week's skill and form named for the sprint (digib/wow#439), and git-workflow, which became git
 * when the tracker's half left it for a new skill, issues (digib/wow#428): that one is new, to weigh; and the last
 * two skills named with two words, before the release (digib/wow#447, digib/wow#466); the gate, named after no agent (digib/wow#402);
 * and the script named for the sprint, as the Project's field is (digib/wow-core#134) */
const MOVED: [string, string][] = [
  ['.github/scripts/', '.wow/scripts/'],
  ['.agents/skills/core-principles/', '.agents/skills/principles/'],
  ['.agents/skills/ticket-session/', '.agents/skills/session/'],
  ['.agents/skills/weekly-cycle/', '.agents/skills/week/'],
  ['.agents/skills/adopting/', '.agents/skills/adoption/'],
  ['.agents/skills/week/', '.agents/skills/sprint/'],
  ['.github/ISSUE_TEMPLATE/week.yml', '.github/ISSUE_TEMPLATE/sprint.yml'],
  ['.agents/skills/git-workflow/', '.agents/skills/git/'],
  ['.agents/skills/dependency-upgrades/', '.agents/skills/upgrades/'],
  ['.agents/skills/data-ownership/', '.agents/skills/ownership/'],
  ['.wow/scripts/iteration.ts', '.wow/scripts/sprint.ts'],
  [OLD_GATE, GATE],
];

/** A path where wow has it now, after every move */
const moved = (p: string) => MOVED.reduce((path, [from, to]) => path.startsWith(from) ? to + path.slice(from.length) : path, p);

/** Folders wow split, each old one with the new folder its other half went to: a skip of the whole old
 * folder keeps both halves out (digib/wow#428) */
const SPLIT: [string, string][] = [['.agents/skills/git-workflow/', '.agents/skills/issues/']];

/** Where wow has a file now: its path after every move, and the folder its other half went to where its folder was split */
const nowAt = (p: string) => [moved(p), ...SPLIT.filter(([from]) => p.startsWith(from)).map(([, to]) => to)];

/** wow's scripts, taken as a whole */
const SCRIPTS = '.wow/scripts/';

/** What's taken or skipped as a whole: a skill, by its directory, and wow's scripts, which every
 * project runs (digib/wow#202); any other file by itself */
const unit = (file: string) => /^(\.agents\/skills\/[^/]+\/|\.wow\/scripts\/)/.exec(file)?.[0] ?? file;

const gitWow = (...args: string[]) => execFileSync('git', ['-C', wow, ...args], { encoding: 'utf8' }).trim();
function knows(revision: string): boolean {
  try { gitWow('rev-parse', '-q', '--verify', `${revision}^{commit}`); return true; } catch { return false; }
}
/** The core wow took by a hop (.wow/core, digib/wow#498) at a commit of wow's, or undefined before one
 * and where the file there isn't a record */
function coreAt(revision: string) {
  return parseCore(fileAt(revision, CORE, wow) ?? '');
}

/** The versions of the core wow took since the last sync, oldest first, each named once: read from the record's history, not tags */
function coresSince(last: string): string[] {
  const versions = gitWow('log', '--first-parent', '--reverse', '--format=%H', `${last}..HEAD`, '--', CORE).split('\n').filter(Boolean).map((c) => coreAt(c)?.version);
  return [...new Set(versions.filter((v): v is string => !!v))];
}
const pullFirst = (last: string) => `The last sync was from wow@${last}, which this clone doesn't have: pull, then run again to see what changed since.`;

/** What wow asks of a project since its last sync, one entry for each Projects: footer, oldest first */
function asksSince(last: string): { pr: number | null; title: string; version: string | null; ask: string }[] {
  return changes(last).flatMap((change) => change.asks.map((ask) => ({ pr: change.pr, title: change.title, version: releasedIn(change.commit) || null, ask })));
}

/** The asks as the sync PR's tasks, each under its PR and the version it was released in */
function asTasks(asks: ReturnType<typeof asksSince>): string {
  let out = '';
  let under = '';
  for (const { pr, title, version, ask } of asks) {
    const heading = `- ${title}${pr ? ` (#${pr})` : ''}, ${version ?? 'not released yet'}\n`;
    if (heading !== under) out += under = heading;
    out += `  - [ ] ${ask}\n`;
  }
  return out.replace(/\n$/, '');
}

if (import.meta.main) process.exitCode = await main();

/** The command line's sync, check or asks: its exit code */
async function main(): Promise<number> {
  const [dir, mode = '', format = ''] = process.argv.slice(2);
  if (!dir || !existsSync(dir) || !['', '--check', '--force', '--asks'].includes(mode) || (format && !(mode === '--asks' && format === '--json'))) {
    console.error('usage: sync.ts <project dir> [--check|--force|--asks [--json]]');
    return 2;
  }
  const target = resolve(dir);
  // release-notes.ts and commits.ts read the git of the directory they run in
  process.chdir(wow);
  const lockFile = join(target, '.wow/version');
  // .wow-version until digib/wow#112: read once, and named for removal once .wow/version is written
  const oldLockFile = join(target, '.wow-version');
  const readFrom = existsSync(lockFile) ? lockFile : existsSync(oldLockFile) ? oldLockFile : '';
  const lock = readFrom ? readFileSync(readFrom, 'utf8').split('\n') : [];
  const last = lock.find((l) => l.startsWith('sync '))?.split(' ')[1];

  if (mode === '--asks') {
    if (!last) {
      console.error(`${readFrom || lockFile} names no sync: run sync.ts first.`);
      return 1;
    }
    if (!knows(last)) {
      console.error(pullFirst(last));
      return 1;
    }
    const asks = asksSince(last);
    if (format === '--json') console.log(JSON.stringify(asks, null, 2));
    else console.log(asks.length ? asTasks(asks) : `Nothing asked since the last sync (${last}).`);
    return 0;
  }

  // Each listed once, however often WOW.md names it
  const stack = [...new Set(list(STACK, join(target, 'WOW.md')))];
  const places = [...new Set(list(PLACES, join(target, 'WOW.md')))];
  for (const [folder, names] of [[STACK, stack], [PLACES, places]] as const) {
    const known = folders(folder);
    const unknown = names.filter((t) => !known.includes(t));
    if (unknown.length) {
      console.error(`WOW.md's ${folder}: wow has no ${unknown.join(', ')} (${folder}/: ${known.join(', ') || 'none yet'})`);
      return 2;
    }
  }
  const { agents, named } = codingAgents(join(target, 'WOW.md'));
  const knownAgents = codingAgentsKnown();
  const unknownAgents = agents.filter((a) => !knownAgents.includes(a));
  if (unknownAgents.length) {
    console.error(`WOW.md's coding-agents: wow has no adapter for ${unknownAgents.join(', ')} (coding-agents/: ${knownAgents.join(', ')})`);
    return 2;
  }
  if (!named) console.log(`agents    WOW.md names no coding-agents: taking ${agents.join(', ')}, as before; name the project's (adoption skill, 2. WOW.md)`);
  const adapters = new Map<string, Adapter>();
  for (const name of agents) adapters.set(name, await adapter(name, join(wow, '.wow/scripts')) as Adapter);
  // An agent taken out of coding-agents: whose settings still call the gate keeps its adapter, which the
  // gate reads its input with, so a person still on it isn't refused every command and edit; its
  // settings are the project's to change (digib/wow#402)
  const calls = (f: string) => existsSync(join(target, f)) && [GATE, OLD_GATE].some((gate) => readFileSync(join(target, f), 'utf8').includes(gate));
  const lingering = knownAgents.filter((a) => !agents.includes(a) && [...agentSettings(a).keys()].some(calls));
  for (const a of lingering) {
    console.log(`agents    ${[...agentSettings(a).keys()].filter(calls).join(', ')} still call the gate, but WOW.md's coding-agents: doesn't name ${a}: name it again, or remove wow's hooks there; its adapter stays meanwhile`);
  }
  const clashing = clashes(stack, places);
  for (const clash of clashing) console.error(`${clash}: one folder can't hold both; rename one in wow`);
  if (clashing.length) return 2;
  if (gitWow('status', '--porcelain') && mode !== '--check') {
    console.error('wow has uncommitted changes: commit them first, so the copies name a commit that has them.');
    return 1;
  }
  const sha = gitWow('rev-parse', '--short', 'HEAD');
  const stamp = `${STAMP}${sha} by its scripts/sync.ts: don't edit here. A difference goes in WOW.md.`;
  const recorded = recordedIn(lock.join('\n'));
  // The project's own file at a path wow moved (recorded with no hash: there before wow, and refused)
  // holds wow's renamed skill back, both halves of a split one, as the project's decision: copying it
  // would pass the refusal by. Not once the new folder has a hash of its own, and never wow's scripts,
  // which every project runs (#256)
  const had = new Set([...recorded].filter(([, h]) => h).map(([p]) => unit(p)));
  const held = new Set<string>();
  // What the project's record holds itself, before a moved file's is carried to where wow has it now
  const before = new Map(recorded);
  const written = list('skip', join(target, 'WOW.md'));
  for (const [p, h] of recorded) {
    // Its own file skipped by its path is already decided
    if (h || moved(p) === p || isSkipped(p, written) || !existsSync(join(target, p))) continue;
    for (const u of nowAt(p).map(unit)) if (u !== SCRIPTS && !had.has(u)) held.add(u);
  }
  // A file wow moved is the same one at its new path: taken, not new. The old path stays recorded, so
  // the copy left there is named as gone.
  for (const [p, h] of [...recorded]) {
    if (moved(p) !== p && !recorded.has(moved(p)) && !held.has(unit(moved(p)))) recorded.set(moved(p), h);
  }
  // A skip written for the old path still keeps the file out where it's now, both halves of a split folder
  const skips = written.flatMap((s) => [moved(s), ...SPLIT.filter(([from]) => s === from).map(([, to]) => to)]);
  const refusal = untakeable(target, written);
  if (refusal) {
    console.error(refusal);
    return 2;
  }
  let ci: boolean;
  try { ci = ciOn(existsSync(join(target, 'WOW.md')) ? readFileSync(join(target, 'WOW.md'), 'utf8') : ''); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  try { agentsOf(target); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  let listed: Map<string, string>;
  try { listed = repos(join(target, 'WOW.md')); } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  const taken = new Set([...recorded.keys()].map(unit));
  const stateOf = (f: string, have: string, want: string, was: string) => have === want ? 'current'
    : !have && !taken.has(unit(f)) ? 'new' // never synced here: a decision, not an update
    : have && was && have !== was ? 'edited'
    : have && !was ? 'edited' // there before wow: the project's own until it's skipped or overwritten
    : 'behind';

  let status = 0;
  const added = new Set<string>();
  const newLock = [`sync ${sha}`];
  // Which core it holds, where wow took one by a hop: the versions taken since the last sync named
  // What's read of wow's commits is read here, before anything is written: its core at HEAD and at each
  // hop since the last sync, and what the project got of each agent's settings then. Where git can't
  // read one, the sync stops after git's own line, not among its copies (#255)
  let core: ReturnType<typeof coreAt>;
  let between: string[] = [];
  const hadCore = lock.find((l) => l.startsWith('core '))?.split(' ')[1];
  const settingsBefore = new Map<string, Settings>();
  try {
    core = coreAt('HEAD');
    if (!core && fileAt('HEAD', CORE, wow) !== undefined) {
      console.error(`${CORE} doesn't start with core <version> <commit>: write it with node .wow/scripts/core.ts take <version>`);
      return 1;
    }
    const now = core?.version;
    if (now && last && knows(last)) between = coresSince(last).filter((v) => v !== now && v !== hadCore);
    for (const name of adapters.keys()) {
      for (const [path, source] of agentSettings(name)) {
        if (!isSkipped(path, skips)) settingsBefore.set(path, last && knows(last) ? settingsAt(last, source, path) : {});
      }
    }
  } catch (error) {
    // git's failure carries its exit status; anything else is a fault of the sync's own, and is thrown as one
    if (typeof (error as { status?: unknown }).status !== 'number') throw error;
    console.error("git couldn't read a file of wow's at one of its commits, as it says above: nothing is written until it can");
    return 1;
  }
  if (core) {
    newLock.push(`core ${core.version} ${core.commit}`);
    if (hadCore !== core.version) console.log(`core      ${hadCore ?? 'none'} → ${core.version}${between.length ? ` (taken between: ${between.join(', ')})` : ''}`);
  }
  const files = synced(stack, [...agents, ...lingering], places);
  for (const [f, source] of files) {
    if (isSkipped(f, skips)) { console.log(`skipped   ${f} (WOW.md)`); continue; }
    if (f === CI_WORKFLOW && !ci) {
      // Synced while ci was on: it still runs, and the ruleset may still require it
      const left = existsSync(join(target, f)) ? ": still there from an earlier sync; remove it from the project, and `wow check` from the default branch's ruleset" : '';
      console.log(`skipped   ${f} (WOW.md's ci: off)${left}`);
      continue;
    }
    if (held.has(unit(f)) && mode !== '--force') {
      // Held back beside the project's own file, which the lines below name: nothing of it copied or recorded
      status = 1;
      if (mode === '--check') {
        added.add(unit(f));
        console.log(`new       ${f}`);
      }
      continue;
    }
    const rendered = render(source, stamp);
    const want = content(rendered);
    const path = join(target, f);
    const have = existsSync(path) ? content(readFileSync(path, 'utf8')) : '';
    const was = recorded.get(f) ?? '';
    const state = stateOf(f, have, want, was);

    if (mode === '--check') {
      if (state !== 'current') status = 1;
      if (state === 'new') added.add(unit(f));
      console.log(`${state.padEnd(10)}${f}`);
      newLock.push(`${was}  ${f}`);
      continue;
    }
    if (state === 'edited' && mode !== '--force') {
      console.error(`edited    ${f}: changed in the project; move the change to WOW.md, skip the file there, or run with --force`);
      status = 1;
      newLock.push(`${was}  ${f}`);
      continue;
    }
    if (state !== 'current') {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, rendered);
      // Executable, as lefthook makes its scripts when it runs them, so the tree doesn't change then (digib/wow#261)
      if (f.endsWith('.sh')) chmodSync(path, 0o755);
      console.log(`copied    ${f}`);
    }
    newLock.push(`${want}  ${f}`);
  }
  // Each agent's settings, its hooks for the gate, wow's deny rules, its attribution and its other settings, merged into the
  // project's: wow's entries, its adapter's, are the source. Each hash holds only what wow had when it was recorded
  // (the hooks alone before the deny rules, no attribution before digib/wow#198), so a project synced then is
  // behind, not edited, even where its own settings hold one of wow's. A rule or attribution key wow had
  // at the last sync and has no longer, as a setting, is wow's to remove.
  for (const [name, one] of adapters) {
    for (const [SETTINGS, source] of agentSettings(name)) {
      if (isSkipped(SETTINGS, skips)) { console.log(`skipped   ${SETTINGS} (WOW.md)`); continue; }
      const wows = JSON.parse(readFileSync(join(wow, source), 'utf8')) as Settings;
      const deny = rules(wows).filter((rule): rule is string => typeof rule === 'string');
      const keys = Object.keys(attributionOf(wows));
      const others = othersOf(wows);
      const what = ["the gate's hooks", deny.length && "wow's deny rules", keys.length && `${one.name}'s attribution`, others.length && `${one.name}'s ${others.join(', ')}`].filter(Boolean).join(', ');
      // The commit's line is the project's: its agents' account as co-author, where WOW.md names one (digib/wow#211)
      const attribution = coAuthored(attributed(wows, keys), agentsOf(target));
      const before = settingsBefore.get(SETTINGS) ?? {};
      const gone = rules(before).filter((rule): rule is string => typeof rule === 'string' && !deny.includes(rule));
      const goneKeys = Object.keys(attributionOf(before)).filter((key) => !keys.includes(key));
      const goneOthers = othersOf(before).filter((key) => !others.includes(key));
      const settled = keyed(wows, others);
      const hash = (groups: Group[], rules: string[], attribution?: Attribution, set?: Record<string, unknown>) => {
        if (!groups.length && !rules.length && !attribution && !set) return '';
        const held = set ? { hooks: groups, deny: rules, attribution, settings: set } : attribution ? { hooks: groups, deny: rules, attribution } : rules.length ? { hooks: groups, deny: rules } : groups;
        return createHash('sha256').update(JSON.stringify(held)).digest('hex');
      };
      const groups = gateHooks(wows);
      const path = join(target, SETTINGS);
      let settings: Settings | undefined = {};
      try {
        if (existsSync(path)) settings = JSON.parse(readFileSync(path, 'utf8')) as Settings;
      } catch (error) {
        console.error(`invalid   ${SETTINGS}: ${(error as Error).message}; fix it, then run again`);
        settings = undefined;
        status = 1;
      }
      if (settings) {
        const want = hash(groups, deny, attribution, settled);
        const was = recorded.get(SETTINGS) ?? '';
        // What the project holds of wow's: the whole of it, unless an earlier shape of the hash (the hooks
        // alone, no attribution, no other settings) matches the last sync's. Only the whole is compared with wow's now, since
        // an earlier shape is blind to what wow has since dropped (all its deny rules, its attribution, its settings)
        const hooks = gateHooks(settings);
        const held = denied(settings, [...deny, ...gone]);
        const owned = attributed(settings, [...keys, ...goneKeys]);
        const whole = hash(hooks, held, owned, keyed(settings, [...others, ...goneOthers]));
        const have = whole === want ? whole : [hash(hooks, []), hash(hooks, held), hash(hooks, held, owned)].find((h) => h === was) ?? whole;
        const state = stateOf(SETTINGS, have, want, was);
        if (mode === '--check') {
          if (state !== 'current') status = 1;
          if (state === 'new') added.add(SETTINGS);
          console.log(`${state.padEnd(10)}${SETTINGS} (${what})`);
          newLock.push(`${was}  ${SETTINGS}`);
        } else if (state === 'edited' && mode !== '--force') {
          console.error(`edited    ${SETTINGS}: the gate's hooks, wow's deny rules, its attribution or its settings changed in the project; add a rule in scripts/gate.local.ts or a ! deny rule of the project's own after wow's, a setting of a person's own in .claude/settings.local.json, skip the file in WOW.md, or run with --force`);
          status = 1;
          newLock.push(`${was}  ${SETTINGS}`);
        } else {
          if (state !== 'current') {
            mkdirSync(dirname(path), { recursive: true });
            const result = withOthers(withAttribution(withDenied(withGateHooks(settings, groups), deny, gone), attribution, goneKeys), settled, goneOthers);
            writeFileSync(path, `${JSON.stringify(result, null, 2)}\n`);
            console.log(`merged    ${SETTINGS} (${what})`);
          }
          newLock.push(`${want}  ${SETTINGS}`);
        }
      } else newLock.push(`${recorded.get(SETTINGS) ?? ''}  ${SETTINGS}`);
    }
  }

  // The product's other repositories (#217): each clone checked, never taken for an empty repository; its
  // WOW.md, as its origin/HEAD has it, compared with this one's where both name one Project; and each one
  // listed opened to each coding agent as its adapter says, whether or not it's cloned on this machine, so
  // the settings are the same for everyone; the project's own entries kept, and recorded as the sync's
  // only what it added
  const paths = [...listed.values()];
  const here = { data: existsSync(join(target, 'WOW.md')) ? parseFront(readFileSync(join(target, 'WOW.md'), 'utf8')).data : new Map(), text: '', from: 'file' as const, note: '' };
  const project = here.data.get('project');
  for (const clone of clones(target, here)) {
    const { name } = clone;
    if ('unread' in clone) {
      console.log(clone.unread === 'clone' ? `unread    ${name}: can't be read, ${clone.why}`
        : clone.unread === 'head' ? `unread    ${name}'s WOW.md: can't be read, ${clone.why}`
        : `differs   ${name}'s WOW.md at origin/HEAD doesn't read: ${clone.why}`);
      status = 1;
    } else if ('none' in clone) console.log(`read only ${name}: no WOW.md at its origin/HEAD`);
    else if (!sameProject(clone.settings.data.get('project'), project)) console.log(`read only ${name}: not on this one's Project`);
    else {
      for (const difference of differences(here, clone.settings)) {
        console.log(`differs   ${name}'s WOW.md at origin/HEAD: ${difference}`);
        status = 1;
      }
    }
  }
  const opened = new Map(lock.filter((l) => l.startsWith('opened ')).map((l) => {
    const [, file, list] = /^opened (\S+) (.*)$/.exec(l) ?? [];
    try { return [file, JSON.parse(list) as string[]] as const; } catch { return [file, [] as string[]] as const; }
  }));
  // One directory however it's written, ../infra/ as ../infra
  const same = (a: unknown) => (b: unknown) => String(a).replace(/\/+$/, '') === String(b).replace(/\/+$/, '');
  const listedHere = (p: unknown) => paths.some(same(p));
  for (const one of adapters.values()) {
    const way = one.directories;
    if (!way) {
      if (paths.length) console.log(`agents    ${one.name}'s adapter says nothing of opening other directories: its sessions may not reach ${paths.join(', ')}`);
      continue;
    }
    if ('instead' in way) {
      if (paths.length) console.log(`agents    ${way.instead(paths)}`);
      continue;
    }
    const was = opened.get(way.settings) ?? [];
    // Kept as it was where the settings aren't read now, so what the sync added is still known as its own
    const keep = () => { if (was.length) newLock.push(`opened ${way.settings} ${JSON.stringify(was)}`); };
    if (!paths.length && !was.length) continue;
    if (isSkipped(way.settings, skips)) { console.log(`skipped   ${way.settings}'s directories (WOW.md)`); keep(); continue; }
    const path = join(target, way.settings);
    let settings: Record<string, unknown> = {};
    try { if (existsSync(path)) settings = JSON.parse(readFileSync(path, 'utf8')); } catch { keep(); continue; } // named invalid above
    const before = listAt(settings, way.key);
    const gone = was.filter((p) => !listedHere(p));
    const own = before.filter((p) => !gone.some(same(p)));
    const added = paths.filter((p) => !own.some(same(p)));
    const after = [...own, ...added];
    const ours = [...was.filter(listedHere), ...added];
    if (ours.length) newLock.push(`opened ${way.settings} ${JSON.stringify(ours)}`);
    if (JSON.stringify(after) === JSON.stringify(before)) continue;
    if (mode === '--check') {
      console.log(`behind    ${way.settings} (the product's other repositories: ${paths.join(', ') || 'none'})`);
      status = 1;
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(withList(settings, way.key, after), null, 2)}\n`);
    console.log(`opened    ${way.settings}: ${paths.join(', ') || 'none'}${gone.length ? `, no longer ${gone.join(', ')}` : ''}`);
  }

  // Each listed technology's and place's README.md, read in wow and never copied: what it assumes and
  // its sources from elsewhere, weighed when it's first listed and again once wow changes it
  const toRead: string[] = [];
  for (const f of [...stack.map((t) => `${STACK}/${t}/README.md`), ...places.map((p) => `${PLACES}/${p}/README.md`)]) {
    if (!existsSync(join(wow, f))) continue;
    const want = content(readFileSync(join(wow, f), 'utf8'));
    const was = recorded.get(f);
    const state = want === was ? 'current' : was ? 'behind' : 'new';
    if (state !== 'current') {
      toRead.push(f);
      if (mode === '--check') status = 1;
    }
    if (mode === '--check' || state !== 'current') console.log(`${state.padEnd(10)}${f}`);
    newLock.push(`${want}  ${f}`);
  }
  // What a sync brought before and wow no longer ships: left in place, named. A copy at a moved path
  // stays recorded until it's removed, so every sync names it, not only the first after the move. One
  // changed in the project is edited, not gone, and refused as an edited copy wow still ships is, until
  // its change is moved or the project skips the path; one recorded with no hash is the project's own
  // (#256). A technology's or a place's README.md is recorded and never copied, so a file there is the
  // project's. An
  // agent's settings are the project's, never named. A copy the project's settings still call isn't
  // named, and the old gate is removed only after a restart: a hook calling a missing file refuses every
  // command and edit, the one fixing the settings too, and a session keeps the hooks it started with (digib/wow#402)
  const settingsFiles = new Set(knownAgents.flatMap((a) => [...agentSettings(a).keys()]));
  const callers = [...settingsFiles].filter((f) => existsSync(join(target, f))).map((f) => [f, readFileSync(join(target, f), 'utf8')]);
  const say = (line: string, refused: boolean) => (refused && mode !== '--check' ? console.error : console.log)(line);
  // Whether wow ships a file, or anything in a folder: a path it moved a file to may hold nothing now
  const ships = (p: string) => p.endsWith('/') ? [...files.keys()].some((k) => k.startsWith(p)) : files.has(p);
  for (const [f, h] of before) {
    if (files.has(f) || settingsFiles.has(f) || /^(stack|places)\/[^/]+\/README\.md$/.test(f)) continue;
    if (!statSync(join(target, f), { throwIfNoEntry: false })?.isFile()) continue;
    const caller = callers.find(([, text]) => text.includes(f))?.[0];
    const isMoved = moved(f) !== f;
    // Where wow has it now, if it ships it there: the file, or both folders where its folder was split
    const now = (nowAt(f).length > 1 ? nowAt(f).map(unit) : [moved(f)]).filter((p) => p !== f && ships(p));
    const skipped = isSkipped(f, written) || (now.length > 0 && now.every((p) => isSkipped(p, skips)));
    if (!h) {
      // wow's renamed skill, each half the project hasn't skipped, waits on the project's decision
      const waiting = mode === '--force' ? [] : nowAt(f).map(unit).filter((u) => held.has(u) && ships(u) && !isSkipped(u, skips));
      if (waiting.length) {
        const units = waiting.join(' and ');
        say(`own       ${f}: the project's own, where wow had the skill it has at ${units} now, which ${waiting.length > 1 ? 'are' : 'is'} held back: list ${units} under skip in WOW.md to keep its own, or rename or remove its own to take wow's`, true);
        newLock.push(`  ${f}`);
      } else console.log(`own       ${f}: the project's own; kept`);
      continue;
    }
    if (content(readFileSync(join(target, f), 'utf8')) !== h) {
      const where = now.length ? `wow has it at ${now.join(' and ')} now` : 'wow no longer ships it';
      // Kept by a skip of the skill where wow has it now, or of the file itself; never of wow's scripts, taken whole
      const keep = now.length ? now.map(unit).filter((u) => u !== SCRIPTS).join(' and ') : f;
      const then = caller ? `; ${caller} still calls it, so remove it only once it doesn't, then restart the agent's session`
        : moved(f) === GATE ? "; restart the agent's session before removing it" : '';
      if (skipped) {
        // The project keeps it: its own from here on, no longer recorded, so its commits aren't refused as a copy's
        console.log(`edited    ${f}: changed in the project, and ${where}; kept by WOW.md's skip, the project's own from now on`);
        continue;
      }
      say(`edited    ${f}: changed in the project, and ${where}; move the change to WOW.md's differences or a lesson for wow, then remove it${keep ? `, or list ${keep} under skip in WOW.md to keep it` : ''}${then}`, true);
      if (mode !== '--force') status = 1;
      newLock.push(`${h}  ${f}`);
      continue;
    }
    if (caller) console.log(`kept      ${f}: ${caller} still calls it; remove it once it doesn't, then restart the agent's session`);
    else if (moved(f) === GATE) console.log(`gone      ${f}: now ${GATE}; restart the agent's session, then remove it from the project`);
    else console.log(`gone      ${f}: wow no longer ships it; remove it from the project`);
    if (isMoved) newLock.push(`${h}  ${f}`);
  }
  if (added.size) {
    const names = [...added].map((u) => u.replace(/^\.agents\/skills\/(.+)\/$/, '$1'));
    console.log(`\nNew in wow, not taken yet: ${names.join(', ')}. Weigh each before syncing: take it, or list it under skip in WOW.md with why (adoption skill, 1. Weigh).`);
  }
  if (toRead.length) {
    console.log(`\nTo weigh, in wow: ${toRead.join(', ')}. What each technology or place assumes, and its sources from elsewhere, installed and pinned in the project as its From elsewhere says (adoption skill, 1. Weigh).`);
  }

  // What wow merged since the project's last sync, each change with what it asks of the project
  if (last && !knows(last)) {
    console.log(`\n${pullFirst(last)}`);
  } else if (last && gitWow('rev-parse', last) !== gitWow('rev-parse', 'HEAD')) {
    console.log(`\nMerged in wow since the last sync (${last}); each Projects: footer asks something of this project (--asks lists them as tasks):\n`);
    console.log(releaseNotes(last));
  }

  if (mode === '--check') return status;
  mkdirSync(dirname(lockFile), { recursive: true });
  writeFileSync(lockFile, `${newLock.join('\n')}\n`);
  if (existsSync(oldLockFile)) console.log('gone      .wow-version: now .wow/version; remove it from the project');

  // The project's own, started once from wow's templates
  for (const [own, template] of [['WOW.md', 'WOW.md'], ['lefthook.yml', 'lefthook.yml'], ['docs/glossary.md', 'glossary.md'], ['.markdownlint-cli2.jsonc', 'markdownlint-cli2.jsonc']]) {
    if (!existsSync(join(target, own))) {
      mkdirSync(dirname(join(target, own)), { recursive: true });
      copyFileSync(join(wow, 'templates', template), join(target, own));
      console.log(`started   ${own}: fill it in`);
    }
  }
  // Each agent's links where nothing's there yet: Claude Code's .claude/skills to wow's .agents/skills
  for (const one of adapters.values()) {
    for (const [link, to] of Object.entries(one.links ?? {})) {
      if (existsSync(join(target, link))) continue;
      mkdirSync(dirname(join(target, link)), { recursive: true });
      symlinkSync(to, join(target, link));
      console.log(`linked    ${link}`);
    }
  }
  return status;
}
