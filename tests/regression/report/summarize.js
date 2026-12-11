// Turns test-results/regression-results.json into Table 1 (per test case) and Table 2 (suite
// summary) as Markdown.   node tests/regression/report/summarize.js [results.json] > tables.md
const fs = require('fs');
const path = require('path');

const file = process.argv[2] || path.join(__dirname, '..', '..', '..', 'test-results', 'regression-results.json');
const results = JSON.parse(fs.readFileSync(file, 'utf8'));

// Feature and expected result per test case (the title already says role and description).
const FEATURES = [
  [1, 5, 'Login and logout', 'Lands on the role\'s own dashboard; after logging out, Back shows the login page'],
  [6, 6, 'Login validation', '"Invalid email or password" shown, stays on /login'],
  [7, 7, 'Login validation', '"Email and password are required" shown, stays on /login'],
  [8, 12, 'Dashboard loading', 'Dashboard title and its data section load; no uncaught page errors'],
  [13, 17, 'Role-based access', 'Every page of another role redirects to the role\'s own dashboard'],
  [18, 18, 'Role-based access', 'Redirected to /login?next=... with the Sign In button'],
  [19, 19, 'Report submission', '"Report Submitted" dialog; report listed as Submitted'],
  [20, 20, 'Form validation', '"At least one attachment is required." shown; nothing submitted'],
  [21, 21, 'Form validation', 'Browser blocks submit at Time of Fire with a validation message'],
  [22, 22, 'Form validation', '"Casualty counts must be whole numbers" shown; nothing submitted'],
  [23, 25, 'Review chain', 'Report approved at this level and moves on (final level: appears in the Archive)'],
  [26, 26, 'Review chain', 'Report listed as Returned; investigator sees the remarks'],
  [27, 31, 'Filters and search', 'Only matching reports listed (or "No reports match your search.")'],
];
const feature = (n) => FEATURES.find(([a, b]) => n >= a && n <= b) || [0, 0, '-', '-'];

const rows = [];
const walk = (suite, parents = []) => {
  for (const s of suite.suites || []) walk(s, [...parents, s.title]);
  for (const spec of suite.specs || []) {
    for (const t of spec.tests) {
      const runs = t.results;
      const last = runs[runs.length - 1] || {};
      rows.push({
        title: spec.title, project: t.projectName, status: t.status, // expected | unexpected | flaky | skipped
        duration: runs.reduce((s, r) => s + r.duration, 0),
        error: (last.error && last.error.message || '').split('\n')[0].replace(/\u001b\[[0-9;]*m/g, ''),
      });
    }
  }
};
for (const s of results.suites) walk(s);

const cases = rows.filter((r) => /^TC-MNT-\d+/.test(r.title));
const projects = [...new Set(cases.map((r) => r.project))];
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;

console.log('### Table 1. Regression test cases\n');
console.log(`| Test Case ID | Feature/Flow | Role | Description | Expected Result | Actual Result | Status | Duration (${projects.join(' / ')}) |`);
console.log('|---|---|---|---|---|---|---|---|');
const byId = new Map();
for (const r of cases) {
  const id = r.title.match(/^TC-MNT-\d+/)[0];
  if (!byId.has(id)) byId.set(id, []);
  byId.get(id).push(r);
}
for (const [id, runs] of byId) {
  const n = Number(id.slice(7));
  const [, , feat, expected] = feature(n);
  const [, role, desc] = runs[0].title.match(/^TC-MNT-\d+ \[(.+?)\] (.*)$/) || [, '-', runs[0].title];
  const allPass = runs.every((r) => r.status === 'expected');
  const flaky = runs.some((r) => r.status === 'flaky');
  const status = allPass ? 'Pass' : flaky && runs.every((r) => r.status !== 'unexpected') ? 'Flaky' : 'Fail';
  const failed = runs.filter((r) => r.status === 'unexpected');
  const actual = failed.length ? failed.map((r) => `${r.project}: ${r.error}`).join('; ') : 'As expected';
  const durations = projects.map((p) => { const r = runs.find((x) => x.project === p); return r ? sec(r.duration) : '-'; }).join(' / ');
  console.log(`| ${id} | ${feat} | ${role} | ${desc} | ${expected} | ${actual} | ${status} | ${durations} |`);
}

const count = (s) => cases.filter((r) => r.status === s).length;
const st = results.stats;
console.log('\n### Table 2. Suite summary\n');
console.log('| Metric | Value |\n|---|---|');
console.log(`| Test cases | ${byId.size} (x ${projects.length} browsers = ${cases.length} test runs) |`);
console.log(`| Passed | ${count('expected')} |`);
console.log(`| Failed | ${count('unexpected')} |`);
console.log(`| Flaky | ${count('flaky')} |`);
console.log(`| Skipped | ${count('skipped')} |`);
console.log(`| Total run time (incl. set-up and clean-up) | ${(st.duration / 60000).toFixed(1)} min |`);
console.log(`| Browsers | ${projects.join(', ')} |`);
console.log(`| Started | ${st.startTime} |`);
