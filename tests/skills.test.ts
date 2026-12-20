// documentation's check-skills.ts (the Agent Skills specification's limits) on wow's skills, on the
// template a project's own starts from, and on copies breaking each rule; and wow's skills against the
// shared opening's fixed sentences, and where a skill has it, the fixed pieces of the paragraph naming
// the project's own skill (`<project>-<folder>`), by exact text with each paragraph's lines joined, the
// parts between them free (the settings a skill reads, its own sentence). Each technology's skills
// (stack/) are held to the same. Their synced copies: sync.test.ts.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { broken } from '../.agents/skills/documentation/check-skills.ts';
import { OPENING, OWN } from '../scripts/skills-overlap.ts';
import { edit, node, run, scratch, wow } from './helpers.ts';

const SCRIPT = '.agents/skills/documentation/check-skills.ts';

/** The fixed pieces of the paragraph naming the project's own skill, for the skill in `folder` */
const own = (folder: string) => [
  `${OWN}\`<project>-${folder}\` skill** holds what's only that project's:`,
  '`WOW.md` names it (Additions); read it beside this one. It never repeats what this one says.',
];

/** Each of the shared opening's sentences a SKILL.md lacks, and, where it has the paragraph naming the
 * project's own skill, each of that paragraph's fixed pieces */
export function lacks(text: string, folder: string): string[] {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.split('\n').map((l) => l.trim()).join(' '));
  const joined = paragraphs.join('\n');
  const paragraph = paragraphs.find((p) => p.startsWith(OWN));
  return [
    ...OPENING.filter((piece) => !joined.includes(piece)),
    ...(paragraph === undefined ? [] : own(folder).filter((piece) => !paragraph.includes(piece))),
  ];
}

test("wow's skills meet the limits", () => {
  const { status, err } = node(wow, SCRIPT);
  assert.equal(status, 0, err);
});

test("wow's skills hold the shared opening, and the own skill's paragraph where they have one", () => {
  for (const skill of readdirSync(join(wow, '.agents/skills'))) {
    assert.deepEqual(lacks(readFileSync(join(wow, '.agents/skills', skill, 'SKILL.md'), 'utf8'), skill), [], skill);
  }
});

/** Each skill in one of wow's folders of modules (stack/, places/), as `<module>/<skill>/SKILL.md` */
const modules = (folder: string) => existsSync(join(wow, folder))
  ? readdirSync(join(wow, folder), { recursive: true, encoding: 'utf8' }).filter((f) => /^[^/]+\/[^/]+\/SKILL\.md$/.test(f))
  : [];

test("each technology's and place's skills meet the limits and hold the shared opening, as wow's", () => {
  for (const folder of ['stack', 'places']) {
    for (const file of modules(folder)) {
      const dir = dirname(join(wow, folder, file));
      assert.deepEqual(broken(dir), [], file);
      assert.deepEqual(lacks(readFileSync(join(dir, 'SKILL.md'), 'utf8'), basename(dir)), [], file);
    }
  }
});

test("a technology's or a place's skill is named for it, `<technology>-<part>` or `<place>-<part>` (#88)", () => {
  for (const folder of ['stack', 'places']) {
    for (const file of modules(folder)) {
      const [module, skill] = file.split('/');
      assert.ok(skill.startsWith(`${module}-`), `${folder}/${file} doesn't start with ${module}-`);
    }
  }
});

test('a place is the EU or a country by its ISO 3166-1 alpha-2 code, in lower case, with its README.md (#88)', () => {
  const places = readdirSync(join(wow, 'places'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  assert.ok(places.length, 'no place');
  for (const place of places) {
    assert.match(place, /^[a-z]{2}$/, `places/${place}: eu, or a country's two letters`);
    assert.ok(existsSync(join(wow, 'places', place, 'README.md')), `places/${place} has no README.md`);
  }
});

test('the opening is found rewrapped, or with a hard break; refused changed or cut', () => {
  const text = readFileSync(join(wow, '.agents/skills/testing/SKILL.md'), 'utf8');
  const start = text.indexOf("**The project's `WOW.md` first");
  const end = text.indexOf('\n\n', start);
  const paragraph = text.slice(start, end);
  assert.deepEqual(lacks(text.replace(paragraph, paragraph.split('\n').join(' ')), 'testing'), [], 'on one line');
  assert.deepEqual(lacks(text.replace(paragraph, paragraph.replace('\n', '  \n')), 'testing'), [], 'a hard break');
  assert.match(lacks(text.replace('This skill is a default from wow.', 'This skill is from wow.'), 'testing')[0], /^\*\*The project's/);
  assert.match(lacks(text.replace(/^A skill `WOW\.md` skips.*$/m, ''), 'testing')[0], /^A skill/);
});

test("the own skill's paragraph: optional, found rewrapped; refused named by area, for another folder or cut", () => {
  const text = readFileSync(join(wow, '.agents/skills/testing/SKILL.md'), 'utf8');
  const start = text.indexOf(OWN);
  const paragraph = text.slice(start, text.indexOf('\n\n', start));
  assert.deepEqual(lacks(text.replace(`${paragraph}\n\n`, ''), 'testing'), [], 'none');
  assert.deepEqual(lacks(text.replace(paragraph, paragraph.split('\n').join(' ')), 'testing'), [], 'on one line');
  assert.deepEqual(lacks(text.replace('`<project>-testing` skill**', 'tests skill**'), 'testing'), [own('testing')[0]], 'by area');
  assert.deepEqual(lacks(text, 'ux'), [own('ux')[0]], "another folder's");
  assert.deepEqual(lacks(text.replace(/It never\s+repeats what this one says\./, ''), 'testing'), [own('testing')[1]], 'cut');
});

test('the template, filled in as a project copies it: no placeholder left, the limits, the lint', () => {
  const p = scratch();
  const own = join(p, '.agents/skills/event-search-testing');
  mkdirSync(own, { recursive: true });
  const template = readFileSync(join(wow, '.agents/skills/documentation/skill-template.md'), 'utf8');
  const block = /```markdown\n([\s\S]*?)\n```/.exec(template)![1];
  const filled = block.replaceAll('{project}', 'event-search').replaceAll('{area}', 'testing').replaceAll('{Area}', 'Testing');
  assert.doesNotMatch(filled, /\{(project|area|Area)\}/);
  writeFileSync(join(own, 'SKILL.md'), `${filled}\n`);
  const { status, err } = node(p, SCRIPT);
  assert.equal(status, 0, err);
  writeFileSync(join(p, '.markdownlint-cli2.jsonc'), readFileSync(join(wow, '.markdownlint-cli2.jsonc')));
  const lint = run(p, join(wow, 'node_modules/.bin/markdownlint-cli2'), []);
  assert.equal(lint.status, 0, lint.out + lint.err);
});

test("a project's own skill is refused until WOW.md's Additions names it; synced and kept copies, and wow itself, aren't asked", () => {
  const p = scratch();
  const skill = (name: string) => {
    mkdirSync(join(p, '.agents/skills', name), { recursive: true });
    writeFileSync(join(p, '.agents/skills', name, 'SKILL.md'), `---\nname: ${name}\ndescription: Made up. Use when testing.\n---\n\n# ${name}\n`);
  };
  const wowMd = (additions: string) => writeFileSync(join(p, 'WOW.md'), `---\nskip:\n  - .agents/skills/ux/\n---\n\n# How it works\n\n## Differences\n\n\`ticket-pricing\` isn't named here.\n\n## Additions\n\n${additions}\n`);
  const named = "isn't in `WOW.md`'s Additions";
  // ux: the project's own under wow's name, skipped
  for (const name of ['testing', 'documentation', 'ux', 'event-search-testing', 'ticket-pricing']) skill(name);

  wowMd('');
  assert.equal(node(p, SCRIPT).status, 0, 'no record of a sync: wow itself, or a project before its first');

  // testing synced, documentation kept from before wow (no hash)
  mkdirSync(join(p, '.wow'));
  writeFileSync(join(p, '.wow/version'), 'sync abc123\nfeed  .agents/skills/testing/SKILL.md\n.agents/skills/documentation/SKILL.md\n');
  let { status, err } = node(p, SCRIPT);
  assert.equal(status, 1);
  assert.deepEqual(err.trim().split('\n').map((line) => line.split(':')[0]).sort(), ['event-search-testing', 'ticket-pricing']);
  assert.ok(err.includes(named), err);

  wowMd('<!-- `ticket-pricing`, `event-search-testing`: only an example -->\n\n- `event-search-testing`, beside `testing`: its ports.');
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 1, 'a name in a comment, or under Differences, is not a line');
  assert.match(err, /^ticket-pricing: /);
  assert.doesNotMatch(err, /event-search-testing/);

  wowMd('- `event-search-testing`, beside `testing`: its ports.\n\n```text\n## Not a heading\n`ticket-pricing`\n```\n\n## After it\n\n`ticket-pricing`\n');
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 1, 'a name in a code block, or after the section, is not a line');
  assert.match(err, /^ticket-pricing: /);

  wowMd('- `event-search-testing`, beside `testing`: its ports.\n\n```text\n## Not a heading\n```\n\n- `ticket-pricing`: how a price is worked out; only this product sells tickets.\n');
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 0, err);

  // A pack's skills, named by the start they share
  skill('drupal-caching');
  assert.match(node(p, SCRIPT).err, /^drupal-caching: /);
  wowMd('- `event-search-testing`, `ticket-pricing`.\n- A pack: `drupal-*`, at 1.2.0.\n');
  ({ status, err } = node(p, SCRIPT));
  assert.equal(status, 0, err);
});

test('a copy breaking each rule is refused, naming it; quoted values accepted', () => {
  const root = scratch();
  let p = '', k = '';
  const fresh = () => {
    p = join(root, `p${Math.random().toString(36).slice(2)}`);
    k = join(p, '.agents/skills/testing');
    mkdirSync(join(p, '.agents/skills'), { recursive: true });
    cpSync(join(wow, '.agents/skills/testing'), k, { recursive: true });
  };
  const renamed = (folder: string) => { const to = join(p, '.agents/skills', folder); renameSync(k, to); k = to; };
  const change = (from: RegExp | string, to: string) => edit(join(k, 'SKILL.md'), (t) => t.replace(from, to));
  const refuses = (what: string) => {
    const { status, err } = node(p, SCRIPT);
    assert.equal(status, 1, `accepted, though it should name '${what}'`);
    assert.ok(err.includes(what), `refused, without naming '${what}':\n${err}`);
  };
  const passes = (what: string) => { const { status, err } = node(p, SCRIPT); assert.equal(status, 0, `${what}: ${err}`); };

  fresh(); passes('a copy as it is');
  fresh(); change(/^name: testing$/m, 'name: "testing"'); change(/^description: (.*)$/m, 'description: "$1"'); passes('quoted');
  fresh(); change(/^name: testing$/m, 'name: tests'); refuses('name "tests" isn\'t its folder\'s, testing');
  fresh(); renamed('Testing'); change(/^name: testing$/m, 'name: Testing'); refuses('name "Testing" isn\'t lowercase letters, digits and single hyphens');
  const long = 'a'.repeat(65);
  fresh(); renamed(long); change(/^name: testing$/m, `name: ${long}`); refuses('name is 65 characters, over 64');
  fresh(); change(/^description: .*$/m, 'description: >\n  folded'); refuses("description isn't on its line of the front matter");
  fresh(); change(/^description: .*$/m, `description: ${'x'.repeat(1025)}`); refuses('description is 1025 characters, over 1024');
  fresh(); change(/^description: (.*)$/m, 'description: Use it: always'); refuses('": " in a value that isn\'t quoted');
  fresh(); edit(join(k, 'SKILL.md'), (t) => t + 'More.\n'.repeat(500)); refuses('not under 500');
  fresh(); edit(join(k, 'SKILL.md'), (t) => t + `${'x'.repeat(8000)}\n`.repeat(3)); refuses('tokens (characters / 4), over 5000');
});

test("the front matter's other fields: only the specification's, each in its shape", () => {
  const root = scratch();
  const dir = join(root, 'event-search');
  const withFields = (fields: string) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: event-search\ndescription: Made up. Use when testing.\n${fields}---\n\n# Event search\n`);
    return broken(dir);
  };
  assert.deepEqual(withFields('license: Apache-2.0\ncompatibility: Needs git\nmetadata:\n  author: someone\nallowed-tools: Bash(git:*) Read\n'), []);
  assert.deepEqual(withFields('descripton: A typo\nversion: 1\n'), ["descripton, version: not the specification's fields (name, description, license, compatibility, metadata, allowed-tools)"]);
  assert.deepEqual(withFields(`compatibility: ${'x'.repeat(501)}\n`), ['compatibility is 501 characters, over 500']);
  assert.deepEqual(withFields('compatibility: [git, gh]\n'), ["compatibility isn't text on its line"]);
  assert.deepEqual(withFields('metadata: someone\n'), ["metadata isn't a map of keys to text"]);
  assert.deepEqual(withFields('allowed-tools: [Read, Bash]\n'), ["allowed-tools isn't text on its line, the tools separated by spaces"]);
  assert.deepEqual(withFields('license:\n  - MIT\n'), ["license isn't text on its line"]);
});

test("a skill's files: links that lead somewhere, and each Markdown file beside it named in SKILL.md", () => {
  const root = scratch();
  const dir = join(root, 'event-search');
  const skill = (body: string, files: { [path: string]: string } = {}) => {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(join(dir, 'references'), { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: event-search\ndescription: Made up. Use when testing.\n---\n\n# Event search\n\n${body}\n`);
    for (const [path, text] of Object.entries(files)) writeFileSync(join(dir, path), text);
    return broken(dir);
  };
  const both = { 'ranking.md': 'How results rank. Dates: [dates](references/dates.md#formats).\n', 'references/dates.md': 'Back to [ranking](../ranking.md).\n', 'search.ts': '' };

  assert.deepEqual(skill('Read [ranking.md](ranking.md) when changing the order; `references/dates.md` for dates. Run [it](search.ts).', both), []);
  assert.deepEqual(skill('Read [ranking.md](ranking.md#order) and [dates](./references/dates.md).', both), [], 'an anchor, a ./');
  assert.deepEqual(skill('See [the site](https://example.com), [mail](mailto:a@example.com), [below](#below) and [testing](../testing/SKILL.md).'), [], "elsewhere, or another skill's");
  assert.deepEqual(skill('```markdown\nSee [the area](area.md).\n```\n\nAnd `[x](y.md)` in code.'), [], 'in a code block or code');

  assert.deepEqual(skill('Read [ranking.md](rankng.md).'), ['SKILL.md links to rankng.md, which isn\'t there']);
  assert.deepEqual(skill('Read [ranking.md](ranking.md).', { 'ranking.md': 'See [dates](dates.md).\n' }), ['ranking.md links to dates.md, which isn\'t there']);
  assert.deepEqual(skill('Read [ranking.md](ranking.md).', both), ["references/dates.md isn't named in SKILL.md: say when to read it there, or remove it"]);
  assert.deepEqual(skill('Nothing beside it is named.', { 'search.ts': '' }), [], 'a script needs no line');
});

test("what the review found: code and comments in any form, paths written every way, folders not for an agent, case, a substring", () => {
  const root = scratch();
  const dir = join(root, 'event-search');
  const skill = (body: string, files: { [path: string]: string } = {}) => {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(join(dir, 'references'), { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: event-search\ndescription: Made up. Use when testing.\n---\n\n# Event search\n\n${body}\n`);
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    return broken(dir);
  };
  const missing = (link: string, from = 'SKILL.md') => `${from} links to ${link}, which isn't there`;

  // Code and comments: examples, never followed
  assert.deepEqual(skill('1. Copy:\n\n   ```markdown\n   See [x](y.md).\n   ```'), [], 'a fence indented under a step');
  assert.deepEqual(skill('````markdown\n```text\n[x](y.md)\n```\n[z](w.md)\n````'), [], 'a longer fence holding a shorter');
  assert.deepEqual(skill('> ```markdown\n> [x](y.md)\n> ```'), [], 'a fence in a quote');
  assert.deepEqual(skill('~~~\n[x](y.md)\n~~~'), [], 'a ~~~ fence');
  assert.deepEqual(skill('```markdown\n[x](y.md)\n\nNever closed.'), [], 'a fence never closed runs to the end');
  assert.deepEqual(skill('<!-- [x](y.md) -->\n\n``a `[x](y.md)` b`` and `[x](\ny.md)`'), [], 'a comment; longer and wrapped code spans');
  assert.deepEqual(skill('Not a link: \\[x\\](y.md).'), [], 'escaped');
  assert.deepEqual(skill('```markdown\n[x](y.md)\n```\n\nRead [z](z.md).'), [missing('z.md')], 'prose after a fence is read');

  // Paths written every way
  const dates = { 'references/my dates.md': '', 'references/dates_(old).md': '' };
  assert.deepEqual(skill('[a](<references/my dates.md>), [b](references/my%20dates.md "Dates"), [c](references/dates_(old).md?v=1#top)', dates), []);
  assert.deepEqual(skill('[y](<>) and [footnote][^1].\n\n[^1]: Not a link.'), [], 'an empty target; a footnote');
  assert.deepEqual(skill('Read [the dates][d].\n\n[d]: references/nope.md'), [missing('references/nope.md')], "a reference's definition");
  assert.deepEqual(skill('![The map](assets/map.png)'), [missing('assets/map.png')], 'an image');
  assert.deepEqual(skill('Read [dates](references/Dates.md).', { 'references/dates.md': '' }), [missing('references/Dates.md'), "references/dates.md isn't named in SKILL.md: say when to read it there, or remove it"], "a name's case, on any disk");
  assert.deepEqual(skill('Read [dates](references/a.md).', { 'references/a.md': '[b](b.md), [b again](references/b.md), [testing](../../testing/SKILL.md)', 'references/b.md': '' }).filter((r) => !r.includes('named')), [], "from the file, from the skill's root, or out of the folder");

  // Folders and files not for an agent; nothing that crashes
  assert.deepEqual(skill('Run `scripts/search.ts`.', {
    'scripts/node_modules/pkg/README.md': '[x](nope.md)', 'scripts/node_modules/pkg/notes.md': '', '.cache/notes.md': '',
    'README.md': '', 'LICENSE.md': '', 'scripts/CHANGELOG.md': '', 'sub/SKILL.md': '',
  }), []);
  mkdirSync(join(dir, 'notes.md'));
  assert.deepEqual(broken(dir), [], 'a folder named like a file');

  // Named by its path, not inside another's
  assert.deepEqual(skill('Read [old dates](references/old-dates.md).', { 'references/old-dates.md': '', 'dates.md': '' }), ["dates.md isn't named in SKILL.md: say when to read it there, or remove it"]);
  assert.deepEqual(skill('Read `./references/dates.md`, `references/my%20dates.md`.', { 'references/dates.md': '', 'references/my dates.md': '' }), []);
  assert.deepEqual(skill('```text\nreferences/dates.md\n```', { 'references/dates.md': '' }), ["references/dates.md isn't named in SKILL.md: say when to read it there, or remove it"], 'only in a code block');

  // The front matter's shapes the review tried
  const fields = (text: string) => {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: event-search\ndescription: Made up. Use when testing.\n${text}---\n\n# Event search\n`);
    return broken(dir);
  };
  assert.deepEqual(fields('compatibility: ">= Node 26"\n'), [], 'quoted text starting with >');
  assert.deepEqual(fields(`compatibility: ${'x'.repeat(500)}\n`), [], '500 characters');
  assert.deepEqual(fields(`compatibility: ${'é'.repeat(300)}\n`), [], 'counted in characters');
  assert.deepEqual(fields('license: ""\n'), ["license isn't text on its line"], 'empty');
  assert.deepEqual(fields('compatibility: >\n  folded\n'), ["compatibility isn't text on its line"], 'a block');
  assert.deepEqual(fields('metadata:\n  - author\n'), ["metadata isn't a map of keys to text"], 'a list');
});
