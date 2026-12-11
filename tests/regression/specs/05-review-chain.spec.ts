import { test, expect } from '../support/fixtures';
import { submitSpotReport, CreatedReport } from '../support/api';
import { testLabel } from '../support/testData';

// One report followed through all three review levels, so these run in order.
test.describe.serial('Review chain: Municipal Chief IIS -> Municipal Fire Marshal -> Provincial Chief IIS', () => {
  let report: CreatedReport;
  test.beforeAll(async () => {
    report = await submitSpotReport();
  });

  test('TC-MNT-23 [Municipal Chief IIS] Approves a submitted report', async ({ as }) => {
    const chief = await as('municipalChief');
    await chief.review.goto();
    await chief.review.open(report.ref);
    await chief.review.approveReport();

    const inv = await as('investigator');
    await inv.reports.goto();
    await expect(inv.reports.row(report.address)).toContainText('Approved');
  });

  test('TC-MNT-24 [Municipal Fire Marshal] Approves the report the investigator forwarded', async ({ as }) => {
    const inv = await as('investigator');
    await inv.reports.goto();
    await (await inv.reports.open(report.address)).forwardTo('Municipal Fire Marshal');

    const marshal = await as('fireMarshal');
    await marshal.review.goto();
    await marshal.review.open(report.ref);
    await marshal.review.approveReport();

    await inv.reports.goto();
    await expect(inv.reports.row(report.address)).toContainText('Approved');
  });

  test('TC-MNT-25 [Provincial Chief IIS] Gives final approval; the report moves to the Archive', async ({ as }) => {
    const inv = await as('investigator');
    await inv.reports.goto();
    await (await inv.reports.open(report.address)).forwardTo('Provincial Chief IIS');

    const prov = await as('provincialChief');
    await prov.review.goto();
    await prov.review.open(report.ref);
    await prov.review.approveReport();

    await prov.archive.goto();
    await expect(prov.archive.row(report.ref)).toBeVisible();
  });
});

test('TC-MNT-26 [Municipal Chief IIS] Returns a report with remarks; the investigator sees them', async ({ as, testReport }) => {
  const remarks = testLabel('remarks');
  const chief = await as('municipalChief');
  await chief.review.goto();
  await chief.review.open(testReport.ref);
  await chief.review.returnReport(remarks);

  const inv = await as('investigator');
  await inv.reports.goto();
  await expect(inv.reports.row(testReport.address)).toContainText('Returned');
  const detail = await inv.reports.open(testReport.address);
  await expect(detail.remarks).toContainText(remarks);
});
