#!/usr/bin/env node
// A release's notes in Markdown: the PRs merged since the last tag, each under Keep a Changelog's
// headings by its commits' types (feat Added, fix Fixed, anything else Changed, and a breaking change
// without a feat Changed, never Fixed), a breaking change marked, and what it asks of the projects that sync it (its commits' Projects: footers) under it. For
// the Release, CHANGELOG.md where WOW.md asks (.github/workflows/version-tag.yml), and wow's
// scripts/sync.ts, from a project's last sync, which also reads the PRs themselves (`changes`) for its --asks.
//   release-notes.ts <last tag or commit, or empty for the first>
// A PR is a merge commit on main's first-parent line (its title the body's first line), or a squash
// (its subject the title, its body the commits).
import { asks, breaking, exists, git, lines, ofType } from './commits.ts';

export interface Change {
  /** The commit on main's first-parent line */
  commit: string;
  /** The PR's number, or null for a commit made on main */
  pr: number | null;
  /** Its title, without the number */
  title: string;
  heading: 'Added' | 'Fixed' | 'Changed';
  breaking: boolean;
  /** Its Projects: footers */
  asks: string[];
}

/** The PRs merged since a tag or commit, oldest first */
export function changes(last: string): Change[] {
  const found: Change[] = [];
  for (const commit of git('rev-list', '--first-parent', '--reverse', `${last}..HEAD`).split('\n').filter(Boolean)) {
    let title: string;
    let pr: string | undefined;
    let messages: string;
    if (exists(`${commit}^2`)) {
      title = git('log', '-1', '--format=%b', commit).split('\n')[0];
      pr = /#([0-9]+)/.exec(git('log', '-1', '--format=%s', commit))?.[1];
      messages = git('log', '--reverse', '--format=%s%n%b', `${commit}^1..${commit}^2`);
    } else {
      title = git('log', '-1', '--format=%s', commit);
      pr = / \(#([0-9]+)\)$/.exec(title)?.[1];
      if (pr) title = title.replace(/ \(#[0-9]+\)$/, '');
      messages = git('log', '-1', '--format=%s%n%b', commit);
    }
    if (!title) continue;
    const l = lines(messages);
    const isBreaking = breaking(l);
    const heading = ofType(l, 'feat') ? 'Added' : ofType(l, 'fix') && !isBreaking ? 'Fixed' : 'Changed';
    found.push({ commit, pr: pr ? Number(pr) : null, title, heading, breaking: isBreaking, asks: asks(l) });
  }
  return found;
}

export function releaseNotes(last: string): string {
  if (!last) return 'The first version tagged.';
  const sections: { [heading: string]: string } = { Added: '', Fixed: '', Changed: '' };
  for (const change of changes(last)) {
    let entry = `- ${change.breaking ? '**Breaking:** ' : ''}${change.title}${change.pr ? ` (#${change.pr})` : ''}\n`;
    for (const ask of change.asks) entry += `  - **Projects:** ${ask}\n`;
    sections[change.heading] += entry;
  }
  const notes = Object.entries(sections).filter(([, entries]) => entries)
    .map(([heading, entries]) => `### ${heading}\n\n${entries}\n`).join('').replace(/\n+$/, '');
  return notes || `Nothing merged since ${last}.`;
}

if (import.meta.main) console.log(releaseNotes(process.argv[2] ?? ''));
