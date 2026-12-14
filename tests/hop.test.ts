// The hop (digib/wow#498): a repository takes wow's core from the repository it's developed in by
// merging one of its tags, with a record (.wow/core) that the pre-commit guard and the check read, and the
// core's tags kept out of its own. Shown with a copy of this repository as the core, tagged twice, and a
// made-up repository taking it, from which a project syncs.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { copyTree, git, node, run, scratch, wow } from './helpers.ts';

const commitAll = (dir: string, message: string) => { git(dir, 'add', '-A'); git(dir, 'commit', '-qm', message); };
const commitOf = (dir: string, ref: string) => git(dir, 'rev-parse', `${ref}^{commit}`);

// The core: this repository's files and three notes, its first version tagged as version-tag.yml tags, annotated
const core = scratch();
copyTree(wow, core);
// A repository's record of the core it took is its own, never the core's (digib/wow-core#4)
rmSync(join(core, '.wow/core'), { force: true });
mkdirSync(join(core, 'notes'));
for (const note of ['a', 'b', 'c', 'ä']) writeFileSync(join(core, `notes/${note}.md`), `# Note ${note}\n`);
git(core, 'init', '-q', '-b', 'main');
commitAll(core, 'feat(GH-1): The core');
git(core, 'tag', '-a', '1.0.0', '-m', 'Release 1.0.0');

// The repository taking it: its own files, three of them at the core's paths, and a version of its own with the same number
const repo = scratch();
git(repo, 'init', '-q', '-b', 'main');
writeFileSync(join(repo, 'README.md'), '# Our wow\n');
writeFileSync(join(repo, 'AGENTS.md'), '# How we work\n');
writeFileSync(join(repo, 'WOW.md'), '---\nrepo: example/wow\nwow: example/wow-core\ncheck: "true"\n---\n');
writeFileSync(join(repo, 'own.md'), '# Ours\n');
commitAll(repo, 'feat(GH-1): Our own');
git(repo, 'tag', '1.0.0');
const ownFirst = commitOf(repo, 'HEAD');
const OWN = ['WOW.md', 'README.md', 'AGENTS.md'];

/** The pre-commit hook as lefthook runs it: given the staged files, which leave deletions out */
const guard = () => node(repo, '.wow/scripts/check.ts', ['--commit', ...git(repo, 'diff', '--cached', '--name-only', '--diff-filter=d').split('\n').filter(Boolean)]);
const check = () => node(repo, '.wow/scripts/check.ts');

/** The hop as adoption's wow-repository.md gives it: fetched into refs/core/ with no tags, merged without
 * committing, taken (the own paths as they were, the record written), and committed through the guard */
function hop(version: string, merge: string[] = [], own: string[] = []): string {
  git(repo, 'fetch', '-q', '--no-tags', core, `refs/tags/${version}:refs/core/${version}`);
  run(repo, 'git', ['merge', '-q', '--no-commit', '--no-ff', ...merge, `refs/core/${version}`]);
  const take = node(repo, '.wow/scripts/core.ts', ['take', version, ...own]);
  assert.equal(take.status, 0, take.err);
  const passed = guard();
  assert.equal(passed.status, 0, passed.err);
  git(repo, 'commit', '-qm', `Merge wow-core ${version}`);
  return take.out;
}

/** A hop on its own branch, and its PR merged into main by a merge commit, titled with the version */
function hopByPr(version: string, own: string[] = []): string {
  git(repo, 'switch', '-q', '-c', `take-${version}`, 'main');
  const said = hop(version, [], own);
  git(repo, 'switch', '-q', 'main');
  git(repo, 'merge', '-q', '--no-ff', '-m', `Merge pull request #9 from example/take-${version}\n\nGH-11: Take wow-core ${version}`, `take-${version}`);
  return said;
}

test('the first hop merges the tag, keeps the own files, records the core\'s commit, and the check passes', () => {
  hop('1.0.0', ['--allow-unrelated-histories'], OWN);
  assert.equal(readFileSync(join(repo, '.wow/core'), 'utf8'), `core 1.0.0 ${commitOf(core, '1.0.0')}\nown WOW.md\nown README.md\nown AGENTS.md\n`);
  assert.notEqual(commitOf(core, '1.0.0'), git(core, 'rev-parse', '1.0.0'), 'the tag is annotated: the record names its commit');
  assert.equal(readFileSync(join(repo, 'README.md'), 'utf8'), '# Our wow\n');
  assert.match(readFileSync(join(repo, 'WOW.md'), 'utf8'), /repo: example\/wow\n/);
  assert.equal(readFileSync(join(repo, 'notes/a.md'), 'utf8'), '# Note a\n');
  const passed = check();
  assert.equal(passed.status, 0, passed.out + passed.err);
});

test('the guard refuses a core path changed or deleted outside a hop, and lets the own paths through', () => {
  writeFileSync(join(repo, 'notes/a.md'), '# Changed here\n');
  git(repo, 'add', 'notes/a.md');
  git(repo, 'rm', '-q', 'notes/b.md');
  writeFileSync(join(repo, 'notes/ä.md'), '# Changed here\n');
  git(repo, 'add', 'notes/ä.md');
  const refused = guard();
  assert.equal(refused.status, 1);
  assert.match(refused.err, /✗ notes\/ä\.md is the core's/, 'a name git would quote, as it is');
  assert.match(refused.err, /✗ notes\/a\.md is the core's \(1\.0\.0\)/);
  assert.match(refused.err, /✗ notes\/b\.md is the core's/, 'a deletion, which the hook isn\'t given, refused too');
  git(repo, 'reset', '-q', '--hard');
  // Nor by removing the record with it
  git(repo, 'rm', '-q', '.wow/core');
  writeFileSync(join(repo, 'notes/a.md'), '# Changed here\n');
  git(repo, 'add', 'notes/a.md');
  assert.match(guard().err, /✗ \.wow\/core is removed/);
  git(repo, 'reset', '-q', '--hard');
  writeFileSync(join(repo, 'README.md'), '# Our wow, changed\n');
  writeFileSync(join(repo, 'own.md'), '# Ours, changed\n');
  git(repo, 'add', '-A');
  assert.equal(guard().status, 0);
  git(repo, 'commit', '-qm', 'docs(GH-2): Our own, changed');
});

test('the check fails on a core path changed past the guard, naming it', () => {
  writeFileSync(join(repo, 'notes/a.md'), '# Changed here\n');
  commitAll(repo, 'fix(GH-3): Past the guard');
  const failed = check();
  assert.equal(failed.status, 1);
  assert.match(failed.err, /✗ notes\/a\.md differs from the core's 1\.0\.0/);
  git(repo, 'reset', '-q', '--hard', 'HEAD~1');
});

test("a record whose commit isn't in the clone is refused with the command that fetches it", () => {
  writeFileSync(join(repo, '.wow/core'), `core 9.9.9 ${'f'.repeat(40)}\nown WOW.md\n`);
  git(repo, 'add', '.wow/core');
  const refused = guard();
  assert.equal(refused.status, 1);
  assert.match(refused.err, /isn't in this clone: .*git fetch --no-tags https:\/\/github\.com\/example\/wow-core\.git refs\/tags\/9\.9\.9:refs\/core\/9\.9\.9/);
  git(repo, 'reset', '-q', '--hard');
});

// The core's next version: a note changed, one deleted and one renamed, with what it asks of projects
const project = scratch();
test('a later tag arrives by the hop, deletions and renames with it, and a branch from before it merges main', () => {
  git(project, 'init', '-q');
  const synced = run(project, process.execPath, [join(repo, 'scripts/sync.ts'), project]);
  assert.equal(synced.status, 0, synced.err);
  assert.match(readFileSync(join(project, '.wow/version'), 'utf8'), new RegExp(`^sync \\w+\ncore 1\\.0\\.0 ${commitOf(core, '1.0.0')}\n`), 'the core\'s version reaches the project');

  writeFileSync(join(core, 'notes/a.md'), '# Note a, changed\n');
  rmSync(join(core, 'notes/b.md'));
  renameSync(join(core, 'notes/c.md'), join(core, 'notes/d.md'));
  commitAll(core, 'feat(GH-2): Notes renamed\n\nProjects: rename your notes (digib/wow-core#2)');
  git(core, 'tag', '-a', '1.1.0', '-m', 'Release 1.1.0');
  git(repo, 'switch', '-q', '-c', 'old', 'main');
  writeFileSync(join(repo, 'README.md'), '# Our wow, on an old branch\n');
  commitAll(repo, 'docs(GH-4): README on an old branch');

  // A clean merge commits without the pre-commit hook: the next commit is refused until the record says the version
  git(repo, 'switch', '-q', '-c', 'wrong', 'main');
  git(repo, 'fetch', '-q', '--no-tags', core, 'refs/tags/1.1.0:refs/core/1.1.0');
  git(repo, 'merge', '-q', '--no-edit', 'refs/core/1.1.0');
  writeFileSync(join(repo, 'own.md'), '# Ours, after a merge\n');
  git(repo, 'add', 'own.md');
  const refused = guard();
  assert.equal(refused.status, 1);
  assert.match(refused.err, /✗ notes\/a\.md is the core's \(1\.0\.0\)/);
  git(repo, 'reset', '-q', '--hard');

  hopByPr('1.1.0');
  assert.deepEqual(git(repo, 'ls-files', '-z', 'notes').split('\0').filter(Boolean), ['notes/a.md', 'notes/d.md', 'notes/ä.md']);
  assert.match(readFileSync(join(repo, '.wow/core'), 'utf8'), new RegExp(`^core 1\\.1\\.0 ${commitOf(core, '1.1.0')}\nown WOW\\.md\n`));
  assert.equal(check().status, 0);
  writeFileSync(join(repo, 'README.md'), '# Our wow, on main\n');
  commitAll(repo, 'docs(GH-5): README on main');

  // A branch cut before the hop takes main, a conflict on its own file finished by a commit
  git(repo, 'switch', '-q', 'old');
  run(repo, 'git', ['merge', '-q', 'main']);
  writeFileSync(join(repo, 'README.md'), '# Our wow, both\n');
  git(repo, 'add', 'README.md');
  const passed = guard();
  assert.equal(passed.status, 0, passed.err);
  git(repo, 'commit', '-q', '--no-edit');
  git(repo, 'switch', '-q', 'main');
});

const sync = (...args: string[]) => run(project, process.execPath, [join(repo, 'scripts/sync.ts'), project, ...args]);
test("the core's asks and versions reach a project synced before the hop", () => {
  const asks = sync('--asks');
  assert.equal(asks.status, 0, asks.err);
  assert.match(asks.out, /^- GH-11: Take wow-core 1\.1\.0 \(#9\), not released yet\n {2}- \[ \] rename your notes \(digib\/wow-core#2\)$/m);
  assert.match(sync('--check').out, /^core {6}1\.0\.0 → 1\.1\.0$/m);
});

test('a later hop keeps the own paths, adds one given, and leaves one removed here removed; the project names the versions between', () => {
  // The core changes AGENTS.md and README.md, and adds a file at a path the repository has as its own
  writeFileSync(join(core, 'AGENTS.md'), '# The core\'s agents, changed\n');
  writeFileSync(join(core, 'README.md'), '# The core, changed\n');
  writeFileSync(join(core, 'own.md'), '# The core\'s own.md\n');
  commitAll(core, 'feat(GH-3): More');
  git(core, 'tag', '-a', '1.2.0', '-m', 'Release 1.2.0');
  git(repo, 'rm', '-q', 'README.md');
  commitAll(repo, 'docs(GH-6): No README');

  const said = hopByPr('1.2.0', ['own.md']);
  assert.match(said, /^ {2}own\.md: the repository's own, as it was$/m);
  assert.match(readFileSync(join(repo, '.wow/core'), 'utf8'), /\nown WOW\.md\nown README\.md\nown AGENTS\.md\nown own\.md\n$/);
  assert.equal(readFileSync(join(repo, 'AGENTS.md'), 'utf8'), '# How we work\n');
  assert.equal(readFileSync(join(repo, 'own.md'), 'utf8'), '# Ours, changed\n');
  assert.equal(git(repo, 'ls-files', 'README.md'), '');
  assert.equal(check().status, 0);

  assert.match(sync('--check').out, /^core {6}1\.0\.0 → 1\.2\.0 \(taken between: 1\.1\.0\)$/m);
  assert.equal(sync().status, 0);
  assert.match(readFileSync(join(project, '.wow/version'), 'utf8'), new RegExp(`\ncore 1\\.2\\.0 ${commitOf(core, '1.2.0')}\n`));
});

test("the core's tags stay out of refs/tags, and the check names one that gets in", () => {
  const tags = () => git(repo, 'tag', '-l').split('\n').filter(Boolean);
  const commits = join(wow, '.wow/scripts/commits.ts');
  const versions = () => run(repo, process.execPath, ['--input-type=module', '-e', `import { lastTag, releasedIn } from '${commits}'; console.log(lastTag(), releasedIn('${ownFirst}'))`]).out.trim();
  assert.deepEqual(tags(), ['1.0.0']);
  assert.equal(commitOf(repo, '1.0.0'), ownFirst);
  assert.equal(versions(), '1.0.0 1.0.0');

  // The hop's fetch with --no-tags forgotten, of a version not taken yet: the core's tags follow, its 1.0.0 refused as a clobber
  git(core, 'commit', '-q', '--allow-empty', '-m', 'fix(GH-4): Later');
  git(core, 'tag', '-a', '1.3.0', '-m', 'Release 1.3.0');
  run(repo, 'git', ['fetch', '-q', core, 'refs/tags/1.3.0:refs/core/1.3.0']);
  assert.deepEqual(tags(), ['1.0.0', '1.1.0', '1.2.0', '1.3.0']);
  assert.equal(versions(), '1.3.0 1.0.0', 'what the check guards against: the next version counted from the core\'s');
  const failed = check();
  assert.equal(failed.status, 1);
  assert.match(failed.err, /✗ the core's tags in refs\/tags: 1\.1\.0, 1\.2\.0, 1\.3\.0;/);
  git(repo, 'tag', '-d', '1.1.0', '1.2.0', '1.3.0');
  assert.equal(check().status, 0);
});

test('a record of a version not merged into HEAD fails the check', () => {
  git(repo, 'switch', '-q', '-c', 'squashed', ownFirst);
  mkdirSync(join(repo, '.wow'), { recursive: true });
  writeFileSync(join(repo, '.wow/core'), `core 1.3.0 ${commitOf(core, '1.3.0')}\nown WOW.md\n`);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-qm', 'Take wow-core 1.1.0, squashed');
  const failed = check();
  assert.equal(failed.status, 1);
  assert.match(failed.err, /✗ the core's 1\.3\.0 \(\w+\) isn't merged into HEAD/);
  git(repo, 'switch', '-q', 'main');
});

test("a record the core's tag carries isn't read as the repository's own, whether the repository has one or not (digib/wow-core#4)", () => {
  const carrying = scratch();
  writeFileSync(join(carrying, 'a.md'), '# The core\'s a\n');
  mkdirSync(join(carrying, '.wow'));
  writeFileSync(join(carrying, '.wow/core'), `core 9.9.9 ${'0'.repeat(40)}\nown a.md\n`);
  git(carrying, 'init', '-q', '-b', 'main');
  commitAll(carrying, 'feat(GH-1): A core carrying a record');
  git(carrying, 'tag', '1.0.0');
  writeFileSync(join(carrying, 'a.md'), '# The core\'s a, changed\n');
  writeFileSync(join(carrying, '.wow/core'), `core 9.9.10 ${'0'.repeat(40)}\nown a.md\n`);
  commitAll(carrying, 'fix(GH-2): Changed');
  git(carrying, 'tag', '1.0.1');
  const taking = scratch();
  git(taking, 'init', '-q', '-b', 'main');
  writeFileSync(join(taking, 'WOW.md'), '---\nrepo: example/wow\n---\n');
  commitAll(taking, 'feat(GH-1): Our own');

  const hopTo = (version: string, own: string[], ...args: string[]) => {
    git(taking, 'fetch', '-q', '--no-tags', carrying, `refs/tags/${version}:refs/core/${version}`);
    run(taking, 'git', ['merge', '-q', '--no-commit', '--no-ff', ...args, `refs/core/${version}`]);
    const take = node(taking, '.wow/scripts/core.ts', ['take', version, ...own]);
    assert.equal(take.status, 0, take.err);
    git(taking, 'commit', '-qm', `Merge wow-core ${version}`);
  };
  // No record here: the merge brings the core's in, and take writes the repository's over it
  hopTo('1.0.0', ['WOW.md'], '--allow-unrelated-histories');
  assert.equal(readFileSync(join(taking, '.wow/core'), 'utf8'), `core 1.0.0 ${commitOf(carrying, '1.0.0')}\nown WOW.md\n`);
  assert.equal(readFileSync(join(taking, 'a.md'), 'utf8'), '# The core\'s a\n');
  // A record on both sides conflicts: HEAD's own paths are kept, given again or not, the core's ignored
  hopTo('1.0.1', []);
  assert.equal(readFileSync(join(taking, '.wow/core'), 'utf8'), `core 1.0.1 ${commitOf(carrying, '1.0.1')}\nown WOW.md\n`);
  assert.equal(readFileSync(join(taking, 'a.md'), 'utf8'), '# The core\'s a, changed\n');
});

test('what the check says arrives whole through a pipe, past its buffer, the last line too (digib/wow-core#10)', () => {
  // A core of 600 files with long names, recorded but neither merged nor present: one line for each, about 100 KB
  const many = scratch();
  mkdirSync(join(many, 'notes'));
  for (let i = 0; i < 600; i++) writeFileSync(join(many, `notes/a-note-with-a-long-name-so-that-each-line-the-check-says-is-long-${i}.md`), `# Note ${i}\n`);
  git(many, 'init', '-q', '-b', 'main');
  commitAll(many, 'feat(GH-1): Many notes');
  const taking = scratch();
  git(taking, 'init', '-q', '-b', 'main');
  writeFileSync(join(taking, 'WOW.md'), '---\nrepo: example/wow\ncheck: "true"\n---\n');
  git(taking, 'fetch', '-q', '--no-tags', many, 'main:refs/core/9.9.9');
  mkdirSync(join(taking, '.wow'));
  writeFileSync(join(taking, '.wow/core'), `core 9.9.9 ${commitOf(many, 'main')}\nown WOW.md\n`);
  commitAll(taking, 'feat(GH-1): Our own, the core recorded but not merged');
  const failed = node(taking, '.wow/scripts/check.ts');
  assert.equal(failed.status, 1);
  assert.ok(Buffer.byteLength(failed.err) > 65536, `${Buffer.byteLength(failed.err)} bytes: more than a pipe's buffer`);
  assert.equal(failed.err.match(/differs from the core's 9\.9\.9/g)?.length, 600);
  assert.match(failed.err, /✗ the core's 9\.9\.9 \(\w+\) isn't merged into HEAD: .*\n$/);
});
