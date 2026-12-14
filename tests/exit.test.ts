// No script wow ships ends by process.exit: on Linux, Node writes to a pipe asynchronously, and
// process.exit drops what's still queued, the end of a long list of problems among them. A script sets
// process.exitCode and returns, and what it said arrives whole (digib/wow-core#10). The tests are left
// out: a test's made-up command may exit as it likes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wow } from './helpers.ts';

/** The lines of each script calling process.exit, as path:line */
const exits = (files: [string, string][]) => files.flatMap(([file, text]) => text.split('\n')
  .flatMap((line, i) => /\bprocess\.exit\(/.test(line.replace(/\/\/.*$/, '')) ? [`${file}:${i + 1}`] : []));

test('no script wow ships calls process.exit', () => {
  const scripts = execFileSync('git', ['-C', wow, 'ls-files', '--cached', '--others', '--exclude-standard', '*.ts'], { encoding: 'utf8' })
    .split('\n').filter((file) => file && !file.startsWith('tests/'));
  assert.deepEqual(exits(scripts.map((file) => [file, readFileSync(join(wow, file), 'utf8')])), [], 'set process.exitCode and return instead');
});

test('a call is found, a comment naming it is not', () => {
  assert.deepEqual(exits([['a.ts', "console.error('no');\nprocess.exit(1);\n"]]), ['a.ts:2']);
  assert.deepEqual(exits([['a.ts', '// rather than process.exit(1), the code\nprocess.exitCode = 1;\n']]), []);
});
