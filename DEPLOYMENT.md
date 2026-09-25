# Deployment Guide — CyberRisk Intelligence

Deploy the **frontend to Vercel** and the **backend to Render** (or Railway). Use **Supabase** for PostgreSQL (free tier).

---

## Architecture

```
Vercel (frontend)  →  Render/Railway (FastAPI)  →  Supabase (PostgreSQL)
     │                        │
     │  VITE_API_URL          │  DATABASE_URL, GROQ_API_KEY, CORS_ORIGINS
     └────────────────────────┘
```

---

## Step 1 — Supabase database

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **Project Settings → Database → Connection string → URI**.
3. Copy the **Session mode** or **Transaction mode** URI (port 5432).
   - Example: `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres`
4. From your machine, seed the database:

```powershell
cd backend
copy .env.example .env
# Paste DATABASE_URL into .env
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/setup_db.py
```

Confirm: `SELECT COUNT(*) FROM assets;` should return **14**.

---

## Step 2 — Deploy backend to Render

### Option A — Blueprint (recommended)

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New → Blueprint**.
3. Connect the repo — Render reads `render.yaml` at the repo root.
4. Set these **secret** environment variables when prompted:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your Supabase connection string |
| `GROQ_API_KEY` | Your Groq API key |
| `CORS_ORIGINS` | `https://YOUR-VERCEL-APP.vercel.app` (update after Step 3) |

5. Deploy. Note the URL: `https://cyberrisk-api.onrender.com` (name may vary).

### Option B — Manual web service

1. **New → Web Service** → connect GitHub repo.
2. Settings:

| Field | Value |
|-------|-------|
| **Root Directory** | `backend` |
| **Runtime** | Python 3 |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |

3. Add environment variables (same table as above).
4. **Free tier note:** service spins down after ~15 min idle. First request after idle takes 30–60s.

### Verify backend

```powershell
curl https://YOUR-API.onrender.com/health
curl https://YOUR-API.onrender.com/health/warmup
curl https://YOUR-API.onrender.com/api/risk/summary
```

Or run the warm-up script locally:

```powershell
cd backend
python scripts/warmup.py https://YOUR-API.onrender.com
```

---

## Step 3 — Deploy frontend to Vercel

1. Push repo to GitHub (if not already).
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import repo.
3. Configure:

| Field | Value |
|-------|-------|
| **Framework Preset** | Vite |
| **Root Directory** | `frontend` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

4. **Environment Variables:**

| Name | Value |
|------|-------|
| `VITE_API_URL` | `https://YOUR-API.onrender.com` |

5. Deploy. Note URL: `https://your-app.vercel.app`.

6. **Update backend CORS** on Render:
   - Set `CORS_ORIGINS` to your Vercel URL (no trailing slash).
   - Example: `https://cyberrisk-intelligence.vercel.app`
   - Redeploy backend or save env var (triggers restart).

---

## Step 4 — Alternative: Railway backend

1. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub**.
2. Set **Root Directory** to `backend`.
3. Railway auto-detects Python. Override start command if needed:

```
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

4. Add variables: `DATABASE_URL`, `GROQ_API_KEY`, `CORS_ORIGINS`.
5. Generate a public domain under **Settings → Networking**.
6. Use that URL as `VITE_API_URL` on Vercel.

---

## Pre-demo warm-up checklist

Free-tier Render sleeps when idle. **60 seconds before your demo:**

```powershell
# 1. Wake the backend (may take 30-60s on cold start)
curl https://YOUR-API.onrender.com/health

# 2. Warm DB + risk engine (loads pgmpy Bayesian network)
curl https://YOUR-API.onrender.com/health/warmup

# 3. Pre-fetch heavy endpoints
curl https://YOUR-API.onrender.com/api/risk/summary
curl https://YOUR-API.onrender.com/api/risk/drivers
```

Or one command:

```powershell
python backend/scripts/warmup.py https://YOUR-API.onrender.com
```

Then open the Vercel dashboard URL.

---

## Environment variables reference

### Backend (Render / Railway)

| Variable | Required | Example |
|----------|----------|---------|
| `DATABASE_URL` | Yes | Supabase PostgreSQL URI |
| `GROQ_API_KEY` | Yes (for copilot) | `gsk_...` |
| `CORS_ORIGINS` | Yes (production) | `https://your-app.vercel.app` |
| `PORT` | Auto-set | Render/Railway injects this |

### Frontend (Vercel)

| Variable | Required | Example |
|----------|----------|---------|
| `VITE_API_URL` | Yes | `https://cyberrisk-api.onrender.com` |

---

## Health endpoints

| Path | Purpose |
|------|---------|
| `GET /health` | Lightweight liveness check (Render health probe) |
| `GET /api/health` | Same, under `/api` prefix |
| `GET /health/warmup` | DB query + Bayesian network init — use before demos |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Frontend shows loading forever | Check `VITE_API_URL` points to live backend; check browser console for CORS errors |
| CORS error in browser | Add exact Vercel URL to backend `CORS_ORIGINS`; redeploy backend |
| 502 on first request | Free tier cold start — hit `/health/warmup` and wait 60s |
| Copilot returns fallback text | Set `GROQ_API_KEY` on backend; redeploy |
| Empty dashboard / 500 errors | Run `python scripts/setup_db.py` against production `DATABASE_URL` |
| Supabase connection fails | Use pooled connection string; ensure IP allowlist allows Render (Supabase allows all by default) |

---

## Optional: custom domain

**Vercel:** Project → Settings → Domains → add `cyberrisk.yourdomain.com`.

**Render:** Service → Settings → Custom Domains.

Update `CORS_ORIGINS` and `VITE_API_URL` accordingly.
