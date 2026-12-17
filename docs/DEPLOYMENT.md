# OpsPulse Deployment Guide

OpsPulse is pre-configured for deploying the **Frontend** on Vercel or Netlify, the **Backend** on Render, and the **Database** on MongoDB Atlas.

---

## 1. Database Setup — MongoDB Atlas

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your backend host IP (or `0.0.0.0/0` for Render dynamic IPs).
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/opspulse?retryWrites=true&w=majority
   ```

---

## 2. Backend Deployment — Render

A `render.yaml` Blueprint is included at the repository root.

1. Push the `opspulse-mern` repository to GitHub.
2. In Render, click **New +** -> **Blueprint** (or **Web Service**) and connect the repository.
3. Verify settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<long-random-secret>`
   - `CLIENT_URL=https://<your-frontend-domain>`
   - `MONITOR_DEFAULT_INTERVAL_SECONDS=60`
   - `MONITOR_REQUEST_TIMEOUT_MS=8000`
   - `INCIDENT_FAILURE_THRESHOLD=2`
   - `MAX_SERVICES_PER_USER=20`
   - `ENABLE_MONITORING_SCHEDULER=true`
5. After deploy, run the seed script once from Render Shell (with `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` configured):
   ```bash
   npm run seed
   ```

---

## 3. Frontend Deployment — Vercel or Netlify

### Option A: Vercel
A `frontend/vercel.json` SPA rewrite rule is included so React Router routes resolve on reload.

1. Import the GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Set **Build Command** to `npm run build` and **Output Directory** to `dist`.
4. Add environment variable:
   - `VITE_API_URL=https://<your-render-backend-url>/api`
5. Deploy and copy your Vercel URL back into `CLIENT_URL` on Render.

### Option B: Netlify
A root `netlify.toml` is included with `base = "frontend"`, `publish = "dist"`, and SPA redirect rules.

1. Import the repository in [Netlify](https://www.netlify.com).
2. Add environment variable `VITE_API_URL=https://<your-render-backend-url>/api`.
3. Deploy and update `CLIENT_URL` on Render with your Netlify domain.
