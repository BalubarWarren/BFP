import fs from 'fs';
import path from 'path';
import { AUTH_DIR, BASE_URL, authFile, requireEnv } from './env';
import { ROLES, RoleKey } from './roles';
import { TEST_MARK, TEST_EMAIL_DOMAIN, SAMPLE_PDF_NAME, recentFire, testLabel, uniq } from './testData';

// API calls used for set-up and clean-up only (fast and independent of the UI under test).

export type Account = { id?: number; name?: string; email: string; password: string };
type RunState = {
  investigator: Account & { id: number };
  municipalityId: number;
  attachment?: any;
};

const STATE = authFile('run-state');
export const readState = (): RunState => JSON.parse(fs.readFileSync(STATE, 'utf8'));
export const writeState = (state: RunState) => {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
};
export const hasState = () => fs.existsSync(STATE);

export function account(role: RoleKey): Account {
  if (role === 'investigator') return readState().investigator;
  const prefix = ROLES[role].envPrefix!;
  return { email: requireEnv(`${prefix}_EMAIL`), password: requireEnv(`${prefix}_PASSWORD`) };
}

async function login(acc: Account) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: acc.email, password: acc.password }),
  });
  const body: any = await res.json();
  if (!res.ok) throw new Error(`API login as ${acc.email} failed: ${res.status} ${body.error}`);
  return body.token as string;
}

const tokens = new Map<string, string>();
async function token(role: RoleKey) {
  const acc = account(role);
  if (!tokens.has(acc.email)) tokens.set(acc.email, await login(acc));
  return tokens.get(acc.email)!;
}

export async function api(role: RoleKey, method: string, url: string, body?: unknown) {
  const res = await fetch(BASE_URL + url, {
    method,
    headers: { Authorization: `Bearer ${await token(role)}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json: any = await res.json().catch(() => ({}));
  if (res.status >= 400) throw new Error(`${method} ${url} as ${role} -> ${res.status} ${JSON.stringify(json)}`);
  return json;
}

// ------------------------------------------------------------------ temporary [TEST] investigator
export async function createTestInvestigator() {
  const { user: chief } = await api('municipalChief', 'GET', '/api/auth/me');
  const acc = {
    name: `${TEST_MARK} Regression Investigator`,
    email: `investigator-${uniq()}${TEST_EMAIL_DOMAIN}`,
    password: `Rt1-${uniq()}${uniq()}`,
  };
  const { user } = await api('admin', 'POST', '/api/users', {
    ...acc, role: 'INVESTIGATOR', rank: 'Fire Officer I', municipalityId: chief.municipalityId,
  });
  writeState({ investigator: { ...acc, id: user.id }, municipalityId: chief.municipalityId });
}

/**
 * Deletes every [TEST] account this suite made; deleting an account also deletes its reports.
 * Returns the storage URLs of the files those reports had (deleting does not remove them).
 */
export async function deleteTestAccounts() {
  const { users } = await api('admin', 'GET', '/api/users');
  const mine = users.filter((u: any) => u.name.startsWith(TEST_MARK) && u.email.endsWith(TEST_EMAIL_DOMAIN));
  if (!mine.length) return { accounts: 0, reports: 0, files: [] as string[] };
  const ids = mine.map((u: any) => u.id);
  const { reports } = await api('admin', 'GET', '/api/reports?view=all');
  const theirs = reports.filter((r: any) => ids.includes(r.submittedById));
  const files = [...new Set<string>(theirs.flatMap((r: any) => JSON.parse(r.attachments || '[]').map((f: any) => f.url)))];
  for (const u of mine) await api('admin', 'DELETE', `/api/users/${u.id}`, { password: account('admin').password });
  return { accounts: mine.length, reports: theirs.length, files };
}

// ------------------------------------------------------------------ files and reports
export const samplePdf = () => path.join(AUTH_DIR, SAMPLE_PDF_NAME);

export function writeSamplePdf() {
  const stream = 'BT /F1 24 Tf 72 700 Td ([TEST] regression sample) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(samplePdf(), pdf);
}

/** One uploaded PDF, shared by every report the API creates in a run. */
async function sharedAttachment() {
  const state = readState();
  if (state.attachment) return state.attachment;
  const bytes = fs.readFileSync(samplePdf());
  const file = { name: SAMPLE_PDF_NAME, type: 'application/pdf', size: bytes.length };
  // Set-up only: the server's link to file storage (Supabase) sometimes drops ("fetch failed").
  // Retried here so a storage hiccup is not reported as a FireTrack failure; any other error still fails.
  const prepare = async (tries = 3): Promise<any> => {
    try {
      return await api('investigator', 'POST', '/api/uploads', { files: [file] });
    } catch (error) {
      if (tries <= 1 || !/fetch failed/.test(String(error))) throw error;
      console.warn('[setup] storage connection dropped while preparing the upload; retrying');
      return prepare(tries - 1);
    }
  };
  const { uploads } = await prepare();
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', new Blob([bytes], { type: file.type }), file.name);
  // Same for the upload itself: only a failed connection is retried.
  const upload = (tries = 3): Promise<Response> =>
    fetch(uploads[0].signedUrl, { method: 'PUT', body: form }).catch((error) => {
      if (tries <= 1) throw error;
      console.warn('[setup] storage connection dropped during the upload; retrying');
      return upload(tries - 1);
    });
  const put = await upload();
  if (!put.ok) throw new Error(`Upload failed: ${put.status}`);
  state.attachment = uploads[0].attachment;
  writeState(state);
  return state.attachment;
}

export type CreatedReport = { id: number; ref: string; address: string };

/** A Spot report filed by the [TEST] investigator, sent to the Municipal Chief IIS. */
export async function submitSpotReport(opts: { category?: string; address?: string } = {}): Promise<CreatedReport> {
  const fire = recentFire();
  const address = opts.address || testLabel('site');
  const { report } = await api('investigator', 'POST', '/api/reports', {
    reportType: 'SPOT_INVESTIGATION',
    municipalityId: String(readState().municipalityId),
    reportDate: fire.date,
    category: opts.category || 'RESIDENTIAL',
    content: JSON.stringify({
      dateOfIncident: fire.date, timeOfIncident: fire.time, description: `${TEST_MARK} regression data`,
      barangay: 'Poblacion', address, casualtiesInjured: 0, casualtiesFatalities: 0, rescueOperations: 0,
    }),
    passedToRole: 'MUNICIPAL_CHIEF_IIS',
    attachments: [await sharedAttachment()],
  });
  return { id: report.id, ref: report.incident.referenceNumber, address };
}

export const returnReport = (id: number, remarks: string) =>
  api('municipalChief', 'POST', `/api/reports/${id}/approve`, { action: 'reject', remarks });
