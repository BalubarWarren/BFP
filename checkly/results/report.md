# FireTrack reliability monitoring (Checkly)

Period so far: Dec 11, 2026, 9:28 PM to Dec 11, 2026, 9:37 PM (0.2 h of 168 h).
Generated Dec 11, 2026, 9:37 PM PH time.

## Table 1. Results per check

| Check | Type | Frequency | Locations | Total runs | Passed | Failed | Availability % | Avg response (ms) | p95 response (ms) | Retries used |
|---|---|---|---|---|---|---|---|---|---|---|
| API - Profile (GET /api/auth/me, logged in) | API | every 15 min | Singapore, Sydney | 1 | 1 | 0 | 100.00 | 142 | 142 | 0 |
| API - Report list (GET /api/reports, logged in) | API | every 15 min | Singapore, Sydney | 1 | 1 | 0 | 100.00 | 464 | 464 | 0 |
| API - Report list without login is refused (401) | API | every 15 min | Singapore, Sydney | 1 | 1 | 0 | 100.00 | 929 | 929 | 0 |
| Browser - Landing page | Browser | every 2 h | Singapore, Sydney | 0 | 0 | 0 | n/a | n/a | n/a | 0 |
| Browser - Login, dashboard, reports list, logout | Browser | every 2 h | Singapore, Sydney | 0 | 0 | 0 | n/a | n/a | n/a | 0 |
| Browser - Wrong password shows a friendly error | Browser | every 6 h | Singapore, Sydney | 0 | 0 | 0 | n/a | n/a | n/a | 0 |
| Uptime - Home page (/) | URL | every 5 min | Singapore, Sydney | 1 | 1 | 0 | 100.00 | 142 | 142 | 0 |
| Uptime - Login page (/login) | URL | every 5 min | Singapore, Sydney | 2 | 2 | 0 | 100.00 | 173 | 204 | 0 |

Browser-check response time is the whole user journey (page loads plus every step), not one request.

## Table 2. Overall

| Measure | Value |
|---|---|
| Monitoring period | Dec 11, 2026, 9:28 PM to Dec 11, 2026, 9:37 PM (0.2 h) |
| Total check runs (final results) | 6 |
| Failed runs | 0 (0.00%) |
| Downtime (any check failing) | 0.0 min |
| Overall availability (uptime / total time x 100) | 100.00% |
| Number of incidents | 0 |
| MTTR (mean time to recovery) | n/a (no incidents) |
| MTBF (mean time between failures) | n/a (no failures) |

## Failures

No failures so far.
