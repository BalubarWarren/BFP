// Prints the paper-table numbers from k6 --summary-export files.
// Usage: node summarize.js reports/production-load-summary.json [...more]
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const m = JSON.parse(fs.readFileSync(f, 'utf8')).metrics;
  const d = m.http_req_duration;
  const thr = Object.entries(m).flatMap(([k, v]) => Object.entries(v.thresholds || {}).map(([t, r]) => ({ k, t, ok: r.ok === undefined ? !r : r.ok })));
  const failedThr = thr.filter((x) => !x.ok);
  console.log(`\n${f}`);
  console.log(`  VUs max ${m.vus_max.max}  requests ${m.http_reqs.count}  rps ${m.http_reqs.rate.toFixed(2)}  avg ${d.avg.toFixed(0)} ms  p95 ${d['p(95)'].toFixed(0)} ms  p99 ${d['p(99)'].toFixed(0)} ms  max ${d.max.toFixed(0)} ms  errors ${(m.http_req_failed.value * 100).toFixed(2)}%  checks ${(m.checks.value * 100).toFixed(2)}%`);
  console.log(`  thresholds: ${failedThr.length ? 'FAIL -> ' + failedThr.map((x) => `${x.k} ${x.t}`).join('; ') : 'all passed'}`);
  for (const k of Object.keys(m).filter((k) => k.startsWith('http_req_duration{endpoint:')).sort()) {
    const v = m[k];
    console.log(`    ${k.slice(27, -1).padEnd(18)} avg ${v.avg.toFixed(0).padStart(5)} ms  p95 ${v['p(95)'].toFixed(0).padStart(5)} ms  max ${v.max.toFixed(0).padStart(5)} ms`);
  }
}
