import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ROLES, RoleKey } from '../support/roles';

/** Each role's home page. What "loaded" means per role comes from support/roles.ts. */
export class DashboardPage extends BasePage {
  async goto(role: RoleKey) {
    await this.page.goto(ROLES[role].home);
  }

  async expectLoadedFor(role: RoleKey) {
    const { home, dashboardHeading, dashboardWidget } = ROLES[role];
    await this.expectPath(home);
    await expect(this.pageTitle).toHaveText(dashboardHeading);
    await expect(this.page.getByRole(dashboardWidget.role, { name: dashboardWidget.name })).toBeVisible();
  }
}
