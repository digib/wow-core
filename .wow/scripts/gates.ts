// What a branch is held to before it's pushed and proposed, checked rather than only described: the
// working tree that WOW.md's `check` passed on, recorded in .git/ by check.ts, so the pre-push hook lets
// through what passed without running it again, and refuses what didn't; the commands Claude Code's
// hook refuses (agent-gate.ts); and what the sync wrote (.wow/version), whose copies an edit or a
// commit mayn't change; and what a skill adds to the gate where it's taken (its gate.ts, digib/wow#414). Node runs it
// as it is, so a hook costs milliseconds.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { list, setting, settings } from './front-matter.ts';

export const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** A file as a commit has it, its path from the repository's root, or undefined where the commit has
 * no file there (nothing, or a directory). git is asked for the path before the file, so a commit
 * without it prints nothing of git's, and what git can't read is thrown, never taken as a file that
 * wasn't there (digib/wow-core#255) */
export function fileAt(revision: string, path: string, dir = '.'): string | undefined {
  const at = (...args: string[]) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' });
  const entry = at('ls-tree', '-z', '--full-tree', revision, '--', path);
  return /^\d+ blob /.test(entry) && entry.endsWith(`\t${path}\0`) ? at('show', `${revision}:${path}`) : undefined;
}

/** What records a passed check: run it rather than WOW.md's check itself */
export const RUNNER = 'node .wow/scripts/check.ts';

/** WOW.md's `check`, in the working directory, or '' while it's unset, still the template's placeholder
 * or unknown (settings) */
export function checkCommand(file = 'WOW.md'): string {
  const command = setting('check', '', settings(file));
  return /^<.*>$/.test(command) ? '' : command;
}

/** The working directory's tree as it is now, untracked files too and ignored ones not: what the check saw */
export function workingTree(): string {
  const dir = mkdtempSync(join(tmpdir(), 'wow-check-'));
  const index = join(dir, 'index');
  try {
    // A copy of the index, so git hashes only what changed since
    const current = git('rev-parse', '--git-path', 'index');
    if (existsSync(current)) copyFileSync(current, index);
    const env = { ...process.env, GIT_INDEX_FILE: index };
    execFileSync('git', ['add', '-A'], { env });
    return execFileSync('git', ['write-tree'], { env, encoding: 'utf8' }).trim();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const record = () => git('rev-parse', '--git-path', 'wow-check');

/** The tree the check last passed on, or '' */
export function lastPassed(): string {
  const file = record();
  return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
}

export function recordPassed(tree: string): void {
  writeFileSync(record(), `${tree}\n`);
}

/** What starts the line sync.ts stamps each copy with. It names no repository: a copy doesn't say
 * which one it came from, WOW.md's `wow:` does (digib/wow#139). */
export const STAMP = 'Synced from wow@';

/** Whether a line is a copy's stamp: today's, or one from before digib/wow#139, which named wow's repository
 * with its owner. Both are read, so a copy stamped the old way is still a synced one. */
export const stamped = (line: string) => /Synced from (?:[\w.-]+\/)?wow@/.test(line);

/** The text without its stamp, hashed: what the sync compares and records, so a newer commit alone
 * isn't a change. As `grep -v` and sha256 hashed it before, so the hashes projects' .wow/version holds
 * still compare. */
export function content(text: string): string {
  const lines = text.split('\n');
  if (text.endsWith('\n')) lines.pop();
  const kept = lines.filter((line) => !stamped(line)).map((line) => `${line}\n`).join('');
  return createHash('sha256').update(kept).digest('hex');
}

/** Each path a record of the sync (.wow/version's text) lists, with the hash it recorded: '' where the
 * project's own copy was there before wow's, kept. Its `sync`, `core` and `opened` lines (the directories
 * an agent's settings were given, digib/wow-core#217) name no path */
export function recorded(text: string): Map<string, string> {
  return new Map(text.split('\n').filter((line) => line.trim() && !/^(sync|core|opened) /.test(line)).map((line) => {
    const parts = line.trim().split(/\s+/);
    return [parts.at(-1) ?? '', parts.length > 1 ? parts[0] : ''] as const;
  }));
}

/** Whether WOW.md's `skip` leaves a file out: an entry ending in / every file under it (a skill the
 * project doesn't take), any other the file itself */
export function isSkipped(file: string, skips: string[]): boolean {
  return skips.some((s) => (s.endsWith('/') ? file.startsWith(s) : file === s));
}

const SKILLS = '.agents/skills';

/** What a skill's gate.ts exports by default: what the skill refuses at each moment the gate has, one
 * line a problem. The core imports no skill: it loads the gate.ts of each skill that's there and not
 * under WOW.md's `skip`, so a skill's gate holds only where the skill is taken. What a skill checks
 * over the whole repository is a script WOW.md's `check` names instead (check-skills.ts). */
export interface SkillGate {
  /** What's staged in the files, before a commit (check.ts --commit, the pre-commit hook) */
  commit?(files: string[]): string[] | Promise<string[]>;
  /** What the branch adds since main, before WOW.md's check (check.ts) */
  branch?(): string[] | Promise<string[]>;
  /** A body about to go to GitHub, whole, with the repository's root (agent-gate.ts) */
  body?(text: string, root: string): string[] | Promise<string[]>;
}

/** What the taken skills' gates refuse at one moment, each problem naming its skill. A gate.ts that
 * can't be loaded, or that fails, is a problem too, naming its file: never passed over. It's run as
 * the working directory has it, as WOW.md's check and scripts/gate.local.ts are. */
export async function skillGates(root: string, run: (gate: SkillGate) => string[] | Promise<string[]> | undefined): Promise<string[]> {
  const folder = join(root, SKILLS);
  if (!existsSync(folder)) return [];
  const skips = list('skip', settings(join(root, 'WOW.md')));
  const found: string[] = [];
  for (const skill of readdirSync(folder).sort()) {
    const file = `${SKILLS}/${skill}/gate.ts`;
    if (!existsSync(join(root, file)) || isSkipped(file, skips)) continue;
    try {
      const { default: gate } = await import(pathToFileURL(resolve(root, file)).href) as { default: SkillGate };
      found.push(...(await run(gate) ?? []).map((problem) => `${problem} (\`${skill}\`'s gate)`));
    } catch (error) {
      found.push(`${file} couldn't run (${(error as Error).message.split('\n')[0]}): sync again, or fix it where the skill comes from; skipping the skill is the team's call`);
    }
  }
  return found;
}

/** Whether a shell command commits or pushes with git's hooks turned off, never text only naming how
 * (a comment's body, a commit message, a heredoc): it's read where the shell runs it (mask). A quoted
 * word with no whitespace, such as "--no-verify", is one the shell passes on as it is, so it's read
 * too, and so is the command that bash -c, sh -c or eval runs from its quoted text, and what $(…) or
 * `…` runs in double quotes. */
export function skipsHooks(command: string): boolean {
  const quotes: [number, number][] = [];
  const seen = mask(command, quotes).split('');
  for (const [from, to] of quotes) {
    const body = command.slice(from, to);
    if (!/\s/.test(body)) seen.splice(from, to - from, ...body.split(''));
  }
  const text = seen.join('');
  for (const [from, to] of quotes) {
    const body = command.slice(from, to);
    const double = command[from - 1] === '"';
    const unescaped = double ? body.replace(/\\(["\\$`])/g, '$1') : body;
    if (/(?:^|[\s;&|(])(?:(?:ba|da|k|z)?sh\s+(?:-\w+\s+)*-\w*c|eval)\s+["']$/.test(text.slice(0, from)) && skipsHooks(unescaped)) return true;
    // In double quotes, $(…) and `…` still run
    if (double && [...body.matchAll(/\$\(([^)]*)\)|`([^`]*)`/g)].some((run) => skipsHooks(run[1] ?? run[2]))) return true;
  }
  // Reading core.hooksPath is fine, setting it isn't
  if (/--no-verify\b|\bLEFTHOOK(_EXCLUDE)?=|core\.hooksPath(=|\s+[^\s;&|])/.test(text)) return true;
  // `git commit -n` and a cluster of short flags holding n, such as -an, in the same command
  return /\bgit\s+commit\b[^;&|\n]*\s-[a-zA-Z]*n[a-zA-Z]*(\s|$)/.test(text);
}

/** The command with what the shell doesn't run as words blanked, each character to one, so offsets
 * hold: quoted text (its quotes kept), heredocs' bodies and comments. Each quoted text's body, between
 * its quotes, is added to `quotes` as [from, to). Not a parser: enough to tell a command from text
 * naming it. */
export function mask(text: string, quotes: [number, number][] = []): string {
  // One element for each of text's UTF-16 code units, so its indices are text's
  const out = text.split('');
  const blank = (from: number, to: number) => out.fill('_', from, to);
  const heredocs: { tag: string; tabs: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') i++;
    else if (c === "'") {
      const close = text.indexOf("'", i + 1);
      const to = close < 0 ? text.length : close;
      blank(i + 1, to);
      quotes.push([i + 1, to]);
      i = to;
    } else if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      const to = Math.min(j, text.length);
      blank(i + 1, to);
      quotes.push([i + 1, to]);
      i = j;
    } else if (c === '#' && (i === 0 || /\s/.test(text[i - 1]))) {
      const to = text.indexOf('\n', i);
      blank(i, to < 0 ? text.length : to);
      i = to < 0 ? text.length : to - 1;
    } else if (text.startsWith('<<', i) && text[i + 2] !== '<') {
      const op = /^<<(-?)\s*(["']?)(\w+)\2/.exec(text.slice(i));
      if (op) heredocs.push({ tag: op[3], tabs: op[1] === '-' });
      i += op ? op[0].length - 1 : 1;
    } else if (c === '\n' && heredocs.length) {
      // Each heredoc's body, in order, from the next line to its tag on a line of its own
      let from = i + 1;
      for (const { tag, tabs } of heredocs.splice(0)) {
        const line = new RegExp(`^${tabs ? '\\t*' : ''}${tag}$`, 'm');
        const found = line.exec(text.slice(from));
        const to = found ? from + found.index + found[0].length : text.length;
        blank(from, to);
        from = to;
      }
      i = from - 1;
    }
  }
  return out.join('');
}

/** The check (the runner, `pnpm run check`, `pnpm check`, pnpm's short flags before it) where the shell
 * runs it with another command after it, by `;`, a new line, `|` or `||`, or put in the background by a
 * single `&`, or '' where there's none: its exit code is then no longer the command's, and a tool that
 * moves the command to the background reports the last step's (digib/wow-core#257). It's found at a
 * command's start, in a group or a subshell, and behind `!`, `time`, `env`, `nohup` and a compound
 * command's keywords. Only `&&` may follow it, which keeps a failure's code; a redirect (`2>&1`,
 * `&> log`) isn't a `&`, and a closing `;`, a continued line, a comment and a heredoc's body aren't
 * commands. Quoted text, heredocs and comments name it without running it, so the command `bash -c`
 * is given isn't read. */
export function checkFollowed(command: string): string {
  // A continued line is one line; what mask blanked (a comment, a heredoc's body) is `_`
  const masked = mask(command).replace(/\\\r?\n/g, '  ');
  const lone = '(?<![>&<])&(?![>&])';
  const check = new RegExp(`(?:^|&&|\\|\\|?|;|\\n|[({!]|${lone}|\\b(?:time|env|nohup|if|then|else|elif|do|while|until)\\s)\\s*(?:\\w+=\\S*\\s+)*(node\\s+(?:\\./)?\\.wow/scripts/check\\.ts|pnpm\\s+(?:-\\w+\\s+)*(?:run\\s+)?check)(?=[\\s;&|)<>]|$)`).exec(masked);
  if (!check) return '';
  const after = masked.slice(check.index + check[0].length).replace(/&&/g, '  ');
  // In the background, or a separator with a command after it: not a blank, a closing ; ) } or a blanked line
  return new RegExp(`${lone}|[;\\n|][\\s;)}]*[^\\s;)}_]`).test(after) ? check[1].replace(/\s+/g, ' ') : '';
}

/** An error a script didn't expect, in one line naming its file and line among wow's scripts, never its
 * stack (GH-5): what the agent or the person reads, to fix there or sync again */
export function oneLine(what: string, error: unknown): string {
  const err = error instanceof Error ? error : new Error(String(error));
  const root = resolve(import.meta.dirname, '../..');
  // A frame's file, as a file:// URL or a path, POSIX or Windows
  const at = /(file:\/\/\S+?\.ts|(?:[A-Za-z]:)?[\\/][^\s():]+?\.ts):(\d+)/.exec(err.stack ?? '');
  const file = at ? (at[1].startsWith('file:') ? fileURLToPath(at[1]) : at[1]) : '';
  const where = at ? ` (${relative(root, file).split('\\').join('/')}:${at[2]})` : '';
  return `${what} failed${where}: ${err.message.split('\n')[0]}`;
}
