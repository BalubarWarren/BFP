// Spike test: a sudden jump from 5 to 100 users (e.g. after a major fire), then a drop.
// On local, a second scenario has 20 investigators submitting [TEST] Spot reports during
// the spike; the [TEST] account and all its reports are deleted in teardown().
import {
  TARGET, loginAll, userJourney, thresholds, summaryTrendStats,
  createTestInvestigator, submitReport, deleteTestInvestigator,
} from './lib/firetrack.js';

const scenarios = {
  spike: {
    executor: 'ramping-vus',
    exec: 'journey',
    startVUs: 0,
    stages: [
      { duration: '30s', target: 5 },
      { duration: '30s', target: 5 },
      { duration: '10s', target: 100 },
      { duration: '1m', target: 100 },
      { duration: '10s', target: 5 },
      { duration: '1m', target: 5 },
      { duration: '30s', target: 0 },
    ],
    gracefulRampDown: '30s',
  },
};

if (TARGET === 'local') {
  scenarios.submit_reports = {
    executor: 'ramping-vus',
    exec: 'submit',
    startVUs: 0,
    startTime: '1m',
    stages: [
      { duration: '10s', target: 20 },
      { duration: '1m', target: 20 },
      { duration: '10s', target: 0 },
    ],
    gracefulRampDown: '10s',
  };
}

export const options = {
  scenarios,
  thresholds: thresholds(TARGET === 'local' ? ['report_submit'] : []),
  summaryTrendStats,
};

export function setup() {
  const data = loginAll();
  return TARGET === 'local' ? createTestInvestigator(data) : data;
}
export function journey(data) { userJourney(data); }
export function submit(data) { submitReport(data); }
export function teardown(data) { deleteTestInvestigator(data); }
