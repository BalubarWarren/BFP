import { test, expect } from '../support/fixtures';
import { ReportsPage } from '../../regression/pages';

// Menus and dialogs open and close the same way in both browsers. Read-only: runs on production
// (opening the notification list does not mark anything as read; only clicking a notification does).
test.describe('Menus and dialogs', () => {
  test('TC-CMP-19 [Municipal Chief IIS] Profile menu and notification list open and close', async ({ as }) => {
    const page = await as('municipalChief');
    await page.goto('/municipal/chief');
    const profile = page.getByRole('button', { name: 'Profile' });
    const logout = page.getByRole('button', { name: 'Log Out', exact: true });
    const bell = page.getByRole('button', { name: /^Notifications/ });
    const list = page.getByRole('heading', { name: 'Notifications', level: 3 });

    await test.step('profile menu: open, close with its button, open, close with Esc', async () => {
      await profile.click();
      await expect(logout).toBeVisible();
      await profile.click();
      await expect(logout).toBeHidden();
      await profile.click();
      await expect(logout).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(logout).toBeHidden();
    });

    await test.step('notification list: open, close with its button, open, close with Esc', async () => {
      await bell.click();
      await expect(list).toBeVisible();
      await expect(page.getByText('You’re all caught up').or(page.locator('[role="button"][tabindex="0"]').first())).toBeVisible();
      await bell.click();
      await expect(list).toBeHidden();
      await bell.click();
      await expect(list).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(list).toBeHidden();
    });
  });

  test('TC-CMP-20 [Investigator] Settings dialog and report window open and close', async ({ as }) => {
    const page = await as('investigator');
    await page.goto('/municipal');
    const settings = page.getByRole('button', { name: 'Settings' });
    const dialog = page.getByRole('heading', { name: 'Settings', level: 2 });

    await test.step('Settings: close with the X button', async () => {
      await settings.click();
      await expect(dialog).toBeVisible();
      await page.getByRole('button', { name: 'Close', exact: true }).first().click();
      await expect(dialog).toBeHidden();
    });
    await test.step('Settings: close with Esc', async () => {
      await settings.click();
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });
    await test.step('Settings: close by clicking outside it', async () => {
      await settings.click();
      await expect(dialog).toBeVisible();
      await page.mouse.click(5, 5);
      await expect(dialog).toBeHidden();
    });

    await test.step('Report window: open from the list, close with its Close button', async () => {
      const reports = new ReportsPage(page);
      await reports.goto();
      await expect(reports.rows.first(), 'the account needs at least one report to open').toBeVisible();
      await reports.rows.first().getByRole('button', { name: 'View' }).click();
      const title = page.getByText('Report Details', { exact: true });
      await expect(title).toBeVisible();
      await page.getByRole('button', { name: 'Close', exact: true }).last().click();
      await expect(title).toBeHidden();
    });
  });
});
