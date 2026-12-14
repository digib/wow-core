// The made-up site's Playwright config, copied with the spec into a scratch project
// (tests/playwright-accessibility.test.ts), which serves the site and gives its address as BASE_URL.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  retries: 0,
  reporter: 'json',
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  use: { baseURL: process.env.BASE_URL, browserName: 'chromium' },
});
