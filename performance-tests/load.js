// Load test: ramp up to the normal expected load (30 users at once), hold it, ramp down.
import { loginAll, userJourney, thresholds, summaryTrendStats } from './lib/firetrack.js';

export const options = {
  scenarios: {
    load: {
      executor: 'ramping-vus',
      exec: 'journey',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 30 },
        { duration: '5m', target: 30 },
        { duration: '1m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: thresholds(),
  summaryTrendStats,
};

export function setup() { return loginAll(); }
export function journey(data) { userJourney(data); }
