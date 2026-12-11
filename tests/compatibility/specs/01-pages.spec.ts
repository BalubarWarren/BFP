import { Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';
import { expectGoodLayout, snap } from '../support/checks';
import { RoleKey, ROLES } from '../../regression/support/roles';
import { DashboardPage, LoginPage, ReportsPage, ReviewPage, SpotReportPage, ArchivePage } from '../../regression/pages';

// Every main page: it loads with no console error and no failed request (checked by the
// issueLog fixture), its layout has no horizontal scrollbar and nothing cut off or overlapping,
// and a full-page screenshot is saved for the side-by-side comparison. Read-only: runs on production.

async function settle(page: Page) {
  // The dashboards poll every 15 s; networkidle only needs a 0.5 s quiet gap.
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready);
}

test.describe('Pages load the same in both browsers', () => {
  test('TC-CMP-01 [Signed out] Landing page loads', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /log ?in|sign ?in/i }).or(page.getByRole('button', { name: /log ?in|sign ?in/i })).first()).toBeVisible();
    await settle(page);
    await snap(page, info, '01-landing');
    await expectGoodLayout(page);
  });

  test('TC-CMP-02 [Signed out] Login page loads and shows its validation message', async ({ page, issueLog }, info) => {
    const login = new LoginPage(page);
    await login.goto();
    await expect(login.signIn).toBeVisible();
    await settle(page);
    await snap(page, info, '02-login');
    await expectGoodLayout(page);
    // The empty form is checked by the server, which answers 400 with this message (by design).
    issueLog.expect(/^400 POST .*\/api\/auth\/login$|status of 400/);
    await login.signIn.click();
    await expect(login.error('Email and password are required')).toBeVisible();
  });

  const signedIn: { id: string; role: RoleKey; name: string; shot: string; open: (p: Page) => Promise<void> }[] = [
    {
      id: 'TC-CMP-08', role: 'investigator', name: 'Investigator dashboard', shot: '08-investigator-dashboard',
      open: async (p) => { const d = new DashboardPage(p); await d.goto('investigator'); await d.expectLoadedFor('investigator'); },
    },
    {
      id: 'TC-CMP-09', role: 'investigator', name: 'Reports list (My Submitted Reports)', shot: '09-reports-list',
      open: async (p) => { await new ReportsPage(p).goto(); },
    },
    {
      id: 'TC-CMP-10', role: 'investigator', name: 'Report details window', shot: '10-report-details',
      open: async (p) => {
        const reports = new ReportsPage(p);
        await reports.goto();
        await expect(reports.rows.first(), 'the account needs at least one report to open').toBeVisible();
        await reports.rows.first().getByRole('button', { name: 'View' }).click();
        await expect(p.getByText('Report Details', { exact: true })).toBeVisible();
      },
    },
    {
      id: 'TC-CMP-11', role: 'investigator', name: 'Spot Investigation Report form', shot: '11-spot-report-form',
      open: async (p) => { await new SpotReportPage(p).goto(); },
    },
    {
      id: 'TC-CMP-12', role: 'municipalChief', name: 'Municipal Chief IIS dashboard and review page', shot: '12-chief-review',
      open: async (p) => { const d = new DashboardPage(p); await d.goto('municipalChief'); await d.expectLoadedFor('municipalChief'); await new ReviewPage(p, 'municipalChief').goto(); },
    },
    {
      id: 'TC-CMP-13', role: 'fireMarshal', name: 'Municipal Fire Marshal dashboard and review page', shot: '13-marshal-review',
      open: async (p) => { const d = new DashboardPage(p); await d.goto('fireMarshal'); await d.expectLoadedFor('fireMarshal'); await new ReviewPage(p, 'fireMarshal').goto(); },
    },
    {
      id: 'TC-CMP-14', role: 'provincialChief', name: 'Provincial dashboard (analytics)', shot: '14-provincial-dashboard',
      open: async (p) => { const d = new DashboardPage(p); await d.goto('provincialChief'); await d.expectLoadedFor('provincialChief'); },
    },
    {
      id: 'TC-CMP-15', role: 'provincialChief', name: 'Provincial review page', shot: '15-provincial-review',
      open: async (p) => { await new ReviewPage(p, 'provincialChief').goto(); },
    },
    {
      id: 'TC-CMP-16', role: 'provincialChief', name: 'Report Archive', shot: '16-archive',
      open: async (p) => { await new ArchivePage(p).goto(); },
    },
    {
      id: 'TC-CMP-17', role: 'admin', name: 'User management (Super Admin)', shot: '17-admin-users',
      open: async (p) => {
        await p.goto('/admin/users');
        await expect(p.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
        await expect(p.getByRole('main').getByRole('table').or(p.getByRole('main').getByRole('row')).first()).toBeVisible();
      },
    },
  ];

  for (const t of signedIn) {
    test(`${t.id} [${ROLES[t.role].label}] ${t.name} loads`, async ({ as }, info) => {
      const page = await as(t.role);
      await t.open(page);
      await settle(page);
      await snap(page, info, t.shot);
      await expectGoodLayout(page);
    });
  }

  test('TC-CMP-18 [Provincial Chief IIS] Analytics charts and the fire-rate map render (not empty)', async ({ as }) => {
    const page = await as('provincialChief');
    const dashboard = new DashboardPage(page);
    await dashboard.goto('provincialChief');
    await dashboard.expectLoadedFor('provincialChief');

    const charts = page.locator('.recharts-wrapper');
    await expect(charts.first()).toBeVisible();
    const count = await charts.count();
    expect(count, 'number of charts').toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const chart = charts.nth(i);
      await chart.scrollIntoViewIfNeeded();
      await expect(chart.locator('svg.recharts-surface').first()).toBeVisible();
      // Drawn data: bars/sectors/lines are <path> elements with a real outline and size.
      await expect.poll(() => chart.evaluate((el) =>
        [...el.querySelectorAll('svg.recharts-surface path')].filter((p) => {
          const b = (p as SVGGraphicsElement).getBBox();
          return (p.getAttribute('d') || '').length > 5 && b.width > 0 && b.height > 0;
        }).length), { message: `chart ${i + 1} of ${count} has drawn shapes` }).toBeGreaterThan(0);
    }

    const map = page.locator('#section-fire-map svg[viewBox="0 0 270 462"]');
    await map.scrollIntoViewIfNeeded();
    await expect(map).toBeVisible();
    const box = await map.boundingBox();
    expect(box && box.width > 100 && box.height > 100, 'map has a real size').toBeTruthy();
    await expect.poll(() => map.locator('polygon[points]').count(), { message: 'map draws the 13 municipalities' }).toBeGreaterThanOrEqual(13);
  });
});
