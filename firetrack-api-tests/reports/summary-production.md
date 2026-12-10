# FireTrack API Test Results — Production (https://bfp-gamma.vercel.app)

Tool: Bruno CLI 4.4.0 · Generated 2026-12-10 17:10 UTC · Time limit per response: 2000 ms

## Functional Suitability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-SETUP-01 | `GET /api/municipalities` | Pick another municipality and a report not owned by the Investigator | 200 OK with 13 municipalities | HTTP 200 | **Pass** | 823 ms |
| TC-AUTH-06 | `GET /api/auth/me` | Current user profile (/me) as Fire Investigator | 200 OK with id, role and municipality | HTTP 200 | **Pass** | 873 ms |
| TC-AUTH-12 | `POST /api/auth/refresh` | Refresh issues a new token | 200 OK with a new JWT | HTTP 200 | **Pass** | 825 ms |
| TC-REP-04 | `GET /api/reports` | Provincial Chief IIS lists reports | 200 OK with a reports array | HTTP 200 | **Pass** | 851 ms |
| TC-REP-06 | `GET /api/reports` | Provincial Chief IIS lists reports (finds one the Investigator does not own) | 200 OK | HTTP 200 | **Pass** | 814 ms |
| TC-REP-06B | `GET /api/reports` | Admin lists all reports (fallback when the Provincial list has none) | 200 OK | HTTP 200 | **Pass** | 634 ms |
| TC-REP-08 | `GET /api/reports/999999999` | Unknown report id returns 404 | 404 Not Found | HTTP 404 | **Pass** | 326 ms |
| TC-DSH-02 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 1176 ms |
| TC-DSH-03 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Fire Marshal | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 479 ms |
| TC-DSH-04 | `GET /api/dashboard/analytics` | Analytics dashboard as Provincial Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 976 ms |
| TC-DSH-07 | `GET /api/dashboard/monitoring-board` | Monitoring board as Provincial Chief IIS | 200 OK, 13 rows and totals | HTTP 200 | **Pass** | 373 ms |
| TC-DSH-09 | `GET /api/dashboard/casualty-board` | Casualty board as Provincial Chief IIS | 200 OK with rows and totals | HTTP 200 | **Pass** | 338 ms |
| TC-USR-01 | `GET /api/users` | Admin lists users | 200 OK, no password hashes | HTTP 200 | **Pass** | 366 ms |
| TC-OTH-02 | `GET /api/incidents` | Provincial Chief IIS lists incidents | 200 OK | HTTP 200 | **Pass** | 953 ms |
| TC-OTH-03 | `GET /api/notifications` | Notifications for the logged-in user | 200 OK | HTTP 200 | **Pass** | 833 ms |
| TC-OTH-04 | `GET /api/archive` | Report archive as Investigator | 200 OK | HTTP 200 | **Pass** | 813 ms |
| TC-OTH-05 | `GET /api/team` | Fire Marshal sees their investigator team | 200 OK | HTTP 200 | **Pass** | 861 ms |
| TC-OTH-08 | `GET /api/me/duty` | Investigator reads own duty status | 200 OK | HTTP 200 | **Pass** | 352 ms |
| TC-OTH-10 | `GET /api/directives` | Fire Marshal reads directives | 200 OK | HTTP 200 | **Pass** | 1025 ms |
| TC-OTH-12 | `GET /api/report-requests` | Municipal Chief IIS reads report requests | 200 OK | HTTP 200 | **Pass** | 829 ms |
| TC-OTH-14 | `GET /api/reports/text-blast` | Provincial Chief IIS reads received text blasts | 200 OK | HTTP 200 | **Pass** | 333 ms |

## Security – Confidentiality

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-13 | `POST /api/auth/login` | Wrong password gets a generic error | 401 with a generic message | HTTP 401 | **Pass** | 334 ms |
| TC-REP-01 | `GET /api/reports` | Investigator lists only their own reports | 200 OK, own reports only | HTTP 200 | **Pass** | 616 ms |
| TC-REP-02 | `GET /api/reports` | Municipal Chief IIS lists only own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 619 ms |
| TC-REP-03 | `GET /api/reports` | Municipal Fire Marshal lists own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 382 ms |
| TC-REP-07 | `GET /api/reports/{{otherReportId}}` | Investigator cannot open another user's report | 403 Forbidden | HTTP 403 | **Pass** | 848 ms |
| TC-DSH-01 | `GET /api/dashboard/analytics` | Analytics dashboard as Fire Investigator | 403 Forbidden | HTTP 403 | **Pass** | 351 ms |
| TC-DSH-06 | `GET /api/dashboard/monitoring-board` | Monitoring board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 796 ms |
| TC-DSH-08 | `GET /api/dashboard/casualty-board` | Casualty board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 347 ms |
| TC-USR-02 | `GET /api/users` | Fire Investigator cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 308 ms |
| TC-USR-03 | `GET /api/users` | Municipal Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 318 ms |
| TC-USR-04 | `GET /api/users` | Municipal Fire Marshal cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 318 ms |
| TC-USR-05 | `GET /api/users` | Provincial Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 789 ms |
| TC-USR-07 | `GET /api/audit-log` | Provincial Chief IIS cannot read the audit log | 403 Forbidden | HTTP 403 | **Pass** | 784 ms |
| TC-OTH-01 | `GET /api/incidents` | Investigator lists incidents of own municipality only | 200 OK, own municipality only | HTTP 200 | **Pass** | 355 ms |
| TC-OTH-06 | `GET /api/team` | Investigator cannot open the Marshal's team page | 403 Forbidden | HTTP 403 | **Pass** | 795 ms |
| TC-OTH-07 | `GET /api/team` | Provincial Chief IIS cannot open a municipal team page | 403 Forbidden | HTTP 403 | **Pass** | 340 ms |
| TC-OTH-09 | `GET /api/me/duty` | Municipal Chief IIS has no duty status | 403 Forbidden | HTTP 403 | **Pass** | 789 ms |
| TC-OTH-11 | `GET /api/directives` | Provincial Chief IIS cannot read municipal directives | 403 Forbidden | HTTP 403 | **Pass** | 975 ms |
| TC-OTH-13 | `GET /api/report-requests` | Provincial Chief IIS cannot read municipal report requests | 403 Forbidden | HTTP 403 | **Pass** | 792 ms |
| TC-HDR-01 | `GET /login` | Login page sends the security headers | All security headers present | HTTP 200 | **Pass** | 329 ms |
| TC-HDR-02 | `GET /api/auth/me` | Logged-in API response (/me) sends security headers and no-store | Headers present, Cache-Control no-store/private | HTTP 200 | **Pass** | 317 ms |
| TC-HDR-03 | `GET /api/reports` | Logged-in report list is not cacheable | Cache-Control no-store/private | HTTP 200 | **Pass** | 351 ms |
| TC-HDR-04 | `GET /api/auth/me` | CORS does not allow any origin | No wildcard or reflected origin | HTTP 200 | **Pass** | 321 ms |

## Security – Integrity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-14 | `POST /api/auth/login` | Login with missing password is rejected | 400 Bad Request | HTTP 400 | **Pass** | 723 ms |
| TC-AUTH-15 | `POST /api/auth/login` | Login with malformed JSON is rejected | 400 Bad Request (not 500) | HTTP 400 | **Pass** | 815 ms |
| TC-AUTH-16 | `POST /api/auth/login` | Login with wrong data types is rejected | 400/401 (not 500) | HTTP 400 | **Pass** | 328 ms |
| TC-AUTH-17 | `POST /api/auth/login` | SQL injection in login email does not log in | 400/401, no token | HTTP 401 | **Pass** | 325 ms |
| TC-AUTH-18 | `POST /api/auth/login` | Script injection in login email is not reflected | 400/401, payload not echoed | HTTP 401 | **Pass** | 516 ms |
| TC-AUTH-19 | `POST /api/auth/login` | Overlong (10,000-char) login email is handled | 400/401 (not 500) | HTTP 400 | **Pass** | 882 ms |
| TC-REP-09 | `GET /api/reports/abc` | Non-numeric report id is rejected cleanly | 400/404 (not 500) | HTTP 400 | **Pass** | 778 ms |
| TC-REP-10 | `GET /api/reports?search=' OR 1=1--` | SQL injection in a query string is treated as text | 200 OK, no extra data | HTTP 200 | **Pass** | 470 ms |

## Security – Authenticity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | `POST /api/auth/login` | Login as Fire Investigator | 200 OK with a JWT and role INVESTIGATOR | HTTP 200 | **Pass** | 1116 ms |
| TC-AUTH-02 | `POST /api/auth/login` | Login as Municipal Chief IIS | 200 OK with a JWT and role MUNICIPAL_CHIEF_IIS | HTTP 200 | **Pass** | 427 ms |
| TC-AUTH-03 | `POST /api/auth/login` | Login as Municipal Fire Marshal | 200 OK with a JWT and role MUNICIPAL_FIRE_MARSHAL | HTTP 200 | **Pass** | 423 ms |
| TC-AUTH-04 | `POST /api/auth/login` | Login as Provincial Chief IIS | 200 OK with a JWT and role PROVINCIAL_CHIEF_IIS | HTTP 200 | **Pass** | 443 ms |
| TC-AUTH-05 | `POST /api/auth/login` | Login as Super Admin (Users/Audit tests only) | 200 OK with a JWT and role SUPER_ADMIN | HTTP 200 | **Pass** | 473 ms |
| TC-AUTH-07 | `GET /api/auth/me` | /me with no token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 862 ms |
| TC-AUTH-08 | `GET /api/auth/me` | /me with a malformed token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 411 ms |
| TC-AUTH-09 | `GET /api/users` | Unsigned (alg:none) token claiming SUPER_ADMIN is rejected | Rejected: 401 (app) or 403 (Vercel firewall) | HTTP 403 | **Pass** | 686 ms |
| TC-AUTH-10 | `GET /api/users` | Token signed with the wrong key claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 789 ms |
| TC-AUTH-11 | `GET /api/auth/me` | Expired token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 781 ms |
| TC-RL-01 | `POST /api/auth/login` | Rate limit: failed login attempt 1 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 925 ms |
| TC-RL-02 | `POST /api/auth/login` | Rate limit: failed login attempt 2 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 785 ms |
| TC-RL-03 | `POST /api/auth/login` | Rate limit: failed login attempt 3 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 795 ms |
| TC-RL-04 | `POST /api/auth/login` | Rate limit: failed login attempt 4 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 316 ms |
| TC-RL-05 | `POST /api/auth/login` | Rate limit: failed login attempt 5 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 784 ms |
| TC-RL-06 | `POST /api/auth/login` | Rate limit: 6th failed attempt is locked out | 429 Too Many Requests with Retry-After | HTTP 429 | **Pass** | 307 ms |
| TC-REP-05 | `GET /api/reports` | Report list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 310 ms |
| TC-DSH-05 | `GET /api/dashboard/analytics` | Analytics without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 309 ms |
| TC-USR-08 | `GET /api/users` | User list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 305 ms |
| TC-OTH-15 | `GET /api/municipalities` | Municipalities list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 307 ms |

## Security – Accountability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-USR-06 | `GET /api/audit-log` | Admin reads the audit log | 200 OK with entries | HTTP 200 | **Pass** | 860 ms |

## Performance Efficiency – Time Behaviour

Every request above was also timed. One row per endpoint; Pass = slowest response under 2000 ms.

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-PERF-01 | `POST /api/auth/login` | Response time over 18 request(s) | < 2000 ms | min 307 / avg 595 / max 1116 ms | **Pass** | 1116 ms (max) |
| TC-PERF-02 | `GET /api/municipalities` | Response time over 2 request(s) | < 2000 ms | min 307 / avg 565 / max 823 ms | **Pass** | 823 ms (max) |
| TC-PERF-03 | `GET /api/auth/me` | Response time over 6 request(s) | < 2000 ms | min 317 / avg 594 / max 873 ms | **Pass** | 873 ms (max) |
| TC-PERF-04 | `GET /api/users` | Response time over 8 request(s) | < 2000 ms | min 305 / avg 485 / max 789 ms | **Pass** | 789 ms (max) |
| TC-PERF-05 | `POST /api/auth/refresh` | Response time over 1 request(s) | < 2000 ms | min 825 / avg 825 / max 825 ms | **Pass** | 825 ms (max) |
| TC-PERF-06 | `GET /api/reports` | Response time over 9 request(s) | < 2000 ms | min 310 / avg 561 / max 851 ms | **Pass** | 851 ms (max) |
| TC-PERF-07 | `GET /api/reports/[id]` | Response time over 3 request(s) | < 2000 ms | min 326 / avg 651 / max 848 ms | **Pass** | 848 ms (max) |
| TC-PERF-08 | `GET /api/dashboard/analytics` | Response time over 5 request(s) | < 2000 ms | min 309 / avg 658 / max 1176 ms | **Pass** | 1176 ms (max) |
| TC-PERF-09 | `GET /api/dashboard/monitoring-board` | Response time over 2 request(s) | < 2000 ms | min 373 / avg 585 / max 796 ms | **Pass** | 796 ms (max) |
| TC-PERF-10 | `GET /api/dashboard/casualty-board` | Response time over 2 request(s) | < 2000 ms | min 338 / avg 343 / max 347 ms | **Pass** | 347 ms (max) |
| TC-PERF-11 | `GET /api/audit-log` | Response time over 2 request(s) | < 2000 ms | min 784 / avg 822 / max 860 ms | **Pass** | 860 ms (max) |
| TC-PERF-12 | `GET /api/incidents` | Response time over 2 request(s) | < 2000 ms | min 355 / avg 654 / max 953 ms | **Pass** | 953 ms (max) |
| TC-PERF-13 | `GET /api/notifications` | Response time over 1 request(s) | < 2000 ms | min 833 / avg 833 / max 833 ms | **Pass** | 833 ms (max) |
| TC-PERF-14 | `GET /api/archive` | Response time over 1 request(s) | < 2000 ms | min 813 / avg 813 / max 813 ms | **Pass** | 813 ms (max) |
| TC-PERF-15 | `GET /api/team` | Response time over 3 request(s) | < 2000 ms | min 340 / avg 665 / max 861 ms | **Pass** | 861 ms (max) |
| TC-PERF-16 | `GET /api/me/duty` | Response time over 2 request(s) | < 2000 ms | min 352 / avg 571 / max 789 ms | **Pass** | 789 ms (max) |
| TC-PERF-17 | `GET /api/directives` | Response time over 2 request(s) | < 2000 ms | min 975 / avg 1000 / max 1025 ms | **Pass** | 1025 ms (max) |
| TC-PERF-18 | `GET /api/report-requests` | Response time over 2 request(s) | < 2000 ms | min 792 / avg 811 / max 829 ms | **Pass** | 829 ms (max) |
| TC-PERF-19 | `GET /api/reports/text-blast` | Response time over 1 request(s) | < 2000 ms | min 333 / avg 333 / max 333 ms | **Pass** | 333 ms (max) |
| TC-PERF-20 | `GET /login` | Response time over 1 request(s) | < 2000 ms | min 329 / avg 329 / max 329 ms | **Pass** | 329 ms (max) |

## Totals

| Characteristic | Passed | Failed | Skipped |
|---|---|---|---|
| Functional Suitability | 21 | 0 | 0 |
| Security – Confidentiality | 23 | 0 | 0 |
| Security – Integrity | 8 | 0 | 0 |
| Security – Authenticity | 20 | 0 | 0 |
| Security – Accountability | 1 | 0 | 0 |
| Performance Efficiency – Time Behaviour | 20 | 0 | 0 |
| **Total** | **93** | **0** | **0** |

**Pass rate: 100.0%** (93 of 93 executed test cases)

## Failed Tests and Likely Causes

None.
