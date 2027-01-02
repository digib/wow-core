// scripts/sync.ts into an empty project, from a copy of wow's working tree committed as it is (sync
// copies from a committed wow): every default arrives, `--check` then finds them current, the copies pass
// the same lint and parse, and the synced checks run there as a project runs them
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { before, test } from 'node:test';
import { size } from '../.agents/skills/documentation/check-skills.ts';
import { yamlErrors } from '../scripts/check-yaml.ts';
import { agentSettings, agentsOf, clashes, coAuthored, codingAgentsKnown, placesKnown, synced, technologies } from '../scripts/sync.ts';
import type { Adapter } from '../.wow/scripts/coding-agents.ts';
import { list, setting } from '../.wow/scripts/front-matter.ts';
import { copyTree, edit, fakeGh, filled, git, groupless, node, run, scratch, withoutCheck, wow } from './helpers.ts';

const clone = scratch();
type Sync = (project: string, ...args: string[]) => ReturnType<typeof run>;
const sync: Sync = (project, ...args) => run(project, process.execPath, [join(clone, 'scripts/sync.ts'), project, ...args]);
function emptyProject(): string {
  const p = scratch();
  git(p, 'init', '-q');
  return p;
}

before(() => {
  copyTree(wow, clone);
  // A source as the core is: a repository's record of the core it took is its own (digib/wow-core#4)
  rmSync(join(clone, '.wow/core'), { force: true });
  git(clone, 'init', '-q');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'check');
});

test('every default arrives, current, linted, parsed, and the synced checks run there', () => { arrives(); });

/** A first sync into an empty project: what arrives, and that it's current, lints, parses and runs there */
function arrives(): string {
  const p = emptyProject();
  const first = sync(p);
  assert.equal(first.status, 0, first.err);
  for (const f of ['.agents/skills/documentation/check-skills.ts', '.agents/skills/ux/check-stories.ts', '.agents/skills/accessibility/check-accessibility.ts', '.wow/scripts/front-matter.ts',
    '.wow/scripts/check-message.ts', '.github/workflows/version-tag.yml', 'WOW.md', 'lefthook.yml', 'docs/glossary.md', '.markdownlint-cli2.jsonc']) {
    assert.ok(existsSync(join(p, f)), `${f} not synced`);
  }
  const check = sync(p, '--check');
  assert.equal(check.status, 0, check.out);
  assert.doesNotMatch(check.out, /^(behind|edited)/m);

  // The config the sync started is the one that lints the copies
  const lint = run(p, join(wow, 'node_modules/.bin/markdownlint-cli2'), []);
  assert.equal(lint.status, 0, lint.out + lint.err);
  const yml = execFileSync('git', ['ls-files', '-o', '*.yml'], { cwd: p, encoding: 'utf8' }).split('\n').filter(Boolean).map((f) => join(p, f));
  assert.deepEqual(yamlErrors(yml), []);

  // The project's own synced copies, stamps included, run from its root
  const skills = run(p, process.execPath, ['.agents/skills/documentation/check-skills.ts']);
  assert.equal(skills.status, 0, skills.err);
  assert.equal(skills.err, '', "a project isn't warned about wow's skills");
  // Each copy measures as its source, so none crosses a limit its source doesn't (AC.32.1.2)
  for (const name of readdirSync(join(p, '.agents/skills'))) {
    const at = join('.agents/skills', name, 'SKILL.md');
    assert.deepEqual(size(readFileSync(join(p, at), 'utf8')), size(readFileSync(join(clone, at), 'utf8')), at);
  }
  const stories = run(p, process.execPath, ['.agents/skills/ux/check-stories.ts']);
  assert.equal(stories.status, 0, stories.err);
  assert.match(stories.out, /no stories to check/);
  firstStory(p);
  const record = run(p, process.execPath, ['.agents/skills/accessibility/check-accessibility.ts']);
  assert.equal(record.status, 1, 'no record yet: refused until the project starts it');
  assert.match(record.err, /no record: start it from \.agents\/skills\/accessibility\/record-template\.md/);
  const message = run(p, process.execPath, ['.wow/scripts/check-message.ts', 'commit', '-'], 'feat(GH-1): Add\n');
  assert.equal(message.status, 0, message.out);
  return p;
}

/** The Markdown blocks a template's reader copies, in order */
const blocks = (file: string) => [...readFileSync(file, 'utf8').matchAll(/^(`{3,})markdown\n([\s\S]*?)\n\1$/gm)].map((m) => `${m[2]}\n`);

/**
 * A first story in a synced project, as a person following ux alone writes it: the roles, a story
 * from story-template.md with one numbered criterion, a test tagged with it and a journey from
 * journey-template.md, changing only what the templates say a team replaces. check-stories.ts
 * passes, and fails once the tag is removed.
 */
function firstStory(p: string): void {
  const ux = join(p, '.agents/skills/ux');
  const docs = join(p, 'docs/user-stories');
  mkdirSync(docs, { recursive: true });
  mkdirSync(join(p, 'tests/e2e'), { recursive: true });
  const [story, index] = blocks(join(ux, 'story-template.md'));
  const [journey] = blocks(join(ux, 'journey-template.md'));
  assert.ok(story && index && journey, "the templates' blocks");

  // The story: its number, title and role; one criterion, ticked once its test tags it
  writeFileSync(join(docs, 'search.md'), story
    .replace(/\bN\b/g, '1').replace('Story title', 'Find an event by date')
    .replace(/\[role[^\]]*\]/, 'visitor, planning a weekend')
    .replace(/^- \[ \] .*\n/m, ''));
  // The index: the roles the product has, each on a journey's step, and the story's line
  writeFileSync(join(docs, 'README.md'), `# User stories\n\n${index
    .replace(/^- \*\*(?!A visitor).*\n/gm, '')
    .replace('N: Story title', '1: Find an event by date').replaceAll('area.md', 'search.md')
    .replace("[An event's week](journeys.md#an-events-week)", "[A weekend's search](journeys.md#a-weekends-search)")}`);
  // The journey: its own steps, the criteria they show and the test that walks it
  writeFileSync(join(docs, 'journeys.md'), `# Journeys\n\n${journey
    .replace(/^\| \[An event's week\]\(#an-events-week\) \|.*$/m, "| [A weekend's search](#a-weekends-search) | visitors | `search` |")
    .replace("## An event's week", "## A weekend's search").replace("### Try it: an event's week", "### Try it: a weekend's search")
    .replace(/^\| [0-9]+ \|.*\n/gm, '')
    .replace(/^(\| Step \|.*\n\|.*\n)/m, '$1| 1 | A visitor | Finds a concert on Saturday | `AC.1.1.1` |\n')
    .replace(/^\*\*Tests\*\*.*$/m, '**Tests** (end-to-end, walking it): `tests/e2e/search.spec.ts`')}`);
  const test = join(p, 'tests/e2e/search.spec.ts');
  writeFileSync(test, "/**\n * @userStory Story 1: Find an event by date\n * @covers AC.1.1.1\n */\ntest('lists the events on a date', () => {});\n");

  const lint = run(p, join(wow, 'node_modules/.bin/markdownlint-cli2'), ['docs/user-stories/*.md']);
  assert.equal(lint.status, 0, lint.out + lint.err);
  const passes = run(p, process.execPath, ['.agents/skills/ux/check-stories.ts']);
  assert.equal(passes.status, 0, passes.err);
  assert.match(passes.out, /agree: 1 stories/);
  edit(test, (text) => text.replace(' * @covers AC.1.1.1\n', ''));
  const fails = run(p, process.execPath, ['.agents/skills/ux/check-stories.ts']);
  assert.equal(fails.status, 1, 'accepted a ticked criterion no test tags');
  assert.match(fails.err, /AC\.1\.1\.1 is ticked, but no test's @covers tags it/);
}

test('a copy stamped before the stamp stopped naming a repository is still a synced one (digib/wow#139)', () => {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  // As every project's copies were stamped until digib/wow#139, from an older commit
  const copies = execFileSync('grep', ['-rl', 'Synced from wow@', '.agents', '.wow', '.github', '.lefthook'], { cwd: p, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.ok(copies.length > 20, `${copies.length} stamped copies`);
  for (const f of copies) edit(join(p, f), (text) => text.replace(/Synced from wow@[0-9a-f]+/, 'Synced from digib/wow@abc1234'));
  const check = sync(p, '--check');
  assert.equal(check.status, 0, check.out + check.err);
  assert.doesNotMatch(check.out, /^(behind|edited|new)/m);
  const again = sync(p);
  assert.equal(again.status, 0, again.err);
  assert.doesNotMatch(again.out + again.err, /^(behind|edited)/m);
});

test('no file a project gets or a release publishes names the repository it came from (digib/wow#139)', () => {
  // What the sync copies or starts from, the technologies' and places' skills, and what else a release publishes
  // (the coding agents' adapters, wow's scripts and hooks, what the lint, Node and pnpm read); the
  // licence aside (it names who holds the copyright), and the tests, whose made-up data names repositories
  const files = git(clone, 'ls-files', '--', '.agents/skills/', '.wow/', '.github/ISSUE_TEMPLATE/', '.github/pull_request_template.md',
    '.github/workflows/version-tag.yml', '.github/workflows/pr-body.yml', '.github/workflows/wow-check.yml', '.lefthook/', 'templates/', 'stack/', 'places/', 'coding-agents/',
    'scripts/', 'lefthook.yml', '.markdownlint-cli2.jsonc', '.gitignore', 'package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'tsconfig.json')
    .split('\n').filter((f) => !lstatSync(join(clone, f)).isSymbolicLink());
  assert.ok(files.length > 50 && files.includes('scripts/sync.ts') && files.includes('templates/WOW.md'), `${files.length} files`);
  // The owner wow is developed under, from its own settings, and the one repository the template
  // starts with: the public core, which may be under the same owner (digib/wow#421)
  const owner = setting('repo', '', join(wow, 'WOW.md')).split('/')[0];
  const start = setting('wow', '', join(clone, 'templates/WOW.md'));
  assert.match(owner, /^[\w.-]+$/);
  assert.match(start, /^[\w.-]+\/[\w.-]+$/);
  const named = new RegExp(`(?<![\\w-])${owner}(?![\\w-])|github\\.com/[\\w.-]+/wow(?![\\w-])|${start.replace('/', '\\/')}`, 'i');
  // An issue of wow's first repository or of the public core, written whole, is a reference to why, not
  // where a copy came from: a bare #n would read as an issue of whichever repository holds the file
  // (digib/wow#497). The core's is the literal one, so the citation holds in a fork or an organisation's
  // own wow repository, whatever its `repo:` (digib/wow-core#167)
  const reference = new RegExp(`(?<![\\w-])(?:${owner}/wow|digib/wow-core)#\\d+`, 'g');
  const names = (line: string) => named.test(line.replace(reference, ''));
  // A citation passes; a source, where a copy came from, fails (digib/wow-core#58)
  for (const citation of ['the reason is digib/wow-core#167', '(digib/wow-core#104, Decision 3)', 'as digib/wow#497 decided']) {
    assert.ok(!names(citation), `a citation passes: ${citation}`);
  }
  for (const source of ['gh issue list -R digib/wow-core', 'https://github.com/digib/wow-core/blob/main/README.md',
    'synced from digib/wow-core', 'see digib/wow-core#n', 'gh search issues --owner digib']) {
    assert.ok(names(source), `a source fails: ${source}`);
  }
  const found = files.flatMap((f) => readFileSync(join(clone, f), 'utf8').split('\n')
    .map((line, i) => (names(line) && !(f === 'templates/WOW.md' && line.startsWith('wow: ')) ? `${f}:${i + 1}: ${line.trim()}` : '')).filter(Boolean));
  assert.deepEqual(found, [], "wow's repository is WOW.md's `wow:`, never written into a file");
});

test("wow travels a chain, each repository's `wow:` naming the next one up: a project syncs from a copy with its own history, and companions read one hop (digib/wow#139)", () => {
  // A source, an organisation's own wow repository (the source's files in a repository with its own
  // history: how that hop is made is digib/wow#404's) and a project synced from that by sync.ts
  const named = (dir: string, repo: string, source: string) => edit(join(dir, 'WOW.md'), (text) => text.replace(/^repo: .*$/m, `repo: ${repo}`).replace(/^wow: \S+/m, `wow: ${source}`));
  const copyOf = (from: string) => {
    const dir = scratch();
    for (const f of git(from, 'ls-files').split('\n')) {
      mkdirSync(join(dir, f, '..'), { recursive: true });
      if (lstatSync(join(from, f)).isSymbolicLink()) symlinkSync(readlinkSync(join(from, f)), join(dir, f));
      else copyFileSync(join(from, f), join(dir, f));
    }
    git(dir, 'init', '-q');
    return dir;
  };
  const commit = (dir: string) => { git(dir, 'add', '-A'); git(dir, '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'feat(GH-1): Take wow'); };
  const source = copyOf(clone);
  named(source, 'first/wow', 'first/wow');
  commit(source);
  const organisation = copyOf(source);
  named(organisation, 'second/wow', 'first/wow');
  commit(organisation);
  assert.notEqual(git(organisation, 'rev-parse', 'HEAD'), git(source, 'rev-parse', 'HEAD'));

  const project = emptyProject();
  const from = (...args: string[]) => run(project, process.execPath, [join(organisation, 'scripts/sync.ts'), project, ...args]);
  const first = from();
  assert.equal(first.status, 0, first.err);
  named(project, 'second/events', 'second/wow');
  const check = from('--check');
  assert.equal(check.status, 0, check.out + check.err);
  assert.doesNotMatch(check.out, /^(behind|edited|new)/m);
  // Stamped with the commit of the repository it came from, which the source doesn't have, and no name
  const stamp = new RegExp(`^<!-- Synced from wow@${git(organisation, 'rev-parse', '--short', 'HEAD')} by `, 'm');
  assert.match(readFileSync(join(project, '.agents/skills/testing/SKILL.md'), 'utf8'), stamp);

  // Each one's companions link, and are read from, the next one up only
  const gh = fakeGh(() => `case "$*" in
  "issue list"*) echo '[{"number":7,"title":"Waits","body":"first/wow#1 and second/wow#2"}]' ;;
  "issue view "*) echo '{"state":"OPEN","stateReason":null}' ;;
esac
`);
  for (const [dir, up, n] of [[source, 'first/wow', 1], [organisation, 'first/wow', 1], [project, 'second/wow', 2]] as const) {
    gh.forget();
    const r = run(dir, process.execPath, ['.wow/scripts/companions.ts'], undefined, gh.env);
    assert.equal(r.status, 0, r.err);
    assert.equal(r.out, `#7 Waits\n  ${up}#${n}: open\n  → wait: a wow issue it links is still open\n`);
    assert.deepEqual(gh.calls().match(/-R \S+/g), [`-R ${up}`]);
  }
});

test("the gate arrives with its hooks, and runs there on the project's check, repository and template", () => {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  const settings = JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8'));
  const wows = JSON.parse(readFileSync(join(wow, 'coding-agents/claude-code/project/.claude/settings.json'), 'utf8'));
  assert.deepEqual(settings.hooks.PreToolUse, wows.hooks.PreToolUse);
  // Secret files out of an agent's reach, .env.example aside (digib/wow#188), and the commands printing a tool's token (digib/wow#195)
  assert.deepEqual(settings.permissions.deny, wows.permissions.deny);
  for (const rule of ['Read(.env)', 'Read(.env.*)', 'Read(!.env.example)', 'Read(*.pem)', 'Read(*.key)', 'Read(settings.local.*)', 'Edit(.env)']) {
    assert.ok(settings.permissions.deny.includes(rule), `${rule} not denied`);
  }
  // The commands that can't be undone or that change the account or its access (digib/wow#219)
  for (const rule of ['Bash(gh issue delete*)', 'Bash(gh release delete*)', 'Bash(gh repo delete*)', 'Bash(gh repo archive*)',
    'Bash(gh repo edit*--visibility*)', 'Bash(gh repo rename*)', 'Bash(gh api*-X DELETE*)', 'Bash(gh api*-XDELETE*)',
    'Bash(gh api*--method DELETE*)', 'Bash(gh api*--method=DELETE*)', 'Bash(gh api*rulesets*)', 'Bash(gh api graphql*delete*)',
    'Bash(gh api graphql*Ruleset*)', 'Bash(gh project delete*)', 'Bash(gh label delete*)', 'Bash(gh repo deploy-key add*)',
    'Bash(gh secret*)', 'Bash(gh auth refresh*)', 'Bash(gh auth login*)', 'Bash(gh ssh-key add*)']) {
    assert.ok(settings.permissions.deny.includes(rule), `${rule} not denied`);
  }
  // The token files in the home directory, read or edited by no file tool (digib/wow#197)
  for (const path of ['~/.aws/**', '~/.config/gh/**', '~/.config/gcloud/**', '~/.azure/**', '~/.ssh/**', '~/.git-credentials', '~/.netrc']) {
    for (const tool of ['Read', 'Edit']) assert.ok(settings.permissions.deny.includes(`${tool}(${path})`), `${tool}(${path}) not denied`);
  }
  // Claude Code's editor's session-suggestion tool: work for a later session goes on an issue (#137)
  // @covers AC.3.1.1
  assert.ok(settings.permissions.deny.includes('mcp__claude-vscode__suggestSession'), 'the session-suggestion tool not denied');
  // The sandbox isn't a default: it stays out of a project's settings (digib/wow#253)
  assert.equal(settings.sandbox, undefined);
  assert.ok(settings.permissions.deny.indexOf('Read(!.env.example)') > settings.permissions.deny.indexOf('Read(.env.*)'), 'a ! rule carves out only what comes before it');
  // Claude Code adds no line naming itself to a commit or a PR (digib/wow#198)
  assert.deepEqual(settings.attribution, { commit: '', pr: '' });
  assert.match(sync(p, '--check').out, /^current {3}\.claude\/settings\.json \(the gate's hooks, wow's deny rules, Claude Code's attribution, Claude Code's autoMemoryEnabled\)$/m);

  edit(join(p, 'WOW.md'), (text) => text.replace(/^repo: .*$/m, 'repo: example/events').replace(/^check: .*$/m, 'check: node -e "process.exit(Number(process.env.FAIL ?? 0))"'));
  const lefthook = readFileSync(join(p, 'lefthook.yml'), 'utf8');
  assert.match(lefthook, /"wow\.sh":\n\s+runner: sh\n\s+use_stdin: true/);
  assert.match(readFileSync(join(p, '.lefthook/pre-push/wow.sh'), 'utf8'), /^#!\/bin\/sh\n# Synced from wow@[0-9a-f]+[^\n]*\n[\s\S]*\nexec node \.wow\/scripts\/check\.ts --push\n$/);
  writeFileSync(join(p, 'pr.md'), filled(readFileSync(join(p, '.github/pull_request_template.md'), 'utf8')));
  git(p, 'add', '-A');
  git(p, 'commit', '-qm', 'feat(GH-1): Take wow');
  // gh knows only that the issue the body closes has no sub-issues (digib/wow-core#285)
  const bare = groupless();
  const gate = (command: string) => run(p, process.execPath, ['.wow/scripts/agent-gate.ts'], JSON.stringify({ tool_input: { command }, cwd: p }), bare.env);

  const before = gate('gh pr create --body-file pr.md');
  assert.equal(before.status, 2);
  assert.match(before.err, /^- node -e "process\.exit\(Number\(process\.env\.FAIL \?\? 0\)\)" hasn't passed on this branch's last commit/m);
  assert.equal(gate('gh pr create -R example/wow --body-file pr.md').status, 0, "wow's repository checked in a project");

  const failing = spawnSync(process.execPath, ['.wow/scripts/check.ts'], { cwd: p, encoding: 'utf8', env: { ...withoutCheck(), FAIL: '1' } });
  assert.equal(failing.status, 1, failing.stdout);
  assert.equal(gate('gh pr create --body-file pr.md').status, 2);

  const checked = run(p, process.execPath, ['.wow/scripts/check.ts']);
  assert.equal(checked.status, 0, checked.err);
  assert.match(checked.out, /^✓ Checked [0-9a-f]{7}$/m);
  const after = gate("gh pr create --title 'GH-1: Take wow' --body-file pr.md");
  assert.equal(after.status, 0, after.err);
  assert.match(run(p, process.execPath, ['.wow/scripts/check.ts']).out, /^✓ Checked already/m);

  const head = git(p, 'rev-parse', 'HEAD');
  const pushed = run(p, process.execPath, ['.wow/scripts/check.ts', '--push'], `refs/heads/GH-1 ${head} refs/heads/GH-1 ${'0'.repeat(40)}\n`);
  assert.equal(pushed.status, 0, pushed.err);
  writeFileSync(join(p, 'later.md'), '# Later\n');
  git(p, 'add', 'later.md');
  git(p, 'commit', '-qm', 'docs(GH-1): Add later');
  writeFileSync(join(p, 'later.md'), '# Later, not committed\n');
  const stale = run(p, process.execPath, ['.wow/scripts/check.ts', '--push'], `refs/heads/GH-1 ${git(p, 'rev-parse', 'HEAD')} refs/heads/GH-1 ${head}\n`);
  assert.equal(stale.status, 1);
  assert.match(stale.err, /hasn't passed on what's pushed: commit or stash what's left, node \.wow\/scripts\/check\.ts, then push/);
});

test("the gate's hooks are merged into the project's settings, its own kept; edited there, refused; skipped, left alone", () => {
  const p = emptyProject();
  mkdirSync(join(p, '.claude'));
  const own = {
    permissions: { allow: ['Bash(pnpm test)'], deny: ['Read(secrets/**)', 'Read(.env)', 'Read(!.env.test)'] },
    hooks: {
      PostToolUse: [{ matcher: 'Edit', hooks: [{ type: 'command', command: 'pnpm exec prettier --write' }] }],
      PreToolUse: [
        { matcher: 'Read', hooks: [{ type: 'command', command: 'node scripts/read-guard.ts' }] },
        { matcher: 'Bash', hooks: [{ type: 'command', command: 'node scripts/own-guard.ts' }, { type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/.wow/scripts/agent-gate.ts"' }] },
      ],
    },
  };
  writeFileSync(join(p, '.claude/settings.json'), JSON.stringify(own));
  assert.match(sync(p, '--check').out, /^edited {4}\.claude\/settings\.json/m, "a gate entry from before wow synced it is the project's");
  assert.equal(sync(p).status, 1, 'the project\'s own gate entry overwritten without --force');
  const first = sync(p, '--force');
  assert.equal(first.status, 0, first.err);
  assert.match(first.out, /^merged {4}\.claude\/settings\.json/m);
  const wowSettings = JSON.parse(readFileSync(join(wow, 'coding-agents/claude-code/project/.claude/settings.json'), 'utf8'));
  const wows = wowSettings.hooks.PreToolUse;
  const merged = JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8'));
  // wow's deny rules first, the project's own after them in their order, its ! exception last (digib/wow#188)
  assert.deepEqual(merged.permissions, { allow: own.permissions.allow, deny: [...wowSettings.permissions.deny, 'Read(secrets/**)', 'Read(!.env.test)'] });
  assert.deepEqual(merged.hooks.PostToolUse, own.hooks.PostToolUse);
  assert.deepEqual(merged.hooks.PreToolUse, [own.hooks.PreToolUse[0], ...wows, { matcher: 'Bash', hooks: [own.hooks.PreToolUse[1].hooks[0]] }]);
  assert.equal(sync(p, '--check').status, 0);
  const again = sync(p);
  assert.doesNotMatch(again.out, /^merged/m);
  assert.doesNotMatch(again.out, /^gone/m);

  edit(join(p, '.claude/settings.json'), (text) => text.replace('|| exit 2', '|| true'));
  assert.match(sync(p, '--check').out, /^edited {4}\.claude\/settings\.json/m);
  const refused = sync(p);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /^edited {4}\.claude\/settings\.json: the gate's hooks, wow's deny rules, its attribution or its settings changed in the project; add a rule in scripts\/gate\.local\.ts or a ! deny rule/m);
  edit(join(p, '.claude/settings.json'), (text) => text.replace('|| true', '|| exit 2'));
  assert.equal(sync(p, '--check').status, 0);

  // wow's attribution turned back on in the project is an edit, as a hook changed is
  edit(join(p, '.claude/settings.json'), (text) => text.replace('"commit": ""', '"commit": "Co-Authored-By: an agent"'));
  assert.match(sync(p, '--check').out, /^edited {4}\.claude\/settings\.json/m);
  edit(join(p, '.claude/settings.json'), (text) => text.replace('"commit": "Co-Authored-By: an agent"', '"commit": ""'));
  assert.equal(sync(p, '--check').status, 0);

  // One of wow's deny rules taken out in the project is an edit, as a hook changed is
  edit(join(p, '.claude/settings.json'), (text) => text.replace('"Read(*.pem)",', ''));
  assert.match(sync(p, '--check').out, /^edited {4}\.claude\/settings\.json/m);
  assert.equal(sync(p).status, 1);

  // wow changes its hooks: the project's are behind, and the sync updates them in place
  edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => text.replace('"Bash(LEFTHOOK*)"', '"Bash(LEFTHOOK_*)"'));
  git(clone, 'commit', '-qam', 'fix(GH-9): Narrow the hook');
  try {
    const q = emptyProject();
    sync(q);
    edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => text.replace('"Bash(LEFTHOOK_*)"', '"Bash(LEFTHOOK*)"'));
    git(clone, 'commit', '-qam', 'fix(GH-9): Widen it again');
    assert.match(sync(q, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    assert.equal(sync(q).status, 0);
    assert.deepEqual(JSON.parse(readFileSync(join(q, '.claude/settings.json'), 'utf8')).hooks.PreToolUse, wows);
  } finally {
    git(clone, 'checkout', '-q', 'HEAD~2', '--', 'coding-agents/claude-code/project/.claude/settings.json');
    git(clone, 'commit', '-q', '--allow-empty', '-am', 'Restore the hooks');
  }

  // A project synced before wow had deny rules, its own holding one of wow's: behind, not edited, and
  // brought up to date, its own kept after wow's
  const original = readFileSync(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), 'utf8');
  edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => JSON.stringify({ hooks: JSON.parse(text).hooks }, null, 2));
  git(clone, 'commit', '-qam', 'chore: Before the deny rules');
  try {
    const r = emptyProject();
    mkdirSync(join(r, '.claude'));
    writeFileSync(join(r, '.claude/settings.json'), JSON.stringify({ permissions: { deny: ['Read(secrets/**)', 'Read(.env)'] } }));
    assert.equal(sync(r).status, 0);
    writeFileSync(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), original);
    git(clone, 'commit', '-qam', 'feat(GH-9): The deny rules');
    assert.match(sync(r, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    const caught = sync(r);
    assert.equal(caught.status, 0, caught.err);
    const deny = () => JSON.parse(readFileSync(join(r, '.claude/settings.json'), 'utf8')).permissions.deny;
    assert.deepEqual(deny(), [...wowSettings.permissions.deny, 'Read(secrets/**)']);

    // A rule wow removes leaves the project too, which would otherwise keep it as its own
    edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => text.replace('"Read(auth.json)",', ''));
    git(clone, 'commit', '-qam', 'fix(GH-9): Drop a rule');
    assert.match(sync(r, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    assert.equal(sync(r).status, 0);
    assert.deepEqual(deny(), [...wowSettings.permissions.deny.filter((rule: string) => rule !== 'Read(auth.json)'), 'Read(secrets/**)']);
  } finally {
    writeFileSync(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), original);
    git(clone, 'commit', '-q', '--allow-empty', '-am', 'Restore the deny rules');
  }

  // A project synced before wow had its attribution, its own setting an attribution of the project's:
  // behind, not edited, and brought up to date with wow's keys, its other keys kept (digib/wow#198).
  // wow had no other settings then either (#152)
  edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => {
    const { attribution: _, autoMemoryEnabled: __, ...rest } = JSON.parse(text);
    return JSON.stringify(rest, null, 2);
  });
  git(clone, 'commit', '-qam', 'chore: Before the attribution');
  try {
    const s = emptyProject();
    assert.equal(sync(s).status, 0);
    const path = join(s, '.claude/settings.json');
    edit(path, (text) => JSON.stringify({ ...JSON.parse(text), attribution: { commit: 'Co-Authored-By: an agent', other: 'kept' } }, null, 2));
    assert.equal(sync(s, '--check').status, 0, "an attribution of the project's own, before wow had one, is the project's");
    writeFileSync(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), original);
    git(clone, 'commit', '-qam', 'feat(GH-9): The attribution');
    assert.match(sync(s, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    const caught = sync(s);
    assert.equal(caught.status, 0, caught.err);
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).attribution, { commit: '', other: 'kept', pr: '' });
    assert.equal(sync(s, '--check').status, 0);

    // A key wow removes leaves the project too
    edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => text.replace(/"attribution": \{ "commit": "[^"]*", "pr": "" \}/, '"attribution": { "commit": "" }'));
    git(clone, 'commit', '-qam', 'fix(GH-9): Drop a key');
    assert.match(sync(s, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    assert.equal(sync(s).status, 0);
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).attribution, { commit: '', other: 'kept' });

    // wow's attribution dropped altogether: behind, not current, and its last key leaves the project too
    edit(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), (text) => text.replace('"attribution": { "commit": "" },', ''));
    git(clone, 'commit', '-qam', 'fix(GH-9): Drop the attribution');
    assert.match(sync(s, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    assert.equal(sync(s).status, 0);
    assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).attribution, { other: 'kept' });
  } finally {
    writeFileSync(join(clone, 'coding-agents/claude-code/project/.claude/settings.json'), original);
    git(clone, 'commit', '-q', '--allow-empty', '-am', 'Restore the attribution');
  }

  // An attribution that isn't an object is an edit, not a crash, and --force replaces it
  const odd = emptyProject();
  assert.equal(sync(odd).status, 0);
  edit(join(odd, '.claude/settings.json'), (text) => JSON.stringify({ ...JSON.parse(text), attribution: 'off' }, null, 2));
  assert.match(sync(odd, '--check').out, /^edited {4}\.claude\/settings\.json/m);
  assert.equal(sync(odd, '--force').status, 0);
  assert.deepEqual(JSON.parse(readFileSync(join(odd, '.claude/settings.json'), 'utf8')).attribution, { commit: '', pr: '' });

  const skipped = emptyProject();
  writeFileSync(join(skipped, 'WOW.md'), '---\nskip: [.claude/settings.json]\n---\n');
  assert.equal(sync(skipped).status, 0);
  assert.ok(!existsSync(join(skipped, '.claude/settings.json')), 'settings written, though skipped');

  const broken = emptyProject();
  mkdirSync(join(broken, '.claude'));
  writeFileSync(join(broken, '.claude/settings.json'), '{ "hooks": ');
  const invalid = sync(broken);
  assert.equal(invalid.status, 1);
  assert.match(invalid.err, /^invalid {3}\.claude\/settings\.json: /m);
  assert.equal(readFileSync(join(broken, '.claude/settings.json'), 'utf8'), '{ "hooks": ');
});

test("wow's other settings, Claude Code's memory off among them, are merged as its attribution is: changed in the project, an edit; dropped by wow, removed; synced before them, behind (#152)", () => {
  const source = join(clone, 'coding-agents/claude-code/project/.claude/settings.json');
  const original = readFileSync(source, 'utf8');
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  const path = join(p, '.claude/settings.json');
  const settings = () => JSON.parse(readFileSync(path, 'utf8'));
  // Its memory neither loaded nor written: a fact the project needs goes to its records
  assert.equal(settings().autoMemoryEnabled, false);
  assert.ok(settings().permissions.deny.includes('Edit(~/.claude/projects/**/memory/**)'), 'a write to the memory not denied');
  assert.match(sync(p, '--check').out, /^current {3}\.claude\/settings\.json \(the gate's hooks, wow's deny rules, Claude Code's attribution, Claude Code's autoMemoryEnabled\)$/m);

  // A setting of the project's own stays; wow's turned back on there is an edit
  edit(path, (text) => JSON.stringify({ ...JSON.parse(text), model: 'example' }, null, 2));
  assert.equal(sync(p, '--check').status, 0);
  edit(path, (text) => text.replace('"autoMemoryEnabled": false', '"autoMemoryEnabled": true'));
  assert.match(sync(p, '--check').out, /^edited {4}\.claude\/settings\.json/m);
  assert.match(sync(p).err, /^edited {4}\.claude\/settings\.json: the gate's hooks, wow's deny rules, its attribution or its settings changed in the project/m);
  assert.equal(sync(p, '--force').status, 0);
  assert.equal(settings().autoMemoryEnabled, false);
  assert.equal(settings().model, 'example');

  // A project synced before wow had the setting, its own holding one: behind, not edited, then wow's
  edit(source, (text) => { const { autoMemoryEnabled: _, ...rest } = JSON.parse(text); return JSON.stringify(rest, null, 2); });
  git(clone, 'commit', '-qam', 'chore: Before the setting');
  try {
    const s = emptyProject();
    assert.equal(sync(s).status, 0);
    const at = join(s, '.claude/settings.json');
    assert.equal(JSON.parse(readFileSync(at, 'utf8')).autoMemoryEnabled, undefined);
    edit(at, (text) => JSON.stringify({ ...JSON.parse(text), autoMemoryEnabled: true, model: 'example' }, null, 2));
    assert.equal(sync(s, '--check').status, 0, "a setting of the project's own, before wow had it, is the project's");
    writeFileSync(source, original);
    git(clone, 'commit', '-qam', 'feat(GH-9): The setting');
    assert.match(sync(s, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    const caught = sync(s);
    assert.equal(caught.status, 0, caught.err);
    assert.equal(JSON.parse(readFileSync(at, 'utf8')).autoMemoryEnabled, false);
    assert.equal(JSON.parse(readFileSync(at, 'utf8')).model, 'example');
    assert.equal(sync(s, '--check').status, 0);

    // A setting wow drops leaves the project too, the project's own kept
    edit(source, (text) => { const { autoMemoryEnabled: _, ...rest } = JSON.parse(text); return JSON.stringify(rest, null, 2); });
    git(clone, 'commit', '-qam', 'fix(GH-9): Drop the setting');
    assert.match(sync(s, '--check').out, /^behind {4}\.claude\/settings\.json/m);
    assert.equal(sync(s).status, 0);
    assert.equal(JSON.parse(readFileSync(at, 'utf8')).autoMemoryEnabled, undefined);
    assert.equal(JSON.parse(readFileSync(at, 'utf8')).model, 'example');
    assert.equal(sync(s, '--check').status, 0);
  } finally {
    writeFileSync(source, original);
    git(clone, 'commit', '-q', '--allow-empty', '-am', 'Restore the setting');
  }
});

test("WOW.md's agents: the sync makes the agents' account co-author of Claude Code's commits; changed, behind; malformed, refused", () => {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  const attribution = () => JSON.parse(readFileSync(join(p, '.claude/settings.json'), 'utf8')).attribution;
  const agents = (line: string) => edit(join(p, 'WOW.md'), (text) => text.replace(/^#? ?agents: .*$/m, line));
  agents('agents: example-bot <123+example-bot@users.noreply.github.com>');
  assert.match(sync(p, '--check').out, /^behind {4}\.claude\/settings\.json/m);
  assert.equal(sync(p).status, 0);
  assert.deepEqual(attribution(), { commit: 'Co-authored-by: example-bot <123+example-bot@users.noreply.github.com>', pr: '' });
  assert.equal(sync(p, '--check').status, 0);
  // the hook lets the account's line through: it's no vendor's
  const message = join(p, 'message.txt');
  writeFileSync(message, `feat(GH-1): Add\n\n${attribution().commit}\n`);
  assert.equal(node(p, '.wow/scripts/check-message.ts', ['commit', message]).status, 0);

  agents('agents: other-bot <9+other-bot@users.noreply.github.com>');
  assert.match(sync(p, '--check').out, /^behind {4}\.claude\/settings\.json/m);
  assert.equal(sync(p).status, 0);
  assert.equal(attribution().commit, 'Co-authored-by: other-bot <9+other-bot@users.noreply.github.com>');
  agents('# agents: none yet');
  assert.equal(sync(p).status, 0);
  assert.equal(attribution().commit, '');

  agents('agents: example-bot');
  const refused = sync(p);
  assert.equal(refused.status, 2);
  assert.match(refused.err, /WOW\.md's agents: "example-bot" isn't <login> <address>/);
  agents('agents: acme-copilot <1+acme-copilot@users.noreply.github.com>');
  const vendor = sync(p);
  assert.equal(vendor.status, 2);
  assert.match(vendor.err, /names an agent's vendor/);
});

test("wow's own settings are Claude Code's adapter's, its commits co-authored by its agents' account as its WOW.md names it (digib/wow#402)", () => {
  const settings = JSON.parse(readFileSync(join(wow, '.claude/settings.json'), 'utf8'));
  const adapters = JSON.parse(readFileSync(join(wow, 'coding-agents/claude-code/project/.claude/settings.json'), 'utf8'));
  assert.deepEqual(settings, { ...adapters, attribution: coAuthored(adapters.attribution, agentsOf(wow)) });
  assert.deepEqual(coAuthored(settings.attribution, agentsOf(wow)), settings.attribution);
  assert.deepEqual(coAuthored({ commit: 'x', pr: '' }, ''), { commit: '', pr: '' });
  assert.equal(coAuthored({ pr: '' }, 'a <a@example.test>')?.commit, undefined);
});

test("--check shows what wow merged since the sync, each Projects: footer under its change", () => {
  const p = emptyProject();
  sync(p);
  git(clone, 'commit', '-q', '--allow-empty', '-m', 'docs(GH-9): Explain', '-m', 'Projects: run scripts/setup-github.ts again.');
  const { out } = sync(p, '--check');
  assert.ok(out.includes('- docs(GH-9): Explain\n  - **Projects:** run scripts/setup-github.ts again.'), out);
});

test("--asks prints only what wow asks since the sync, a wrapped footer whole, as tasks under each PR and its version, or as JSON, and changes nothing", () => {
  const p = emptyProject();
  sync(p);
  const lock = readFileSync(join(p, '.wow/version'), 'utf8');
  const nothing = sync(p, '--asks');
  assert.equal(nothing.status, 0, nothing.err);
  assert.match(nothing.out, /^Nothing asked since the last sync \([0-9a-f]+\)\.$/m);
  assert.equal(sync(p, '--asks', '--json').out, '[]\n');

  const pr = (n: number, title: string, ...commits: string[]) => {
    git(clone, 'switch', '-q', '-c', `GH-${n}`);
    for (const c of commits) git(clone, 'commit', '-q', '--allow-empty', '-m', c);
    git(clone, 'switch', '-q', '-');
    git(clone, 'merge', '-q', '--no-ff', `GH-${n}`, '-m', `Merge pull request #${n} from org/GH-${n}`, '-m', title);
    git(clone, 'branch', '-qD', `GH-${n}`);
  };
  pr(41, 'GH-41: Search by date', 'feat(GH-41): Add a date filter\n\nProjects: name the date\nfield in WOW.md.\nCo-Authored-By: A Person <a@example.test>',
    'test(GH-41): Cover it\n\nProjects: run scripts/setup-github.ts again.');
  git(clone, 'tag', '90.1.0');
  git(clone, 'tag', '90.2.0');
  pr(42, 'GH-42: Mend the map', 'fix(GH-42): Centre the map');
  git(clone, 'commit', '-q', '--allow-empty', '-m', 'GH-43: Squashed docs (#43)', '-m', '* docs(GH-43): Explain\n\nProjects: weigh the\nnew skill.\n* docs(GH-43): Mention it');
  writeFileSync(join(clone, 'uncommitted.md'), '# Not committed\n');
  try {
    const asks = sync(p, '--asks');
    assert.equal(asks.status, 0, asks.err);
    assert.equal(asks.out, [
      '- GH-41: Search by date (#41), 90.1.0',
      '  - [ ] name the date field in WOW.md.',
      '  - [ ] run scripts/setup-github.ts again.',
      '- GH-43: Squashed docs (#43), not released yet',
      '  - [ ] weigh the new skill.',
      '',
    ].join('\n'));
    const json = sync(p, '--asks', '--json');
    assert.equal(json.status, 0, json.err);
    assert.deepEqual(JSON.parse(json.out), [
      { pr: 41, title: 'GH-41: Search by date', version: '90.1.0', ask: 'name the date field in WOW.md.' },
      { pr: 41, title: 'GH-41: Search by date', version: '90.1.0', ask: 'run scripts/setup-github.ts again.' },
      { pr: 43, title: 'GH-43: Squashed docs', version: null, ask: 'weigh the new skill.' },
    ]);
    assert.equal(readFileSync(join(p, '.wow/version'), 'utf8'), lock, '--asks changed .wow/version');
    assert.equal(git(p, 'status', '--porcelain', '--untracked-files=all').split('\n').filter((l) => !/\.wow\/version|^\?\? /.test(l)).length, 0);

    writeFileSync(join(p, '.wow/version'), lock.replace(/^sync [0-9a-f]+/, 'sync 0123456'));
    const unknown = sync(p, '--asks');
    assert.equal(unknown.status, 1, unknown.out);
    assert.match(unknown.err, /^The last sync was from wow@0123456, which this clone doesn't have: pull, then run again/m);
    assert.equal(unknown.out, '');
  } finally {
    rmSync(join(clone, 'uncommitted.md'));
    git(clone, 'tag', '-d', '90.1.0', '90.2.0');
  }
});

test('--check shows a skill wow added since the sync as new, to weigh, and a file added to a taken one as behind', () => {
  const p = emptyProject();
  sync(p);
  mkdirSync(join(clone, '.agents/skills/later'));
  writeFileSync(join(clone, '.agents/skills/later/SKILL.md'), '---\nname: later\ndescription: Added after the sync.\n---\n\n# Later\n');
  writeFileSync(join(clone, '.agents/skills/testing/later.md'), '# Later\n');
  // wow's scripts are taken as a whole, as a skill is: a script added later isn't a decision (digib/wow#202)
  writeFileSync(join(clone, '.wow/scripts/later.ts'), 'export {};\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'feat(GH-9): Add a skill');
  try {
    const check = sync(p, '--check');
    assert.equal(check.status, 1, check.out);
    assert.match(check.out, /^new {7}\.agents\/skills\/later\/SKILL\.md$/m);
    assert.match(check.out, /^behind {4}\.agents\/skills\/testing\/later\.md$/m);
    assert.match(check.out, /^behind {4}\.wow\/scripts\/later\.ts$/m);
    assert.match(check.out, /^New in wow, not taken yet: later\. /m);
  } finally {
    git(clone, 'rm', '-rq', '.agents/skills/later', '.agents/skills/testing/later.md', '.wow/scripts/later.ts');
    git(clone, 'commit', '-qm', 'Remove the skill');
  }
});

test("a renamed skill's folder is taken where the old one was, a skip of the old name still holds, and the old files are named as gone", () => {
  // Each rename whose skill this repository ships: one it doesn't publish yet has no folder to take
  const renamed = Object.fromEntries(Object.entries({ 'core-principles': 'principles', 'ticket-session': 'session', 'weekly-cycle': 'sprint', adopting: 'adoption',
    'dependency-upgrades': 'upgrades', 'data-ownership': 'ownership' }).filter(([, now]) => existsSync(join(clone, '.agents/skills', now))));
  const taken = Object.entries(renamed).filter(([, now]) => now !== 'sprint');
  assert.ok(taken.length >= 4, `${taken.length} renamed skills to check`);
  // A project synced before the renames: the skills' folders and .wow/version under their old names
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  let recorded = readFileSync(lock, 'utf8');
  for (const [old, now] of Object.entries(renamed)) {
    renameSync(join(p, '.agents/skills', now), join(p, '.agents/skills', old));
    recorded = recorded.replaceAll(`  .agents/skills/${now}/`, `  .agents/skills/${old}/`);
  }
  writeFileSync(lock, recorded);
  // weekly-cycle, renamed twice (week, then sprint), skipped by its first name, its folder never synced
  rmSync(join(p, '.agents/skills/weekly-cycle'), { recursive: true });
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .agents/skills/weekly-cycle/   # no weeks here\n---\n');

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.doesNotMatch(check.out, /^(new|edited) /m);
  assert.doesNotMatch(check.out, /^New in wow/m);
  for (const [, now] of taken) assert.match(check.out, new RegExp(`^behind {4}\\.agents/skills/${now}/SKILL\\.md$`, 'm'));
  assert.match(check.out, /^skipped {3}\.agents\/skills\/sprint\/SKILL\.md \(WOW\.md\)$/m);
  for (const [old] of taken) assert.match(check.out, new RegExp(`^gone {6}\\.agents/skills/${old}/SKILL\\.md: wow no longer ships it`, 'm'));

  const first = sync(p);
  assert.equal(first.status, 0, first.err);
  for (const [, now] of taken) assert.ok(existsSync(join(p, '.agents/skills', now, 'SKILL.md')), `${now} not synced`);
  assert.ok(!existsSync(join(p, '.agents/skills/sprint')), 'sprint synced, though skipped by its first name');
  assert.match(first.out, /^gone {6}\.agents\/skills\/adopting\/agents-account\.md: /m);
  // Named again by every later sync while it's there, not only the first
  const again = sync(p);
  assert.equal(again.status, 0, again.err);
  assert.match(again.out, /^gone {6}\.agents\/skills\/ticket-session\/SKILL\.md: /m);
  assert.doesNotMatch(again.out, /^copied/m);
  // Removed as the sync says, the project is current
  for (const [old] of taken) rmSync(join(p, '.agents/skills', old), { recursive: true });
  const after = sync(p, '--check');
  assert.equal(after.status, 0, after.out);
  assert.doesNotMatch(after.out, /^gone/m);
});

test("the week's skill and form, synced before digib/wow#439, are taken as the sprint's, and a skip of either old path still holds", () => {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  renameSync(join(p, '.agents/skills/sprint'), join(p, '.agents/skills/week'));
  renameSync(join(p, '.github/ISSUE_TEMPLATE/sprint.yml'), join(p, '.github/ISSUE_TEMPLATE/week.yml'));
  writeFileSync(lock, readFileSync(lock, 'utf8').replaceAll('  .agents/skills/sprint/', '  .agents/skills/week/')
    .replace('  .github/ISSUE_TEMPLATE/sprint.yml', '  .github/ISSUE_TEMPLATE/week.yml'));

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.doesNotMatch(check.out, /^(new|edited) /m);
  assert.match(check.out, /^behind {4}\.agents\/skills\/sprint\/SKILL\.md$/m);
  assert.match(check.out, /^behind {4}\.github\/ISSUE_TEMPLATE\/sprint\.yml$/m);
  assert.match(check.out, /^gone {6}\.agents\/skills\/week\/SKILL\.md: wow no longer ships it/m);
  assert.match(check.out, /^gone {6}\.github\/ISSUE_TEMPLATE\/week\.yml: wow no longer ships it/m);

  // Skipped by the old paths: neither the skill nor the form comes back under the new ones
  const q = emptyProject();
  writeFileSync(join(q, 'WOW.md'), '---\nskip:\n  - .agents/skills/week/\n  - .github/ISSUE_TEMPLATE/week.yml\n---\n');
  const skipped = sync(q);
  assert.equal(skipped.status, 0, skipped.err);
  for (const gone of ['.agents/skills/sprint', '.github/ISSUE_TEMPLATE/sprint.yml']) assert.ok(!existsSync(join(q, gone)), `${gone} synced, though skipped by its old path`);
});

test('iteration.ts, synced before the script was named for the sprint (digib/wow-core#134), is taken as sprint.ts, its old copy named as gone', () => {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  renameSync(join(p, '.wow/scripts/sprint.ts'), join(p, '.wow/scripts/iteration.ts'));
  writeFileSync(lock, readFileSync(lock, 'utf8').replace('  .wow/scripts/sprint.ts', '  .wow/scripts/iteration.ts'));

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.doesNotMatch(check.out, /^(new|edited) /m);
  assert.match(check.out, /^behind {4}\.wow\/scripts\/sprint\.ts$/m);
  assert.match(check.out, /^gone {6}\.wow\/scripts\/iteration\.ts: wow no longer ships it/m);
  // No other synced script is carried with it
  assert.equal(check.out.match(/^(behind|gone) /gm)?.length, 2, check.out);
});

test('git-workflow, synced before it split (digib/wow#428), is checked as git, issues new, to weigh; a skip of it keeps both out', () => {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  // As it was: one folder, project.md beside it, no issues skill
  renameSync(join(p, '.agents/skills/git'), join(p, '.agents/skills/git-workflow'));
  renameSync(join(p, '.agents/skills/issues/project.md'), join(p, '.agents/skills/git-workflow/project.md'));
  rmSync(join(p, '.agents/skills/issues'), { recursive: true });
  rmSync(join(p, '.agents/skills/git-workflow/agents.md'));
  writeFileSync(lock, readFileSync(lock, 'utf8').split('\n').filter((l) => !/  \.agents\/skills\/(issues\/(?!project\.md$)|git\/agents\.md$)/.test(l)).join('\n')
    .replaceAll('  .agents/skills/git/', '  .agents/skills/git-workflow/').replace('  .agents/skills/issues/project.md', '  .agents/skills/git-workflow/project.md'));

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.match(check.out, /^behind {4}\.agents\/skills\/git\/SKILL\.md$/m);
  assert.doesNotMatch(check.out, /^new {7}\.agents\/skills\/git\//m);
  assert.match(check.out, /^new {7}\.agents\/skills\/issues\/SKILL\.md$/m);
  assert.match(check.out, /^new {7}\.agents\/skills\/issues\/project\.md$/m);
  for (const file of ['SKILL', 'project', 'versions']) assert.match(check.out, new RegExp(`^gone {6}\\.agents/skills/git-workflow/${file}\\.md: wow no longer ships it`, 'm'));

  // Skipped by its old name (a team on another tracker), neither half comes in
  const q = emptyProject();
  writeFileSync(join(q, 'WOW.md'), '---\nskip:\n  - .agents/skills/git-workflow/\n---\n');
  const skipped = sync(q);
  assert.equal(skipped.status, 0, skipped.err);
  for (const half of ['git', 'issues']) {
    assert.match(skipped.out, new RegExp(`^skipped {3}\\.agents/skills/${half}/SKILL\\.md \\(WOW\\.md\\)$`, 'm'));
    assert.ok(!existsSync(join(q, '.agents/skills', half)), `${half} synced, though git-workflow is skipped`);
  }
});

/** A project synced before `now` was renamed from `old`: its folder and its records under the old name */
function syncedBefore(old: string, now: string): string {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  renameSync(join(p, '.agents/skills', now), join(p, '.agents/skills', old));
  writeFileSync(lock, readFileSync(lock, 'utf8').replaceAll(`  .agents/skills/${now}/`, `  .agents/skills/${old}/`));
  return p;
}
/** A recorded copy's hash, as .wow/version holds it: the file without its stamp */
const hashOf = (path: string) => execFileSync('sh', ['-c', `grep -v 'Synced from wow@' "${path}" | shasum -a 256 | cut -d' ' -f1`], { encoding: 'utf8' }).trim();

// @covers AC.21.1.1
// @covers AC.21.1.5
test('an edited copy at a path wow moved is named edited, never gone, and a plain sync exits 1 until it is resolved (#256)', () => {
  const p = syncedBefore('adopting', 'adoption');
  const old = join(p, '.agents/skills/adopting/SKILL.md');
  writeFileSync(old, `${readFileSync(old, 'utf8')}\nA project's line.\n`);
  const edited = /^edited {4}\.agents\/skills\/adopting\/SKILL\.md: changed in the project, and wow has it at \.agents\/skills\/adoption\/SKILL\.md now; move the change to WOW\.md's differences or a lesson for wow/m;

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.match(check.out, edited);
  assert.doesNotMatch(check.out, /^gone {6}\.agents\/skills\/adopting\/SKILL\.md/m);
  // A copy as the sync wrote it is gone, as before
  assert.match(check.out, /^gone {6}\.agents\/skills\/adopting\/agents-account\.md: wow no longer ships it/m);

  for (const round of ['first', 'again']) {
    const plain = sync(p);
    assert.equal(plain.status, 1, `${round}: ${plain.out}`);
    assert.match(plain.err, edited, round);
    assert.doesNotMatch(plain.out, /^gone {6}\.agents\/skills\/adopting\/SKILL\.md/m);
  }
  assert.ok(existsSync(join(p, '.agents/skills/adoption/SKILL.md')), 'the skill at its new path not copied');
  assert.match(readFileSync(old, 'utf8'), /A project's line\./, 'the edited copy changed');

  const forced = sync(p, '--force');
  assert.equal(forced.status, 0, forced.err);
  assert.match(forced.err, edited);
  assert.match(readFileSync(old, 'utf8'), /A project's line\./, 'the edited copy changed by --force');

  // The project keeps its own and skips wow's at its new path: named, and the sync passes
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .agents/skills/adoption/\n---\n');
  const skipped = sync(p);
  assert.equal(skipped.status, 0, skipped.err);
  assert.match(skipped.out, /^edited {4}\.agents\/skills\/adopting\/SKILL\.md: changed in the project, and wow has it at \.agents\/skills\/adoption\/SKILL\.md now; kept by WOW\.md's skip, the project's own from now on$/m);
  // Its own from then on: no longer recorded, so a commit changing it isn't refused as a copy's, and it isn't named again
  assert.doesNotMatch(readFileSync(join(p, '.wow/version'), 'utf8'), /adopting\/SKILL\.md/);
  const later = sync(p);
  assert.equal(later.status, 0, later.err);
  assert.doesNotMatch(later.out + later.err, /adopting\/SKILL\.md/);
});

// @covers AC.21.1.2
test('an edited copy in a folder wow split names both halves (#256)', () => {
  const p = syncedBefore('git-workflow', 'git');
  const old = join(p, '.agents/skills/git-workflow/SKILL.md');
  writeFileSync(old, `${readFileSync(old, 'utf8')}\nA project's line.\n`);
  const check = sync(p, '--check');
  assert.match(check.out, /^edited {4}\.agents\/skills\/git-workflow\/SKILL\.md: changed in the project, and wow has it at \.agents\/skills\/git\/ and \.agents\/skills\/issues\/ now; /m);
  assert.doesNotMatch(check.out, /^gone {6}\.agents\/skills\/git-workflow\/SKILL\.md/m);
});

// @covers AC.21.1.3
// @covers AC.21.1.5
test("a project's own file at a path wow moved is named own, and wow's renamed skill is held as its decision (#256)", () => {
  const p = syncedBefore('adopting', 'adoption');
  const lock = join(p, '.wow/version');
  const old = join(p, '.agents/skills/adopting/SKILL.md');
  // As a sync leaves a file that was there before wow: refused, recorded with no hash. wow's other files beside it were copied
  writeFileSync(old, "# The project's own\n");
  writeFileSync(lock, readFileSync(lock, 'utf8').replace(/^\S+ {2}\.agents\/skills\/adopting\/SKILL\.md$/m, '  .agents/skills/adopting/SKILL.md'));
  // A script of its own beside wow's old ones never holds wow's scripts back
  mkdirSync(join(p, '.github/scripts'), { recursive: true });
  writeFileSync(join(p, '.github/scripts/mine.ts'), 'export {};\n');
  writeFileSync(lock, `${readFileSync(lock, 'utf8')}  .github/scripts/mine.ts\n`);
  const own = /^own {7}\.agents\/skills\/adopting\/SKILL\.md: the project's own, where wow had the skill it has at \.agents\/skills\/adoption\/ now, which is held back: list \.agents\/skills\/adoption\/ under skip in WOW\.md to keep its own, or rename or remove its own to take wow's/m;

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.match(check.out, own);
  assert.doesNotMatch(check.out, /^gone {6}\.agents\/skills\/adopting\/SKILL\.md/m);
  assert.match(check.out, /^new {7}\.agents\/skills\/adoption\/SKILL\.md$/m);
  assert.match(check.out, /^New in wow, not taken yet: adoption\. /m);
  assert.doesNotMatch(check.out, /^new {7}\.wow\/scripts\//m);
  assert.match(check.out, /^own {7}\.github\/scripts\/mine\.ts: the project's own; kept/m);

  for (const round of ['first', 'again']) {
    const plain = sync(p);
    assert.equal(plain.status, 1, `${round}: ${plain.out}`);
    assert.match(plain.err, own, round);
    assert.ok(!existsSync(join(p, '.agents/skills/adoption')), `${round}: wow's renamed skill copied beside the project's own`);
  }
  assert.equal(readFileSync(old, 'utf8'), "# The project's own\n");

  // Skipped: the project keeps its own, and the sync passes
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .agents/skills/adoption/\n---\n');
  const skipped = sync(p);
  assert.equal(skipped.status, 0, skipped.err);
  assert.ok(!existsSync(join(p, '.agents/skills/adoption')));
  assert.doesNotMatch(skipped.out + skipped.err, /^gone {6}\.agents\/skills\/adopting\/SKILL\.md/m);

  // Its own renamed instead, wow's is taken
  const q = syncedBefore('adopting', 'adoption');
  const qLock = join(q, '.wow/version');
  writeFileSync(join(q, '.agents/skills/adopting/SKILL.md'), "# The project's own\n");
  writeFileSync(qLock, readFileSync(qLock, 'utf8').replace(/^\S+ {2}\.agents\/skills\/adopting\/SKILL\.md$/m, '  .agents/skills/adopting/SKILL.md'));
  assert.equal(sync(q).status, 1);
  renameSync(join(q, '.agents/skills/adopting'), join(q, '.agents/skills/our-adopting'));
  const taken = sync(q);
  assert.equal(taken.status, 0, taken.err);
  assert.ok(existsSync(join(q, '.agents/skills/adoption/SKILL.md')), "wow's skill not taken once the project's own was renamed");
});

// @covers AC.21.1.3
test("a project's own file skipped by its own path holds nothing back, and the sync passes at once (#256)", () => {
  const p = syncedBefore('adopting', 'adoption');
  const lock = join(p, '.wow/version');
  writeFileSync(join(p, '.agents/skills/adopting/SKILL.md'), "# The project's own\n");
  writeFileSync(lock, readFileSync(lock, 'utf8').replace(/^\S+ {2}\.agents\/skills\/adopting\/SKILL\.md$/m, '  .agents/skills/adopting/SKILL.md'));
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .agents/skills/adopting/SKILL.md\n---\n');
  const plain = sync(p);
  assert.equal(plain.status, 0, plain.err + plain.out);
  assert.match(plain.out, /^own {7}\.agents\/skills\/adopting\/SKILL\.md: the project's own; kept$/m);
});

// @covers AC.21.1.4
test("a record carried to a path wow doesn't ship never makes the project's own file there a copy (#256)", () => {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  // An old script's record, its copy removed; the project's own script where wow's scripts moved to
  writeFileSync(lock, `${readFileSync(lock, 'utf8')}abc  .github/scripts/mine.ts\n`);
  writeFileSync(join(p, '.wow/scripts/mine.ts'), 'export {};\n');
  const plain = sync(p);
  assert.equal(plain.status, 0, plain.err);
  assert.doesNotMatch(plain.out + plain.err, /mine\.ts/);
  assert.doesNotMatch(readFileSync(lock, 'utf8'), /\.wow\/scripts\/mine\.ts/);

  // An edited old script wow dropped on the way is no longer shipped, and wow's scripts are never offered to skip
  const q = emptyProject();
  sync(q);
  mkdirSync(join(q, '.github/scripts'), { recursive: true });
  writeFileSync(join(q, '.github/scripts/next-version.sh'), '#!/usr/bin/env bash\n');
  writeFileSync(join(q, '.wow/version'), `${readFileSync(join(q, '.wow/version'), 'utf8')}${hashOf(join(q, '.github/scripts/next-version.sh'))}  .github/scripts/next-version.sh\n`);
  writeFileSync(join(q, '.github/scripts/next-version.sh'), '#!/usr/bin/env bash\necho changed\n');
  const edited = sync(q);
  assert.equal(edited.status, 1, edited.out);
  assert.match(edited.err, /^edited {4}\.github\/scripts\/next-version\.sh: changed in the project, and wow no longer ships it; /m);
  assert.doesNotMatch(edited.err, /\.wow\/scripts\/ under skip/);
});

// @covers AC.21.1.3
test("a project's own skill in a folder wow split holds both halves (#256)", () => {
  const p = emptyProject();
  mkdirSync(join(p, '.agents/skills/git-workflow'), { recursive: true });
  writeFileSync(join(p, '.agents/skills/git-workflow/SKILL.md'), "# The project's own\n");
  mkdirSync(join(p, '.wow'), { recursive: true });
  writeFileSync(join(p, '.wow/version'), '  .agents/skills/git-workflow/SKILL.md\n');
  const plain = sync(p);
  assert.equal(plain.status, 1, plain.out);
  assert.match(plain.err, /^own {7}\.agents\/skills\/git-workflow\/SKILL\.md: .* \.agents\/skills\/git\/ and \.agents\/skills\/issues\/ now, which are held back: /m);
  for (const half of ['git', 'issues']) assert.ok(!existsSync(join(p, '.agents/skills', half)), `${half} copied beside the project's own`);
  assert.ok(existsSync(join(p, '.agents/skills/testing/SKILL.md')), 'the other skills not synced');

  // One half skipped, the line names only the other, still held
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .agents/skills/git/\n---\n');
  const half = sync(p);
  assert.equal(half.status, 1, half.out);
  assert.match(half.err, /^own {7}\.agents\/skills\/git-workflow\/SKILL\.md: .* it has at \.agents\/skills\/issues\/ now, which is held back: list \.agents\/skills\/issues\/ under skip/m);
  assert.ok(!existsSync(join(p, '.agents/skills/issues')), 'issues copied, though held');
  // --force takes wow's beside its own
  const forced = sync(p, '--force');
  assert.equal(forced.status, 0, forced.err);
  assert.ok(existsSync(join(p, '.agents/skills/issues/SKILL.md')), 'issues not taken by --force');
  assert.equal(readFileSync(join(p, '.agents/skills/git-workflow/SKILL.md'), 'utf8'), "# The project's own\n");
});

// @covers AC.21.1.4
// @covers AC.21.1.5
test('a file wow no longer ships at all is compared too: edited named edited at every sync, its own named own (#256)', () => {
  const p = emptyProject();
  sync(p);
  const lock = join(p, '.wow/version');
  const file = '.wow/scripts/next-version.sh';
  writeFileSync(join(p, file), '#!/usr/bin/env bash\n');
  writeFileSync(lock, `${readFileSync(lock, 'utf8')}${hashOf(join(p, file))}  ${file}\n`);
  writeFileSync(join(p, file), '#!/usr/bin/env bash\necho changed\n');
  const edited = /^edited {4}\.wow\/scripts\/next-version\.sh: changed in the project, and wow no longer ships it; /m;
  assert.match(sync(p, '--check').out, edited);
  for (const round of ['first', 'again']) {
    const plain = sync(p);
    assert.equal(plain.status, 1, `${round}: ${plain.out}`);
    assert.match(plain.err, edited, round);
  }
  // Skipped, it's the project's to keep
  writeFileSync(join(p, 'WOW.md'), `---\nskip:\n  - ${file}\n---\n`);
  const skipped = sync(p);
  assert.equal(skipped.status, 0, skipped.err);
  assert.match(skipped.out, /^edited {4}\.wow\/scripts\/next-version\.sh: changed in the project, and wow no longer ships it; kept by WOW\.md's skip/m);
  assert.doesNotMatch(sync(p).out, /next-version\.sh/);

  // A folder where a file was recorded is no copy, and stops nothing
  const d = emptyProject();
  sync(d);
  mkdirSync(join(d, '.wow/scripts/old.ts'));
  writeFileSync(join(d, '.wow/version'), `${readFileSync(join(d, '.wow/version'), 'utf8')}abc  .wow/scripts/old.ts\n`);
  const folder = sync(d);
  assert.equal(folder.status, 0, folder.err);

  // The project's own, never a copy
  const q = emptyProject();
  sync(q);
  writeFileSync(join(q, file), '#!/usr/bin/env bash\n');
  writeFileSync(join(q, '.wow/version'), `${readFileSync(join(q, '.wow/version'), 'utf8')}  ${file}\n`);
  const own = sync(q);
  assert.equal(own.status, 0, own.err);
  assert.match(own.out, /^own {7}\.wow\/scripts\/next-version\.sh: the project's own; kept/m);
  assert.doesNotMatch(own.out, /^gone {6}\.wow\/scripts\/next-version\.sh/m);
});

test("WOW.md's skip, in block and flow style: a skipped skill's files and a skipped file stay out", () => {
  for (const list of ['skip:\n  - .agents/skills/ux/   # no users but its team\n  - .github/pull_request_template.md',
    'skip: [.agents/skills/ux/, .github/pull_request_template.md]']) {
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), `---\n${list}\n---\n`);
    sync(p);
    const check = sync(p, '--check');
    assert.equal(check.status, 0, check.out);
    for (const gone of ['.agents/skills/ux', '.github/pull_request_template.md']) assert.ok(!existsSync(join(p, gone)), `${gone} synced, though skipped (${list})`);
    assert.ok(existsSync(join(p, '.agents/skills/design/SKILL.md')), 'design not synced beside the skipped ux');
  }
});

test("WOW.md's ci: the check's workflow synced where it's on or unset; off, left out as a skipped file; anything else refused (digib/wow#505)", () => {
  const workflow = '.github/workflows/wow-check.yml';
  for (const ci of ['', 'ci: on   # the default']) {
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), `---\n${ci}\n---\n`);
    const done = sync(p);
    assert.equal(done.status, 0, done.err);
    assert.ok(existsSync(join(p, workflow)), `${workflow} not synced (${ci || 'ci unset'})`);
  }
  const off = emptyProject();
  writeFileSync(join(off, 'WOW.md'), '---\nci: off   # its own workflow, with a database\n---\n');
  const skipped = sync(off);
  assert.equal(skipped.status, 0, skipped.err);
  assert.match(skipped.out, /^skipped {3}\.github\/workflows\/wow-check\.yml \(WOW\.md's ci: off\)$/m);
  assert.ok(!existsSync(join(off, workflow)), `${workflow} synced, though ci is off`);
  assert.ok(existsSync(join(off, '.github/workflows/pr-body.yml')), "the PR body's workflow left out with the check's");
  const check = sync(off, '--check');
  assert.equal(check.status, 0, check.out);
  // Synced while it was on, then turned off: the copy left there is named, for the project to remove
  const was = emptyProject();
  writeFileSync(join(was, 'WOW.md'), '---\nci: on\n---\n');
  assert.equal(sync(was).status, 0);
  writeFileSync(join(was, 'WOW.md'), '---\nci: off\n---\n');
  assert.match(sync(was).out, /^skipped {3}\.github\/workflows\/wow-check\.yml \(WOW\.md's ci: off\): still there from an earlier sync; remove it from the project, and `wow check` from the default branch's ruleset$/m);
  const wrong = emptyProject();
  writeFileSync(join(wrong, 'WOW.md'), '---\nci: sometimes\n---\n');
  const refused = sync(wrong);
  assert.equal(refused.status, 2, refused.out);
  assert.match(refused.err, /^WOW\.md's ci "sometimes": on, or off with why/);
  assert.ok(!existsSync(join(wrong, '.agents')), 'copied, though ci was refused');
});

/** The source synced from, with the upgrades skill or without it, whichever this repository ships, and as
 * it was again after: wow-core doesn't ship it yet (digib/wow#421, #504) */
function upgradesShipped(shipped: boolean, body: () => void): void {
  const dir = join(clone, '.agents/skills/upgrades');
  const changed = existsSync(dir) !== shipped;
  if (changed && shipped) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), '---\nname: upgrades\ndescription: Made up for a test.\n---\n');
    git(clone, 'add', '.agents/skills/upgrades');
  } else if (changed) git(clone, 'rm', '-rq', '.agents/skills/upgrades');
  if (changed) git(clone, 'commit', '-qm', shipped ? 'Add upgrades' : 'Remove upgrades');
  try {
    body();
  } finally {
    if (changed) git(clone, 'reset', '-q', '--hard', 'HEAD~1');
  }
}

test('upgrades skipped, by its name or its old one, where the project has a package manifest is refused before anything is copied; with none, skipped', () => upgradesShipped(true, () => {
  for (const [manifest, skip, entry, mode] of [
    ['package.json', 'skip:\n  - .agents/skills/upgrades/   # few dependencies', '.agents/skills/upgrades/', ''],
    ['build.gradle.kts', 'skip: [.agents/skills/upgrades/SKILL.md]', '.agents/skills/upgrades/SKILL.md', ''],
    // Written before digib/wow#447 renamed it: still refused, and named as the project wrote it
    ['composer.json', 'skip: [.agents/skills/dependency-upgrades/]', '.agents/skills/dependency-upgrades/', ''],
    ['go.mod', 'skip: [.agents/skills/]', '.agents/skills/', '--check'],
  ]) {
    const p = emptyProject();
    writeFileSync(join(p, manifest), '\n');
    writeFileSync(join(p, 'WOW.md'), `---\n${skip}\n---\n`);
    const refused = sync(p, ...(mode ? [mode] : []));
    assert.equal(refused.status, 2, refused.out);
    assert.ok(refused.err.startsWith(`WOW.md's skip: ${entry} skips .agents/skills/upgrades/, which every project with code takes, and this one has ${manifest}: `), refused.err);
    assert.ok(!existsSync(join(p, '.agents')), `copied, though the skip was refused (${manifest})`);
  }
  const p = emptyProject();
  writeFileSync(join(p, 'WOW.md'), '---\nskip: [.agents/skills/upgrades/]\n---\n');
  const docs = sync(p);
  assert.equal(docs.status, 0, docs.err);
  assert.ok(!existsSync(join(p, '.agents/skills/upgrades')), 'synced, though skipped with no package manifest');
}));

test("upgrades skipped where the source doesn't ship it, as wow-core doesn't yet, is no refusal (digib/wow#421)", () => upgradesShipped(false, () => {
  const p = emptyProject();
  writeFileSync(join(p, 'package.json'), '{}\n');
  writeFileSync(join(p, 'WOW.md'), '---\nskip: [.agents/skills/upgrades/]\n---\n');
  const synced = sync(p);
  assert.equal(synced.status, 0, synced.err);
  assert.ok(existsSync(join(p, '.agents/skills/session/SKILL.md')), 'nothing synced');
}));

/** A made-up skill in the clone's stack/, committed */
function stackSkill(technology: string, name: string, ...more: string[]): void {
  mkdirSync(join(clone, 'stack', technology, name), { recursive: true });
  writeFileSync(join(clone, 'stack', technology, name, 'SKILL.md'), `---\nname: ${name}\ndescription: The made-up ${technology}'s ${name}.\n---\n\n# ${name}\n${more.map((file) => `\nRead [${file}](${file}) when it's needed.\n`).join('')}`);
  for (const file of more) writeFileSync(join(clone, 'stack', technology, name, file), `# ${file}\n`);
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', `feat(GH-9): Add ${name}`);
}
function removeStack(): void {
  git(clone, 'rm', '-rq', 'stack');
  git(clone, 'commit', '-qm', 'Remove the stack');
}

test("WOW.md's stack: each technology's skills arrive beside wow's, skipped and checked as theirs; none without it", () => {
  stackSkill('web', 'web-pages', 'routes.md');
  stackSkill('web', 'web-forms');
  stackSkill('db', 'db-migrations');
  stackSkill('cache', 'cache-keys');
  writeFileSync(join(clone, 'stack/web/README.md'), '# Web\n\nIts skills assume db.\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', "docs(GH-9): Say what web's skills assume");
  try {
    const none = emptyProject();
    sync(none);
    assert.ok(!existsSync(join(none, '.agents/skills/web-pages')), 'a technology synced without stack:');

    for (const list of ['stack: [web, db]', 'stack:\n  - web\n  - db']) {
      const p = emptyProject();
      writeFileSync(join(p, 'WOW.md'), `---\n${list}\nskip:\n  - .agents/skills/web-forms/\n---\n`);
      const first = sync(p);
      assert.equal(first.status, 0, first.err);
      const skill = readFileSync(join(p, '.agents/skills/web-pages/SKILL.md'), 'utf8');
      assert.match(skill, /^---\nname: web-pages\n[^]*---\n\n<!-- Synced from wow@/);
      for (const f of ['web-pages/routes.md', 'db-migrations/SKILL.md', 'testing/SKILL.md']) assert.ok(existsSync(join(p, '.agents/skills', f)), `${f} not synced (${list})`);
      for (const gone of ['web-forms', 'cache-keys', 'README.md']) assert.ok(!existsSync(join(p, '.agents/skills', gone)), `${gone} synced (${list})`);
      assert.equal(sync(p, '--check').status, 0);
      const lint = run(p, join(wow, 'node_modules/.bin/markdownlint-cli2'), []);
      assert.equal(lint.status, 0, lint.out + lint.err);
      const skills = run(p, process.execPath, ['.agents/skills/documentation/check-skills.ts']);
      assert.equal(skills.status, 0, skills.err);
    }

    // A technology's skill added later is new there, to weigh, as wow's are
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), '---\nstack: [db]\n---\n');
    sync(p);
    stackSkill('db', 'db-backups');
    const check = sync(p, '--check');
    assert.equal(check.status, 1, check.out);
    assert.match(check.out, /^new {7}\.agents\/skills\/db-backups\/SKILL\.md$/m);
    assert.match(check.out, /^New in wow, not taken yet: db-backups\. /m);
  } finally {
    removeStack();
  }
});

test("a technology with only its README.md is taken, the README named to weigh when first listed and again when wow changes it", () => {
  mkdirSync(join(clone, 'stack/cms'), { recursive: true });
  writeFileSync(join(clone, 'stack/cms/README.md'), '# CMS\n\n## From elsewhere\n\nIts community\'s pack.\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', "docs(GH-9): Point to the cms's pack");
  try {
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), '---\nstack: [cms]\n---\n');
    const first = sync(p);
    assert.equal(first.status, 0, first.err);
    assert.match(first.out, /^new {7}stack\/cms\/README\.md$/m);
    assert.match(first.out, /^To weigh, in wow: stack\/cms\/README\.md\. /m);
    assert.ok(!existsSync(join(p, 'stack')), 'the README copied into the project');
    const check = sync(p, '--check');
    assert.equal(check.status, 0, check.out);
    assert.match(check.out, /^current {3}stack\/cms\/README\.md$/m);
    assert.doesNotMatch(check.out, /^To weigh/m);

    writeFileSync(join(clone, 'stack/cms/README.md'), '# CMS\n\n## From elsewhere\n\nIts community\'s pack, a later commit.\n');
    git(clone, 'commit', '-qam', "docs(GH-9): Pin the cms's pack later");
    const later = sync(p, '--check');
    assert.equal(later.status, 1, later.out);
    assert.match(later.out, /^behind {4}stack\/cms\/README\.md$/m);
    assert.match(later.out, /^To weigh, in wow: stack\/cms\/README\.md\. /m);
  } finally {
    removeStack();
  }
});

test("a technology wow lacks, or a skill named as wow's or another technology's, is refused before anything is copied", () => {
  stackSkill('web', 'testing');
  stackSkill('web', 'web-pages');
  stackSkill('db', 'web-pages');
  try {
    for (const [stack, refusal] of [
      ['[db, none-such, ../scripts]', /^WOW\.md's stack: wow has no none-such, \.\.\/scripts \(stack\/: db, web\)$/m],
      ['[web]', /^stack\/web\/testing\/ has the name of wow's skill testing: /m],
      ['[web, db]', /^stack\/db\/web-pages\/ has the name of stack\/web\/web-pages\/: /m],
    ] as const) {
      const p = emptyProject();
      writeFileSync(join(p, 'WOW.md'), `---\nstack: ${stack}\n---\n`);
      const refused = sync(p);
      assert.equal(refused.status, 2, refused.out);
      assert.match(refused.err, refusal);
      assert.ok(!existsSync(join(p, '.agents')), `copied, though ${stack} was refused`);
    }
  } finally {
    removeStack();
  }
});

/** The clone with made-up places' skills committed for `body`, and as it was again after (its own
 * places/ stays: the core ships eu and ee) */
function withPlaceSkills(skills: [string, string][], body: () => void): void {
  const was = git(clone, 'rev-parse', 'HEAD');
  for (const [place, name] of skills) {
    mkdirSync(join(clone, 'places', place, name), { recursive: true });
    writeFileSync(join(clone, 'places', place, name, 'SKILL.md'), `---\nname: ${name}\ndescription: The made-up ${place}'s ${name}.\n---\n\n# ${name}\n`);
  }
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'feat(GH-9): Add the places\' skills');
  try {
    body();
  } finally {
    git(clone, 'reset', '-q', '--hard', was);
    git(clone, 'clean', '-qfd', 'places');
  }
}

test("WOW.md's places: each place's skills arrive beside wow's, its README.md named to weigh; none without it (#88)", () => withPlaceSkills([['eu', 'eu-legal'], ['ee', 'ee-legal'], ['fi', 'fi-legal']], () => {
  const none = emptyProject();
  sync(none);
  assert.ok(!existsSync(join(none, '.agents/skills/eu-legal')), 'a place synced without places:');

  for (const list of ['places: [eu, ee]', 'places:\n  - eu\n  - ee', 'places: [eu, ee, ee]']) {
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), `---\n${list}\n---\n`);
    const first = sync(p);
    assert.equal(first.status, 0, first.err);
    for (const f of ['eu-legal/SKILL.md', 'ee-legal/SKILL.md']) assert.ok(existsSync(join(p, '.agents/skills', f)), `${f} not synced (${list})`);
    assert.ok(!existsSync(join(p, '.agents/skills/fi-legal')), `a place not listed synced (${list})`);
    assert.ok(!existsSync(join(p, 'places')), 'a README copied into the project');
    assert.match(first.out, /^To weigh, in wow: places\/eu\/README\.md, places\/ee\/README\.md\. /m);
    const check = sync(p, '--check');
    assert.equal(check.status, 0, check.out);
    assert.match(check.out, /^current {3}places\/ee\/README\.md$/m);
  }

  // A place's skill added later is new there, to weigh, as wow's are
  const p = emptyProject();
  writeFileSync(join(p, 'WOW.md'), '---\nplaces: [fi]\n---\n');
  sync(p);
  mkdirSync(join(clone, 'places/fi/fi-registers'), { recursive: true });
  writeFileSync(join(clone, 'places/fi/fi-registers/SKILL.md'), '---\nname: fi-registers\ndescription: Made up.\n---\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'feat(GH-9): Add fi-registers');
  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.match(check.out, /^New in wow, not taken yet: fi-registers\. /m);
}));

test("a place wow lacks, or a place's skill named as wow's, a technology's or another place's, is refused before anything is copied (#88)", () => {
  stackSkill('web', 'web-pages');
  try {
    withPlaceSkills([['eu', 'eu-legal'], ['ee', 'eu-legal'], ['fi', 'testing'], ['lv', 'web-pages']], () => {
      for (const [settings, refusal] of [
        ['places: [eu, xx, ../stack]', /^WOW\.md's places: wow has no xx, \.\.\/stack \(places\/: ee, eu, fi, lv\)$/m],
        ['places: [fi]', /^places\/fi\/testing\/ has the name of wow's skill testing: /m],
        ['places: [eu, ee]', /^places\/ee\/eu-legal\/ has the name of places\/eu\/eu-legal\/: /m],
        ['stack: [web]\nplaces: [lv]', /^places\/lv\/web-pages\/ has the name of stack\/web\/web-pages\/: /m],
      ] as const) {
        const p = emptyProject();
        writeFileSync(join(p, 'WOW.md'), `---\n${settings}\n---\n`);
        const refused = sync(p);
        assert.equal(refused.status, 2, refused.out);
        assert.match(refused.err, refusal);
        assert.ok(!existsSync(join(p, '.agents')), `copied, though ${settings} was refused`);
      }
    });
  } finally {
    removeStack();
  }
});

test("the places the core ships, eu and ee, sync into an empty project, which lints and checks there (#88)", () => {
  for (const place of ['eu', 'ee']) assert.ok(placesKnown().includes(place), place);
  const p = emptyProject();
  writeFileSync(join(p, 'WOW.md'), '---\nplaces: [eu, ee]\n---\n');
  const first = sync(p);
  assert.equal(first.status, 0, first.err);
  assert.equal(sync(p, '--check').status, 0);
  const lint = run(p, join(wow, 'node_modules/.bin/markdownlint-cli2'), []);
  assert.equal(lint.status, 0, lint.out + lint.err);
  const skills = run(p, process.execPath, ['.agents/skills/documentation/check-skills.ts']);
  assert.equal(skills.status, 0, skills.err);
});

test('every synced script has a package.json naming "type": "module" above it, synced with it', () => {
  // Node reads a .ts by the nearest package.json; the project's own may name no type, or commonjs (digib/wow#202)
  const files = synced(technologies());
  const missing = [...files.keys()].filter((f) => f.endsWith('.ts')).filter((f) => {
    for (let dir = dirname(f); dir !== '.'; dir = dirname(dir)) {
      const from = files.get(`${dir}/package.json`);
      if (from) return JSON.parse(readFileSync(join(wow, from), 'utf8')).type !== 'module';
    }
    return true;
  });
  assert.deepEqual(missing, []);
});

test("wow's technologies and places name their skills apart from wow's and from each other's", () => {
  assert.deepEqual(clashes(technologies(), placesKnown()), []);
});

test("the markdownlint config sync starts says what wow's own lints with", () => {
  const settings = (file: string) => JSON.parse(readFileSync(join(wow, file), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(settings('templates/markdownlint-cli2.jsonc'), settings('.markdownlint-cli2.jsonc'));
});

test("the project's own files are started once, and a later sync leaves them as the project wrote them", () => {
  const p = emptyProject();
  sync(p);
  writeFileSync(join(p, 'docs/glossary.md'), '# Glossary\n\nThe project\'s own.\n');
  writeFileSync(join(p, '.markdownlint-cli2.jsonc'), '{ "config": { "default": true } }\n');
  const again = sync(p);
  assert.equal(again.status, 0, again.err);
  assert.doesNotMatch(again.out, /^started/m);
  assert.equal(readFileSync(join(p, 'docs/glossary.md'), 'utf8'), '# Glossary\n\nThe project\'s own.\n');
  assert.equal(readFileSync(join(p, '.markdownlint-cli2.jsonc'), 'utf8'), '{ "config": { "default": true } }\n');
});

test('an edited copy is refused, a file wow no longer ships is named, and .wow/version hashes as before', () => {
  const p = emptyProject();
  sync(p);
  const skill = join(p, '.agents/skills/testing/SKILL.md');
  writeFileSync(skill, `${readFileSync(skill, 'utf8')}\nA project's line.\n`);
  const refused = sync(p);
  assert.equal(refused.status, 1);
  assert.match(refused.err, /^edited {4}\.agents\/skills\/testing\/SKILL\.md: changed in the project/m);

  // A file a sync brought before and wow no longer ships (the bash scripts this replaced)
  const lock = join(p, '.wow/version');
  writeFileSync(join(p, '.wow/scripts/next-version.sh'), '#!/usr/bin/env bash\n');
  writeFileSync(lock, `${readFileSync(lock, 'utf8')}${hashOf(join(p, '.wow/scripts/next-version.sh'))}  .wow/scripts/next-version.sh\n`);
  assert.match(sync(p, '--check').out, /^gone {6}\.wow\/scripts\/next-version\.sh: wow no longer ships it/m);

  // The hash of a copy without its stamp, as `grep -v | shasum -a 256` made it for .wow-version
  const file = '.agents/skills/design/SKILL.md';
  const before = execFileSync('sh', ['-c', `grep -v 'Synced from wow@' "${join(p, file)}" | shasum -a 256 | cut -d' ' -f1`], { encoding: 'utf8' }).trim();
  const recorded = readFileSync(lock, 'utf8').split('\n').find((l) => l.endsWith(`  ${file}`))?.split(/\s+/)[0];
  assert.equal(recorded, before);
});

test("the first sync commits through the hooks it starts, with only what `adoption`'s checklist installs", firstCommit);

function firstCommit(): void {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  // What the checklist (3. Sync) says to install before the first commit, run as written, from the
  // store where it can (the network on a cold one)
  const skill = readFileSync(join(clone, '.agents/skills/adoption/SKILL.md'), 'utf8');
  const [from, to] = [skill.indexOf('## 3. Sync'), skill.indexOf('## 4. ')];
  assert.ok(from >= 0 && to > from, "`adoption`'s sections 3 and 4 not found");
  const installs = [...skill.slice(from, to).matchAll(/`pnpm add -D ([^`]+)`/g)].map((m) => m[1].split(' '));
  assert.ok(installs.length > 0, "`adoption`'s checklist names no pnpm add -D");

  // lefthook as each person installs it (6. The team), on a PATH with no node_modules/.bin: pnpm run
  // check puts wow's there, whose markdownlint-cli2 pnpm exec would find
  const bin = join(scratch(), 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'lefthook'), `#!/bin/sh\nexec "${join(wow, 'node_modules/.bin/lefthook')}" "$@"\n`, { mode: 0o755 });
  const env = { PATH: [bin, ...(process.env.PATH ?? '').split(delimiter).filter((d) => !d.includes('node_modules'))].join(delimiter) };

  // The project's own package.json and .gitignore, as any project has them
  writeFileSync(join(p, 'package.json'), '{ "name": "project", "private": true }\n');
  writeFileSync(join(p, '.gitignore'), 'node_modules/\n');
  for (const packages of installs) {
    const add = run(p, 'pnpm', ['add', '-D', '--prefer-offline', ...packages], undefined, env);
    assert.equal(add.status, 0, add.out + add.err);
  }
  const install = run(p, 'lefthook', ['install'], undefined, env);
  assert.equal(install.status, 0, install.out + install.err);

  git(p, 'switch', '-qc', 'GH-1-take-wow');
  git(p, 'add', '-A');
  const commit = run(p, 'git', ['-c', 'user.name=check', '-c', 'user.email=check@example.test', 'commit', '-qm', 'chore(GH-1): Take wow'], undefined, env);
  assert.equal(commit.status, 0, commit.out + commit.err);
  for (const job of ['markdown', 'synced']) assert.match(commit.out + commit.err, new RegExp(`✓ ${job}`), `pre-commit's ${job} didn't run`);
  // Quietly, though HEAD is unborn (digib/wow#352) and the project's package.json names no "type" (digib/wow#202)
  assert.doesNotMatch(commit.out + commit.err, /fatal:|MODULE_TYPELESS_PACKAGE_JSON/);
  assert.equal(git(p, 'status', '--porcelain'), '');
}

test("the pre-push hook refuses a push to main from any branch, and lets a branch's through", () => {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  edit(join(p, 'WOW.md'), (text) => text.replace(/^check: .*$/m, 'check: node -e ""'));
  git(p, 'switch', '-qc', 'GH-1-take-wow');
  git(p, 'add', '-A');
  git(p, 'commit', '-qm', 'chore(GH-1): Take wow');
  const remote = scratch();
  git(remote, 'init', '-q', '--bare');
  git(p, 'remote', 'add', 'origin', remote);

  // lefthook as a person installs it, found on the PATH by the hooks it writes
  const bin = join(scratch(), 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'lefthook'), `#!/bin/sh\nexec "${join(wow, 'node_modules/.bin/lefthook')}" "$@"\n`, { mode: 0o755 });
  const env = { PATH: `${bin}${delimiter}${process.env.PATH}` };
  assert.equal(run(p, 'lefthook', ['install'], undefined, env).status, 0);
  assert.equal(run(p, process.execPath, ['.wow/scripts/check.ts']).status, 0);
  const push = (...args: string[]) => run(p, 'git', ['push', '-q', 'origin', ...args], undefined, env);

  const branch = push('-u', 'GH-1-take-wow');
  assert.equal(branch.status, 0, branch.out + branch.err);
  // The branch already on the remote: a push changing no files, which lefthook skips a command for
  const main = push('HEAD:main');
  assert.notEqual(main.status, 0, 'a push to main from a branch got through');
  assert.match(main.out + main.err, /Push a branch and open a PR; main takes PRs only\./);
  assert.throws(() => git(remote, 'rev-parse', '--verify', '-q', 'refs/heads/main'), 'main was pushed');

  // The script ships executable: lefthook makes it so when it runs it, which would leave the tree
  // changed and every later push refused as not checked
  assert.equal(git(p, 'status', '--porcelain'), '');
  writeFileSync(join(p, 'later.md'), '# Later\n');
  git(p, 'add', 'later.md');
  // The pre-commit's lint isn't installed here; only the push is under test
  git(p, 'commit', '-qnm', 'docs(GH-1): Add later');
  assert.equal(run(p, process.execPath, ['.wow/scripts/check.ts']).status, 0);
  const again = push('GH-1-take-wow');
  assert.equal(again.status, 0, again.out + again.err);
  assert.equal(git(p, 'status', '--porcelain'), '');
});

test("a project's own file at the path of a technology's or a place's README.md, which the sync records and never copies, is no synced copy (#88)", () => {
  mkdirSync(join(clone, 'stack/cms'), { recursive: true });
  writeFileSync(join(clone, 'stack/cms/README.md'), '# CMS\n');
  git(clone, 'add', '-A');
  git(clone, 'commit', '-qm', 'docs(GH-9): Add the cms');
  try {
    const p = emptyProject();
    writeFileSync(join(p, 'WOW.md'), '---\nstack: [cms]\nplaces: [ee]\n---\n');
    sync(p);
    git(p, 'add', '-A');
    git(p, 'commit', '-qm', 'feat(GH-1): Take wow');
    for (const own of ['stack/cms/README.md', 'places/ee/README.md']) {
      mkdirSync(join(p, dirname(own)), { recursive: true });
      writeFileSync(join(p, own), "# The project's own\n");
      git(p, 'add', own);
      const r = run(p, process.execPath, ['.wow/scripts/check.ts', '--commit', own]);
      assert.equal(r.status, 0, r.err);
    }
    // Its technology and place no longer listed, each is still the project's own file, never named (#256)
    // @covers AC.21.1.4
    writeFileSync(join(p, 'WOW.md'), '---\n---\n');
    const unlisted = sync(p, '--check');
    assert.doesNotMatch(unlisted.out + unlisted.err, /(stack\/cms|places\/ee)\/README\.md/);
  } finally {
    removeStack();
  }
});

test("a commit changing a file the sync wrote is refused, however it was written; the sync's own, the project's files and wow's sources pass", () => {
  const p = emptyProject();
  sync(p);
  assert.match(readFileSync(join(p, 'lefthook.yml'), 'utf8'), /run: node \.wow\/scripts\/check\.ts --commit \{staged_files\}/);
  git(p, 'add', '-A');
  git(p, 'commit', '-qm', 'feat(GH-1): Take wow');
  const commit = (...files: string[]) => run(p, process.execPath, ['.wow/scripts/check.ts', '--commit', ...files]);
  const skill = '.agents/skills/testing/SKILL.md';

  // As a shell command or an editor would change it, staged
  edit(join(p, skill), (text) => `${text}\nA project's line.\n`);
  git(p, 'add', skill);
  const refused = commit(skill, 'WOW.md');
  assert.equal(refused.status, 1, refused.out);
  assert.equal(refused.err, `✗ ${skill} is synced from wow: a difference goes in \`WOW.md\`, or propose wow's issue (\`session\`)\n`);
  // What's staged is checked, not the working copy
  git(p, 'checkout', '-q', 'HEAD', '--', skill);
  edit(join(p, skill), (text) => `${text}\nNot staged.\n`);
  assert.equal(commit(skill).status, 0, 'the working copy checked rather than what is staged');
  git(p, 'checkout', '-q', 'HEAD', '--', skill);

  // A newer commit's stamp alone is no change; the sync's own commit stages its record too
  edit(join(p, skill), (text) => text.replace(/wow@[0-9a-f]+/, 'wow@fedcba9'));
  git(p, 'add', skill);
  assert.equal(commit(skill).status, 0, 'a stamp alone refused');
  edit(join(p, skill), (text) => `${text}\nFrom a newer wow.\n`);
  git(p, 'add', skill);
  assert.equal(commit(skill, '.wow/version').status, 0, "the sync's own commit refused");

  // The project's settings beside the gate's hooks, its own files, a deletion
  edit(join(p, '.claude/settings.json'), (text) => text.replace(/^\{/, '{\n  "permissions": { "allow": [] },'));
  writeFileSync(join(p, 'docs/new.md'), '# New\n');
  git(p, 'add', '-A');
  git(p, 'rm', '-q', '.github/pull_request_template.md');
  const own = commit('.claude/settings.json', 'docs/new.md', 'WOW.md', '.github/pull_request_template.md');
  assert.equal(own.status, 0, own.err);

  // wow, where the synced files are the sources, has no record
  rmSync(join(p, '.wow/version'));
  assert.equal(commit(skill).status, 0);
});

test('a project synced before .wow/ keeps what it took: its scripts move, behind not new, and the old files are named', () => {
  const p = emptyProject();
  sync(p);
  // As a sync before digib/wow#112 left it: the scripts in .github/scripts/, the record in .wow-version
  const lock = readFileSync(join(p, '.wow/version'), 'utf8');
  mkdirSync(join(p, '.github/scripts'), { recursive: true });
  for (const f of ['check-message.ts', 'front-matter.ts']) {
    renameSync(join(p, '.wow/scripts', f), join(p, '.github/scripts', f));
  }
  rmSync(join(p, '.wow'), { recursive: true });
  writeFileSync(join(p, '.wow-version'), lock.replaceAll('  .wow/scripts/', '  .github/scripts/'));
  writeFileSync(join(p, 'WOW.md'), '---\nskip:\n  - .github/scripts/changelog.ts\n---\n\n# How it works\n');

  const check = sync(p, '--check');
  assert.equal(check.status, 1, check.out);
  assert.match(check.out, /^behind {4}\.wow\/scripts\/check-message\.ts$/m);
  assert.match(check.out, /^skipped {3}\.wow\/scripts\/changelog\.ts \(WOW\.md\)$/m);
  assert.doesNotMatch(check.out, /^new/m);

  const again = sync(p);
  assert.equal(again.status, 0, again.err);
  assert.match(again.out, /^gone {6}\.github\/scripts\/check-message\.ts: wow no longer ships it/m);
  assert.match(again.out, /^gone {6}\.wow-version: now \.wow\/version; remove it/m);
  assert.ok(existsSync(join(p, '.wow/scripts/check-message.ts')));
  assert.ok(!existsSync(join(p, '.wow/scripts/changelog.ts')), 'a script skipped under its old path was copied');
  // The old copies stay recorded while they're there, so the next sync names them again (digib/wow#427)
  assert.match(readFileSync(join(p, '.wow/version'), 'utf8'), /  \.github\/scripts\/check-message\.ts$/m);
  assert.equal(sync(p, '--check').status, 0);
  rmSync(join(p, '.github/scripts'), { recursive: true });
  sync(p);
  assert.doesNotMatch(readFileSync(join(p, '.wow/version'), 'utf8'), /\.github\/scripts\//);
});

test('the scripts run where Node runs them, from any directory', () => {
  const { status, err } = node(scratch(), '.wow/scripts/release-notes.ts', ['']);
  assert.equal(status, 0, err);
});

test("each coding agent WOW.md names gets its adapter, its settings merged and its other files copied; none named, Claude Code's (digib/wow#402)", () => {
  // None named: Claude Code's, as before adapters, said on every sync
  const p = emptyProject();
  writeFileSync(join(p, 'WOW.md'), '---\nrepo: example/events\n---\n');
  const first = sync(p);
  assert.equal(first.status, 0, first.err);
  assert.match(first.out, /^agents {4}WOW\.md names no coding-agents: taking claude-code, as before/m);
  assert.ok(existsSync(join(p, '.wow/coding-agents/claude-code/adapter.ts')));
  assert.ok(!existsSync(join(p, '.codex')));
  assert.match(sync(p, '--check').out, /^agents {4}WOW\.md names no coding-agents/m);
  // A new project's WOW.md, from the template, names Claude Code's
  const n = emptyProject();
  assert.equal(sync(n).status, 0);
  assert.deepEqual(list('coding-agents', join(n, 'WOW.md')), ['claude-code']);
  assert.doesNotMatch(sync(n, '--check').out, /^agents/m);

  // Codex alone: its hooks merged beside the project's own, its rules copied with the stamp, its
  // adapter; nothing of Claude Code's, its settings and its skills' link
  const q = emptyProject();
  mkdirSync(join(q, '.codex'));
  writeFileSync(join(q, 'WOW.md'), '---\ncoding-agents: [codex]\n---\n');
  const own = { PreToolUse: [{ matcher: '^Bash$', hooks: [{ type: 'command', command: 'node scripts/own-guard.ts' }] }] };
  writeFileSync(join(q, '.codex/hooks.json'), JSON.stringify({ description: 'ours', hooks: own }));
  const codex = sync(q);
  assert.equal(codex.status, 0, codex.err);
  assert.doesNotMatch(codex.out, /^agents/m);
  assert.match(codex.out, /^merged {4}\.codex\/hooks\.json \(the gate's hooks\)$/m);
  const hooks = JSON.parse(readFileSync(join(q, '.codex/hooks.json'), 'utf8'));
  const wows = JSON.parse(readFileSync(join(wow, 'coding-agents/codex/project/.codex/hooks.json'), 'utf8'));
  assert.equal(hooks.description, 'ours');
  assert.deepEqual(hooks.hooks.PreToolUse, [...own.PreToolUse, ...wows.hooks.PreToolUse]);
  assert.match(readFileSync(join(q, '.codex/rules/wow.rules'), 'utf8'), /^# Synced from wow@[0-9a-f]+ [^\n]*\n# wow's command rules for Codex/);
  assert.ok(existsSync(join(q, '.wow/coding-agents/codex/adapter.ts')));
  for (const f of ['.claude/settings.json', '.claude/skills', '.wow/coding-agents/claude-code']) assert.ok(!existsSync(join(q, f)), f);
  assert.equal(sync(q, '--check').status, 0);
  // A gate that can't run refuses, as Claude Code's hooks do
  for (const group of wows.hooks.PreToolUse) for (const hook of group.hooks) assert.match(hook.command, /agent-gate\.ts\\?" codex \|\| exit 2$/);

  // Claude Code taken out of coding-agents while its settings still call the gate: its adapter stays,
  // so a person still on it isn't refused everything, and its settings are never named for removal
  edit(join(p, 'WOW.md'), (text) => text.replace('repo: example/events', 'repo: example/events\ncoding-agents: [codex]'));
  const out = sync(p);
  assert.equal(out.status, 0, out.err);
  assert.match(out.out, /^agents {4}\.claude\/settings\.json still call the gate, but WOW\.md's coding-agents: doesn't name claude-code/m);
  assert.doesNotMatch(out.out, /^gone/m);
  assert.ok(existsSync(join(p, '.wow/coding-agents/claude-code/adapter.ts')));

  // An agent wow has no adapter for is refused, as a technology it lacks is
  const r = emptyProject();
  writeFileSync(join(r, 'WOW.md'), '---\ncoding-agents: [claude-code, nobody]\n---\n');
  const unknown = sync(r);
  assert.equal(unknown.status, 2);
  assert.match(unknown.err, /^WOW\.md's coding-agents: wow has no adapter for nobody \(coding-agents\/: claude-code, codex\)$/m);
});

test("each adapter names as its settings the .json files of its project/ folder, which the sync merges", async () => {
  for (const name of codingAgentsKnown()) {
    const { default: one } = await import(join(wow, 'coding-agents', name, 'adapter.ts')) as { default: Adapter };
    assert.deepEqual(one.settings, [...agentSettings(name).keys()], name);
  }
});

test("a project synced before the gate was renamed moves to agent-gate.ts, the old copy named only once nothing calls it (digib/wow#402)", () => {
  // wow before the rename: the gate at its old path, its hooks calling it with no agent's name
  const source = join(clone, 'coding-agents/claude-code/project/.claude/settings.json');
  const original = readFileSync(source, 'utf8');
  git(clone, 'mv', '.wow/scripts/agent-gate.ts', '.wow/scripts/claude-gate.ts');
  edit(source, (text) => text.replaceAll('agent-gate.ts\\" claude-code', 'claude-gate.ts\\"'));
  git(clone, 'commit', '-qam', 'chore: Before the rename');
  const p = emptyProject();
  const r = emptyProject();
  try {
    assert.equal(sync(p).status, 0);
    // r keeps its own settings, still calling the old gate
    writeFileSync(join(r, 'WOW.md'), '---\nskip: [.claude/settings.json]\n---\n');
    assert.equal(sync(r).status, 0);
    mkdirSync(join(r, '.claude'), { recursive: true });
    writeFileSync(join(r, '.claude/settings.json'), readFileSync(source, 'utf8'));
  } finally {
    git(clone, 'mv', '.wow/scripts/claude-gate.ts', '.wow/scripts/agent-gate.ts');
    writeFileSync(source, original);
    git(clone, 'commit', '-qam', 'refactor(GH-402): Name the gate after no agent');
  }
  assert.match(sync(p, '--check').out, /^behind {4}\.claude\/settings\.json/m);
  const moved = sync(p);
  assert.equal(moved.status, 0, moved.err);
  assert.match(moved.out, /^copied {4}\.wow\/scripts\/agent-gate\.ts$/m);
  assert.match(moved.out, /^merged {4}\.claude\/settings\.json/m);
  assert.match(moved.out, /^gone {6}\.wow\/scripts\/claude-gate\.ts: now \.wow\/scripts\/agent-gate\.ts; restart the agent's session, then remove it/m);
  const settings = readFileSync(join(p, '.claude/settings.json'), 'utf8');
  assert.ok(!settings.includes('claude-gate.ts') && settings.includes('agent-gate.ts\\" claude-code'), settings);
  assert.match(sync(p).out, /^gone {6}\.wow\/scripts\/claude-gate\.ts/m, 'named on every sync until removed');

  // Settings the project keeps still call the old gate: a hook calling a missing file refuses every
  // command, so the copy isn't named for removal
  const kept = sync(r);
  assert.equal(kept.status, 0, kept.err);
  assert.match(kept.out, /^kept {6}\.wow\/scripts\/claude-gate\.ts: \.claude\/settings\.json still calls it/m);
  assert.doesNotMatch(kept.out, /^gone {6}\.wow\/scripts\/claude-gate\.ts/m);

  // Edited there, it's named edited, its advice kept (#256)
  // @covers AC.21.1.6
  edit(join(r, '.wow/scripts/claude-gate.ts'), (text) => `${text}\n// A project's line\n`);
  const edited = sync(r);
  assert.equal(edited.status, 1, edited.out);
  assert.match(edited.err, /^edited {4}\.wow\/scripts\/claude-gate\.ts: changed in the project, and wow has it at \.wow\/scripts\/agent-gate\.ts now; .*\.claude\/settings\.json still calls it, so remove it only once it doesn't, then restart the agent's session/m);
  edit(join(p, '.wow/scripts/claude-gate.ts'), (text) => `${text}\n// A project's line\n`);
  const old = sync(p);
  assert.match(old.err, /^edited {4}\.wow\/scripts\/claude-gate\.ts: .*; restart the agent's session before removing it/m);
  // wow's scripts are taken whole: never offered to skip
  assert.doesNotMatch(old.err + edited.err, /under skip/);
});

const ADAPTERS_SETTINGS = 'coding-agents/claude-code/project/.claude/settings.json';
/** A commit of a wow's from before adapters, its own .claude/settings.json denying `rule`, then adapters again: that commit */
function beforeAdapters(repo: string, rule: string): string {
  const original = readFileSync(join(repo, ADAPTERS_SETTINGS), 'utf8');
  rmSync(join(repo, ADAPTERS_SETTINGS));
  writeFileSync(join(repo, '.claude/settings.json'), JSON.stringify({ permissions: { deny: [rule] } }));
  git(repo, 'add', '-A');
  git(repo, 'commit', '-qm', 'chore: Before adapters');
  const before = git(repo, 'rev-parse', 'HEAD');
  git(repo, 'checkout', '-q', 'HEAD~1', '--', '.claude/settings.json');
  writeFileSync(join(repo, ADAPTERS_SETTINGS), original);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-qm', 'refactor(GH-402): Adapters');
  return before;
}
const settingsRead = (repo: string, revision: string) => run(repo, process.execPath, ['--input-type=module', '-e',
  `const { settingsAt } = await import(${JSON.stringify(join(repo, 'scripts/sync.ts'))}); console.log(JSON.stringify(settingsAt(${JSON.stringify(revision)}, ${JSON.stringify(ADAPTERS_SETTINGS)}, '.claude/settings.json')))`]);

test("the settings a project had from a commit before adapters are read from wow's own file then (digib/wow#402)", () => {
  const original = readFileSync(join(clone, ADAPTERS_SETTINGS), 'utf8');
  const before = beforeAdapters(clone, 'Read(before.adapters)');
  assert.deepEqual(JSON.parse(settingsRead(clone, before).out), { permissions: { deny: ['Read(before.adapters)'] } });
  assert.deepEqual(JSON.parse(settingsRead(clone, 'HEAD').out), JSON.parse(original));
});

// @covers AC.22.1.1
test("a sync from a commit without the adapter's file, in a wow with no .wow/core, prints nothing of git's (#255)", () => {
  const p = emptyProject();
  assert.equal(sync(p).status, 0);
  const before = beforeAdapters(clone, 'Read(no.line.of.gits)').slice(0, 7);
  edit(join(p, '.wow/version'), (lock) => lock.replace(/^sync \S+/, `sync ${before}`));
  const check = sync(p, '--check');
  assert.equal(check.err, '');
  assert.match(check.out, /^Merged in wow since the last sync/m);
  const again = sync(p);
  assert.equal(again.status, 0, again.err);
  assert.equal(again.err, '');
});

const couldntRead = /^git couldn't read a file of wow's at one of its commits, as it says above: nothing is written until it can$/m;
// @covers AC.22.1.2
// @covers AC.22.1.3
test("a file git can't read at a commit, and a .wow/core that isn't a record, stop the sync (#255)", () => {
  // A wow of its own, where what's broken is broken for no other test, and git packs nothing meanwhile:
  // the settings' blob stays the loose object the test removes
  const broken = scratch();
  execFileSync('git', ['clone', '-q', '--no-hardlinks', clone, broken]);
  git(broken, 'config', 'maintenance.auto', 'false');
  git(broken, 'config', 'gc.auto', '0');
  const before = beforeAdapters(broken, 'Read(unreadable)');
  const blob = git(broken, 'rev-parse', `${before}:.claude/settings.json`);
  const object = join(broken, '.git/objects', blob.slice(0, 2), blob.slice(2));
  assert.ok(existsSync(object), 'the blob is no loose object');
  rmSync(object);
  const read = settingsRead(broken, before);
  assert.notEqual(read.status, 0, read.out);
  assert.match(read.err, /^fatal: .*\.claude\/settings\.json$/m);
  // A project last synced then is stopped before anything is written, in the sync's words after git's
  const behind = emptyProject();
  assert.equal(run(behind, process.execPath, [join(broken, 'scripts/sync.ts'), behind]).status, 0);
  const lock = readFileSync(join(behind, '.wow/version'), 'utf8').replace(/^sync \S+/, `sync ${before.slice(0, 7)}`);
  writeFileSync(join(behind, '.wow/version'), lock);
  // A copy and a file the sync starts, both gone: a sync that got as far as writing would bring them back
  rmSync(join(behind, '.wow/scripts/front-matter.ts'));
  rmSync(join(behind, 'lefthook.yml'));
  const unread = run(behind, process.execPath, [join(broken, 'scripts/sync.ts'), behind]);
  assert.equal(unread.status, 1, unread.out);
  assert.match(unread.err, couldntRead);
  assert.doesNotMatch(unread.err, /^\s+at /m);
  assert.ok(!existsSync(join(behind, '.wow/scripts/front-matter.ts')));
  assert.ok(!existsSync(join(behind, 'lefthook.yml')));
  // The settings file skipped, it isn't read at the last sync's commit either, and the sync passes
  const wowMd = join(behind, 'WOW.md');
  const unskipped = readFileSync(wowMd, 'utf8');
  edit(wowMd, (text) => /^skip:/m.test(text) ? text.replace(/^skip:.*$/m, 'skip: [.claude/settings.json]') : `${text.replace(/\n---\n/, '\nskip: [.claude/settings.json]\n---\n')}`);
  const skipped = run(behind, process.execPath, [join(broken, 'scripts/sync.ts'), behind, '--check']);
  assert.doesNotMatch(skipped.err, couldntRead);
  writeFileSync(wowMd, unskipped);
  assert.equal(readFileSync(join(behind, '.wow/version'), 'utf8'), lock);

  writeFileSync(join(broken, '.wow/core'), 'no record\n');
  git(broken, 'add', '-A');
  git(broken, 'commit', '-qm', 'chore: A record that is none');
  const p = emptyProject();
  const stopped = run(p, process.execPath, [join(broken, 'scripts/sync.ts'), p]);
  assert.equal(stopped.status, 1, stopped.out);
  assert.match(stopped.err, /^\.wow\/core doesn't start with core <version> <commit>: write it with node \.wow\/scripts\/core\.ts take <version>$/m);
  assert.ok(!existsSync(join(p, '.wow/version')));

  // And a .wow/core git can't read is no stack trace either
  const record = git(broken, 'rev-parse', 'HEAD:.wow/core');
  rmSync(join(broken, '.git/objects', record.slice(0, 2), record.slice(2)));
  const lost = run(p, process.execPath, [join(broken, 'scripts/sync.ts'), p]);
  assert.equal(lost.status, 1, lost.out);
  assert.match(lost.err, couldntRead);
  assert.doesNotMatch(lost.err, /^\s+at /m);
});
