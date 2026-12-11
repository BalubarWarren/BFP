import { test, expect } from '../support/fixtures';
import { ROLES, ROLE_KEYS } from '../support/roles';

// The pages each role may not open are listed once, in support/roles.ts.
test.describe('Role-based page access', () => {
  ROLE_KEYS.forEach((role, i) => {
    const id = `TC-MNT-${String(i + 13).padStart(2, '0')}`;
    const { label, home, blocked } = ROLES[role];
    test(`${id} [${label}] Pages of other roles redirect to ${home}`, async ({ as }) => {
      const { page, dashboard } = await as(role);
      for (const path of blocked) {
        await test.step(`${path} -> ${home}`, async () => {
          await page.goto(path);
          await dashboard.expectPath(home);
          await expect(dashboard.pageTitle).toHaveText(ROLES[role].dashboardHeading);
        });
      }
    });
  });

  test('TC-MNT-18 [Signed out] A dashboard page redirects to the login page', async ({ page }) => {
    await page.goto('/municipal/reports');
    await page.waitForURL(/\/login\?next=%2Fmunicipal%2Freports/);
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible();
  });
});
