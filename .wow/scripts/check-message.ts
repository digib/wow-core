#!/usr/bin/env node
// Checks a commit message (the commit-msg hook), or a PR's title or body (.github/workflows/pr-body.yml):
//   check-message.ts commit <file>   its subject `type(<key>-<n>[/component]): Description`, the key one of
//                                    WOW.md's keys (GH by default) and n any issue, asking GitHub nothing (digib/wow#365);
//                                    git's Merge, Revert, Reapply, fixup!, squash! and amend! subjects let through;
//                                    and no agent's line: a `Co-authored-by:` or "Generated with/by" naming one
//   check-message.ts title <file|->  `<key>-<n>: Description`, the key one of WOW.md's keys, and no commit
//                                    type in it (digib/wow#529)
//   check-message.ts pr <file|->     no agent's line, `Closes #<n>` (or `Follows #<n>`, gh saying n is a closed
//                                    issue, or `Refs #<n>`, an open one), a `Closes #<n>` for each open sub-issue
//                                    of an issue it closes that gh says is a group, not an epic (digib/wow-core#285),
//                                    the sections (its ## headings) of the
//                                    project's .github/pull_request_template.md: wow's What changed,
//                                    Testing, Review, Try it, where there's none, each saying more than
//                                    space, the template's comments and empty list items; and under Review,
//                                    each of the template's `- **<review>:**` lines with text after it or
//                                    indented under it; and what the taken skills' gates refuse in a body (gates.ts)
// Prints each line or section at fault and exits 1. No agent signs a commit or a PR: the person who
// makes it answers for it (the git skill). A new agent's name, a vendor's bot account or address goes in
// this list; an organisation's own agents' account (WOW.md's `agents:`) never does: it co-authors their commits (digib/wow#211).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from './front-matter.ts';
import { skillGates } from './gates.ts';

const AGENTS = ['anthropic\\.com', 'claude\\.com', 'claude code', 'claude\\[bot\\]', 'copilot', 'codex', 'chatgpt',
  'openai\\.com', 'cursor agent', 'cursoragent', 'cursor\\.com', 'gemini', 'google-labs-jules', 'jules\\.google', 'aider',
  'devin-ai-integration', 'devin\\.ai', 'windsurf', 'codeium', 'amazon q', 'amazon-q', 'junie', 'cline\\.bot', 'roo code',
  'roocode', 'continue\\.dev', 'ampcode', 'sourcegraph', 'openhands', 'all-hands\\.dev', 'tabnine', 'zed\\.dev', 'zed-industries'];
const SIGNED = new RegExp(`^(co-authored-by:|[^\\p{L}\\p{N}]*generated (with|by) ).*(^|[^\\p{L}\\p{N}])(${AGENTS.join('|')})([^\\p{L}\\p{N}]|$)`, 'iu');
const SECTIONS = ['What changed', 'Testing', 'Review', 'Try it'];
const REVIEWS = ['Correctness', 'Security', 'Performance', 'Consistency', 'Simplicity', 'Way of working'];
// A review's former label, accepted for one release so a PR opened before the sync renamed it isn't
// refused: removed in the release after the one that brings the new label (digib/wow#456)
const FORMERLY: Record<string, string | undefined> = { 'Way of working': 'wow' };
const REVIEW = /^- \*\*(.+?):\*\*(.*)$/;
const TYPES = ['feat', 'fix', 'docs', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'style', 'revert'];
// git's own subjects: a merge, a revert and a revert's revert, and the commits `git commit --fixup` makes to fold in later
const GITS = /^(Merge |Revert |Reapply |fixup! |squash! |amend! )/;

/** An issues' key (git, The issue's key): GH for GitHub's issues, or a tracker's with its address, where
 * `<num>` takes a number (Jira's APP-42) and `<id>` letters and digits (Trello's card, TR-aBc123) */
export interface Key { key: string; address?: string; alphanumeric: boolean }

/** WOW.md's keys, the issues' keys in branches, commits and PR titles: a map of each key to its address
 * (`GH: github` for GitHub's own issues), from which setup-github.ts makes each tracker's autolink; GH alone
 * where it has none. A key or an address that can't be one is an error, never taken for GH */
export function keysOf(wowMd: string): Key[] {
  const keys = parse(wowMd).data.get('keys');
  if (keys === undefined || keys === '') return [{ key: 'GH', alphanumeric: false }];
  if (typeof keys !== 'object' || Array.isArray(keys)) {
    throw new Error("WOW.md's keys: each key on a line under it, with its tracker's address, e.g. APP: https://example.atlassian.net/browse/APP-<num> (templates/WOW.md)");
  }
  return Object.entries(keys).map(([key, address]) => {
    // a tracker's key as GitHub's autolinks and Jira write it: a capital, then capitals, digits or _
    if (!/^[A-Z][A-Z0-9_]+$/.test(key)) throw new Error(`WOW.md's key "${key}": capitals, digits and _, starting with a capital, e.g. GH or APP`);
    if (key === 'GH') {
      if (address !== 'github') throw new Error("WOW.md's key GH is GitHub's own issues, linked without an address: write GH: github");
      return { key, alphanumeric: false };
    }
    const holes = address.match(/<num>|<id>/g) ?? [];
    if (!/^https:\/\/\S+$/.test(address) || holes.length !== 1) {
      throw new Error(`WOW.md's key ${key}: an https address with <num> where its issue's number goes, or <id> for letters and digits, e.g. https://example.atlassian.net/browse/${key}-<num>`);
    }
    return { key, address, alphanumeric: holes[0] === '<id>' };
  });
}

/** An issue under any of the keys, as a pattern: `GH-42`, `TR-aBc123` */
const issuePattern = (keys: Key[]) => keys.map(({ key, alphanumeric }) => `${key}-${alphanumeric ? '[A-Za-z0-9]+' : '[1-9][0-9]*'}`).join('|');

/** What's wrong with a commit's subject, its first line not git's comment, under the keys; undefined where
 * nothing is. Any issue goes: the branch's, a sub-issue, another its PR closes (digib/wow#339) */
export function subjectProblem(raw: string, keys: Key[]): string | undefined {
  // git drops its comments and the blank lines above the subject
  const subject = raw.replace(/\r/g, '').split('\n').find((line) => !line.startsWith('#') && line.trim()) ?? '';
  if (GITS.test(subject)) return undefined;
  const issue = issuePattern(keys);
  const form = new RegExp(`^(${TYPES.join('|')})\\((${issue})(/[A-Za-z0-9_-]+)?\\)!?: \\p{Lu}`, 'u');
  if (form.test(subject)) return undefined;
  const key = keys.length === 1 ? keys[0].key : '<key>';
  return `The commit's subject must be 'type(${key}-<issue>): Description' (or 'type(${key}-<issue>/<component>): …'), the description starting with a capital letter${keys.length > 1 ? `, the key one of ${keys.map((k) => k.key).join(', ')} (WOW.md's keys)` : ''}; types: ${TYPES.join(', ')}. Its files are still staged: commit again with the subject fixed, after unstaging (git restore --staged <file>) any that aren't this commit's.`;
}

/** What's wrong with a PR's title, its first line, under the keys; undefined where nothing is. It's
 * `<key>-<n>: Description` with no commit type: the commits carry the type, which the version and the
 * release notes are read from, and a typed title reads as one of them (digib/wow#529) */
export function titleProblem(raw: string, keys: Key[]): string | undefined {
  const title = raw.replace(/\r/g, '').split('\n')[0].trim();
  const issue = issuePattern(keys);
  // GitHub's Revert button titles its PR `Revert "<title>"`, as git does its commit
  if (/^Revert "/.test(title)) return undefined;
  // types in small letters, as commits write them: `GH-12: CI: Run on Node 26` is a description
  const typed = new RegExp(`^((${issue}): )?(${TYPES.join('|')})(\\([^)]*\\))?!?:`, 'u');
  if (!typed.test(title) && new RegExp(`^(${issue}): \\p{Lu}`, 'u').test(title)) return undefined;
  const key = keys.length === 1 ? keys[0].key : '<key>';
  return `The PR's title must be '${key}-<issue>: Description', the description starting with a capital letter${keys.length > 1 ? `, the key one of ${keys.map((k) => k.key).join(', ')} (WOW.md's keys)` : ''}${typed.test(title) ? ", and this one has a commit's type: the commits carry it, which the version and the release notes are read from" : ''} (git, Pull requests).`;
}

/** A PR template's sections, its ## headings; wow's where the file isn't there */
export function sections(template = '.github/pull_request_template.md'): string[] {
  if (!existsSync(template)) return SECTIONS;
  return readFileSync(template, 'utf8').split(/\r?\n/).flatMap((line) => /^## (.+?) *$/.exec(line)?.[1] ?? []);
}

/** The lines under a text's `## <section>`, up to its next section; none where it isn't there */
function sectionLines(lines: string[], section: string): string[] {
  const start = lines.findIndex((line) => line.trimEnd() === `## ${section}`);
  if (start === -1) return [];
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

/** A PR template's reviews, the `- **<review>:**` lines under its Review; wow's where the file isn't there */
export function reviews(template = '.github/pull_request_template.md'): string[] {
  if (!existsSync(template)) return REVIEWS;
  return sectionLines(readFileSync(template, 'utf8').split(/\r?\n/), 'Review').flatMap((line) => REVIEW.exec(line)?.[1] ?? []);
}

/** Whether a section's lines say something: more than space, the template's comments and empty list items */
function said(lines: string[]): boolean {
  return lines.join('\n').replace(/<!--[\s\S]*?-->/g, '').split('\n')
    .some((line) => !/^\s*([-*+]|[0-9]+[.)])?\s*$/.test(line));
}

/** gh's answer to `gh issue view <n> <fields...>`, or what's wrong with asking: `none` where GitHub says there's no
 * such issue, `checking` naming what couldn't be checked where gh fails otherwise */
function askGh(n: string, fields: string[], none: string, checking: string): { answer: string } | { problem: string } {
  try {
    return { answer: execFileSync('gh', ['issue', 'view', n, ...fields], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() };
  } catch (error) {
    const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim().split('\n')[0];
    // a refusal is said as one, naming the permission it needs, never taken for an answer (digib/wow#235)
    if (/HTTP 403|not accessible|forbidden/i.test(said)) return { problem: `gh was refused reading #${n} (${said}): its token needs issues: read, and pull-requests: read where #${n} is a PR.` };
    // only GitHub's answer that there's none is taken for none
    if (/Could not resolve to an issue|HTTP 404/i.test(said)) return { problem: none };
    return { problem: `Couldn't check ${checking} (gh: ${said}): try again once gh answers.` };
  }
}

/** What's wrong with a body naming #n, asked of gh: a body following #n (digib/wow#357) needs it a closed issue, one
 * that's part of it (digib/wow#308) an open one; n a PR, the other state, or gh unable to say is a problem */
function issueProblem(n: string, word: 'Follows' | 'Refs'): string | undefined {
  const wanted = word === 'Follows' ? 'closed' : 'open';
  const asked = askGh(n, ['--json', 'state,url', '--jq', '.state + " " + .url'],
    `#${n} isn't an issue here: '${word}' names ${wanted === 'open' ? 'an open' : 'a closed'} issue of this repository.`, `that #${n} is ${wanted}`);
  if ('problem' in asked) return asked.problem;
  const [state, url] = asked.answer.split(' ');
  if (/\/pull\/[0-9]+$/.test(url ?? '')) return `#${n} is a PR: '${word}' names the ${wanted} issue this ${word === 'Follows' ? 'follows up' : 'is part of'}.`;
  if (word === 'Follows' && state !== 'CLOSED') return `#${n} is open: close it with 'Closes #${n}'; 'Follows' is for a follow-up of a closed issue.`;
  if (word === 'Refs' && state !== 'OPEN') return `#${n} is closed: 'Refs' names an open issue this PR is part of; a follow-up of a closed one says 'Follows #${n}'.`;
  return undefined;
}

/** What's wrong with a body closing #n, asked of gh: #n with open sub-issues and no `epic` label is a group, whose PR
 * closes each of them too (digib/wow-core#285); an epic's are closed by PRs of their own. gh's answer read in part, or
 * not as gh gives it, is a problem, never taken for no sub-issues. A sub-issue in another repository isn't asked for:
 * its number here would be another issue, and closing across repositories is out of scope */
function groupProblem(n: string, closed: Set<string>): string | undefined {
  const asked = askGh(n, ['--json', 'labels,subIssues,url'], `#${n} isn't an issue here: 'Closes' names an issue of this repository.`, `#${n}'s sub-issues`);
  if ('problem' in asked) return asked.problem;
  type Sub = { number: number; state: string; url: string };
  let issue: { labels: { name: string }[]; subIssues: { nodes: Sub[]; totalCount: number }; url: string };
  /** An issue's repository, from its address: https://github.com/<owner>/<name> */
  const repository = (url: unknown) => typeof url === 'string' ? /^(https:\/\/[^/]+\/[^/]+\/[^/]+)\/(issues|pull)\/[0-9]+$/.exec(url)?.[1] : undefined;
  try {
    issue = JSON.parse(asked.answer);
    if (!Array.isArray(issue.labels) || !Array.isArray(issue.subIssues.nodes) || typeof issue.subIssues.totalCount !== 'number' || !repository(issue.url)
      || !issue.subIssues.nodes.every((sub) => typeof sub?.number === 'number' && typeof sub.state === 'string' && repository(sub.url))) throw new Error();
  } catch {
    return `Couldn't read #${n}'s sub-issues: gh answered ${JSON.stringify(asked.answer.slice(0, 80))}, not an issue's labels and sub-issues. Try again once gh answers.`;
  }
  if (issue.labels.some((label) => label?.name === 'epic')) return undefined;
  const { nodes, totalCount } = issue.subIssues;
  if (nodes.length < totalCount) return `Couldn't read all of #${n}'s sub-issues (gh gave ${nodes.length} of ${totalCount}), so which are left open can't be said: try again once gh gives them all.`;
  const here = repository(issue.url);
  const open = nodes.filter((sub) => sub.state === 'OPEN' && repository(sub.url) === here && !closed.has(String(sub.number))).map((sub) => `#${sub.number}`);
  if (!open.length) return undefined;
  const list = open.length === 1 ? open[0] : `${open.slice(0, -1).join(', ')} and ${open.at(-1)}`;
  return `#${n} has open sub-issues and no \`epic\` label, so it's a group, whose PR closes each of them too: ${list} ${open.length === 1 ? "isn't closed by a 'Closes #<n>' of its own" : "aren't closed by a 'Closes #<n>' of their own"}. Add ${open.map((sub) => `'Closes ${sub}'`).join(', ')}, one 'Closes #<n>' to each issue: GitHub closes only the first of 'Closes #1, #2' (session, A group made at grooming is the one issue).`;
}

/** Each problem with a commit message or a PR's body, a body held to the template's sections and reviews */
export function problems(kind: 'commit' | 'pr', raw: string, template = SECTIONS, named = REVIEWS): string[] {
  // github.com saves a body with CRLF
  let lines = raw.replace(/\r/g, '').split('\n');
  if (kind === 'commit') {
    // git's comments and what's under the scissors (`commit -v`) aren't in the commit
    const scissors = lines.findIndex((line) => /^# -* >8 -*$/.test(line));
    if (scissors !== -1) lines = lines.slice(0, scissors);
    lines = lines.filter((line) => !line.startsWith('#'));
  }
  const found = lines.filter((line) => SIGNED.test(line))
    .map((line) => `No agent signs a ${kind === 'pr' ? 'PR' : 'commit'}: the person making it answers for it. Remove: ${line}`);
  if (kind === 'pr') {
    // what the body says of its issues, not what it quotes: a comment, a fenced block or a code span names none
    const text = lines.join('\n').replace(/<!--[\s\S]*?-->/g, '').replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
    // A follow-up of an issue already closed can't close it again: it says Follows (digib/wow#357). A PR that's
    // one of several on an issue mustn't close it: it says Refs (digib/wow#308). gh is asked about the issue only then
    const after = (word: string) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${word} #([0-9]+)`, 'imu').exec(text)?.[1];
    const follows = after('follows'), refs = after('refs'), partOf = after('part of');
    // each issue the body closes, once: GitHub closes only the issue right after each 'Closes' (digib/wow-core#285)
    const closed = new Set([...text.matchAll(/(?:^|[^\p{L}\p{N}])closes #([0-9]+)/gimu)].map((match) => String(Number(match[1]))));
    for (const n of closed) {
      const group = groupProblem(n, closed);
      if (group) found.push(group);
    }
    const issue = closed.size ? undefined
      : follows ? issueProblem(follows, 'Follows')
      : refs ? issueProblem(refs, 'Refs')
      : partOf ? `'Part of #${partOf}' closes nothing and isn't checked: write 'Refs #${partOf}' for a PR that's one of several on an open issue, or 'Closes #${partOf}' where it finishes it.`
      : "The PR's body names no issue: add 'Closes #<issue>', 'Refs #<issue>' for one of several PRs on an open issue, or 'Follows #<issue>' for a follow-up of a closed one.";
    if (issue) found.push(issue);
    for (const section of template) {
      if (!lines.some((line) => line.trimEnd() === `## ${section}`)) {
        found.push(`The PR's body has no '## ${section}' section (.github/pull_request_template.md).`);
      } else if (!said(sectionLines(lines, section))) {
        found.push(`The PR's '## ${section}' says nothing: fill it in, or say why there's nothing to (.github/pull_request_template.md).`);
      }
    }
    // a review answered has text after its label, or indented under it up to the next label, the
    // template's comments aside: several findings are written as sub-bullets (digib/wow#317)
    const review = sectionLines(lines, 'Review');
    const answered = new Set(review.flatMap((line, i) => {
      const [, label, rest] = REVIEW.exec(line.trimEnd()) ?? [];
      if (!label) return [];
      const next = review.findIndex((other, j) => j > i && REVIEW.test(other.trimEnd()));
      const under = review.slice(i + 1, next === -1 ? undefined : next).filter((other) => /^\s/.test(other));
      return said([rest, ...under]) ? [label] : [];
    }));
    if (lines.some((line) => line.trimEnd() === '## Review')) {
      for (const review of named) {
        if (!answered.has(review) && !answered.has(FORMERLY[review] ?? '')) {
          found.push(`The PR's Review doesn't say what '- **${review}:**' found, or "not needed" and why (.github/pull_request_template.md).`);
        }
      }
    }
  }
  return found;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));

/** The command line's check: its exit code */
async function main([kind, file]: string[]): Promise<number> {
  if ((kind !== 'commit' && kind !== 'pr' && kind !== 'title') || !file) {
    console.error('usage: check-message.ts commit|pr|title <file>');
    return 2;
  }
  const text = readFileSync(file === '-' ? 0 : file, 'utf8');
  let keys: Key[] = [];
  if (kind !== 'pr') {
    try { keys = keysOf(existsSync('WOW.md') ? readFileSync('WOW.md', 'utf8') : ''); } catch (error) {
      console.log(`WOW.md: ${(error as Error).message}`);
      return 1;
    }
  }
  if (kind === 'title') {
    const title = titleProblem(text, keys);
    // where the workflow runs it the PR is open: renamed, the workflow runs again
    if (title) console.log(`${title} Rename it with gh pr edit <n> --title <title>, or on the PR's page.`);
    return title ? 1 : 0;
  }
  const found = problems(kind, text, sections(), reviews());
  if (kind === 'commit') {
    const subject = subjectProblem(text, keys);
    if (subject) found.unshift(subject);
  }
  // A PR's body is held to the taken skills' gates too, as the coding agent's gate holds it before it's
  // sent (digib/wow#505): the workflow sees a body whoever wrote it
  if (kind === 'pr') found.push(...await skillGates(process.cwd(), (gate) => gate.body?.(text, process.cwd())));
  for (const problem of found) console.log(problem);
  return found.length ? 1 : 0;
}
