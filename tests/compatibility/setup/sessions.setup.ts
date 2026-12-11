import fs from 'fs';
import { test as setup, expect } from '@playwright/test';
import { ROLES, ROLE_KEYS } from '../../regression/support/roles';
import { LoginPage } from '../../regression/pages';
import { AUTH_DIR, account, sessionFile, storageFile } from '../support/target';

// One real login per role; the page tests then start already signed in.
for (const role of ROLE_KEYS) {
  setup(`sign in once as ${ROLES[role].label}`, async ({ page }) => {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const { email, password } = account(role);
    const login = new LoginPage(page);
    await login.goto();
    await login.login(email, password);
    await page.waitForURL((url) => url.pathname === ROLES[role].home);
    const session = await page.evaluate(() => ({
      token: sessionStorage.getItem('token'),
      user: JSON.parse(sessionStorage.getItem('user') || 'null'),
    }));
    expect(session.token, 'login stored a token').toBeTruthy();
    fs.writeFileSync(sessionFile(role), JSON.stringify(session));
    await page.context().storageState({ path: storageFile(role) });
  });
}
