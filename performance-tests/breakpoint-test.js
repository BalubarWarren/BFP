// Breakpoint test (LOCAL ONLY): raise the arrival rate of user journeys steadily until the
// system breaks: more than 5% of requests fail, or p95 response time goes over 5000 ms.
// Either threshold aborts the test (abortOnFail).
//
// The result reflects the capacity of the laptop running the app, database AND k6 together,
// not Vercel's or Supabase's capacity.
//
// Arrival rate: 1 journey/s, rising to 60 journeys/s over 20 minutes (each journey is the same
// read-only journey as the other tests, ~4.6 requests with 1-3 s pauses, so 60/s ~ 280 req/s).
//
//   .\run.ps1 -Test breakpoint -Target local
import exec from 'k6/execution';
import {
  TARGET, loginAll, userJourney, summaryTrendStats, setRequestTagsHook, setResponseHook,
} from './lib/firetrack.js';

if (TARGET !== 'local' && __ENV.BREAKPOINT_PRODUCTION_APPROVED !== 'yes') {
  throw new Error('The breakpoint test runs only against the local environment unless the owner approves production.');
}

// Tag each request with the target arrival rate at that moment, so the analysis can show
// where the system broke.
const START_RATE = 1;
const END_RATE = 60;
const RAMP_S = 20 * 60;
function currentRate() {
  const t = (Date.now() - exec.scenario.startTime) / 1000;
  return Math.round(START_RATE + (END_RATE - START_RATE) * Math.min(1, t / RAMP_S));
}
setRequestTagsHook(() => ({ rate: String(currentRate()) }));
setResponseHook((res, endpoint) => {
  if (res.headers['X-Vercel-Mitigated'] || res.status === 429) {
    exec.test.abort(`SAFETY STOP: HTTP ${res.status} on ${endpoint}.`);
  }
});

export const options = {
  scenarios: {
    breakpoint: {
      executor: 'ramping-arrival-rate',
      exec: 'journey',
      startRate: START_RATE,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 1500,
      stages: [{ duration: `${RAMP_S}s`, target: END_RATE }],
    },
  },
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }],
    http_req_duration: [{ threshold: 'p(95)<5000', abortOnFail: true, delayAbortEval: '30s' }],
  },
  summaryTrendStats,
};

export function setup() { return loginAll(); }
export function journey(data) { userJourney(data); }
