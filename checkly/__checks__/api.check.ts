import * as path from 'path'
import { ApiCheck, AssertionBuilder, Frequency } from 'checkly/constructs'
import { BASE_URL, LOCATIONS, RETRY_ONCE_ELSEWHERE, alertChannels } from './shared'

// Read-only GET checks, every 15 min, alternating Singapore / Sydney.
const common = {
  frequency: Frequency.EVERY_15M,
  locations: LOCATIONS,
  runParallel: false,
  degradedResponseTime: 1500,
  maxResponseTime: 2000,
  retryStrategy: RETRY_ONCE_ELSEWHERE,
  alertChannels,
}
const loginSetup = { entrypoint: path.join(__dirname, 'setup/login.ts') }

new ApiCheck('api-auth-me', {
  ...common,
  name: 'API - Profile (GET /api/auth/me, logged in)',
  tags: ['api', 'availability', 'maturity'],
  setupScript: loginSetup,
  request: {
    method: 'GET',
    url: `${BASE_URL}/api/auth/me`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.responseTime().lessThan(2000),
      AssertionBuilder.jsonBody('$.user.id').isNotNull(),
      AssertionBuilder.jsonBody('$.user.email').isNotNull(),
      AssertionBuilder.jsonBody('$.user.role').equals('INVESTIGATOR'),
    ],
  },
})

new ApiCheck('api-reports-list', {
  ...common,
  name: 'API - Report list (GET /api/reports, logged in)',
  tags: ['api', 'availability', 'maturity'],
  setupScript: loginSetup,
  request: {
    method: 'GET',
    url: `${BASE_URL}/api/reports`,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.responseTime().lessThan(2000),
      AssertionBuilder.jsonBody('$.reports').isNotNull(),
    ],
  },
})

// Fault tolerance / security over time: no token must always be refused with 401.
new ApiCheck('api-reports-unauthenticated', {
  ...common,
  name: 'API - Report list without login is refused (401)',
  tags: ['api', 'fault-tolerance', 'security'],
  // A 401 is the expected answer here; without this Checkly fails any 4xx response regardless of
  // the assertions below (which still require exactly 401, < 2000 ms and an error field).
  shouldFail: true,
  request: {
    method: 'GET',
    url: `${BASE_URL}/api/reports`,
    assertions: [
      AssertionBuilder.statusCode().equals(401),
      AssertionBuilder.responseTime().lessThan(2000),
      AssertionBuilder.jsonBody('$.error').isNotNull(),
    ],
  },
})
