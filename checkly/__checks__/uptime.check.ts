import { Frequency, RetryStrategyBuilder, UrlAssertionBuilder, UrlMonitor } from 'checkly/constructs'
import { BASE_URL, LOCATIONS, alertChannels } from './shared'

// Availability: the two public pages answer 200. Every 5 min, alternating Singapore / Sydney.
// Hobby uptime monitors have no automatic retries, so a single blip shows as a failed run; the
// report cross-checks such runs against the API checks before calling it downtime.
const pages = [
  { id: 'uptime-home', name: 'Uptime - Home page (/)', path: '/' },
  { id: 'uptime-login', name: 'Uptime - Login page (/login)', path: '/login' },
]

for (const page of pages) {
  new UrlMonitor(page.id, {
    name: page.name,
    frequency: Frequency.EVERY_5M,
    locations: LOCATIONS,
    runParallel: false, // round-robin: one location per run
    degradedResponseTime: 2000,
    maxResponseTime: 10000,
    retryStrategy: RetryStrategyBuilder.noRetries(),
    alertChannels,
    tags: ['uptime', 'availability'],
    request: {
      url: `${BASE_URL}${page.path}`,
      followRedirects: true,
      assertions: [UrlAssertionBuilder.statusCode().equals(200)],
    },
  })
}
