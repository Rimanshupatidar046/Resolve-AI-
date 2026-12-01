# ResolveAI — Grievance Root-Cause Intelligence & Repeat-Complaint Prevention

ResolveAI is an enterprise grievance intelligence platform built to uncover the systemic root causes behind recurring complaints and drive verifiable preventive interventions.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React
- **Backend:** FastAPI, Pydantic v2, Uvicorn
- **Database:** Supabase (PostgreSQL)
- **AI Engine:** Google Gemini API (`google-genai` SDK — `gemini-3.8-flash` Interactions API structured JSON outputs + `gemini-embedding-001` semantic clustering & cosine similarity)
- **Deployment:** Vercel (Frontend) & Render (Backend)

---

## Project Folder Structure

```text
Rimanshu/
├── .gitignore
├── README.md
├── render.yaml                             # Render Web Service deployment blueprint
├── backend/
│   ├── .env.example                        # Environment variable template (no real secrets)
│   ├── Procfile
│   ├── requirements.txt
│   ├── runtime.txt
│   ├── supabase/
│   │   └── schema.sql                      # PostgreSQL tables, indexes & triggers
│   ├── tests/
│   │   └── test_api.py                     # Automated unit & API route tests
│   └── app/
│       ├── __init__.py
│       ├── config.py                       # Safe .env loader & runtime settings
│       ├── database.py                     # Supabase client & readiness probe
│       ├── main.py                         # FastAPI app, CORS & router wiring
│       ├── models/
│       │   └── schemas.py                  # Pydantic v2 request/response & Gemini schemas
│       ├── routers/
│       │   ├── ai.py                       # Triage, root-cause scan, intelligence Q&A, logs
│       │   ├── analytics.py                # Overview KPIs, trends, department & CSV export
│       │   ├── complaints.py               # CRUD, tracking lookup, auto-triage
│       │   ├── health.py                   # /api/health, /api/setup/schema, /api/setup/seed
│       │   ├── prevention.py               # Prevention Center CRUD & Gemini CAPA playbooks
│       │   └── reports.py                  # Executive reports, Markdown/CSV export, Gemini brief
│       └── services/
│           ├── analytics_service.py        # Aggregations, monthly trends & report builders
│           ├── gemini_service.py           # Live Gemini Interactions & Embeddings client
│           └── seed_data.py                # Multi-department sample grievances (un-analyzed)
└── frontend/
    ├── .env.example                        # VITE_API_URL template for Vercel
    ├── index.html
    ├── package.json
    ├── vercel.json                         # SPA routing rewrite config for Vercel
    ├── vite.config.js                      # Vite dev proxy & Rolldown chunk splitting
    └── src/
        ├── App.jsx
        ├── index.css                       # Minimalist editorial design tokens
        ├── main.jsx
        ├── api/
        │   └── client.js                   # Typed fetch wrapper & structured error handling
        ├── constants/
        │   └── options.js                  # Departments, locations, statuses & severities
        ├── components/
        │   ├── common/
        │   │   ├── EmptyState.jsx
        │   │   ├── LogoMark.jsx
        │   │   ├── StatCard.jsx
        │   │   ├── StatusBadge.jsx
        │   │   └── SystemSetupBanner.jsx
        │   ├── landing/
        │   │   ├── AboutSection.jsx
        │   │   ├── FeaturesSection.jsx
        │   │   ├── HeroVisual.jsx
        │   │   ├── HowItWorksSection.jsx
        │   │   └── ProblemSection.jsx
        │   └── layout/
        │       ├── DashboardLayout.jsx     # Dark top bar + light-grey sidebar + mobile drawer
        │       └── PublicHeader.jsx
        └── pages/
            ├── LandingPage.jsx             # /
            ├── SubmitGrievancePage.jsx     # /submit
            ├── TrackComplaintPage.jsx      # /track
            └── dashboard/
                ├── AIIntelligencePage.jsx  # /dashboard/ai-intelligence
                ├── AnalyticsPage.jsx       # /dashboard/analytics
                ├── ComplaintsPage.jsx      # /dashboard/complaints
                ├── OverviewPage.jsx        # /dashboard
                ├── PreventionCenterPage.jsx# /dashboard/prevention
                ├── ReportsPage.jsx         # /dashboard/reports
                ├── RootCausePage.jsx       # /dashboard/root-cause
                └── SettingsPage.jsx        # /dashboard/settings
```

---

## Local Setup Instructions

### 1. Supabase Database Setup
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard and run the contents of [`backend/supabase/schema.sql`](backend/supabase/schema.sql).
3. Copy your project credentials from **Project Settings → API** (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).

### 2. Backend Setup (FastAPI)
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
*(On macOS/Linux replace `.venv/Scripts/python.exe` with `.venv/bin/python`.)*

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173` (or `5174` if `5173` is busy). Vite proxies `/api/*` requests directly to FastAPI.

### 4. Verify Tests & Build
```bash
# Backend unit & API tests
cd backend && .venv/Scripts/python.exe -m pytest -v

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

---

## API Documentation

### System & Setup
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Checks Supabase connection, schema readiness, and Gemini API key presence |
| `GET` | `/api/setup/schema` | Returns `backend/supabase/schema.sql` text |
| `POST` | `/api/setup/seed` | Inserts 22 multi-month sample grievances (AI columns blank until analyzed) |

### Complaints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/complaints` | List grievances with `q`, `department`, `status`, `severity`, `is_repeat` filters |
| `GET` | `/api/complaints/{id}` | Retrieve complaint details, linked root cause, and similar cluster items |
| `GET` | `/api/complaints/track/{tracking_code}` | Public grievance tracking lookup (`RS-2026-XXXX`) |
| `POST` | `/api/complaints` | Create grievance (runs live Gemini triage + similarity check if `auto_analyze=true`) |
| `PATCH` | `/api/complaints/{id}` | Update `status`, `severity`, `department`, or `root_cause_id` |
| `DELETE` | `/api/complaints/{id}` | Delete grievance record |

### AI Intelligence & Root Cause Analysis
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ai/analyze-complaint/{id}` | Run Gemini 3.8 Flash triage + `gemini-embedding-001` similarity check on one record |
| `POST` | `/api/ai/scan-root-causes` | Embed active complaints, cluster by cosine similarity, and synthesize causal chains |
| `GET` | `/api/ai/root-causes` | List synthesized root-cause clusters with linked supporting complaints |
| `POST` | `/api/ai/query` | Ask natural-language questions grounded strictly in Supabase records |
| `GET` | `/api/ai/logs` | View persistent Gemini inference audit trail and token usage |

### Prevention Center
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/prevention` | List preventive recommendations enriched with root cause and supporting complaints |
| `POST` | `/api/prevention` | Create a manual preventive recommendation (`status: pending`) |
| `POST` | `/api/prevention/generate` | Generate AI preventive playbook from one `root_cause_id` via Gemini |
| `POST` | `/api/prevention/generate-all` | Auto-generate AI preventive plans for all uncovered root causes |
| `PATCH` | `/api/prevention/{id}` | Update status (`pending`, `under_review`, `approved`, `implemented`) or checklist |
| `DELETE` | `/api/prevention/{id}` | Delete recommendation |

### Analytics & Reports
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/analytics/overview?days=30` | KPIs, weekly/daily/monthly trends, department metrics, locations, recurring issues |
| `GET` | `/api/analytics/export` | Download raw complaints CSV |
| `GET` | `/api/reports/summary?days=30&department=All` | Full structured governance report (stats, recurring issues, root causes, prevention, dept SLA) |
| `POST` | `/api/reports/executive-brief` | Generate Gemini executive narrative brief grounded in current report summary |
| `GET` | `/api/reports/export?format=markdown\|csv` | Export report as Markdown or Department Performance CSV |

---

## Security Practices

- All secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`) remain strictly server-side in `backend/.env` or platform secret managers.
- `.gitignore` excludes `.env`, `.env.*`, `.venv/`, and build outputs.
- Zero hardcoded keys exist in `frontend/` or `backend/`; the frontend never calls Gemini directly or embeds private keys.
- When required environment keys are absent, AI and DB routes fail transparently with HTTP `503` (`GEMINI_NOT_CONFIGURED` / `SUPABASE_NOT_CONFIGURED`) rather than returning fabricated AI output.

---

## Deployment Instructions

### Backend on Render
1. Push the repository to GitHub/GitLab.
2. In Render, choose **New → Blueprint** and select this repository (`render.yaml` is preconfigured with `rootDir: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and health check `/api/health`).
3. Set the secret environment variables in Render Dashboard:
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `FRONTEND_ORIGIN` (your Vercel URL, e.g. `https://resolveai.vercel.app`)
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health`.

### Frontend on Vercel
1. In Vercel, import the repository and set **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
4. `frontend/vercel.json` ensures all client-side routes (`/dashboard/*`, `/submit`, `/track`) rewrite cleanly to `/index.html`.
5. Update `FRONTEND_ORIGIN` on Render with your deployed Vercel domain if needed.

---

## End-to-End Demo Workflow

1. **System Setup (`/dashboard/settings`)**: Confirm Supabase schema readiness and Gemini API connectivity, then click **Seed Sample Grievances** to populate 22 multi-department records across recent months.
2. **Intake & Live Triage (`/submit`)**: Submit a new grievance (e.g., Water Department morning outage in North District) and copy the issued `RS-2026-XXXX` tracking code.
3. **Root-Cause Discovery (`/dashboard/root-cause`)**: Click **Scan Complaints with Gemini** to run `gemini-embedding-001` clustering and `gemini-3.8-flash` causal chain synthesis.
4. **Prevention Generation (`/dashboard/prevention`)**: Click **Generate AI Action** or **Auto-Generate All** to produce preventive recommendations with problem, underlying cause, priority, expected impact, and supporting complaints. Move plans through `Pending → Under Review → Approved → Implemented`.
5. **AI Q&A & Analytics (`/dashboard/ai-intelligence` & `/dashboard/analytics`)**: Ask natural-language operational questions with complaint citations and inspect monthly/department/location charts.
6. **Governance Reporting (`/dashboard/reports`)**: Generate a Gemini Executive Brief and export Markdown, CSV, or printable PDF reports.
