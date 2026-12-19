#!/usr/bin/env node
// What each companion issue waits on: the open `needs: wow` issues, each wow issue its body says it
// waits on (<wow>#<n> or its URL, <wow> being WOW.md's `wow:`), once and in number order, its state, and what follows
// (`sprint`, Preparing the planning, step 6; `session`, on a `needs: wow` issue):
//   node .wow/scripts/companions.ts                  the current repository's
//   node .wow/scripts/companions.ts --owner <org>    every repository of the organisation's, each named
// Every wow issue it links closed as completed: the label comes off and the issue goes forward. One
// closed otherwise (not planned, a duplicate): to the product owner, to drop or rework. One still open:
// it waits. No link: the link is added from its source. It only reads: it changes nothing on GitHub.
// What a body waits on is on its lines starting `Waits on:`, and a wow issue it mentions anywhere else
// is context. Such a line naming no issue of a followed repository is said as that. A body with no
// such line has every link read as a wait, as before there was one, and its block says so where
// that's more than one link. Only the body is read, never a comment.
// One hop at a time: a project's companions link the repository it takes wow from, and that
// repository's own link the one it takes wow from. So with --owner, a companion in another repository
// is followed to this one's own `repo:` as well, those links listed first: run in a repository others
// take wow from, that reads its projects' companions, which link it, beside its own, which link its
// `wow:`. It can't tell such a repository from a project: run in a project, a link from another
// repository's companion to this project counts as a wow issue too, unless that companion has a
// `Waits on:` line that leaves it out. Where a repository it follows can't be read, it says so.
// A lesson about a file its wow repository takes from the core unchanged goes to the core (lesson.ts):
// so where the project's wow repository took a core (its .wow/version's `core` line), links to the
// repository that one's WOW.md names as its `wow:` are followed too, after its own. A change done there
// reaches the companion's repository a hop later, which a done block says.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse, setting } from './front-matter.ts';

interface Companion { number: number; title: string; body: string | null; repository?: { nameWithOwner: string } }
interface State { state: string; stateReason: string | null }

export class Refused extends Error {}

const REPOSITORY = /^[\w.-]+\/[\w.-]+$/;

export function gh(...args: string[]): string {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const err = (error as { stderr?: string }).stderr?.trim();
    throw new Refused(`gh ${args.slice(0, 3).join(' ')} failed${err ? `: ${err}` : ''}`);
  }
}

/** wow's repository, <owner>/<name>: WOW.md's `wow:`, the repository this one takes wow from and its
 * lessons for wow go to. No file of wow's names one, so without the setting there's nothing to read. */
export function wowRepository(file = 'WOW.md'): string {
  const wow = setting('wow', '', file);
  if (!REPOSITORY.test(wow)) {
    throw new Refused(`${file} has no \`wow:\`${wow ? ` this can read (${wow})` : ''}: the repository this one takes wow from, as <owner>/<name> (\`adoption\` skill, 2. WOW.md)`);
  }
  return wow;
}

/** Whether a project's wow repository holds a core it took from another repository: the sync copies
 * that repository's record of the hop into the project's own record, as its `core` line */
export function held(file = '.wow/version'): boolean {
  return existsSync(file) && /^core \S+ /m.test(readFileSync(file, 'utf8'));
}

/** The repository another one takes wow from, read from its WOW.md on GitHub: '' where it names none,
 * or itself (the repository the core is developed in) */
export function upstream(repository: string): string {
  let text: string;
  try {
    text = gh('api', `repos/${repository}/contents/WOW.md`, '-H', 'Accept: application/vnd.github.raw');
  } catch (error) {
    // A 404 is also GitHub's answer for a private repository the account can't read
    if (!/HTTP 404|Not Found/i.test((error as Error).message)) throw error;
    throw new Refused(`${repository}'s WOW.md can't be read as whoever \`gh\` is signed in as, so the repository it takes the core from, whose issues are followed too, isn't known: it needs Contents: Read on ${repository}. (${(error as Error).message})`);
  }
  const wow = parse(text).data.get('wow');
  if (typeof wow !== 'string' || !wow) return '';
  if (!REPOSITORY.test(wow)) throw new Refused(`${repository}'s WOW.md has a \`wow:\` this can't read (${wow})`);
  return wow.toLowerCase() === repository.toLowerCase() ? '' : wow;
}

/** The issues of a followed repository a body links, in either form and any case (GitHub's names have
 * none), once each and in number order */
export function links(body: string | null, repository: string): number[] {
  const name = repository.replace(/[.\\-]/g, '\\$&');
  const numbers = [...(body ?? '').matchAll(new RegExp(`(?<![\\w.-])${name}(?:/issues/|#)(\\d+)\\b`, 'gi'))].map((m) => Number(m[1]));
  return [...new Set(numbers)].sort((a, b) => a - b);
}

/** The lines of a body that say what it waits on: each starting `Waits on:`, in any case, after a list
 * marker or in bold, the colon directly after "on" (`Waits on <wow>#5: a description` isn't one, nor
 * is a sentence people wrote before there was such a line). None where the body has no such line. */
export function waits(body: string | null): string[] {
  return (body ?? '').split('\n').filter((line) => /^\s*(?:(?:[-*+]|\d+[.)])\s+)?(?:\*\*|__)?waits on(?:\*\*|__)?:/i.test(line));
}

const reason = (s: State) => (s.stateReason ?? '').toLowerCase().replace(/_/g, ' ');
const said = (s: State) => (s.state === 'OPEN' ? 'open' : `closed as ${reason(s) || 'no reason given'}`);
const done = (s: State) => s.state === 'CLOSED' && s.stateReason === 'COMPLETED';

/** What follows for a companion, from the states of the wow issues it links. With none, `followed`
 * names the repositories its `Waits on:` line was read for, and has no issue of: that isn't "no link".
 * `arrives` says when a change done further up reaches the companion's repository, where one is linked */
export function next(states: State[], followed = '', arrives = ''): string {
  if (!states.length && followed) return `its "Waits on:" line names no issue of ${followed}: the one it waits on there goes on that line`;
  if (!states.length) return "no wow issue linked in its body (a link in a comment isn't read): add the link, from its source";
  if (states.every(done) && arrives) return `every wow issue it links is done, but ${arrives}: then remove \`needs: wow\` with a comment, and put it forward as a candidate`;
  if (states.every(done)) return 'every wow issue it links is done: remove `needs: wow` with a comment, and put it forward as a candidate';
  if (states.some((s) => s.state === 'CLOSED' && !done(s))) return 'a wow issue it links closed without its change: to the product owner, to drop or rework';
  return 'wait: a wow issue it links is still open';
}

/** This repository's own name where an owner's companions are followed to it as well as to `wow:`:
 * WOW.md's `repo:`, with --owner only, and none where it's the one `wow:` names (GitHub's names have no
 * case). One written that can't be read is refused, as `wow:` is: skipped, every project's companion
 * would read as unlinked. */
export function ownRepository(owner: string | undefined, wow: string, file = 'WOW.md'): string {
  const own = owner ? setting('repo', '', file) : '';
  if (own && !REPOSITORY.test(own)) throw new Refused(`${file}'s \`repo:\` isn't one this can read (${own}): this repository, as <owner>/<name>`);
  return own.toLowerCase() === wow.toLowerCase() ? '' : own;
}

/** An issue of a followed repository. GitHub answers the same for a repository that isn't there and for a
 * private one this account can't read: neither is "no such issue", so it's said as what it is. */
function view(n: number, repository: string): string {
  try {
    return gh('issue', 'view', String(n), '-R', repository, '--json', 'state,stateReason');
  } catch (error) {
    if (!/Could not resolve to a Repository/i.test((error as Error).message)) throw error;
    throw new Refused(`${repository} can't be read as whoever \`gh\` is signed in as, so ${repository}#${n}'s state isn't known: it needs read access to ${repository}, or WOW.md's \`wow:\` or \`repo:\` names the wrong repository. (${(error as Error).message})`);
  }
}

/** The report, a block for each companion: the current repository's, or every one of an owner's */
export function report(owner?: string): string {
  const wow = wowRepository();
  const own = ownRepository(owner, wow);
  // A project whose wow repository took the core from another: the core's issues are followed too
  const core = held() ? upstream(wow) : '';
  const chain = core ? [wow, core] : [wow];
  const fields = ['--label', 'needs: wow', '--state', 'open', '--limit', '1000', '--json'];
  const companions: Companion[] = JSON.parse(owner
    ? gh('search', 'issues', '--owner', owner, ...fields, 'number,title,body,repository')
    : gh('issue', 'list', ...fields, 'number,title,body'));
  if (!companions.length) return `No open \`needs: wow\` issues${owner ? ` in ${owner}'s repositories` : ''}.`;
  const name = (c: Companion) => `${c.repository?.nameWithOwner ?? ''}#${c.number}`;
  const seen = new Map<string, State>();
  const state = (repository: string, n: number) => {
    const issue = `${repository}#${n}`;
    if (!seen.has(issue)) seen.set(issue, JSON.parse(view(n, repository)));
    return seen.get(issue)!;
  };
  return companions.sort((a, b) => name(a).localeCompare(name(b), 'en', { numeric: true })).map((c) => {
    // This repository's own companion waits only on the one it takes wow from, with --owner as without
    const mine = c.repository?.nameWithOwner.toLowerCase() === own.toLowerCase();
    const followed = own && !mine ? [own, ...chain] : chain;
    // Its marked lines where it has one, and every link where it has none: said, where that's several
    const marked = waits(c.body);
    const read = marked.length ? marked.join('\n') : c.body;
    const linked = followed.flatMap((repository) => links(read, repository).map((n) => ({ repository, n })));
    const states = linked.map((l) => state(l.repository, l.n));
    // A change done beyond the repository the companion's own takes wow from reaches it a hop later
    const further = [...new Set(linked.filter((l) => l.repository !== followed[0]).map((l) => l.repository))];
    const arrives = further.length ? `a change done in ${further.join(' and ')} reaches ${mine || !owner ? 'this repository' : c.repository?.nameWithOwner} only once ${followed[0]} takes a version of the core with it, and ${mine || !owner ? 'this repository' : c.repository?.nameWithOwner} syncs that (its .wow/version's \`core\` line)` : '';
    return [
      `${name(c)} ${c.title}`,
      ...linked.map((l, i) => `  ${l.repository}#${l.n}: ${said(states[i])}`),
      ...(!marked.length && linked.length > 1 ? ['  no "Waits on:" line: every link is read as a wait'] : []),
      `  → ${next(states, marked.length ? followed.join(' or ') : '', arrives)}`,
    ].join('\n');
  }).join('\n');
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    if (args.length && (args.length !== 2 || args[0] !== '--owner' || !/^[\w.-]+$/.test(args[1]))) {
      throw new Refused('Usage: companions.ts [--owner <org>]');
    }
    console.log(report(args[1]));
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
