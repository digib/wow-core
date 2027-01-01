/**
 * @userStory Story 31: Rules said twice are found and decided before each retro
 * @covers AC.31.1.1 AC.31.2.1 AC.31.2.2 AC.31.3.1 AC.31.3.2
 */
// What quality assurance is told about the pairs skills:overlap lists: how each is decided
// (documentation's references/overlap.md), and where the run is recorded (sprint's retro.md, the
// sprint's issue's form). The pairs themselves are tests/skills-overlap.test.ts's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { load } from 'js-yaml';
import { read } from '../scripts/skills-overlap.ts';
import { wow } from './helpers.ts';

const text = (path: string) => readFileSync(join(wow, path), 'utf8');
const overlap = text('.agents/skills/documentation/references/overlap.md');
/** A heading's section, to the next heading of any level, its lines joined */
const section = (all: string, heading: string) => (all.match(new RegExp(`^#+ ${heading}\\n([\\s\\S]*?)(?=^#+ |(?![\\s\\S]))`, 'm'))?.[1] ?? '').replace(/\s+/g, ' ');

test('AC.31.1.1: each paragraph read is known by its file and its line there', () => {
  const all = read(wow, false);
  assert.ok(all.length > 100);
  for (const p of all.filter((_, i) => i % 25 === 0)) {
    const lines = text(p.file).split('\n');
    assert.ok(p.end >= p.line, p.file);
    const first = lines[p.line - 1]!.trim();
    // A table's row is read with its header's cells in front of its own
    if (!first.startsWith('|')) assert.ok(p.text.startsWith(first), `${p.file}:${p.line}`);
  }
});

test('AC.31.2.1: overlap.md says the four things a pair becomes', () => {
  const leads = [...overlap.matchAll(/^- \*\*(.+?)\*\*/gm)].map(([, lead]) => lead);
  assert.deepEqual(leads, ['The same rule:', 'A rule of wow\'s done differently in a project:', 'A lesson wow lacks:', 'Not one rule']);
});

test('AC.31.2.2: quality assurance reads both paragraphs, and the person opens each issue, never the script', () => {
  const joined = overlap.replace(/\s+/g, ' ');
  assert.match(joined, /Quality assurance reads both paragraphs of each before deciding/);
  assert.match(joined, /Each issue is opened by the person who read the pair, never by the script/);
  assert.doesNotMatch(text('scripts/skills-overlap.ts'), /execFileSync\('gh'/, 'the script calls git only, never gh');
});

test("AC.31.3.1: the sprint's issue's form starts its Retro with the run's line", () => {
  const form = load(text('.github/ISSUE_TEMPLATE/sprint.yml')) as { body: { id?: string; attributes: { value?: string } }[] };
  const retro = form.body.find((f) => f.id === 'retro')?.attributes.value ?? '';
  assert.match(retro.split('\n')[0]!, /^- \[ \] Rules said twice, before the retro \(`skills:overlap --since` the last sprint's commit\): pairs found, each decided, the commit it ran at$/);
});

test("AC.31.3.2: retro.md says where the run is recorded, and which commit the next one starts from", () => {
  const said = section(text('.agents/skills/sprint/retro.md'), 'Rules said twice');
  assert.match(said, /quality assurance \(`roles`\) compares the skills by meaning/);
  assert.match(said, /`<commit>` the one the last sprint's issue recorded; the first time, without `--since`/);
  assert.match(said, /On the sprint's issue, under its Retro \(its form asks for it\): the numbers, the decisions and the commit it ran at/);
});
