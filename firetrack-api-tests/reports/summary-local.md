# FireTrack API Test Results — Local (http://localhost:3000)

Tool: Bruno CLI 4.4.0 · Generated 2026-12-10 15:45 UTC · Time limit per response: 2000 ms

## Functional Suitability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-SETUP-01 | `GET /api/municipalities` | Pick another municipality and a report not owned by the Investigator | 200 OK with 13 municipalities | HTTP 200 | **Pass** | 162 ms |
| TC-SETUP-02 | `POST /api/users` | Super Admin creates a [TEST] Fire Investigator for the workflow | 201 Created | HTTP 201 | **Pass** | 414 ms |
| TC-AUTH-06 | `GET /api/auth/me` | Current user profile (/me) as Fire Investigator | 200 OK with id, role and municipality | HTTP 200 | **Pass** | 34 ms |
| TC-AUTH-12 | `POST /api/auth/refresh` | Refresh issues a new token | 200 OK with a new JWT | HTTP 200 | **Pass** | 36 ms |
| TC-REP-04 | `GET /api/reports` | Provincial Chief IIS lists reports | 200 OK with a reports array | HTTP 200 | **Pass** | 49 ms |
| TC-REP-06 | `GET /api/reports` | Provincial Chief IIS lists reports (finds one the Investigator does not own) | 200 OK | HTTP 200 | **Pass** | 16 ms |
| TC-REP-06B | `GET /api/reports` | Admin lists all reports (fallback when the Provincial list has none) | 200 OK | HTTP 200 | **Pass** | 71 ms |
| TC-REP-08 | `GET /api/reports/999999999` | Unknown report id returns 404 | 404 Not Found | HTTP 404 | **Pass** | 16 ms |
| TC-WF-01 | `POST /api/reports` | Investigator submits a [TEST] Spot report | 201 Created, SUBMITTED to Municipal Chief IIS | HTTP 201 | **Pass** | 159 ms |
| TC-WF-05 | `POST /api/reports/{{wfReportId}}/approve` | Municipal Chief IIS approves | 200, APPROVED and returned to the investigator | HTTP 200 | **Pass** | 80 ms |
| TC-WF-06 | `PATCH /api/reports/{{wfReportId}}` | Investigator forwards to the Municipal Fire Marshal | 200, SUBMITTED to Municipal Fire Marshal | HTTP 200 | **Pass** | 58 ms |
| TC-WF-08 | `POST /api/reports/{{wfReportId}}/approve` | Municipal Fire Marshal approves | 200, APPROVED and returned to the investigator | HTTP 200 | **Pass** | 44 ms |
| TC-WF-09 | `PATCH /api/reports/{{wfReportId}}` | Investigator forwards to the Provincial Chief IIS | 200, SUBMITTED to Provincial Chief IIS | HTTP 200 | **Pass** | 57 ms |
| TC-WF-10 | `POST /api/reports/{{wfReportId}}/approve` | Provincial Chief IIS gives final approval | 200, final APPROVED | HTTP 200 | **Pass** | 53 ms |
| TC-WF-11 | `GET /api/reports/{{wfReportId}}` | Final status is visible to the investigator | 200, status APPROVED | HTTP 200 | **Pass** | 49 ms |
| TC-DSH-02 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 332 ms |
| TC-DSH-03 | `GET /api/dashboard/analytics` | Analytics dashboard as Municipal Fire Marshal | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 82 ms |
| TC-DSH-04 | `GET /api/dashboard/analytics` | Analytics dashboard as Provincial Chief IIS | 200 OK with KPIs and charts | HTTP 200 | **Pass** | 67 ms |
| TC-DSH-07 | `GET /api/dashboard/monitoring-board` | Monitoring board as Provincial Chief IIS | 200 OK, 13 rows and totals | HTTP 200 | **Pass** | 128 ms |
| TC-DSH-09 | `GET /api/dashboard/casualty-board` | Casualty board as Provincial Chief IIS | 200 OK with rows and totals | HTTP 200 | **Pass** | 56 ms |
| TC-USR-01 | `GET /api/users` | Admin lists users | 200 OK, no password hashes | HTTP 200 | **Pass** | 43 ms |
| TC-OTH-02 | `GET /api/incidents` | Provincial Chief IIS lists incidents | 200 OK | HTTP 200 | **Pass** | 31 ms |
| TC-OTH-03 | `GET /api/notifications` | Notifications for the logged-in user | 200 OK | HTTP 200 | **Pass** | 42 ms |
| TC-OTH-04 | `GET /api/archive` | Report archive as Investigator | 200 OK | HTTP 200 | **Pass** | 21 ms |
| TC-OTH-05 | `GET /api/team` | Fire Marshal sees their investigator team | 200 OK | HTTP 200 | **Pass** | 40 ms |
| TC-OTH-08 | `GET /api/me/duty` | Investigator reads own duty status | 200 OK | HTTP 200 | **Pass** | 38 ms |
| TC-OTH-10 | `GET /api/directives` | Fire Marshal reads directives | 200 OK | HTTP 200 | **Pass** | 21 ms |
| TC-OTH-12 | `GET /api/report-requests` | Municipal Chief IIS reads report requests | 200 OK | HTTP 200 | **Pass** | 18 ms |
| TC-OTH-14 | `GET /api/reports/text-blast` | Provincial Chief IIS reads received text blasts | 200 OK | HTTP 200 | **Pass** | 19 ms |
| TC-CLN-01 | `DELETE /api/users/{{testInvId}}` | Delete the [TEST] investigator and all its test reports | 200 Account deleted | HTTP 200 | **Pass** | 239 ms |
| TC-CLN-02 | `GET /api/reports/{{wfReportId}}` | The [TEST] workflow report is gone | 404 Not Found | HTTP 404 | **Pass** | 14 ms |

## Security – Confidentiality

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-13 | `POST /api/auth/login` | Wrong password gets a generic error | 401 with a generic message | HTTP 401 | **Pass** | 15 ms |
| TC-REP-01 | `GET /api/reports` | Investigator lists only their own reports | 200 OK, own reports only | HTTP 200 | **Pass** | 252 ms |
| TC-REP-02 | `GET /api/reports` | Municipal Chief IIS lists only own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 88 ms |
| TC-REP-03 | `GET /api/reports` | Municipal Fire Marshal lists own-municipality reports | 200 OK, own municipality only | HTTP 200 | **Pass** | 21 ms |
| TC-REP-07 | `GET /api/reports/{{otherReportId}}` | Investigator cannot open another user's report | 403 Forbidden | HTTP 403 | **Pass** | 49 ms |
| TC-VAL-12 | `POST /api/users` | Municipal Chief IIS cannot create users | 403 Forbidden | HTTP 403 | **Pass** | 9 ms |
| TC-DSH-01 | `GET /api/dashboard/analytics` | Analytics dashboard as Fire Investigator | 403 Forbidden | HTTP 403 | **Pass** | 17 ms |
| TC-DSH-06 | `GET /api/dashboard/monitoring-board` | Monitoring board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 18 ms |
| TC-DSH-08 | `GET /api/dashboard/casualty-board` | Casualty board as Fire Investigator is forbidden | 403 Forbidden | HTTP 403 | **Pass** | 20 ms |
| TC-USR-02 | `GET /api/users` | Fire Investigator cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 10 ms |
| TC-USR-03 | `GET /api/users` | Municipal Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 10 ms |
| TC-USR-04 | `GET /api/users` | Municipal Fire Marshal cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 11 ms |
| TC-USR-05 | `GET /api/users` | Provincial Chief IIS cannot list users | 403 Forbidden | HTTP 403 | **Pass** | 9 ms |
| TC-USR-07 | `GET /api/audit-log` | Provincial Chief IIS cannot read the audit log | 403 Forbidden | HTTP 403 | **Pass** | 12 ms |
| TC-OTH-01 | `GET /api/incidents` | Investigator lists incidents of own municipality only | 200 OK, own municipality only | HTTP 200 | **Pass** | 83 ms |
| TC-OTH-06 | `GET /api/team` | Investigator cannot open the Marshal's team page | 403 Forbidden | HTTP 403 | **Pass** | 15 ms |
| TC-OTH-07 | `GET /api/team` | Provincial Chief IIS cannot open a municipal team page | 403 Forbidden | HTTP 403 | **Pass** | 9 ms |
| TC-OTH-09 | `GET /api/me/duty` | Municipal Chief IIS has no duty status | 403 Forbidden | HTTP 403 | **Pass** | 15 ms |
| TC-OTH-11 | `GET /api/directives` | Provincial Chief IIS cannot read municipal directives | 403 Forbidden | HTTP 403 | **Pass** | 9 ms |
| TC-OTH-13 | `GET /api/report-requests` | Provincial Chief IIS cannot read municipal report requests | 403 Forbidden | HTTP 403 | **Pass** | 9 ms |
| TC-HDR-01 | `GET /login` | Login page sends the security headers | All security headers present | HTTP 200 | **Pass** | 112 ms |
| TC-HDR-02 | `GET /api/auth/me` | Logged-in API response (/me) sends security headers and no-store | Headers present, Cache-Control no-store/private | HTTP 200 | **Pass** | 8 ms |
| TC-HDR-03 | `GET /api/reports` | Logged-in report list is not cacheable | Cache-Control no-store/private | HTTP 200 | **Pass** | 23 ms |
| TC-HDR-04 | `GET /api/auth/me` | CORS does not allow any origin | No wildcard or reflected origin | HTTP 200 | **Pass** | 10 ms |

## Security – Integrity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-14 | `POST /api/auth/login` | Login with missing password is rejected | 400 Bad Request | HTTP 400 | **Pass** | 12 ms |
| TC-AUTH-15 | `POST /api/auth/login` | Login with malformed JSON is rejected | 400 Bad Request (not 500) | HTTP 500 — failed: returns HTTP 400 or 422; ROBUSTNESS: no 5xx server error | **Fail** | 18 ms |
| TC-AUTH-16 | `POST /api/auth/login` | Login with wrong data types is rejected | 400/401 (not 500) | HTTP 500 — failed: returns HTTP 400 or 401 or 422; ROBUSTNESS: no 5xx server error | **Fail** | 8 ms |
| TC-AUTH-17 | `POST /api/auth/login` | SQL injection in login email does not log in | 400/401, no token | HTTP 401 | **Pass** | 13 ms |
| TC-AUTH-18 | `POST /api/auth/login` | Script injection in login email is not reflected | 400/401, payload not echoed | HTTP 401 | **Pass** | 11 ms |
| TC-AUTH-19 | `POST /api/auth/login` | Overlong (10,000-char) login email is handled | 400/401 (not 500) | HTTP 401 | **Pass** | 56 ms |
| TC-REP-09 | `GET /api/reports/abc` | Non-numeric report id is rejected cleanly | 400/404 (not 500) | HTTP 500 — failed: returns HTTP 400 or 404; ROBUSTNESS: no 5xx server error | **Fail** | 15 ms |
| TC-REP-10 | `GET /api/reports?search=' OR 1=1--` | SQL injection in a query string is treated as text | 200 OK, no extra data | HTTP 200 | **Pass** | 26 ms |
| TC-WF-03 | `POST /api/reports/{{wfReportId}}/approve` | Provincial Chief IIS cannot approve before the municipal reviews | 403 Forbidden | HTTP 403 | **Pass** | 17 ms |
| TC-WF-04 | `POST /api/reports/{{wfReportId}}/approve` | Fire Marshal cannot approve before the Chief IIS | 403 Forbidden | HTTP 403 | **Pass** | 18 ms |
| TC-WF-07 | `POST /api/reports/{{wfReportId}}/approve` | Municipal Chief IIS cannot approve twice | 403 Forbidden | HTTP 403 | **Pass** | 15 ms |
| TC-WF-12 | `PATCH /api/reports/{{wfReportId}}` | Finally approved report can no longer be edited | 400, report locked | HTTP 400 | **Pass** | 13 ms |
| TC-VAL-01 | `POST /api/reports` | Report with missing required fields is rejected | 400 Bad Request | HTTP 400 | **Pass** | 29 ms |
| TC-VAL-02 | `POST /api/reports` | Report with an invalid report type is rejected | 400 Bad Request | HTTP 400 | **Pass** | 18 ms |
| TC-VAL-03 | `POST /api/reports` | Report with a wrong data type (casualties = "abc") is rejected | 400 Bad Request | HTTP 400 | **Pass** | 12 ms |
| TC-VAL-04 | `POST /api/reports` | Report with an invalid date is rejected | 400 Bad Request | HTTP 400 | **Pass** | 11 ms |
| TC-VAL-05 | `POST /api/reports` | Report with a javascript: attachment link is rejected | 400 Bad Request | HTTP 400 | **Pass** | 21 ms |
| TC-VAL-06 | `POST /api/reports` | Investigator cannot file for another municipality | 403 Forbidden | HTTP 403 | **Pass** | 17 ms |
| TC-VAL-07 | `POST /api/reports` | SQL injection in a report text field is rejected | 400/422, not saved | HTTP 201 — failed: returns HTTP 400 or 422; body has an error message and no data | **Fail** | 164 ms |
| TC-VAL-08 | `POST /api/reports` | Script injection in a report text field is rejected | 400/422, not saved | HTTP 201 — failed: returns HTTP 400 or 422; body has an error message and no data | **Fail** | 100 ms |
| TC-VAL-09 | `POST /api/reports` | Overlong (100,000-char) report text is rejected | 400/413/422, not saved | HTTP 201 — failed: returns HTTP 400 or 413 or 422; body has an error message and no data | **Fail** | 231 ms |
| TC-VAL-10 | `POST /api/users` | Create user with a short password is rejected | 400 Bad Request | HTTP 400 | **Pass** | 11 ms |
| TC-VAL-11 | `POST /api/users` | Create user with an invalid role is rejected | 400 Bad Request | HTTP 400 | **Pass** | 11 ms |

## Security – Authenticity

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | `POST /api/auth/login` | Login as Fire Investigator | 200 OK with a JWT and role INVESTIGATOR | HTTP 200 | **Pass** | 1861 ms |
| TC-AUTH-02 | `POST /api/auth/login` | Login as Municipal Chief IIS | 200 OK with a JWT and role MUNICIPAL_CHIEF_IIS | HTTP 200 | **Pass** | 141 ms |
| TC-AUTH-03 | `POST /api/auth/login` | Login as Municipal Fire Marshal | 200 OK with a JWT and role MUNICIPAL_FIRE_MARSHAL | HTTP 200 | **Pass** | 149 ms |
| TC-AUTH-04 | `POST /api/auth/login` | Login as Provincial Chief IIS | 200 OK with a JWT and role PROVINCIAL_CHIEF_IIS | HTTP 200 | **Pass** | 138 ms |
| TC-AUTH-05 | `POST /api/auth/login` | Login as Super Admin (Users/Audit tests only) | 200 OK with a JWT and role SUPER_ADMIN | HTTP 200 | **Pass** | 160 ms |
| TC-SETUP-03 | `POST /api/auth/login` | Login as the [TEST] Fire Investigator | 200 OK with a JWT | HTTP 200 | **Pass** | 136 ms |
| TC-AUTH-07 | `GET /api/auth/me` | /me with no token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 115 ms |
| TC-AUTH-08 | `GET /api/auth/me` | /me with a malformed token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 19 ms |
| TC-AUTH-09 | `GET /api/users` | Unsigned (alg:none) token claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 15 ms |
| TC-AUTH-10 | `GET /api/users` | Token signed with the wrong key claiming SUPER_ADMIN is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 13 ms |
| TC-AUTH-11 | `GET /api/auth/me` | Expired token is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 15 ms |
| TC-RL-01 | `POST /api/auth/login` | Rate limit: failed login attempt 1 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 13 ms |
| TC-RL-02 | `POST /api/auth/login` | Rate limit: failed login attempt 2 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 17 ms |
| TC-RL-03 | `POST /api/auth/login` | Rate limit: failed login attempt 3 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 16 ms |
| TC-RL-04 | `POST /api/auth/login` | Rate limit: failed login attempt 4 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 14 ms |
| TC-RL-05 | `POST /api/auth/login` | Rate limit: failed login attempt 5 of 5 | 401 Unauthorized | HTTP 401 | **Pass** | 11 ms |
| TC-RL-06 | `POST /api/auth/login` | Rate limit: 6th failed attempt is locked out | 429 Too Many Requests with Retry-After | HTTP 429 | **Pass** | 14 ms |
| TC-REP-05 | `GET /api/reports` | Report list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 9 ms |
| TC-WF-02 | `POST /api/reports/{{wfReportId}}/approve` | Investigator cannot approve their own report | 403 Forbidden | HTTP 403 | **Pass** | 17 ms |
| TC-DSH-05 | `GET /api/dashboard/analytics` | Analytics without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 7 ms |
| TC-USR-08 | `GET /api/users` | User list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 11 ms |
| TC-OTH-15 | `GET /api/municipalities` | Municipalities list without login is rejected | 401 Unauthorized | HTTP 401 | **Pass** | 5 ms |
| TC-CLN-03 | `POST /api/auth/login` | The deleted [TEST] account can no longer log in | 401 Unauthorized | HTTP 401 | **Pass** | 28 ms |

## Security – Accountability

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-WF-13 | `GET /api/audit-log?reportId={{wfReportId}}` | Audit log records every approval of the report | 200, 3 approval entries | HTTP 200 | **Pass** | 134 ms |
| TC-USR-06 | `GET /api/audit-log` | Admin reads the audit log | 200 OK with entries | HTTP 200 | **Pass** | 41 ms |

## Performance Efficiency – Time Behaviour

Every request above was also timed. One row per endpoint; Pass = slowest response under 2000 ms.

| Test Case ID | Endpoint | Test Description | Expected Result | Actual Result | Status | Response Time |
|---|---|---|---|---|---|---|
| TC-PERF-01 | `POST /api/auth/login` | Response time over 20 request(s) | < 2000 ms | min 8 / avg 142 / max 1861 ms | **Pass** | 1861 ms (max) |
| TC-PERF-02 | `GET /api/municipalities` | Response time over 2 request(s) | < 2000 ms | min 5 / avg 84 / max 162 ms | **Pass** | 162 ms (max) |
| TC-PERF-03 | `POST /api/users` | Response time over 4 request(s) | < 2000 ms | min 9 / avg 111 / max 414 ms | **Pass** | 414 ms (max) |
| TC-PERF-04 | `GET /api/auth/me` | Response time over 6 request(s) | < 2000 ms | min 8 / avg 34 / max 115 ms | **Pass** | 115 ms (max) |
| TC-PERF-05 | `GET /api/users` | Response time over 8 request(s) | < 2000 ms | min 9 / avg 15 / max 43 ms | **Pass** | 43 ms (max) |
| TC-PERF-06 | `POST /api/auth/refresh` | Response time over 1 request(s) | < 2000 ms | min 36 / avg 36 / max 36 ms | **Pass** | 36 ms (max) |
| TC-PERF-07 | `GET /api/reports` | Response time over 9 request(s) | < 2000 ms | min 9 / avg 62 / max 252 ms | **Pass** | 252 ms (max) |
| TC-PERF-08 | `GET /api/reports/[id]` | Response time over 5 request(s) | < 2000 ms | min 14 / avg 29 / max 49 ms | **Pass** | 49 ms (max) |
| TC-PERF-09 | `POST /api/reports` | Response time over 10 request(s) | < 2000 ms | min 11 / avg 76 / max 231 ms | **Pass** | 231 ms (max) |
| TC-PERF-10 | `POST /api/reports/[id]/approve` | Response time over 7 request(s) | < 2000 ms | min 15 / avg 35 / max 80 ms | **Pass** | 80 ms (max) |
| TC-PERF-11 | `PATCH /api/reports/[id]` | Response time over 3 request(s) | < 2000 ms | min 13 / avg 43 / max 58 ms | **Pass** | 58 ms (max) |
| TC-PERF-12 | `GET /api/audit-log` | Response time over 3 request(s) | < 2000 ms | min 12 / avg 62 / max 134 ms | **Pass** | 134 ms (max) |
| TC-PERF-13 | `GET /api/dashboard/analytics` | Response time over 5 request(s) | < 2000 ms | min 7 / avg 101 / max 332 ms | **Pass** | 332 ms (max) |
| TC-PERF-14 | `GET /api/dashboard/monitoring-board` | Response time over 2 request(s) | < 2000 ms | min 18 / avg 73 / max 128 ms | **Pass** | 128 ms (max) |
| TC-PERF-15 | `GET /api/dashboard/casualty-board` | Response time over 2 request(s) | < 2000 ms | min 20 / avg 38 / max 56 ms | **Pass** | 56 ms (max) |
| TC-PERF-16 | `GET /api/incidents` | Response time over 2 request(s) | < 2000 ms | min 31 / avg 57 / max 83 ms | **Pass** | 83 ms (max) |
| TC-PERF-17 | `GET /api/notifications` | Response time over 1 request(s) | < 2000 ms | min 42 / avg 42 / max 42 ms | **Pass** | 42 ms (max) |
| TC-PERF-18 | `GET /api/archive` | Response time over 1 request(s) | < 2000 ms | min 21 / avg 21 / max 21 ms | **Pass** | 21 ms (max) |
| TC-PERF-19 | `GET /api/team` | Response time over 3 request(s) | < 2000 ms | min 9 / avg 21 / max 40 ms | **Pass** | 40 ms (max) |
| TC-PERF-20 | `GET /api/me/duty` | Response time over 2 request(s) | < 2000 ms | min 15 / avg 27 / max 38 ms | **Pass** | 38 ms (max) |
| TC-PERF-21 | `GET /api/directives` | Response time over 2 request(s) | < 2000 ms | min 9 / avg 15 / max 21 ms | **Pass** | 21 ms (max) |
| TC-PERF-22 | `GET /api/report-requests` | Response time over 2 request(s) | < 2000 ms | min 9 / avg 14 / max 18 ms | **Pass** | 18 ms (max) |
| TC-PERF-23 | `GET /api/reports/text-blast` | Response time over 1 request(s) | < 2000 ms | min 19 / avg 19 / max 19 ms | **Pass** | 19 ms (max) |
| TC-PERF-24 | `GET /login` | Response time over 1 request(s) | < 2000 ms | min 112 / avg 112 / max 112 ms | **Pass** | 112 ms (max) |
| TC-PERF-25 | `DELETE /api/users/[id]` | Response time over 1 request(s) | < 2000 ms | min 239 / avg 239 / max 239 ms | **Pass** | 239 ms (max) |

## Totals

| Characteristic | Passed | Failed | Skipped |
|---|---|---|---|
| Functional Suitability | 31 | 0 | 0 |
| Security – Confidentiality | 24 | 0 | 0 |
| Security – Integrity | 17 | 6 | 0 |
| Security – Authenticity | 23 | 0 | 0 |
| Security – Accountability | 2 | 0 | 0 |
| Performance Efficiency – Time Behaviour | 25 | 0 | 0 |
| **Total** | **122** | **6** | **0** |

**Pass rate: 95.3%** (122 of 128 executed test cases)

## Failed Tests and Likely Causes

- **TC-AUTH-15** `POST /api/auth/login` — Login with malformed JSON is rejected. Expected 400 Bad Request (not 500); got HTTP 500 — failed: returns HTTP 400 or 422; ROBUSTNESS: no 5xx server error.
  *Likely cause:* auth/login/route.js calls request.json() inside a try/catch whose catch always answers 500, so a body that is not valid JSON is reported as a server error instead of 400.
- **TC-AUTH-16** `POST /api/auth/login` — Login with wrong data types is rejected. Expected 400/401 (not 500); got HTTP 500 — failed: returns HTTP 400 or 401 or 422; ROBUSTNESS: no 5xx server error.
  *Likely cause:* auth/login/route.js calls email.toLowerCase() without checking that email is a string; a number throws, and the catch answers 500.
- **TC-REP-09** `GET /api/reports/abc` — Non-numeric report id is rejected cleanly. Expected 400/404 (not 500); got HTTP 500 — failed: returns HTTP 400 or 404; ROBUSTNESS: no 5xx server error.
  *Likely cause:* reports/[id]/route.js passes parseInt(params.id) to Prisma without checking for NaN; Prisma throws on NaN and the catch answers 500.
- **TC-VAL-07** `POST /api/reports` — SQL injection in a report text field is rejected. Expected 400/422, not saved; got HTTP 201 — failed: returns HTTP 400 or 422; body has an error message and no data.
  *Likely cause:* POST /api/reports does not validate the content of free-text fields, so the SQL text is stored as plain data. Prisma uses parameterised queries, so it is not executed (the reports table was intact afterwards), but the test criterion is rejection.
- **TC-VAL-08** `POST /api/reports` — Script injection in a report text field is rejected. Expected 400/422, not saved; got HTTP 201 — failed: returns HTTP 400 or 422; body has an error message and no data.
  *Likely cause:* POST /api/reports does not reject HTML/script in free-text fields; the text is stored as-is. React escapes it when displayed, so it does not run in the app, but the test criterion is rejection.
- **TC-VAL-09** `POST /api/reports` — Overlong (100,000-char) report text is rejected. Expected 400/413/422, not saved; got HTTP 201 — failed: returns HTTP 400 or 413 or 422; body has an error message and no data.
  *Likely cause:* POST /api/reports has no maximum length on report text fields, so a 100,000-character description is accepted and stored.
