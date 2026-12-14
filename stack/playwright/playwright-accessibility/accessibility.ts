// The accessibility skill's checks that fail (its "The checks that fail"), worked in Playwright with
// @axe-core/playwright: imported by the project's own tests from .agents/skills/playwright-accessibility/.
//   - expectPageAccessible: one public page scanned at each variant (width, theme), its findings held
//     against the record's known failures: one not listed fails, and so does a listed one that's gone;
//   - expectAccessible: a revealed state (an open menu, a dialog, a form's errors), after the journey's
//     test opens it, held against the record's rows for that state: one not listed fails, and so does
//     a listed one that's gone;
//   - expectReflow, tabTo, expectLanguage, expectTree: what a scan can't judge;
//   - sitemap: the public pages, from the sitemap.
// The scan's undecided items are written out for the pass by hand, failing nothing. live.ts runs the same
// scan against live pages, read-only.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { known, RECORD } from '../accessibility/check-accessibility.ts';

/** The level's tags: WCAG 2.2 at AA, the rules of 2.0 and 2.1 included. target-size runs under wcag22aa. */
export const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** A finding as the record lists it: the rule as axe names it, the page by its path, the element as axe reports it */
export interface Finding { rule: string; page: string; element: string }
/** An item the scan couldn't decide, with axe's words on what to look at, and the variant it was seen at where there was one */
export interface Undecided extends Finding { help: string; variant?: string }
/** One way a page is looked at: its name in a message, and the context it's opened in (viewport, colorScheme, locale) */
export interface Variant { name: string; options: BrowserContextOptions }

/** The file the undecided items go to, one JSON line each: the pass by hand's list, in the run's output */
export const undecidedFile = () => join(test.info().project.outputDir, 'accessibility-undecided.jsonl');

/** axe's target as one line: the selector, frames and shadow roots joined with " >> " */
const element = (target: unknown[]): string => target.flat(Infinity as 1).join(' >> ');
const same = (a: Finding, b: Finding) => a.rule === b.rule && a.page === b.page && a.element === b.element;
const UNLISTED = `not in ${RECORD}'s known failures: fix each, or list it with its issue`;
const GONE = `listed in ${RECORD} and no longer found: take each off the list`;

/** What was found that the rows don't list, and what they list that wasn't found, failing on either */
function hold(found: Finding[], rows: Finding[], also: Finding[] = []): void {
  const unlisted = found.filter((f) => !rows.some((k) => same(k, f)) && !also.some((k) => same(k, f)));
  const gone = rows.filter((k) => !found.some((f) => same(k, f)));
  expect({ [UNLISTED]: unlisted.map(line), [GONE]: gone.map(line) }).toEqual({ [UNLISTED]: [], [GONE]: [] });
}
const line = (f: Finding) => `${f.rule} on ${f.page} at ${f.element}`;

/** The record's known failures and rules off for one page, as the accessibility skill's check reads them */
export function record(file = RECORD): ReturnType<typeof known> {
  return existsSync(file) ? known(readFileSync(file, 'utf8')) : { failures: [], off: [] };
}

/**
 * A page scanned as it is now, for the level's rules, with the rules off for its path left out: what it
 * violates, and what axe couldn't decide. Nothing is excluded: excluding an element switches every rule
 * off for it (the gate refuses a scan of a test's own).
 */
export async function analyze(page: Page, listed = record()): Promise<{ violations: Undecided[]; undecided: Undecided[] }> {
  const path = new URL(page.url()).pathname;
  const off = listed.off.filter((o) => o.page === path).map((o) => o.rule);
  const results = await new AxeBuilder({ page }).withTags(TAGS).disableRules(off).analyze();
  const findings = (kind: typeof results.violations) => kind.flatMap((r) => r.nodes.map((n) => ({ rule: r.id, page: path, element: element(n.target), help: r.help })));
  return { violations: findings(results.violations), undecided: findings(results.incomplete) };
}

/** A page scanned in a test: its violations returned, never thrown, and its undecided items appended to the undecided file, with the variant they were seen at */
export async function scan(page: Page, listed = record(), variant?: string): Promise<Finding[]> {
  const { violations, undecided } = await analyze(page, listed);
  if (undecided.length) {
    const file = undecidedFile();
    mkdirSync(join(file, '..'), { recursive: true });
    appendFileSync(file, undecided.map((u) => `${JSON.stringify(variant ? { ...u, variant } : u)}\n`).join(''));
  }
  return violations.map(({ rule, page, element }) => ({ rule, page, element }));
}

/** Whether the record lists a finding among its known failures, in any state */
export const isListed = (f: Finding, listed = record()) => listed.failures.some((k) => same(k, f));

/**
 * A revealed state, once the journey's test has opened it, by the name the record's State column gives
 * it ("the filter dialog open"): a violation the record lists for neither this state nor the page as
 * loaded fails, and so does one listed for this state that's gone.
 */
export async function expectAccessible(page: Page, state: string, listed = record()): Promise<void> {
  const found = await scan(page, listed, state);
  const path = new URL(page.url()).pathname;
  hold(found, listed.failures.filter((k) => k.page === path && k.state === state), listed.failures.filter((k) => k.page === path && !k.state));
}

/**
 * One public page at each variant: what any variant finds and the record doesn't list fails, and so does a
 * known failure on this page that no variant finds any more, so the list only shrinks. The page is the
 * address it ends at, after redirects, for the findings and the record's rows alike; a row with a state
 * is that state's test's (expectAccessible).
 */
export async function expectPageAccessible(
  { browser, baseURL }: { browser: Browser; baseURL: string | undefined },
  path: string,
  variants: Variant[],
  listed = record(),
): Promise<void> {
  const found: Finding[] = [];
  const reached = new Set<string>();
  for (const variant of variants) {
    const context = await browser.newContext({ ...variant.options, baseURL });
    try {
      const page = await context.newPage();
      await page.goto(path);
      reached.add(new URL(page.url()).pathname);
      for (const f of await scan(page, listed, variant.name)) if (!found.some((g) => same(g, f))) found.push(f);
    } finally {
      await context.close();
    }
  }
  hold(found, listed.failures.filter((k) => reached.has(k.page) && !k.state));
}

/** How far a page goes past the viewport: 0 when it fits, measured by scrolling, as the testing skill says */
export async function overflowsBy(page: Page): Promise<number> {
  const width = page.viewportSize()!.width;
  return page.evaluate((width) => {
    const top = window.scrollY;
    window.scrollTo({ left: document.documentElement.scrollWidth, top, behavior: 'instant' });
    const scrolled = window.scrollX;
    window.scrollTo({ left: 0, top, behavior: 'instant' });
    return Math.max(scrolled, window.innerWidth - width);
  }, width);
}

/** Reflow: the page at 320 CSS px wide scrolls only up and down (1.4.10) */
export async function expectReflow(page: Page): Promise<void> {
  const height = page.viewportSize()?.height ?? 640;
  await page.setViewportSize({ width: 320, height });
  expect(await overflowsBy(page), `${new URL(page.url()).pathname} scrolls sideways at 320 CSS px`).toBe(0);
}

/** The room around a focused element its outline is looked for in: an indicator drawn further out is missed */
const PAD = 8;

/** Whether nothing covers the element entirely: its centre or one of its corners is the element itself (2.4.11) */
const uncovered = (el: Element) => {
  const r = el.getBoundingClientRect();
  const root = el.getRootNode() as Document | ShadowRoot;
  const points = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 1, r.top + 1], [r.right - 1, r.top + 1], [r.left + 1, r.bottom - 1], [r.right - 1, r.bottom - 1]];
  return points.some(([x, y]) => { const top = root.elementFromPoint(x, y); return top !== null && (top === el || el.contains(top)); });
};

/**
 * Tab to an element by keyboard alone, as a journey walks it: at every step something is focused, it's
 * in the viewport and not covered entirely by something else (2.4.11), and it looks different focused
 * than not, so the focus can be seen (2.4.7). Fails when the element isn't reached in `max` steps. The
 * journey then presses Enter or Space itself. Inside a web component the element focused within it is
 * read; one inside an iframe isn't.
 */
export async function tabTo(page: Page, role: Parameters<Page['getByRole']>[0], name: string, max = 50): Promise<void> {
  const target = page.getByRole(role, { name, exact: true });
  await expect(target, `${role} "${name}" is to be one element on the page`).toHaveCount(1);
  for (let step = 1; step <= max; step++) {
    await page.keyboard.press('Tab');
    const what = `step ${step} towards ${role} "${name}"`;
    // A shadow host matches :focus with the element focused inside it, which comes after it
    const focused = page.locator(':focus').last();
    await expect(focused, `${what}: nothing is focused`).toBeAttached();
    await expect(focused, `${what}: the focused element is hidden`).toBeVisible();
    await expect(focused, `${what}: the focused element is outside the viewport`).toBeInViewport();
    const handle = (await focused.elementHandle())!;
    try {
      expect(await handle.evaluate(uncovered), `${what}: something covers the focused element`).toBe(true);
      const box = (await handle.boundingBox())!;
      const clip = { x: Math.max(0, box.x - PAD), y: Math.max(0, box.y - PAD), width: box.width + 2 * PAD, height: box.height + 2 * PAD };
      const shown = await page.screenshot({ clip, animations: 'disabled', caret: 'hide' });
      await handle.evaluate((el) => (el as HTMLElement).blur());
      const hidden = await page.screenshot({ clip, animations: 'disabled', caret: 'hide' });
      // Focused again, so the next Tab goes on from it; the browser keeps it shown as by keyboard
      await handle.evaluate((el) => (el as HTMLElement).focus());
      expect(shown.equals(hidden), `${what}: the focused element looks the same focused and not`).toBe(false);
    } finally {
      await handle.dispose();
    }
    if (await target.evaluate((el) => el === document.activeElement || el.contains(document.activeElement))) return;
  }
  throw new Error(`${role} "${name}" wasn't reached by keyboard in ${max} steps`);
}

/** The page carries its own language, as its html element's lang: "et" passes "et" and "et-EE" (3.1.1) */
export async function expectLanguage(page: Page, language: string): Promise<void> {
  await expect(page.locator('html'), `${new URL(page.url()).pathname} doesn't say it's in ${language}`)
    .toHaveAttribute('lang', new RegExp(`^${language}(-|$)`, 'i'));
}

/**
 * A step of a journey, its accessibility tree as a snapshot: `name` is the file, kept beside the test's
 * other snapshots, where an agent reads it for meaning. A change fails until it's accepted (--update-snapshots).
 */
export async function expectTree(page: Page, name: string): Promise<void> {
  await expect(page.locator('body')).toMatchAriaSnapshot({ name: `${name}.aria.yml` });
}

/**
 * The public pages, as paths, from a site's sitemaps: those its robots.txt names, or /sitemap.xml, an
 * index followed. Never a list kept by hand. An answer that isn't a sitemap (a page answering every
 * address) is refused, never read as none.
 */
export async function sitemap(address: string): Promise<string[]> {
  const seen = new Set<string>();
  const read = async (url: string): Promise<string[]> => {
    if (seen.has(url)) return [];
    seen.add(url);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    const text = await response.text();
    if (!/<(urlset|sitemapindex)[\s>]/.test(text)) throw new Error(`${url} isn't a sitemap: name the pages to scan`);
    const locations = [...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    return /<sitemapindex[\s>]/.test(text) ? (await Promise.all(locations.map(read))).flat() : locations;
  };
  const robots = await fetch(new URL('/robots.txt', address)).then((r) => (r.ok ? r.text() : ''), () => '');
  const named = [...robots.matchAll(/^sitemap:\s*(\S+)/gim)].map((m) => new URL(m[1], address).href);
  const paths = (await Promise.all((named.length ? named : [new URL('/sitemap.xml', address).href]).map(read))).flat();
  return [...new Set(paths.map((url) => new URL(url).pathname))].sort();
}
