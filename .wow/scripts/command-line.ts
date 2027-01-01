// The one reading of a command line that the gate's checks share (digib/wow-core#184): each command
// the shell runs, wherever it runs it (after &&, ||, ;, |, & or a new line; in a group, a subshell, a
// function's body or a case arm; behind !, env, time, nohup, command, exec, sudo and the variables set
// before it; inside $(…), backticks and <(…), bare, in double quotes or in an unquoted heredoc's body;
// and in the text bash -c, sh -c or eval is given), each with its words as the shell passes them on,
// its quotes and escapes removed, and what the gate can't know of each before the shell runs. Quoted
// text, a quoted heredoc's body and a comment only name commands. It's not a shell: what it can't
// follow (an unterminated quote, arithmetic) is read as far as it goes, never thrown. What it can't
// see at all (a script's own commands, xargs, find -exec, ssh, an alias or a function defined in an
// earlier command, text that is wholly a variable) adoption's gate.md names.

/** A word of a command as the shell passes it on: `expands` where it holds a variable or a command's
 * output the gate can't know before the shell runs, `glob` where an unquoted *, ? or [ is in it,
 * `tilde` where it starts with an unquoted ~, `quoted` where any of it was quoted or escaped */
export interface Word { value: string; raw: string; expands: boolean; glob: boolean; tilde: boolean; quoted: boolean }

/** A command the shell runs: its name and arguments, past the variables set before it and the commands
 * it runs behind (env, sudo, time …), which `assigns` holds; its offsets in the line; `text` where it
 * was read from the text bash -c, sh -c or eval was given, whose offsets are that command's; and the
 * shell it runs in, a subshell, a substitution and bash -c each their own */
export interface Command { words: Word[]; assigns: { name: string; word: Word }[]; at: number; end: number; text: boolean; scope: number }

/** A command line read: its commands in the order the shell reaches their ends, the operators between
 * them with their offsets (&&, ||, ;, |, & and a new line), and each shell's parent */
export interface Line { commands: Command[]; ops: { at: number; op: string }[]; parents: Map<number, number>; deep: boolean }

/** How deep the text of bash -c, sh -c and eval is read, each level read again inside the last */
export const DEEPEST = 4;

const ASSIGN = /^([A-Za-z_]\w*)(?:\[[^\]]*\])?\+?=/;
/** Words that start or end a compound command, read where a command's name would be */
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', '{', '}', '!', 'esac']);
const REDIRECT = /^(?:\d+|\{\w+\})?(?:<<-|<<<|<<|<>|>>|>&|<&|>\||&>>|&>|<|>)/;

export function read(line: string): Line {
  const out: Line = { commands: [], ops: [], parents: new Map(), deep: false };
  new Reader(line, out, { base: 0, text: false, depth: 0, counter: { next: 1 } }).list('eof', 0);
  return out;
}

interface Shared { base: number; text: boolean; depth: number; counter: { next: number } }
interface Draft { words: Word[]; assigns: Word[]; at: number; end: number }

class Reader {
  i = 0;
  heredocs: { tag: string; tabs: boolean; quoted: boolean }[] = [];
  src: string;
  out: Line;
  shared: Shared;
  constructor(src: string, out: Line, shared: Shared) {
    this.src = src;
    this.out = out;
    this.shared = shared;
  }

  scope(parent: number): number {
    const scope = this.shared.counter.next++;
    this.out.parents.set(scope, parent);
    return scope;
  }

  op(op: string): void {
    if (!this.shared.text) this.out.ops.push({ at: this.shared.base + this.i, op });
  }

  /** The commands up to `stop`: a closing ), the end of a case arm (;; or esac), or the end */
  list(stop: ')' | 'case' | 'eof', scope: number): string {
    const { src } = this;
    let draft: Draft = { words: [], assigns: [], at: -1, end: -1 };
    let functionName = false;
    const finish = () => {
      this.emit(draft, scope);
      draft = { words: [], assigns: [], at: -1, end: -1 };
    };
    while (this.i < src.length) {
      const c = src[this.i];
      if (c === ' ' || c === '\t' || c === '\r') { this.i++; continue; }
      if (c === '\\' && (src[this.i + 1] === '\n' || src.startsWith('\r\n', this.i + 1))) { this.i += src[this.i + 1] === '\n' ? 2 : 3; continue; }
      if (c === '#') {
        const to = src.indexOf('\n', this.i);
        this.i = to < 0 ? src.length : to;
        continue;
      }
      if (c === '\n') {
        finish();
        this.op('\n');
        this.i++;
        this.bodies(scope);
        continue;
      }
      if (stop === 'case' && /^;(;&?|&)/.test(src.slice(this.i, this.i + 3))) {
        finish();
        this.op(';');
        this.i += /^;;&/.test(src.slice(this.i, this.i + 3)) ? 3 : 2;
        return ';;';
      }
      const two = src.slice(this.i, this.i + 2);
      if (two === '&&' || two === '||' || two === '|&') {
        finish();
        this.op(two === '|&' ? '|' : two);
        this.i += 2;
        continue;
      }
      if (c === ';' || c === '|' || (c === '&' && src[this.i + 1] !== '>')) {
        finish();
        this.op(c);
        this.i++;
        continue;
      }
      if (c === ')') {
        finish();
        this.i++;
        if (stop === ')') return ')';
        continue;
      }
      if (c === '(') {
        if (src[this.i + 1] === '(' && !draft.words.length && !draft.assigns.length) {
          // An arithmetic command, ((n++)): only the substitutions in it run
          this.skim(scope, this.i + 2, 2);
          continue;
        }
        if (draft.words.length === 1 && /^\(\s*\)/.test(src.slice(this.i))) {
          // name() { …; }: a function's definition, its body read as the commands it holds
          draft.words = [];
          this.i = src.indexOf(')', this.i) + 1;
          continue;
        }
        finish();
        this.i++;
        this.list(')', this.scope(scope));
        continue;
      }
      const redirect = (c === '<' || c === '>') && src[this.i + 1] === '(' ? null : REDIRECT.exec(src.slice(this.i, this.i + 16));
      if (redirect) {
        this.i += redirect[0].length;
        while (src[this.i] === ' ' || src[this.i] === '\t') this.i++;
        const target = this.word(scope);
        if (/<<-?$/.test(redirect[0]) && target) {
          this.heredocs.push({ tag: target.value, tabs: redirect[0].endsWith('-'), quoted: target.quoted });
        }
        continue;
      }
      const at = this.i;
      const word = this.word(scope);
      if (!word) { this.i++; continue; }
      if (functionName) {
        functionName = false;
        const call = /^\s*\(\s*\)/.exec(src.slice(this.i));
        if (call) this.i += call[0].length;
        continue;
      }
      if (!draft.words.length && !word.quoted) {
        if (word.value === 'esac' && stop === 'case') { finish(); return 'esac'; }
        if (KEYWORDS.has(word.value)) { finish(); continue; }
        if (word.value === 'function') { functionName = true; continue; }
        if (word.value === 'case') { finish(); this.arms(scope); continue; }
      }
      if (draft.at < 0) draft.at = at;
      draft.end = this.i;
      if (!draft.words.length && ASSIGN.test(word.raw)) draft.assigns.push(word);
      else draft.words.push(word);
    }
    finish();
    return 'eof';
  }

  /** A case's word, `in`, then each arm: its pattern to its ), then its commands to ;; or esac */
  arms(scope: number): void {
    const { src } = this;
    for (;;) {
      while (/\s/.test(src[this.i] ?? '')) this.i++;
      if (this.i >= src.length) return;
      const word = this.word(scope);
      if (!word) { this.i++; continue; }
      if (word.value === 'in' && !word.quoted) break;
    }
    for (;;) {
      while (/[\s;]/.test(src[this.i] ?? '')) this.i++;
      if (this.i >= src.length) return;
      if (/^esac(?=[\s;&|)]|$)/.test(src.slice(this.i))) { this.i += 4; return; }
      if (src[this.i] === '(') this.i++;
      // The pattern, to its unquoted )
      while (this.i < src.length && src[this.i] !== ')') {
        if (src[this.i] === '\\') this.i += 2;
        else if (src[this.i] === "'" || src[this.i] === '"') {
          const close = src.indexOf(src[this.i], this.i + 1);
          this.i = close < 0 ? src.length : close + 1;
        } else this.i++;
      }
      this.i++;
      if (this.list('case', scope) !== ';;') return;
    }
  }

  /** After a new line, each heredoc's body to its tag on a line of its own: an unquoted one's command
   * substitutions are run, a quoted one's text only */
  bodies(scope: number): void {
    const { src } = this;
    for (const { tag, tabs, quoted } of this.heredocs.splice(0)) {
      const found = new RegExp(`^${tabs ? '\\t*' : ''}${tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\r?$`, 'm').exec(src.slice(this.i));
      const end = found ? this.i + found.index : src.length;
      if (!quoted) this.double(scope, end);
      this.i = found ? Math.min(src.length, end + found[0].length + 1) : src.length;
    }
  }

  /** A word, from here to the first blank or operator outside quotes; undefined where none starts here */
  word(scope: number): Word | undefined {
    const { src } = this;
    const start = this.i;
    const word: Word = { value: '', raw: '', expands: false, glob: false, tilde: src[start] === '~', quoted: false };
    let braced = false;
    while (this.i < src.length) {
      const c = src[this.i];
      if ((c === '<' || c === '>') && src[this.i + 1] === '(') {
        // A process substitution: its commands run
        const from = this.i;
        this.i += 2;
        this.list(')', this.scope(scope));
        word.value += src.slice(from, this.i);
        word.expands = true;
        continue;
      }
      if (/[\s;&|<>)]/.test(c)) break;
      if (c === '(' && /^\(\s*\)/.test(src.slice(this.i)) && /^[\w.:-]+$/.test(word.value)) break;
      if (c === '(') {
        // In a word, zsh's qualifier or alternation, or an array's assignment: what it matches isn't known,
        // and the substitutions in it run
        const from = this.i;
        this.skim(scope, this.i + 1, 1);
        word.value += src.slice(from, this.i);
        word.expands = true;
      } else if (c === '\\') {
        if (src[this.i + 1] !== '\n') word.value += src[this.i + 1] ?? '';
        word.quoted = true;
        this.i += 2;
      } else if (c === "'") {
        const close = src.indexOf("'", this.i + 1);
        const to = close < 0 ? src.length : close;
        word.value += src.slice(this.i + 1, to);
        word.quoted = true;
        this.i = to + 1;
      } else if (c === '$' && src[this.i + 1] === "'") {
        word.value += this.ansi();
        word.quoted = true;
      } else if (c === '"') {
        this.i++;
        const inner = this.double(scope, '"');
        word.value += inner.value;
        word.expands ||= inner.expands;
        word.quoted = true;
      } else if (c === '$' || c === '`') {
        const part = c === '$' ? this.dollar(scope) : this.backticks(scope);
        word.value += part.text;
        word.expands ||= part.expands;
      } else {
        if (c === '*' || c === '?' || c === '[') word.glob = true;
        if (c === '{') braced = true;
        word.value += c;
        this.i++;
      }
    }
    if (this.i === start) return undefined;
    word.raw = src.slice(start, Math.min(this.i, src.length));
    // An unquoted {a,b} or {a..z} expands to words the gate can't know
    if (braced && /\{[^}'"]*(,|\.\.)/.test(word.raw)) word.expands = true;
    return word;
  }

  /** Double-quoted text to its closing quote, or a heredoc's body to its end: $ and backticks still run */
  double(scope: number, until: '"' | number): { value: string; expands: boolean } {
    const { src } = this;
    let value = '';
    let expands = false;
    const end = typeof until === 'number' ? until : src.length;
    while (this.i < end) {
      const c = src[this.i];
      if (until === '"' && c === '"') { this.i++; break; }
      if (c === '\\' && (until === '"' ? /["\\$`\n]/ : /[\\$`\n]/).test(src[this.i + 1] ?? '')) {
        if (src[this.i + 1] !== '\n') value += src[this.i + 1];
        this.i += 2;
      } else if (c === '$' || c === '`') {
        const part = c === '$' ? this.dollar(scope) : this.backticks(scope);
        value += part.text;
        expands ||= part.expands;
      } else {
        value += c;
        this.i++;
      }
    }
    return { value, expands };
  }

  /** $'…': its escapes read as the shell reads them */
  ansi(): string {
    const { src } = this;
    const escapes: Record<string, string> = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', e: '\x1b', a: '\x07', b: '\b', f: '\f', v: '\v' };
    let value = '';
    let j = this.i + 2;
    for (; j < src.length && src[j] !== "'"; j++) {
      if (src[j] === '\\' && j + 1 < src.length) value += escapes[src[++j]] ?? `\\${src[j]}`;
      else value += src[j];
    }
    this.i = j + 1;
    return value;
  }

  /** A $ and what follows it: $((…)), $(…), ${…}, a variable, or a $ alone, which is itself */
  dollar(scope: number): { text: string; expands: boolean } {
    const { src } = this;
    const from = this.i;
    if (src.startsWith('$((', this.i)) {
      this.skim(scope, this.i + 3, 2);
    } else if (src.startsWith('$(', this.i)) {
      this.i += 2;
      this.list(')', this.scope(scope));
    } else if (src.startsWith('${', this.i)) {
      this.i += 2;
      let depth = 1;
      while (this.i < src.length && depth) {
        const c = src[this.i];
        if (c === '\\') this.i += 2;
        else if (c === "'") {
          const close = src.indexOf("'", this.i + 1);
          this.i = close < 0 ? src.length : close + 1;
        } else if (c === '"') { this.i++; this.double(scope, '"'); }
        else if (c === '$' && this.i + 1 < src.length && src[this.i + 1] !== '}') this.dollar(scope);
        else if (c === '`') this.backticks(scope);
        else {
          if (c === '{') depth++;
          if (c === '}') depth--;
          this.i++;
        }
      }
    } else {
      const name = /^\$(?:[A-Za-z_]\w*|[0-9@*#?$!-])/.exec(src.slice(this.i));
      if (!name) { this.i++; return { text: '$', expands: false }; }
      this.i += name[0].length;
    }
    return { text: src.slice(from, Math.min(this.i, src.length)), expands: true };
  }

  /** `…`: its text, its \`, \\ and \$ unescaped, read as the commands it runs */
  backticks(scope: number): { text: string; expands: boolean } {
    const { src } = this;
    const from = this.i;
    let inner = '';
    let j = this.i + 1;
    for (; j < src.length && src[j] !== '`'; j++) {
      if (src[j] === '\\' && /[`\\$]/.test(src[j + 1] ?? '')) inner += src[++j];
      else inner += src[j];
    }
    this.i = Math.min(j + 1, src.length);
    new Reader(inner, this.out, { ...this.shared, base: this.shared.base + from + 1 }).list('eof', this.scope(scope));
    return { text: src.slice(from, this.i), expands: true };
  }

  /** To where the parentheses opened before `from` close, `depth` of them open: an array's words or
   * arithmetic, whose substitutions are read as the commands they run */
  skim(scope: number, from: number, depth: number): void {
    const { src } = this;
    this.i = from;
    while (this.i < src.length && depth) {
      const c = src[this.i];
      if (c === '\\') this.i += 2;
      else if (c === "'") {
        const close = src.indexOf("'", this.i + 1);
        this.i = close < 0 ? src.length : close + 1;
      } else if (c === '"') {
        this.i++;
        this.double(scope, '"');
      } else if (c === '$') this.dollar(scope);
      else if (c === '`') this.backticks(scope);
      else {
        if (c === '(') depth++;
        if (c === ')') depth--;
        this.i++;
      }
    }
    this.i = Math.min(this.i, src.length);
  }

  /** A command finished: past the commands it runs behind, and the text bash -c or eval runs read too */
  emit(draft: Draft, scope: number): void {
    // A command named by its path is the command: /usr/bin/git is git
    const bare = (list: Word[]) => list[0] && !list[0].expands && /^\/.*[^/]$/.test(list[0].value)
      ? [{ ...list[0], value: list[0].value.slice(list[0].value.lastIndexOf('/') + 1) }, ...list.slice(1)] : list;
    let words = bare(draft.words);
    const assigns = [...draft.assigns];
    const value = (k: number) => words[k]?.value ?? '';
    let split: string | undefined;
    for (;;) {
      const first = words[0];
      if (!first || (first.quoted && KEYWORDS.has(first.value))) break;
      const name = first.value;
      let k = 1;
      if (KEYWORDS.has(name) || name === 'builtin' || name === 'exec' || name === 'nohup' || name === 'coproc') {
        // exec's and nohup's options are few and take no value
        while (name === 'exec' && /^-[cl]*$/.test(value(k)) && value(k) !== '') k++;
      } else if (name === 'command') {
        // command -v and -V only look a name up
        if (/^-\w*[vV]/.test(value(k))) break;
        while (/^-p$/.test(value(k))) k++;
      } else if (name === 'time') {
        while (/^-\w+$/.test(value(k))) k++;
      } else if (name === 'nice') {
        while (value(k).startsWith('-')) k += /^(-n|--adjustment)$/.test(value(k)) ? 2 : 1;
      } else if (name === 'timeout') {
        while (value(k).startsWith('-')) k += /^-[sk]$/.test(value(k)) || /^--(signal|kill-after)$/.test(value(k)) ? 2 : 1;
        k++;
      } else if (name === 'env') {
        for (;;) {
          const word = value(k);
          if (/^(-S|--split-string)$/.test(word)) {
            // Its text is split into the command's first words
            split = [words[k + 1]?.value ?? '', ...words.slice(k + 2).map((one) => one.raw)].join(' ');
            k = words.length;
            break;
          }
          if (/^(-u|--unset|-C|--chdir)$/.test(word)) k += 2;
          else if (word === '--') { k++; break; } else if (word.startsWith('-') && word !== '-') k++;
          else if (word === '-') k++;
          else if (words[k] && ASSIGN.test(words[k].raw)) assigns.push(words[k++]);
          else break;
        }
      } else if (name === 'sudo' || name === 'doas') {
        for (;;) {
          const word = value(k);
          if (/^-[a-zA-Z]*[ugChpUrtDT]$/.test(word)) k += 2;
          else if (word === '--') { k++; break; } else if (word.startsWith('-')) k++;
          else if (words[k] && ASSIGN.test(words[k].raw)) assigns.push(words[k++]);
          else break;
        }
      } else break;
      words = bare(words.slice(k));
    }
    if (split !== undefined) {
      this.again(split, scope, false);
      return;
    }
    if (!words.length && !assigns.length) return;
    const command: Command = {
      words,
      assigns: assigns.map((word) => ({ name: ASSIGN.exec(word.raw)![1], word: { ...word, value: word.value.slice(word.value.indexOf('=') + 1), tilde: /^[^=]*=~/.test(word.raw) } })),
      at: this.shared.base + draft.at,
      end: this.shared.base + draft.end,
      text: this.shared.text,
      scope,
    };
    if (this.shared.text) [command.at, command.end] = [this.shared.base, this.shared.base];
    this.out.commands.push(command);
    const name = words[0]?.value ?? '';
    if (/^(ba|da|k|z)?sh$/.test(name)) {
      const flag = words.findIndex((word, k) => k > 0 && /^-\w*c\w*$/.test(word.value));
      const body = flag > 0 && words[flag + 1]?.value === '--' ? flag + 2 : flag + 1;
      if (flag > 0 && words[body]) this.again(words[body].value, scope, true, command.at);
    } else if (name === 'eval' && words.length > 1) {
      this.again(words.slice(1).map((word) => word.value).join(' '), scope, false, command.at);
    }
  }

  /** The text a command runs (bash -c's, eval's, env -S's) read as commands: in a shell of its own where
   * `shell`, to DEEPEST levels, past which the line is marked too deep to read */
  again(text: string, scope: number, shell: boolean, at = this.shared.base): void {
    if (this.shared.depth >= DEEPEST) {
      this.out.deep = true;
      return;
    }
    const shared = { ...this.shared, text: true, base: at, depth: this.shared.depth + 1 };
    new Reader(text, this.out, shared).list('eof', shell ? this.scope(scope) : scope);
  }
}

/** The values the flags take among a command's words, where the gate reads what follows them */
const VALUED = new Set(['-R', '--repo', '-b', '--body', '-t', '--title', '-F', '--body-file', '-B', '--base', '-H', '--head',
  '-l', '--label', '-m', '--milestone', '-p', '--project', '-r', '--reviewer', '-T', '--template', '-q', '--jq', '--json',
  '--add-label', '--remove-label', '--add-assignee', '--remove-assignee', '--add-reviewer', '--remove-reviewer',
  '--add-project', '--remove-project', '-e', '--subject', '-A', '--author', '-S', '--search', '-s', '--state', '-L', '--limit',
  '--assignee']);

/** A flag's value among a command's words, its last where it's given again, as gh takes it: the word
 * after it, after a long flag's =, or written against a short one (-Fbody.md, -F=body.md); undefined
 * where it isn't given */
export function flag(words: Word[], names: string[]): Word | undefined {
  let found: Word | undefined;
  for (let k = 0; k < words.length; k++) {
    const { value } = words[k];
    const long = names.find((name) => name.startsWith('--') && value.startsWith(`${name}=`));
    const short = names.find((name) => /^-\w$/.test(name) && value.length > 2 && value.startsWith(name));
    if (names.includes(value)) found = words[++k];
    else if (long) found = { ...words[k], value: value.slice(long.length + 1) };
    else if (short) found = { ...words[k], value: value.slice(2).replace(/^=/, '') };
  }
  return found;
}

/** Where git's subcommand stands among its words, past git's own options and the values they take */
export function subcommand(words: Word[]): number {
  let k = 1;
  while (words[k]?.value.startsWith('-')) {
    k += /^(-C|-c|--git-dir|--work-tree|--namespace|--config-env|--super-prefix)$/.test(words[k].value) ? 2 : 1;
  }
  return k;
}

/** The words that are no flag nor a flag's value, in order */
export function positional(words: Word[]): Word[] {
  return words.filter((word, k) => !word.value.startsWith('-') && !VALUED.has(words[k - 1]?.value ?? ''));
}

/** A gh command: its group (pr, issue …), its verb, its arguments, and the -R or --repo given before or after them */
export interface Gh { group: string; verb: string; args: Word[]; repo?: Word; command: Command }

export function gh(command: Command): Gh | undefined {
  const words = command.words;
  if (words[0]?.value !== 'gh') return undefined;
  let k = 1;
  let repo: Word | undefined;
  while (k < words.length && words[k].value.startsWith('-')) {
    if (/^(-R|--repo)$/.test(words[k].value)) { repo = words[k + 1]; k += 2; } else if (words[k].value.startsWith('--repo=')) { repo = { ...words[k], value: words[k].value.slice(7) }; k++; } else k++;
  }
  if (k + 1 >= words.length) return undefined;
  const args = words.slice(k + 2);
  // gh pr new and gh issue new are create's aliases
  const verb = words[k + 1].value === 'new' ? 'create' : words[k + 1].value;
  return { group: words[k].value, verb, args, repo: flag(args, ['-R', '--repo']) ?? repo, command };
}

/** owner/name in lower case, from an owner/name, an address or an SSH remote */
export const repoName = (text: string) => text.replace(/\.git$|\/$/g, '').toLowerCase().split(/[/:]/).slice(-2).join('/');

/** The repository a gh command works on, as gh reads it: an issue's or a PR's address as its selector,
 * then -R or --repo, then GH_REPO set before it. `name` is '' where it names none; `unread`
 * the word the gate can't read before the shell runs. */
export function repository(command: Gh): { name: string; unread?: Word } {
  // The address is the command's selector, its first word that's no flag; create has none
  const selector = command.verb === 'create' ? undefined : positional(command.args)[0];
  const address = selector && /^https?:\/\/(?:www\.)?github\.com\/[\w.-]+\/[\w.-]+\/(?:pull|issues)\/\d+/.test(selector.value) ? selector : undefined;
  if (address) return { name: repoName(address.value.replace(/\/(?:pull|issues)\/.*$/, '')) };
  const named = command.repo ?? command.command.assigns.findLast((set) => set.name === 'GH_REPO')?.word;
  if (!named) return { name: '' };
  if (named.expands || named.tilde) return { name: '', unread: named };
  return { name: repoName(named.value) };
}
