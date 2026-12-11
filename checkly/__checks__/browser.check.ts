import * as path from 'path'
import { BrowserCheck, Frequency } from 'checkly/constructs'
import { LOCATIONS, RETRY_ONCE_ELSEWHERE, alertChannels } from './shared'

const common = {
  locations: LOCATIONS,
  runParallel: false,
  retryStrategy: RETRY_ONCE_ELSEWHERE,
  alertChannels,
}

new BrowserCheck('browser-landing', {
  ...common,
  name: 'Browser - Landing page',
  frequency: Frequency.EVERY_2H,
  tags: ['browser', 'availability'],
  code: { entrypoint: path.join(__dirname, 'browser/landing.spec.ts') },
})

new BrowserCheck('browser-login-journey', {
  ...common,
  name: 'Browser - Login, dashboard, reports list, logout',
  frequency: Frequency.EVERY_2H,
  tags: ['browser', 'availability', 'maturity'],
  code: { entrypoint: path.join(__dirname, 'browser/login-journey.spec.ts') },
})

// Runs only 4x a day with an address that is NOT a real account, so it can never lock out the
// monitoring account or a real user (lockout is 5 failures per account in 15 min).
new BrowserCheck('browser-wrong-password', {
  ...common,
  name: 'Browser - Wrong password shows a friendly error',
  frequency: Frequency.EVERY_6H,
  tags: ['browser', 'fault-tolerance'],
  code: { entrypoint: path.join(__dirname, 'browser/wrong-password.spec.ts') },
})
