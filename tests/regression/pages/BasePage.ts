import { Locator, Page, expect } from '@playwright/test';

/** What every signed-in page shares: the page title and the header's profile menu. */
export class BasePage {
  /** The page's own content area (the header and sidebar sit outside it). */
  readonly main: Locator;
  readonly pageTitle: Locator;
  readonly profileButton: Locator;
  readonly logoutButton: Locator;

  constructor(readonly page: Page) {
    this.main = page.getByRole('main');
    this.pageTitle = this.main.getByRole('heading', { level: 1 });
    this.profileButton = page.getByRole('button', { name: 'Profile' });
    this.logoutButton = page.getByRole('button', { name: 'Log Out', exact: true });
  }

  /** A toast or inline message with this text. */
  message(text: string | RegExp) {
    return this.page.getByText(text).first();
  }

  async logout() {
    await this.profileButton.click();
    await this.logoutButton.click();
    await this.page.waitForURL(/\/login/);
  }

  async expectPath(path: string) {
    await this.page.waitForURL((url) => url.pathname === path);
    expect(new URL(this.page.url()).pathname).toBe(path);
  }
}
