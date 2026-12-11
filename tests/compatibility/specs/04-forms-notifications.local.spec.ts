import fs from 'fs';
import path from 'path';
// These tests use the regression suite's fixtures: the temporary [TEST] investigator, its sample
// PDF and the [TEST] Spot report it submits. They change data, so this file runs on LOCAL only
// (support/env.ts in the regression suite refuses any other address) and setup/cleanup remove
// every [TEST] record afterwards.
import { test, expect } from '../../regression/support/fixtures';
import { AUTH_DIR } from '../../regression/support/env';
import { readState, samplePdf } from '../../regression/support/api';
import { recentFire } from '../../regression/support/testData';

test.describe('Form controls that often differ in Firefox (local only)', () => {
  test('TC-CMP-21 [Investigator] Date and time inputs accept typed values (form and search filter)', async ({ as }) => {
    const { page, spotForm, reports } = await as('investigator');
    const fire = recentFire();

    await test.step('Spot form: date and time of fire', async () => {
      await spotForm.goto();
      expect(await spotForm.dateOfFire.getAttribute('type')).toBe('date');
      expect(await spotForm.timeOfFire.getAttribute('type')).toBe('time');
      await spotForm.dateOfFire.fill(fire.date);
      await spotForm.timeOfFire.fill(fire.time);
      await expect(spotForm.dateOfFire).toHaveValue(fire.date);
      await expect(spotForm.timeOfFire).toHaveValue(fire.time);
      // The browser itself accepts the values as valid dates/times.
      expect(await spotForm.dateOfFire.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(true);
      expect(await spotForm.timeOfFire.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(true);
    });

    await test.step('Report search: Incident Date filter', async () => {
      await reports.goto();
      await page.getByRole('button', { name: 'More filters' }).click();
      const date = page.getByLabel('Incident Date');
      expect(await date.getAttribute('type')).toBe('date');
      await date.fill(fire.date);
      await expect(date).toHaveValue(fire.date);
      await expect(reports.rows.first().or(page.getByText(/No reports (found|match)/).first())).toBeVisible();
    });
  });

  test('TC-CMP-22 [Investigator] Dropdowns keep the chosen value, including the dependent ones', async ({ as }) => {
    const { page, spotForm, reports } = await as('investigator');

    await test.step('Classification, then the Sub-category list it fills', async () => {
      await spotForm.goto();
      await spotForm.category.selectOption('TRANSPORT');
      await expect(spotForm.category).toHaveValue('TRANSPORT');
      await expect.poll(() => spotForm.subCategory.locator('option').count()).toBeGreaterThan(1);
      await spotForm.subCategory.selectOption({ index: 1 });
      await expect(spotForm.subCategory).not.toHaveValue('');
    });

    await test.step('Barangay list of the municipality', async () => {
      await expect.poll(() => spotForm.barangay.evaluate((el) => el.tagName), { timeout: 15_000 }).toBe('SELECT');
      await spotForm.barangay.selectOption({ index: 1 });
      await expect(spotForm.barangay).not.toHaveValue('');
    });

    await test.step('Report list: status and classification filters', async () => {
      await reports.goto();
      await reports.filterByStatus('Submitted');
      await expect(reports.statusFilter.locator('option:checked')).toHaveText('Submitted');
      await page.getByRole('button', { name: 'More filters' }).click();
      const classification = page.getByLabel('Classification');
      await classification.selectOption({ index: 1 });
      await expect(classification).not.toHaveValue('');
    });
  });

  test('TC-CMP-23 [Investigator] File upload lists a PDF and flags a file type it will not accept', async ({ as }) => {
    const { page, spotForm } = await as('investigator');
    const wrongType = path.join(AUTH_DIR, 'TEST-not-allowed.exe');
    fs.writeFileSync(wrongType, 'MZ [TEST] not a real program');

    await spotForm.goto();
    await spotForm.attachments.setInputFiles([samplePdf(), wrongType]);
    const list = page.getByRole('listitem');
    await expect(list.filter({ hasText: 'TEST-sample.pdf' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove TEST-sample.pdf' })).toBeVisible();
    await expect(list.filter({ hasText: 'TEST-not-allowed.exe' })).toBeVisible();
    await expect(page.getByText(/Remove or replace the file above marked in red/)).toBeVisible();

    await page.getByRole('button', { name: 'Remove TEST-not-allowed.exe' }).click();
    await expect(page.getByText(/Remove or replace the file above marked in red/)).toBeHidden();
    await expect(list.filter({ hasText: 'TEST-sample.pdf' })).toBeVisible();
  });
});

test.describe('Notifications (local only)', () => {
  test('TC-CMP-24 [Municipal Chief IIS] A new [TEST] report appears in the notification list and opens the report', async ({ as, testReport }) => {
    const chief = await as('municipalChief');
    await chief.page.goto('/municipal/chief');
    await chief.page.getByRole('button', { name: /^Notifications \(\d+ unread\)/ }).click();
    const item = chief.page.locator('[role="button"][tabindex="0"]').filter({ hasText: readState().investigator.name! }).first();
    await expect(item).toBeVisible();
    await item.click();
    await expect(chief.page.getByText(testReport.ref).first()).toBeVisible();
  });
});
