# FireTrack API Test Results — Production (https://bfp-gamma.vercel.app, read-only)

Tool: Bruno CLI 4.4.0 · Generated 2026-12-10 15:45 UTC · Time limit per response: 2000 ms

## Functional Suitability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-SETUP-01 | `GET /api/municipalities` | Pick another municipality and a report not owned by the Investigator | 200 OK with 13 municipalities | HTTP 200 | **Pass** | 1171 ms |
| TC-AUTH-06 | `GET /api/auth/me` | Current user profile (/me) as Fire Investigator | 200 OK with id, role and municipality | HTTP 200 | **Pass** | 611 ms |
| TC-AUTH-12 | `POST /api/auth/refresh` | Refresh issues a new token | 200 OK with a new JWT | HTTP 200 | **Pass** | 1047 ms |
| TC-REP-04 | `GET /api/reports` | Provincial Chief IIS lists reports | 200 OK with a reports array | HTTP 200 | **Pass** | 1501 ms |
| TC-REP-06 | `GET /api/reports` | Provincial Chief IIS lists reports (finds one the Investigator does not own) | 200 OK | HTTP 200 | **Pass** | 1757 ms |
| TC-REP-06B | `GET /api/reports` | Admin lists all reports (fallback when the Provincial list has none) | 200 OK | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-REP-08 | `GET /api/reports/999999999` | Unknown report id returns 404 | 404 Not Found | HTTP 404 | **Pass** | 902 ms |
| TC-DSH-02 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 5252 ms |
| TC-DSH-03 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Fire Marshal | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 3006 ms |
| TC-DSH-04 | `GET /api/dashboard/analytics` | Analytics dashboard as Provincial Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 3414 ms |
| TC-DSH-07 | `GET /api/dashboard/monitoring-board` | Monitoring board as Provincial Chief IIS | 200 OK, 13 rows and totals | HTTP 200 | **Pass** | 2224 ms |
| TC-DSH-09 | `GET /api/dashboard/casualty-board` | Casualty board as Provincial Chief IIS | 200 OK with rows and totals | HTTP 200 | **Pass** | 1480 ms |
| TC-USR-01 | `GET /api/users` | Admin lists users | 200 OK, no password hashes | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-OTH-02 | `GET /api/incidents` | Provincial Chief IIS lists incidents | 200 OK | HTTP 200 | **Pass** | 2112 ms |
| TC-OTH-03 | `GET /api/notifications` | Notifications for the logged-in user | 200 OK | HTTP 200 | **Pass** | 1367 ms |
| TC-OTH-04 | `GET /api/archive` | Report archive as Investigator | 200 OK | HTTP 200 | **Pass** | 1201 ms |
| TC-OTH-05 | `GET /api/team` | Fire Marshal sees their investigator team | 200 OK | HTTP 200 | **Pass** | 2073 ms |
| TC-OTH-08 | `GET /api/me/duty` | Investigator reads own duty status | 200 OK | HTTP 200 | **Pass** | 1614 ms |
| TC-OTH-10 | `GET /api/directives` | Fire Marshal reads directives | 200 OK | HTTP 200 | **Pass** | 1617 ms |
| TC-OTH-12 | `GET /api/report-requests` | Municipal Chief IIS reads report requests | 200 OK | HTTP 200 | **Pass** | 2187 ms |
| TC-OTH-14 | `GET /api/reports/text-blast` | Provincial Chief IIS reads received text blasts | 200 OK | HTTP 200 | **Pass** | 1171 ms |

## Security – Confidentiality

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-13 | `POST /api/auth/login` | Wrong password gets a generic error | 401 with a generic message | HTTP 401 | **Pass** | 873 ms |
| TC-REP-01 | `GET /api/reports` | Investigator lists only their own reports | 200 OK, own reports only | HTTP 200 | **Pass** | 3236 ms |
| TC-REP-02 | `GET /api/reports` | Municipal Chief IIS lists only own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 1788 ms |
| TC-REP-03 | `GET /api/reports` | Municipal Fire Marshal lists own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 1472 ms |
| TC-REP-07 | `GET /api/reports/{{otherReportId}}` | Investigator cannot open another user's report | 403 Forbidden | HTTP 403 | **Pass** | 1935 ms |
| TC-DSH-01 | `GET /api/dashboard/analytics` | Analytics dashboard as Fire Investigator | 403 Forbidden | HTTP 403 | **Pass** | 899 ms |
| TC-DSH-06 | `GET /api/dashboard/monitoring-board` | Monitoring board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 884 ms |
| TC-DSH-08 | `GET /api/dashboard/casualty-board` | Casualty board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 598 ms |
| TC-USR-02 | `GET /api/users` | Fire Investigator cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 773 ms |
| TC-USR-03 | `GET /api/users` | Municipal Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 607 ms |
| TC-USR-04 | `GET /api/users` | Municipal Fire Marshal cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 621 ms |
| TC-USR-05 | `GET /api/users` | Provincial Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 601 ms |
| TC-USR-07 | `GET /api/audit-log` | Provincial Chief IIS cannot read the audit log | 403 Forbidden | HTTP 403 | **Pass** | 750 ms |
| TC-OTH-01 | `GET /api/incidents` | Investigator lists incidents of own municipality only | 200 OK, own municipality only | HTTP 200 | **Pass** | 1767 ms |
| TC-OTH-06 | `GET /api/team` | Investigator cannot open the Marshal's team page | 403 Forbidden | HTTP 403 | **Pass** | 882 ms |
| TC-OTH-07 | `GET /api/team` | Provincial Chief IIS cannot open a municipal team page | 403 Forbidden | HTTP 403 | **Pass** | 615 ms |
| TC-OTH-09 | `GET /api/me/duty` | Municipal Chief IIS has no duty status | 403 Forbidden | HTTP 403 | **Pass** | 595 ms |
| TC-OTH-11 | `GET /api/directives` | Provincial Chief IIS cannot read municipal directives | 403 Forbidden | HTTP 403 | **Pass** | 894 ms |
| TC-OTH-13 | `GET /api/report-requests` | Provincial Chief IIS cannot read municipal report requests | 403 Forbidden | HTTP 403 | **Pass** | 880 ms |
| TC-HDR-01 | `GET /login` | Login page sends the security headers | All security headers present | HTTP 200 | **Pass** | 499 ms |
| TC-HDR-02 | `GET /api/auth/me` | Logged-in API response (/me) sends security headers and no-store | Headers present, Cache-Control no-store/private | HTTP 200 | **Pass** | 636 ms |
| TC-HDR-03 | `GET /api/reports` | Logged-in report list is not cacheable | Cache-Control no-store/private | HTTP 200 | **Pass** | 1903 ms |
| TC-HDR-04 | `GET /api/auth/me` | CORS does not allow any origin | No wildcard or reflected origin | HTTP 200 | **Pass** | 886 ms |

## Security – Integrity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-14 | `POST /api/auth/login` | Login with missing password is rejected | 400 Bad Request | HTTP 400 | **Pass** | 726 ms |
| TC-AUTH-15 | `POST /api/auth/login` | Login with malformed JSON is rejected | 400 Bad Request (not 500) | HTTP 500 — failed: returns HTTP 400 or 422; ROBUSTNESS: no 5xx server error | **Fail** | 741 ms |
| TC-AUTH-16 | `POST /api/auth/login` | Login with wrong data types is rejected | 400/401 (not 500) | HTTP 500 — failed: returns HTTP 400 or 401 or 422; ROBUSTNESS: no 5xx server error | **Fail** | 728 ms |
| TC-AUTH-17 | `POST /api/auth/login` | SQL injection in login email does not log in | 400/401, no token | HTTP 401 | **Pass** | 634 ms |
| TC-AUTH-18 | `POST /api/auth/login` | Script injection in login email is not reflected | 400/401, payload not echoed | HTTP 401 | **Pass** | 602 ms |
| TC-AUTH-19 | `POST /api/auth/login` | Overlong (10,000-char) login email is handled | 400/401 (not 500) | HTTP 401 | **Pass** | 832 ms |
| TC-REP-09 | `GET /api/reports/abc` | Non-numeric report id is rejected cleanly | 400/404 (not 500) | HTTP 500 — failed: returns HTTP 400 or 404; ROBUSTNESS: no 5xx server error | **Fail** | 592 ms |
| TC-REP-10 | `GET /api/reports?search=' OR 1=1--` | SQL injection in a query string is treated as text | 200 OK, no extra data | HTTP 200 | **Pass** | 2177 ms |

## Security – Authenticity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | `POST /api/auth/login` | Login as Fire Investigator | 200 OK with a JWT and role INVESTIGATOR | HTTP 200 | **Pass** | 1098 ms |
| TC-AUTH-02 | `POST /api/auth/login` | Login as Municipal Chief IIS | 200 OK with a JWT and role MUNICIPAL_CHIEF_IIS | HTTP 200 | **Pass** | 1216 ms |
| TC-AUTH-03 | `POST /api/auth/login` | Login as Municipal Fire Marshal | 200 OK with a JWT and role MUNICIPAL_FIRE_MARSHAL | HTTP 200 | **Pass** | 1114 ms |
| TC-AUTH-04 | `POST /api/auth/login` | Login as Provincial Chief IIS | 200 OK with a JWT and role PROVINCIAL_CHIEF_IIS | HTTP 200 | **Pass** | 1002 ms |
| TC-AUTH-05 | `POST /api/auth/login` | Login as Super Admin (Users/Audit tests only) | 200 OK with a JWT and role SUPER_ADMIN | Not run (prerequisite missing) | **Skipped** | 0 ms |
| TC-AUTH-07 | `GET /api/auth/me` | /me with no token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 467 ms |
| TC-AUTH-08 | `GET /api/auth/me` | /me with a malformed token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 461 ms |
| TC-AUTH-09 | `GET /api/users` | Unsigned (alg:none) token claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 403 — failed: returns HTTP 401 | **Fail** | 708 ms |
| TC-AUTH-10 | `GET /api/users` | Token signed with the wrong key claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 751 ms |
| TC-AUTH-11 | `GET /api/auth/me` | Expired token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 458 ms |
| TC-RL-01 | `POST /api/auth/login` | Rate limit: failed login attempt 1 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 619 ms |
| TC-RL-02 | `POST /api/auth/login` | Rate limit: failed login attempt 2 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 631 ms |
| TC-RL-03 | `POST /api/auth/login` | Rate limit: failed login attempt 3 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 868 ms |
| TC-RL-04 | `POST /api/auth/login` | Rate limit: failed login attempt 4 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 598 ms |
| TC-RL-05 | `POST /api/auth/login` | Rate limit: failed login attempt 5 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 874 ms |
| TC-RL-06 | `POST /api/auth/login` | Rate limit: 6th failed attempt is locked out | 429 Too Many Requests with Retry-After | HTTP 429 | **Pass** | 752 ms |
| TC-REP-05 | `GET /api/reports` | Report list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 492 ms |
| TC-DSH-05 | `GET /api/dashboard/analytics` | Analytics without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 457 ms |
| TC-USR-08 | `GET /api/users` | User list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 453 ms |
| TC-OTH-15 | `GET /api/municipalities` | Municipalities list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 727 ms |

## Security – Accountability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-USR-06 | `GET /api/audit-log` | Admin reads the audit log | 200 OK with entries | Not run (prerequisite missing) | **Skipped** | 0 ms |

## Performance Efficiency – Time Behaviour

Every request above was also timed. One row per endpoint; Pass = slowest response under 2000 ms.

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-PERF-01 | `POST /api/auth/login` | Response time over 17 request(s) | < 2000 ms | min 598 / avg 818 / max 1216 ms | **Pass** | 1216 ms (max) |
| TC-PERF-02 | `GET /api/municipalities` | Response time over 2 request(s) | < 2000 ms | min 727 / avg 949 / max 1171 ms | **Pass** | 1171 ms (max) |
| TC-PERF-03 | `GET /api/auth/me` | Response time over 6 request(s) | < 2000 ms | min 458 / avg 587 / max 886 ms | **Pass** | 886 ms (max) |
| TC-PERF-04 | `GET /api/users` | Response time over 7 request(s) | < 2000 ms | min 453 / avg 645 / max 773 ms | **Pass** | 773 ms (max) |
| TC-PERF-05 | `POST /api/auth/refresh` | Response time over 1 request(s) | < 2000 ms | min 1047 / avg 1047 / max 1047 ms | **Pass** | 1047 ms (max) |
| TC-PERF-06 | `GET /api/reports` | Response time over 8 request(s) | < 2000 ms | min 492 / avg 1791 / max 3236 ms | **Fail** | 3236 ms (max) |
| TC-PERF-07 | `GET /api/reports/[id]` | Response time over 3 request(s) | < 2000 ms | min 592 / avg 1143 / max 1935 ms | **Pass** | 1935 ms (max) |
| TC-PERF-08 | `GET /api/dashboard/analytics` | Response time over 5 request(s) | < 2000 ms | min 457 / avg 2606 / max 5252 ms | **Fail** | 5252 ms (max) |
| TC-PERF-09 | `GET /api/dashboard/monitoring-board` | Response time over 2 request(s) | < 2000 ms | min 884 / avg 1554 / max 2224 ms | **Fail** | 2224 ms (max) |
| TC-PERF-10 | `GET /api/dashboard/casualty-board` | Response time over 2 request(s) | < 2000 ms | min 598 / avg 1039 / max 1480 ms | **Pass** | 1480 ms (max) |
| TC-PERF-11 | `GET /api/audit-log` | Response time over 1 request(s) | < 2000 ms | min 750 / avg 750 / max 750 ms | **Pass** | 750 ms (max) |
| TC-PERF-12 | `GET /api/incidents` | Response time over 2 request(s) | < 2000 ms | min 1767 / avg 1940 / max 2112 ms | **Fail** | 2112 ms (max) |
| TC-PERF-13 | `GET /api/notifications` | Response time over 1 request(s) | < 2000 ms | min 1367 / avg 1367 / max 1367 ms | **Pass** | 1367 ms (max) |
| TC-PERF-14 | `GET /api/archive` | Response time over 1 request(s) | < 2000 ms | min 1201 / avg 1201 / max 1201 ms | **Pass** | 1201 ms (max) |
| TC-PERF-15 | `GET /api/team` | Response time over 3 request(s) | < 2000 ms | min 615 / avg 1190 / max 2073 ms | **Fail** | 2073 ms (max) |
| TC-PERF-16 | `GET /api/me/duty` | Response time over 2 request(s) | < 2000 ms | min 595 / avg 1105 / max 1614 ms | **Pass** | 1614 ms (max) |
| TC-PERF-17 | `GET /api/directives` | Response time over 2 request(s) | < 2000 ms | min 894 / avg 1256 / max 1617 ms | **Pass** | 1617 ms (max) |
| TC-PERF-18 | `GET /api/report-requests` | Response time over 2 request(s) | < 2000 ms | min 880 / avg 1534 / max 2187 ms | **Fail** | 2187 ms (max) |
| TC-PERF-19 | `GET /api/reports/text-blast` | Response time over 1 request(s) | < 2000 ms | min 1171 / avg 1171 / max 1171 ms | **Pass** | 1171 ms (max) |
| TC-PERF-20 | `GET /login` | Response time over 1 request(s) | < 2000 ms | min 499 / avg 499 / max 499 ms | **Pass** | 499 ms (max) |

## Totals

| Characteristic | Passed | Failed | Skipped |
|---|---|---|---|
| Functional Suitability | 19 | 0 | 2 |
| Security – Confidentiality | 23 | 0 | 0 |
| Security – Integrity | 5 | 3 | 0 |
| Security – Authenticity | 18 | 1 | 1 |
| Security – Accountability | 0 | 0 | 1 |
| Performance Efficiency – Time Behaviour | 14 | 6 | 0 |
| **Total** | **79** | **10** | **4** |

**Pass rate: 88.8%** (79 of 89 executed test cases)

## Failed Tests and Likely Causes

- **TC-AUTH-09** `GET /api/users` — Unsigned (alg:none) token claiming SUPER_ADMIN is rejected. Expected 401 Unauthorized; got HTTP 403 — failed: returns HTTP 401.
  *Likely cause:* On production the request never reached the app: Vercel's firewall recognised the unsigned (alg:none) token and denied it with 403 (x-vercel-mitigated: deny). The token was rejected, but by the platform rather than the app; locally the app itself returns 401.
- **TC-AUTH-15** `POST /api/auth/login` — Login with malformed JSON is rejected. Expected 400 Bad Request (not 500); got HTTP 500 — failed: returns HTTP 400 or 422; ROBUSTNESS: no 5xx server error.
  *Likely cause:* auth/login/route.js calls request.json() inside a try/catch whose catch always answers 500, so a body that is not valid JSON is reported as a server error instead of 400.
- **TC-AUTH-16** `POST /api/auth/login` — Login with wrong data types is rejected. Expected 400/401 (not 500); got HTTP 500 — failed: returns HTTP 400 or 401 or 422; ROBUSTNESS: no 5xx server error.
  *Likely cause:* auth/login/route.js calls email.toLowerCase() without checking that email is a string; a number throws, and the catch answers 500.
- **TC-REP-09** `GET /api/reports/abc` — Non-numeric report id is rejected cleanly. Expected 400/404 (not 500); got HTTP 500 — failed: returns HTTP 400 or 404; ROBUSTNESS: no 5xx server error.
  *Likely cause:* reports/[id]/route.js passes parseInt(params.id) to Prisma without checking for NaN; Prisma throws on NaN and the catch answers 500.
- **TC-PERF-06** `GET /api/reports` — slowest response 3236 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
- **TC-PERF-08** `GET /api/dashboard/analytics` — slowest response 5252 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
- **TC-PERF-09** `GET /api/dashboard/monitoring-board` — slowest response 2224 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
- **TC-PERF-12** `GET /api/incidents` — slowest response 2112 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
- **TC-PERF-15** `GET /api/team` — slowest response 2073 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
- **TC-PERF-18** `GET /api/report-requests` — slowest response 2187 ms (limit 2000 ms).
  *Likely cause:* Production runs as Vercel serverless functions: cold starts and database round trips between the Vercel region and the Supabase database add latency. The same endpoints stay well under the limit when run locally (see the local summary).
