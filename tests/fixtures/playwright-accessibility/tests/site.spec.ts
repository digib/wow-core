// Each of playwright-accessibility's checks on the made-up site, once where it passes and once where it
// fails: tests/playwright-accessibility.test.ts runs it and holds each test's outcome to its title, which
// ends in "passes" or "fails".
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { expectAccessible, expectLanguage, expectPageAccessible, expectReflow, expectTree, scan, sitemap, tabTo, undecidedFile, type Variant } from '../.agents/skills/playwright-accessibility/accessibility.ts';

const variants: Variant[] = [
  { name: 'phone, light', options: { viewport: { width: 375, height: 740 }, isMobile: true, colorScheme: 'light' } },
  { name: 'desktop, dark', options: { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' } },
];

for (const [path, outcome] of [
  ['/clean.html', 'passes'],
  ['/listed.html', 'passes'],
  ['/off.html', 'passes'],
  ['/menu.html', 'passes'],
  ['/violation.html', 'fails'],
  ['/gone.html', 'fails'],
  ['/dark.html', 'fails'],
  ['/small-target.html', 'fails'],
  ['/moved.html', 'passes'],
  ['/menu-known.html', 'passes'],
]) {
  test(`scan ${path} ${outcome}`, ({ browser, baseURL }) => expectPageAccessible({ browser, baseURL }, path, variants));
}

for (const [path, outcome] of [['/menu.html', 'fails'], ['/menu-known.html', 'passes'], ['/menu-gone.html', 'fails']]) {
  test(`revealed ${path} opened ${outcome}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('button', { name: 'Menu' }).click();
    await expectAccessible(page, 'the menu open');
  });
}

test('undecided /undecided.html passes', async ({ page }) => {
  await page.goto('/undecided.html');
  expect(await scan(page)).toEqual([]);
  const written = readFileSync(undecidedFile(), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  expect(written).toContainEqual(expect.objectContaining({ rule: 'color-contrast', page: '/undecided.html', element: 'p' }));
});

test('undecided at a variant passes', async ({ browser, baseURL }) => {
  await expectPageAccessible({ browser, baseURL }, '/undecided.html', variants);
  const written = readFileSync(undecidedFile(), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  expect(written).toContainEqual(expect.objectContaining({ rule: 'color-contrast', page: '/undecided.html', variant: 'desktop, dark' }));
});

for (const [path, outcome] of [['/clean.html', 'passes'], ['/wide.html', 'fails']]) {
  test(`reflow ${path} ${outcome}`, async ({ page }) => {
    await page.goto(path);
    await expectReflow(page);
  });
}

for (const [path, outcome] of [['/clean.html', 'passes'], ['/nofocus.html', 'fails'], ['/covered.html', 'fails']]) {
  test(`keyboard ${path} ${outcome}`, async ({ page }) => {
    await page.goto(path);
    await tabTo(page, 'link', 'Buy tickets');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/listed\.html$/);
  });
}

for (const [path, outcome] of [['/clean.html', 'passes'], ['/wrong-lang.html', 'fails']]) {
  test(`language ${path} ${outcome}`, async ({ page }) => {
    await page.goto(path);
    await expectLanguage(page, 'en');
  });
}

for (const [path, outcome] of [['/clean.html', 'passes'], ['/tree.html', 'fails']]) {
  test(`tree ${path} ${outcome}`, async ({ page }) => {
    await page.goto(path);
    await expectTree(page, 'events');
  });
}

test('sitemap passes', async ({ baseURL }) => {
  expect(await sitemap(baseURL!)).toEqual(['/clean.html', '/listed.html']);
});
