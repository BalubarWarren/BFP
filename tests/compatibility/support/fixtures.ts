import fs from 'fs';
import { test as base, BrowserContext, Page } from '@playwright/test';
import { RoleKey } from '../../regression/support/roles';
import { IssueLog } from './checks';
import { BASE_URL, sessionFile, storageFile } from './target';

type Fixtures = {
  /** Fail the test on any console error, page error or failed request (default true). */
  failOnIssues: boolean;
  /** Console errors and failed requests seen in every tab the test opened. */
  issueLog: IssueLog;
  /** A new signed-in tab for a role (sign-in saved once by setup/sessions.setup.ts). */
  as: (role: RoleKey) => Promise<Page>;
};

export const test = base.extend<Fixtures>({
  failOnIssues: [true, { option: true }],

  issueLog: [async ({ browser, failOnIssues }, use, info) => {
    info.annotations.push({ type: 'browser', description: `${browser.browserType().name()} ${browser.version()}` });
    const log = new IssueLog();
    await use(log);
    if (log.expected.length) {
      await info.attach('expected-error-responses (asked for by the test)', { body: JSON.stringify(log.expected, null, 2), contentType: 'application/json' });
    }
    if (log.cancelled.length) {
      await info.attach('cancelled-requests (not counted as errors)', { body: JSON.stringify(log.cancelled, null, 2), contentType: 'application/json' });
    }
    if (log.issues.length) {
      await info.attach('console-errors-and-failed-requests', { body: JSON.stringify(log.issues, null, 2), contentType: 'application/json' });
      if (failOnIssues && info.status === info.expectedStatus) {
        throw new Error(`${log.issues.length} console error(s) / failed request(s):\n` + log.issues.map((i) => `  [${i.kind}] on ${i.page}: ${i.text}`).join('\n'));
      }
    }
  }, { auto: true }],

  context: async ({ context, issueLog }, use) => {
    context.on('page', (p) => issueLog.watch(p));
    await use(context);
  },

  as: async ({ browser, issueLog, viewport }, use, info) => {
    const contexts: BrowserContext[] = [];
    await use(async (role) => {
      const { token, user } = JSON.parse(fs.readFileSync(sessionFile(role), 'utf8'));
      const context = await browser.newContext({ storageState: storageFile(role), baseURL: BASE_URL, viewport, timezoneId: 'Asia/Manila' });
      contexts.push(context);
      // FireTrack keeps its login in sessionStorage, which storageState does not save.
      await context.addInitScript(([t, u]) => {
        if (location.protocol !== 'http:' && location.protocol !== 'https:') return; // about:blank
        if (!sessionStorage.getItem('token')) {
          sessionStorage.setItem('token', t);
          sessionStorage.setItem('user', u);
        }
      }, [token, JSON.stringify(user)]);
      context.on('page', (p) => issueLog.watch(p));
      return context.newPage();
    });
    if (info.status !== info.expectedStatus) {
      for (const [i, c] of contexts.entries())
        for (const p of c.pages())
          await info.attach(`tab-${i + 1}`, { body: await p.screenshot({ fullPage: true }), contentType: 'image/png' }).catch(() => {});
    }
    await Promise.all(contexts.map((c) => c.close()));
  },
});

export { expect } from '@playwright/test';
