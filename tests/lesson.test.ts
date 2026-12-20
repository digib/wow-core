// lesson.ts: where a lesson for wow goes, by who owns each file it changes (#16). A project syncs from
// example/wow, an organisation's wow repository, which takes the core from example/core by a hop; the
// fake gh answers example/wow's .wow/core and WOW.md, and the core's tree at the recorded commit.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { sources } from '../.wow/scripts/lesson.ts';
import { agentSettings, codingAgentsKnown, placesKnown, synced, technologies } from '../scripts/sync.ts';
import { fakeGh, git, node, scratch } from './helpers.ts';

const COMMIT = 'c'.repeat(40);
const CORE = [
  '.agents/skills', '.agents/skills/testing', '.agents/skills/testing/SKILL.md',
  '.wow/scripts', '.wow/scripts/companions.ts',
  'stack/playwright/playwright-testing', 'stack/playwright/playwright-testing/SKILL.md',
  'places/ee/ee-legal', 'places/ee/ee-legal/SKILL.md',
  'coding-agents/claude-code/project/.claude/settings.json',
  'WOW.md',
];

const gh = fakeGh((dir) => `case "$*" in
  "api repos/example/wow/contents/.wow/core "*) cat "${dir}/record" ;;
  "api repos/example/wow/contents/WOW.md "*) cat "${dir}/wow.md" ;;
  "api repos/example/core/git/trees/${COMMIT}?recursive=1") cat "${dir}/tree.json" ;;
  "api repos/example/closed/"*) echo "HTTP 404: Not Found (https://api.github.com/repos/example/closed)" >&2; exit 1 ;;
esac
`);
writeFileSync(join(gh.dir, 'record'), `core 1.1.0 ${COMMIT}\nown WOW.md\nown .agents/skills/design/\n`);
writeFileSync(join(gh.dir, 'wow.md'), '---\nrepo: example/wow\nwow: example/core\n---\n');
writeFileSync(join(gh.dir, 'tree.json'), JSON.stringify({ truncated: false, tree: CORE.map((path) => ({ path })) }));

/** A repository's root with its WOW.md and its records */
function at(settings: string, files: Record<string, string> = {}): string {
  const dir = scratch();
  writeFileSync(join(dir, 'WOW.md'), `---\n${settings}---\n`);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}
const lesson = (dir: string, ...files: string[]) => node(dir, '.wow/scripts/lesson.ts', files, undefined, gh.env);

const SYNCED = ['.agents/skills/testing/SKILL.md', '.agents/skills/design/SKILL.md', '.agents/skills/org-only/SKILL.md',
  '.agents/skills/playwright-testing/SKILL.md', '.agents/skills/ee-legal/SKILL.md', '.wow/scripts/companions.ts', '.claude/settings.json'];
const project = (core: string) => at('repo: example/events\nwow: example/wow\nstack: [playwright]\nplaces: [ee]\n', {
  '.wow/version': `sync 1234567\n${core}${SYNCED.map((f) => `${'0'.repeat(64)}  ${f}\n`).join('')}`,
});

test("in a project, a lesson goes to the tier that owns each file: its own, its wow repository's, the core's", () => {
  const r = lesson(project(`core 1.1.0 ${COMMIT}\n`), 'docs/plan.md', '.agents/skills/design/SKILL.md', '.agents/skills/org-only/SKILL.md',
    '.claude/skills/testing/SKILL.md', '.agents/skills/playwright-testing/SKILL.md', '.agents/skills/ee-legal/SKILL.md', '.claude/settings.json', '.wow/scripts/lesson-new.ts');
  assert.equal(r.status, 0, r.err);
  const said = (file: string) => r.out.split('\n')[r.out.split('\n').indexOf(file) + 1];
  assert.equal(said('docs/plan.md'), "  → example/events: the project's own: not synced from wow");
  assert.equal(said('.agents/skills/design/SKILL.md'), '  → example/wow: synced from it, and its own there (an `own` path in .wow/core)');
  assert.equal(said('.agents/skills/org-only/SKILL.md'), "  → example/wow: synced from it, and its own there (the core's 1.1.0 has no such path)");
  // An agent's link to a skill is the skill; a technology's or a place's skill and an adapter's file are found where the sync took them
  for (const file of ['.agents/skills/testing/SKILL.md', '.agents/skills/playwright-testing/SKILL.md', '.agents/skills/ee-legal/SKILL.md', '.wow/scripts/lesson-new.ts']) {
    assert.equal(said(file), "  → example/core: the core's (1.1.0), which example/wow takes unchanged", file);
  }
  // An agent's settings are merged: the project's own entries in them stay its own
  assert.equal(said('.claude/settings.json'), "  → example/core: the core's (1.1.0), which example/wow takes unchanged; only wow's entries in it, as the project's own are this project's");
  // What each repository is told, once: links go up only
  assert.match(r.out, /^example\/events: an issue here, labelled `retro`, and no wow issue$/m);
  assert.match(r.out, /^example\/wow: wow's issue there, in general words, searched for first; its companion here, labelled `needs: wow` and `retro`, waits on it$/m);
  assert.match(r.out, /^example\/core: the issue there, in general words, searched for first, never naming or linking example\/events or example\/wow \(links go up only\); its companion here, labelled `needs: wow` and `retro`, waits on it$/m);
  assert.equal(gh.calls().match(/^api repos\/example\/core\/git\/trees/gm)?.length, 1, "the core's tree read once");
});

test("in a project, a file it added inside a synced folder is its own; one not there yet goes with the folder", () => {
  const dir = project(`core 1.1.0 ${COMMIT}\n`);
  mkdirSync(join(dir, '.agents/skills/testing'), { recursive: true });
  writeFileSync(join(dir, '.agents/skills/testing/our-notes.md'), 'the project\'s\n');
  const r = lesson(dir, '.agents/skills/testing/our-notes.md', '.agents/skills/testing/new.md');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^\.agents\/skills\/testing\/our-notes\.md\n {2}→ example\/events: the project's own: not synced from wow$/m);
  assert.match(r.out, /^\.agents\/skills\/testing\/new\.md\n {2}→ example\/core: /m);
});

test('in a project, a file WOW.md skips is its own, and without a core taken everything synced is its wow repository\'s', () => {
  const dir = at('repo: example/events\nwow: example/wow\nskip: [.agents/skills/testing/]\n', {
    '.wow/version': `sync 1234567\n${'0'.repeat(64)}  .agents/skills/testing/SKILL.md\n${'0'.repeat(64)}  .wow/scripts/companions.ts\n`,
  });
  gh.forget();
  const r = lesson(dir, '.agents/skills/testing/SKILL.md', '.wow/scripts/companions.ts');
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^\.agents\/skills\/testing\/SKILL\.md\n {2}→ example\/events: the project's own: not synced from wow$/m);
  assert.match(r.out, /^\.wow\/scripts\/companions\.ts\n {2}→ example\/wow: synced from it, and it holds no core taken from another repository$/m);
  assert.equal(gh.calls(), '', 'nothing read on GitHub');
});

test('a lesson about no file goes to `wow:`, whose quality assurance decides', () => {
  const r = lesson(project(''));
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, 'No file: example/wow, whose quality assurance decides.\n');
});

test('in a repository that takes the core by a hop, its own paths and those the core lacks stay its own (#19)', () => {
  const dir = at('repo: example/wow\nwow: example/core\n', {
    '.agents/skills/testing/SKILL.md': 'the core\'s\n', 'README.md': 'its own\n', 'docs/guide.md': 'the core\'s\n',
    'places/ee/ee-legal/SKILL.md': 'the core\'s\n',
  });
  git(dir, 'init', '-q');
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'The core');
  mkdirSync(join(dir, '.wow'));
  writeFileSync(join(dir, '.wow/core'), `core 1.1.0 ${git(dir, 'rev-parse', 'HEAD')}\nown README.md\nown docs/\n`, { flag: 'w' });
  writeFileSync(join(dir, '.agents/skills/testing/org-notes.md'), 'its own, added after the hop\n');
  const r = lesson(dir, '.agents/skills/testing/SKILL.md', '.agents/skills/testing/new.md', '.agents/skills/testing/org-notes.md', 'README.md', 'docs/guide.md', 'slides/intro.md',
    'places/ee/ee-legal/sources.md');
  assert.equal(r.status, 0, r.err);
  // A place's file not there yet goes with its skill's folder, as a technology's does
  assert.match(r.out, /^places\/ee\/ee-legal\/sources\.md\n {2}→ example\/core: /m);
  assert.match(r.out, /^\.agents\/skills\/testing\/SKILL\.md\n {2}→ example\/core: the core's \(1\.1\.0\), taken unchanged$/m);
  assert.match(r.out, /^\.agents\/skills\/testing\/new\.md\n {2}→ example\/core: /m);
  assert.match(r.out, /^\.agents\/skills\/testing\/org-notes\.md\n {2}→ example\/wow: its own \(the core's 1\.1\.0 has no such path\)$/m);
  assert.match(r.out, /^README\.md\n {2}→ example\/wow: its own \(an `own` path in its \.wow\/core\)$/m);
  assert.match(r.out, /^docs\/guide\.md\n {2}→ example\/wow: its own \(an `own` path/m);
  assert.match(r.out, /^slides\/intro\.md\n {2}→ example\/wow: its own \(the core's 1\.1\.0 has no such path\)$/m);
  assert.match(r.out, /^example\/core: the issue there, in general words, searched for first, never naming or linking example\/wow \(links go up only\)/m);
  assert.match(r.out, /^example\/wow: an issue here, labelled `retro`, and no wow issue$/m);
  const none = lesson(dir);
  assert.equal(none.out, "No file: example/wow, whose quality assurance decides whether it's the core's (example/core).\n");

  // Without the core's commit in the clone (a shallow one), nothing is routed: every path would read as its own
  writeFileSync(join(dir, '.wow/core'), `core 1.1.0 ${'d'.repeat(40)}\n`);
  const shallow = lesson(dir, '.agents/skills/testing/SKILL.md');
  assert.equal(shallow.status, 1);
  assert.equal(shallow.out, '');
  assert.match(shallow.err, /^the core's commit for 1\.1\.0 isn't in this clone: git fetch --unshallow/);
});

test('where the core is developed, every lesson is its own issue', () => {
  const r = lesson(at('repo: example/core\nwow: example/core\n'), '.agents/skills/testing/SKILL.md');
  assert.equal(r.status, 0, r.err);
  assert.equal(r.out, '.agents/skills/testing/SKILL.md\n  → example/core: nothing here is synced or taken by a hop (no .wow/version, no .wow/core): its own\n\nexample/core: an issue here\n');
});

test("says what GitHub refuses, and routes nothing then", () => {
  const dir = at('repo: example/events\nwow: example/closed\n', { '.wow/version': `sync 1234567\ncore 1.1.0 ${COMMIT}\n${'0'.repeat(64)}  .wow/scripts/companions.ts\n` });
  const r = lesson(dir, '.wow/scripts/companions.ts');
  assert.equal(r.status, 1);
  assert.equal(r.out, '');
  assert.match(r.err, /^example\/closed's \.wow\/core can't be read as whoever `gh` is signed in as, .*: it needs Contents: Read on example\/closed, .*HTTP 404/);
  const none = lesson(at('repo: example/events\n'), 'x.md');
  assert.equal(none.status, 1);
  assert.match(none.err, /^WOW\.md has no `wow:`/);
});

test('every path the sync writes maps back to where it took it from', () => {
  const stack = technologies();
  const agents = codingAgentsKnown();
  const places = placesKnown();
  for (const [path, source] of synced(stack, agents, places)) assert.ok(sources(path, stack, agents, places).includes(source), `${path} from ${source}`);
  for (const agent of agents) {
    for (const [path, source] of agentSettings(agent)) assert.ok(sources(path, stack, agents, places).includes(source), `${path} from ${source}`);
  }
  // A place's skill, though the core ships none yet
  assert.ok(sources('.agents/skills/ee-legal/SKILL.md', [], [], ['eu', 'ee']).includes('places/ee/ee-legal/SKILL.md'));
});
