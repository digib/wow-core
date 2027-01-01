#!/usr/bin/env node
// The gate (digib/wow#402): a coding agent's hook before a shell command and before an edit, run as
// `agent-gate.ts <agent>` by the hooks its adapter's settings hold (.wow/coding-agents/<agent>/, read by
// coding-agents.ts; Claude Code's where none is named, as before adapters), for what git's hooks can't
// see. It refuses a commit or push that turns git's hooks off, and a PR, or a draft marked ready, unless
// WOW.md's `check` passed on its branch's last commit (check.ts records it) and its body passes
// check-message.ts with the sections and reviews of the project's PR template. It refuses a PR created
// without a title, and a title on gh pr create or edit that check-message.ts refuses. Where WOW.md names
// `agents:`, it refuses a PR created while gh is signed in as any other account. A PR to another repository than
// WOW.md's `repo` is that one's to check. It refuses WOW.md's check run with a command after it but &&,
// whose exit code would then be another's (digib/wow-core#257). It refuses a body for GitHub (gh issue or pr create, edit,
// comment or review) that a taken skill's gate refuses (its gate.ts, gates.ts). It refuses an edit of a file the sync wrote, which the next
// sync would overwrite or report as drift, where the project has a record of the sync (.wow/version). It
// refuses a push deleting a branch that an open PR has as its head, and one gh can't check; a force
// push to the default branch or one deleting it; an approval (gh pr review --approve); and rm -rf, git clean -f or git reset --hard reaching
// outside the repository's root, the temp directory and the clones WOW.md's repos: lists aside, or a path it can't read before the shell
// expands it. An edit is judged by the record of the repository its file is in, so a sibling's synced
// copies are held from any session (digib/wow-core#220). A
// refusal (exit 2) says on stderr what's missing, which the agent reads. A person may skip git's hooks in
// an emergency; an agent never does. What a project adds goes in its own scripts/gate.local.ts, outside
// .wow/: its default export is given the command, the PR command's kind ('create', 'ready' or null) and
// the repository's root, and returns more problems. Every check reads the command line once, through
// command-line.ts: each command wherever the shell runs it, its words as the shell passes them on, and a
// value a check depends on that the gate can't read before the shell runs refused (digib/wow-core#184).
// A gh command is judged by the repository it works on: its address, then -R, then GH_REPO.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, matchesGlob, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { repos, unreadable } from './repos.ts';
import { problems as bodyProblems, type Key, keysOf, reviews, sections, titleProblem } from './check-message.ts';
import { setting, type Settings, settings } from './front-matter.ts';
import { adapter, codingAgents, DEFAULT_AGENTS } from './coding-agents.ts';
import { checkCommand, checkFollowed, git, lastPassed, oneLine, recorded, RUNNER, skillGates, skipsHooks } from './gates.ts';
import { type Command, DEEPEST, flag, gh, type Gh, type Line, positional, read, repository as target, subcommand, type Word } from './command-line.ts';

/** What a project's scripts/gate.local.ts exports by default */
export type LocalGate = (input: { command: string; pr: 'create' | 'ready' | null; root: string }) => string[] | Promise<string[]>;

// What the agent asked is let through (0) or refused (2), each problem said; exiting by the code
// rather than process.exit, so a long refusal arrives whole through the hook's pipe. Anything it didn't
// expect is a refusal in one line naming where, never a stack trace (GH-5)
process.exitCode = await main().catch((error: unknown) => {
  console.error(`- ${oneLine('The gate', error)}`);
  return 2;
});

/** The gate on the agent's action: its exit code */
async function main(): Promise<number> {
  // The agent's adapter reads its hook's input; a hook from before adapters names no agent, and was Claude Code's
  const agent = await adapter(process.argv[2] || DEFAULT_AGENTS[0]);
  if (typeof agent === 'string') {
    console.error(`- ${agent}`);
    return 2;
  }
  const action = agent.action(JSON.parse(readFileSync(0, 'utf8')));
  const { cwd } = action;
  const command = action.kind === 'command' ? action.command : '';
  process.chdir(cwd);
  // Outside a repository (a clone, an init) there's no project's settings: the hooks' rule alone holds
  let root = cwd;
  // git's own line for that ("not a git repository (or any of the parent directories)") is kept off the
  // hook's output; any other failure of git's, a GIT_DIR or a worktree that leads nowhere too, is still said (#255)
  try {
    root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LC_ALL: 'C' } }).trim();
  } catch (error) {
    const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim();
    if (!/not a git repository \(or any/.test(said)) console.error(`- ${said}`);
  }
  const wowFile = join(root, 'WOW.md');
  // Read once, never by throwing: HEAD's where the file doesn't parse, or unknown (GH-5), said on stderr
  const wow = settings(wowFile);
  if (wow.note) console.error(`- ${wow.note}`);

  if (action.kind === 'edit') {
    const copies = (await Promise.all(action.files.map((file) => syncedCopy(file)))).filter(Boolean);
    if (copies.length) {
      console.error(copies.map((copy) => `- ${copy} is synced from wow: a difference goes in \`WOW.md\`, or propose wow's issue (\`session\`)`).join('\n'));
      return 2;
    }
    return 0;
  }

  const problems: string[] = [];
  // What needs a setting neither copy gives is refused, saying why once (below, by the note's line)
  const unknown = wow.from === 'unknown';
  // Each command the shell runs, read once for every check below (command-line.ts, digib/wow-core#184)
  const line = read(command);
  if (skipsHooks(line)) problems.push("Git's hooks can't be skipped by a coding agent: fix what they report");
  // The check's exit code is the command's only where nothing follows it but &&: a tool may move a
  // command to the background, and its notice then gives the last step's (digib/wow-core#257)
  const followed = checkFollowed(line);
  if (followed) problems.push(`Run ${followed} as its command's only step, nothing after it but &&: a tool may move a command to the background, and then reports only the last step's exit code. Run ${RUNNER} > "$scratch/check.log" 2>&1 alone, then read the log in a command of its own (\`testing\`, Judging a check)`);

  const ghs = line.commands.map(gh).filter((one): one is Gh => !!one);
  if (line.deep) problems.push(`bash -c, sh -c or eval is nested more than ${DEEPEST} deep, which the gate doesn't read: run the command it holds`);
  // The directory each command runs in, where a cd before it left its shell
  const at = directories(line, process.cwd());
  const is = (one: Gh, group: string, verbs: string) => new RegExp(`^(${group})$`).test(one.group) && new RegExp(`^(${verbs})$`).test(one.verb);
  const repo = setting('repo', '', wow);
  // A gh command's PR is this repository's where it names none or WOW.md's `repo`; one the gate can't
  // read is taken as this repository's, the strictest: another repository's PR is that one's to check
  const ours = (one: Gh) => {
    const { name } = target(one);
    return !name || !repo || name === repo.toLowerCase();
  };

  // A command whose name the gate can't read, followed by words a checked command would have, is
  // refused: what runs can't be known, and it may be one the gate holds
  for (const { words } of line.commands) {
    if (!words[0]?.expands) continue;
    const said = words.slice(1).map((word) => word.value);
    const guarded = (/^(pr|issue)$/.test(said[0] ?? '') && /^(create|ready|edit|comment|review)$/.test(said[1] ?? ''))
      || (said.includes('push') && said.some((word) => /^(--force(-with-lease)?(=.*)?|--delete|--mirror|-[a-zA-Z]*[fd][a-zA-Z]*)$/.test(word) || /^\+|^:/.test(word)));
    if (guarded) problems.push(`${words[0].value} can't be read before the command runs, and what follows it is a command the gate checks: write the command's name`);
  }

  // A PR opened, or a draft marked ready, once the check passed and with its body checked: a draft is
  // checked when it's marked ready, and back to a draft (--undo) needs nothing
  const prs = ghs.filter((one) => is(one, 'pr', 'create|ready'));
  for (const one of prs) {
    // A draft is checked when it's marked ready, back to a draft (--undo) needs nothing, and --help opens none
    if (one.args.some((word) => /^(--draft|-d|--undo|--help|-h)$/.test(word.value)) || !ours(one)) continue;
    if (unknown) {
      problems.push(wow.note);
      continue;
    }
    const check = checkCommand(wowFile);
    if (!check) problems.push('WOW.md names no check: set `check:` to the command a branch passes before its PR');
    const file = join(root, '.github/pull_request_template.md');
    const [template, named] = [sections(file), reviews(file)];
    if (one.verb === 'ready') {
      problems.push(...ready(one, check, template, named));
      continue;
    }
    const tree = git('rev-parse', 'HEAD^{tree}');
    if (check && lastPassed() !== tree) problems.push(`${check} hasn't passed on this branch's last commit (${tree.slice(0, 7)}): run ${RUNNER}`);
    const path = flag(one.args, ['--body-file', '-F']);
    if (!path || path.value === '-') problems.push('Write the body to a file and pass it as --body-file <file>, so it can be checked');
    else {
      const body = bodyFile(path, at.get(one.command) ?? null);
      problems.push(...(typeof body === 'string' ? bodyProblems('pr', body, template, named) : [body.problem]));
    }
  }

  // A PR's title (digib/wow#529), wherever it's given, a draft's too, and always on a create, so it's
  // written rather than filled from the commits, whose type it would carry
  let keys: Key[] | string | undefined;
  for (const one of ghs.filter((one) => is(one, 'pr', 'create|edit'))) {
    if (!ours(one) || one.args.some((word) => /^(--help|-h)$/.test(word.value))) continue;
    const title = flag(one.args, ['--title', '-t']);
    if (title === undefined && one.verb === 'edit') continue;
    // WOW.md's keys, read once and only for a title
    if (keys === undefined) {
      if (unknown) keys = wow.note;
      else try { keys = keysOf(wow.text); } catch (error) { keys = `WOW.md: ${(error as Error).message}`; }
    }
    if (typeof keys === 'string') problems.push(keys);
    else if (title === undefined) problems.push(`Give the PR its title with --title. ${titleProblem('', keys)}`);
    // the shell expands a variable or a command's output after the gate has read the title
    else if (title.expands) problems.push(`The PR's title ${title.value} can't be read before the command runs: write it as it is, in single quotes`);
    else {
      const problem = titleProblem(title.value, keys);
      if (problem) problems.push(problem);
    }
  }

  // An agent's PR is the agents' account's where WOW.md names one, for a person to approve (`git`, Pull
  // requests): never opened as the person's own login, whose approval the default branch's ruleset then
  // refuses. gh is asked who it is, as the command would sign it in, and only for a PR.
  const agents = setting('agents', '', wow).split(/\s+/)[0];
  for (const one of agents ? ghs.filter((one) => is(one, 'pr', 'create')) : []) {
    if (!ours(one)) continue;
    const sets = one.command.assigns;
    const unread = sets.filter((set) => set.word.expands || set.word.tilde).map((set) => set.name);
    if (unread.length) problems.push(`${unread.join(', ')} can't be read before the command runs, so the account gh signs in as can't be checked: write the literal path`);
    else problems.push(...notAgents(agents, Object.fromEntries(sets.map((set) => [set.name, set.word.value]))));
  }

  // A body for GitHub (an issue's, a PR's, a comment's) is held to the taken skills' gates as a file is
  // (gates.ts), with the repository it's written to. They're loaded only here, so no other command pays
  // for them. Its text is the --body-file's, which must be readable before the shell runs; otherwise the
  // command's whole text, so a quoted --body, a heredoc and what's piped to -F - are all read.
  for (const one of ghs.filter((one) => is(one, 'issue|pr', 'create|edit|comment|review'))) {
    const to = target(one);
    if (to.unread) {
      problems.push(`The repository ${to.unread.value} can't be read before the command runs: write it as owner/name`);
      continue;
    }
    const path = flag(one.args, ['--body-file', '-F']);
    const text = path && path.value !== '-' ? bodyFile(path, at.get(one.command) ?? null) : command;
    if (typeof text !== 'string') problems.push(text.problem);
    else problems.push(...await skillGates(root, (gate) => gate.body?.(text, root, to.name || undefined)));
  }

  // An agent never approves a PR: the approval is a person's reading of every line (digib/wow#208). What holds is
  // the ruleset counting only code owners' approvals (`adoption`'s `github.md`), since gh api gets round
  // this. Its words are read as the shell passes them on, a short -a among others (-ab ok) and a quoted
  // one included, a body's text skipped.
  for (const one of ghs.filter((one) => is(one, 'pr', 'review'))) {
    const said = one.args.map((word) => word.value);
    const approves = said.some((word, i) => !/^(-b|--body|-F|--body-file)$/.test(said[i - 1] ?? '')
      && (/^--approve(=true)?$/.test(word) || /^-[cr]*a/.test(word)));
    if (approves) problems.push("A coding agent never approves a PR: the approval is a person's, who reads every line (`git`, Pull requests' Review)");
  }

  // The default branch is never rewritten or deleted from a session: GitHub's Free plan can't protect a
  // private repository's (digib/wow#220), and where rulesets do, a checkout's own copy is still the agent's to
  // keep. Any other branch is deleted on GitHub only once its PR has merged: being told so isn't the
  // check, and deleting an open PR's head closes it. gh is asked only for a push that deletes.
  const pushed = pushes(line);
  problems.push(...pushed.unread);
  const main = pushed.forced.length || pushed.deleted.length ? defaultBranch() : '';
  for (const branch of new Set(pushed.forced.filter((branch) => branch === main))) {
    problems.push(`A force push to ${branch}, the default branch, rewrites its history for everyone: push your own branch and open a PR (\`git\`)`);
  }
  for (const branch of pushed.deleted) {
    if (branch === main) {
      problems.push(`${branch} is the default branch: it's never deleted by a coding agent; ask the person`);
      continue;
    }
    try {
      const open = execFileSync('gh', ['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number,url', '--jq', '.[] | "#\\(.number) \\(.url)"'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
      for (const pr of open.split('\n').filter(Boolean)) {
        problems.push(`${branch} is the head of open PR ${pr}: delete it once the PR has merged (\`git\`, After the merge)`);
      }
    } catch (error) {
      const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim().split('\n')[0];
      problems.push(`Couldn't check that no open PR has ${branch} as its head (gh: ${said}): delete it once gh answers`);
    }
  }

  problems.push(...deletesOutside(line, process.cwd(), real(root), listedClones(root, wow)));

  // The project's own rules, in a file the sync never writes
  const local = join(root, 'scripts/gate.local.ts');
  if (existsSync(local)) {
    const more = (await import(pathToFileURL(local).href)).default as LocalGate;
    problems.push(...await more({ command, pr: (prs[0]?.verb as 'create' | 'ready' | undefined) ?? null, root }));
  }

  if (problems.length) {
    // Each said once: an unknown WOW.md's note is already on stderr
    const rest = [...new Set(problems)].filter((problem) => problem !== wow.note);
    if (rest.length) console.error(rest.map((problem) => `- ${problem}`).join('\n'));
    return 2;
  }
  return 0;
}

/** What each `git push` in the command does to its remote's branches: those it deletes (after --delete
 * or -d and the remote, or a refspec with nothing before its colon) and those it forces (--force, -f,
 * --force-with-lease, a +refspec, --mirror, --all with a force; with no refspec, the current branch;
 * the default branch where a forced pattern, expanded from the checkout's refs, reaches it); and, where
 * a push that forces or deletes names its remote or a refspec through what the shell expands, that it
 * can't be checked. Its words are read where the shell runs them (command-line.ts). */
function pushes(line: Line): { deleted: string[]; forced: string[]; unread: string[] } {
  const deleted: string[] = [];
  const forced: string[] = [];
  const unread: string[] = [];
  const branch = (ref: string) => ref.replace(/^refs\/heads\//, '');
  for (const { words: all } of line.commands) {
    if (all[0]?.value !== 'git') continue;
    const k = subcommand(all);
    if (all[k]?.value !== 'push') continue;
    const words = all.slice(k + 1);
    let [deletes, force, mirror, everything] = [false, false, false, false];
    const positional: Word[] = [];
    for (let i = 0; i < words.length; i++) {
      const word = words[i].value;
      if (word === '--delete') deletes = true;
      else if (/^--force(-with-lease(=.*)?)?$/.test(word)) force = true;
      else if (word === '--mirror') mirror = true;
      else if (word === '--all' || word === '--branches') everything = true;
      else if (/^(-o|--push-option|--repo|--receive-pack|--exec)$/.test(word)) i++;
      else if (/^-[a-zA-Z]+$/.test(word)) {
        if (word.includes('d')) deletes = true;
        if (word.includes('f')) force = true;
      } else if (!word.startsWith('-')) positional.push(words[i]);
    }
    const specs = positional.slice(1).map((word) => word.value);
    const reaches = deletes || force || mirror || specs.some((spec) => /^\+|^:/.test(spec));
    if (reaches && positional.some((word) => word.expands)) {
      unread.push(`git push ${words.map((word) => word.raw).join(' ')} can't be checked before the command runs: a variable or $(…) names what it forces or deletes; write the branch's name`);
      continue;
    }
    if (mirror || (everything && force)) forced.push(defaultBranch());
    else if (!specs.length && force) forced.push(currentBranch());
    for (const spec of specs) {
      if (deletes) {
        deleted.push(branch(spec));
        continue;
      }
      const plus = spec.startsWith('+');
      const [source, target = source] = spec.slice(plus ? 1 : 0).split(/:(.*)/s);
      if (!source) deleted.push(branch(target));
      else if (!force && !plus) continue;
      else if (target.includes('*')) {
        // A pattern, expanded as git does: each local ref its source matches goes to its destination with
        // the * replaced by what matched. *:* reaches main, refs/heads/*:* a ref named main beside it.
        const main = defaultBranch();
        const pattern = new RegExp(`^${source.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('(.*)')}$`);
        const reaches = (ref: string) => {
          const matched = pattern.exec(ref);
          return !!matched && target.replace('*', () => matched[1]) === `refs/heads/${main}`;
        };
        // Refs git couldn't list are taken to reach it
        if (localRefs()?.some(reaches) ?? true) forced.push(main);
      } else forced.push(target === 'HEAD' ? currentBranch() : branch(target));
    }
  }
  return { deleted, forced, unread };
}

/** The branch the remote's HEAD names (origin's), main where the checkout doesn't know it */
function defaultBranch(): string {
  try {
    return execFileSync('git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().replace(/^origin\//, '');
  } catch {
    return 'main';
  }
}

/** Every ref the checkout holds, by its full name: what a push's pattern can match; null where git can't say */
function localRefs(): string[] | null {
  try {
    return execFileSync('git', ['for-each-ref', '--format=%(refname)'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  } catch {
    return null;
  }
}

function currentBranch(): string {
  try {
    return execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

/** A clone WOW.md's repos: lists: its repository, its path as written, and where it leads */
interface Listed { name: string; path: string; dir: string }

/** The clones WOW.md's repos: lists, each where it leads from the root; none where the list doesn't read,
 * which the sync names (repos.ts) */
function listedClones(root: string, wow: Settings): Listed[] {
  try {
    return [...repos(wow)].map(([name, path]) => ({ name, path, dir: real(resolve(root, path)) }));
  } catch {
    return [];
  }
}

/** The problems with each rm -rf, git clean -f and git reset --hard in the command that reaches outside
 * the repository's root (digib/wow#220): another checkout, ~ or / are never a session's to delete. Within the
 * root they pass, and so does the temp directory, where a session keeps its scratch files, and a clone
 * WOW.md's repos: lists, once its origin is the repository listed, read only for a deletion that
 * reaches it (digib/wow-core#220); rm -rf of the root itself, a clone's, or a directory holding the
 * root, doesn't. A path the gate can't read before the shell
 * expands it (a variable, ~user, $(…), a brace or a parenthesis, a glob outside the root or one that can match it, a cd into a glob before it) is refused, saying so. Each command is
 * read where the shell runs it, from the directory a `cd` before it in the same command left. */
/** Where a word leads from a directory, its links followed, or null where the gate can't tell */
function where(word: Word, from: string | null): string | null {
  if (word.expands) return null;
  let path = word.value;
  if (word.tilde) {
    if (!/^~(\/|$)/.test(path)) return null;
    path = homedir() + path.slice(1);
  }
  if (word.glob) {
    // Only what's before the first glob's directory is known, and .* may match ..; a .. after a glob
    // climbs from what it matched, a link's parent among them (#26)
    if (path.split('/').some((part) => /^\.[^/]*[*?[]/.test(part))) return null;
    const known = path.slice(0, path.slice(0, path.search(/[*?[]/)).lastIndexOf('/') + 1);
    if (path.slice(known.length).split('/').includes('..')) return null;
    path = known || '.';
  }
  if (!isAbsolute(path) && from === null) return null;
  return follow(from ?? '/', path);
}

/** The directory each command runs in, null where the gate can't tell: a `cd` changes its shell's for
 * what that shell runs after, and a new shell (a subshell, a substitution, bash -c) starts where its
 * parent was */
function directories(line: Line, cwd: string): Map<Command, string | null> {
  const dirs = new Map<number, string | null>([[0, cwd]]);
  const dirOf = (scope: number): string | null => {
    if (!dirs.has(scope)) dirs.set(scope, dirOf(line.parents.get(scope) ?? 0));
    return dirs.get(scope)!;
  };
  const found = new Map<Command, string | null>();
  for (const command of line.commands) {
    const dir = dirOf(command.scope);
    found.set(command, dir);
    const [name, ...args] = command.words;
    if (name?.value !== 'cd' && name?.value !== 'pushd') continue;
    // Its options (-P, -L, --) come before the directory, - alone being the last one (#26)
    const options = args.findIndex((arg) => !arg.value.startsWith('-') || arg.value === '-' || arg.value === '--');
    const target = args[options < 0 ? args.length : args[options].value === '--' ? options + 1 : options];
    // A cd into a glob lands where its match is, which the gate can't know (#26)
    dirs.set(command.scope, !target || target.value === '~' ? homedir() : target.value === '-' || target.glob ? null : where(target, dir));
  }
  return found;
}

function deletesOutside(line: Line, cwd: string, root: string, clones: Listed[] = []): string[] {
  const problems: string[] = [];
  const temp = [...new Set([tmpdir(), '/tmp', '/private/tmp'].map(real))];
  const within = (path: string, base: string) => path.startsWith(base === sep ? base : base + sep) && path !== base;
  // Why each listed clone a deletion reaches can't be deleted in, '' where it can: its origin read once
  const checked = new Map<Listed, string>();
  const why = (clone: Listed) => {
    if (!checked.has(clone)) checked.set(clone, unreadable(root, clone.name, clone.path) ?? '');
    return checked.get(clone)!;
  };
  // The deepest listed clone holding the path, so one listed within another is judged by its own origin
  const clone = (path: string) => clones.filter((one) => path === one.dir || within(path, one.dir)).sort((a, b) => b.dir.length - a.dir.length)[0];
  const inRoot = (path: string) => path === root || within(path, root) || temp.some((dir) => within(path, dir));
  // Where a path reached outside the root is in a listed clone that isn't that repository's, the problem
  const notClone = (said: string, path: string): string | undefined => {
    const found = inRoot(path) ? undefined : clone(path);
    const wrong = found && why(found);
    return wrong ? `${said} reaches ${found.path}, which WOW.md's repos: lists as ${found.name}, but ${wrong.replace(/: .*$/s, '')}: delete there once it's that repository's clone, or ask the person to run it` : undefined;
  };
  const allowed = (path: string) => inRoot(path) || !!clone(path);
  const at = directories(line, cwd);

  /** Whether a glob from its base, a directory holding the root, can match the directory on the way to
   * it: ../ev* from events can, ../other* can't (#26) */
  const reaches = (glob: string, base: string): boolean => {
    if (!within(root, base)) return false;
    const next = root.slice(base === sep ? 1 : base.length + 1).split(sep)[0];
    const part = glob.slice(glob.slice(0, glob.search(/[*?[]/)).lastIndexOf('/') + 1).split('/')[0];
    return matchesGlob(next, part.replace(/\[\^/g, '[!'));
  };

  for (const command of line.commands) {
    const [name, ...args] = command.words;
    if (!name) continue;
    const dir = at.get(command) ?? null;
    if (name.value === 'rm') {
      const flags = args.filter((arg, at) => arg.value.startsWith('-') && !args.slice(0, at).some((before) => before.value === '--'));
      const recursive = flags.some((flag) => flag.value === '--recursive' || /^-[a-zA-Z]*[rR]/.test(flag.value));
      const force = flags.some((flag) => flag.value === '--force' || /^-[a-zA-Z]*f/.test(flag.value));
      if (!recursive || !force) continue;
      for (const arg of args.filter((arg) => !flags.includes(arg) && arg.value !== '--')) {
        const said = `rm -rf ${arg.value}`;
        const path = where(arg, dir);
        // A glob matches only within what's before it: rm -rf * at the root leaves the root and .git,
        // but rm -rf ../* can match the root, even where the temp directory holds it (#26)
        const wrong = path === null ? undefined : notClone(said, path);
        if (path === null || (arg.glob && (!allowed(path) || reaches(arg.value, path)))) problems.push(unchecked(said));
        else if (wrong) problems.push(wrong);
        else if (arg.glob) continue;
        else if (path === root || within(root, path)) problems.push(`${said} removes the repository's root (${root}) with it: delete what's within it, or ask the person to run it`);
        else if (!inRoot(path) && clones.some((one) => one.dir === path)) problems.push(`${said} removes ${clone(path)!.name}'s clone (${path}) with it: delete what's within it, or ask the person to run it`);
        else if (!allowed(path)) problems.push(outside(said, root));
      }
    } else if (name.value === 'git') {
      let at: string | null = dir;
      const j = subcommand(command.words) - 1;
      for (let k = 0; k < j; k++) if (args[k].value === '-C') at = args[k + 1] ? where(args[++k], at) : at;
      const [sub, ...rest] = args.slice(j);
      const clean = sub?.value === 'clean' && rest.some((arg) => arg.value === '--force' || /^-[a-zA-Z]*f/.test(arg.value));
      const reset = sub?.value === 'reset' && rest.some((arg) => arg.value === '--hard');
      if (!clean && !reset) continue;
      const said = `git ${sub.value} ${rest.map((arg) => arg.value).join(' ')}`.trim();
      if (at === null) {
        problems.push(unchecked(said));
        continue;
      }
      const paths = clean ? rest.filter((arg, k) => !arg.value.startsWith('-') && !/^(-e|--exclude)$/.test(rest[k - 1]?.value ?? '')) : [];
      const reached = [at, ...paths.map((arg) => where(arg, at))];
      const wrong = reached.map((path) => path && notClone(said, path)).find(Boolean);
      if (reached.includes(null)) problems.push(unchecked(said));
      else if (wrong) problems.push(wrong);
      else if (!reached.every((path) => allowed(path as string))) problems.push(outside(`${said} in ${at}`, root));
    }
  }
  return problems;
}

function outside(said: string, root: string): string {
  return `${said} reaches outside the repository (${root}): delete only within it, a clone \`WOW.md\`'s \`repos:\` lists, or the temp directory, or ask the person to run it`;
}

function unchecked(said: string): string {
  return `${said} can't be checked before the command runs (a variable, ~user, $(…), a brace or a parenthesis, a glob outside the root or one that can match it, or a cd into a glob before it): write the literal path`;
}

/** The problem where gh, as the command's own variables sign it in, isn't the agents' account: a
 * person's login, or one gh can't name, which is never taken for the right one */
function notAgents(agents: string, env: Record<string, string>): string[] {
  const fix = "Stop and ask the person to sign the agents' gh in (`adoption`'s `agents-account.md`)";
  try {
    const login = execFileSync('gh', ['api', 'user', '--jq', '.login'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } }).trim();
    if (login.toLowerCase() === agents.toLowerCase()) return [];
    return [`gh is signed in as ${login || 'no one'}, not ${agents}, the agents' account WOW.md names: an agent's PR is that account's, for a person to approve. ${fix}`];
  } catch (error) {
    const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim().split('\n')[0];
    return [`Couldn't tell which account gh is signed in as (gh: ${said}): an agent's PR is the agents' account's, ${agents}. ${fix}`];
  }
}

/** The project's files holding its coding agents' settings, where its own sit beside wow's entries */
async function agentSettings(wow: Settings): Promise<string[]> {
  // Settings unknown exempt none: the strictest (GH-5)
  if (wow.from === 'unknown') return [];
  const loaded = await Promise.all(codingAgents(wow).agents.map((name) => adapter(name)));
  return loaded.flatMap((one) => typeof one === 'string' ? [] : one.settings);
}

/** The file's path in its repository where that repository's record of the sync (.wow/version) lists it with
 * wow's hash, its agents' settings, its own beside the gate's hooks, aside. The repository is the one
 * the file is in, whichever the session started in, so a sibling's copies are held too (digib/wow-core#220). The record, not the stamp: a copy the
 * project skipped keeps its stamp and is its own, and so is one it kept from before wow, listed with
 * no hash until it's reconciled (digib/wow#272), as the pre-commit hook's `synced` lets it through. wow, whose
 * files are the sources, has no record. Paths through a link (.claude/skills) are the files they
 * lead to. */
async function syncedCopy(file: string): Promise<string | undefined> {
  if (!file) return undefined;
  const path = real(resolve(file));
  const root = repository(dirname(path));
  const record = root && join(root, '.wow/version');
  if (!record || !existsSync(record)) return undefined;
  const at = relative(root, path).split(sep).join('/');
  if (!recorded(readFileSync(record, 'utf8')).get(at)) return undefined;
  return (await agentSettings(settings(join(root, 'WOW.md')))).includes(at) ? undefined : at;
}

/** The root of the repository a directory is in, its nearest one that's there asked, with its links
 * followed; undefined outside any. Its config runs no program of its own here (core.fsmonitor) */
function repository(dir: string): string | undefined {
  let at = dir;
  while (!existsSync(at) && dirname(at) !== at) at = dirname(at);
  try {
    return real(execFileSync('git', ['-C', at, '-c', 'core.fsmonitor=false', 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch {
    return undefined;
  }
}

/** Where a path leads from a directory as the shell finds it: each .. climbs from where the links before
 * it led, not from the path as written, so link/.. is the link's target's parent (digib/wow-core#220) */
function follow(from: string, path: string): string {
  let at = isAbsolute(path) ? sep : from;
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    at = part === '..' ? dirname(real(at)) : join(at, part);
  }
  return real(at);
}

/** A path with its links followed, a file not written yet through the nearest directory that is */
function real(path: string): string {
  try { return realpathSync(path); } catch { return dirname(path) === path ? path : join(real(dirname(path)), basename(path)); }
}

/** A body file's text, found from the directory its command runs in, or why it can't be read before the
 * command runs: a variable, ~, a directory the gate can't tell or a file the same command writes aren't
 * there yet, since the gate runs before the shell */
function bodyFile(path: Word, dir: string | null): string | { problem: string } {
  const file = dir === null ? '' : resolve(dir, path.value);
  if (path.expands || path.tilde || !file || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    return { problem: `The body file ${path.value} can't be read before the command runs: write it first, then pass its literal path to --body-file` };
  }
  return readFileSync(file, 'utf8');
}

/** What holds a draft from being marked ready (digib/wow-core#30): the PR it names, by its number,
 * branch or address wherever it stands, or the current branch's, has the body the template asks for,
 * and the check passed on its head commit, which the checkout must hold */
function ready(one: Gh, check: string, template: string[], named: string[]): string[] {
  const selector = positional(one.args)[0];
  if (selector?.expands) return [`The PR ${selector.value} can't be read before the command runs: name it by its number, branch or URL`];
  const { unread } = target(one);
  if (unread) return [`The repository ${unread.value} can't be read before the command runs: write it as owner/name`];
  const repo = one.repo && !one.repo.expands ? ['-R', one.repo.value] : [];
  let pr: { body: string; headRefOid: string };
  try {
    pr = JSON.parse(execFileSync('gh', ['pr', 'view', ...(selector ? [selector.value] : []), ...repo, '--json', 'body,headRefOid'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (error) {
    const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim().split('\n')[0];
    return [`Couldn't read the PR to mark ready (gh: ${said}): name it by its number, branch or URL once gh answers`];
  }
  const problems: string[] = [];
  const head = pr.headRefOid.slice(0, 7);
  if (check) {
    let tree = '';
    try {
      tree = execFileSync('git', ['rev-parse', '-q', '--verify', `${pr.headRefOid}^{tree}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      problems.push(`The PR's head commit (${head}) isn't in this checkout: fetch it, and run ${RUNNER} on it`);
    }
    if (tree && lastPassed() !== tree) problems.push(`${check} hasn't passed on the PR's head commit (${head}): run ${RUNNER}`);
  }
  problems.push(...bodyProblems('pr', pr.body, template, named));
  return problems;
}
