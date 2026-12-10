# FireTrack API Test Results — Production (https://bfp-gamma.vercel.app)

Tool: Bruno CLI 4.4.0 · Generated 2026-12-10 16:37 UTC · Time limit per response: 2000 ms

## Functional Suitability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-SETUP-01 | `GET /api/municipalities` | Pick another municipality and a report not owned by the Investigator | 200 OK with 13 municipalities | HTTP 200 | **Pass** | 590 ms |
| TC-AUTH-06 | `GET /api/auth/me` | Current user profile (/me) as Fire Investigator | 200 OK with id, role and municipality | HTTP 200 | **Pass** | 590 ms |
| TC-AUTH-12 | `POST /api/auth/refresh` | Refresh issues a new token | 200 OK with a new JWT | HTTP 200 | **Pass** | 364 ms |
| TC-REP-04 | `GET /api/reports` | Provincial Chief IIS lists reports | 200 OK with a reports array | HTTP 200 | **Pass** | 419 ms |
| TC-REP-06 | `GET /api/reports` | Provincial Chief IIS lists reports (finds one the Investigator does not own) | 200 OK | HTTP 200 | **Pass** | 359 ms |
| TC-REP-06B | `GET /api/reports` | Admin lists all reports (fallback when the Provincial list has none) | 200 OK | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-REP-08 | `GET /api/reports/999999999` | Unknown report id returns 404 | 404 Not Found | HTTP 404 | **Pass** | 326 ms |
| TC-DSH-02 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 573 ms |
| TC-DSH-03 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Fire Marshal | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 465 ms |
| TC-DSH-04 | `GET /api/dashboard/analytics` | Analytics dashboard as Provincial Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 442 ms |
| TC-DSH-07 | `GET /api/dashboard/monitoring-board` | Monitoring board as Provincial Chief IIS | 200 OK, 13 rows and totals | HTTP 200 | **Pass** | 846 ms |
| TC-DSH-09 | `GET /api/dashboard/casualty-board` | Casualty board as Provincial Chief IIS | 200 OK with rows and totals | HTTP 200 | **Pass** | 809 ms |
| TC-USR-01 | `GET /api/users` | Admin lists users | 200 OK, no password hashes | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-OTH-02 | `GET /api/incidents` | Provincial Chief IIS lists incidents | 200 OK | HTTP 200 | **Pass** | 939 ms |
| TC-OTH-03 | `GET /api/notifications` | Notifications for the logged-in user | 200 OK | HTTP 200 | **Pass** | 848 ms |
| TC-OTH-04 | `GET /api/archive` | Report archive as Investigator | 200 OK | HTTP 200 | **Pass** | 809 ms |
| TC-OTH-05 | `GET /api/team` | Fire Marshal sees their investigator team | 200 OK | HTTP 200 | **Pass** | 848 ms |
| TC-OTH-08 | `GET /api/me/duty` | Investigator reads own duty status | 200 OK | HTTP 200 | **Pass** | 803 ms |
| TC-OTH-10 | `GET /api/directives` | Fire Marshal reads directives | 200 OK | HTTP 200 | **Pass** | 348 ms |
| TC-OTH-12 | `GET /api/report-requests` | Municipal Chief IIS reads report requests | 200 OK | HTTP 200 | **Pass** | 362 ms |
| TC-OTH-14 | `GET /api/reports/text-blast` | Provincial Chief IIS reads received text blasts | 200 OK | HTTP 200 | **Pass** | 325 ms |

## Security – Confidentiality

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-13 | `POST /api/auth/login` | Wrong password gets a generic error | 401 with a generic message | HTTP 401 | **Pass** | 792 ms |
| TC-REP-01 | `GET /api/reports` | Investigator lists only their own reports | 200 OK, own reports only | HTTP 200 | **Pass** | 632 ms |
| TC-REP-02 | `GET /api/reports` | Municipal Chief IIS lists only own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 1046 ms |
| TC-REP-03 | `GET /api/reports` | Municipal Fire Marshal lists own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 388 ms |
| TC-REP-07 | `GET /api/reports/{{otherReportId}}` | Investigator cannot open another user's report | 403 Forbidden | HTTP 403 | **Pass** | 850 ms |
| TC-DSH-01 | `GET /api/dashboard/analytics` | Analytics dashboard as Fire Investigator | 403 Forbidden | HTTP 403 | **Pass** | 322 ms |
| TC-DSH-06 | `GET /api/dashboard/monitoring-board` | Monitoring board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 796 ms |
| TC-DSH-08 | `GET /api/dashboard/casualty-board` | Casualty board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 807 ms |
| TC-USR-02 | `GET /api/users` | Fire Investigator cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 324 ms |
| TC-USR-03 | `GET /api/users` | Municipal Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 785 ms |
| TC-USR-04 | `GET /api/users` | Municipal Fire Marshal cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 327 ms |
| TC-USR-05 | `GET /api/users` | Provincial Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 788 ms |
| TC-USR-07 | `GET /api/audit-log` | Provincial Chief IIS cannot read the audit log | 403 Forbidden | HTTP 403 | **Pass** | 318 ms |
| TC-OTH-01 | `GET /api/incidents` | Investigator lists incidents of own municipality only | 200 OK, own municipality only | HTTP 200 | **Pass** | 360 ms |
| TC-OTH-06 | `GET /api/team` | Investigator cannot open the Marshal's team page | 403 Forbidden | HTTP 403 | **Pass** | 770 ms |
| TC-OTH-07 | `GET /api/team` | Provincial Chief IIS cannot open a municipal team page | 403 Forbidden | HTTP 403 | **Pass** | 792 ms |
| TC-OTH-09 | `GET /api/me/duty` | Municipal Chief IIS has no duty status | 403 Forbidden | HTTP 403 | **Pass** | 358 ms |
| TC-OTH-11 | `GET /api/directives` | Provincial Chief IIS cannot read municipal directives | 403 Forbidden | HTTP 403 | **Pass** | 333 ms |
| TC-OTH-13 | `GET /api/report-requests` | Provincial Chief IIS cannot read municipal report requests | 403 Forbidden | HTTP 403 | **Pass** | 323 ms |
| TC-HDR-01 | `GET /login` | Login page sends the security headers | All security headers present | HTTP 200 | **Pass** | 336 ms |
| TC-HDR-02 | `GET /api/auth/me` | Logged-in API response (/me) sends security headers and no-store | Headers present, Cache-Control no-store/private | HTTP 200 | **Pass** | 315 ms |
| TC-HDR-03 | `GET /api/reports` | Logged-in report list is not cacheable | Cache-Control no-store/private | HTTP 200 | **Pass** | 813 ms |
| TC-HDR-04 | `GET /api/auth/me` | CORS does not allow any origin | No wildcard or reflected origin | HTTP 200 | **Pass** | 783 ms |

## Security – Integrity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-14 | `POST /api/auth/login` | Login with missing password is rejected | 400 Bad Request | HTTP 400 | **Pass** | 334 ms |
| TC-AUTH-15 | `POST /api/auth/login` | Login with malformed JSON is rejected | 400 Bad Request (not 500) | HTTP 400 | **Pass** | 337 ms |
| TC-AUTH-16 | `POST /api/auth/login` | Login with wrong data types is rejected | 400/401 (not 500) | HTTP 400 | **Pass** | 773 ms |
| TC-AUTH-17 | `POST /api/auth/login` | SQL injection in login email does not log in | 400/401, no token | HTTP 401 | **Pass** | 796 ms |
| TC-AUTH-18 | `POST /api/auth/login` | Script injection in login email is not reflected | 400/401, payload not echoed | HTTP 401 | **Pass** | 331 ms |
| TC-AUTH-19 | `POST /api/auth/login` | Overlong (10,000-char) login email is handled | 400/401 (not 500) | HTTP 400 | **Pass** | 890 ms |
| TC-REP-09 | `GET /api/reports/abc` | Non-numeric report id is rejected cleanly | 400/404 (not 500) | HTTP 400 | **Pass** | 326 ms |
| TC-REP-10 | `GET /api/reports?search=' OR 1=1--` | SQL injection in a query string is treated as text | 200 OK, no extra data | HTTP 200 | **Pass** | 442 ms |

## Security – Authenticity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | `POST /api/auth/login` | Login as Fire Investigator | 200 OK with a JWT and role INVESTIGATOR | HTTP 200 | **Pass** | 1446 ms |
| TC-AUTH-02 | `POST /api/auth/login` | Login as Municipal Chief IIS | 200 OK with a JWT and role MUNICIPAL_CHIEF_IIS | HTTP 200 | **Pass** | 907 ms |
| TC-AUTH-03 | `POST /api/auth/login` | Login as Municipal Fire Marshal | 200 OK with a JWT and role MUNICIPAL_FIRE_MARSHAL | HTTP 200 | **Pass** | 892 ms |
| TC-AUTH-04 | `POST /api/auth/login` | Login as Provincial Chief IIS | 200 OK with a JWT and role PROVINCIAL_CHIEF_IIS | HTTP 200 | **Pass** | 886 ms |
| TC-AUTH-05 | `POST /api/auth/login` | Login as Super Admin (Users/Audit tests only) | 200 OK with a JWT and role SUPER_ADMIN | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-AUTH-07 | `GET /api/auth/me` | /me with no token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 594 ms |
| TC-AUTH-08 | `GET /api/auth/me` | /me with a malformed token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 766 ms |
| TC-AUTH-09 | `GET /api/users` | Unsigned (alg:none) token claiming SUPER_ADMIN is rejected | Rejected: 401 (app) or 403 (Vercel firewall) | HTTP 403 | **Pass** | 623 ms |
| TC-AUTH-10 | `GET /api/users` | Token signed with the wrong key claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 322 ms |
| TC-AUTH-11 | `GET /api/auth/me` | Expired token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 795 ms |
| TC-RL-01 | `POST /api/auth/login` | Rate limit: failed login attempt 1 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 788 ms |
| TC-RL-02 | `POST /api/auth/login` | Rate limit: failed login attempt 2 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 327 ms |
| TC-RL-03 | `POST /api/auth/login` | Rate limit: failed login attempt 3 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 309 ms |
| TC-RL-04 | `POST /api/auth/login` | Rate limit: failed login attempt 4 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 343 ms |
| TC-RL-05 | `POST /api/auth/login` | Rate limit: failed login attempt 5 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 318 ms |
| TC-RL-06 | `POST /api/auth/login` | Rate limit: 6th failed attempt is locked out | 429 Too Many Requests with Retry-After | HTTP 429 | **Pass** | 308 ms |
| TC-REP-05 | `GET /api/reports` | Report list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 348 ms |
| TC-DSH-05 | `GET /api/dashboard/analytics` | Analytics without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 785 ms |
| TC-USR-08 | `GET /api/users` | User list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 309 ms |
| TC-OTH-15 | `GET /api/municipalities` | Municipalities list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 300 ms |

## Security – Accountability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-USR-06 | `GET /api/audit-log` | Admin reads the audit log | 200 OK with entries | Not run (prerequisite missing) | **Skipped** | 0 ms |

## Performance Efficiency – Time Behaviour

Every request above was also timed. One row per endpoint; Pass = slowest response under 2000 ms.

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-PERF-01 | `POST /api/auth/login` | Response time over 17 request(s) | < 2000 ms | min 308 / avg 634 / max 1446 ms | **Pass** | 1446 ms (max) |
| TC-PERF-02 | `GET /api/municipalities` | Response time over 2 request(s) | < 2000 ms | min 300 / avg 445 / max 590 ms | **Pass** | 590 ms (max) |
| TC-PERF-03 | `GET /api/auth/me` | Response time over 6 request(s) | < 2000 ms | min 315 / avg 641 / max 795 ms | **Pass** | 795 ms (max) |
| TC-PERF-04 | `GET /api/users` | Response time over 7 request(s) | < 2000 ms | min 309 / avg 497 / max 788 ms | **Pass** | 788 ms (max) |
| TC-PERF-05 | `POST /api/auth/refresh` | Response time over 1 request(s) | < 2000 ms | min 364 / avg 364 / max 364 ms | **Pass** | 364 ms (max) |
| TC-PERF-06 | `GET /api/reports` | Response time over 8 request(s) | < 2000 ms | min 348 / avg 556 / max 1046 ms | **Pass** | 1046 ms (max) |
| TC-PERF-07 | `GET /api/reports/[id]` | Response time over 3 request(s) | < 2000 ms | min 326 / avg 501 / max 850 ms | **Pass** | 850 ms (max) |
| TC-PERF-08 | `GET /api/dashboard/analytics` | Response time over 5 request(s) | < 2000 ms | min 322 / avg 517 / max 785 ms | **Pass** | 785 ms (max) |
| TC-PERF-09 | `GET /api/dashboard/monitoring-board` | Response time over 2 request(s) | < 2000 ms | min 796 / avg 821 / max 846 ms | **Pass** | 846 ms (max) |
| TC-PERF-10 | `GET /api/dashboard/casualty-board` | Response time over 2 request(s) | < 2000 ms | min 807 / avg 808 / max 809 ms | **Pass** | 809 ms (max) |
| TC-PERF-11 | `GET /api/audit-log` | Response time over 1 request(s) | < 2000 ms | min 318 / avg 318 / max 318 ms | **Pass** | 318 ms (max) |
| TC-PERF-12 | `GET /api/incidents` | Response time over 2 request(s) | < 2000 ms | min 360 / avg 650 / max 939 ms | **Pass** | 939 ms (max) |
| TC-PERF-13 | `GET /api/notifications` | Response time over 1 request(s) | < 2000 ms | min 848 / avg 848 / max 848 ms | **Pass** | 848 ms (max) |
| TC-PERF-14 | `GET /api/archive` | Response time over 1 request(s) | < 2000 ms | min 809 / avg 809 / max 809 ms | **Pass** | 809 ms (max) |
| TC-PERF-15 | `GET /api/team` | Response time over 3 request(s) | < 2000 ms | min 770 / avg 803 / max 848 ms | **Pass** | 848 ms (max) |
| TC-PERF-16 | `GET /api/me/duty` | Response time over 2 request(s) | < 2000 ms | min 358 / avg 581 / max 803 ms | **Pass** | 803 ms (max) |
| TC-PERF-17 | `GET /api/directives` | Response time over 2 request(s) | < 2000 ms | min 333 / avg 341 / max 348 ms | **Pass** | 348 ms (max) |
| TC-PERF-18 | `GET /api/report-requests` | Response time over 2 request(s) | < 2000 ms | min 323 / avg 343 / max 362 ms | **Pass** | 362 ms (max) |
| TC-PERF-19 | `GET /api/reports/text-blast` | Response time over 1 request(s) | < 2000 ms | min 325 / avg 325 / max 325 ms | **Pass** | 325 ms (max) |
| TC-PERF-20 | `GET /login` | Response time over 1 request(s) | < 2000 ms | min 336 / avg 336 / max 336 ms | **Pass** | 336 ms (max) |

## Totals

| Characteristic | Passed | Failed | Skipped |
|---|---|---|---|
| Functional Suitability | 19 | 0 | 2 |
| Security – Confidentiality | 23 | 0 | 0 |
| Security – Integrity | 8 | 0 | 0 |
| Security – Authenticity | 19 | 0 | 1 |
| Security – Accountability | 0 | 0 | 1 |
| Performance Efficiency – Time Behaviour | 20 | 0 | 0 |
| **Total** | **89** | **0** | **4** |

**Pass rate: 100.0%** (89 of 89 executed test cases)

## Failed Tests and Likely Causes

None.
