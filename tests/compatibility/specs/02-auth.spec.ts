import { test, expect } from '../support/fixtures';
import { account } from '../support/target';
import { ROLES, ROLE_KEYS } from '../../regression/support/roles';
import { DashboardPage, LoginPage } from '../../regression/pages';

// Login and logout through the real login page, once per role. Read-only: runs on production.
test.describe('Login and logout for each role', () => {
  ROLE_KEYS.forEach((role, i) => {
    const id = `TC-CMP-${String(i + 3).padStart(2, '0')}`;
    test(`${id} [${ROLES[role].label}] Log in opens the role's dashboard; log out returns to the login page`, async ({ page }) => {
      const login = new LoginPage(page);
      const dashboard = new DashboardPage(page);
      const { email, password } = account(role);

      await login.goto();
      await test.step('log in', () => login.login(email, password));
      await test.step('lands on own dashboard', () => dashboard.expectLoadedFor(role));
      await test.step('log out', () => dashboard.logout());
      await expect(login.signIn).toBeVisible();
      await test.step('Back does not reopen the dashboard', async () => {
        await page.goBack();
        await expect(login.signIn).toBeVisible();
        await expect(dashboard.profileButton).toBeHidden();
      });
    });
  });
});
