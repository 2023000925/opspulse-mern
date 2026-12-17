# OpsPulse — Project Engineering Report

**Project Title:** OpsPulse — Smart Cloud Incident Monitoring & Response Platform  
**Stack:** MongoDB, Express.js, React 18 (Vite), Node.js  
**Assessment Context:** Frigga Cloud Labs — Software Developer Intern Technical Assessment

---

## 1. Executive Summary

OpsPulse is an end-to-end MERN-stack platform built to monitor public HTTP and HTTPS service availability, detect outages automatically, prevent duplicate incident spam, notify service owners and administrators, and provide operational analytics backed by MongoDB aggregations.

Every dashboard metric, chart series, monitoring log, incident record, and notification is persisted in and queried from MongoDB. No mock analytics or browser-storage database substitutes are used.

---

## 2. Architectural Design

### Backend Layering
1. **Transport & Security (`backend/app.js`):** Configures Helmet security headers, strict CORS origins, `100kb` payload caps, NoSQL operator key stripping (`$` / `.`), and Express rate limiters on `/api` and `/api/auth`.
2. **Authentication & RBAC (`backend/middleware/auth.js`):** Verifies Bearer JWTs and enforces role permissions (`user` vs `admin`).
3. **SSRF Defense (`backend/utils/ssrfGuard.js`):** Validates scheme (`http:`/`https:`), blocks private/loopback/link-local/cloud-metadata IPv4 and IPv6 ranges, inspects every DNS lookup record, pins the socket to the verified IP via `buildPinnedLookup`, and re-validates HTTP redirects.
4. **Monitoring & Incident Engine (`backend/services/` & `backend/jobs/`):**
   - `monitorScheduler.js` runs on a 15-second `node-cron` schedule and triggers `runDueChecks()`.
   - `monitoringService.js` maintains an in-memory `activeChecks` lock per service ID to prevent overlapping checks, measures exact response latency using `process.hrtime.bigint()`, writes `MonitoringLog` records, and updates `Service` health.
   - `incidentService.js` enforces the failure threshold (`INCIDENT_FAILURE_THRESHOLD`), prevents duplicate active incidents, escalates severity on persistent failures, triggers notifications, and auto-resolves incidents upon endpoint recovery.
5. **REST Controllers (`backend/controllers/`):** Clean separation of concerns across `auth`, `service`, `monitoring`, `incident`, `notification`, `dashboard`, and `user` controllers with centralized error handling (`errorHandler.js`) and pagination (`pagination.js`).

### Frontend Layering
1. **Routing & Protection (`frontend/src/App.jsx`, `ProtectedRoute.jsx`):** Public routes (`/`, `/login`, `/register`), authenticated user routes (`/dashboard`, `/services`, `/services/new`, `/services/:id`, `/monitoring`, `/incidents`, `/incidents/:id`, `/notifications`, `/profile`), and admin-only routes (`/admin`, `/admin/services`, `/admin/incidents`, `/admin/users`, `/admin/analytics`).
2. **State & Networking (`AuthContext.jsx`, `ToastContext.jsx`, `api.js`):** Axios instance attaches JWT tokens automatically and surfaces structured API error messages via toast notifications and inline alerts.
3. **UI/UX Design (`index.css`, `DashboardLayout.jsx`):** Dark navy sidebar (`#0b1324`), light-grey/white content surfaces, blue primary actions (`#2563eb`), semantic status badges (green operational, orange warning/degraded, red critical/down), responsive mobile navigation drawer, confirmation dialogs, loading spinners, and Recharts visualizations.

---

## 3. Interview Walkthrough Summary

- **Why SSRF protection matters:** Because OpsPulse lets users enter arbitrary URLs that the backend server requests, an attacker could otherwise probe `http://127.0.0.1:5000` or `http://169.254.169.254/latest/meta-data`. `ssrfGuard.js` blocks both literal internal IPs and hostnames whose DNS resolves to private ranges, and pins the resolved IP at socket connection time.
- **How duplicate incidents are prevented:** Before creating an incident, `incidentService.handleServiceFailure` checks `Incident.findOne({ serviceId, status: { $in: ['Open', 'Investigating'] } })`. If one exists, it increments `failureCount` and updates `errorDetails` instead of creating a duplicate.
- **How recovery works:** On a passing HTTP check, `handleServiceRecovery` resolves any active incident, sets `resolvedAt`, appends a recovery timestamp to `description`, and sends an in-app recovery notification. If the service fails again later, a new incident is opened.
