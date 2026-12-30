// scripts/check-yaml.ts: every document of a file parses, as pnpm writes its lockfile since 11 (one
// document naming the pnpm pinned, then the dependencies), and a document that doesn't is named (GH-98).
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { scratch } from './helpers.ts';
import { yamlErrors } from '../scripts/check-yaml.ts';

const dir = scratch();

test('a file of several documents parses, and a broken one among them is named', () => {
  const good = join(dir, 'pnpm-lock.yaml');
  writeFileSync(good, "---\nlockfileVersion: '9.0'\n\n---\nlockfileVersion: '9.0'\nimporters: {}\n");
  assert.deepEqual(yamlErrors([good]), []);
  const bad = join(dir, 'bad.yaml');
  writeFileSync(bad, '---\na: 1\n---\nb: c: d\n');
  assert.equal(yamlErrors([bad]).length, 1);
  assert.match(yamlErrors([bad])[0], /^.*bad\.yaml: .*\(4:/);
});
