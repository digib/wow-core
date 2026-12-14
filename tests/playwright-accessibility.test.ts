// playwright-accessibility (stack/playwright/), run as a project runs it: its folder and accessibility's
// copied where the sync puts them, in a scratch project with wow's node_modules, which runs
// tests/fixtures/playwright-accessibility/'s spec against a made-up site served here, holding each
// test's outcome to its title (one failure of each kind, and each check passing once). The skill's
// scripts are type-checked there, where their imports resolve as in a project; its gate is run there on
// a test scanning by itself. Needs Chromium for @playwright/test's version: pnpm exec playwright install
// chromium-headless-shell, and a check outside a sandbox that stops a browser from starting.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { run, scratch, withoutCheck, wow } from './helpers.ts';

const FIXTURE = join(wow, 'tests/fixtures/playwright-accessibility');
const SKILL = 'stack/playwright/playwright-accessibility';
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.xml': 'application/xml' };

const project = scratch();
let base = '';
const server = createServer((request, response) => {
  const path = new URL(request.url ?? '/', base).pathname;
  // A page that moved: the scan holds the record's rows to the address it ends at
  if (path === '/moved.html') return void response.writeHead(302, { location: '/listed.html' }).end();
  try {
    const body = readFileSync(join(FIXTURE, 'site', path.replace(/^\/+/, '') || 'clean.html'), 'utf8').replaceAll('BASE', base);
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/plain' }).end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
});

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  cpSync(join(wow, '.agents/skills/accessibility'), join(project, '.agents/skills/accessibility'), { recursive: true });
  cpSync(join(wow, SKILL), join(project, '.agents/skills/playwright-accessibility'), { recursive: true });
  cpSync(join(wow, '.wow/scripts'), join(project, '.wow/scripts'), { recursive: true });
  for (const part of ['docs', 'tests', 'playwright.config.ts']) cpSync(join(FIXTURE, part), join(project, part), { recursive: true });
  symlinkSync(join(wow, 'node_modules'), join(project, 'node_modules'));
  writeFileSync(join(project, 'package.json'), '{ "type": "module" }\n');
});
after(() => server.close());

interface Spec { title: string; tests: { results: { status: string; errors: { message?: string }[] }[] }[] }
interface Suite { specs?: Spec[]; suites?: Suite[] }
const specs = (suite: Suite): Spec[] => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(specs)];

/** Playwright's run of the spec, its JSON report on stdout: not awaited in a blocking call, so the server here answers it */
const playwright = () => new Promise<string>((resolve) => {
  execFile(join(project, 'node_modules/.bin/playwright'), ['test', '--update-snapshots=none'], { cwd: project, env: { ...withoutCheck(), BASE_URL: base, CI: '1' }, maxBuffer: 64 * 1024 * 1024 }, (_error, stdout) => resolve(stdout));
});

test('each check on the made-up site passes where it should and fails on its kind of failure, each with what to do', async () => {
  const report = JSON.parse(await playwright()) as { suites: Suite[]; errors: { message?: string }[] };
  assert.deepEqual(report.errors, [], 'the run itself failed');
  const outcomes = report.suites.flatMap(specs).map((spec) => {
    const result = spec.tests[0].results[0];
    return { title: spec.title, status: result.status, error: result.errors.map((e) => e.message ?? '').join('\n') };
  });
  assert.equal(outcomes.length, 25, outcomes.map((o) => o.title).join('\n'));
  for (const { title, status, error } of outcomes) {
    assert.equal(status, title.endsWith(' passes') ? 'passed' : 'failed', `${title}: ${error}`);
  }
  const error = (title: string) => outcomes.find((o) => o.title === title)!.error;
  assert.match(error('scan /violation.html fails'), /not in docs\/accessibility\.md's known failures[\s\S]*image-alt on \/violation\.html at img/);
  assert.match(error('scan /gone.html fails'), /no longer found[\s\S]*image-alt on \/gone\.html at img/);
  assert.match(error('scan /dark.html fails'), /color-contrast on \/dark\.html/);
  assert.match(error('scan /small-target.html fails'), /target-size on \/small-target\.html/, 'target-size runs under the level\'s tags');
  assert.match(error('revealed /menu.html opened fails'), /not in docs\/accessibility\.md's known failures[\s\S]*image-alt on \/menu\.html at img/);
  assert.match(error('revealed /menu-gone.html opened fails'), /no longer found[\s\S]*image-alt on \/menu-gone\.html at img/);
  assert.match(error('reflow /wide.html fails'), /\/wide\.html scrolls sideways at 320 CSS px/);
  assert.match(error('keyboard /nofocus.html fails'), /looks the same focused and not/);
  assert.match(error('keyboard /covered.html fails'), /step 2 towards link "Buy tickets": something covers the focused element/);
  assert.match(error('language /wrong-lang.html fails'), /doesn't say it's in en/);
  assert.match(error('tree /tree.html fails'), /toMatchAriaSnapshot/);
});

test("the skill's scripts type-check where a project has them", () => {
  writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { target: 'esnext', module: 'nodenext', moduleResolution: 'nodenext', types: ['node'], noEmit: true, strict: true, allowImportingTsExtensions: true, verbatimModuleSyntax: true, erasableSyntaxOnly: true, skipLibCheck: true },
    include: ['.agents/skills/playwright-accessibility/*.ts', 'tests/*.ts', 'playwright.config.ts'],
  }));
  const tsc = run(project, join(wow, 'node_modules/.bin/tsc'), ['-p', '.']);
  assert.equal(tsc.status, 0, tsc.out + tsc.err);
});

test('its gate refuses a test scanning by itself, and passes the skill\'s own scan', async () => {
  mkdirSync(join(project, 'e2e'), { recursive: true });
  writeFileSync(join(project, 'e2e/own.spec.ts'), "import AxeBuilder from '@axe-core/playwright';\n");
  writeFileSync(join(project, 'e2e/core.spec.ts'), "const axe = require('axe-core');\n");
  writeFileSync(join(project, 'e2e/helpers.spec.ts'), "import { scan } from '../.agents/skills/playwright-accessibility/accessibility.ts';\n");
  const cwd = process.cwd();
  process.chdir(project);
  try {
    const { ownScans } = await import(join(project, '.agents/skills/playwright-accessibility/gate.ts'));
    const refused = ownScans(['e2e/own.spec.ts', 'e2e/core.spec.ts', 'e2e/helpers.spec.ts', '.agents/skills/playwright-accessibility/accessibility.ts']);
    assert.equal(refused.length, 2, refused.join('\n'));
    assert.match(refused[0], /^e2e\/own\.spec\.ts imports @axe-core\/playwright: scan through /);
    assert.match(refused[1], /^e2e\/core\.spec\.ts imports axe-core: /);
  } finally {
    process.chdir(cwd);
  }
});
