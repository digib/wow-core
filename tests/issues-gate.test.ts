// issues' gate (.agents/skills/issues/gate.ts): a public repository's body for GitHub never cites a
// private repository's issue (issues, Citing issues), asked of a fake gh
/**
 * @covers AC.1.1.1 AC.1.1.2 AC.1.1.3 AC.1.1.4 AC.1.1.5 AC.29.3.3
 */
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import gate, { MOST } from '../.agents/skills/issues/gate.ts';
import { fakeGh, scratch, sibling } from './helpers.ts';

// A fake gh: `gh api repos/<owner>/<repo> --jq .private` answers what the file <owner>_<repo> in `repos`
// holds, or fails as GitHub does for a repository it can't find; where `fail` is there, it fails saying that
const gh = fakeGh((fake) => `if [ -f "${fake}/fail" ]; then cat "${fake}/fail" >&2; exit 1; fi
file="${fake}/repos/$(printf '%s' "$2" | sed 's|^repos/||; s|/|_|')"
if [ -f "$file" ]; then cat "$file"; else echo 'gh: Not Found (HTTP 404)' >&2; exit 1; fi
`);
mkdirSync(join(gh.dir, 'repos'));
const visibility = (repo: string, isPrivate: boolean) => writeFileSync(join(gh.dir, 'repos', repo.replace('/', '_')), `${isPrivate}\n`);
visibility('example/events', false);
visibility('example/shop', false);
visibility('example/plans', true);
visibility('example/notes', true);
// Safe for the whole file: node --test runs each test file in its own process
process.env.PATH = gh.env.PATH;

/** A repository whose WOW.md names it, with more settings */
function repository(repo: string, more = ''): string {
  const dir = scratch();
  writeFileSync(join(dir, 'WOW.md'), `---\nrepo: ${repo}\n${more}---\n`);
  return dir;
}
const publicOne = repository('example/events');
const says = (text: string, root = publicOne) => gate.body(text, root);

test("a public repository's body citing a private repository's issue is refused, as owner/repo#n or as its address", () => {
  const [problem] = says('Decided in example/plans#12.');
  assert.match(problem, /example\/plans#12 cites a private repository's issue/);
  assert.match(problem, /general words/);
  assert.match(says('See https://github.com/example/plans/issues/12 and example/plans#14.')[0], /example\/plans/);
  assert.equal(says('See https://github.com/example/plans/issues/12 and example/plans#14.').length, 1, 'one line a repository');
  assert.match(says('The fix is in https://github.com/example/notes/pull/3.')[0], /example\/notes/);
  assert.match(says('And https://www.github.com/example/notes/issues/5.')[0], /example\/notes/);
});

test('a repository GitHub can\'t find is refused too: its readers can\'t open it either', () => {
  assert.match(says('Moved to example/gone#4.')[0], /example\/gone#4 .*can't be opened/);
});

test('a public repository\'s issue passes, and so does any citation from a private repository', () => {
  assert.deepEqual(says('Follows example/shop#3, and this one\'s own #5 and example/events#6.'), []);
  assert.deepEqual(says('Decided in example/plans#12.', repository('example/notes')), []);
  assert.deepEqual(says('Its own, as Example/Events#7, cites no other.'), []);
});

test('a domain, a version, a relative path or a line in a file is no citation', () => {
  gh.forget();
  assert.deepEqual(says('See example.com/page#3, v1.2/x#4, ../..#1, foo/..#2 and https://github.com/example/plans/blob/main/a.ts#L3.'), []);
  assert.equal(gh.calls(), '');
});

test('more other repositories than the gate checks are refused without asking about each', () => {
  gh.forget();
  const many = Array.from({ length: MOST + 1 }, (_, i) => `example/r${i}#1`).join(', ');
  assert.match(says(many)[0], new RegExp(`cites ${MOST + 1} other repositories`));
  assert.equal(gh.calls(), '');
});

test("with WOW.md's cite-private on, a private repository's issue is let through without asking GitHub", () => {
  gh.forget();
  assert.deepEqual(says('Decided in example/plans#12.', repository('example/events', 'cite-private: on\n')), []);
  assert.equal(gh.calls(), '');
  assert.deepEqual(says('Decided in example/plans#12.', repository('example/events', 'cite-private: off\n')).length, 1);
  assert.match(says('Decided in example/plans#12.', repository('example/events', 'cite-private: yes\n'))[0], /cite-private "yes": on or off/);
});

test('a body citing no other repository asks GitHub nothing', () => {
  gh.forget();
  assert.deepEqual(says('Closes #12. Placeholders such as owner/repo#n and `example/plans#<n>` cite nothing.'), []);
  assert.equal(gh.calls(), '');
});

test('GitHub refusing or not answering is said, never taken for an answer', () => {
  writeFileSync(join(gh.dir, 'fail'), 'gh: Resource not accessible by integration (HTTP 403)\n');
  try {
    assert.match(says('Decided in example/plans#12.')[0], /refused .*metadata: read/);
    writeFileSync(join(gh.dir, 'fail'), 'gh: API rate limit exceeded for installation (HTTP 403)\n');
    assert.match(says('Decided in example/plans#12.')[0], /rate limit .*try again once it resets/);
    writeFileSync(join(gh.dir, 'fail'), 'error connecting to api.github.com\n');
    assert.match(says('Decided in example/plans#12.')[0], /Couldn't tell .*error connecting/);
  } finally {
    rmSync(join(gh.dir, 'fail'));
  }
  assert.match(says('Decided in example/plans#12.', repository('example/unknown'))[0], /Couldn't tell whether example\/unknown is public/);
});

test("a body written to another repository is judged against it: its own citations, its visibility, its cite-private (AC.29.3.3)", () => {
  // Its own issue, from a session whose project is private, public, or one the account can't read
  for (const from of [repository('example/plans'), publicOne, repository('example/gone')]) {
    gh.forget();
    assert.deepEqual(gate.body('Follows example/shop#3 and https://github.com/example/shop/issues/4.', from, 'example/shop'), [], from);
    assert.equal(gh.calls(), '', 'a citation of its own asks GitHub nothing');
  }
  // A private target: any citation passes, the session's project not asked
  gh.forget();
  assert.deepEqual(gate.body('Decided in example/notes#2.', publicOne, 'example/plans'), []);
  assert.doesNotMatch(gh.calls(), /repos\/example\/events/);
  // A public target: the session's cite-private doesn't reach it, and the refusal names it
  const [problem] = gate.body('Decided in example/notes#2.', repository('example/plans', 'cite-private: on\n'), 'example/shop');
  assert.match(problem, /example\/notes#2 cites a private repository's issue from example\/shop, a public one/);
  assert.match(gate.body('Decided in example/notes#2.', publicOne, 'example/unknown')[0], /Couldn't tell whether example\/unknown is public/);
  // A clone repos: lists, readable: its own WOW.md's cite-private, as its origin/HEAD has it
  const product = scratch();
  sibling(join(product, 'shop'), 'git@github.com:example/shop.git', { 'WOW.md': '---\nrepo: example/shop\ncite-private: on\n---\n' });
  mkdirSync(join(product, 'events'));
  writeFileSync(join(product, 'events/WOW.md'), '---\nrepo: example/events\nrepos:\n  example/shop:\n---\n');
  assert.deepEqual(gate.body('Decided in example/notes#2.', join(product, 'events'), 'example/shop'), []);
  // Listed, but no clone there: off, the strictest
  mkdirSync(join(product, 'shop-elsewhere'));
  writeFileSync(join(product, 'shop-elsewhere/WOW.md'), '---\nrepo: example/events\ncite-private: on\nrepos:\n  example/shop: ../nowhere\n---\n');
  assert.equal(gate.body('Decided in example/notes#2.', join(product, 'shop-elsewhere'), 'example/shop').length, 1);
  // The session's own repository named is the session's own, as before
  assert.deepEqual(gate.body('Decided in example/plans#12.', repository('example/events', 'cite-private: on\n'), 'Example/Events'), []);
});
