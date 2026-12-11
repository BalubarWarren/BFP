import { defineConfig, devices } from '@playwright/test';
import { BASE_URL, IS_LOCAL, TARGET } from './tests/compatibility/support/target';

/**
 * FireTrack cross-browser compatibility (ISO/IEC 25010 Compatibility): Microsoft Edge and Firefox
 * only, each at 1366x768 and 1920x1080. Chrome and WebKit are not part of this config.
 *
 *   npx playwright test -c playwright.compatibility.config.ts                      production (read-only checks)
 *   COMPAT_TARGET=local npx playwright test -c playwright.compatibility.config.ts  local: also the regression
 *        suite and the tests that create [TEST] data (cleaned up afterwards)
 */
const SIZES = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];
const BROWSERS = [
  { name: 'Microsoft Edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  { name: 'Firefox', use: { ...devices['Desktop Firefox'] } },
];

// Sign-in setup runs in Edge too, so no Chrome is used anywhere.
const edge = { ...devices['Desktop Edge'], channel: 'msedge' };

const setupProjects = IS_LOCAL
  ? [
      { name: 'compat-setup', testMatch: /compatibility[\\/]setup[\\/]sessions\.setup\.ts/, use: edge },
      { name: 'regression-setup', testMatch: /regression[\\/]setup[\\/]auth\.setup\.ts/, teardown: 'regression-cleanup', use: edge },
      { name: 'regression-cleanup', testMatch: /regression[\\/]setup[\\/]cleanup\.teardown\.ts/, use: edge },
    ]
  : [{ name: 'compat-setup', testMatch: /compatibility[\\/]setup[\\/]sessions\.setup\.ts/, use: edge }];

const browserProjects = BROWSERS.flatMap((b) =>
  SIZES.map((size) => ({
    name: `${b.name} ${size.width}x${size.height}`,
    use: { ...b.use, viewport: size },
    dependencies: IS_LOCAL ? ['compat-setup', 'regression-setup'] : ['compat-setup'],
    // Production: read-only compatibility checks only. Local: those, the local-only data tests,
    // and the reused regression suite (submission, review chain, filters and search).
    testMatch: IS_LOCAL
      ? [/compatibility[\\/]specs[\\/].*\.spec\.ts/, /regression[\\/]specs[\\/].*\.spec\.ts/]
      : [/compatibility[\\/]specs[\\/].*\.spec\.ts/],
    testIgnore: IS_LOCAL ? [] : [/\.local\.spec\.ts/],
  })),
);

export default defineConfig({
  testDir: './tests',
  outputDir: `./test-results/compatibility-${TARGET}`,
  fullyParallel: false,
  workers: 1, // the review chain runs in order, and one local server
  retries: 0, // a failure is reported, never hidden by a retry
  forbidOnly: true,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: `playwright-report/compatibility-${TARGET}`, open: 'never' }],
    ['json', { outputFile: `test-results/compatibility-${TARGET}.json` }],
  ],
  use: {
    baseURL: BASE_URL,
    timezoneId: 'Asia/Manila',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [...setupProjects, ...browserProjects],
});
