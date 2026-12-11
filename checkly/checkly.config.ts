import { defineConfig } from 'checkly'
import { Frequency } from 'checkly/constructs'

/**
 * FireTrack synthetic monitoring (ISO/IEC 25010 Reliability).
 * Every check is read-only: GET requests and page loads, plus logins (which write nothing).
 * Secrets (FT_MONITOR_EMAIL / FT_MONITOR_PASSWORD) live only in Checkly as secret environment
 * variables, never in this folder.
 */
export default defineConfig({
  projectName: 'FireTrack Reliability Monitoring',
  logicalId: 'firetrack-reliability',
  checks: {
    // Hobby plan offers no Tokyo location; Singapore and Sydney are the closest to Vercel hnd1.
    locations: ['ap-southeast-1', 'ap-southeast-2'],
    frequency: Frequency.EVERY_15M,
    tags: ['firetrack', 'reliability'],
    checkMatch: '**/__checks__/**/*.check.ts',
  },
  cli: {
    runLocation: 'ap-southeast-1',
  },
})
