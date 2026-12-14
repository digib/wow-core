#!/usr/bin/env node
// The scan against a site's live public pages, read-only, for a person's pass (accessibility skill, "The
// tests see only seed content"):
//   node .agents/skills/playwright-accessibility/live.ts <address> [--limit <n>] [path ...]
// The pages are the paths given, or the sitemap's at the address, the first <n> of them. Each is opened
// once at the browser's default width and scanned as the tests scan it (accessibility.ts's analyze);
// nothing is clicked, typed or submitted, though the page's own scripts run as for any visitor. Written
// to stdout as Markdown: each page's violations, marked "listed" where docs/accessibility.md lists them,
// then its undecided items. What it finds becomes issues and gates nothing, so it exits 0 once it has
// read a page, 1 only when it read none.
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { analyze, isListed, record, sitemap, TAGS } from './accessibility.ts';

process.exitCode = await main();

/** The scan of the pages asked for: its exit code */
async function main(): Promise<number> {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { limit: { type: 'string' } } });
  const [address, ...given] = positionals;
  if (!address || !/^https?:\/\//.test(address)) {
    console.error('Usage: live.ts <address> [--limit <n>] [path ...]: the site\'s address, with https://');
    return 1;
  }
  const limit = values.limit === undefined ? undefined : Number(values.limit);
  if (limit !== undefined && !(Number.isInteger(limit) && limit > 0)) {
    console.error(`--limit ${values.limit}: a number of pages, 1 or more`);
    return 1;
  }
  const paths = (given.length ? given : await sitemap(address)).slice(0, limit);
  const listed = record();

  const browser = await chromium.launch();
  const page = await (await browser.newContext()).newPage();
  console.log(`# Live scan of ${address}\n\n${paths.length} pages, ${new Date().toISOString().slice(0, 10)}, tags ${TAGS.join(', ')}.`);
  let read = 0;
  for (const path of paths) {
    try {
      const response = await page.goto(new URL(path, address).href, { waitUntil: 'load' });
      const { violations, undecided } = await analyze(page, listed);
      read++;
      console.log(`\n## ${path}\n\n${response?.status() ?? 'No answer'}: ${violations.length} violations, ${undecided.length} undecided.`);
      for (const [kind, found] of [['Violations', violations], ['Undecided', undecided]] as const) {
        if (!found.length) continue;
        console.log(`\n### ${kind}\n`);
        for (const f of found) {
          const known = kind === 'Violations' && isListed(f, listed);
          console.log(`- \`${f.rule}\` \`${f.element.replace(/`/g, "'")}\`${known ? ' (listed)' : ''}: ${f.help}`);
        }
      }
    } catch (error) {
      console.log(`\n## ${path}\n\nNot read: ${(error as Error).message.split('\n')[0]}`);
    }
  }
  await browser.close();
  return read ? 0 : 1;
}
