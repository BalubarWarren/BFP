import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** Report Archive (/archive): reports that cleared final approval. */
export class ArchivePage extends BasePage {
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    this.rows = page.getByTestId('report-row');
  }

  async goto() {
    await this.page.goto('/archive');
    await expect(this.pageTitle).toHaveText('Archive');
  }

  row(text: string) {
    return this.rows.filter({ hasText: text });
  }
}
