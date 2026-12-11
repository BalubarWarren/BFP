// Builds the reliability tables from the results saved by pull-results.js:
//   node build-report.js            -> prints the report and writes results/report.md
// Counts only FINAL results (a run that passed on its retry counts as one passed run); retry
// attempts are reported separately so nothing is hidden.
const fs = require('fs')
const path = require('path')

const PERIOD_START = new Date('2026-12-11T13:28:13Z') // deploy time, 21:28 PH time
const PERIOD_END = new Date('2026-12-18T13:28:13Z') // 7 days later
const DIR = path.join(__dirname, 'results')

const now = new Date()
const end = now < PERIOD_END ? now : PERIOD_END
const periodMs = end - PERIOD_START
const fmtPh = (d) =>
  new Date(d).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })
const mins = (ms) => (ms / 60000).toFixed(1)
const pct = (n, d) => (d ? ((n / d) * 100).toFixed(2) : 'n/a')
const p95 = (xs) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)]
}
const typeLabel = { URL: 'URL', API: 'API', BROWSER: 'Browser' }
const freqLabel = (m) => (m >= 60 ? `every ${m / 60} h` : `every ${m} min`)
const locLabel = (ls) => ls.map((l) => ({ 'ap-southeast-1': 'Singapore', 'ap-southeast-2': 'Sydney' })[l] || l).join(', ')

const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')) : []
if (!files.length) {
  console.log('No saved results yet; run node pull-results.js first.')
  process.exit(0)
}

const rows = []
const incidents = []
for (const f of files) {
  const { check, results } = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))
  const inPeriod = results.filter(
    (r) => !r.isCancelled && new Date(r.startedAt) >= PERIOD_START && new Date(r.startedAt) <= end,
  )
  const finals = inPeriod.filter((r) => r.resultType === 'FINAL')
  const retries = inPeriod.filter((r) => r.resultType === 'ATTEMPT').length
  const failed = finals.filter((r) => r.hasFailures || r.hasErrors)
  const times = finals.map((r) => r.responseTime).filter((t) => typeof t === 'number')

  rows.push({
    name: check.name,
    type: typeLabel[check.checkType] || check.checkType,
    frequency: freqLabel(check.frequency),
    locations: locLabel(check.locations),
    total: finals.length,
    passed: finals.length - failed.length,
    failed: failed.length,
    retries,
    availability: pct(finals.length - failed.length, finals.length),
    avg: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null,
    p95: p95(times),
    degraded: finals.filter((r) => r.isDegraded).length,
  })

  // An incident = a run of consecutive failed FINAL results; it ends at the next passing run.
  let open = null
  for (const r of finals) {
    const bad = r.hasFailures || r.hasErrors
    if (bad && !open) open = { check: check.name, start: new Date(r.startedAt), runs: 1, first: r }
    else if (bad && open) open.runs++
    else if (!bad && open) {
      incidents.push({ ...open, end: new Date(r.startedAt) })
      open = null
    }
  }
  if (open) incidents.push({ ...open, end: null })
}
rows.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
incidents.sort((a, b) => a.start - b.start)

// Overall downtime: the union of all incident windows (time when at least one check was failing).
const windows = incidents.map((i) => [i.start.getTime(), (i.end || end).getTime()]).sort((a, b) => a[0] - b[0])
let downMs = 0
let cur = null
for (const w of windows) {
  if (!cur || w[0] > cur[1]) {
    if (cur) downMs += cur[1] - cur[0]
    cur = [...w]
  } else cur[1] = Math.max(cur[1], w[1])
}
if (cur) downMs += cur[1] - cur[0]

const closed = incidents.filter((i) => i.end)
const mttrMs = closed.length ? closed.reduce((s, i) => s + (i.end - i.start), 0) / closed.length : null
const mtbfMs = incidents.length ? (periodMs - downMs) / incidents.length : null
const totalRuns = rows.reduce((s, r) => s + r.total, 0)
const totalFailed = rows.reduce((s, r) => s + r.failed, 0)

const L = []
L.push(`# FireTrack reliability monitoring (Checkly)`)
L.push(``)
L.push(`Period so far: ${fmtPh(PERIOD_START)} to ${fmtPh(end)} (${(periodMs / 3600000).toFixed(1)} h of 168 h).`)
L.push(`Generated ${fmtPh(now)} PH time.`)
L.push(``)
L.push(`## Table 1. Results per check`)
L.push(``)
L.push(`| Check | Type | Frequency | Locations | Total runs | Passed | Failed | Availability % | Avg response (ms) | p95 response (ms) | Retries used |`)
L.push(`|---|---|---|---|---|---|---|---|---|---|---|`)
for (const r of rows)
  L.push(
    `| ${r.name} | ${r.type} | ${r.frequency} | ${r.locations} | ${r.total} | ${r.passed} | ${r.failed} | ${r.availability} | ${r.avg ?? 'n/a'} | ${r.p95 ?? 'n/a'} | ${r.retries} |`,
  )
L.push(``)
L.push(`Browser-check response time is the whole user journey (page loads plus every step), not one request.`)
L.push(``)
L.push(`## Table 2. Overall`)
L.push(``)
L.push(`| Measure | Value |`)
L.push(`|---|---|`)
L.push(`| Monitoring period | ${fmtPh(PERIOD_START)} to ${fmtPh(end)} (${(periodMs / 3600000).toFixed(1)} h) |`)
L.push(`| Total check runs (final results) | ${totalRuns} |`)
L.push(`| Failed runs | ${totalFailed} (${pct(totalFailed, totalRuns)}%) |`)
L.push(`| Downtime (any check failing) | ${mins(downMs)} min |`)
L.push(`| Overall availability (uptime / total time x 100) | ${pct(periodMs - downMs, periodMs)}% |`)
L.push(`| Number of incidents | ${incidents.length} |`)
L.push(`| MTTR (mean time to recovery) | ${mttrMs == null ? 'n/a (no incidents)' : `${mins(mttrMs)} min`} |`)
L.push(`| MTBF (mean time between failures) | ${mtbfMs == null ? 'n/a (no failures)' : `${(mtbfMs / 3600000).toFixed(1)} h`} |`)
L.push(``)
L.push(`## Failures`)
L.push(``)
if (!incidents.length) L.push(`No failures so far.`)
else {
  L.push(`| Check | Started (PH time) | Recovered (PH time) | Duration | Failed runs | Location | Error |`)
  L.push(`|---|---|---|---|---|---|---|`)
  for (const i of incidents)
    L.push(
      `| ${i.check} | ${fmtPh(i.start)} | ${i.end ? fmtPh(i.end) : 'still failing'} | ${i.end ? `${mins(i.end - i.start)} min` : 'ongoing'} | ${i.runs} | ${i.first.runLocation} | ${(i.first.errorMessage || (i.first.statusCode ? `HTTP ${i.first.statusCode}` : 'assertion failed')).replace(/\|/g, '/').replace(/\s+/g, ' ')} |`,
    )
}

const md = L.join('\n')
fs.writeFileSync(path.join(DIR, 'report.md'), md + '\n')
console.log(md)
