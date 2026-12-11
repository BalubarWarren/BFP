import { test, expect } from '../support/fixtures';
import { account } from '../support/api';
import { ROLES, ROLE_KEYS } from '../support/roles';
import { DashboardPage } from '../pages';

test.describe('Authentication', () => {
  ROLE_KEYS.forEach((role, i) => {
    const id = `TC-MNT-${String(i + 1).padStart(2, '0')}`;
    test(`${id} [${ROLES[role].label}] Log in opens the role's dashboard; log out ends the session`, async ({ loginPage, page }) => {
      const { email, password } = account(role);
      const dashboard = new DashboardPage(page);

      await test.step('log in', () => loginPage.login(email, password));
      await test.step('lands on own dashboard', () => dashboard.expectLoadedFor(role));
      await test.step('log out', () => dashboard.logout());
      await expect(loginPage.signIn).toBeVisible();
      await test.step('Back does not reopen the dashboard', async () => {
        await page.goBack();
        await expect(loginPage.signIn).toBeVisible();
        await expect(dashboard.profileButton).toBeHidden();
      });
    });
  });

  test('TC-MNT-06 [Investigator] Wrong password shows "Invalid email or password"', async ({ loginPage, page }) => {
    await loginPage.login(account('investigator').email, 'WrongPassword-1');
    await expect(loginPage.error('Invalid email or password')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('TC-MNT-07 [Signed out] Empty email and password show "Email and password are required"', async ({ loginPage, page }) => {
    await loginPage.signIn.click();
    await expect(loginPage.error('Email and password are required')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});
