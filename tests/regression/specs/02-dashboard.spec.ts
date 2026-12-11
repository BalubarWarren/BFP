import { test, expect } from '../support/fixtures';
import { ROLES, ROLE_KEYS } from '../support/roles';

test.describe('Dashboard loading', () => {
  ROLE_KEYS.forEach((role, i) => {
    const id = `TC-MNT-${String(i + 8).padStart(2, '0')}`;
    test(`${id} [${ROLES[role].label}] Dashboard loads its data without page errors`, async ({ as }) => {
      const session = await as(role);
      const errors: string[] = [];
      session.page.on('pageerror', (e) => errors.push(e.message));

      await session.dashboard.goto(role);
      await session.dashboard.expectLoadedFor(role);
      expect(errors, 'uncaught errors in the page').toEqual([]);
    });
  });
});
