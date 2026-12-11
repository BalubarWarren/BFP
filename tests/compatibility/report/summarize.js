// Builds the paper's tables from Playwright's JSON results of the compatibility runs.
//   node tests/compatibility/report/summarize.js test-results/compatibility-production.json test-results/compatibility-local.json
const fs = require('fs');

const files = process.argv.slice(2);
const runs = []; // { env, project, browser, size, id, suite, title, status, duration }
const versions = {};

for (const file of files) {
  const env = /local/.test(file) ? 'Local' : 'Production';
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const walk = (suite, parents) => {
    for (const s of suite.suites || []) walk(s, s.file ? parents : [...parents, s.title]);
    for (const spec of suite.specs || []) {
      for (const t of spec.tests) {
        const project = t.projectName;
        if (!/^(Microsoft Edge|Firefox) /.test(project)) continue; // setup and clean-up steps
        const result = t.results[t.results.length - 1] || { status: 'skipped' };
        for (const a of t.annotations || []) if (a.type === 'browser') versions[a.description.split(' ')[0]] = a.description;
        for (const a of result.annotations || []) if (a.type === 'browser') versions[a.description.split(' ')[0]] = a.description;
        const id = (spec.title.match(/^(TC-[A-Z]+-\d+)/) || [])[1] || spec.title;
        runs.push({
          env, project,
          browser: project.startsWith('Microsoft Edge') ? 'Edge' : 'Firefox',
          size: project.split(' ').pop(),
          id, suite: parents.filter(Boolean).pop() || '', title: spec.title.replace(/^TC-[A-Z]+-\d+\s*/, ''),
          status: result.status, duration: result.duration,
        });
      }
    }
  };
  walk(report, []);
}

const ok = (r) => r.status === 'passed';

// Table 2: one row per test case.
const ids = [...new Set(runs.map((r) => r.id))].sort((a, b) => {
  const [pa, na] = [a.slice(3, 6), +a.split('-')[2]];
  const [pb, nb] = [b.slice(3, 6), +b.split('-')[2]];
  return pa === pb ? na - nb : pa === 'CMP' ? -1 : 1;
});
console.log('### Table 2. Test cases\n');
console.log('| Test Case ID | Feature / Page | Description | Microsoft Edge | Firefox | Remarks |');
console.log('|---|---|---|---|---|---|');
for (const id of ids) {
  const rs = runs.filter((r) => r.id === id);
  const cell = (b) => {
    const x = rs.filter((r) => r.browser === b);
    const p = x.filter(ok).length;
    return `${p === x.length ? 'Pass' : 'FAIL'} (${p}/${x.length})`;
  };
  const envs = [...new Set(rs.map((r) => r.env))].join(' + ');
  const failed = rs.filter((r) => !ok(r)).map((r) => `${r.project} on ${r.env}: ${r.status}`);
  const remark = `${envs}; 1366x768 and 1920x1080` + (failed.length ? `. Failed: ${failed.join('; ')}` : '');
  console.log(`| ${id} | ${rs[0].suite} | ${rs[0].title} | ${cell('Edge')} | ${cell('Firefox')} | ${remark} |`);
}

// Table 3: per browser.
console.log('\n### Table 3. Summary per browser\n');
console.log('| Browser | Screen size | Total tests | Passed | Failed | Pass rate |');
console.log('|---|---|---|---|---|---|');
for (const b of ['Edge', 'Firefox']) {
  for (const size of ['1366x768', '1920x1080', 'all']) {
    const x = runs.filter((r) => r.browser === b && (size === 'all' || r.size === size));
    const p = x.filter(ok).length;
    const label = b === 'Edge' ? 'Microsoft Edge' : 'Firefox';
    const row = size === 'all' ? `| **${label}** | **both** | **${x.length}** | **${p}** | **${x.length - p}** | **${(p / x.length * 100).toFixed(1)}%** |`
      : `| ${label} | ${size.replace('x', '×')} | ${x.length} | ${p} | ${x.length - p} | ${(p / x.length * 100).toFixed(1)}% |`;
    console.log(row);
  }
}
const all = runs.length;
const passed = runs.filter(ok).length;
console.log(`\nAll runs: ${passed}/${all} passed. By environment: ` +
  ['Production', 'Local'].map((e) => { const x = runs.filter((r) => r.env === e); return `${e} ${x.filter(ok).length}/${x.length}`; }).join(', '));
console.log('Browser versions seen:', JSON.stringify(versions));
