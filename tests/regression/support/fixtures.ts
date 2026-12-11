import fs from 'fs';
import { test as base, Browser, BrowserContext, Page } from '@playwright/test';
import { authFile } from './env';
import { RoleKey } from './roles';
import { submitSpotReport, CreatedReport } from './api';
import { ArchivePage, DashboardPage, LoginPage, ReportsPage, ReviewPage, SpotReportPage } from '../pages';

/** Saved by setup/auth.setup.ts after one real UI login per role. */
export const sessionFile = (role: RoleKey) => authFile(`session-${role}`);
export const storageFile = (role: RoleKey) => authFile(`storage-${role}`);

/** A signed-in browser tab for one role, with its page objects ready to use. */
export class RoleSession {
  constructor(readonly role: RoleKey, readonly page: Page) {}
  get dashboard() { return new DashboardPage(this.page); }
  get reports() { return new ReportsPage(this.page); }
  get spotForm() { return new SpotReportPage(this.page); }
  get review() { return new ReviewPage(this.page, this.role); }
  get archive() { return new ArchivePage(this.page); }
}

/**
 * FireTrack keeps its login in sessionStorage, which Playwright's storageState does not save.
 * So each role's context loads its storageState (cookies + localStorage) AND gets the saved
 * sessionStorage put back before any page script runs.
 */
async function openAs(browser: Browser, role: RoleKey, contexts: BrowserContext[], baseURL?: string) {
  const { token, user } = JSON.parse(fs.readFileSync(sessionFile(role), 'utf8'));
  const context = await browser.newContext({ storageState: storageFile(role), baseURL, timezoneId: 'Asia/Manila' });
  contexts.push(context);
  await context.addInitScript(([t, u]) => {
    if (!sessionStorage.getItem('token')) {
      sessionStorage.setItem('token', t);
      sessionStorage.setItem('user', u);
    }
  }, [token, JSON.stringify(user)]);
  return new RoleSession(role, await context.newPage());
}

type Fixtures = {
  /** Signed-out login screen. */
  loginPage: LoginPage;
  /** Opens a new signed-in tab for a role: `const chief = await as('municipalChief')`. */
  as: (role: RoleKey) => Promise<RoleSession>;
  /** A fresh [TEST] Spot report, submitted by the [TEST] investigator to the Municipal Chief IIS. */
  testReport: CreatedReport;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    const login = new LoginPage(page);
    await login.goto();
    await use(login);
  },

  as: async ({ browser, baseURL }, use, testInfo) => {
    const contexts: BrowserContext[] = [];
    await use((role) => openAs(browser, role, contexts, baseURL));
    // Keep a screenshot of every open tab when a test fails (the default page is not used here).
    if (testInfo.status !== testInfo.expectedStatus) {
      for (const [i, context] of contexts.entries())
        for (const p of context.pages())
          await testInfo.attach(`tab-${i + 1}`, { body: await p.screenshot({ fullPage: true }), contentType: 'image/png' }).catch(() => {});
    }
    await Promise.all(contexts.map((c) => c.close()));
  },

  testReport: async ({}, use) => {
    await use(await submitSpotReport());
    // Removed with the [TEST] investigator in setup/cleanup.teardown.ts.
  },
});

export { expect } from '@playwright/test';
