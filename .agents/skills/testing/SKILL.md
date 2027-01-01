---
name: testing
description: How a change is shown to work - which layer a test belongs in (unit, integration, end-to-end, pages checked by eye), writing tests (test first, a bug fix from a failing test, made-up data, outside services faked at their edge), end-to-end tests (every public page at the widths, nothing wider than the screen, a page's own errors failing its test) and looking at pages with Playwright, judging a check by its exit code, comparing with main, tests tagged with the user stories they check, flaky tests, long runs in the background, and a real check where there's no test environment. Use when writing or running tests, fixing a bug, fixing failing or flaky tests, checking how a page looks, running the project's check, or verifying a change before calling it done.
---

# Testing

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`check`, `ci`) and replaces the rules it names. Where they disagree,
`WOW.md` wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`,
never into this file, which the next sync overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-testing` skill** holds what's only that project's: its test servers and
ports, its seed data, its browsers, its commands, where its end-to-end fixture lives. `WOW.md` names
it (Additions); read it beside this one. It never repeats what this one says.

The examples are made up (an event search, its venues and tickets) and use Vitest and Playwright where a
tool is named; the rules hold for others.

## Layers

| Layer | Tests | Where it runs |
| --- | --- | --- |
| Unit | Pure logic: prices, dates, parsing, form schemas, formatting | No database, no browser, no network |
| Integration | The code that reads and writes the database, against the real one | The local database, each test's rows its own |
| End-to-end | What people see and do in the browser, a journey at a time | Its own server and database |
| By eye | How a changed page looks | A script in the session's scratchpad |

Test behaviour people rely on, not CSS classes or a library's internals. Code is shaped so its logic
can be unit tested: logic in its own functions, scripts and pages as thin glue that calls them. Logic found in a
page or a script is moved out before it's tested, not tested through the browser.

## Writing tests

- **Test first where practical,** a change in this order:
  1. **The criterion, on the issue,** as its Definition of Ready asks (`session` skill, Starting).
  2. **The story's criterion and its test, as a pair,** where the project writes user stories: the
     test, failing, is tagged with the criterion's code, so the criterion is written beside it, not
     after the code. Without stories, the test alone.
  3. **The code,** until the test passes.
  4. **The criterion ticked,** and the story's index and journeys current, in the same branch (`ux`
     skill, User stories).

  ```mermaid
  flowchart LR
    issue["Criterion on the issue"] --> pair
    subgraph pair["In the branch, together"]
      story["Story's criterion, unticked"] --- test["Test tagged with it, failing"]
    end
    pair --> code["Code, until the test passes"]
    code --> tick["Criterion ticked, index and journeys current"]
    tick --> pr["check passes, PR"]
  ```

- **A bug fix starts with a test that fails without the fix.** Confirm it: restore the fixed file from
  `main` (`git stash push <file>`, or `git show main:<file> > <file>`), see the test fail, restore the
  fix, see it pass.
- **Named by what they show** ("lists only the events still on sale, soonest first"), never by an issue
  number or `debug-*`.
- **No conditional checks** (`if (…) expect(…)`): a check that can skip itself proves nothing.
- **An expected error is asserted, not printed:** `const error = vi.spyOn(console, 'error').mockImplementation(() => {})`,
  then `expect(error).toHaveBeenCalledWith(…)`. Any other output from a test is a problem to fix.
- **Failures stay in their test:** `mockRejectedValueOnce`, not `mockRejectedValue`, on a shared mock.
- **Made-up data** shaped like the real thing, never real people's names, phones, emails or links, nor
  people from a register. Accounts are `@example.test`; places and organisations are invented.
- **Shared data isn't assumed empty:** another test, a seed or one's own dev data may have rows. Give a
  test's rows unique names (`` `Jazz night ${Date.now()}` ``), filter to them, and don't expect exact lists.

## Outside services, faked at their edge

- **Recorded answers in fixtures** (`tests/fixtures/`): a real response or page, saved, with where and
  when it came from beside it (a comment, or the fixtures' README). The code that reads an outside
  site's words or fields is tested on that copy; when the site changes, the copy is replaced and the
  test shows what broke.
- **Side effects passed in as functions:** the code takes `send`, `charge` or `embed` as a parameter, and
  the test passes one that records its calls. The real one runs in production and in a deliberate check.
- **The database is never mocked:** integration tests use the real one, so a query that's wrong fails.
- **The network in end-to-end tests** is answered by the test (`page.route`) for outside services only,
  never for the project's own server.

## End-to-end tests

- **Their own server and database**, never one's own dev server and data: the run creates, migrates and
  empties its database, and leaves one's own alone. Its port and setup are its `<project>-testing` skill's.
- **Elements by role and name** (`getByRole('button', { name: 'Buy tickets' })`), not by text that also
  appears in a hint, nor by CSS. An element without a usable name is an accessibility bug to fix.
- **Wait for a state** with `expect` and `expect.poll`, never a fixed time (`waitForTimeout`).
- **A state to start from** is a seed scenario, the one a journey's **Try it** starts from too (`ux`
  skill, Journeys).
- **Repeat a new test** before trusting it: `--repeat-each=3`.
- **Input shown to others** gets a test with markup in it (`security` skill, Text from people shown to
  others).
- **Every public page at each width** (`ux` skill, Phone first) is one test that fails when anything
  scrolls sideways or is zoomed out. It runs on an emulated phone and tablet (Playwright's `devices`,
  `isMobile` with them), not only a narrow window: a phone zooms out a page that's too wide instead of
  scrolling it, so it looks fine and reads tiny. The pages come from the routes or the sitemap, never a
  list kept by hand; a page that needs data or a sign-in starts from a seed scenario. A project that
  can't run it yet says so in its `WOW.md`.
- **Sideways scrolling is measured by scrolling,** never by comparing `scrollWidth` with
  `clientWidth`: scrolled as far right as it goes, and back after, a page that fits has
  `window.scrollX` 0. The widths miss a scrollbar that's always shown (macOS's **Show scroll bars:
  Always**, a desktop browser's default elsewhere). With the root's `scrollbar-gutter: stable`,
  `scrollWidth` above `clientWidth` misses a page too wide by less than a scrollbar (about 15 px), and
  `scrollWidth` above the viewport's width fails a page that fits. On an emulated phone, which zooms out (above), `scrollX` stays 0 and `window.innerWidth` grows
  past the viewport's width: the helper measures both.

  ```ts
  // How far a page goes past the viewport: 0 when it fits.
  async function overflowsBy(page: Page): Promise<number> {
    const width = page.viewportSize()!.width;
    return page.evaluate((width) => {
      const top = window.scrollY;
      window.scrollTo({ left: document.documentElement.scrollWidth, top, behavior: 'instant' });
      const scrolled = window.scrollX;
      window.scrollTo({ left: 0, top, behavior: 'instant' });
      return Math.max(scrolled, window.innerWidth - width);
    }, width);
  }

  expect(await overflowsBy(page)).toBe(0);
  ```

### A page's own errors fail its test

A test fails on what it asserts, and also on what the page does wrong while it runs, which no assertion
looks at:

- **What fails it:** an uncaught exception in the page, a `console.error`, and a request to the
  project's own origin that fails or answers 4xx or 5xx. Warnings go into the test's report, not its
  output, and don't fail it. A request to an outside service is the test's to answer (Outside
  services, above), so its failure isn't counted; the line the browser logs for it in the console is,
  unless it's declared or listed as noise (below).
- **One place does it:** a fixture extending the runner's `test`, listening on the test's browser
  context so every page in it is heard, failing at the test's end with the list. A context the test
  opens itself (a journey with two roles) is passed to the fixture's `watch`. Every spec imports `test`
  and `expect` from it, and a lint rule refuses importing the runner's own `test` in end-to-end tests
  (ESLint's `no-restricted-imports`, the fixture's file excepted), so a new spec can't skip it.
- **An expected error is declared in its test** (`pageErrors.expect(/404/)` in the test of the 404
  page) and must happen: a declared error that doesn't come fails a test that otherwise passed. Never
  silenced for the suite.
- **Known noise is listed once, in the fixture,** each entry with why: an outside service the tests
  block on purpose, a browser's own message. The project's `<project>-testing` skill names the
  fixture's file, not the list again.
- **Taking it in:** the first run usually finds errors the pages already had. Each is fixed in its own
  commit, or listed as noise with why; one that needs more than a small fix is its own issue, listed
  meanwhile with that issue's number.

```ts
// tests/e2e/test.ts: every spec imports test and expect from here, never from @playwright/test.
import { test as base, expect, type BrowserContext } from '@playwright/test';

// Known noise, each with why.
const noise: RegExp[] = [
  // A request the test cut short by navigating on: Chromium's and Firefox's words for it
  // (WebKit's added once a run shows them).
  /^\[requestfailed\] .* (net::ERR_ABORTED|NS_BINDING_ABORTED)$/,
];

type PageErrors = {
  expect: (...patterns: RegExp[]) => void; // errors this test means to cause
  watch: (context: BrowserContext) => void; // a context the test opens itself
};

export const test = base.extend<{ pageErrors: PageErrors }>({
  pageErrors: [
    async ({ context, baseURL }, use, testInfo) => {
      if (!baseURL) throw new Error("pageErrors needs baseURL to know the site's own requests");
      const origin = new URL(baseURL).origin; // an API on another origin is added here
      const own = (url: string) => URL.canParse(url) && new URL(url).origin === origin;
      const seen: string[] = [];
      const expected: RegExp[] = [];
      const watch = (c: BrowserContext) => {
        c.on('weberror', (e) => seen.push(`[pageerror] ${e.error().message}`));
        c.on('console', (m) => {
          const line = `${m.text()} ${m.location().url}`;
          if (m.type() === 'error') seen.push(`[console.error] ${line}`);
          if (m.type() === 'warning') testInfo.annotations.push({ type: 'console.warning', description: line });
        });
        c.on('requestfailed', (r) => {
          if (own(r.url())) seen.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`);
        });
        c.on('response', (r) => {
          if (own(r.url()) && r.status() >= 400) seen.push(`[${r.status()}] ${r.url()}`);
        });
      };
      watch(context);
      await use({ expect: (...patterns) => expected.push(...patterns), watch });
      const allowed = [...noise, ...expected];
      expect(seen.filter((e) => !allowed.some((p) => p.test(e))), "the page's own errors").toEqual([]);
      if (testInfo.status === 'passed') {
        expect(expected.filter((p) => !seen.some((e) => p.test(e))), 'declared errors that never came').toEqual([]);
      }
    },
    { auto: true },
  ],
});
export { expect };
```

A browser also logs a failed request as a `console.error` (Chromium's "Failed to load resource: … 404"),
so a pattern naming the status covers both. Its own requests, such as `/favicon.ico` for a page that
names no icon, reach the test only that way: the message's location names the file.

## Looking at pages

Tests check behaviour; how a changed page looks is checked by eye, with a Playwright script in the
session's scratchpad, never in the project:

- In the installed Chrome (`chromium.launch({ channel: 'chrome' })`): nothing to download.
- At the widths `ux` names (Phone first), in each of the product's languages (`WOW.md`'s
  `languages: ui`) and colour schemes that the change touches. Nothing scrolls sideways, measured as End-to-end tests say.
- **Screenshots only of what changed**, and few: each one read costs as much as a page of code.
- **See what the browser does** before calling something working (an end-to-end test needs none of
  this: A page's own errors fail its test):

  ```ts
  page.on('console', (m) => console.log(`[${m.type()}]`, m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('requestfailed', (r) => console.log('[requestfailed]', r.url(), r.failure()?.errorText));
  ```

- A change to a shared piece (a layout, a form field, a helper every page calls) is checked on every
  page that uses it, not only the one the issue named.
- Afterwards the rows the check made are deleted by their `@example.test` addresses, and only those.

A UI change isn't checked by the build alone: a build that passes shows it compiles, not that it looks
or works right.

## Judging a check

**By its own exit code, or its whole summary, never a cut of its output.** A `| tail -3` can hide the
line that counts the errors, and a check that printed warnings last looks like one that passed.

**The check is its command's only step:** its output redirected to a log, nothing after it but `&&`,
and the log read in a command of its own. A command's exit code is its last step's, and a tool may
move any command to the background while it runs, started there or not; its notice then gives only
the last step's exit code, so a check followed by `; echo`, a pipe or a `grep` is reported as
passed when it failed. The gate refuses the runner, `pnpm run check` and `pnpm check` with any
other command after them (the README's What holds where).

```bash
# $scratch: the session's scratchpad, here and below
node .wow/scripts/check.ts > "$scratch/check.log" 2>&1
```

Then, as a command of its own, filter the log for the summary and the errors rather than cutting it:

```bash
grep -nE "^✓ Checked|error|fail|✗|[0-9]+ (errors|failed)" "$scratch/check.log"
```

**"Passed" only from the check's own answer:** the runner's `✓ Checked` line in its log, or the exit
code of a command whose only step is the check, never from a task's notice of a command that did more.
No `✓ Checked` line, not passed, however the run ended. Then read each error whole.

**In CI, the same check.** Where `WOW.md` says `ci: on`, `wow check` runs it on every PR (`adoption`,
The check in CI). It failing there and passing on the machine is a difference to find (a file not
committed, a dependency, a service, the time zone), read in its log as above: never run again until it
passes. `ci: off` names the project's own workflow, read the same way.

## Verify against main

A change is verified when it adds no failures compared with `main`, which may have some of its own. Run
the same tests on both and compare the failing tests by name, not by count: one fixed and one broken
add up to the same number.

## Tests and the stories they check

Where a project writes user stories with acceptance criteria (its `ux` skill, where it has one):

- A criterion is ticked only when a test checks it.
- The test names the story and criteria back, in a comment on its file or its `describe`, one
  `@covers` a line (a `fixtures` folder's made-up tests aren't read):

  ```ts
  /**
   * @userStory Story 4: Find an event by date
   * @covers AC.4.1.1 AC.4.1.2
   */
  ```

- A change to what a page does changes its story, the tests' tags with it (`ux` skill, User stories).
- The gaps (criteria ticked that no test tags, tags naming no criterion) are refused by the `ux`
  skill's `check-stories.ts`, which the project's `check` runs with the rest of the stories' links.
  A project without it finds them by `grep` (from the repository root, the stories in
  `docs/user-stories/`):

  ```bash
  grep -rho "AC\.[0-9]*\.[0-9]*\.[0-9]*" tests | sort -u > "$scratch/covered"
  # Criteria ticked that no test tags (expected: none)
  grep -rh '^- \[x\] `AC' docs/user-stories | grep -o "AC\.[0-9.]*[0-9]" | sort -u | comm -23 - "$scratch/covered"
  # Tags that point to no criterion (renumbered, or removed)
  grep -rh '^- \[.\] `AC' docs/user-stories | grep -o "AC\.[0-9.]*[0-9]" | sort -u | comm -13 - "$scratch/covered"
  ```

## Flaky tests

A test that fails only sometimes has a cause; find it before changing an assertion:

1. Run it alone and in the whole suite several times, noting what ran before it.
2. Read the warnings in the failing runs, not only the assertion: a broad `catch` can turn an error into
   an empty result.
3. Look for data it shares: rows another test or a seed wrote, an exact list, something it expects to
   be missing that another test adds.
4. Look for reading too early: a list read right after the address changed, before the page finished
   arriving. Wait with a locator assertion (`toHaveCount`) or `expect.poll` first.
5. Check whether it also fails without the change before blaming the change.

A test that passed only on a retry is reported, not counted as passed: it's a bug in the test or the code.

## While something runs

A whole end-to-end run or CI takes minutes. Don't sit idle on it:

- **Run it in the background** and carry on; the notification says when it's done. Read the result
  only then, never by polling, and from the run's own answer (Judging a check): the notice says the
  run ended, not that it passed.
- **Meanwhile, finish what doesn't depend on it:** the docs and skills, the review of the diff, the
  issue's checklist, the PR's description with its numbers left to fill in.
- **Don't edit the files a running check reads:** it checks a tree that's no longer there.
- **Read a failure from what the run kept** (its log's failed steps, a report, a trace), not by running
  it all again.

## Where there's no test environment

Some things can't be checked on a test environment: there's none, or the outside service has none. Then
the change is checked for real, in a way that changes nothing: a dry run that stops before it acts, a
test account, a sandbox, an action taken and undone. `WOW.md` names that check; the PR says it ran and
what it showed. Never a real purchase, message or payment on someone's behalf to check a change.
