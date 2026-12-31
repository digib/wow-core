/**
 * @userStory Story 5: Every open issue is placed
 * @covers AC.5.1.1
 * @userStory Story 7: The repository is set up by one script
 * @covers AC.7.1.1 AC.7.1.2 AC.7.1.3 AC.7.1.4 AC.7.1.5 AC.7.1.6 AC.7.1.7 AC.7.1.8 AC.7.1.9 AC.7.1.10 AC.7.1.11 AC.7.1.12
 */
// setup-github.ts's reading of the organisation's issue types and fields against a fake gh: the names
// where there are some, none only where GitHub answers there are none (a personal account), and a stop,
// before anything is made, on any other failure, the token refused among them, which would otherwise
// be taken for none (type labels made, fields reported missing). Its labels, autolinks and ruleset, and
// which Project it sets up: the number given, or WOW.md's, or none (digib/wow#387). What it does to the
// Project is setup-project.test.ts's.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { projectOf } from '../.wow/scripts/front-matter.ts';
import { sprintOf } from '../.wow/scripts/sprint.ts';
import { argsOf, autolinks, firstSprints, orgNames, repoWowMd, requireCheck } from '../scripts/setup-github.ts';
import { fakeGh, node } from './helpers.ts';

const gh = fakeGh((fake) => `answer="${fake}/answer"
case "$(cat "$answer")" in
  names) printf 'Task\\nBug\\n' ;;
  personal) echo "gh: Not Found (HTTP 404)" >&2; exit 1 ;;
  forbidden) echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1 ;;
  limited) echo "gh: API rate limit exceeded for user ID 1. (HTTP 403)" >&2; exit 1 ;;
  setup) case "$1 $2" in
    "api orgs/"*) [ -f "${fake}/no-types" ] && case "$*" in *issue-types*) exit 0 ;; esac; printf 'Task\\nBug\\n' ;;
    "api repos/"*/autolinks) [ -f "${fake}/no-admin" ] && { echo "gh: Not Found (HTTP 404)" >&2; exit 1; } ;;
    "label list") if [ -f "${fake}/labels" ]; then cat "${fake}/labels"; fi ;;
    "label create"|"label edit") name="$3"; d=""; while [ $# -gt 0 ]; do [ "$1" = --description ] && d="$2"; shift; done
      if [ "$name" = "$(cat "${fake}/refused" 2>/dev/null)" ] || [ \${#d} -gt 100 ]; then
        printf 'HTTP 422: Validation Failed (https://api.github.com/repos/example/events/labels)\\ndescription is too long (maximum is 100 characters)\\n' >&2; exit 1
      fi ;;
    "api graphql") case "$*" in *subIssuesSummary*) if [ -f "${fake}/epics" ]; then cat "${fake}/epics"; fi ;; *repositoryOwner*) echo '{"data":{"repositoryOwner":null}}' ;; esac ;;
  esac ;;
  links-none) ;;
  links-same) case "$*" in *POST*) ;; *) echo "APP- https://example.atlassian.net/browse/APP-<num> false" ;; esac ;;
  links-other) case "$*" in *POST*) ;; *) echo "APP- https://old.example.test/APP-<num> false" ;; esac ;;
  links-numbers) case "$*" in *POST*) ;; *) echo "TR- https://trello.com/c/<num> false" ;; esac ;;
  links-case) case "$*" in *POST*) ;; *) echo "app- https://example.atlassian.net/browse/APP-<num> false" ;; esac ;;
  links-hidden) echo "gh: Not Found (HTTP 404)" >&2; exit 1 ;;
  links-refused) echo "gh: Resource not accessible by integration (HTTP 403)" >&2; exit 1 ;;
  rules-none|rules-there|rules-refused) case "$*" in
    "api repos/example/events --jq .default_branch") echo main ;;
    *rules/branches/main*) if [ "$(cat "$answer")" = rules-there ]; then printf 'pr-body\\nwow check\\n'; fi ;;
    *POST*) cat > "${fake}/input"; if [ "$(cat "$answer")" = rules-refused ]; then echo "gh: Not Found (HTTP 404)" >&2; exit 1; fi ;;
  esac ;;
esac
`);

function answering(answer: string, read: () => void) {
  gh.forget();
  writeFileSync(join(gh.dir, 'answer'), answer);
  const path = process.env.PATH;
  process.env.PATH = gh.env.PATH;
  try { read(); } finally { process.env.PATH = path; }
}

test("reads the organisation's issue types, one a line", () => {
  answering('names', () => assert.equal(orgNames('example', 'issue-types'), 'Task\nBug'));
  assert.match(gh.calls(), /^api orgs\/example\/issue-types --jq \.\[\]\.name$/m);
});

test('has none only where GitHub answers there are none, as for a personal account', () => {
  answering('personal', () => assert.equal(orgNames('example', 'issue-fields'), ''));
});

test('stops where the token may not read them, naming the permission it needs', () => {
  answering('forbidden', () => {
    assert.throws(() => orgNames('example', 'issue-types'),
      /The token may not read example's issue types: it needs the organisation's Issue types: Read/);
    assert.throws(() => orgNames('example', 'issue-fields'), /needs the organisation's Issue fields: Read/);
  });
});

test("stops on any other failure, with gh's own message, rather than taking it for none", () => {
  answering('limited', () => assert.throws(() => orgNames('example', 'issue-types'),
    /Couldn't read example's issue types: gh: API rate limit exceeded/));
});

test('a refused read stops the setup before anything is made', () => {
  answering('forbidden', () => {
    const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', '1'], undefined, gh.env);
    assert.equal(r.status, 1);
    assert.match(r.err, /needs the organisation's Issue types: Read/);
    assert.doesNotMatch(gh.calls(), /^label /m);
  });
});

test("the sprint's length and first day from WOW.md's sprint settings, a week from Monday where it has none", () => {
  assert.deepEqual(sprintOf('---\nrepo: example/events\n---\n'), { days: 7, starts: 1 });
  assert.deepEqual(sprintOf('---\nsprint:\n  length: 2 weeks   # in step with the client\n  starts: Tuesday\n---\n'), { days: 14, starts: 2 });
  assert.deepEqual(sprintOf('---\nsprint:\n  length: 1 week\n---\n'), { days: 7, starts: 1 });
  assert.throws(() => sprintOf('---\nsprint:\n  length: a fortnight\n---\n'), /sprint's length "a fortnight": write it as 1 week, 2 weeks/);
  assert.deepEqual(sprintOf('---\nsprint:\n  starts: Sunday\n---\n'), { days: 7, starts: 7 });
  assert.deepEqual(sprintOf('---\nsprint:\n  length: 3 Weeks\n---\n'), { days: 21, starts: 1 });
  // Never taken for a week: the setting before digib/wow#439, or the sprint on one line
  assert.throws(() => sprintOf('---\niteration: 2 weeks, from Monday\n---\n'), /WOW\.md's iteration is now its sprint settings: length and starts/);
  assert.throws(() => sprintOf('---\nsprint: 2 weeks\n---\n'), /WOW\.md's sprint is its settings, each on a line under it: length, starts/);
  assert.throws(() => sprintOf('---\nsprint:\n  starts: Mon\n---\n'), /sprint's first day "Mon": a weekday, e\.g\. Monday/);
});

test('the Sprint field: four sprints from the next first day, a week titled by its ISO week, a longer one by its number', () => {
  const thursday = new Date(2026, 11, 10);
  assert.deepEqual(firstSprints({ days: 7, starts: 1 }, thursday), [
    { title: 'Week 51', startDate: '2026-12-14', duration: 7 },
    { title: 'Week 52', startDate: '2026-12-21', duration: 7 },
    { title: 'Week 53', startDate: '2026-12-28', duration: 7 },
    { title: 'Week 1', startDate: '2027-01-04', duration: 7 },
  ]);
  assert.deepEqual(firstSprints({ days: 14, starts: 2 }, thursday).map(({ title, startDate }) => `${title} ${startDate}`),
    ['Sprint 1 2026-12-15', 'Sprint 2 2026-12-29', 'Sprint 3 2027-01-12', 'Sprint 4 2027-01-26']);
  // From a Saturday, the Sunday after it, and the Monday after a Sunday
  assert.equal(firstSprints({ days: 7, starts: 7 }, new Date(2026, 11, 12))[0].startDate, '2026-12-13');
  assert.equal(firstSprints({ days: 7, starts: 1 }, new Date(2026, 11, 13))[0].startDate, '2026-12-14');
  // Titled by the ISO week most of it falls in: a sprint from Sunday 13 December is week 51's
  assert.equal(firstSprints({ days: 7, starts: 7 }, new Date(2026, 11, 12))[0].title, 'Week 51');
  // On the first day itself, the sprint after it: this one has started without the field
  assert.equal(firstSprints({ days: 7, starts: 1 }, new Date(2026, 11, 14))[0].startDate, '2026-12-21');
});

test('the arguments after the repository: a number, a WOW.md file, both in that order, or neither', () => {
  assert.deepEqual(argsOf([]), { rename: false });
  assert.deepEqual(argsOf(['3']), { number: '3', wowMdFile: undefined, rename: false });
  assert.deepEqual(argsOf(['../events/WOW.md']), { wowMdFile: '../events/WOW.md', rename: false });
  assert.deepEqual(argsOf(['3', '../events/WOW.md']), { number: '3', wowMdFile: '../events/WOW.md', rename: false });
  // The flag that renames the Project's field, anywhere among them; any other flag is refused
  assert.deepEqual(argsOf(['3', '--rename-sprint-field', '../events/WOW.md']), { number: '3', wowMdFile: '../events/WOW.md', rename: true });
  assert.deepEqual(argsOf(['--rename-sprint-field']), { rename: true });
  assert.equal(argsOf(['3', '--rename']), undefined);
  // A placeholder where the number goes is refused, never read as the file
  assert.equal(argsOf(['none', '../events/WOW.md']), undefined);
  assert.equal(argsOf(['3', 'WOW.md', 'more']), undefined);
});

test("the Project: the number given, otherwise WOW.md's project, otherwise none", () => {
  assert.deepEqual(projectOf('example', '3', '---\nproject: other/7\n---\n'), { owner: 'example', number: '3' });
  assert.deepEqual(projectOf('example', undefined, '---\nproject: other/7   # the Project\n---\n'), { owner: 'other', number: '7' });
  assert.equal(projectOf('example', undefined, '---\nrepo: example/events\n---\n'), undefined);
  assert.equal(projectOf('example', undefined, ''), undefined);
  assert.deepEqual(projectOf('example', undefined, '---\nproject: "other/7"\n---\n'), { owner: 'other', number: '7' });
  // A project: naming none is an error, never no Project: the template's line left as it is, a bare number
  assert.throws(() => projectOf('example', undefined, '---\nproject: <owner>/<number>\n---\n'), /WOW\.md's project "<owner>\/<number>": write it as <owner>\/<number>, e\.g\. example\/3, or remove the line/);
  assert.throws(() => projectOf('example', undefined, '---\nproject: 7\n---\n'), /WOW\.md's project "7"/);
  // The number given wins over it
  assert.deepEqual(projectOf('example', '3', '---\nproject: <owner>/<number>\n---\n'), { owner: 'example', number: '3' });
});

test("the default branch's WOW.md: none only where GitHub answers there's none, a stop on any other failure", () => {
  answering('personal', () => assert.equal(repoWowMd('example/events'), ''));
  answering('limited', () => assert.throws(() => repoWowMd('example/events'), /Couldn't read example\/events's WOW\.md: gh: API rate limit exceeded/));
});

test("a project: that names no Project stops the setup before anything is made", () => {
  answering('setup', () => {
    const wowMd = join(gh.dir, 'WOW.md');
    writeFileSync(wowMd, '---\nrepo: example/events\nproject: <owner>/<number>\n---\n');
    const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', wowMd], undefined, gh.env);
    assert.equal(r.status, 2);
    assert.match(r.err, /WOW\.md's project "<owner>\/<number>"/);
    assert.doesNotMatch(gh.calls(), /^label /m);
  });
});

test('without a Project the labels are made, its step is said to be skipped, and the setup passes', () => {
  answering('setup', () => {
    const wowMd = join(gh.dir, 'WOW.md');
    writeFileSync(wowMd, '---\nrepo: example/events\nroles:\n  designer: "@ann"\n  developer: "@bo"\n---\n');
    const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', wowMd], undefined, gh.env);
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /No Project: its step is skipped/);
    assert.match(gh.calls(), /^label create needs: assessment /m);
    assert.match(gh.calls(), /^label create team: designer /m);
    assert.match(gh.calls(), /^label create needs: designer /m);
    assert.doesNotMatch(gh.calls(), /^label create team: developer /m);
    assert.match(gh.calls(), /^label create milestone: none /m);
    assert.match(gh.calls(), /^label create milestone: no goal yet /m);
    assert.doesNotMatch(gh.calls(), /^project /m);
  });
});

test('a placeholder where the number goes stops with the usage line, before anything is made', () => {
  answering('setup', () => {
    const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', 'none', 'WOW.md'], undefined, gh.env);
    assert.equal(r.status, 2);
    assert.match(r.err, /usage: setup-github\.ts <owner>\/<repo> \[project number\] \[WOW\.md file\]/);
    assert.equal(gh.calls(), '');
  });
});

test("each tracker's key gets the repository's autolink, made only where it isn't there (digib/wow#365)", () => {
  const trackers = '---\nkeys:\n  GH: github\n  APP: https://example.atlassian.net/browse/APP-<num>\n  TR: https://trello.com/c/<id>\n---\n';
  answering('links-none', () => {
    assert.deepEqual(autolinks('example/events', trackers), [
      'Autolink APP- created: APP-<n> links to https://example.atlassian.net/browse/APP-<num>',
      'Autolink TR- created: TR-<id> links to https://trello.com/c/<num>',
    ]);
    // read once, before anything is made
    assert.match(gh.calls(), /^api repos\/example\/events\/autolinks --jq [^\n]*\napi -X POST/);
    assert.match(gh.calls(), /^api -X POST repos\/example\/events\/autolinks -f key_prefix=APP- -f url_template=https:\/\/example\.atlassian\.net\/browse\/APP-<num> -F is_alphanumeric=false$/m);
    // Trello's card, letters and digits: GitHub's alphanumeric autolink, its template with <num>
    assert.match(gh.calls(), /^api -X POST repos\/example\/events\/autolinks -f key_prefix=TR- -f url_template=https:\/\/trello\.com\/c\/<num> -F is_alphanumeric=true$/m);
    assert.doesNotMatch(gh.calls(), /key_prefix=GH-/);
  });
  const jira = '---\nkeys:\n  APP: https://example.atlassian.net/browse/APP-<num>\n---\n';
  answering('links-same', () => {
    assert.deepEqual(autolinks('example/events', jira), ['Autolink APP- exists']);
    assert.doesNotMatch(gh.calls(), /POST/);
  });
  answering('links-other', () => {
    assert.match(autolinks('example/events', jira)[0], /^Autolink APP- exists as https:\/\/old\.example\.test\/APP-<num>, numbers: change it/);
    assert.doesNotMatch(gh.calls(), /POST/);
  });
  // the same address, but numbers only where Trello's ids are letters and digits
  answering('links-numbers', () => {
    assert.match(autolinks('example/events', '---\nkeys:\n  TR: https://trello.com/c/<id>\n---\n')[0], /^Autolink TR- exists as https:\/\/trello\.com\/c\/<num>, numbers: change it .* letters and digits$/);
    assert.doesNotMatch(gh.calls(), /POST/);
  });
  // GitHub takes a prefix in any case: one in another case is there, never made again
  answering('links-case', () => {
    assert.match(autolinks('example/events', jira)[0], /^Autolink app- exists as /);
    assert.doesNotMatch(gh.calls(), /POST/);
  });
  // GitHub hides a repository's autolinks from all but its admins
  answering('links-hidden', () => assert.throws(() => autolinks('example/events', jira), /Administration permission/));
  answering('links-refused', () => assert.throws(() => autolinks('example/events', jira), /Administration permission/));
});

test("GitHub's own issues need no autolink, asking GitHub nothing", () => {
  answering('links-none', () => {
    assert.deepEqual(autolinks('example/events', '---\nrepo: example/events\n---\n'), ['Keys: GH alone, which GitHub links to its issues without an autolink']);
    assert.equal(gh.calls(), '');
  });
});

test("a key that can't be one stops the setup before anything is made", () => {
  answering('setup', () => {
    const wowMd = join(gh.dir, 'WOW.md');
    writeFileSync(wowMd, '---\nrepo: example/events\nkeys:\n  abc: https://example.test/<num>\n---\n');
    const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', wowMd], undefined, gh.env);
    assert.equal(r.status, 2);
    assert.match(r.err, /WOW\.md's key "abc"/);
    assert.doesNotMatch(gh.calls(), /^label /m);
  });
});

test('a refused autolink is said, the rest of the setup made, and the setup fails at its end', () => {
  answering('setup', () => {
    const wowMd = join(gh.dir, 'WOW.md');
    writeFileSync(wowMd, '---\nrepo: example/events\nkeys:\n  APP: https://example.atlassian.net/browse/APP-<num>\n---\n');
    writeFileSync(join(gh.dir, 'no-admin'), '');
    try {
      const r = node(gh.dir, 'scripts/setup-github.ts', ['example/events', wowMd], undefined, gh.env);
      assert.equal(r.status, 1);
      assert.match(r.err, /Administration permission/);
      assert.match(gh.calls(), /^label create sprint /m);
    } finally {
      rmSync(join(gh.dir, 'no-admin'));
    }
  });
});

test("where WOW.md's ci is on, a ruleset requires wow check on the default branch, made only where none does (digib/wow#505)", () => {
  answering('rules-none', () => {
    assert.equal(requireCheck('example/events', '---\nci: on\n---\n'), 'Ruleset wow check created: main takes a PR only once wow check passes');
    // read before anything is made
    assert.match(gh.calls(), /^api repos\/example\/events --jq \.default_branch\napi repos\/example\/events\/rules\/branches\/main --paginate --jq [^\n]*\napi -X POST repos\/example\/events\/rulesets --input -\n$/);
    const ruleset = JSON.parse(readFileSync(join(gh.dir, 'input'), 'utf8'));
    assert.deepEqual(ruleset.conditions.ref_name.include, ['~DEFAULT_BRANCH']);
    assert.deepEqual(ruleset.rules, [{ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: false, required_status_checks: [{ context: 'wow check', integration_id: 15368 }] } }]);
    assert.deepEqual(ruleset.bypass_actors, []);
  });
  // CHANGELOG.md committed to main by the tagging workflow: GitHub Actions bypasses the check
  answering('rules-none', () => {
    assert.match(requireCheck('example/events', '---\nci: on\nchangelog: file\n---\n'), /GitHub Actions bypassing it/);
    assert.deepEqual(JSON.parse(readFileSync(join(gh.dir, 'input'), 'utf8')).bypass_actors, [{ actor_id: 15368, actor_type: 'Integration', bypass_mode: 'always' }]);
  });
  answering('rules-there', () => {
    assert.equal(requireCheck('example/events', '---\nci: on\n---\n'), 'Ruleset: main requires wow check already');
    assert.doesNotMatch(gh.calls(), /POST/);
  });
  answering('rules-refused', () => assert.throws(() => requireCheck('example/events', '---\nci: on\n---\n'), /Administration permission/));
  // A WOW.md not saying, as the default branch's before the adoption merges: none made, GitHub not asked
  answering('rules-none', () => {
    assert.match(requireCheck('example/events', ''), /^CI: WOW\.md says no ci, so no ruleset is made/);
    assert.equal(gh.calls(), '');
  });
  answering('rules-none', () => {
    assert.match(requireCheck('example/events', '---\nci: off\n---\n'), /^CI: off in WOW\.md/);
    assert.equal(gh.calls(), '', 'asked GitHub, though ci is off');
  });
});

/** The setup run with files beside the fake gh, removed after it */
function setupWith(files: Record<string, string>, wowMdText = '---\nrepo: example/events\n---\n') {
  const wowMd = join(gh.dir, 'WOW.md');
  writeFileSync(wowMd, wowMdText);
  for (const [file, text] of Object.entries(files)) writeFileSync(join(gh.dir, file), text);
  try { return node(gh.dir, 'scripts/setup-github.ts', ['example/events', wowMd], undefined, gh.env); }
  finally { for (const file of Object.keys(files)) rmSync(join(gh.dir, file)); }
}

test("type labels are made only where the organisation has no issue types", () => {
  answering('setup', () => {
    const r = setupWith({});
    assert.match(r.out, /^Issue types: Task,Bug$/m);
    assert.doesNotMatch(gh.calls(), /^label create bug /m);
  });
  answering('setup', () => {
    const r = setupWith({ 'no-types': '' });
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^No issue types for example: type labels stand in$/m);
    assert.match(gh.calls(), /^label create bug /m);
    assert.match(gh.calls(), /^label create technical-debt /m);
  });
});

test("a missing Priority or Target date issue field is named, with where an organisation admin adds it", () => {
  answering('setup', () => {
    const r = setupWith({});
    assert.match(r.out, /^Issue field Priority: missing; an organisation admin adds it in Organization settings → Planning$/m);
    assert.match(r.out, /^Issue field Target date: missing; /m);
  });
});

test("a label that exists is left as it is; a week label is renamed sprint, the issues it's on keeping it", () => {
  answering('setup', () => {
    const r = setupWith({ labels: 'needs: assessment\nweek\n' });
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^Label needs: assessment exists$/m);
    assert.doesNotMatch(gh.calls(), /^label create needs: assessment /m);
    assert.match(gh.calls(), /^label edit week -R example\/events --name sprint /m);
    assert.doesNotMatch(gh.calls(), /^label create sprint /m);
  });
});

// GitHub refuses a label's description over 100 characters (#186): the fake refuses it as GitHub does
const everyRole = '---\nrepo: example/events\nroles:\n  technical-lead: a\n  quality-assurance: b\n  developer: c\n  designer: d\n  product-owner: e\n  sponsor: f\n---\n';

test('every label the setup makes or renames has a description GitHub takes, the team: labels among them', () => {
  answering('setup', () => {
    const r = setupWith({ 'no-types': '', labels: 'week\n' }, everyRole);
    assert.equal(r.status, 0, r.err);
    assert.match(gh.calls(), /^label create milestone: no goal yet /m);
    assert.match(gh.calls(), /^label create team: quality assurance /m);
    assert.match(gh.calls(), /^label create bug /m);
    assert.match(gh.calls(), /^label edit week /m);
  });
});

test('a label GitHub refuses is named in one line with what it said, the rest is still made, and the setup fails', () => {
  answering('setup', () => {
    const r = setupWith({ refused: 'epic', epics: '12\n' }, everyRole);
    assert.equal(r.status, 1);
    assert.doesNotMatch(gh.calls(), /^issue edit 12 /m);
    assert.match(r.err, /^Label epic not created: HTTP 422: Validation Failed .* description is too long \(maximum is 100 characters\)$/m);
    assert.doesNotMatch(r.err, /\n\s+at /);
    assert.match(gh.calls(), /^label create milestone: none /m);
    assert.match(gh.calls(), /^label create team: sponsor /m);
  });
  answering('setup', () => {
    const r = setupWith({ refused: 'week', labels: 'week\n' });
    assert.equal(r.status, 1);
    assert.match(r.err, /^Label week not renamed: HTTP 422: /m);
    assert.doesNotMatch(r.out, /^Label sprint /m);
    assert.doesNotMatch(gh.calls(), /^label create sprint /m);
  });
});

test("the open issues with sub-issues are labelled epic", () => {
  answering('setup', () => {
    const r = setupWith({ epics: '12\n40\n' });
    assert.equal(r.status, 0, r.err);
    assert.match(gh.calls(), /^issue edit 12 -R example\/events --add-label epic$/m);
    assert.match(gh.calls(), /^issue edit 40 -R example\/events --add-label epic$/m);
    assert.match(r.out, /^Issue #12 has sub-issues: labelled epic$/m);
  });
});
