// issues' gate, which the check's runner and the gate load where the skill is taken
// (.wow/scripts/gates.ts): a public repository's body for GitHub cites no private repository's issue
// (SKILL.md, Citing issues), unless WOW.md's `cite-private` is on. Its readers can't open it, and the
// citation publishes the private repository's name. A repository GitHub can't find is refused too: its
// readers can't open that either.
// A body citing no other repository asks GitHub nothing, and one citing more than MOST is refused rather
// than asked about each, since a PR's body is anyone's text. What it can't see: a bare #n meant for
// another repository, a link to a repository that isn't to an issue or PR, commit messages
// (check-message.ts asks GitHub nothing there) and what's typed on GitHub.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { setting, settings } from '../../../.wow/scripts/front-matter.ts';
import type { SkillGate } from '../../../.wow/scripts/gates.ts';

/** owner/repo#n, or its address on GitHub, not inside a longer path or word: an owner is letters,
 * digits and hyphens, as GitHub's are, so a domain or a version isn't one */
const CITATION = /(?<![\w./-])(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([A-Za-z0-9-]+)\/([\w.-]+?)(?:#|\/(?:issues|pull)\/)(\d+)\b/g;
/** The most other repositories a body is checked for, a call each */
export const MOST = 20;

/** Each repository a body cites but its own, with the first citation of it, as written */
export function cited(text: string, own: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [whole, owner, repo] of text.matchAll(CITATION)) {
    const name = `${owner}/${repo}`.toLowerCase();
    if (repo === '.' || repo === '..') continue;
    if (name !== own.toLowerCase() && !found.has(name)) found.set(name, whole);
  }
  return found;
}

/** Whether GitHub says a repository is private: 'true', 'false', or what's wrong, as a sentence */
function isPrivate(repo: string, root: string): 'true' | 'false' | { problem: string } {
  try {
    const answer = execFileSync('gh', ['api', `repos/${repo}`, '--jq', '.private'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    if (answer === 'true' || answer === 'false') return answer;
    return { problem: `Couldn't tell whether ${repo} is private (gh answered '${answer}')` };
  } catch (error) {
    const said = String((error as { stderr?: string }).stderr || (error as Error).message).trim().split('\n')[0];
    if (/HTTP 404/.test(said)) return { problem: '404' };
    if (/rate limit|HTTP 429/i.test(said)) return { problem: `GitHub's rate limit stopped reading ${repo} (${said}): try again once it resets` };
    if (/SAML|SSO/.test(said)) return { problem: `gh was refused reading ${repo} (${said}): its token needs authorising for the organisation's single sign-on` };
    if (/HTTP 403|not accessible|forbidden/i.test(said)) return { problem: `gh was refused reading ${repo} (${said}): its token needs metadata: read` };
    return { problem: `Couldn't tell whether ${repo} is private (gh: ${said}): try again once gh answers` };
  }
}

export default {
  body(text: string, root: string): string[] {
    // Never by throwing: HEAD's where it doesn't parse, or unknown and so off, the strictest (GH-5)
    const wowFile = settings(join(root, 'WOW.md'));
    const allowed = setting('cite-private', 'off', wowFile);
    if (allowed === 'on') return [];
    if (allowed !== 'off') return [`WOW.md's cite-private "${allowed}": on or off (issues, Citing issues)`];
    const own = setting('repo', '', wowFile);
    const repo = /^[\w.-]+\/[\w.-]+$/.test(own) ? own : '{owner}/{repo}';
    const others = cited(text, own);
    if (!others.size) return [];
    if (others.size > MOST) return [`The body cites ${others.size} other repositories, more than the ${MOST} the gate checks: cite fewer, each as Citing issues says (issues)`];
    const ours = isPrivate(repo, root);
    if (ours === 'true') return [];
    if (typeof ours === 'object') return [ours.problem === '404' ? `Couldn't tell whether ${repo} is public: GitHub can't find it` : ours.problem];
    const problems: string[] = [];
    for (const [name, citation] of others) {
      const theirs = isPrivate(name, root);
      if (theirs === 'true') problems.push(`${citation} cites a private repository's issue from a public one: say what was decided in general words; the issue there can link this one (issues, Citing issues)`);
      else if (typeof theirs === 'object') problems.push(theirs.problem === '404' ? `${citation} can't be opened: GitHub finds no ${name}, or it's private and this account can't read it; say what was decided in general words (issues, Citing issues)` : theirs.problem);
    }
    return problems;
  },
} satisfies SkillGate & { body: (text: string, root: string) => string[] };
