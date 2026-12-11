import { test, expect } from '../support/fixtures';
import { LoginPage } from '../../regression/pages';

// FireTrack is no longer an installable app (PWA). public/sw.js is now only a clean-up worker that
// unregisters itself, and app/layout.jsx removes any service worker left by the old app. These
// tests check both browsers handle that the same way. Read-only (browser state only): runs on production.
test.describe('PWA and offline behaviour', () => {
  test('TC-CMP-25 [Signed out] No service worker or app manifest; an old service worker is removed', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await expect(login.signIn).toBeVisible();

    expect(await page.evaluate(() => 'serviceWorker' in navigator), 'the browser supports service workers').toBe(true);
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(0);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 'no service worker after loading').toBe(0);

    // A user who installed the old app still has its worker: register it, then load the app again.
    const registered = await page.evaluate(async () => {
      try { await navigator.serviceWorker.register('/sw.js'); return 'ok'; } catch (e) { return String(e); }
    });
    expect(registered, 'the old worker can still be registered (to simulate an old install)').toBe('ok');
    await login.goto();
    await expect(login.signIn).toBeVisible();
    await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
      { message: 'the old service worker is removed', timeout: 15_000 }).toBe(0);
  });

  test.describe(() => {
    // Going offline makes the page's own requests fail on purpose; those are the expected result here.
    test.use({ failOnIssues: false });

    test('TC-CMP-26 [Signed out] Offline shows the browser\'s offline page; the app loads again when back online', async ({ page, context }) => {
      const login = new LoginPage(page);
      await login.goto();
      await expect(login.signIn).toBeVisible();

      await context.setOffline(true);
      const error = await page.reload().then(() => null, (e: Error) => e.message);
      expect(error, 'reloading while offline fails in the browser (FireTrack has no offline page)').toMatch(/ERR_INTERNET_DISCONNECTED|NS_ERROR_OFFLINE|offline/i);

      await context.setOffline(false);
      // Firefox's own offline page reloads itself as soon as the connection is back (Edge waits
      // for the user), so our navigation can be interrupted by that reload: retry until it loads.
      await expect(async () => {
        await login.goto();
        await expect(login.signIn).toBeVisible({ timeout: 5_000 });
      }).toPass({ timeout: 45_000 });
    });
  });
});
