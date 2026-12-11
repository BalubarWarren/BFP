import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { SpotData } from '../support/testData';

/** The Spot Investigation Report form (/municipal/reports/spot). */
export class SpotReportPage extends BasePage {
  readonly dateOfFire: Locator;
  readonly timeOfFire: Locator;
  readonly category: Locator;
  readonly subCategory: Locator;
  readonly barangay: Locator;
  readonly exactLocation: Locator;
  readonly injured: Locator;
  readonly fatalities: Locator;
  readonly description: Locator;
  readonly attachments: Locator;
  readonly submit: Locator;
  readonly error: Locator;
  readonly submittedDialog: Locator;
  readonly missingAttachmentDialog: Locator;

  constructor(page: Page) {
    super(page);
    // The form's labels are not linked to their boxes; the field names are the stable hook.
    const field = (name: string) => this.main.locator(`[name="${name}"]`);
    this.dateOfFire = field('dateOfIncident');
    this.timeOfFire = field('timeOfIncident');
    this.category = field('category');
    this.subCategory = field('subCategory');
    this.barangay = field('barangay');
    this.exactLocation = field('address');
    this.injured = field('casualtiesInjured');
    this.fatalities = field('casualtiesFatalities');
    this.description = field('description');
    this.attachments = page.getByLabel('Attach Files', { exact: true });
    this.submit = page.getByRole('button', { name: 'Submit Spot Investigation Report' });
    this.error = this.main.getByRole('alert');
    this.submittedDialog = page.getByRole('heading', { name: 'Report Submitted' });
    this.missingAttachmentDialog = page.getByText('At least one attachment is required.');
  }

  async goto() {
    await this.page.goto('/municipal/reports/spot');
    await this.submit.waitFor();
  }

  async fill(data: SpotData) {
    await this.dateOfFire.fill(data.date);
    await this.timeOfFire.fill(data.time);
    await this.category.selectOption(data.category);
    await this.subCategory.selectOption({ index: 1 });
    // A text box that turns into a dropdown once the municipality's barangay list has loaded.
    const isList = await expect
      .poll(() => this.barangay.evaluate((el) => el.tagName), { timeout: 5_000 })
      .toBe('SELECT')
      .then(() => true, () => false);
    if (isList) await this.barangay.selectOption({ index: 1 });
    else await this.barangay.fill('Poblacion');
    await this.exactLocation.fill(data.address);
    await this.injured.fill(data.injured);
    await this.fatalities.fill(data.fatalities);
    await this.description.fill(data.description);
  }

  async attach(file: string) {
    await this.attachments.setInputFiles(file);
  }

  /** Field the browser itself blocks the submit on (HTML `required`), or null. */
  firstInvalidField() {
    return this.page.evaluate(() => {
      const el = document.querySelector('form :invalid') as HTMLInputElement | null;
      return el ? { name: el.name, message: el.validationMessage } : null;
    });
  }
}
