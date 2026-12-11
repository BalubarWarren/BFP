import { test as setup, expect } from '@playwright/test';
import { account, createTestInvestigator, deleteTestAccounts, writeSamplePdf } from '../support/api';
import { sessionFile, storageFile } from '../support/fixtures';
import { ROLES, ROLE_KEYS } from '../support/roles';
import { LoginPage } from '../pages';
import fs from 'fs';

setup('create the [TEST] investigator and sample file', async () => {
  await deleteTestAccounts(); // left over from an interrupted run
  await createTestInvestigator();
  writeSamplePdf();
});

// One real UI login per role; every test then starts already signed in.
for (const role of ROLE_KEYS) {
  setup(`sign in once as ${ROLES[role].label}`, async ({ page }) => {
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
