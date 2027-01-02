#!/usr/bin/env node
// What a branch of wow passes before its PR, WOW.md's `check`, stopping at the first that fails:
//   1. Markdown lint at markdownlint's defaults, line length aside, as a project syncing wow lints;
//   2. every YAML file parsed, as GitHub reads an issue form or a workflow;
//   3. the scripts type-checked (tsconfig.json);
//   4. the skills' limits (documentation's check-skills.ts), which also warns of a skill near one;
//   5. the tests (tests/, Node's test runner): the sync into an empty project, a made-up stack's
//      technologies and places included, the versions and release notes, the stories', skills' and accessibility record's checks on
//      made-up projects and broken copies, accessibility's criteria against the standard's list, wow's and its technologies' skills' shared opening and
//      own-skill paragraph, commit messages and PRs' bodies, the gate, and that no synced file points to
//      what a project doesn't get (a link out of what's synced);
//   6. wow-core's own user stories (docs/user-stories/), their journeys and the tests tagging their
//      criteria agree (ux's check-stories.ts).
// `pnpm run check` runs it through .wow/scripts/check.ts, which records the tree that passed, as it does
// for a project's check.
import { spawnSync } from 'node:child_process';

const STEPS: [string, string[]][] = [
  ['Markdown', ['node_modules/.bin/markdownlint-cli2']],
  ['YAML', ['node', 'scripts/check-yaml.ts']],
  ['Types', ['node_modules/.bin/tsc', '-p', '.']],
  ['Skills', ['node', '.agents/skills/documentation/check-skills.ts']],
  ['Tests', ['node', '--test', '--test-reporter=dot', 'tests/*.test.ts']],
  ['Stories', ['node', '.agents/skills/ux/check-stories.ts']],
];

// The first step failing ends it, and sets the exit code
const failed = STEPS.find(([name, [command, ...args]]) => {
  console.log(`› ${name}`);
  return spawnSync(command, args, { stdio: 'inherit' }).status !== 0;
});
if (failed) {
  console.error(`✗ ${failed[0]} failed`);
  process.exitCode = 1;
}
