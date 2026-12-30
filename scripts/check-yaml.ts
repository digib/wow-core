#!/usr/bin/env node
// Every YAML file parses, each of its documents (pnpm's lockfile has two, GH-98), as GitHub reads an
// issue form or a workflow: an unquoted `: ` in a value breaks one (digib/wow#68). The files git tracks
// or would, in the directory it's run from, or those given.
//   node scripts/check-yaml.ts [file…]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadAll, YAMLException } from 'js-yaml';

/** Each file's parse error, or none */
export function yamlErrors(files: string[]): string[] {
  return files.flatMap((file) => {
    try {
      loadAll(readFileSync(file, 'utf8'));
      return [];
    } catch (error) {
      if (!(error instanceof YAMLException)) throw error;
      const at = error.mark ? ` (${error.mark.line + 1}:${error.mark.column + 1})` : '';
      return [`${file}: ${error.reason}${at}`];
    }
  });
}

if (import.meta.main) {
  const given = process.argv.slice(2);
  const files = given.length ? given
    : execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.yml', '*.yaml'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const errors = yamlErrors(files);
  for (const error of errors) console.error(`  ${error}`);
  if (!errors.length) console.log(`  ${files.length} files parse`);
  process.exitCode = errors.length ? 1 : 0;
}
