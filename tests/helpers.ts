// What the tests share: scratch directories removed after the run, git in them, a fake gh, and wow's
// scripts run as a project runs them, with their output and exit code.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after } from 'node:test';

export const wow = resolve(import.meta.dirname, '..');

/** A scratch directory, removed when the file's tests end */
export function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'wow-test-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** A repository's working tree as it is, uncommitted changes too and what git ignores not, copied into a
 * directory: each file as it is, a symlink as a symlink (.claude/skills) */
export function copyTree(from: string, to: string): void {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: from }).toString().split('\0').filter(Boolean);
  for (const f of files) {
    if (!existsSync(join(from, f))) continue;
    mkdirSync(join(to, f, '..'), { recursive: true });
    if (lstatSync(join(from, f)).isSymbolicLink()) symlinkSync(readlinkSync(join(from, f)), join(to, f));
    else copyFileSync(join(from, f), join(to, f));
  }
}

/** git in a directory, as a person named check, in the environment run() gives: a hook it starts, a
 * check among them, fails when its tests fail */
export function git(dir: string, ...args: string[]): string {
  return execFileSync('git', ['-C', dir, '-c', 'user.name=check', '-c', 'user.email=check@example.test', ...args], { encoding: 'utf8', env: withoutCheck() }).trim();
}

/**
 * A fake gh first on PATH: a shell script whose body is given the fake's directory, where its answers
 * are kept as files. Each call's arguments are logged a line, read by calls() and emptied by forget().
 */
export function fakeGh(body: (dir: string) => string) {
  const dir = scratch();
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/gh'), `#!/bin/sh\nprintf '%s\\n' "$*" >> "${dir}/calls"\n${body(dir)}`, { mode: 0o755 });
  return {
    dir,
    env: { PATH: `${join(dir, 'bin')}:${process.env.PATH}` },
    calls: () => { try { return readFileSync(join(dir, 'calls'), 'utf8'); } catch { return ''; } },
    forget: () => rmSync(join(dir, 'calls'), { force: true }),
  };
}

/** A fake gh's first lines: every issue has no sub-issues, as the body check asks of each issue a PR's body
 * closes (digib/wow-core#285), before the fake's own answers and its `fail` */
export const NO_SUB_ISSUES = `case "$*" in "issue view "*" --json labels,subIssues,url") echo "{\\"labels\\":[],\\"subIssues\\":{\\"nodes\\":[],\\"totalCount\\":0},\\"url\\":\\"https://github.com/example/events/issues/$3\\"}"; exit 0;; esac\n`;

/** A fake gh answering only that every issue has no sub-issues, and refusing every other call: no test asks the
 * real one, whose answer depends on the machine and the repository */
export const groupless = () => fakeGh(() => `${NO_SUB_ISSUES}echo 'gh: not faked in this test' >&2\nexit 1\n`);

export interface Run { status: number; out: string; err: string }

/** The environment without the variable wow's own check sets, so a project's check runs in a test as it runs outside one,
 * and with git's identity as git() gives it: a git a test starts commits or merges as check, on a machine with no
 * identity of its own too, as CI's runner (digib/wow#505) */
export function withoutCheck(): NodeJS.ProcessEnv {
  // NODE_TEST_CONTEXT, set in every test's process, makes a nested node --test report to a parent that
  // isn't listening and exit 0 whatever failed: a copy's check run here would always pass (digib/wow#504)
  const { WOW_CHECK: _, NODE_TEST_CONTEXT: __, ...env } = process.env;
  return { ...env, GIT_AUTHOR_NAME: 'check', GIT_AUTHOR_EMAIL: 'check@example.test', GIT_COMMITTER_NAME: 'check', GIT_COMMITTER_EMAIL: 'check@example.test' };
}

/** A script of wow's, or any command, run in a directory, with more variables in its environment */
export function run(cwd: string, command: string, args: string[], input?: string, env: NodeJS.ProcessEnv = {}): Run {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', input, env: { ...withoutCheck(), ...env } });
  return { status: result.status ?? 1, out: result.stdout, err: result.stderr };
}

/** One of wow's .ts scripts run by Node in a directory */
export const node = (cwd: string, script: string, args: string[] = [], input?: string, env?: NodeJS.ProcessEnv) => run(cwd, process.execPath, [join(wow, script), ...args], input, env);

/** A PR's body from a PR template, as it is before it's opened: its issue named, each section and each review's line answered */
export function filled(template: string): string {
  return template.replace(/^Closes #$/m, 'Closes #12').replace(/^(## .+)$/gm, '$1\n\nA made-up change, tried by hand.')
    .replace(/^- \*\*(.+?):\*\* *$/gm, '- **$1:** not needed: a made-up change');
}

/** In-place edit of a file by a function of its text */
export function edit(file: string, change: (text: string) => string): void {
  writeFileSync(file, change(readFileSync(file, 'utf8')));
}

/** A repository at a path, its origin the address given, origin/HEAD at its one commit, which holds the files given */
export function sibling(dir: string, origin: string, files: Record<string, string> = {}): void {
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  for (const [f, text] of Object.entries(files)) writeFileSync(join(dir, f), text);
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'start');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'files');
  git(dir, 'remote', 'add', 'origin', origin);
  git(dir, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(dir, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
}
