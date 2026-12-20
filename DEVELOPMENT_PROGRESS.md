# Finova AI — Development Progress Log

**Last Updated:** 2026-12-20

## Verified Environment & Test Results

| Area | Command / Check | Verified Result |
|---|---|---|
| **Backend Tests** | `cd backend && npm test` (Vitest 1.6.1) | **5/5 files, 19/19 tests passed** (includes `twilioMiddleware`, `userController`, `expenseController`, `securityAndParser`, and `mlIntegration` contract tests) |
| **Frontend Type-Check** | `cd frontend && npx tsc --noEmit` | **Exit 0** (0 errors; note `strict: false` in `tsconfig.json`) |
| **Frontend Lint** | `cd frontend && npm run lint` | **Exit 0** (0 errors, 0 warnings) |
| **Frontend Build** | `cd frontend && npm run build` (Vite 5.4.21) | **Exit 0** (`2206` modules; initial entry `index-Ct1HIOM3.js` `374.77 kB` / gzip `122.39 kB`, CSS `37.52 kB`, lazy `PieChart` chunk `414.02 kB`, zero chunk warnings) |
| **Local ML Retrain** *(user-verified outside sandbox)* | Python `3.14.3` (`generate_training_data.py` + `train_model.py` + `pytest` + `pip check`) | `5,400` unique samples (`4,320` train / `1,080` test), **synthetic** held-out accuracy `1.0`, Macro-F1 `1.0`, Weighted-F1 `1.0` (`ml-service/app/metadata.json`, `2026-12-20T06:29:04Z`), `4/4` initial pytest passed, `pip check` clean (1 Starlette `TestClient` deprecation warning) |
| **New ML Eval & Expanded Pytest** *(local Python 3.14.3, verified from `eval_report.json`)* | `py training/evaluate_model.py && py -m pytest tests/` | **`7/7` pytest passed**; `eval_report.json` (`2026-12-20T06:42:08Z`): `90.28%` random-split template overlap, `GroupShuffleSplit` `1.00` (disjoint places), **OOD `n=120`: `62.50%` accuracy (`64.87%` Macro-F1)** — EN `77.08%`, Hinglish `75.00%`, **Hindi `8.33%`** (`45/120` misclassified) |

## Completed Phases

- **P0 — Security, Auth & Honest Docs:**
  - Server-side SHA-256 `RefreshToken` rotation + reuse detection + `tokenVersion` revocation
  - Pure `httpOnly` cookie auth (removed `localStorage` JWTs) + CSRF Origin guard + HS256 pinning
  - Startup env validation (`backend/src/config/env.js`), per-route rate limiters, NoSQL `query.source` allowlisting
  - Locked `POST /api/v1/whatsapp/send` to user's own verified phone + 6-digit OTP verification flow + atomic `E11000` idempotency
  - Rewrote `README.md`, `FINOVA_SETUP_GUIDE.md`, `.env.example`, `.gitignore`, added MIT `LICENSE`
- **P1 — AI, ML & Financial Correctness:**
  - Unified `parseHybrid` across Web & WhatsApp (Groq JSON mode + `10s` timeout + `<expense_message>` delimiters + ML + hardened deterministic fallback supporting Hinglish, negative-amount rejection, `\b` word boundaries, 5 currencies)
  - Currency-scoped MongoDB `$sum` budget aggregation, uncapped utilization %, `80%` warning / `exceeded` alerts, `todayAmountMinor`, mixed-currency analytics banner
  - Reproducible synthetic ML dataset (`seed=42`, Indian + English + Hinglish, zero conflicting templates) + train-only 5-fold CV + hardened non-root `Dockerfile` & `.dockerignore`
  - Added `frontend/vercel.json`, `render.yaml`, `docker-compose.yml`, `.github/workflows/ci.yml`
- **P2 — Testing, Code-Splitting, UX & A11y:**
  - Added `ErrorBoundary`, `ConfirmDialog`, `NotFound` (404), route-level `React.lazy` splitting (initial JS bundle cut ~66%: `1,114.83 kB` → `374.77 kB`)
  - Added `isError` states on Dashboard/Budget/Settings/AddEditExpense, `Source` filter & `Sort` dropdown on Transactions, WhatsApp OTP UI on Settings, compact YAxis formatting, mobile drawer `role="dialog"` + `Escape` handler
  - Removed dead files (`Header.tsx`, `Sidebar.tsx`, `select.tsx`); added `frontend/.eslintrc.cjs`
- **P3 — ML Dependency Alignment, Leakage Analysis & Final Polish:**
  - Aligned `ml-service/requirements.txt` (runtime pins matching verified Python `3.14.3` stack) and split test deps into `ml-service/requirements-dev.txt`
  - Updated `ml-service/Dockerfile` (`python:3.14-slim`) and `.github/workflows/ci.yml` (`python-version: "3.14"`)
  - Created `ml-service/datasets/independent_eval.csv` (120 hand-written English, Hinglish, and Hindi Devanagari samples, 10 per category, zero shared training templates)
  - Created `ml-service/training/evaluate_model.py` (measures random-split base-core leakage %, `GroupShuffleSplit` leakage-free score, and independent OOD score by language → saves `ml-service/app/eval_report.json`)
  - Expanded `ml-service/tests/test_main.py` (7 tests incl. successful `/predict`, `/predict/batch`, probability sums, `/model/info`)
  - Added `backend/src/tests/mlIntegration.test.ts` (5 backend-to-ML contract integration tests via `axios` spies — covers `/health`, `/predict` top-3 fusion, `requiresConfirmation`, `500` degradation, unreachable host)
  - Final UI polish: `<fieldset>/<legend>` + `grid-cols-2` 320px responsiveness + `aria-pressed` on `AddEditExpense.tsx`, `flex-wrap` period pills on `Analytics.tsx`, explicit guard on missing `onSaveExpense` prop in `NaturalLanguageParser.tsx`, React Router `v7_startTransition` flag in `main.tsx`

## Pending Actions (Awaiting User / External Services)

- Git commit/push and deployment remain **strictly paused** pending explicit user approval.
- Live external verification still needed for Groq API, MongoDB Atlas, and Twilio WhatsApp sandbox webhook.
- Future ML upgrade should add Devanagari training data + `char_wb` n-grams + OOD abstention, evaluated on a **fresh** held-out test set (do not tune on `independent_eval.csv`).
