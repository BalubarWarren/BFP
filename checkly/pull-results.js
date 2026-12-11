// Saves Checkly check results to results/<check>.json before the Hobby plan's 7-day raw-data
// retention deletes them. Run it at least once a day during the monitoring period:
//   node pull-results.js
// Only summary fields are kept (no request/response bodies or headers), so no token or personal
// data ends up on disk. Re-running merges by result id, so it is safe to run as often as you like.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const OUT_DIR = path.join(__dirname, 'results')
fs.mkdirSync(OUT_DIR, { recursive: true })

function api(endpoint) {
  // `checkly api` uses the CLI login, so no API key is handled here.
  // Run the CLI with node directly (no shell), so the "&" in query strings is passed through intact.
  const cli = path.join(__dirname, 'node_modules', 'checkly', 'bin', 'run.cjs')
  const out = execFileSync(process.execPath, [cli, 'api', endpoint], {
    cwd: __dirname,
    encoding: 'utf8',
    env: { ...process.env, MSYS_NO_PATHCONV: '1' },
    maxBuffer: 64 * 1024 * 1024,
  })
  return JSON.parse(out)
}

const slim = (r) => ({
  id: r.id,
  checkId: r.checkId,
  name: r.name,
  runLocation: r.runLocation,
  startedAt: r.startedAt,
  stoppedAt: r.stoppedAt,
  created_at: r.created_at,
  responseTime: r.responseTime,
  hasFailures: r.hasFailures,
  hasErrors: r.hasErrors,
  isDegraded: r.isDegraded,
  overMaxResponseTime: r.overMaxResponseTime,
  attempts: r.attempts,
  resultType: r.resultType,
  sequenceId: r.sequenceId,
  isCancelled: r.isCancelled,
  statusCode: r.apiCheckResult?.response?.status ?? r.urlCheckResult?.statusCode ?? null,
  errorMessage:
    r.apiCheckResult?.requestError ||
    r.browserCheckResult?.errors?.[0]?.message?.slice?.(0, 300) ||
    (typeof r.browserCheckResult?.errors?.[0] === 'string' ? r.browserCheckResult.errors[0].slice(0, 300) : null) ||
    null,
})

// This Checkly account holds only the FireTrack project's checks.
const checks = api('/v1/checks')
for (const check of checks) {
  const file = path.join(OUT_DIR, `${check.id}.json`)
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { check: {}, results: [] }
  const byId = new Map(saved.results.map((r) => [r.id, r]))
  const before = byId.size

  let next = null
  let pages = 0
  do {
    const q = new URLSearchParams({ limit: '100', resultType: 'ALL' })
    if (next) q.set('nextId', next)
    const page = api(`/v2/check-results/${check.id}?${q}`)
    for (const r of page.entries || []) byId.set(r.id, slim(r))
    next = page.nextId
    pages++
  } while (next && pages < 200)

  const results = [...byId.values()].sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)))
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        check: {
          id: check.id,
          name: check.name,
          checkType: check.checkType,
          frequency: check.frequency,
          locations: check.locations,
        },
        pulledAt: new Date().toISOString(),
        results,
      },
      null,
      1,
    ),
  )
  console.log(`${check.name}: ${results.length} results saved (${results.length - before} new)`)
}
