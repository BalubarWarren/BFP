// Smoke test: 2 virtual users for 1 minute, to check that the scripts and accounts work.
import { loginAll, userJourney, thresholds, summaryTrendStats } from './lib/firetrack.js';

export const options = {
  scenarios: {
    smoke: { executor: 'constant-vus', vus: 2, duration: '1m', exec: 'journey' },
  },
  thresholds: thresholds(),
  summaryTrendStats,
};

export function setup() { return loginAll(); }
export function journey(data) { userJourney(data); }
