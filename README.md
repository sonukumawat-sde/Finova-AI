# Finova AI

**Finova AI — AI-Powered Personal Finance & Expense Management Platform**

A full-stack personal expense tracking platform that turns natural-language English and Hinglish expense messages into structured, validated transactions across both a React web application and a Twilio WhatsApp webhook — powered by a three-tier hybrid pipeline combining Groq LLM extraction, a FastAPI `TF-IDF + MultinomialNB` classifier, and a deterministic fallback parser.

[![CI](https://github.com/sonukumawat-sde/Finova-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/sonukumawat-sde/Finova-AI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js ESM](https://img.shields.io/badge/Node.js-Express%204%20ESM-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.14-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.10.0-F7931E?logo=scikitlearn&logoColor=white)

> **Live Demo:** Not deployed yet. Deployment configurations (`render.yaml`, `frontend/vercel.json`, `docker-compose.yml`, and `ml-service/Dockerfile`) are included in the repository; see [Deployment](#deployment).

---

## Project Preview

Actual application screenshots are not yet committed to avoid including fabricated visuals or mockups. Place real captures using synthetic demo data into [`docs/screenshots/`](docs/screenshots/) following the [Screenshot Capture Guide](docs/screenshots/README.md):

| View | Planned File | Description |
| --- | --- | --- |
| Dashboard (Light) | `docs/screenshots/dashboard.png` | KPI summary, today's spend, spending trends, budget alert status, and live ML status indicator |
| AI Expense Parser | `docs/screenshots/ai-parser.png` | Natural-language input, parsed preview, category confidence, and confirmation step |
| Transactions | `docs/screenshots/transactions.png` | Searchable, filterable, sortable, paginated ledger with CSV export |
| Budget Monitoring | `docs/screenshots/budget.png` | Monthly budget limit, currency-scoped utilization bar, and alert thresholds |
| Financial Analytics | `docs/screenshots/analytics.png` | Trend, donut, and bar visualizations with period filters |
| WhatsApp Settings | `docs/screenshots/whatsapp-settings.png` | Phone linking and 6-digit OTP verification flow |
| Mobile Responsive | `docs/screenshots/mobile-dashboard.png` | `390 × 844` responsive layout and navigation drawer |
| Dark Mode | `docs/screenshots/dark-mode.png` | Dashboard rendered with the dark theme |

---

## Problem & Solution

**The Problem**  
Most personal expense trackers fail because manual logging creates daily friction: users must open an app, select a category, pick a date, choose a currency, and type a note for every small purchase. Over time, entries are skipped and monthly budgets stop reflecting reality.

**The Solution**  
Finova AI lets users log expenses the way they naturally write them — for example, `"ordered masala dosa for dinner 180"` or `"dost ke sath chai tapri 40"` — via either the web interface or WhatsApp. Behind the scenes, the backend orchestrates structured LLM extraction, a local scikit-learn classification microservice, and deterministic regex/keyword parsing so expense extraction degrades gracefully when external APIs are unavailable or unconfigured.

Unlike a basic CRUD expense tracker, Finova AI integrates:

- Unified **Web + WhatsApp** ingestion sharing a single parsing pipeline
- **Integer minor-unit accounting** (`amountMinor`) and **currency-scoped MongoDB aggregation** to avoid floating-point drift and mixed-currency summing errors
- **Reproducible ML training and honest out-of-distribution (OOD) evaluation** disclosing real limitations instead of inflating synthetic scores
- **Defense-in-depth session security** using `httpOnly` JWT cookies, hashed refresh-token rotation with reuse detection, CSRF origin validation, and Twilio HMAC verification

---

## Core Features

- **AI & Natural Language Processing**
  - Parses English and Hinglish expense text into `{ amount, currency, category, date, note }` via `POST /api/v1/expenses/parse`.
  - Combines Groq LLM (`llama-3.1-8b-instant`, JSON mode) with a FastAPI ML classifier (`TF-IDF + MultinomialNB`) and a deterministic rule-based fallback.
  - Flags low-confidence or `"other"` predictions with `requiresConfirmation: true` and returns top-3 ML category probabilities for user review before saving.
- **Expense and Transaction Management**
  - Full CRUD backed by integer minor units (`amountMinor`), strict category allowlists (12 categories), and compound MongoDB indexes.
  - Server-side search (`escapeRegex`), category/source (`web`/`whatsapp`)/date-range filtering, sorting (`newest`/`oldest`/`highest`/`lowest`), and pagination.
  - RFC 4180 CSV export with leading-whitespace formula-injection neutralization (`/^\s*[=+\-@\t\r]/`).
- **Financial Analytics**
  - Aggregated category breakdowns, spending trends, today's spend KPI, and period filtering rendered with Recharts.
  - Lazy-loaded chart chunking to keep the initial JavaScript payload small.
- **Budget Monitoring**
  - Monthly budget upsert per user (`unique { userId, month, year }`) with live spending computed via MongoDB `$sum` aggregation.
  - Uncapped utilization percentage, `normal` / `warning` (≥ 80%) / `exceeded` alert states, and strict scoping to the budget's currency.
- **WhatsApp Integration**
  - Twilio webhook (`/api/v1/whatsapp/webhook`) verified with constant-time HMAC-SHA1 (`crypto.timingSafeEqual`).
  - 6-digit OTP phone verification (hashed, 10-minute expiry, attempt tracking via `phoneOtpAttempts`) prior to enabling webhook logging.
  - Atomic idempotency using sparse-unique `externalMessageId` (`MessageSid`) checked *before* `undo` and `category: <name>` reply commands, plus XML-escaped TwiML responses.
  - Outbound `POST /api/v1/whatsapp/send` restricted strictly to the authenticated user's own verified phone number.
- **Authentication and Security**
  - `httpOnly` JWT access (15 min) and refresh (30 day) cookies pinned to `HS256`.
  - SHA-256 hashed server-side `RefreshToken` rotation with TTL expiry, reuse detection, and `tokenVersion` global revocation on password change.
  - CSRF `Origin` / `Referer` / `Sec-Fetch-Site` checks (fail-closed in production when absent), Helmet headers, strict CORS allowlist, per-route rate limiters, and `express-validator` schemas.
- **User Experience**
  - Responsive React 18 interface with light/dark/system themes (`prefers-color-scheme` aware).
  - Route-level code splitting (`React.lazy` + `Suspense`), `ErrorBoundary`, `404` page, accessible `ConfirmDialog`, and live ML health status badge.
- **Multi-Currency Support**
  - Supports `INR`, `USD`, `EUR`, `GBP`, and `AED` across parsing, storage, validation, and formatting.
  - Budget aggregation and analytics respect currency boundaries instead of blindly summing different currencies together (no live FX conversion).

---

## System Architecture

```mermaid
flowchart LR
  User["Browser User"] --> UI["React 18 + Vite + TypeScript<br/>(httpOnly Cookie Auth)"]
  UI -->|"/api/v1/* (credentials)"| API["Node.js / Express 4 API<br/>(JavaScript ESM)"]
  WA["Twilio WhatsApp<br/>Webhook"] -->|"POST + HMAC-SHA1"| API
  API --> DB[("MongoDB<br/>User, Expense, Budget,<br/>RefreshToken")]
  API -->|"JSON mode extraction"| GROQ["Groq LLM API<br/>(llama-3.1-8b-instant)"]
  API -->|"HTTP /predict & /health"| ML["Python FastAPI ML Service<br/>(TF-IDF + MultinomialNB)"]
```

### Service Responsibilities

- **Frontend (`frontend/`)**: Renders the 10-route SPA (`/login`, `/register`, `/`, `/transactions`, `/transactions/new`, `/transactions/:id/edit`, `/parse`, `/budget`, `/analytics`, `/settings`, plus `404`), manages server state with TanStack Query, enforces route protection, and sends credentialed requests without storing JWTs in `localStorage`.
- **Backend API (`backend/`)**: Single trust boundary handling authentication, CSRF checks, rate limiting, input validation, budget/analytics MongoDB aggregations, CSV export, Twilio HMAC verification, OTP verification, and 3-tier expense parsing orchestration.
- **Database (MongoDB / Mongoose 8)**: Stores `User`, `Expense`, `Budget`, and SHA-256 hashed `RefreshToken` documents with TTL expiry and compound indexes (`{ userId, transactionDate }`, `{ userId, source, createdAt }`, unique `{ userId, month, year }`, sparse-unique `externalMessageId`).
- **AI Service (Groq API)**: Extracts structured expense fields from free-form English and Hinglish text inside `<expense_message>` prompt-injection delimiters using `response_format: { type: 'json_object' }`.
- **ML Microservice (`ml-service/`)**: Serves a scikit-learn `Pipeline` (`TfidfVectorizer` + `MultinomialNB`) behind FastAPI with Pydantic v2 validation, exposing `/health`, `/predict`, `/predict/batch`, `/categories`, and `/model/info`.
- **Messaging (Twilio WhatsApp)**: Sends inbound webhook events and delivery callbacks to signed backend endpoints; outbound sends are restricted to the logged-in user's verified number.

---

## AI Expense Processing Pipeline

Both the web parser (`POST /api/v1/expenses/parse`) and the WhatsApp webhook (`POST /api/v1/whatsapp/webhook`) share the same `parseHybrid` orchestrator in `backend/src/controllers/expenseController.js`.

```mermaid
sequenceDiagram
  autonumber
  actor U as User (Web or WhatsApp)
  participant API as Express Backend (parseHybrid)
  participant ML as FastAPI ML Service
  participant LLM as Groq LLM (llama-3.1-8b-instant)
  participant DET as Deterministic Fallback Parser
  participant DB as MongoDB

  U->>API: Expense text (max 500 chars)
  par Parallel ML classification
    API->>ML: POST /predict (3.5s timeout)
    ML-->>API: category, confidence, all_probabilities (or null on failure)
  and Primary structured extraction
    opt GROQ_API_KEY configured
      API->>LLM: JSON extraction inside <expense_message> tags
      LLM-->>API: Structured fields (amount, currency, category, date, description)
    end
  end
  alt Groq unavailable, skipped, or returned invalid/non-positive amount
    API->>DET: Word-boundary regex & English/Hinglish keyword parser
    DET-->>API: Base parsed fields (or null if no valid positive amount)
  end
  API->>API: Fuse ML category by confidence thresholds & validate ranges
  alt Web flow (/expenses/parse)
    API-->>U: Preview + confidence + top-3 ML categories + requiresConfirmation
    U->>API: User confirms and submits POST /expenses
    API->>DB: Persist Expense (amountMinor integer)
  else WhatsApp flow (/whatsapp/webhook)
    API->>DB: Persist Expense (source: whatsapp, externalMessageId)
    API-->>U: XML-escaped TwiML confirmation
  end
```

### Fallback & Category Fusion Rules

1. **Input sanitization:** Trims text to 500 characters and strips `</expense_message>` tags before sending to Groq.
2. **Groq primary extraction:** Runs with `temperature: 0`, `max_tokens: 250`, JSON mode, and a `10s` timeout (`6.5s` with `0` retries for WhatsApp webhooks to stay under Twilio's `15s` webhook limit).
3. **Deterministic fallback:** Activated whenever Groq is unconfigured, times out, fails, or returns an invalid/non-positive amount. Rejects explicit negative amounts (including parenthesized forms like `(-500)`), strips ISO dates/sector numbers so they are not confused with amounts, supports word-boundary English and Hinglish keywords (`khana`, `chai`, `sabzi`, `doodh`, `kiraya`, `bijli`, `dawa`, `kapde`, `aaj`, `kal`), and detects `INR`, `USD`, `EUR`, `GBP`, and `AED`.
4. **ML category fusion:** Calls FastAPI `/predict` in parallel (`3.5s` timeout). If the ML response is available and not `"other"`, it overrides:
   - a deterministic `"other"` category when `confidence >= 0.35`,
   - a deterministic non-`"other"` category when `confidence >= 0.65`, or
   - a Groq `"other"` category when `confidence >= 0.50`.
   The returned `parser` label transparently identifies which tier produced the result: `groq`, `groq+ml`, `ml`, or `deterministic`.

### Example Inputs (From Repository Evaluation Dataset)

| Input | Language | Target Category |
| --- | --- | --- |
| `"ordered masala dosa for dinner 180"` | English | `food` |
| `"samosa and cold drink 45"` | English | `food` |
| `"raat ko bahar khana khaya 320"` | Hinglish | `food` |
| `"dost ke sath chai tapri 40"` | Hinglish | `food` |

---

## Technology Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 18, TypeScript 5, Vite 5, Tailwind CSS 3, React Router 6, TanStack Query 5, Recharts 2, React Hook Form, Zod, Axios, Lucide React, Sonner |
| **Backend** | Node.js (ESM), Express 4, `express-validator`, `express-rate-limit`, Helmet, CORS, `cookie-parser`, Morgan, `bcryptjs`, `date-fns`, Axios |
| **Database** | MongoDB, Mongoose 8 (integer minor units, `$sum` aggregations, compound/sparse-unique/TTL indexes) |
| **AI Integration** | Groq SDK (`groq-sdk`, default model `llama-3.1-8b-instant`, JSON mode) |
| **Machine Learning** | Python 3.14 (≥ 3.11 compatible), FastAPI, Uvicorn, Pydantic v2, scikit-learn `1.10.0` (`TF-IDF + MultinomialNB`), pandas `3.1.2`, NumPy, joblib `1.6.0` |
| **Messaging** | Twilio Node SDK (`twilio`), HMAC-SHA1 webhook signature validation, XML-escaped TwiML |
| **Authentication** | `jsonwebtoken` (HS256 pinned), `httpOnly` access + refresh cookies, SHA-256 hashed server-side `RefreshToken` rotation, `tokenVersion` revocation |
| **Testing** | Vitest 1 (`backend`), pytest `9.2.0` + `httpx` (`ml-service` FastAPI `TestClient`), ESLint 8 + TypeScript compiler (`frontend`) |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) running backend tests, frontend type-check/lint/build, and ML generation/training/evaluation/pytest |
| **Containerization** | Docker (`ml-service/Dockerfile`, non-root `python:3.14-slim` + `HEALTHCHECK`), Docker Compose (`docker-compose.yml` for MongoDB, ML service, backend) |
| **Deployment Config** | Render Blueprint (`render.yaml`) for backend & ML service; Vercel SPA rewrite config (`frontend/vercel.json`) for frontend *(configured, not yet deployed)* |

---

## Engineering Highlights

- **Modular service separation:** Decouples the React SPA, Express API, and Python ML service behind explicit HTTP contracts so ML downtime never breaks expense logging.
- **REST API design:** Versioned under `/api/v1` with static routes registered before dynamic `/:id` params, consistent `{ success, data | error }` envelopes, and full reference docs in [`docs/API.md`](docs/API.md).
- **Secure session management:** Pure `httpOnly` cookie authentication (no JWTs in `localStorage`) with `HS256` algorithm pinning and `tokenVersion` checks on every protected request.
- **Refresh-token rotation:** Stores only SHA-256 hashes of refresh tokens in MongoDB with TTL cleanup and reuse detection that revokes active sessions if a previously rotated token is replayed.
- **CSRF protection:** Validates `Origin` / `Referer` / `Sec-Fetch-Site` on cookie-authenticated mutations (matching `authMiddleware` precedence) and fails closed in production when origin headers are absent.
- **Rate limiting:** Global API limit plus stricter per-route limiters for auth, AI parsing, WhatsApp outbound sends, and OTP verification.
- **Input validation:** Strict `express-validator` schemas and Pydantic v2 models enforce allowed categories, currencies, phone formats, positive integer amounts, and message length bounds (`<= 500`).
- **Webhook signature verification:** Validates Twilio `X-Twilio-Signature` using constant-time comparison (`crypto.timingSafeEqual`).
- **Webhook idempotency:** Persists `MessageSid` in a sparse-unique `externalMessageId` field and checks for duplicates *before* executing mutating commands (`undo`, `category:`).
- **Integer minor-unit accounting:** Stores money as integer minor units (`amountMinor`, e.g., paise/cents) with `Number.isInteger` schema validation, eliminating floating-point rounding bugs.
- **Currency-aware aggregation:** Monthly budget totals match `currency` explicitly inside MongoDB `$match`, preventing accidental summing of mixed currencies.
- **Route-level code splitting:** Lazy-loads pages via `React.lazy` + `Suspense`, cutting the initial JavaScript entry bundle by ~66%.
- **Resilient error handling:** Startup env validation (`env.js`), graceful shutdown (`SIGTERM`/`SIGINT`), real MongoDB `/ready` check, global Express error handler, and React `ErrorBoundary`.
- **Reproducible ML training:** Fixed random seed (`42`), relative file paths, duplicate/conflicting-label removal, training-split-only 5-fold cross-validation, and automated container retraining in `ml-service/Dockerfile`.

---

## Measurable Results

Only actually executed, verifiable measurements are reported below. No runtime latency, uptime, user, or scalability claims are made.

| Check | Result | Test / Verification Type | Notes |
| --- | --- | --- | --- |
| **Backend tests (`npm test`)** | **20 / 20 passed** (5/5 files) | Unit tests + mocked `axios` contract tests | `userController` (3), `twilioMiddleware` (3), `mlIntegration` (5), `expenseController` (3), `securityAndParser` (6). Verified locally via Vitest `1.6.1`. |
| **ML service tests (`py -m pytest tests/`)** | **7 / 7 passed** | FastAPI `TestClient` integration tests | Covers `/health`, `/categories`, `/model/info`, `/predict`, `/predict/batch`, probability sums, and validation errors. Verified locally on Python `3.14.3`. |
| **Frontend TypeScript (`npx tsc --noEmit`)** | **Passed (0 errors)** | Static type check | Note: `strict: false` in `frontend/tsconfig.json`. |
| **Frontend ESLint (`npm run lint`)** | **Passed (0 errors, 0 warnings)** | Static analysis | Run with `--max-warnings 0`. |
| **Frontend build (`npm run build`)** | **Passed** | Production bundle | Initial JS entry reduced from **`1,114.83 kB` → `374.90 kB`** (**~66% reduction**), lazy `PieChart` chunk `414.02 kB`, CSS `37.54 kB`. |
| **ML synthetic training dataset** | **5,400 unique samples** | Reproducible generated dataset | `4,320` train / `1,080` test across **12 expense categories** (`seed=42`). |
| **Live external integration tests** | **Not yet run** | Live Atlas / Groq / Twilio | Requires cloud credentials and a public HTTPS webhook URL. |
| **Frontend unit / E2E tests** | **Not implemented** | React / Playwright | 0 frontend test files currently exist. |

---

## Machine Learning

The ML microservice (`ml-service/`) classifies natural-language expense descriptions into 12 categories: `food`, `groceries`, `transport`, `shopping`, `entertainment`, `health`, `education`, `rent`, `bills`, `utilities`, `travel`, and `other`.

### Pipeline

1. **Dataset generation (`ml-service/datasets/generate_training_data.py`)**: Builds a synthetic, template-generated CSV (`5,400` unique descriptions across 12 balanced classes covering English and Latin-script Hinglish phrases).
2. **Preprocessing & cleaning (`ml-service/training/train_model.py`)**: Lowercases/strips text, filters invalid categories, drops descriptions with conflicting labels across categories, and deduplicates exact matches.
3. **Algorithm & parameters**: scikit-learn `Pipeline`:
   - `TfidfVectorizer(max_features=5000, ngram_range=(1, 2), stop_words="english", min_df=2, max_df=0.95)`
   - `MultinomialNB(alpha=0.5)`
4. **Validation (`train_model.py`)**: 80/20 stratified split (`4,320` train / `1,080` test, `random_state=42`) with 5-fold `StratifiedKFold` cross-validation run strictly on `X_train` to prevent test-set leakage into CV.
5. **Independent evaluation (`ml-service/training/evaluate_model.py`)**: Quantifies template-level leakage, runs a grouped split (`GroupShuffleSplit`), and evaluates the saved model on a separate hand-written out-of-distribution dataset (`ml-service/datasets/independent_eval.csv`, 120 samples, zero shared templates).

### Honest Evaluation Results (`ml-service/app/eval_report.json`)

| Evaluation Split / Subset | Samples | Accuracy | Macro F1 | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Synthetic random split *(template-leaked)* | 1,080 | 100.00% | 1.0000 | **Inflated:** `975 / 1,080` (`90.28%`) test rows share a base core phrase with training data. |
| Synthetic `GroupShuffleSplit` | 1,044 | 100.00% | 1.0000 | **Still inflated:** Per-category merchant/place vocabularies are completely disjoint. |
| **Independent OOD — Overall** | **120** | **62.50%** | **0.6487** | **Realistic baseline** (`45 / 120` misclassified). |
| Independent OOD — English | 48 | 77.08% | 0.7815 | Usable as a secondary signal with confidence thresholds. |
| Independent OOD — Hinglish (Latin script) | 48 | 75.00% | 0.7355 | Comparable to English for common Romanized phrasing. |
| **Independent OOD — Hindi (Devanagari)** | **24** | **8.33%** | **0.0133** | **Not supported** by the current model (`2 / 24` correct). |

> **Why synthetic scores do not represent real-world performance:** High scores on `training_data.csv` reflect template reuse and disjoint merchant names rather than generalization.
>
> **Known ML limitations:** The training data contains zero Devanagari-script samples, and the default word-level `TfidfVectorizer` tokenizer (`stop_words="english"`) drops combining marks/matras. Unseen/all-OOV inputs map to an all-zero vector; with equal class priors, `MultinomialNB` tie-breaks alphabetically to `"bills"` (producing `2 / 24 = 8.33%` on Hindi Devanagari). This service does **not** provide production-grade multilingual classification. Future iterations should add Devanagari training data, character n-grams (`char_wb`), explicit OOD abstention, and evaluate on a fresh held-out test set (without tuning directly on `independent_eval.csv`).

---

## Security

Implemented controls in the current codebase:

- **Cookie-based JWT sessions:** `httpOnly` access (15m) and refresh (30d) cookies, `HS256` algorithm pinning, `secure` and `sameSite: 'none'` in production, and `tokenVersion` revocation checked on protected routes and refreshes.
- **Password handling:** `bcryptjs` hashing with configurable `BCRYPT_SALT_ROUNDS` (default `12`) and dummy bcrypt comparison on unknown emails during login.
- **CSRF defense:** Origin/Referer/`Sec-Fetch-Site` verification for cookie-authenticated mutations; fails closed in production when origin headers are missing.
- **API hardening:** Helmet headers, explicit CORS allowlist, `50kb` JSON/urlencoded payload limits, `trust proxy` configuration, per-route rate limiters (`authLimiter`, `aiParseLimiter`, `whatsappSendLimiter`, `otpVerifyLimiter`), and `express-validator` allowlists.
- **Injection defenses:** Escaped regex for search queries, prompt-injection delimiter tags (`<expense_message>`) with closing-tag stripping for Groq prompts, XML-escaped TwiML responses, and formula-injection neutralization for CSV exports.
- **WhatsApp verification:** Constant-time Twilio HMAC-SHA1 verification, hashed 6-digit OTP with 10-minute expiry and `phoneOtpAttempts` tracking, and sender-scoped outbound `/whatsapp/send`.
- **Secrets hygiene:** Startup environment validation (`backend/src/config/env.js`) never prints secret values; `.env` files, private keys, and local databases are excluded via `.gitignore`.

*Security disclaimer: This application has not undergone an independent penetration test and should not be considered guaranteed vulnerability-free or fully production-hardened without further security review and live infrastructure configuration (including same-site/proxy cookie handling).*

---

## Project Structure

```text
Finova-AI/
├── .github/workflows/ci.yml      # GitHub Actions CI (backend, frontend, ml-service)
├── backend/
│   ├── scripts/run-tests.js      # Cross-platform Vitest runner
│   ├── src/
│   │   ├── config/               # db.js, env.js (startup validation)
│   │   ├── controllers/          # auth, expense (incl. parseHybrid), user, whatsapp
│   │   ├── middlewares/          # auth, csrf, rateLimit, twilio HMAC, validate
│   │   ├── models/               # User, Expense, Budget, RefreshToken
│   │   ├── routes/               # Express v1 route definitions
│   │   ├── tests/                # Vitest unit & mocked contract tests (20 tests)
│   │   ├── utils/                # generateToken.js (JWT + SHA-256 hashing)
│   │   └── index.js              # Express app entrypoint (/health, /ready, /api/v1/*)
│   ├── .env.example              # Backend environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/           # auth, brand, expense, layout, shared, ui
│   │   ├── lib/                  # Formatting & helper utilities
│   │   ├── pages/                # 10 lazy-loaded pages (incl. NotFound)
│   │   ├── providers/            # AuthProvider, ThemeProvider
│   │   ├── services/             # Axios client, auth & expense services
│   │   ├── router.tsx            # Route definitions + ErrorBoundary + Suspense
│   │   └── main.tsx
│   ├── .env.example              # Frontend environment template
│   ├── .eslintrc.cjs
│   ├── vercel.json               # SPA fallback rewrite configuration
│   └── package.json
├── ml-service/
│   ├── app/                      # main.py, model.joblib, metadata.json, eval_report.json
│   ├── datasets/                 # generate_training_data.py, training_data.csv, independent_eval.csv
│   ├── training/                 # train_model.py, evaluate_model.py
│   ├── tests/test_main.py        # FastAPI TestClient suite (7 tests)
│   ├── .env.example              # ML service environment template
│   ├── .dockerignore
│   ├── Dockerfile                # Non-root python:3.14-slim image with HEALTHCHECK
│   ├── requirements.txt
│   └── requirements-dev.txt
├── docs/
│   ├── API.md                    # Detailed REST & ML endpoint reference
│   ├── screenshots/README.md     # Screenshot capture guide
│   ├── FINAL_PROJECT_AUDIT.md
│   ├── FINAL_VERIFICATION_REPORT.md
│   └── P3_COMPLETION_REPORT.md
├── .env.example                  # Root combined environment template
├── .gitignore
├── DEVELOPMENT_PROGRESS.md
├── FINOVA_SETUP_GUIDE.md
├── docker-compose.yml            # Local MongoDB + ML service + backend stack
├── render.yaml                   # Render Blueprint configuration
├── LICENSE                       # MIT License
└── README.md
```

---

## Local Development

### Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.11 (verified locally on **Python 3.14.3**)
- **MongoDB** (local instance or MongoDB Atlas URI)

### 1. Clone the Repository

```powershell
git clone https://github.com/sonukumawat-sde/Finova-AI.git
cd Finova-AI
```

### 2. Environment Configuration

Copy the environment templates and fill in your local values (never commit `.env` files):

```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
copy ml-service\.env.example ml-service\.env
```

Minimum required variables in `backend/.env`:

- `MONGODB_URI` (e.g., `mongodb://127.0.0.1:27017/finova`)
- `JWT_ACCESS_SECRET` (32+ random characters in production)
- `JWT_REFRESH_SECRET` (32+ random characters; must differ from access secret)
- `CLIENT_URL` / `CORS_ORIGIN` (`http://localhost:5173`)
- `ML_SERVICE_URL` (`http://localhost:8000`)

Optional variables in `backend/.env`:

- `GROQ_API_KEY`, `GROQ_MODEL` (defaults to `llama-3.1-8b-instant`)
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`, `TWILIO_WEBHOOK_URL`, `TWILIO_WEBHOOK_BASE_URL`
- `ALLOW_UNVERIFIED_WHATSAPP` (`false` by default; ignored in production)

### 3. ML Service — Install, Train & Run (Port `8000`)

```powershell
cd ml-service
pip install -r requirements.txt -r requirements-dev.txt
py datasets/generate_training_data.py
py training/train_model.py
py training/evaluate_model.py
py -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

*(On macOS/Linux, replace `py` with `python3`.)*

### 4. Backend API — Install & Run (Port `5000`)

```powershell
cd backend
npm install
npm run dev
```

Verify health checks: `GET http://localhost:5000/health` and `GET http://localhost:5000/ready`.

### 5. Frontend — Install & Run (Port `5173`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 6. Running Automated Tests & Checks

```powershell
# Backend unit & mocked contract tests (Vitest)
cd backend && npm test

# Frontend type-check, lint & production build
cd frontend && npx tsc --noEmit && npm run lint && npm run build

# ML evaluation & FastAPI tests
cd ml-service && py training/evaluate_model.py && py -m pytest tests/
```

### 7. Docker Compose (Optional Local Stack)

`docker-compose.yml` starts **MongoDB 7**, the **ML service** (port `8000`), and the **backend API** (port `5000`). Run the frontend locally with `npm run dev` on port `5173`:

```powershell
docker compose up --build
```

For step-by-step Windows troubleshooting, see [`FINOVA_SETUP_GUIDE.md`](FINOVA_SETUP_GUIDE.md).

---

## API Documentation

Full request/response details, validation rules, and query parameters are documented in **[`docs/API.md`](docs/API.md)**.

| Group | Base Path | Key Endpoints |
| --- | --- | --- |
| **Health** | `/` | `GET /health`, `GET /ready` |
| **Authentication** | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me` |
| **Users** | `/api/v1/users` | `GET /profile`, `PATCH /profile`, `PATCH /preferences`, `PATCH /password`, `POST /whatsapp/link`, `POST /whatsapp/verify`, `DELETE /account` |
| **Expenses & AI** | `/api/v1/expenses` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /parse`, `GET /ml-status`, `GET /export` |
| **Budgets** | `/api/v1/budgets` | `GET /`, `POST /` (upsert), `GET /status`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| **Analytics** | `/api/v1/analytics` | `GET /`, `GET /budget-status` |
| **WhatsApp** | `/api/v1/whatsapp` | `POST /webhook` (HMAC), `POST /status` (HMAC), `POST /send`, `GET /config` |
| **ML Service** | `http://localhost:8000` | `GET /health`, `POST /predict`, `POST /predict/batch`, `GET /categories`, `GET /model/info` |

---

## Deployment

Deployment configurations are **prepared in the repository, not currently deployed**:

| Component | Configuration File | Status | Notes |
| --- | --- | --- | --- |
| **Backend API** | `render.yaml` (`finova-backend`) | Configured, not deployed | Node runtime, auto-generates `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`; requires `MONGODB_URI`, `CLIENT_URL`, `ML_SERVICE_URL`, and optional Groq/Twilio vars. |
| **ML Microservice** | `render.yaml` (`finova-ml-service`) + `ml-service/Dockerfile` | Configured, not deployed | Docker runtime using non-root `python:3.14-slim`; retrains inside container during build so pickle versions match exactly. |
| **Frontend SPA** | `frontend/vercel.json` | Configured, not deployed | SPA rewrite fallback; set `VITE_API_URL` to the deployed backend API URL. |
| **CI Pipeline** | `.github/workflows/ci.yml` | Active on GitHub | Runs on pushes and pull requests to `main`. |

*Cross-origin cookie note:* When deploying frontend (Vercel) and backend (Render) on separate origins, modern browsers may restrict third-party `httpOnly` cookies (`sameSite: 'none'`). Using a custom subdomain under the same parent domain or adding a `/api` proxy rewrite avoids cross-site cookie blocking.

---

## Design Decisions & Limitations

### Key Trade-Offs

- **`httpOnly` cookies over `localStorage` JWTs:** Eliminates direct XSS token theft at the cost of requiring CSRF origin checks and careful cross-origin cookie setup during deployment.
- **Hybrid Groq + ML + Deterministic parsing:** Balances high accuracy on ambiguous natural-language input with low-cost local fallback when external APIs fail or are unconfigured.
- **Integer minor units + currency-scoped aggregation:** Avoids floating-point rounding and misleading mixed-currency totals instead of integrating a paid real-time FX API.
- **Synthetic `TF-IDF + MultinomialNB` baseline:** Fast, lightweight, and easy to retrain in CI/Docker with zero GPU cost, though limited on out-of-vocabulary terms and non-Latin scripts.

### Current Limitations & Future Improvements

- **Hindi Devanagari classification:** Add Devanagari training examples, `char_wb` n-grams, and explicit OOD abstention, evaluated on a fresh held-out dataset.
- **Testing coverage:** Add MongoDB-memory-backed Supertest integration tests, frontend component tests, and Playwright E2E tests.
- **TypeScript strictness:** Enable `strict: true` incrementally in `frontend/tsconfig.json`.
- **Financial features:** Optional budget carry-forward across months, FX conversion, and recurring expense rules.
- **Live cloud verification:** Deploy backend, ML service, and frontend; verify live MongoDB Atlas, Groq API, and Twilio WhatsApp sandbox flows end to end.

---

## Author

**Sonu Kumawat**  
Software Developer | Full-Stack Development | AI/ML

- GitHub: [https://github.com/sonukumawat-sde](https://github.com/sonukumawat-sde)
- LinkedIn: [https://www.linkedin.com/in/sonukumawat/](https://www.linkedin.com/in/sonukumawat/)

## License

This project is licensed under the **MIT License** — see [`LICENSE`](LICENSE) for full copyright and permission details.
