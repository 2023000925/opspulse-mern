# Code0 VS Code Extension Usage Documentation

**Extension:** [Frigga Code0 (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0)  
**Environment:** VS Code with `frigga.code0` powered by GitHub Copilot CLI (`1.0.128`)

This document records the 5 development, review, and verification activities performed using the **Code0** extension inside the `opspulse` workspace.

---

## Activity 1: Application Architecture Understanding
- **Target Files:** `backend/app.js`, `backend/server.js`, `frontend/src/services/api.js`, `backend/jobs/monitorScheduler.js`, `backend/controllers/dashboardController.js`
- **Task Performed:** Asked Code0 to trace how requests flow from the React frontend through Express middleware and controllers to MongoDB and the `node-cron` monitoring scheduler.
- **How Code0 Assisted:** Code0 traced the full lifecycle—explaining how `frontend/src/services/api.js` reads `VITE_API_URL`, attaches the JWT Bearer token, and clears it on `401` responses; how `server.js` connects to MongoDB via `config/db.js` before starting the server and `monitorScheduler.js`; and how `app.js` layers Helmet, CORS, payload limits, input sanitization, and rate limiters before mounting routes. It also clarified how the 15-second `node-cron` scheduler and dashboard API share the same Mongoose models (`Service`, `MonitoringLog`, `Incident`).
- **What I Independently Verified:** Verified route prefixes (`/api/auth`, `/api/services`, `/api/monitoring`, `/api/incidents`, `/api/notifications`, `/api/dashboard`, `/api/users`), JWT Bearer flow, and scheduler startup logs (`[OpsPulse] Connected to MongoDB.`, `[OpsPulse] Automated HTTP monitoring scheduler started.`).
- **Final Outcome:** Confirmed clean separation between API request handling and background HTTP probing over shared MongoDB models.

---

## Activity 2: React Component Development & UI Review
- **Target Files:** `frontend/src/components/DashboardCharts.jsx`, `frontend/src/pages/AdminDashboardPage.jsx`, `frontend/src/index.css`
- **Task Performed:** Asked Code0 to review `DashboardCharts.jsx` and `AdminDashboardPage.jsx` for empty states, loading/error states, and responsive layout behavior.
- **How Code0 Assisted:** Code0 verified that `DashboardCharts.jsx` includes chart-specific empty states (including a zero-count check for `IncidentsBySeverityChart`), `AdminDashboardPage.jsx` shows loading and retryable error views plus table empty states, and CSS grid/table rules handle responsive breakpoints (`1024px` stacking, auto-fitting stat cards, horizontal table scrolling). Code0 also noted two UI test/UX nuances: subsequent refreshes do not show an inline busy indicator on the Refresh button, and `App.test.jsx` does not assert every empty/error state.
- **What I Independently Verified:** Ran `npm test` (`5/5` Vitest tests passing) and `npm run build` (`vite build` succeeded cleanly) in `frontend/`.
- **Final Outcome:** Documented the verified responsive and empty-state behavior along with the refresh UX observation for future polish.

---

## Activity 3: Express API Development & SSRF Security Review
- **Target Files:** `backend/utils/ssrfGuard.js`, `backend/controllers/serviceController.js`
- **Task Performed:** Asked Code0 to audit how OpsPulse prevents Server-Side Request Forgery (SSRF) when users register or probe URLs.
- **How Code0 Assisted:** Code0 confirmed that `serviceController.js` runs `validateTargetUrl()` on service creation and URL edits—restricting protocols to HTTP/HTTPS, blocking embedded credentials and local/internal hostnames, and validating literal IPs and all DNS lookup results against blocked IPv4/IPv6 ranges—and that `safeHttpRequest()` re-validates at probe time, pins the socket to the validated IP to prevent DNS rebinding, and re-validates every HTTP redirect target. Code0 also noted as a hardening point to review additional IPv6 special-use/transition ranges if strict public-Internet-only enforcement is required.
- **What I Independently Verified:** Executed `backend/tests/ssrfGuard.test.js` via Jest (`7/7` tests passing) and tested `POST /api/services` rejecting `http://127.0.0.1:5000/api/health` with HTTP `400 Bad Request`.
- **Final Outcome:** Verified defense-in-depth SSRF validation at both registration time and live probe execution time.

---

## Activity 4: MongoDB Integration & Aggregation Review
- **Target Files:** `backend/models/Service.js`, `backend/models/MonitoringLog.js`, `backend/models/Incident.js`, `backend/controllers/dashboardController.js`
- **Task Performed:** Asked Code0 to review Mongoose schemas and explain how uptime and incident analytics are aggregated from MongoDB.
- **How Code0 Assisted:** Code0 mapped how `Service.js` stores current health/configuration, `Incident.js` tracks severity/status/timestamps, and `MonitoringLog.js` stores historical check records queried by `dashboardController.js` via `$match`, `$group`, and `$dateToString` aggregations. Code0 also flagged a subtle analytics edge case: sorting oldest-first (`$sort: { _id: 1 }`) before `$limit: 24` / `$limit: 14` means longer histories would return the oldest 24 hourly / 14 daily buckets rather than the most recent buckets, and incident trend buckets reflect detection date rather than resolution date.
- **What I Independently Verified:** Verified `Service`, `MonitoringLog`, `Incident`, `Notification`, and `User` schemas, indexes, and live dashboard API responses against MongoDB.
- **Final Outcome:** Confirmed real MongoDB aggregation pipelines power all dashboard metrics and recorded the bucket-ordering edge case for future improvement.

---

## Activity 5: Debugging and Testing Coverage Review
- **Target Files:** `backend/tests/monitoringEngine.test.js`, `backend/tests/api.test.js`, `frontend/src/tests/App.test.jsx`
- **Task Performed:** Asked Code0 to analyze what `monitoringEngine.test.js` and `App.test.jsx` cover and identify remaining test gaps.
- **How Code0 Assisted:** Code0 summarized that `monitoringEngine.test.js` verifies passing checks, timeout failures reaching the incident threshold, duplicate-incident prevention, recovery and re-failure, unexpected HTTP status codes, and overlapping-check locking—while noting that scheduler cron timing and dashboard aggregation queries are not unit-tested there (and SSRF is tested separately in `ssrfGuard.test.js`). For `App.test.jsx`, Code0 noted that landing page, protected redirect, login/registration validation, and admin dashboard rendering are covered, while explicit loading/error/empty-state UI tests and mobile layout tests remain opportunities for expansion.
- **What I Independently Verified:** Ran the full test suites: `backend` (`3` suites, `14/14` Jest + Supertest tests passing) and `frontend` (`1` suite, `5/5` Vitest tests passing).
- **Final Outcome:** Verified end-to-end test coverage and documented exact remaining test expansion opportunities honestly in `docs/TESTING_REPORT.md`.
