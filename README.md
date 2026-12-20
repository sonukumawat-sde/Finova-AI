# Finova AI

**AI-Powered Personal Finance & Expense Management Platform**

A full-stack expense tracker that turns everyday **English and Hinglish** text (e.g., `"ordered masala dosa for dinner 180"`, `"dost ke sath chai tapri 40"`) into structured, validated financial records across both a React web app and a Twilio WhatsApp webhook — using a 3-tier hybrid pipeline (**Groq LLM + FastAPI ML Classifier + Deterministic Fallback**).

[**Live Demo**](https://finova-ai-three.vercel.app) · [**Backend Health**](https://finova-backend-aczp.onrender.com/health) · [**API Docs**](docs/API.md) · [**Screenshot Guide**](docs/screenshots/README.md)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://finova-ai-three.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render-46E3B7?logo=render&logoColor=black)](https://finova-backend-aczp.onrender.com/health)
[![CI](https://github.com/sonukumawat-sde/Finova-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/sonukumawat-sde/Finova-AI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Free-tier note:** The backend runs on Render's free tier and sleeps after inactivity; the first request after idle may take ~30–50 seconds to wake up.

---

## Why I Built This

Manual expense tracking creates friction, so most users stop logging small daily purchases. Finova AI removes that friction by letting users type natural-language messages instead of filling long forms — while demonstrating full-stack system design, secure cookie-based authentication, integer minor-unit accounting, resilient AI/ML fallback architecture, and honest model evaluation.

---

## Key Features

- **Hybrid AI & ML Expense Parsing:** Extracts amount, currency, category, date, and note from English & Hinglish messages via Groq LLM (`llama-3.1-8b-instant`), a FastAPI `TF-IDF + MultinomialNB` classifier, and a deterministic keyword/regex fallback.
- **Expense & Transaction Management:** Full CRUD stored in integer minor units (`amountMinor`), search (`escapeRegex`), category/source (`web`/`whatsapp`)/date filters, sorting, pagination, and formula-safe RFC 4180 CSV export.
- **Budgets & Alerts:** Monthly budgets computed live via currency-scoped MongoDB `$sum` aggregation with uncapped utilization %, `warning` (≥ 80%), and `exceeded` alerts.
- **Analytics & Multi-Currency:** Interactive Recharts trend, donut, and bar views with today's spend KPI. Supports `INR`, `USD`, `EUR`, `GBP`, and `AED` without blindly summing mixed currencies together.
- **WhatsApp Integration (Backend Ready):** Twilio webhook protected with constant-time HMAC-SHA1 verification, 6-digit OTP phone verification (`phoneOtpAttempts` tracking), `MessageSid` idempotency checked *before* `undo`/`category:` commands, and XML-escaped TwiML responses.
- **Security & Auth:** `httpOnly` JWT access (15m) + refresh (30d) cookies (`HS256` pinned), SHA-256 hashed `RefreshToken` rotation with reuse detection, `tokenVersion` revocation, CSRF origin checks (fail-closed in production), Helmet, CORS allowlist, and per-route rate limits.
- **Responsive UX:** Light/dark/system themes, route-level `React.lazy` code splitting, `ErrorBoundary`, `404` page, and accessible confirmation dialogs.

---

## System Architecture

```mermaid
flowchart LR
  User["User (Browser)"] --> UI["React 18 + Vite + TS<br/>(Vercel)"]
  UI -->|"/api/v1/* (httpOnly Cookies)"| API["Node.js / Express 4 ESM<br/>(Render)"]
  WA["Twilio WhatsApp Webhook"] -->|"POST + HMAC-SHA1"| API
  API --> DB[("MongoDB Atlas<br/>User, Expense, Budget, RefreshToken")]
  API -->|"JSON mode extraction"| GROQ["Groq LLM API<br/>(llama-3.1-8b-instant)"]
  API -->|"POST /predict & GET /health"| ML["Python FastAPI ML Service<br/>(TF-IDF + MultinomialNB)"]
```

### AI Expense Processing Flow

Both web parsing (`POST /api/v1/expenses/parse`) and WhatsApp ingestion (`POST /api/v1/whatsapp/webhook`) share the same `parseHybrid` pipeline (`backend/src/controllers/expenseController.js`):

```mermaid
sequenceDiagram
  autonumber
  actor U as User (Web / WhatsApp)
  participant API as Express Backend (parseHybrid)
  participant ML as FastAPI ML Service
  participant LLM as Groq LLM
  participant DET as Deterministic Fallback
  participant DB as MongoDB

  U->>API: Natural-language expense text (<= 500 chars)
  par Parallel ML classification
    API->>ML: POST /predict (3.5s timeout)
    ML-->>API: category, confidence, top-3 probabilities
  and Primary structured extraction
    opt GROQ_API_KEY configured
      API->>LLM: JSON extraction inside <expense_message> tags
      LLM-->>API: amount, currency, category, date, description
    end
  end
  alt Groq unavailable, skipped, or invalid amount
    API->>DET: Word-boundary regex + English/Hinglish keywords
    DET-->>API: Base parsed fields
  end
  API->>API: Fuse ML category by confidence thresholds & validate
  alt Web flow
    API-->>U: Preview + confidence + requiresConfirmation
    U->>API: Confirm & POST /expenses
  end
  API->>DB: Save Expense (integer amountMinor)
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript 5, Vite 5, Tailwind CSS 3, React Router 6, TanStack Query 5, Recharts 2, React Hook Form, Zod, Axios |
| **Backend** | Node.js (ESM), Express 4, `express-validator`, `express-rate-limit`, Helmet, CORS, `bcryptjs`, `jsonwebtoken` (HS256) |
| **Database** | MongoDB Atlas, Mongoose 8 (minor-unit integers, `$sum` aggregations, compound/sparse-unique/TTL indexes) |
| **AI & ML** | Groq SDK (`llama-3.1-8b-instant`), Python 3.14 (≥ 3.11), FastAPI, Pydantic v2, scikit-learn `1.10.0` (`TF-IDF + MultinomialNB`) |
| **Messaging** | Twilio Node SDK, HMAC-SHA1 signature verification, XML-escaped TwiML |
| **Testing & CI** | Vitest (`backend`), pytest + `httpx` (`ml-service`), ESLint + TypeScript, GitHub Actions |
| **Infra & Hosting** | Vercel (`frontend`), Render (`backend` + ML config), MongoDB Atlas, Docker & Docker Compose |

---

## Live Deployment

| Service | Platform | Status | URL / Config |
| --- | --- | --- | --- |
| **Frontend SPA** | Vercel | Live (`200 OK`) | [finova-ai-three.vercel.app](https://finova-ai-three.vercel.app) |
| **Backend API** | Render | Live (`200 OK`) | [finova-backend-aczp.onrender.com](https://finova-backend-aczp.onrender.com/health) · [`/ready`](https://finova-backend-aczp.onrender.com/ready) |
| **Database** | MongoDB Atlas | Connected | `M0` cluster verified via `/ready` |
| **ML Microservice** | Render (Docker) | Config ready | [`render.yaml`](render.yaml) · [`ml-service/Dockerfile`](ml-service/Dockerfile) |
| **CI Pipeline** | GitHub Actions | Active | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |

*Cross-origin cookie note:* Because the frontend (`vercel.app`) and backend (`onrender.com`) use separate domains, strict browsers such as Safari may block third-party `httpOnly` cookies unless served behind a same-origin proxy rewrite or shared custom domain.

---

## Verified Metrics & Engineering Quality

All numbers below come directly from executed checks and saved artifacts — no fabricated uptime, latency, or user metrics.

| Metric | Verified Result | Verification Type |
| --- | --- | --- |
| **Backend tests** | **20 / 20 passed** (5/5 files) | Vitest unit + mocked `axios` contract tests |
| **ML service tests** | **7 / 7 passed** | FastAPI `TestClient` (`pytest`) |
| **Frontend TypeScript** | **0 errors** | `tsc --noEmit` (`strict: false`) |
| **Frontend ESLint** | **0 errors, 0 warnings** | `eslint --max-warnings 0` |
| **Initial JS bundle size** | **`1,114.83 kB` → `374.90 kB`** (**~66% smaller**) | Route-level `React.lazy` splitting (`vite build`; lazy `PieChart` chunk `414.02 kB`) |
| **ML training dataset** | **5,400 unique samples** across **12 categories** | Reproducible synthetic dataset (`seed=42`) |

### Engineering Highlights

- **Minor-unit financial math:** Stores money as positive integer `amountMinor` values with schema validation to avoid floating-point drift.
- **Session hardening:** No JWTs in `localStorage`; pure `httpOnly` cookies, SHA-256 refresh-token hashing, rotation reuse detection, and `tokenVersion` invalidation.
- **Resilient degradation:** Groq timeout (`10s` web / `6.5s` with `0` retries on WhatsApp) + `3.5s` ML timeout + deterministic fallback keep expense logging working when external APIs fail.
- **Idempotent webhooks:** Checks sparse-unique `MessageSid` before `undo`/`category:` commands so Twilio retries cannot mutate twice.
- **Security hygiene:** Prompt-injection delimiter stripping (`<expense_message>`), regex escaping, CSV formula-injection neutralization, CSRF fail-closed check in production, and startup env validation (`backend/src/config/env.js`). *(Not independently penetration-tested.)*

---

## Machine Learning Evaluation (Honest Baseline)

The ML classifier uses `TfidfVectorizer(max_features=5000, ngram_range=(1, 2), stop_words="english", min_df=2, max_df=0.95)` + `MultinomialNB(alpha=0.5)` across 12 categories (`food`, `groceries`, `transport`, `shopping`, `entertainment`, `health`, `education`, `rent`, `bills`, `utilities`, `travel`, `other`).

Instead of reporting inflated synthetic scores, [`ml-service/training/evaluate_model.py`](ml-service/training/evaluate_model.py) measures template leakage and tests a separate **120-sample hand-written out-of-distribution (OOD)** set ([`independent_eval.csv`](ml-service/datasets/independent_eval.csv)):

| Evaluation Set | Samples | Accuracy | Macro F1 | Notes |
| --- | ---: | ---: | ---: | --- |
| Synthetic random split | 1,080 | 100.00% | 1.0000 | **Inflated:** `90.28%` base-core template overlap |
| **Independent OOD — Overall** | **120** | **62.50%** | **0.6487** | Realistic baseline (`45 / 120` misclassified) |
| Independent OOD — English | 48 | 77.08% | 0.7815 | Solid secondary signal with confidence thresholds |
| Independent OOD — Hinglish | 48 | 75.00% | 0.7355 | Comparable to English for Romanized phrasing |
| **Independent OOD — Hindi (Devanagari)** | **24** | **8.33%** | **0.0133** | **Not supported** (`0` Devanagari training samples) |

> **Key limitation:** Unseen Devanagari/OOV inputs collapse to all-zero vectors and tie-break alphabetically to `"bills"` under equal class priors. Future improvement: add Devanagari training data, `char_wb` n-grams, and explicit OOD abstention evaluated on a fresh held-out dataset.

---

## Screenshots

Screenshots using synthetic demo data can be added to [`docs/screenshots/`](docs/screenshots/) following [`docs/screenshots/README.md`](docs/screenshots/README.md) (`dashboard.png`, `ai-parser.png`, `transactions.png`, `budget.png`, `analytics.png`, `whatsapp-settings.png`, `mobile-dashboard.png`, `dark-mode.png`).

---

## Project Structure

```text
Finova-AI/
├── .github/workflows/ci.yml   # CI: backend, frontend & ML service checks
├── backend/                   # Express 4 ESM API, Mongoose models, Vitest tests (20)
├── frontend/                  # React 18 + Vite + TS + Tailwind SPA, vercel.json
├── ml-service/                # FastAPI service, trainer, OOD evaluator, Dockerfile, pytest (7)
├── docs/                      # API.md, screenshots guide, audit & verification reports
├── docker-compose.yml         # Local MongoDB + ML service + backend
├── render.yaml                # Render Blueprint configuration
├── FINOVA_SETUP_GUIDE.md      # Detailed Windows troubleshooting guide
└── LICENSE                    # MIT License
```

---

## Local Development

**Prerequisites:** Node.js ≥ 18, Python ≥ 3.11 (verified on `3.14.3`), MongoDB (local or Atlas).

```powershell
# 1. Clone and copy env templates
git clone https://github.com/sonukumawat-sde/Finova-AI.git
cd Finova-AI
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
copy ml-service\.env.example ml-service\.env
# Fill MONGODB_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (must differ) in backend\.env

# 2. ML Service (port 8000) — optional, falls back cleanly if stopped
cd ml-service && pip install -r requirements.txt -r requirements-dev.txt
py datasets/generate_training_data.py && py training/train_model.py && py training/evaluate_model.py
py -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# 3. Backend API (port 5000)
cd backend && npm install && npm run dev

# 4. Frontend UI (port 5173)
cd frontend && npm install && npm run dev
```

*(On macOS/Linux, replace `py` with `python3` and `copy` with `cp`.)*

### Run Tests & Checks

```powershell
cd backend && npm test
cd frontend && npx tsc --noEmit && npm run lint && npm run build
cd ml-service && py training/evaluate_model.py && py -m pytest tests/
```

---

## API Overview

Full endpoint documentation, parameters, and validation rules live in **[`docs/API.md`](docs/API.md)**:

- **Health:** `GET /health`, `GET /ready`
- **Auth:** `POST /api/v1/auth/{register,login,refresh,logout}`, `GET /api/v1/auth/me`
- **Users:** `GET|PATCH /api/v1/users/profile`, `PATCH /preferences`, `PATCH /password`, `POST /whatsapp/{link,verify}`, `DELETE /account`
- **Expenses & AI:** `GET|POST /api/v1/expenses`, `GET|PATCH|DELETE /:id`, `POST /parse`, `GET /ml-status`, `GET /export`
- **Budgets & Analytics:** `GET|POST /api/v1/budgets`, `GET /budgets/status`, `GET /analytics`, `GET /analytics/budget-status`
- **WhatsApp:** `POST /api/v1/whatsapp/{webhook,status,send}`, `GET /config`
- **ML Service:** `GET /health`, `POST /predict`, `POST /predict/batch`, `GET /categories`, `GET /model/info`

---

## Author

**Sonu Kumawat** — Software Developer | Full-Stack Development | AI/ML

- GitHub: [github.com/sonukumawat-sde](https://github.com/sonukumawat-sde)
- LinkedIn: [linkedin.com/in/sonukumawat](https://www.linkedin.com/in/sonukumawat/)

## License

MIT — see [`LICENSE`](LICENSE).
