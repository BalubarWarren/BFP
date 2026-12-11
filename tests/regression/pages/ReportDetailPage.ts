import { Locator, Page, expect } from '@playwright/test';

/** The investigator's report window, opened from My Submitted Reports. */
export class ReportDetailPage {
  readonly title: Locator;
  readonly remarks: Locator;
  readonly submitToNextLevel: Locator;
  readonly confirmSubmit: Locator;
  readonly close: Locator;

  constructor(readonly page: Page) {
    // "Report Details" is a small label above the report type; this section heading is unique to the window.
    this.title = page.getByRole('heading', { name: 'Incident Details' });
    this.remarks = page.locator('div:has(> p:text-is("Reviewer Remarks"))');
    this.submitToNextLevel = page.getByRole('button', { name: 'Submit to Next Level' });
    this.confirmSubmit = page.getByRole('button', { name: 'Submit', exact: true });
    this.close = page.getByRole('button', { name: 'Close', exact: true });
  }

  /** After a reviewer approves, the investigator passes the report up to the next reviewer. */
  async forwardTo(roleLabel: string) {
    await this.submitToNextLevel.click();
    await expect(this.page.getByText('This report will be sent to the')).toContainText(roleLabel);
    await this.confirmSubmit.click();
    await expect(this.page.getByText(`Report submitted to ${roleLabel} for review.`)).toBeVisible();
  }
}
