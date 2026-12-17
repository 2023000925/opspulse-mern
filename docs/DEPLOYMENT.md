# OpsPulse Deployment Guide (Vercel + Render + MongoDB Atlas)

OpsPulse is pre-configured for deploying:
- **Frontend:** Vercel (`frontend/vercel.json`)
- **Backend:** Render (`render.yaml`)
- **Database:** MongoDB Atlas (Free M0 Tier)

---

## 1. Database Setup — MongoDB Atlas (Free M0)

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with `readWriteAnyDatabase` (or `readWrite` on `opspulse`).
3. Under **Network Access**, add `0.0.0.0/0` so Render's dynamic outbound IPs can connect.
4. Click **Connect → Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/opspulse?retryWrites=true&w=majority
   ```

---

## 2. Backend Deployment — Render

A `render.yaml` Blueprint is included at the repository root.

1. Sign in to [Render](https://render.com) with GitHub.
2. Click **New + → Blueprint** (or **New + → Web Service**) and connect **`2023000925/opspulse-mern`**.
3. Verify build & runtime settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<generate-a-long-random-secret>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (temporarily `*` until Vercel deploys, then lock to your exact Vercel domain)
   - `MONITOR_DEFAULT_INTERVAL_SECONDS=60`
   - `MONITOR_REQUEST_TIMEOUT_MS=8000`
   - `INCIDENT_FAILURE_THRESHOLD=2`
   - `MAX_SERVICES_PER_USER=20`
   - `ENABLE_MONITORING_SCHEDULER=true`
   - `SEED_ADMIN_NAME=OpsPulse Administrator`
   - `SEED_ADMIN_EMAIL=<admin-email>`
   - `SEED_ADMIN_PASSWORD=<strong-admin-password>`
   - `SEED_USER_PASSWORD=<demo-user-password>`
5. Verify `<your-render-url>/api/health` returns `200 OK` with `"database": "connected"`.
6. Open the **Shell** tab in Render and run `npm run seed` once to populate the initial admin account and sample endpoints.

---

## 3. Frontend Deployment — Vercel

A `frontend/vercel.json` rewrite rule (`/(.*) -> /index.html`) ensures React Router routes never 404 on browser refresh.

1. Sign in to [Vercel](https://vercel.com) with GitHub.
2. Click **Add New → Project** and import **`2023000925/opspulse-mern`**.
3. Configure project settings:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add environment variable:
   - `VITE_API_URL=https://<your-render-backend-url>.onrender.com/api`
5. Click **Deploy**.
6. Copy your Vercel URL (`https://<your-app>.vercel.app`) back into `CLIENT_URL` on Render and redeploy/save Render env vars.

---

## 4. Known Hosting Limitations (Free Tier)

- **Render Free-Tier Sleep:** Render free Web Services spin down after ~15 minutes of no inbound HTTP requests. When asleep:
  - The first request after sleep takes ~30–50 seconds to wake up.
  - The in-process `node-cron` monitoring scheduler pauses while the container is asleep; manual checks (`Check Now`) and scheduled checks resume immediately once awake.
- **Keep-Alive / Production Upgrade:** For 24/7 uninterrupted scheduled probing, upgrade Render to a paid always-on instance or ping `/api/health` from an external cron at a regular interval.
