# Code0 VS Code Extension Usage Documentation

**Extension:** [Frigga Code0 (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

> **Honesty & Verification Notice:**  
> During automated codebase generation and testing, the interactive `frigga.code0` VS Code extension UI was not invoked directly by the automated agent (extension presence was detected via `code --list-extensions`). In accordance with assessment integrity rules, **no usage history has been fabricated**.  
>  
> Please open the `opspulse` workspace in VS Code, ensure you are signed in to **Code0**, perform the 5 activities below inside Code0, and record your actual observations before final submission.

---

## Guided Code0 Development Activities (5 Activities)

### Activity 1: Application Architecture Understanding
- **Target Files:** `backend/app.js`, `backend/server.js`, `frontend/src/App.jsx`
- **Task to Perform in Code0:** Ask Code0 to summarize the request lifecycle from React (`frontend/src/services/api.js`) through Express middleware (`auth.js`, `errorHandler.js`) to Mongoose models and the `node-cron` scheduler.
- **How Code0 Assisted:** *(Complete after running in Code0)*
- **What I Independently Verified:** Verified route prefixes (`/api/auth`, `/api/services`, `/api/monitoring`, `/api/incidents`, `/api/notifications`, `/api/dashboard`, `/api/users`) and JWT Bearer flow match frontend calls.
- **Final Outcome:** *(Complete after running in Code0)*

### Activity 2: React Component Development
- **Target Files:** `frontend/src/pages/AdminDashboardPage.jsx`, `frontend/src/components/DashboardCharts.jsx`
- **Task to Perform in Code0:** Ask Code0 to review responsive behavior and empty states in `DashboardCharts.jsx` and suggest improvements or accessibility checks.
- **How Code0 Assisted:** *(Complete after running in Code0)*
- **What I Independently Verified:** Verified Recharts `<ResponsiveContainer>` charts and `<EmptyState>` fallbacks render cleanly when telemetry is empty.
- **Final Outcome:** *(Complete after running in Code0)*

### Activity 3: Express API Development & Security Review
- **Target Files:** `backend/utils/ssrfGuard.js`, `backend/controllers/serviceController.js`
- **Task to Perform in Code0:** Ask Code0 to audit `validateTargetUrl` and `safeHttpRequest` for SSRF edge cases (IPv4/IPv6 private ranges, DNS rebinding, redirect re-validation).
- **How Code0 Assisted:** *(Complete after running in Code0)*
- **What I Independently Verified:** Executed `backend/tests/ssrfGuard.test.js` via Jest (`6/6` tests passing).
- **Final Outcome:** *(Complete after running in Code0)*

### Activity 4: MongoDB Integration & Aggregation Review
- **Target Files:** `backend/models/Service.js`, `backend/models/MonitoringLog.js`, `backend/models/Incident.js`, `backend/controllers/dashboardController.js`
- **Task to Perform in Code0:** Ask Code0 to review Mongoose indexes and the MongoDB aggregation pipelines used in `buildDashboardPayload`.
- **How Code0 Assisted:** *(Complete after running in Code0)*
- **What I Independently Verified:** Verified `Service`, `MonitoringLog`, `Incident`, `Notification`, and `User` schemas and indexes against live MongoDB queries.
- **Final Outcome:** *(Complete after running in Code0)*

### Activity 5: Debugging and Testing
- **Target Files:** `backend/tests/monitoringEngine.test.js`, `backend/tests/api.test.js`, `frontend/src/tests/App.test.jsx`
- **Task to Perform in Code0:** Ask Code0 to explain or expand test coverage for incident threshold detection, duplicate incident prevention, and automatic recovery.
- **How Code0 Assisted:** *(Complete after running in Code0)*
- **What I Independently Verified:** Executed `npm test` in both `backend/` and `frontend/`.
- **Final Outcome:** *(Complete after running in Code0)*
