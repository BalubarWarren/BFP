import { defineConfig, devices } from '@playwright/test';
import { BASE_URL } from './tests/regression/support/env';

/**
 * FireTrack regression suite (ISO/IEC 25010 Maintainability evaluation).
 *   npx playwright test -c playwright.regression.config.ts                  all browsers
 *   npx playwright test -c playwright.regression.config.ts --project=chromium
 * Local only: tests/regression/support/env.ts refuses a non-localhost REG_BASE_URL.
 */
export default defineConfig({
  testDir: './tests/regression',
  outputDir: './test-results/regression',
  fullyParallel: false,
  workers: 1, // a single local dev server; the review chain also runs in order
  retries: 0, // a failure is reported, never hidden by a retry
  forbidOnly: true,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report/regression', open: 'never' }],
    ['json', { outputFile: 'test-results/regression-results.json' }],
  ],
  use: {
    baseURL: BASE_URL,
    timezoneId: 'Asia/Manila',
    actionTimeout: 20_000,
    navigationTimeout: 60_000, // the dev server compiles a page on its first visit
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /setup[\\/]auth\.setup\.ts/, teardown: 'cleanup' },
    { name: 'cleanup', testMatch: /setup[\\/]cleanup\.teardown\.ts/ },
    { name: 'chromium', testMatch: /specs[\\/].*\.spec\.ts/, dependencies: ['setup'], use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testMatch: /specs[\\/].*\.spec\.ts/, dependencies: ['setup'], use: { ...devices['Desktop Firefox'] } },
    { name: 'edge', testMatch: /specs[\\/].*\.spec\.ts/, dependencies: ['setup'], use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  ],
});
