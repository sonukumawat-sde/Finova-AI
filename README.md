# Finova AI

Full-stack AI-assisted expense tracker built with **React 18 + Vite + TypeScript**, **Node.js/Express (JavaScript ESM) + MongoDB/Mongoose**, **Groq LLM**, a **Python FastAPI `TF-IDF + MultinomialNB` ML microservice**, and **Twilio WhatsApp webhook integration**.

## Architecture

```mermaid
flowchart LR
  UI["React 18 + Vite + TS<br/>(httpOnly Cookie Auth)"] -->|"/api/v1/*"| API["Express 4 API<br/>(Node.js ESM)"]
  WA["Twilio WhatsApp<br/>Webhook"] -->|"HMAC-SHA1 Signed"| API
  API --> DB[("MongoDB<br/>User, Expense, Budget, RefreshToken")]
  API --> GROQ["Groq LLM<br/>(llama-3.1-8b-instant)"]
  API --> ML["FastAPI ML Service<br/>(TF-IDF + MultinomialNB)"]
```

## Key Features

- **Authentication & Security**
  - `httpOnly` JWT access (15m) + refresh (30d) cookies with **HS256 algorithm pinning**
  - Server-side **SHA-256 hashed `RefreshToken` rotation** with **reuse detection** (replaying a revoked token invalidates all user sessions)
  - Global session revocation via `tokenVersion` on password change
  - **CSRF Origin/Sec-Fetch-Site validation** for cookie-authenticated mutations
  - Helmet headers, strict CORS allowlist, per-route rate limiting (`auth`, `AI parse`, `WhatsApp send`), startup env validation, `express-validator` allowlists
- **3-Tier Hybrid AI + ML Expense Parsing (English & Hinglish)**
  - **Groq LLM** (`llama-3.1-8b-instant`, JSON mode, 10s timeout, `<expense_message>` prompt-injection delimiters)
  - **FastAPI ML Classifier** (`TF-IDF + MultinomialNB`, 12 categories, confidence scores & top-3 alternatives, live `/ml-status` check)
  - **Deterministic Fallback Parser** (word-boundary matching, rejects negative amounts, supports `INR`/`USD`/`EUR`/`GBP`/`AED` & Hinglish verbs/nouns)
  - Unified across both **Web** and **WhatsApp**
- **Expense Management, Budgets & Analytics**
  - Minor-unit integer storage (`amountMinor`) with integer validation
  - Full CRUD, search (`escapeRegex`), category/source/date filters, sorting (`newest`/`oldest`/`highest`/`lowest`), pagination
  - Multi-currency-aware monthly budgets via **MongoDB `$sum` aggregation**, **uncapped utilization %**, **80% warning & exceeded alerts**
  - Interactive Recharts trend, donut, and bar charts + Today's spend KPI + mixed-currency banner
  - RFC 4180 CSV export with formula-injection neutralization (including leading whitespace)
- **Twilio WhatsApp Integration**
  - Constant-time **HMAC-SHA1 signature verification** (`crypto.timingSafeEqual`)
  - **6-digit OTP phone verification** (hashed, 10-minute expiry) before activating webhook logging
  - Sparse-unique `externalMessageId` (`MessageSid`) atomic idempotency handling (`E11000` safe)
  - XML-escaped TwiML responses, `undo` and `category: <name>` reply commands
  - Outbound `POST /api/v1/whatsapp/send` restricted to the authenticated user's own verified number
- **Frontend UI/UX**
  - Clean Unstop-inspired light & dark themes (`prefers-color-scheme` aware)
  - Route-level code splitting (`React.lazy` + `Suspense`), `ErrorBoundary`, `404` page, `ConfirmDialog` (Escape/backdrop guarded while loading)

## Project Structure

```text
Finova-AI/
├── backend/         # Express 4 (JS ESM) API, Mongoose models, Vitest unit tests
├── frontend/        # React 18 + Vite + TypeScript + Tailwind CSS UI
├── ml-service/      # Python FastAPI service, synthetic dataset generator, trainer, pytest
├── .github/workflows/ci.yml
├── docker-compose.yml
├── render.yaml
└── LICENSE
```

## Quick Start (Local Development)

### Prerequisites
- Node.js >= 18
- Python >= 3.11 (verified locally on **Python 3.14.3**)
- MongoDB (local or Atlas)

### 1. ML Service (Port 8000)

```powershell
cd ml-service
pip install -r requirements.txt -r requirements-dev.txt
# Regenerate clean dataset, retrain model & run leakage + OOD evaluation
py datasets/generate_training_data.py
py training/train_model.py
py training/evaluate_model.py
py -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2. Backend API (Port 5000)

```powershell
cd backend
npm install
copy ..\.env.example .env   # Fill MONGODB_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
npm run dev
```

### 3. Frontend (Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API Overview (`/api/v1`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`
- **Users:** `GET /users/profile`, `PATCH /users/profile`, `PATCH /users/preferences`, `PATCH /users/password`, `GET /users/whatsapp/config`, `POST /users/whatsapp/link`, `POST /users/whatsapp/verify`, `DELETE /users/account`
- **Expenses:** `GET /expenses` (`page`, `limit`, `category`, `source`, `sort`, `search`, `startDate`, `endDate`), `POST /expenses`, `GET /expenses/:id`, `PATCH /expenses/:id`, `DELETE /expenses/:id`, `POST /expenses/parse`, `GET /expenses/ml-status`, `GET /expenses/export`
- **Budgets:** `GET /budgets`, `POST /budgets` (upsert), `GET /budgets/status`, `GET /budgets/:id`, `PATCH /budgets/:id`, `DELETE /budgets/:id`
- **Analytics:** `GET /analytics`, `GET /analytics/budget-status`
- **WhatsApp:** `POST /whatsapp/webhook` (Twilio HMAC), `POST /whatsapp/status` (Twilio HMAC), `POST /whatsapp/send` (own verified number only), `GET /whatsapp/config`
- **Health:** `GET /health`, `GET /ready` (checks MongoDB `readyState`)

## Running Tests & Checks

```powershell
# Backend unit tests (Vitest)
cd backend && npm test

# Frontend type-check, lint & production build
cd frontend && npx tsc --noEmit && npm run lint && npm run build

# ML service tests & OOD evaluation
cd ml-service && py training/evaluate_model.py && py -m pytest tests/
```

## Deployment Files

- **Frontend (Vercel):** `frontend/vercel.json` (SPA fallback rewrite)
- **Backend & ML Service (Render):** `render.yaml` + hardened non-root `ml-service/Dockerfile`
- **Local containers:** `docker-compose.yml`
- **CI:** `.github/workflows/ci.yml`

## Known Limitations & Attribution

- The ML classifier is trained on a **synthetic, template-generated dataset** (`ml-service/datasets/generate_training_data.py`, 5,400 unique samples). High random-split accuracy (`1.00`) reflects **`90.28%` template-level overlap** and disjoint per-category merchants rather than real-world accuracy. Independent out-of-distribution evaluation (`ml-service/app/eval_report.json`, 120 hand-written samples) measured **`62.50%` overall accuracy** (`64.87%` Macro-F1): **English `77.08%`**, **Hinglish `75.00%`**, and **Hindi Devanagari `8.33%`** (all-OOV tokens tie-break uniformly to alphabetical `"bills"`). Do **not** deploy expecting Hindi Devanagari ML classification without adding Devanagari training data and character n-grams.
- Live Twilio WhatsApp delivery requires a public HTTPS webhook URL (e.g., ngrok or deployed backend) and valid Twilio credentials.
- No frontend E2E (Playwright) or backend MongoDB-memory integration tests are included yet.
- Currency totals show a mixed-currency breakdown instead of performing live FX conversion.

## License

MIT — see [LICENSE](LICENSE).
