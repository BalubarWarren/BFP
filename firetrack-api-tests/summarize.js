// Builds the research-paper summary (Markdown) from a Bruno JSON report.
// Usage: node summarize.js reports/local-results.json "Local (http://localhost:3000)" reports/summary-local.md
const fs = require('fs');
const path = require('path');

const [resultsPath, envLabel, outPath] = process.argv.slice(2);
// Login responses carry live session tokens: mask every JWT in the raw reports before they are shared or committed.
const JWT = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*\.?[A-Za-z0-9_-]*/g;
for (const file of [resultsPath, resultsPath.replace(/-results\.json$/, '-report.html')]) {
  if (fs.existsSync(file)) fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(JWT, '[REDACTED-JWT]'));
}
const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'))[0].results;
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'reports', 'test-catalog.json'), 'utf8'));
const byId = new Map(catalog.map((c) => [c.id, c]));
const MAX_MS = 2000;

const ORDER = [
  'Functional Suitability',
  'Security – Confidentiality',
  'Security – Integrity',
  'Security – Authenticity',
  'Security – Accountability',
];
const isPerf = (t) => /^PERF:/.test(t.description);
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

const rows = results.map((r) => {
  const id = (r.test?.filename || '').split(/[\\/]/).pop().split(' ')[0];
  const meta = byId.get(id) || { title: id, iso: 'Functional Suitability', expected: '', method: '', path: '' };
  const own = (r.testResults || []).filter((t) => !isPerf(t));
  const failed = own.filter((t) => t.status !== 'pass');
  const skipped = r.status === 'skipped' || (!r.response && !r.error);
  const status = r.response?.status;
  const ms = r.response?.responseTime;
  let actual = skipped ? 'Not run (prerequisite missing)' : r.error ? `Error: ${r.error}` : `HTTP ${status}`;
  if (!skipped && failed.length) actual += ` — failed: ${failed.map((t) => t.description).join('; ')}`;
  return {
    id, meta, ms, status,
    result: skipped ? 'Skipped' : failed.length || r.error ? 'Fail' : 'Pass',
    actual,
    endpoint: `${meta.method} ${meta.path}`,
  };
});

// Performance: one row per endpoint, from every request that hit it.
const perf = new Map();
for (const r of rows) {
  if (r.ms == null || r.result === 'Skipped') continue;
  const key = r.endpoint.replace(/\?.*$/, '').replace(/\/(\d+|abc|\{\{\w+\}\})(?=\/|$)/g, '/[id]');
  const p = perf.get(key) || { endpoint: key, times: [] };
  p.times.push(r.ms);
  perf.set(key, p);
}
const perfRows = [...perf.values()].map((p, i) => {
  const max = Math.max(...p.times);
  const avg = Math.round(p.times.reduce((a, b) => a + b, 0) / p.times.length);
  return {
    id: `TC-PERF-${String(i + 1).padStart(2, '0')}`, endpoint: p.endpoint, n: p.times.length,
    min: Math.min(...p.times), avg, max, result: max < MAX_MS ? 'Pass' : 'Fail',
  };
});

let md = `# FireTrack API Test Results — ${envLabel}\n\n`;
md += `Tool: Bruno CLI 4.4.0 · Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · Time limit per response: ${MAX_MS} ms\n\n`;

for (const iso of ORDER) {
  const group = rows.filter((r) => r.meta.iso === iso);
  if (!group.length) continue;
  md += `## ${iso}\n\n| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |\n|---|---|---|---|---|---|---|\n`;
  for (const r of group) md += `| ${r.id} | \`${esc(r.endpoint)}\` | ${esc(r.meta.title)} | ${esc(r.meta.expected)} | ${esc(r.actual)} | **${r.result}** | ${r.ms != null ? `${r.ms} ms` : '—'} |\n`;
  md += '\n';
}
md += `## Performance Efficiency – Time Behaviour\n\nEvery request above was also timed. One row per endpoint; Pass = slowest response under ${MAX_MS} ms.\n\n`;
md += `| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |\n|---|---|---|---|---|---|---|\n`;
for (const p of perfRows) md += `| ${p.id} | \`${esc(p.endpoint)}\` | Response time over ${p.n} request(s) | < ${MAX_MS} ms | min ${p.min} / avg ${p.avg} / max ${p.max} ms | **${p.result}** | ${p.max} ms (max) |\n`;

const all = [...rows.map((r) => r.result), ...perfRows.map((p) => p.result)];
const passed = all.filter((s) => s === 'Pass').length;
const failedN = all.filter((s) => s === 'Fail').length;
const skippedN = all.filter((s) => s === 'Skipped').length;
md += `\n## Totals\n\n| Characteristic | Passed | Failed | Skipped |\n|---|---|---|---|\n`;
for (const iso of ORDER) {
  const g = rows.filter((r) => r.meta.iso === iso);
  if (g.length) md += `| ${iso} | ${g.filter((r) => r.result === 'Pass').length} | ${g.filter((r) => r.result === 'Fail').length} | ${g.filter((r) => r.result === 'Skipped').length} |\n`;
}
md += `| Performance Efficiency – Time Behaviour | ${perfRows.filter((p) => p.result === 'Pass').length} | ${perfRows.filter((p) => p.result === 'Fail').length} | 0 |\n`;
md += `| **Total** | **${passed}** | **${failedN}** | **${skippedN}** |\n\n`;
md += `**Pass rate: ${((passed / (passed + failedN)) * 100).toFixed(1)}%** (${passed} of ${passed + failedN} executed test cases)\n\n`;

// Likely causes, from reading the route handlers (bfp-benguet-reporting-system/app/api/...).
const CAUSES = {
  'TC-AUTH-09': 'On production the request never reached the app: Vercel\'s firewall recognised the unsigned (alg:none) token and denied it with 403 (x-vercel-mitigated: deny). The token was rejected, but by the platform rather than the app; locally the app itself returns 401.',
  'TC-AUTH-15': 'auth/login/route.js calls request.json() inside a try/catch whose catch always answers 500, so a body that is not valid JSON is reported as a server error instead of 400.',
  'TC-AUTH-16': 'auth/login/route.js calls email.toLowerCase() without checking that email is a string; a number throws, and the catch answers 500.',
  'TC-REP-09': 'reports/[id]/route.js passes parseInt(params.id) to Prisma without checking for NaN; Prisma throws on NaN and the catch answers 500.',
  'TC-VAL-07': 'POST /api/reports does not validate the content of free-text fields, so the SQL text is stored as plain data. Prisma uses parameterised queries, so it is not executed (the reports table was intact afterwards), but the test criterion is rejection.',
  'TC-VAL-08': 'POST /api/reports does not reject HTML/script in free-text fields; the text is stored as-is. React escapes it when displayed, so it does not run in the app, but the test criterion is rejection.',
  'TC-VAL-09': 'POST /api/reports has no maximum length on report text fields, so a 100,000-character description is accepted and stored.',
};
const PERF_CAUSE = 'Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).';

md += `## Failed Tests and Likely Causes\n\n`;
const fails = rows.filter((r) => r.result === 'Fail');
const perfFails = perfRows.filter((x) => x.result === 'Fail');
if (!fails.length && !perfFails.length) md += 'None.\n';
for (const r of fails) md += `- **${r.id}** \`${r.endpoint}\` — ${r.meta.title}. Expected ${r.meta.expected}; got ${r.actual}.\n  *Likely cause:* ${CAUSES[r.id] || 'Not yet analysed.'}\n`;
for (const p of perfFails) md += `- **${p.id}** \`${p.endpoint}\` — slowest response ${p.max} ms (limit ${MAX_MS} ms).\n  *Likely cause:* ${PERF_CAUSE}\n`;

fs.writeFileSync(outPath, md);
console.log(`${outPath}: ${passed} passed, ${failedN} failed, ${skippedN} skipped`);
