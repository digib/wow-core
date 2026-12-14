// The version rules (next-version.ts), the release notes (release-notes.ts) and the changelog
// (changelog.ts), on scratch repositories
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { asks, lines } from '../.wow/scripts/commits.ts';
import { git, node, run, scratch, wow } from './helpers.ts';

test("a Projects: footer whole when a wrapped line starts with a word and a colon, ended only by a trailer or a commit's subject", () => {
  const ask = (message: string) => asks(lines(message));
  assert.deepEqual(ask([
    'feat(GH-8): Co-author agents\' commits', '', 'Projects: once the organisation has an agents\' account, uncomment',
    'agents: in WOW.md with its login and noreply address, then sync again.', '', 'Co-authored-by: A Person <a@example.test>',
  ].join('\n')), ["once the organisation has an agents' account, uncomment agents: in WOW.md with its login and noreply address, then sync again."]);
  const roles = [
    'from their next sync, sprint has four required roles and two',
    'optional ones (quality assurance, designer), each held by the technical lead',
    'when absent. The designer owns design and ux. Grooming gives each issue a',
    'team: <role> label for each agreed role it needs beyond the developer, and',
    'needs: designer joins the needs: labels. Run scripts/setup-github.ts again',
    'for the team: labels, and list a designer in WOW.md\'s roles only where the',
    'team agreed one.',
  ];
  assert.deepEqual(ask(['docs(GH-9): Add a role', '', `Projects: ${roles[0]}`, ...roles.slice(1)].join('\n')), [roles.join(' ')]);
  assert.deepEqual(ask('ci(GH-12): Turn it off\n\nProjects: set\nci: off in WOW.md, with why.\nfix: the label, then sync.'),
    ['set ci: off in WOW.md, with why. fix: the label, then sync.'], 'a commit type with no scope');
  assert.deepEqual(ask([
    'GH-10: Squashed', '', '* docs(GH-10): One', '', 'Projects: run it', 'again.', 'Refs: #3', 'Projects: weigh the', 'skill.',
    'BREAKING CHANGE: gone', '* fix(GH-10): Two', 'Projects: and', 'this.', 'Link: https://example.test', 'Projects: last',
    'Signed-off-by: A Person <a@example.test>',
  ].join('\n')), ['run it again.', 'weigh the skill.', 'and this.', 'last']);
  assert.deepEqual(ask('chore(GH-11): Tidy\n\nProjects: one\n* refactor(GH-11)!: Two'), ['one'], "the next squashed commit's subject");
});

test('the next version from the commits since the last tag', () => {
  const dir = scratch();
  git(dir, 'init', '-q');
  const commit = (message: string) => git(dir, 'commit', '-q', '--allow-empty', '-m', message);
  const next = () => node(dir, '.wow/scripts/next-version.ts').out.trim();
  commit('feat(GH-1): Start');
  assert.equal(next(), '0.1.0', 'no tag yet');
  git(dir, 'tag', '0.1.0');
  assert.equal(next(), '', 'nothing since the last tag');
  commit('fix(GH-2): Mend');
  assert.equal(next(), '0.1.1', 'a fix');
  commit('docs(GH-3): Explain');
  assert.equal(next(), '0.1.1', 'a fix and docs');
  commit('feat(GH-4): Add');
  assert.equal(next(), '0.2.0', 'a feat');
  commit('refactor(GH-5)!: Rename');
  assert.equal(next(), '0.2.0', 'a breaking change before 1.0.0');
  git(dir, 'tag', '1.2.3');
  commit('GH-6: Squashed\n\n* fix(GH-6): One\n* feat(GH-6): Two');
  assert.equal(next(), '1.3.0', 'a squashed PR with a feat');
  commit('fix(GH-7): Change the format\n\nBREAKING CHANGE: the old one is read no more');
  assert.equal(next(), '2.0.0', "a breaking change's footer");
  git(dir, 'tag', '1.10.0');
  commit('fix(GH-8): Mend');
  assert.equal(next(), '1.10.1', 'tags compared as versions: 1.10.0 is after 1.2.3, which a text sort puts last');
});

test('release notes grouped, each Projects: footer under its PR, a wrapped one whole, and the changelog newest first and linted', () => {
  const dir = scratch();
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'feat(GH-1): Start');
  git(dir, 'tag', '0.1.0');
  const pr = (n: number, title: string, ...commits: string[]) => {
    git(dir, 'switch', '-q', '-c', `GH-${n}`, 'main');
    for (const c of commits) git(dir, 'commit', '-q', '--allow-empty', '-m', c);
    git(dir, 'switch', '-q', 'main');
    git(dir, 'merge', '-q', '--no-ff', `GH-${n}`, '-m', `Merge pull request #${n} from org/GH-${n}`, '-m', title);
  };
  pr(2, 'GH-2: Search by date', 'feat(GH-2): Add a date filter', 'test(GH-2): Cover it\n\nProjects: name the date\nfield in WOW.md.\nCo-Authored-By: A Person <a@example.test>');
  pr(3, 'GH-3: Mend the map', 'fix(GH-3): Centre the map');
  pr(4, 'GH-4: Rename the API', 'refactor(GH-4)!: Rename the endpoint');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'GH-5: Squashed docs (#5)', '-m', '* docs(GH-5): Explain\n\nProjects: run scripts/setup-github.ts\nagain.\n* docs(GH-5): Mention it');
  pr(6, 'GH-6: Replace the format', 'refactor(GH-6)!: Replace the format', 'fix(GH-6): Read the old one once');
  pr(7, 'GH-7: Add version 2 of the API', 'feat(GH-7)!: Add version 2, dropping version 1');
  const want = [
    '### Added', '', '- GH-2: Search by date (#2)', '  - **Projects:** name the date field in WOW.md.',
    '- **Breaking:** GH-7: Add version 2 of the API (#7)', '',
    '### Fixed', '', '- GH-3: Mend the map (#3)', '',
    '### Changed', '', '- **Breaking:** GH-4: Rename the API (#4)', '- GH-5: Squashed docs (#5)', '  - **Projects:** run scripts/setup-github.ts again.',
    '- **Breaking:** GH-6: Replace the format (#6)',
  ].join('\n');
  const notes = node(dir, '.wow/scripts/release-notes.ts', ['0.1.0']).out.replace(/\n$/, '');
  assert.equal(notes, want);
  assert.match(node(dir, '.wow/scripts/release-notes.ts', ['']).out, /first version/);

  writeFileSync(join(dir, 'n.md'), `${notes}\n`);
  node(dir, '.wow/scripts/changelog.ts', ['0.2.0', '2026-01-05', 'n.md', 'https://example.test/compare/0.1.0...0.2.0']);
  writeFileSync(join(dir, 'n.md'), '- One fix\n');
  node(dir, '.wow/scripts/changelog.ts', ['0.2.1', '2026-01-12', 'n.md', 'https://example.test/compare/0.2.0...0.2.1']);
  const changelog = readFileSync(join(dir, 'CHANGELOG.md'), 'utf8');
  const order = changelog.split('\n').filter((l) => /^## \[|^\[[0-9]/.test(l)).map((l) => l.split(' ').slice(0, 2).join(' '));
  assert.deepEqual(order, ['## [0.2.1]', '## [0.2.0]', '[0.2.1]: https://example.test/compare/0.2.0...0.2.1', '[0.2.0]: https://example.test/compare/0.1.0...0.2.0']);
  writeFileSync(join(dir, '.markdownlint-cli2.jsonc'), readFileSync(join(wow, '.markdownlint-cli2.jsonc')));
  const lint = run(dir, join(wow, 'node_modules/.bin/markdownlint-cli2'), ['--no-globs', 'CHANGELOG.md']);
  assert.equal(lint.status, 0, lint.err);
});
