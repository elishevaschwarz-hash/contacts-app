# Railway Deployment Guide

## Architecture

```
Railway Project: contacts-app
│
├── STAGING Environment (branch: dev)
│   ├── backend   (Flask + gunicorn, nixpacks)
│   └── frontend  (nginx, Dockerfile)
│
└── PRODUCTION Environment (branch: main)
    ├── backend   (Flask + gunicorn, nixpacks)
    └── frontend  (nginx, Dockerfile)
```

### How Services Connect

```
Browser  -->  Frontend (nginx :80)  --proxy /api/-->  Backend (gunicorn :$PORT)
                                                          |
                                                      SQLite DB
```

- Frontend serves static HTML/CSS/JS and proxies `/api/` requests to the backend
- Backend listens on `0.0.0.0:$PORT` (Railway auto-assigns PORT)
- Frontend reaches backend via Railway private networking: `backend.railway.internal:<PORT>`

---

## Environments

| Environment | Branch | Purpose |
|-------------|--------|---------|
| Staging | `dev` | Testing & QA |
| Production | `main` | Live |

---

## Step-by-Step Setup

### 1. Prerequisites

- [Railway CLI](https://docs.railway.com/guides/cli) installed: `npm i -g @railway/cli`
- Git repository initialized with `main` and `dev` branches

### 2. Create Railway Project

```bash
railway login
railway init    # Creates a new project
```

Or link to an existing project:

```bash
railway link
```

### 3. Create Environments

In the Railway dashboard:

1. Go to **Settings > Environments**
2. Create **staging** environment, connect to branch `dev`
3. The default environment becomes **production**, connect to branch `main`

### 4. Add Services (per environment)

For each environment, add two services:

| Service | Source | Root Directory |
|---------|--------|----------------|
| backend | GitHub repo | `/backend` |
| frontend | GitHub repo | `/frontend` |

### 5. Set Environment Variables

#### Backend — Staging

| Variable | Value |
|----------|-------|
| `FLASK_ENV` | `staging` |
| `SECRET_KEY` | `<generate: python -c "import secrets; print(secrets.token_hex(32))">` |
| `CORS_ORIGINS` | `https://<staging-frontend-domain>.up.railway.app` |

#### Backend — Production

| Variable | Value |
|----------|-------|
| `FLASK_ENV` | `production` |
| `SECRET_KEY` | `<generate: python -c "import secrets; print(secrets.token_hex(32))">` |
| `CORS_ORIGINS` | `https://<prod-frontend-domain>.up.railway.app` |

#### Frontend — Both Environments

| Variable | Value |
|----------|-------|
| `BACKEND_URL` | `backend.railway.internal:<PORT>` |

> Replace `<PORT>` with the backend service's actual port (check the backend service's Settings > Networking in Railway dashboard).

### 6. Generate Domains

For each frontend service:
1. Go to **Settings > Networking > Public Networking**
2. Click **Generate Domain** to get a `*.up.railway.app` URL
3. Copy this URL into the backend's `CORS_ORIGINS` variable

### 7. Deploy

Push to the appropriate branch:

```bash
# Deploy to staging
git checkout dev
git push origin dev

# Deploy to production
git checkout main
git merge dev
git push origin main
```

Or use the CLI:

```bash
railway environment staging
railway up --service backend
railway up --service frontend
```

---

## Service Configuration Details

### Backend

- **Builder:** Nixpacks (auto-detects Python)
- **Start command:** `gunicorn --bind 0.0.0.0:$PORT 'app:create_app()'`
- **Health check:** `GET /api/health` (100s timeout)
- **Restart policy:** on_failure, max 3 retries

### Frontend

- **Builder:** Dockerfile
- **Base image:** nginx:alpine
- **Port:** 80
- **Health check:** `GET /` (100s timeout)
- **Nginx proxies** `/api/` to backend via `BACKEND_URL` env var

---

## Health Check

```bash
curl https://<backend-domain>.up.railway.app/api/health
```

Response:
```json
{
  "status": "ok",
  "environment": "production",
  "timestamp": "2026-02-16T12:00:00.000000+00:00"
}
```

---

## Rollback

In Railway dashboard:
1. Go to the service's **Deployments** tab
2. Find the previous successful deployment
3. Click **Redeploy**

Or via CLI:

```bash
railway environment production
railway up --service backend    # Redeploys current code
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Frontend can't reach backend | Check `BACKEND_URL` is set to `backend.railway.internal:<PORT>` |
| CORS errors | Ensure `CORS_ORIGINS` on backend matches the frontend's Railway domain |
| Health check failing | Verify `/api/health` returns 200 — check logs with `railway logs --service backend` |
| nginx 502 Bad Gateway | Backend may not be running — check backend deployment logs |
| Database not persisting | SQLite files are ephemeral on Railway — consider Railway's PostgreSQL plugin for production |

### View Logs

```bash
railway logs --service backend
railway logs --service frontend
```

---

## Important Notes

- **PORT:** Railway auto-assigns PORT. Never hardcode it.
- **SQLite limitation:** Railway uses ephemeral storage — SQLite data will be lost on redeploy. For persistent data in production, add a Railway PostgreSQL plugin and update `DATABASE_URL`.
- **Private networking:** Services in the same environment communicate via `<service>.railway.internal:<port>` — no public internet needed.
