import { test, expect } from '../support/fixtures';
import { samplePdf } from '../support/api';
import { spotReport } from '../support/testData';

test.describe('Report submission and form validation', () => {
  test('TC-MNT-19 [Investigator] Submit a complete Spot Investigation report', async ({ as }) => {
    const { spotForm, reports } = await as('investigator');
    const data = spotReport();

    await spotForm.goto();
    await spotForm.fill(data);
    await spotForm.attach(samplePdf());
    await spotForm.submit.click();
    await expect(spotForm.submittedDialog).toBeVisible({ timeout: 60_000 });

    await reports.goto();
    await expect(reports.row(data.address)).toContainText('Submitted');
  });

  test('TC-MNT-20 [Investigator] Submitting without an attachment is refused', async ({ as }) => {
    const { spotForm } = await as('investigator');
    await spotForm.goto();
    await spotForm.fill(spotReport());
    await spotForm.submit.click();
    await expect(spotForm.missingAttachmentDialog).toBeVisible();
    await expect(spotForm.submittedDialog).toBeHidden();
  });

  test('TC-MNT-21 [Investigator] An empty form is stopped at the first required field (Time of Fire)', async ({ as }) => {
    const { spotForm, page } = await as('investigator');
    await spotForm.goto();
    await spotForm.submit.click();
    // Report Date and Date of Fire start filled in with today, so Time of Fire is the first empty required field.
    const invalid = await spotForm.firstInvalidField();
    expect(invalid?.name).toBe('timeOfIncident');
    expect(invalid?.message).not.toBe('');
    await expect(page).toHaveURL(/\/municipal\/reports\/spot$/);
    await expect(spotForm.submittedDialog).toBeHidden();
  });

  test('TC-MNT-22 [Investigator] A decimal casualty count shows "Casualty counts must be whole numbers"', async ({ as }) => {
    const { spotForm } = await as('investigator');
    await spotForm.goto();
    await spotForm.fill(spotReport({ injured: '1.5' }));
    await spotForm.attach(samplePdf());
    await spotForm.submit.click();
    await expect(spotForm.error).toHaveText('Casualty counts must be whole numbers');
    await expect(spotForm.submittedDialog).toBeHidden();
  });
});
