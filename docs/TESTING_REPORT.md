# OpsPulse Testing & QA Verification Report

## 1. Automated Backend Tests (Jest + Supertest + MongoMemoryServer)

Executed command:
```bash
cd backend
npm test
```

**Observed Result:** **3 test suites passed, 14/14 tests passed** (exit code 0).

| Suite | Coverage Verified | Result |
| --- | --- | --- |
| `tests/ssrfGuard.test.js` (7 tests) | Protocol restriction, embedded credentials rejection, localhost/internal/metadata blocking, IPv4 & IPv6 private/mapped range detection, DNS resolution to private IP blocking, redirect re-validation to `127.0.0.1`, Node 24 `{ all: true }` pinned lookup signature | **PASS (7/7)** |
| `tests/monitoringEngine.test.js` (3 tests) | Live check logging & latency measurement, timeout detection, consecutive failure threshold, duplicate open incident prevention, automatic recovery resolution, new incident after resolved re-failure, unexpected HTTP status detection, overlapping check lock | **PASS (3/3)** |
| `tests/api.test.js` (4 tests) | User registration & role-escalation prevention, login & JWT `/me`, role permission enforcement (`403` for normal users on admin routes), service CRUD + SSRF API rejection + `MAX_SERVICES_PER_USER` limit + ownership isolation, incident assignment/resolution + notification read isolation | **PASS (4/4)** |

---

## 2. Automated Frontend Tests & Build (Vitest + React Testing Library + Vite)

Executed commands:
```bash
cd frontend
npm test
npm run build
```

**Observed Result:**
- **Vitest:** **1 test file passed, 5/5 tests passed** (exit code 0).
  - Public landing page rendering (hero, capabilities, incident lifecycle, auth CTAs).
  - Unauthenticated redirect from `/dashboard` to `/login`.
  - Login form validation & user login flow rendering MongoDB dashboard data.
  - Registration password mismatch validation.
  - Admin Dashboard rendering for authenticated `admin` user.
- **Vite Production Build (`npm run build`):** Succeeded in `5.91s`, emitting `dist/index.html`, `dist/assets/index-*.css`, and `dist/assets/index-*.js` with zero errors.

---

## 3. Live Full-Stack Integration & Browser QA

### Environment Used for Live Verification
- **Database:** Local MongoDB `7.0.24` instance running on `127.0.0.1:27017` (launched via `mongodb-memory-server` because the host machine did not have an active `mongod` Windows service).
- **Seed Script:** `npm run seed` created `admin@opspulse.local`, sample users (`aarav@opspulse.local`, `maya@opspulse.local`), 4 sample services, and clearly labeled `[Demonstration Data]` logs and incidents.
- **Backend & Frontend:** Express server on `http://localhost:5000` (`[OpsPulse] Connected to MongoDB`, `[OpsPulse] Automated HTTP monitoring scheduler started`) and Vite dev server on `http://localhost:5174`.

### Live Browser QA Findings & Fixes Applied
1. **Landing Page, Login, User Dashboard, Monitoring History, Notifications, Admin Dashboard, Incident Details:** All rendered cleanly with HTTP 200 responses and **zero browser console errors or uncaught page errors**.
2. **SSRF API Check in Browser (`/services/new`):** Submitting `http://127.0.0.1:5000/api/health` returned HTTP `400 Bad Request` (`"Monitoring loopback, private, or reserved IP addresses is forbidden."`) and displayed the inline error alert.
3. **Bug Found & Fixed #1 — Node.js 24 `lookup` Signature in `ssrfGuard.js`:**
   - *Symptom observed during initial browser run:* Clicking `Run Check Now` on `https://example.com` logged `Invalid IP address: undefined` because Node 24's `autoSelectFamily` calls `lookup(host, { all: true }, cb)` expecting an array `[{ address, family }]`.
   - *Fix:* Added `buildPinnedLookup` in `backend/utils/ssrfGuard.js` supporting both `{ all: true }` and single-address callbacks, added a unit test in `ssrfGuard.test.js`, restarted the backend, and verified `safeHttpRequest('https://example.com')` returned `LIVE_CHECK_OK: 200 https://example.com`.
4. **Bug Found & Fixed #2 — Mobile Topbar Wrapping (`390x844`):**
   - *Symptom observed during initial browser run:* On `390px` mobile width, the fixed `64px` topbar subtitle wrapped and overlapped the page heading below.
   - *Fix:* Updated `DashboardLayout.jsx` and `index.css` to use `min-height: 64px`, show a concise `OpsPulse` mobile title, and hide the long subtitle and button text at `<= 768px`.

### Remaining Limitations / Honest Notes
- Local testing initially used `mongodb-memory-server` before production deployment; full production verification against **MongoDB Atlas** was then completed in Section 4 below.

---

## 4. Live Production Deployment QA (Vercel + Render + MongoDB Atlas)

- **Frontend URL:** `https://opspulse-mern.vercel.app` (HTTP `200`, Vercel deployment `dpl_J91z7oijBsci6AoAtCCof4AxGaAF` `READY`)
- **Backend API & Health Check:** `https://opspulse-backend-o12y.onrender.com/api/health` (`200 OK`, `"database": "connected"`)
- **CORS:** `CLIENT_URL` locked to `https://opspulse-mern.vercel.app` on Render.

### End-to-End Live Checks Verified
1. **Landing Page (`/`):** Loaded cleanly with HTTP `200` and zero browser console errors (`docs/screenshots/live-landing-page.png`).
2. **Registration & Auth (`/register`, `/login`):** Registered a new live account (`opspulse_live_qa_1797507200773@example.com`), verified redirect to `/dashboard` with welcome toast, logged out, and logged back in against MongoDB Atlas.
3. **SSRF Protection (`/services/new`):** Submitted `http://127.0.0.1:5000/api/health` and verified HTTP `400` rejection (`"Monitoring loopback, private, or reserved IP addresses is forbidden."`) with inline error alert.
4. **Live HTTP Monitoring & SPA Refresh (`https://example.com`):** Registered service, triggered `Run Check Now` (HTTP `200`, `20 ms`, `Operational`), reloaded `/services/:id` (`F5`) with HTTP `200` (no Vercel 404), and confirmed check history persisted in MongoDB Atlas (`docs/screenshots/live-service-details.png`).
5. **Incident Threshold, `Degraded` State & Auto-Recovery (`https://httpbin.org/status/503` -> `/status/200`):**
   - Confirmed single failure sets status to `Degraded` (`consecutiveFailures: 1`, `503`).
   - Confirmed 2nd consecutive failure transitions status to `Down` (`consecutiveFailures: 2`) and creates a `Critical` `Open` incident (`#A74A3A`) plus notification badge.
   - Updated target URL to `https://httpbin.org/status/200` and ran check -> service recovered to `Operational` (`200`), incident automatically transitioned to `Resolved` (duration `44s`), and both down and recovery notifications appeared under `/notifications`.
6. **Dashboard Telemetry & Mobile (`390x844`):**
   - `/dashboard` rendered live MongoDB Atlas counts (`Monitored Services: 2`, `Operational: 2`, `1 resolved`, `Avg Response Time: 132 ms`) and Recharts charts (`docs/screenshots/live-user-dashboard.png`), surviving `F5` reload with HTTP `200`.
   - Mobile (`390x844`, `docs/screenshots/live-mobile-dashboard.png`) verified topbar and slide-over sidebar drawer work cleanly with zero heading overlap (minor horizontal scrollbar noted at `390px`).
   - Browser console errors: `0`. (One non-blocking `400` telemetry request from `vercel.com` webview analytics was observed on initial `/` load; all application API calls returned expected `2xx` or intentional `400` validation responses.)
