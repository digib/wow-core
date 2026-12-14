#!/usr/bin/env node
// Prepends a release to CHANGELOG.md in Keep a Changelog's format (https://keepachangelog.com/en/1.1.0/),
// starting the file if it isn't there: for a project whose WOW.md says `changelog: file`
// (.github/workflows/version-tag.yml). Its notes are release-notes.ts's.
//   changelog.ts <version> <date> <notes file> <compare or release URL>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILE = 'CHANGELOG.md';
const HEAD = `# Changelog

<!-- markdownlint-disable-file MD024 -->
<!-- Written by .github/workflows/version-tag.yml after each merge, from the merged PRs: don't edit. -->

All notable changes, by [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).
`;

/** The changelog with a release added: its entry above the newest one, its link above the newest link */
export function addRelease(changelog: string, version: string, date: string, notes: string, url: string): string {
  const entry = `## [${version}] - ${date}\n\n${notes.replace(/\n+$/, '')}`;
  const link = `[${version}]: ${url}`;
  const out: string[] = [];
  let entered = false, linked = false;
  const lines = changelog.replace(/\n$/, '').split('\n');
  for (const line of lines) {
    if (!entered && line.startsWith('## [')) { out.push(entry, ''); entered = true; }
    if (!linked && /^\[[0-9]+\.[0-9]+\.[0-9]+\]: /.test(line)) {
      if (!entered) { out.push(entry, ''); entered = true; }
      out.push(link);
      linked = true;
    }
    out.push(line);
  }
  if (!entered) out.push('', entry);
  if (!linked) out.push('', link);
  return `${out.join('\n')}\n`;
}

if (import.meta.main) {
  const [version, date, notes, url] = process.argv.slice(2);
  if (!version || !date || !notes || !url) {
    console.error('usage: changelog.ts <version> <date> <notes file> <compare or release URL>');
    process.exitCode = 2;
  } else {
    const changelog = existsSync(FILE) ? readFileSync(FILE, 'utf8') : HEAD;
    writeFileSync(FILE, addRelease(changelog, version, date, readFileSync(notes, 'utf8'), url));
  }
}
