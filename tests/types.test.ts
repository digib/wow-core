// Every TypeScript file wow tracks is one the type check reads (tsconfig.json's include), so a file in a
// new place can't pass the check unseen: a technology's skill once did (digib/wow#472). The fixtures are
// checked where they run (a scratch project, tests/playwright-accessibility.test.ts) or read as text.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { wow } from './helpers.ts';

test('the type check reads every TypeScript file wow tracks, the fixtures aside', () => {
  const tracked = execFileSync('git', ['-C', wow, 'ls-files', '--cached', '--others', '--exclude-standard', '*.ts'], { encoding: 'utf8' })
    .split('\n').filter((file) => file && !file.startsWith('tests/fixtures/'));
  const read = new Set(execFileSync(join(wow, 'node_modules/.bin/tsc'), ['-p', wow, '--listFilesOnly'], { encoding: 'utf8' })
    .split('\n').filter(Boolean).map((file) => relative(wow, file)));
  assert.deepEqual(tracked.filter((file) => !read.has(file)), [], "not in tsconfig.json's include");
});
