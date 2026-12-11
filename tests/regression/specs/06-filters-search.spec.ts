import { test, expect } from '../support/fixtures';
import { submitSpotReport, returnReport, CreatedReport } from '../support/api';
import { testLabel } from '../support/testData';

test.describe('Report list search and filters', () => {
  // Three [TEST] reports with different status and classification, shared by these read-only tests.
  let residential: CreatedReport, transport: CreatedReport, returned: CreatedReport;
  test.beforeAll(async () => {
    residential = await submitSpotReport({ category: 'RESIDENTIAL' });
    transport = await submitSpotReport({ category: 'TRANSPORT' });
    returned = await submitSpotReport();
    await returnReport(returned.id, testLabel('remarks'));
  });

  test('TC-MNT-27 [Investigator] Search by reference number shows only that report', async ({ as }) => {
    const { reports } = await as('investigator');
    await reports.goto();
    await reports.filters.searchFor(transport.ref);
    await expect(reports.rows).toHaveCount(1);
    await expect(reports.rows.first()).toContainText(transport.ref);
  });

  test('TC-MNT-28 [Investigator] Status filter "Returned" lists only returned reports', async ({ as }) => {
    const { reports } = await as('investigator');
    await reports.goto();
    await reports.filterByStatus('Returned');
    await expect(reports.row(returned.address)).toBeVisible();
    await expect(reports.row(residential.address)).toBeHidden();
    for (const row of await reports.rows.all()) await expect(row).toContainText('Returned');
  });

  test('TC-MNT-29 [Investigator] Classification filter "Transport" hides other classifications', async ({ as }) => {
    const { reports } = await as('investigator');
    await reports.goto();
    await reports.filters.byClassification('Transport');
    await expect(reports.row(transport.address)).toBeVisible();
    await expect(reports.row(residential.address)).toBeHidden();
  });

  test('TC-MNT-30 [Investigator] A search with no match shows "No reports match your search."', async ({ as }) => {
    const { reports } = await as('investigator');
    await reports.goto();
    await reports.filters.searchFor(testLabel('no-such-report'));
    await expect(reports.filters.noMatch).toBeVisible();
    await expect(reports.rows).toHaveCount(0);
  });

  test('TC-MNT-31 [Municipal Chief IIS] Location filter finds an incoming report by its address', async ({ as }) => {
    const { review } = await as('municipalChief');
    await review.goto();
    await review.filters.byLocation(residential.address);
    await expect(review.rows).toHaveCount(1);
    await expect(review.rows.first()).toContainText(residential.ref);
    await review.filters.clear.click();
    await expect(review.row(transport.ref)).toBeVisible();
  });
});
