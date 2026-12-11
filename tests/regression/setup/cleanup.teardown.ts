import fs from 'fs';
import { test as teardown, expect } from '@playwright/test';
import { api, deleteTestAccounts } from '../support/api';
import { AUTH_DIR, authFile } from '../support/env';
import { TEST_MARK } from '../support/testData';

teardown('delete the [TEST] investigator and all its reports', async () => {
  const { accounts, reports, files } = await deleteTestAccounts();
  console.log(`[cleanup] deleted ${accounts} [TEST] account(s) and ${reports} [TEST] report(s)`);
  // Deleting a report does not delete its uploaded files; list them so they can be removed from storage.
  const listFile = authFile('uploaded-files');
  const earlier: string[] = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')) : [];
  fs.writeFileSync(listFile, JSON.stringify([...new Set([...earlier, ...files])], null, 2));
  console.log(`[cleanup] ${files.length} [TEST] file(s) left in storage, listed in ${listFile}`);

  const { users } = await api('admin', 'GET', '/api/users');
  expect(users.filter((u: any) => u.name.startsWith(TEST_MARK))).toEqual([]);
  const { reports: left } = await api('admin', 'GET', '/api/reports?view=all');
  expect(left.filter((r: any) => r.submittedBy?.name?.startsWith(TEST_MARK))).toEqual([]);

  // The saved role sessions are no longer needed.
  for (const f of fs.readdirSync(AUTH_DIR)) if (/^(session|storage)-/.test(f)) fs.rmSync(`${AUTH_DIR}/${f}`);
});
