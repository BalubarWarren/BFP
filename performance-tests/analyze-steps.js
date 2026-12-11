// Computes the per-level scalability numbers from k6's --out json file(s).
//
//   node analyze-steps.js reports/local-scalability-results.json [more files...]
//     -> Table 1 (per user level) and Table 2 (p95 per endpoint per level) as Markdown,
//        plus <first file>.steps.json with the numbers for the chart.
//   node analyze-steps.js --breakpoint reports/local-breakpoint-results.json
//     -> the same numbers per 30-second window, with the target arrival rate, to show
//        where the system broke.
//
// Several scalability files (e.g. production run in parts: 10-25-50, then 100, then 150) are
// merged by level. Only requests made while a level was held count (step tag "<n>VU");
// ramp-up time and setup() logins are left out.
const fs = require('fs');
const readline = require('readline');

const args = process.argv.slice(2);
const breakpoint = args[0] === '--breakpoint';
const files = breakpoint ? args.slice(1) : args;
if (files.length === 0) {
  console.error('Usage: node analyze-steps.js [--breakpoint] results.json [...]');
  process.exit(1);
}

const P95_LIMIT = 2000;
const ERR_LIMIT = 0.01;

function pct(sorted, p) {
  if (sorted.length === 0) return NaN;
  const i = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, i)];
}

function newBucket() {
  return { durations: [], failed: 0, total: 0, first: Infinity, last: -Infinity, byEndpoint: {}, statuses: {}, vusMax: 0, rate: 0 };
}

async function read(file, keyOf, buckets, vusSeries) {
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.startsWith('{"metric"') && !line.includes('"type":"Point"')) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    if (o.type !== 'Point') continue;
    const { metric, data } = o;
    const t = Date.parse(data.time);
    if (metric === 'vus') { vusSeries.push([t, data.value]); continue; }
    if (metric !== 'http_req_duration' && metric !== 'http_req_failed') continue;
    const tags = data.tags || {};
    const key = keyOf(tags, t);
    if (key === null) continue;
    const b = (buckets[key] = buckets[key] || newBucket());
    if (tags.rate) b.rate = Math.max(b.rate, Number(tags.rate));
    if (metric === 'http_req_duration') {
      b.durations.push(data.value);
      b.total += 1;
      b.first = Math.min(b.first, t);
      b.last = Math.max(b.last, t);
      (b.byEndpoint[tags.endpoint] = b.byEndpoint[tags.endpoint] || []).push(data.value);
      b.statuses[tags.status] = (b.statuses[tags.status] || 0) + 1;
    } else if (data.value === 1) {
      b.failed += 1;
    }
  }
}

function summarize(b, seconds) {
  const s = b.durations.slice().sort((x, y) => x - y);
  const sum = s.reduce((a, v) => a + v, 0);
  const endpoints = {};
  for (const [e, arr] of Object.entries(b.byEndpoint)) {
    const es = arr.slice().sort((x, y) => x - y);
    endpoints[e] = { count: es.length, p95: pct(es, 95) };
  }
  const errorRate = b.total ? b.failed / b.total : 0;
  const p95 = pct(s, 95);
  return {
    requests: b.total,
    seconds,
    rps: b.total / seconds,
    avg: b.total ? sum / b.total : NaN,
    p95,
    p99: pct(s, 99),
    max: s[s.length - 1],
    errorRate,
    statuses: b.statuses,
    pass: p95 < P95_LIMIT && errorRate < ERR_LIMIT,
    endpoints,
  };
}

const f0 = (v) => (Number.isFinite(v) ? v.toFixed(0) : '-');
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : '-');

async function scalability() {
  const buckets = {};
  const vus = [];
  for (const f of files) await read(f, (tags) => (tags.step && tags.step !== 'ramp' ? tags.step : null), buckets, vus);
  const levels = Object.keys(buckets).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const rows = levels.map((name) => {
    const b = buckets[name];
    // Duration = the hold time actually covered (3 min, or less if the run was stopped early).
    const seconds = Math.max(1, Math.round((b.last - b.first) / 1000));
    return { level: name, vus: parseInt(name, 10), ...summarize(b, seconds) };
  });

  console.log('\n### Table 1. Results per user level (held part of each level only)\n');
  console.log('| Virtual users | Duration | Total requests | RPS | Avg (ms) | p95 (ms) | p99 (ms) | Error rate | Threshold (p95 < 2000 ms, errors < 1%) |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    const m = Math.floor(r.seconds / 60);
    const s = r.seconds % 60;
    console.log(`| ${r.vus} | ${m} min ${String(s).padStart(2, '0')} s | ${r.requests} | ${f2(r.rps)} | ${f0(r.avg)} | ${f0(r.p95)} | ${f0(r.p99)} | ${(r.errorRate * 100).toFixed(2)}% | ${r.pass ? 'Pass' : 'FAIL'} |`);
  }

  const endpoints = [...new Set(rows.flatMap((r) => Object.keys(r.endpoints)))].sort();
  console.log('\n### Table 2. p95 response time (ms) per endpoint per user level\n');
  console.log(`| Endpoint | ${rows.map((r) => `${r.vus} VU`).join(' | ')} |`);
  console.log(`|---|${rows.map(() => '---').join('|')}|`);
  for (const e of endpoints) {
    console.log(`| ${e} | ${rows.map((r) => (r.endpoints[e] ? f0(r.endpoints[e].p95) : '-')).join(' | ')} |`);
  }

  console.log('\nHTTP status codes per level:');
  for (const r of rows) console.log(`  ${r.level}: ${JSON.stringify(r.statuses)}`);

  // Scalability figures relative to the lowest level.
  const base = rows[0];
  console.log('\nScaling relative to the lowest level:');
  for (const r of rows) {
    const load = r.vus / base.vus;
    const throughput = r.rps / base.rps;
    console.log(`  ${r.level}: load x${load.toFixed(1)}  throughput x${throughput.toFixed(2)}  efficiency ${(throughput / load * 100).toFixed(0)}%  p95 x${(r.p95 / base.p95).toFixed(2)}`);
  }

  const out = `${files[0]}.steps.json`;
  fs.writeFileSync(out, JSON.stringify(rows, null, 2));
  console.log(`\nChart data: ${out}`);
}

async function breakpointAnalysis() {
  const WINDOW_MS = 30000;
  const buckets = {};
  const vus = [];
  let start = null;
  await read(files[0], (tags, t) => {
    if (!tags.rate) return null;
    if (start === null) start = t;
    return String(Math.floor((t - start) / WINDOW_MS));
  }, buckets, vus);
  const rows = Object.keys(buckets).map(Number).sort((a, b) => a - b).map((i) => {
    const b = buckets[i];
    const from = start + i * WINDOW_MS;
    const vusInWindow = vus.filter(([t]) => t >= from && t < from + WINDOW_MS).map(([, v]) => v);
    return { window: i, minute: (i * WINDOW_MS) / 60000, targetRate: b.rate, vus: Math.max(0, ...vusInWindow), ...summarize(b, WINDOW_MS / 1000) };
  });
  console.log('\n### Breakpoint test, per 30-second window\n');
  console.log('| Minute | Target journeys/s | Active VUs | Requests | RPS | Avg (ms) | p95 (ms) | p99 (ms) | Error rate |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    const flag = r.errorRate > 0.05 || r.p95 > 5000 ? ' **' : '';
    console.log(`| ${r.minute.toFixed(1)} | ${r.targetRate} | ${r.vus} | ${r.requests} | ${f2(r.rps)} | ${f0(r.avg)} | ${f0(r.p95)}${flag} | ${f0(r.p99)} | ${(r.errorRate * 100).toFixed(2)}% |`);
  }
  const firstOver2s = rows.find((r) => r.p95 > 2000);
  const firstBreak = rows.find((r) => r.errorRate > 0.05 || r.p95 > 5000);
  const peak = rows.reduce((a, r) => (r.rps > a.rps ? r : a), rows[0]);
  console.log(`\nPeak throughput: ${f2(peak.rps)} req/s at minute ${peak.minute.toFixed(1)} (${peak.vus} VUs).`);
  console.log(`First window with p95 > 2000 ms: ${firstOver2s ? `minute ${firstOver2s.minute.toFixed(1)}, ${f2(firstOver2s.rps)} req/s, ${firstOver2s.vus} VUs` : 'none'}`);
  console.log(`First window past the break (errors > 5% or p95 > 5000 ms): ${firstBreak ? `minute ${firstBreak.minute.toFixed(1)}, ${f2(firstBreak.rps)} req/s, ${firstBreak.vus} VUs` : 'none'}`);
  const out = `${files[0]}.windows.json`;
  fs.writeFileSync(out, JSON.stringify(rows, null, 2));
  console.log(`\nChart data: ${out}`);
}

(breakpoint ? breakpointAnalysis() : scalability()).catch((e) => { console.error(e); process.exit(1); });
