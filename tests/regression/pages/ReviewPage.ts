import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ReportFilters } from './ReportFilters';
import { ROLES, RoleKey } from '../support/roles';

/** A reviewer's incoming-report list and its Report Review window (Chief IIS, Fire Marshal, Provincial Chief IIS). */
export class ReviewPage extends BasePage {
  readonly filters: ReportFilters;
  readonly rows: Locator;
  readonly reviewDialog: Locator;
  readonly remarks: Locator;
  readonly approve: Locator;
  readonly returnButton: Locator;
  readonly reviewedTab: Locator;

  constructor(page: Page, readonly role: RoleKey) {
    super(page);
    if (!ROLES[role].review) throw new Error(`${role} does not review reports`);
    this.filters = new ReportFilters(page);
    this.rows = page.getByTestId('report-row');
    this.reviewDialog = page.getByRole('heading', { name: 'Report Review', level: 2 });
    this.remarks = page.getByPlaceholder('Enter corrections or notes here...');
    this.approve = page.getByRole('button', { name: 'Approve', exact: true });
    this.returnButton = page.getByRole('button', { name: 'Return', exact: true });
    this.reviewedTab = page.getByRole('button', { name: 'Reports Reviewed' });
  }

  async goto() {
    await this.page.goto(ROLES[this.role].review!.path);
    // Wait for the list itself (or its empty message) before searching or opening a report.
    // A page with two lists (Provincial: incoming and reviewed) can show a row in one and the
    // empty message in the other at the same time, so either one is enough.
    await expect(this.rows.first().or(this.page.getByText(/^No (pending )?reports/).first()).first()).toBeVisible();
  }

  row(text: string) {
    return this.rows.filter({ hasText: text });
  }

  async open(reference: string) {
    await this.row(reference).getByRole('button', { name: ROLES[this.role].review!.openButton, exact: true }).click();
    await expect(this.reviewDialog).toBeVisible();
  }

  async approveReport() {
    await this.approve.click();
    await expect(this.reviewDialog).toBeHidden();
  }

  async returnReport(remarks: string) {
    await this.remarks.fill(remarks);
    await this.returnButton.click();
    await expect(this.reviewDialog).toBeHidden();
  }
}
