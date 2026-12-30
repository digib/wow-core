/**
 * @userStory Story 18: Each repository on a Project is set up from its own checkout
 * @covers AC.18.1.1 AC.18.1.2 AC.18.1.3 AC.18.1.4 AC.18.1.5 AC.18.1.6 AC.18.1.7
 */
// setup-github.ts for a Project with several repositories, against a fake gh: the others WOW.md's repos:
// lists read from GitHub, each named as set up, not set up yet, read only or not yet adopted, and a refusal
// or a 404 told apart; labels made in its own repository only; its repository linked to the Project; one
// Auto-add for each repository on it, matched by name; and its own open issues not on the Project counted.
// What the docs say of it, read from them (digib/wow-core#218).
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { strayLine, WOW_LABELS, workflowLines } from '../scripts/setup-github.ts';
import { fakeGh, node, wow } from './helpers.ts';

// Each repository's answers in files named by it, owner_name: repo-* (404 or 403, otherwise it's there),
// wow-* its WOW.md (none: GitHub's 404), wow403-* a refused WOW.md, labels-* its labels
const gh = fakeGh((fake) => `key() { printf '%s' "$1" | tr '/' '_'; }
case "$*" in
  *projectItems*) if [ -f "${fake}/strays" ]; then cat "${fake}/strays"; fi ;;
  *issue-fields*select*) echo IFSS_1 ;;
  "api orgs/"*issue-fields*) printf 'Priority\\nTarget date\\n' ;;
  "api orgs/"*) printf 'Task\\nBug\\n' ;;
  "label list -R "*) k=$(key "$4"); if [ -f "${fake}/labels403-$k" ]; then echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1; fi
    if [ -f "${fake}/labels-$k" ]; then cat "${fake}/labels-$k"; fi ;;
  "label "*) ;;
  *subIssuesSummary*) ;;
  *repositoryOwner*) cat "${fake}/project.json" ;;
  "api graphql --input -") input=$(cat); printf '%s\\n' "$input" >> "${fake}/mutations"
    case "$input" in *linkProjectV2*) if [ -f "${fake}/no-link" ]; then echo "gh: Resource not accessible by personal access token" >&2; exit 1; fi ;; esac
    echo '{"data":{}}' ;;
  "api repos/"*/contents/WOW.md*) r=\${2#repos/}; k=$(key "\${r%/contents/WOW.md}")
    if [ -f "${fake}/wow403-$k" ]; then echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1; fi
    if [ -f "${fake}/wow-$k" ]; then cat "${fake}/wow-$k"; else echo "gh: Not Found (HTTP 404)" >&2; exit 1; fi ;;
  "api repos/"*" --jq .node_id") k=$(key "\${2#repos/}")
    case "$(cat "${fake}/repo-$k" 2>/dev/null)" in
      404) echo "gh: Not Found (HTTP 404)" >&2; exit 1 ;;
      403) echo "gh: Resource not accessible by personal access token (HTTP 403)" >&2; exit 1 ;;
      *) echo "R_$k" ;;
    esac ;;
esac
`);

const workflow = (name: string, enabled = true) => ({ name, enabled });
const NEEDED = ['Item added to project', 'Item closed', 'Pull request merged', 'Item reopened'].map((n) => workflow(n));

function project({ workflows = NEEDED, repositories = [] as string[], owner = 'example' } = {}) {
  return JSON.stringify({ data: { repositoryOwner: { __typename: 'Organization', login: owner, projectV2: {
    id: 'PVT_1', fields: { nodes: [{ id: 'F_1', databaseId: 1, name: 'Priority', dataType: 'SINGLE_SELECT', options: [] }, { id: 'F_2', databaseId: 2, name: 'Iteration', dataType: 'ITERATION' }] },
    views: { nodes: [] }, workflows: { nodes: workflows }, repositories: { nodes: repositories.map((nameWithOwner) => ({ nameWithOwner })) },
  } } } });
}

const OWN = `---
repo: example/events
project: example/7
repos:
  example/events-business:
  example/infra:
  example/site:
  example/pending:
  example/gone:
  example/locked:
---
`;
const ALL_LABELS = WOW_LABELS.map(([name]) => name).join('\n');

/** Runs the setup with each repository's answers, the defaults a mix: one set up, one not yet, one on
 * another Project, one not adopted, one GitHub doesn't know, one whose WOW.md it refuses */
function run({ wowMd = OWN, answer = project(), extra = {} as Record<string, string>, repo = 'example/events' } = {}) {
  gh.forget();
  for (const file of ['mutations', 'strays', 'no-link']) rmSync(join(gh.dir, file), { force: true });
  const files: Record<string, string> = {
    'wow-example_events-business': '---\nproject: example/7\n---\n', 'labels-example_events-business': ALL_LABELS,
    'wow-example_infra': '---\nproject: example/7\n---\n', 'labels-example_infra': 'bug\nneeds: assessment\n',
    'wow-example_site': '---\nproject: example/9\n---\n',
    'repo-example_gone': '404',
    'wow403-example_locked': '',
    ...extra,
  };
  for (const [file, text] of Object.entries(files)) writeFileSync(join(gh.dir, file), text);
  writeFileSync(join(gh.dir, 'project.json'), answer);
  writeFileSync(join(gh.dir, 'WOW.md'), wowMd);
  const r = node(gh.dir, 'scripts/setup-github.ts', [repo, join(gh.dir, 'WOW.md')], undefined, gh.env);
  for (const file of Object.keys(files)) rmSync(join(gh.dir, file), { force: true });
  const mutations = (() => { try { return readFileSync(join(gh.dir, 'mutations'), 'utf8'); } catch { return ''; } })();
  return { ...r, mutations };
}

test("wow's labels are made in its own repository only, and each other on the Project lacking one is named with the command that sets it up", () => {
  const r = run();
  const calls = gh.calls();
  assert.match(calls, /^label create needs: assessment -R example\/events /m);
  assert.doesNotMatch(calls, /^label (create|edit) .* -R example\/(?!events )/m, 'no label made in another repository');
  assert.match(r.out, /^example\/events-business: on this Project, set up$/m);
  assert.match(r.out, /^example\/infra: on this Project, not set up yet \(no assessed: agent, needs: product owner, needs: sponsor, … label\): node scripts\/setup-github\.ts example\/infra, from its checkout$/m);
});

test("each listed repository is read from GitHub: a 404 named absent or unseen, a refusal with the permission it needs, one not adopted yet named, one on another Project read only", () => {
  const r = run();
  assert.match(r.out, /^example\/site: its WOW\.md names example\/9, so it's read only, not on this Project$/m);
  assert.match(r.out, /^example\/pending: no WOW\.md on its default branch, its adoption not merged yet, so whether it's on this Project can't be told: run the setup again once it is$/m);
  assert.match(r.err, /^example\/gone: GitHub has no such repository, or this account can't see it \(a private repository the token wasn't given\): fix WOW\.md's repos:, or give the token access to it$/m);
  assert.match(r.err, /^example\/locked: GitHub refused to read its WOW\.md: the token needs Contents: Read on it/m);
  // Every step is still done, and the setup fails at its end
  assert.match(r.out.trim().split('\n').at(-1)!, /^By hand \(GitHub's API can't\)/);
  assert.equal(r.status, 1);
});

test("a sibling whose WOW.md doesn't read, or whose labels GitHub refuses, is named with it, the permission said; one naming this Project in another letter case is on it", () => {
  const r = run({ extra: {
    'wow-example_site': '---\nproject: example/seven\n---\n',
    'wow-example_events-business': '---\nproject: Example/7\n---\n',
    'labels403-example_infra': '',
  } });
  assert.match(r.err, /^example\/site: its WOW\.md on its default branch doesn't read: WOW\.md's project "example\/seven"/m);
  assert.match(r.err, /^example\/infra: GitHub refused to read its labels: the token needs Issues: Read on it/m);
  assert.match(r.out, /^example\/events-business: on this Project, set up$/m);
  assert.equal(r.status, 1);
});

test("a repos: entry that isn't owner/name stops the setup before anything is made", () => {
  const r = run({ wowMd: '---\nrepo: example/events\nproject: example/7\nrepos:\n  infra: ../infra\n---\n' });
  assert.equal(r.status, 2);
  assert.match(r.err, /isn't an owner\/name/);
  assert.doesNotMatch(gh.calls(), /^label create/m);
});

test("the setup links its repository to the Project where it isn't linked, read first, and names one that is", () => {
  const r = run({ wowMd: '---\nrepo: example/events\nproject: example/7\n---\n' });
  assert.equal(r.status, 0, r.err);
  const link = JSON.parse(r.mutations.split('\n').find((line) => line.includes('linkProjectV2ToRepository'))!);
  assert.deepEqual(link.variables, { projectId: 'PVT_1', repositoryId: 'R_example_events' });
  assert.match(r.out, /^The Project linked to example\/events: its Projects tab lists it$/m);

  const again = run({ wowMd: '---\nrepo: example/events\nproject: example/7\n---\n', answer: project({ repositories: ['Example/Events'] }) });
  assert.doesNotMatch(again.mutations, /linkProjectV2ToRepository/);
  assert.match(again.out, /^The Project is linked to example\/events$/m);
});

test("a link GitHub refuses names the permission it needs, the rest still done, and the setup fails at its end", () => {
  const r = run({ wowMd: '---\nrepo: example/events\nproject: example/7\n---\n', extra: { 'no-link': '' } });
  assert.equal(r.status, 1);
  assert.match(r.err, /GitHub refused to change example\/7's Project: the token needs write access to Projects/);
  assert.match(r.out.trim().split('\n').at(-1)!, /^By hand \(GitHub's API can't\)/);
});

test("a repository of another owner than the Project's isn't linked, and why is said", () => {
  const r = run({ wowMd: '---\nrepo: other/events\nproject: example/7\n---\n', repo: 'other/events' });
  assert.doesNotMatch(r.mutations, /linkProjectV2ToRepository/);
  assert.match(r.out, /^The Project isn't linked to other\/events: GitHub links a Project only to its owner's repositories$/m);
});

test("each repository on the Project needs its own Auto-add, matched by name in any case; GitHub's own name is named to be renamed for its repository", () => {
  const onIt = ['example/events', 'example/infra', 'example/events-business'];
  const lines = workflowLines([...NEEDED, workflow('auto-add to project: Example/Events'), workflow('Auto-add to project: example/infra', false), workflow('Auto-add to project')], onIt).join('\n');
  assert.doesNotMatch(lines, /Auto-add to project: example\/events[: ]/i);
  assert.match(lines, /^Workflow Auto-add to project: example\/infra is off: turn it on \(the Project's ⋯ → Workflows; issues, project\.md\)$/m);
  assert.match(lines, /^Workflow Auto-add to project: example\/events-business: make it, adding example\/events-business's issues, filtered is:issue is:open in place of GitHub's example /m);
  assert.match(lines, /^Workflow Auto-add to project has GitHub's own name, which says neither its repository nor its filter: rename it Auto-add to project: <repo> for the repository it adds from \(the pencil beside its name\) /m);
  // With one repository on the Project, the name to copy it as is that repository's
  const one = workflowLines([...NEEDED, workflow('Auto-add to project')], ['example/events']).join('\n');
  assert.match(one, /rename it Auto-add to project: example\/events \(the pencil beside its name\)/);
  assert.match(one, /^Workflow Auto-add to project: example\/events: make it/m);
  // Off under GitHub's own name, it's still named: renamed, it's the repository's, and no copy takes a place the plan limits
  assert.match(workflowLines([...NEEDED, workflow('Auto-add to project', false)], ['example/events']).join('\n'), /^Workflow Auto-add to project has GitHub's own name/m);
});

test("the whole setup names the Auto-add each repository on the Project lacks, and none for one read only", () => {
  const r = run({ answer: project({ workflows: [...NEEDED, workflow('Auto-add to project: example/events')], repositories: ['example/events'] }) });
  assert.match(r.out, /^Workflow Auto-add to project: example\/infra: make it/m);
  assert.match(r.out, /^Workflow Auto-add to project: example\/events-business: make it/m);
  assert.doesNotMatch(r.out, /Auto-add to project: example\/(site|pending|gone|locked)/);
});

test("its own repository's open issues not on the Project are counted and named, with how they're added", () => {
  const r = run({ wowMd: '---\nrepo: example/events\nproject: example/7\n---\n', extra: { strays: '3\n5\n' } });
  assert.match(gh.calls(), /^api graphql --paginate -f owner=example -f name=events .*select\(any\(\.projectItems\.nodes\[\]; \.project\.id == "PVT_1"\) \| not\)/m);
  assert.match(r.out, /^2 open issues of example\/events not on the Project: #3, #5\. Add each with node \.wow\/scripts\/status\.ts <n> Backlog, or in the Project's page, and check Auto-add to project: example\/events is on, filtered is:issue is:open \(adoption skill, github\.md\)$/m);
  assert.equal(r.status, 0, r.err);
  assert.equal(strayLine('example/events', []), 'Every open issue of example/events is on the Project');
  assert.match(strayLine('example/events', Array.from({ length: 23 }, (_, i) => i + 1)), /#20, and 3 more\./);
});

const doc = (file: string) => readFileSync(join(wow, file), 'utf8').replace(/\s+/g, ' ');

test("project.md and github.md say how Auto-add works for several repositories, and Item reopened for issues only", () => {
  for (const file of ['.agents/skills/issues/project.md', '.agents/skills/adoption/github.md']) {
    const text = doc(file);
    assert.match(text, /`Auto-add to project: <repo>`/, `${file}: one Auto-add per repository, by its name`);
    assert.match(text, /`is:issue is:open`/, `${file}: its filter`);
    assert.match(text, /GitHub's example/, `${file}: in place of GitHub's example`);
    assert.match(text, /neither its filter nor its repository/, `${file}: matched by name only`);
    assert.match(text, /`status\.ts`/, `${file}: past the plan's limit, status.ts adds an issue`);
    assert.match(text, /Item reopened[^.]*issues only/, `${file}: Item reopened for issues only`);
    assert.match(text, /joins an existing Project/, `${file}: a repository joining adds its own`);
  }
  assert.match(doc('.agents/skills/issues/project.md'), /one Auto-add on GitHub Free, five on Pro and Team, and twenty on Enterprise Cloud/, 'the limit on each plan');
});

test("project.md says who the team is for a Project, and wow-repository.md where an organisation's wow repository is planned", () => {
  assert.match(doc('.agents/skills/issues/project.md'), /\*\*The team,\*\* for a Project, is the people who share one sprint, whatever the organisation calls them/);
  assert.match(doc('.agents/skills/adoption/wow-repository.md'), /wow repository is planned:\*\* on its quality assurance team's Project/);
});
