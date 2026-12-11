import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ReportFilters } from './ReportFilters';
import { ReportDetailPage } from './ReportDetailPage';

/** The investigator's "My Submitted Reports" list (/municipal/reports). */
export class ReportsPage extends BasePage {
  readonly filters: ReportFilters;
  readonly rows: Locator;
  readonly statusFilter: Locator;
  readonly empty: Locator;

  constructor(page: Page) {
    super(page);
    this.filters = new ReportFilters(page);
    this.rows = page.getByTestId('report-row');
    this.empty = page.getByText('No reports found');
    // This page's own status dropdown (not part of ReportFilters), found by its first option.
    this.statusFilter = page.getByRole('combobox').filter({ has: page.getByRole('option', { name: 'All Statuses' }) });
  }

  async goto() {
    await this.page.goto('/municipal/reports');
    await expect(this.pageTitle).toHaveText('My Submitted Reports');
    // Wait for the list itself, so filters are not changed before the reports arrive.
    await expect(this.rows.first().or(this.empty)).toBeVisible();
  }

  row(text: string) {
    return this.rows.filter({ hasText: text });
  }

  async filterByStatus(label: 'Submitted' | 'Approved' | 'Returned' | 'All Statuses') {
    await this.statusFilter.selectOption({ label });
  }

  async open(text: string) {
    await this.row(text).getByRole('button', { name: 'View' }).click();
    const detail = new ReportDetailPage(this.page);
    await expect(detail.title).toBeVisible();
    return detail;
  }
}
