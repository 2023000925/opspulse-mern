# OpsPulse — Smart Cloud Incident Monitoring & Response Platform

OpsPulse is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) application designed to monitor HTTP/HTTPS website and API endpoint availability, detect downtime, automatically open and track incidents, store monitoring logs, and help administrators investigate and resolve outages.

### Live Production Deployment
- **Live Demo (Frontend — Vercel):** https://opspulse-mern.vercel.app
- **Backend API (Render):** https://opspulse-backend-o12y.onrender.com
- **Health Check Endpoint:** https://opspulse-backend-o12y.onrender.com/api/health
- **Database:** MongoDB Atlas (M0 Cluster)
- **Deployment Guide:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

> **Scope Note:** OpsPulse is an application-level HTTP/HTTPS endpoint monitoring and incident management platform. It monitors HTTP status codes, response latency, timeouts, and availability of registered web URLs. It does **not** monitor host CPU, RAM, or Kubernetes cluster metrics.

---

## Table of Contents

1. [Problem Statement & Objectives](#1-problem-statement--objectives)
2. [Key Features](#2-key-features)
3. [Technologies Used](#3-technologies-used)
4. [System Architecture & Folder Structure](#4-system-architecture--folder-structure)
5. [Database Design (MongoDB & Mongoose)](#5-database-design-mongodb--mongoose)
6. [API Documentation](#6-api-documentation)
7. [Monitoring Workflow](#7-monitoring-workflow)
8. [Incident Lifecycle](#8-incident-lifecycle)
9. [Security & SSRF Protection](#9-security--ssrf-protection)
10. [Installation & Configuration](#10-installation--configuration)
11. [Running the Application](#11-running-the-application)
12. [Demo Account Setup](#12-demo-account-setup)
13. [Testing Instructions](#13-testing-instructions)
14. [Screenshots](#14-screenshots)
15. [Code0 Development Experience](#15-code0-development-experience)
16. [Known Limitations & Future Enhancements](#16-known-limitations--future-enhancements)

---

## 1. Problem Statement & Objectives

### Problem Statement
Web applications and APIs experience downtime from server errors (5xx), gateway timeouts, or misconfigured endpoints. Without centralized availability probing and incident tracking, teams discover outages reactively from end users and lack structured audit trails of response times and incident resolution.

### Objectives
- Provide a self-service portal for users to register public HTTP/HTTPS endpoints with configurable check intervals and expected status codes.
- Execute real backend HTTP/HTTPS probes on a schedule without overlapping checks.
- Prevent Server-Side Request Forgery (SSRF) attacks on user-submitted URLs.
- Automatically detect consecutive failures, create/update incidents without duplicates, record recovery, and generate in-app notifications.
- Provide an administrator operations console with MongoDB-backed analytics, incident assignment/resolution workflows, and user management.

---

## 2. Key Features

- **Public SaaS Landing Page:** Overview of OpsPulse capabilities, monitoring flow, incident lifecycle, dashboard preview, and authentication CTAs.
- **Role-Based Authentication:** JWT authentication with `bcryptjs` password hashing and strict `user` / `admin` role separation.
- **Automated HTTP/HTTPS Monitoring Engine:** Built on `node-cron` + Node.js `http`/`https` with response time measurement, timeout handling, status code matching, and per-service overlap locks.
- **SSRF Protection (`backend/utils/ssrfGuard.js`):** Blocks non-HTTP/HTTPS schemes, embedded credentials, `localhost`/internal hostnames, loopback/private/link-local/cloud-metadata IPv4 & IPv6 ranges, DNS resolution to private IPs, and unsafe HTTP redirects.
- **Incident Detection & Response:** Threshold-based incident creation, duplicate open incident prevention, severity classification (`Critical`, `High`, `Medium`, `Low`), workflow states (`Open` -> `Investigating` -> `Resolved`), duration tracking, admin assignment, and automatic recovery.
- **In-App Alert Notifications:** Alerts for downtime, critical incidents, service recovery, and admin resolution, with unread counts and mark-as-read actions (plus optional SMTP delivery via Nodemailer when configured).
- **Real-Time Dashboards & Charts:** Admin and User dashboards powered by MongoDB aggregation pipelines and Recharts (`Uptime History`, `Response Time Trends`, `Incidents by Severity`, `Incident Trends`, `Service Availability`).

---

## 3. Technologies Used

- **Frontend:** React 18, Vite, React Router DOM, Axios, Recharts, Lucide React, CSS3
- **Backend:** Node.js, Express.js, `node-cron`, Nodemailer (optional SMTP)
- **Database:** MongoDB, Mongoose ODM
- **Security & Auth:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, `express-rate-limit`, CORS, custom SSRF Guard
- **Testing:** Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library

---

## 4. System Architecture & Folder Structure

```text
opspulse/
├── backend/
│   ├── config/
│   │   ├── db.js                  # Mongoose connection & disconnect helpers
│   │   └── env.js                 # Environment variable configuration
│   ├── controllers/               # Route business logic (auth, services, monitoring, incidents, notifications, dashboard, users)
│   ├── jobs/
│   │   └── monitorScheduler.js    # node-cron scheduler triggering due checks every 15s
│   ├── middleware/
│   │   ├── auth.js                # JWT protect & authorize(...roles) middleware
│   │   ├── errorHandler.js        # Centralized error & 404 normalization
│   │   └── validate.js            # MongoDB ObjectId parameter validation
│   ├── models/                    # User, Service, MonitoringLog, Incident, Notification
│   ├── routes/                    # Express route definitions
│   ├── scripts/
│   │   └── seed.js                # Environment-driven admin, demo users, services & demo logs
│   ├── services/
│   │   ├── emailService.js        # Optional SMTP transport (no-op unless configured)
│   │   ├── incidentService.js     # Incident creation, deduping, escalation, auto-recovery
│   │   ├── monitoringService.js   # Non-overlapping HTTP/HTTPS check executor
│   │   └── notificationService.js # In-app notification & admin critical alert dispatcher
│   ├── tests/                     # Jest + Supertest + SSRF unit/integration tests
│   ├── utils/
│   │   ├── AppError.js            # Operational error class
│   │   ├── asyncHandler.js        # Async route wrapper
│   │   ├── pagination.js          # Pagination query & metadata helpers
│   │   └── ssrfGuard.js           # URL, IPv4/IPv6, DNS & redirect SSRF defense
│   ├── .env.example
│   ├── app.js                     # Express app setup (Helmet, CORS, sanitization, rate limit, routes)
│   ├── package.json
│   └── server.js                  # Entry point: connects MongoDB, starts HTTP server & scheduler
├── frontend/
│   ├── src/
│   │   ├── components/            # Charts, ConfirmDialog, EmptyState, LoadingState, Logo, Pagination, ProtectedRoute, StatCard, StatusBadge
│   │   ├── context/               # AuthContext, ToastContext
│   │   ├── layouts/               # DashboardLayout (dark navy sidebar + responsive topbar)
│   │   ├── pages/                 # Public, User, and Admin pages
│   │   ├── services/              # Axios client with Bearer JWT interceptor
│   │   ├── tests/                 # Vitest + React Testing Library tests
│   │   ├── utils/                 # Date, duration, and latency formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── docs/
│   ├── screenshots/               # Captured screenshots of the running application
│   ├── CODE0_USAGE.md             # Code0 assessment documentation
│   ├── DEPLOYMENT.md              # Render, Vercel/Netlify & MongoDB Atlas deployment guide
│   ├── PROJECT_REPORT.md          # Engineering report
│   └── TESTING_REPORT.md          # Executed test & QA report
├── .env.example
├── .gitignore
├── netlify.toml
├── render.yaml
└── README.md
```

---

## 5. Database Design (MongoDB & Mongoose)

| Collection | Key Fields | Indexes & References |
| --- | --- | --- |
| **User** | `name`, `email`, `password` (hashed), `role` (`user`/`admin`), `createdAt` | Unique `email`, `{ role, createdAt }` |
| **Service** | `name`, `url`, `description`, `owner`, `monitoringInterval`, `expectedStatus`, `currentStatus`, `consecutiveFailures`, `lastCheckedAt`, `lastResponseTime`, `lastStatusCode`, `lastError`, `isActive`, `createdAt` | `owner` -> `User`, `{ owner, createdAt }`, `{ isActive, lastCheckedAt }` |
| **MonitoringLog** | `serviceId`, `status` (`up`/`down`), `httpStatusCode`, `responseTime`, `errorMessage`, `isDemo`, `checkedAt` | `serviceId` -> `Service`, `{ serviceId, checkedAt }`, `{ checkedAt, status }` |
| **Incident** | `title`, `description`, `serviceId`, `ownerId`, `severity`, `status`, `errorDetails`, `failureCount`, `isDemo`, `detectedAt`, `resolvedAt`, `assignedTo` | `serviceId` -> `Service`, `ownerId` -> `User`, `assignedTo` -> `User` |
| **Notification** | `userId`, `title`, `message`, `type`, `serviceId`, `incidentId`, `isRead`, `createdAt` | `userId` -> `User`, `{ userId, isRead, createdAt }` |

---

## 6. API Documentation

Base URL: `http://localhost:5000/api` (Protected routes require `Authorization: Bearer <token>`).

### Authentication
- `POST /api/auth/register` — Register a new standard user (`role` is always forced to `'user'`).
- `POST /api/auth/login` — Authenticate and receive JWT + user profile.
- `GET /api/auth/me` — Return currently authenticated user.

### Services
- `POST /api/services` — Register a new HTTP/HTTPS endpoint (SSRF-validated, capped at `MAX_SERVICES_PER_USER`).
- `GET /api/services` — List services (scoped to owner for users; all for admins; supports `search`, `status`, `isActive`, `page`, `limit`).
- `GET /api/services/:id` — Get service details, uptime percentage, avg response time, and active incident.
- `PUT /api/services/:id` — Update service settings (re-validates URL via SSRF guard if changed).
- `DELETE /api/services/:id` — Delete service and cascade-delete associated logs, incidents, and notifications.

### Monitoring
- `POST /api/monitoring/:serviceId/check` — Trigger an immediate live HTTP/HTTPS check.
- `GET /api/monitoring/:serviceId/history` — Paginated check history & latency/uptime summary for one service.
- `GET /api/monitoring/overview` — Aggregated monitoring summary & logs across user's (or all) services.

### Incidents
- `GET /api/incidents` — List incidents with status/severity/search filters and pagination.
- `GET /api/incidents/:id` — View full incident diagnostics and duration.
- `PUT /api/incidents/:id/status` *(Admin only)* — Update status (`Open`, `Investigating`, `Resolved`), severity, and resolution notes.
- `PUT /api/incidents/:id/assign` *(Admin only)* — Assign an incident to an administrator account.

### Notifications, Dashboards & Users
- `GET /api/notifications` — List current user's notifications and `unreadCount`.
- `PUT /api/notifications/:id/read` — Mark a notification as read.
- `PUT /api/notifications/read-all` — Mark all notifications for the current user as read.
- `GET /api/dashboard/user` — User-scoped summary cards, charts, services, and incidents.
- `GET /api/dashboard/admin` *(Admin only)* — Platform-wide summary cards, 5 analytics charts, services, and incidents.
- `GET /api/users` *(Admin only)* — List users with service and incident counts.
- `PUT /api/users/:id/role` *(Admin only)* — Promote or demote a user role.
- `GET /api/users/profile` & `PUT /api/users/profile` — View or update current user's profile/password.

---

## 7. Monitoring Workflow

1. Every 15 seconds, `monitorScheduler.js` queries active services (`isActive: true`) whose `lastCheckedAt` is `null` or older than `monitoringInterval` seconds.
2. `monitoringService.checkService()` acquires an in-memory lock (`activeChecks` Set) so two checks never run simultaneously on the same service.
3. `ssrfGuard.safeHttpRequest()` validates the URL, resolves DNS, verifies all resolved IPs are public, pins the socket to the validated IP (preventing DNS rebinding), and re-validates any HTTP redirects.
4. Response latency (`ms`) and HTTP status code are measured; a `MonitoringLog` document is saved to MongoDB and the `Service` record is updated.

---

## 8. Incident Lifecycle

1. **Healthy (`operational`):** Check returns `expectedStatus`; `consecutiveFailures` resets to `0`.
2. **Degraded (`degraded`):** First failed check (`consecutiveFailures < INCIDENT_FAILURE_THRESHOLD`) marks the service `degraded` without prematurely paging an incident.
3. **Outage (`down` -> `Open` Incident):** When `consecutiveFailures >= INCIDENT_FAILURE_THRESHOLD` (default `2`), `incidentService` creates an `Incident` (if no active `Open`/`Investigating` incident exists for that service) and sends notifications to the service owner (and admins if `Critical`).
4. **Ongoing Failures:** Subsequent failed checks increment `failureCount` on the existing active incident rather than creating duplicates.
5. **Triage & Resolution:** Admins can assign the incident, move it to `Investigating`, or mark it `Resolved`. If the endpoint recovers on a later check, OpsPulse automatically resolves the active incident and sends a recovery alert. If a resolved service fails again later, a brand new incident is opened.

---

## 9. Security & SSRF Protection

- `bcryptjs` (12 salt rounds) password hashing and `jsonwebtoken` Bearer authentication.
- Public registration strictly forces `role: 'user'`.
- Ownership verification on every service, monitoring log, incident, and notification endpoint.
- Helmet security headers, strict CORS origin allowlist, `100kb` JSON body limit, Express rate limiting, and NoSQL operator key stripping (`$` / `.`).
- `ssrfGuard.js` blocks `file://`, `ftp://`, embedded URL credentials, `localhost`, `*.local`, `*.internal`, `169.254.169.254`, IPv4 private/loopback/CGNAT/link-local ranges, IPv6 loopback/ULA/link-local/`::ffff:` mapped ranges, and DNS records pointing to internal IPs.

---

## 10. Installation & Configuration

### Prerequisites
- Node.js 18+ (tested on Node.js v24.14.1)
- npm 9+
- MongoDB (local MongoDB Community Server or a MongoDB Atlas connection URI)

### Environment Variables

1. Backend (`backend/.env` copied from `backend/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   MONGODB_URI=mongodb://127.0.0.1:27017/opspulse
   JWT_SECRET=replace_with_a_long_random_secret
   JWT_EXPIRES_IN=7d
   MONITOR_DEFAULT_INTERVAL_SECONDS=60
   MONITOR_REQUEST_TIMEOUT_MS=8000
   INCIDENT_FAILURE_THRESHOLD=2
   MAX_SERVICES_PER_USER=20
   ENABLE_MONITORING_SCHEDULER=true
   SEED_ADMIN_NAME=OpsPulse Administrator
   SEED_ADMIN_EMAIL=admin@opspulse.local
   SEED_ADMIN_PASSWORD=your_secure_admin_password
   SEED_USER_PASSWORD=your_demo_user_password
   ```
2. Frontend (`frontend/.env` copied from `frontend/.env.example`):
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

### Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

---

## 11. Running the Application

Start MongoDB locally (or set `MONGODB_URI` to MongoDB Atlas), then run:

**Backend:**
```bash
cd backend
npm start
# or for auto-reload in development:
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

---

## 12. Demo Account Setup

1. Ensure `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_USER_PASSWORD` are set in `backend/.env`.
2. Run the seed script:
   ```bash
   cd backend
   npm run seed
   ```
3. Log in with the administrator email/password configured in `backend/.env`, or register a new user account via `/register`. Sample logs and incidents created by `npm run seed` are explicitly tagged with `isDemo: true` and `[Demonstration Data]` labels.

---

## 13. Testing Instructions

**Backend (Jest + Supertest + `mongodb-memory-server`):**
```bash
cd backend
npm test
```

**Frontend (Vitest + React Testing Library + Vite production build):**
```bash
cd frontend
npm test
npm run build
```

See [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) for detailed test execution output.

---

## 14. Screenshots

### Live Deployed Application (`opspulse-mern.vercel.app`)

| View | Preview |
| --- | --- |
| **Live Landing Page** | ![OpsPulse Live Landing Page](docs/screenshots/live-landing-page.png) |
| **Live User Dashboard** | ![OpsPulse Live User Dashboard](docs/screenshots/live-user-dashboard.png) |
| **Live Service Details & Checks** | ![OpsPulse Live Service Details](docs/screenshots/live-service-details.png) |
| **Live Mobile Dashboard (`390x844`)** | ![OpsPulse Live Mobile Dashboard](docs/screenshots/live-mobile-dashboard.png) |

### Additional Console Views

| View | Preview |
| --- | --- |
| **Admin Dashboard** | ![OpsPulse Admin Dashboard](docs/screenshots/admin-dashboard.png) |
| **Incident Details** | ![OpsPulse Incident Details](docs/screenshots/incident-details.png) |

---

## 15. Code0 Development Experience

See [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) for the Code0 VS Code extension documentation and guided assessment activities.

---

## 16. Known Limitations & Future Enhancements

### Known Limitations
- **Application-only monitoring:** Monitors HTTP/HTTPS endpoints (not host CPU/RAM/disk/Kubernetes).
- **Render Free-Tier Sleep:** On the free Render Web Service plan, the backend spins down after ~15 minutes of inactivity. While asleep, the in-process `node-cron` scheduler pauses and the next request takes ~30–50 seconds to cold-start.
- **Single-node scheduler:** `node-cron` runs in-process on the backend instance; multi-replica deployments should isolate the scheduler into a dedicated worker process to avoid redundant checks across replicas.
- **Email alerts require SMTP:** Email delivery is disabled until `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are configured; in-app notifications always work without SMTP.

### Future Enhancements
- Webhook / Slack / Discord alerting integrations.
- Public status page URLs per workspace.
- Multi-region probe workers and TLS certificate expiration monitoring.
