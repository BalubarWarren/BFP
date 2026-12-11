import { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly signIn: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByPlaceholder('your.email@bfp-benguet.gov.ph');
    this.password = page.getByPlaceholder('Enter your password');
    this.signIn = page.getByRole('button', { name: 'Sign In', exact: true });
  }

  async goto() {
    await this.page.goto('/login');
  }

  /** The boxes are read-only until clicked (stops browsers auto-filling them). */
  async login(email: string, password: string) {
    await this.email.click();
    await this.email.fill(email);
    await this.password.click();
    // Set directly so the password never appears in the HTML report or a trace's step list.
    await this.password.evaluate((el, value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, password);
    await this.signIn.click();
  }

  error(text: string | RegExp) {
    return this.page.getByText(text).first();
  }
}
