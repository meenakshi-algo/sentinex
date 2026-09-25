# CyberRisk Intelligence

AI-powered continuous cyber risk quantification platform — converts security telemetry into financial risk numbers (Expected Annual Loss, Value at Risk) using a Bayesian risk engine with a closed feedback loop.

## Monorepo structure

```
cyber/
├── frontend/                 # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/       # Shared UI components (Section 5+)
│   │   ├── pages/            # Route pages / 9 dashboard modules
│   │   ├── styles/           # Design tokens & global CSS
│   │   ├── api/              # API client (Section 6)
│   │   └── main.tsx
│   ├── .env.example          # VITE_API_URL
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app + CORS + router registration
│   │   ├── config.py         # Environment configuration
│   │   ├── db.py             # PostgreSQL connection helper
│   │   ├── models/schemas.py # Pydantic request/response models
│   │   ├── services/         # Data loader, risk service, copilot
│   │   └── routers/          # API route handlers
│   ├── risk_engine/          # FAIR, Monte Carlo, Bayesian, SHAP, knapsack (Section 3)
│   ├── migrations/           # SQL schema (Section 2)
│   ├── scripts/              # seed_data.py (Section 2)
│   ├── tests/                # pytest suites
│   ├── requirements.txt
│   └── .env.example          # DATABASE_URL, GROQ_API_KEY, CORS_ORIGINS
└── README.md
```

## Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.11+ (3.12 recommended)
- **PostgreSQL** (Supabase or local Docker — see below)

## Database setup (Section 2)

**Option A — Local Docker (dev):**

```powershell
docker compose up -d
cd backend
copy .env.example .env
# Default local URL (already in .env.example comment block):
# DATABASE_URL=postgresql://cyberrisk:cyberrisk_dev@localhost:5432/cyberrisk
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/setup_db.py
```

**Option B — Supabase:** set `DATABASE_URL` in `backend/.env` to your Supabase connection string, then run `python scripts/setup_db.py`.

The seed script creates 14 BFSI assets, 23 dependency edges, 300 findings, 6 controls, 30 evidence entries, 8 investments, and 3 risk acceptances. Re-running is idempotent (truncates and re-seeds).

## Local development

### 1. Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit .env with your DATABASE_URL and GROQ_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API: http://localhost:8000
- OpenAPI docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

### 2. Frontend

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

- App: http://localhost:5173

## Environment variables

| Variable | Location | Description |
|----------|----------|-------------|
| `DATABASE_URL` | backend `.env` | PostgreSQL connection string |
| `GROQ_API_KEY` | backend `.env` | Groq API key for AI copilot |
| `CORS_ORIGINS` | backend `.env` | Comma-separated allowed origins (default: Vite dev server) |
| `VITE_API_URL` | frontend `.env` | Backend base URL (default: `http://localhost:8000`) |

## Tech stack

- **Frontend:** React, Vite, TypeScript, Recharts, plain CSS
- **Backend:** Python, FastAPI, numpy, scipy, pgmpy, shap, ortools
- **Database:** PostgreSQL
- **LLM:** Groq (llama-3.3-70b-versatile)

## Build sections

Work proceeds in numbered sections with checkpoints after each:

1. Project scaffold (this section)
2. Database + synthetic data generator
3. Risk engine + unit tests
4. FastAPI endpoints ✓
5. React frontend scaffold ✓
6. Wire modules to API ✓
7. Deployment (Vercel + Render/Railway) ✓

Full step-by-step guide: **[DEPLOYMENT.md](./DEPLOYMENT.md)**

## API endpoints (Section 4)

OpenAPI interactive docs: http://localhost:8000/docs

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check (warm-up for deployment) |
| GET | `/api/risk/summary` | Enterprise risk score, ALE, VaR95, critical vulns, 12-month trend |
| GET | `/api/risk/drivers` | SHAP-attributed risk driver breakdown |
| GET | `/api/assets/graph` | Asset dependency graph with chokepoint flags |
| POST | `/api/simulate` | What-if simulation `{mfa_coverage, patch_sla_days, edr_coverage, budget}` |
| POST | `/api/optimize` | Investment knapsack optimizer `{budget}` |
| GET | `/api/grc/controls` | Control effectiveness + framework mappings |
| GET | `/api/grc/evidence-feed` | Recent control evidence entries |
| GET | `/api/risk-acceptances` | List risk acceptances |
| POST | `/api/risk-acceptances` | Create risk acceptance |
| GET | `/api/compliance/frameworks` | Framework coverage % (ISO 27001, NIST CSF, RBI CSF, SEBI CSCRF) |
| POST | `/api/copilot/ask` | Grounded AI copilot `{question}` |

Run API tests: `pytest tests/test_api.py -v`

## Frontend API wiring (Section 6)

Set `VITE_API_URL=http://localhost:8000` in `frontend/.env`. Each dashboard module fetches live data:

| Module | API endpoint(s) |
|--------|-----------------|
| Command Center | `GET /api/risk/summary` |
| Risk Drivers | `GET /api/risk/drivers` |
| Asset Graph | `GET /api/assets/graph` |
| Financial Exposure | `GET /api/risk/summary` (exceedance curve) |
| What-If Simulator | `POST /api/simulate` (debounced 400ms) |
| Investment Optimizer | `POST /api/optimize` |
| GRC & Compliance | `GET /api/grc/controls`, `/evidence-feed` (30s poll), `/compliance/frameworks` |
| Risk Acceptance | `GET/POST /api/risk-acceptances` |
| Reports | `GET /api/risk/summary`, `/compliance/frameworks` |
| AI Copilot | `POST /api/copilot/ask` |
| Landing hero stats | `GET /api/risk/summary` |
