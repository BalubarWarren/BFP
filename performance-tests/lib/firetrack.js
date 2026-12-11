// Shared FireTrack k6 code: configuration, login in setup(), the per-role user journeys,
// the local-only report submission, and the pass/fail thresholds.
//
// Passwords come from environment variables only (run.ps1 loads them from
// firetrack-api-tests/.env, which is gitignored). Nothing secret lives in these scripts.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Counter } from 'k6/metrics';

export const TARGET = (__ENV.TARGET || 'local').toLowerCase();
if (TARGET !== 'local' && TARGET !== 'production') fail(`TARGET must be local or production, got "${TARGET}"`);

export const BASE_URL = TARGET === 'production' ? 'https://bfp-gamma.vercel.app' : 'http://localhost:3000';
const PREFIX = TARGET === 'production' ? 'PROD' : 'LOCAL';
// Attachments must point at the app's storage bucket; the file itself is never fetched.
const STORAGE_PREFIX = 'https://pidaenvoudytfivoxnct.supabase.co/storage/v1/object/public/report-attachments';

const ROLE_KEYS = ['INV', 'MCI', 'MFM', 'PCI'];

// Role mix of the virtual users: 50% investigators, 20% Municipal Chief IIS,
// 20% Municipal Fire Marshal, 10% Provincial Chief IIS.
const ROLE_MIX = ['INV', 'INV', 'INV', 'INV', 'INV', 'MCI', 'MCI', 'MFM', 'MFM', 'PCI'];

// --- Thresholds (pass/fail criteria). Do not loosen these to make a run pass. ---
export const ENDPOINTS = [
  'auth_me', 'reports_list', 'report_detail', 'notifications', 'duty', 'analytics', 'monitoring_board',
];

export function thresholds(extraEndpoints = []) {
  const t = {
    http_req_duration: ['p(95)<2000', 'p(99)<3000'],
    http_req_failed: TARGET === 'production'
      // Safety stop on production: abort if over 10% fail (e.g. the Vercel firewall starts
      // blocking). The pass/fail criterion stays rate<0.01.
      ? ['rate<0.01', { threshold: 'rate<0.10', abortOnFail: true, delayAbortEval: '20s' }]
      : ['rate<0.01'],
    checks: ['rate>0.99'],
  };
  // One entry per endpoint so the summary reports each endpoint's own timings.
  for (const e of [...ENDPOINTS, ...extraEndpoints]) {
    t[`http_req_duration{endpoint:${e}}`] = ['p(95)<2000'];
  }
  return t;
}

export const summaryTrendStats = ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'];

// --- Helpers ---
const think = (min = 1, max = 3) => sleep(min + Math.random() * (max - min));
const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Responses the Vercel firewall answered itself (it adds an x-vercel-mitigated header).
const firewallBlocked = new Counter('vercel_firewall_blocked');

// Optional hooks a test can register: one adds extra tags to each request (e.g. the load
// step it belongs to), the other sees each response (e.g. to stop on a firewall block).
// Tests that don't register them behave exactly as before.
let requestTagsHook = null;
let responseHook = null;
export function setRequestTagsHook(fn) { requestTagsHook = fn; }
export function setResponseHook(fn) { responseHook = fn; }

function getJson(path, token, endpoint, name) {
  const extra = requestTagsHook ? requestTagsHook() : {};
  const res = http.get(`${BASE_URL}${path}`, {
    headers: auth(token),
    tags: { ...extra, endpoint, name: name || `GET ${path}` },
  });
  if (res.headers['X-Vercel-Mitigated']) firewallBlocked.add(1, { endpoint });
  if (responseHook) responseHook(res, endpoint);
  return res;
}

function body(res) {
  try { return res.json(); } catch (e) { return null; }
}

function login(email, password) {
  const res = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'login_setup', name: 'POST /api/auth/login (setup)' },
  });
  const b = body(res);
  if (res.status !== 200 || !b || !b.token) fail(`Login failed for one test account (HTTP ${res.status}). Check the .env file.`);
  return { token: b.token, id: b.user.id, municipalityId: b.user.municipalityId, role: b.user.role };
}

// --- setup(): log in ONCE per account; virtual users reuse the tokens. ---
export function loginAll() {
  const accounts = {};
  for (const key of ROLE_KEYS) {
    const email = __ENV[`${PREFIX}_${key}_EMAIL`];
    const password = __ENV[`${PREFIX}_${key}_PASSWORD`];
    if (!email || !password) fail(`Missing ${PREFIX}_${key}_EMAIL / _PASSWORD. Run the test through run.ps1.`);
    accounts[key] = login(email, password);
  }
  return { accounts };
}

// --- The read-only user journey (runs on local and production) ---
function openReportFrom(list, token) {
  const reports = (list && list.reports) || [];
  if (reports.length === 0) return;
  const pick = reports[Math.floor(Math.random() * reports.length)];
  const res = getJson(`/api/reports/${pick.id}`, token, 'report_detail', 'GET /api/reports/{id}');
  const b = body(res);
  check(res, {
    'report detail: status 200': (r) => r.status === 200,
    'report detail: has the requested report': () => !!b && !!b.report && String(b.report.id) === String(pick.id),
  });
}

function listReports(token) {
  const res = getJson('/api/reports', token, 'reports_list');
  const b = body(res);
  check(res, {
    'reports list: status 200': (r) => r.status === 200,
    'reports list: has a reports array': () => !!b && Array.isArray(b.reports),
  });
  return b;
}

function notifications(token) {
  const res = getJson('/api/notifications', token, 'notifications');
  const b = body(res);
  check(res, {
    'notifications: status 200': (r) => r.status === 200,
    'notifications: has a notifications array': () => !!b && Array.isArray(b.notifications),
  });
}

function analytics(token) {
  const res = getJson('/api/dashboard/analytics', token, 'analytics');
  const b = body(res);
  check(res, {
    'analytics: status 200': (r) => r.status === 200,
    'analytics: has KPIs and charts': () => !!b && 'kpis' in b && 'charts' in b,
  });
}

export function userJourney(data) {
  // Each iteration plays one role, spread over the mix so every role is exercised.
  const role = ROLE_MIX[(__VU * 7 + __ITER) % ROLE_MIX.length];
  const token = data.accounts[role].token;

  if (role === 'INV') {
    const me = getJson('/api/auth/me', token, 'auth_me');
    const mb = body(me);
    check(me, {
      'me: status 200': (r) => r.status === 200,
      'me: returns the user': () => !!mb && !!mb.user && mb.user.role === 'INVESTIGATOR',
    });
    think();
    const list = listReports(token);
    think();
    openReportFrom(list, token);
    think();
    notifications(token);
    think();
    const duty = getJson('/api/me/duty', token, 'duty');
    const db = body(duty);
    check(duty, {
      'duty: status 200': (r) => r.status === 200,
      'duty: has a duty status': () => !!db && !!db.duty && 'status' in db.duty,
    });
  } else {
    analytics(token);
    think();
    if (role === 'PCI') {
      const mb = getJson('/api/dashboard/monitoring-board', token, 'monitoring_board');
      const b = body(mb);
      check(mb, {
        'monitoring board: status 200': (r) => r.status === 200,
        'monitoring board: 13 municipalities': () => !!b && Array.isArray(b.monitoringBoard) && b.monitoringBoard.length === 13,
      });
      think();
    }
    const list = listReports(token);
    think();
    openReportFrom(list, token);
    think();
    notifications(token);
  }
  think();
}

// --- Local-only writes: a [TEST] investigator submits Spot reports, then is deleted. ---
export function createTestInvestigator(data) {
  if (TARGET !== 'local') fail('Report submission runs only against the local environment.');
  const admin = login(__ENV.LOCAL_ADMIN_EMAIL, __ENV.LOCAL_ADMIN_PASSWORD);
  const password = __ENV.TEST_USER_PASSWORD;
  if (!password) fail('Missing TEST_USER_PASSWORD.');
  const stamp = Date.now();
  const email = `k6-test-${stamp}@example.invalid`;
  const res = http.post(`${BASE_URL}/api/users`, JSON.stringify({
    name: `[TEST] k6 Investigator ${stamp}`,
    email,
    password,
    role: 'INVESTIGATOR',
    rank: 'Fire Officer I',
    municipalityId: data.accounts.INV.municipalityId,
  }), { headers: { ...auth(admin.token), 'Content-Type': 'application/json' }, tags: { endpoint: 'setup', name: 'POST /api/users (setup)' } });
  const b = body(res);
  if (res.status !== 201 || !b || !b.user) fail(`Could not create the [TEST] investigator (HTTP ${res.status}).`);
  const testInv = login(email, password);
  return { ...data, admin, testInv: { ...testInv, id: b.user.id } };
}

function manilaNow() {
  // Philippine time (UTC+8), so the incident is never "past its deadline" around midnight.
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}

export function submitReport(data) {
  const inv = data.testInv;
  const now = manilaNow();
  const res = http.post(`${BASE_URL}/api/reports`, JSON.stringify({
    reportType: 'SPOT_INVESTIGATION',
    municipalityId: inv.municipalityId,
    reportDate: new Date().toISOString(),
    category: 'RESIDENTIAL',
    content: {
      dateOfIncident: now.date,
      timeOfIncident: now.time,
      description: '[TEST] k6 spike-test report - safe to delete',
      barangay: '[TEST]',
      casualtiesInjured: 0,
      casualtiesFatalities: 0,
    },
    attachments: [{ name: '[TEST]-spot.pdf', type: 'application/pdf', size: 1024, url: `${STORAGE_PREFIX}/k6-tests/test-spot.pdf` }],
  }), { headers: { ...auth(inv.token), 'Content-Type': 'application/json' }, tags: { endpoint: 'report_submit', name: 'POST /api/reports' } });
  const b = body(res);
  check(res, {
    'submit report: status 201': (r) => r.status === 201,
    'submit report: report created': () => !!b && !!b.report && !!b.report.id,
  });
  think(3, 5);
}

export function deleteTestInvestigator(data) {
  if (!data || !data.testInv) return;
  // Deleting the user also deletes every report it submitted.
  const res = http.del(`${BASE_URL}/api/users/${data.testInv.id}`, JSON.stringify({ password: __ENV.LOCAL_ADMIN_PASSWORD }), {
    headers: { ...auth(data.admin.token), 'Content-Type': 'application/json' },
    tags: { endpoint: 'cleanup', name: 'DELETE /api/users/{id} (cleanup)' },
  });
  check(res, { 'cleanup: [TEST] investigator and its reports deleted': (r) => r.status === 200 });
}
