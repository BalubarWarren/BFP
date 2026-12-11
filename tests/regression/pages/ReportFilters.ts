import { Locator, Page } from '@playwright/test';

/**
 * The search bar + "More filters" panel (components/reports/ReportSearchFilters.jsx).
 * The same component sits on every report list, so every page object reuses this one class.
 */
export class ReportFilters {
  readonly search: Locator;
  readonly moreFilters: Locator;
  readonly clear: Locator;
  readonly location: Locator;
  readonly classification: Locator;
  readonly status: Locator;
  readonly noMatch: Locator;

  constructor(readonly page: Page) {
    this.search = page.getByLabel('Search', { exact: true });
    this.moreFilters = page.getByRole('button', { name: 'More filters' });
    this.clear = page.getByRole('button', { name: 'Clear', exact: true });
    this.location = page.getByLabel('Incident Location');
    this.classification = page.getByLabel('Classification');
    this.status = page.getByLabel('Report Status');
    this.noMatch = page.getByText('No reports match your search.');
  }

  private async openMore() {
    if ((await this.moreFilters.getAttribute('aria-expanded')) !== 'true') await this.moreFilters.click();
  }

  async searchFor(text: string) {
    await this.search.fill(text);
  }

  async byLocation(text: string) {
    await this.openMore();
    await this.location.fill(text);
  }

  async byClassification(label: string) {
    await this.openMore();
    await this.classification.selectOption({ label });
  }

  async byStatus(label: string) {
    await this.openMore();
    await this.status.selectOption({ label });
  }
}
