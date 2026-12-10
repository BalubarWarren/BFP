// Stress test: step the load up beyond normal (30 -> 60 -> 90 -> 120 -> 150 users)
// to find where response times degrade or errors start.
import { loginAll, userJourney, thresholds, summaryTrendStats } from './lib/firetrack.js';

const step = (target) => [{ duration: '30s', target }, { duration: '2m', target }];

export const options = {
  scenarios: {
    stress: {
      executor: 'ramping-vus',
      exec: 'journey',
      startVUs: 0,
      stages: [...step(30), ...step(60), ...step(90), ...step(120), ...step(150), { duration: '30s', target: 0 }],
      gracefulRampDown: '30s',
    },
  },
  thresholds: thresholds(),
  summaryTrendStats,
};

export function setup() { return loginAll(); }
export function journey(data) { userJourney(data); }
