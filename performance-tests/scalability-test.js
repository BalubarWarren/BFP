// Scalability (step-load) test: the same read-only user journey as the other tests, held at
// increasing user levels so each level's numbers can be compared.
//
//   Levels:   10 -> 25 -> 50 -> 100 -> 150 virtual users (STEPS env var picks a subset, e.g. "10,25,50")
//   Per level: 30 s ramp-up, then 3 min hold
//
// Every request is tagged step:"<n>VU" while a level is held, or step:"ramp" while the user
// count is changing, so per-level numbers only use the stable part. Each level has its own
// thresholds (p95 < 2000 ms, errors < 1%); a failed threshold is reported but does NOT stop the
// test, so the full curve is recorded.
//
// Safety stop: the test aborts at once if Vercel's firewall blocks or challenges a request
// (x-vercel-mitigated header, or HTTP 429; on production also HTTP 403).
//
// Run through run.ps1, which loads the passwords from the gitignored .env:
//   .\run.ps1 -Test scalability -Target local
//   .\run.ps1 -Test scalability -Target production -Steps 10,25,50
import exec from 'k6/execution';
import { Counter } from 'k6/metrics';
import {
  TARGET, loginAll, userJourney, summaryTrendStats, setRequestTagsHook, setResponseHook,
} from './lib/firetrack.js';

const ALL_LEVELS = [10, 25, 50, 100, 150];
const LEVELS = (__ENV.STEPS ? __ENV.STEPS.split(',').map((s) => parseInt(s.trim(), 10)) : ALL_LEVELS)
  .filter((n) => n > 0);
if (LEVELS.length === 0) throw new Error('STEPS gave no user levels.');

const RAMP_S = 30;
const HOLD_S = parseInt(__ENV.HOLD_S || "180", 10); // shorter only for a dry run of the script
const stepName = (n) => `${n}VU`;

// Time windows (seconds from scenario start) when each level is held.
const windows = LEVELS.map((n, i) => ({
  name: stepName(n),
  from: i * (RAMP_S + HOLD_S) + RAMP_S,
  to: (i + 1) * (RAMP_S + HOLD_S),
}));

function currentStep() {
  const t = (Date.now() - exec.scenario.startTime) / 1000;
  const w = windows.find((x) => t >= x.from && t < x.to);
  return w ? w.name : 'ramp';
}

// --- Safety stop on a firewall block or challenge ---
const blocked = new Counter('safety_stop_firewall');
setRequestTagsHook(() => ({ step: currentStep() }));
setResponseHook((res, endpoint) => {
  const mitigated = res.headers['X-Vercel-Mitigated'];
  const isBlock = !!mitigated || res.status === 429 || (TARGET === 'production' && res.status === 403);
  if (isBlock) {
    blocked.add(1, { endpoint });
    exec.test.abort(`SAFETY STOP: HTTP ${res.status}${mitigated ? ` (x-vercel-mitigated: ${mitigated})` : ''} on ${endpoint} at step ${currentStep()}.`);
  }
});

// --- Per-level thresholds (reported, never abort) ---
const thresholds = {};
for (const w of windows) {
  thresholds[`http_req_duration{step:${w.name}}`] = ['p(95)<2000'];
  thresholds[`http_req_failed{step:${w.name}}`] = ['rate<0.01'];
  thresholds[`http_reqs{step:${w.name}}`] = ['count>=0']; // listed so the summary shows each level's request count
}

const stages = [];
for (const n of LEVELS) stages.push({ duration: `${RAMP_S}s`, target: n }, { duration: `${HOLD_S}s`, target: n });
stages.push({ duration: '30s', target: 0 });

export const options = {
  scenarios: {
    scalability: {
      executor: 'ramping-vus',
      exec: 'journey',
      startVUs: 0,
      stages,
      gracefulRampDown: '30s',
    },
  },
  thresholds,
  summaryTrendStats,
};

export function setup() {
  return { ...loginAll(), levels: LEVELS, windows };
}

export function journey(data) { userJourney(data); }
