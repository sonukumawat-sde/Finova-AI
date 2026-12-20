# Finova AI — Final Independent Technical Verification Report

**Audit Date:** 2026-12-20  
**Project Directory:** `E:\Project\Finova-AI`  
**Git HEAD:** `9974a6b` (uncommitted working-tree changes present from P0–P3; **no commits, pushes, or deployments performed**)  
**Audit Mode:** Strictly read-only verification of actual code, artifacts, and test outputs (no source files modified).

---

## Executive Summary

| Metric | Initial Audit | Final Verified Audit | Change |
|---|---:|---:|---:|
| **Overall Engineering Score** | **51 / 100** | **64 / 100** | **+13** (evidence-backed) |
| **Final Classification** | Functional MVP | **Good portfolio project** | Upgraded 1 tier |
| **Backend Tests (`vitest run`)** | `9 / 9` passed | **`19 / 19` passed** (`5/5` files, `BACKEND_TEST_EXIT=0`) | +10 tests |
| **Python ML Tests (`pytest`)** | `0` tests | **`7 / 7` reported passed** *(user-verified locally; Python absent in sandbox)* | +7 tests |
| **Frontend `tsc --noEmit`** | `0` errors (`strict: false`) | **`0` errors** (`strict: false`, `TSC_EXIT=0`) | Unchanged |
| **Frontend ESLint (`--max-warnings 0`)** | **FAIL** (no config) | **`0` errors, `0` warnings** (`LINT_EXIT=0`) | Fixed |
| **Frontend Build (`vite build`)** | `1,114.83 kB` single chunk | **`374.77 kB` entry** (gzip `122.39 kB`, CSS `37.52 kB`, lazy `PieChart` `414.02 kB`) | **−66%** initial JS |
| **ML Independent OOD Accuracy** | Unmeasured (stale `93.7%`) | **`62.50%`** (`Macro-F1: 64.87%`; EN `77.08%`, Hinglish `75.00%`, **Hindi `8.33%`**) | Measured honestly |
| **BudgetBot Score** | Not scored | **Not scored** (GitHub repo `RituGupta23/BudgetBot` remains unavailable/private) | Unverifiable |
| **Resume Readiness** | Not ready | **Conditional — Ready after fixing P0 regressions + live deploy** | Improved |
| **Deployment Readiness** | Not ready | **Not ready** (cross-origin cookie blocking, CI `pytest` path bug, P0 auth/OTP bugs) | Needs targeted fixes |

### Audit Limitations & Disclosures
1. **Original 24-section Master Development Prompt unavailable:** Neither the repository nor the conversation transcript contains the verbatim 24-section specification (or exact list of "all 11 required pages" / "all 25 core features"). **100% requirement coverage cannot be claimed.** Please provide the original Master Prompt text if you want item-by-item sign-off against exact wording.
2. **Reference repository `github.com/RituGupta23/BudgetBot` inaccessible:** Web searches confirm no public repository at that path (private/deleted/renamed). `https://budget-bot-two.vercel.app/` could not be opened inside this offline sandbox. No unsupported score or winner declaration is made.
3. **Environment limitations (no fabricated results):**
   - `chrome_devtools` MCP browser tools were detached after a server restart → **no fresh desktop/mobile screenshots captured** in this audit pass. Visual verification is marked **blocked**.
   - Python is absent inside this sandbox → Python `pytest` (`7/7`), `train_model.py`, and `evaluate_model.py` were not re-executed here (real artifacts `metadata.json` and `eval_report.json` written locally on `2026-12-20` *were* inspected directly).
   - `npm audit` is blocked by offline sandbox policy (`403 Forbidden` to `registry.npmjs.org`).
   - Live MongoDB Atlas, Groq API, Twilio WhatsApp delivery, and Lighthouse metrics were **not measured**.

---

## 1. Requirements Verification Summary

> *Original verbatim prompt unavailable — statuses reflect verifiable implementation evidence against the 21 areas listed in the audit brief.*

| Area | Status | Key File Path(s) | Evidence / Verification | Remaining Issues |
|---|---|---|---|---|
| Original product scope & feature parity | `UNVERIFIABLE / PARTIAL` | Whole repo | Core web CRUD, AI, ML, budgets, analytics, export, WhatsApp backend exist | Original prompt & BudgetBot source unavailable |
| Technology stack | `COMPLETE & VERIFIED` (static) | `frontend/package.json`, `backend/package.json`, `ml-service/requirements.txt` | React 18, Vite 5, TS, Tailwind 3, Express 4 JS ESM, Mongoose 8, Groq, FastAPI, sklearn `1.10.0` | Unused deps in backend/frontend |
| Premium original UI/UX | `IMPLEMENTED BUT UNVERIFIED` | `AppLayout.tsx`, `AuthShell.tsx`, `index.css`, `FinovaLogo.tsx` | Cohesive Unstop-inspired calm light/dark UI, custom wordmark | Post-fix live browser screenshots blocked |
| All 11 required pages | `PARTIALLY IMPLEMENTED` | `frontend/src/router.tsx` (10 page files incl. `NotFound`) | Login, Register, Dashboard, Transactions, Add/Edit, AI Parse, Budget, Analytics, Settings, 404 | Missing Landing, Onboarding, Forgot/Reset Password, dedicated WhatsApp page |
| All 25 core features | `PARTIALLY IMPLEMENTED` | `pages/*`, `controllers/*` | CRUD, search, filter, sort, paginate, AI parse, 80% warning, CSV export, OTP UI | Missing budget carry-forward, FX conversion, live WhatsApp proof |
| AI expense processing | `PARTIALLY IMPLEMENTED` | `backend/src/controllers/expenseController.js` | Groq JSON mode + `10s` timeout + ML + Hinglish fallback; unified across Web & WhatsApp | Tag breakout, Groq `maxRetries: 2` stall, deterministic regex edge bugs |
| ML fallback | `IMPLEMENTED (WEAK OOD)` | `ml-service/app/main.py`, `eval_report.json` | Real FastAPI service + verified contract tests (`5/5`) | `62.50%` OOD, `8.33%` Hindi, `90.28%` template overlap, UI shows `100.0%` |
| WhatsApp integration | `PARTIALLY IMPLEMENTED` | `whatsappController.js`, `twilioMiddleware.js`, `userController.js` | HMAC-SHA1, OTP flow, `phoneVerified`, atomic `E11000`, `undo`/`category:` | No OTP attempt lockout, `+91`/`91` collision, ignores `user.currency`, unverified live |
| Database architecture | `PARTIALLY IMPLEMENTED` | `models/{User,Expense,Budget,RefreshToken}.js` | Minor-unit ints, TTL `RefreshToken`, compound indexes, `$sum` aggregation | No `phoneOtpAttempts`, UTC-vs-timezone, non-atomic rotation |
| REST API integration | `PARTIALLY IMPLEMENTED` | `backend/src/routes/*`, `frontend/src/services/*` | Clean contracts & validators on all key routes | `budgetId` vs `_id` type drift, auth response key inconsistency (`user` vs `data`), CSV drops `source`/`search` |
| Authentication & security | `PARTIALLY IMPLEMENTED` | `authController.js`, `csrfMiddleware.js`, `authMiddleware.js` | Pure `httpOnly` cookie auth, HS256, hashed rotation, CSRF guard | CSRF fail-open, `tv` bypass when missing, non-atomic rotation, password change doesn't log out UI |
| CSV export | `COMPLETE & VERIFIED` (static) | `expenseController.js:88-94, 610-635` | Leading-whitespace + formula char neutralization & RFC 4180 quoting | Unbounded memory read; UI drops `source`/`search` filters |
| Budget warnings | `IMPLEMENTED (NO CARRY-FWD)` | `Budget.js`, `Budget.tsx`, `Dashboard.tsx` | Currency-scoped `$sum`, uncapped %, `80%` warning & `exceeded` | No carry-forward; `null → 0` bug in `updateBudgetHandler` |
| Project architecture | `GOOD` | Root, `backend/`, `frontend/`, `ml-service/` | Clean separation, dead files removed, code-splitting active | 700+-line `expenseController.js`; inline route handlers |
| Environment configuration | `PARTIALLY IMPLEMENTED` | `backend/src/config/env.js`, `.env.example` | Startup validator checks JWT secrets & warns missing keys | `rateLimitMiddleware` reads `NODE_ENV` before `dotenv.config()`; `TWILIO_WEBHOOK_URL` path stripping |
| Responsive design | `IMPLEMENTED BUT UNVERIFIED` | `Dashboard.tsx`, `AddEditExpense.tsx`, `Budget.tsx`, `Analytics.tsx` | `grid-cols-2` categories, `sm:grid-cols-3` stats, `flex-wrap` pills, compact YAxis | 320px–1920px live browser check blocked |
| Performance & code quality | `GOOD (UNMEASURED RUNTIME)` | `frontend/dist/`, `Budget.js` | Entry JS `374.77 kB`, zero lint errors, `$sum` aggregation | No Lighthouse / API latency measurements; `strict: false` |
| Automated testing | `PARTIALLY IMPLEMENTED` | `backend/src/tests/`, `ml-service/tests/` | Backend `19/19` passed; Python `7/7` reported passed | `0` frontend tests, `0` DB integration tests, `0` E2E tests |
| Deployment configuration | `PARTIALLY IMPLEMENTED` | `vercel.json`, `render.yaml`, `docker-compose.yml`, `ci.yml`, `Dockerfile` | Non-root `python:3.14-slim` Dockerfile + `HEALTHCHECK` | CI `pytest tests/` `ModuleNotFoundError`; Vercel→Render 3rd-party cookies; Compose missing Twilio |
| GitHub documentation | `PARTIALLY IMPLEMENTED` | `README.md`, `FINOVA_SETUP_GUIDE.md`, `DEVELOPMENT_PROGRESS.md`, `P3_COMPLETION_REPORT.md` | Accurate JS ESM stack, Mermaid diagram, MIT `LICENSE` | `DEVELOPMENT_PROGRESS.md` & `P3_COMPLETION_REPORT.md` falsely say `evaluate_model.py` pending; README omits `62.50%` OOD |
| Final acceptance & deliverables | `PARTIALLY IMPLEMENTED` | Whole repo | Working local codebase + audit reports | Fix P0 regressions below before final deploy |

---

## 2. P0–P3 Regression Audit Results (Actual Source Verification)

### High / Critical Regressions & Gaps Found
1. **No OTP brute-force lockout** (`backend/src/controllers/userController.js:264-305`, `User.js:38-47`): No `phoneOtpAttempts` counter; shared IP limiter only across `/link`, `/verify`, `/send`.
2. **Cross-account WhatsApp hijacking via `+` phone mismatch** (`authController.js:59-67`, `userController.js:53-72, 202-222`, `whatsappController.js:80-84`): `919876543210` and `+919876543210` can coexist under unique sparse index; webhook `$in` returns whichever Mongo matches first.
3. **`tokenVersion` (`tv`) revocation bypass** (`authMiddleware.js:25`, `authController.js:186`): `if (typeof decoded.tv === 'number' && ...)` lets legacy tokens without `tv` bypass password-change / reuse revocation.
4. **Non-atomic refresh-token rotation + lockout risk** (`authController.js:161-203`): Concurrent `/refresh` tabs can fork token families; failure between `stored.save()` and `RefreshToken.create()` locks user out; normal logout replay bumps `tokenVersion` globally.
5. **CSRF fail-open + Bearer/Cookie precedence mismatch** (`csrfMiddleware.js:22-24, 29-50`, `authMiddleware.js:7-11`): `verifyCsrfOrigin` allows requests when `Origin`/`Referer`/`Sec-Fetch-Site` are all absent in `sameSite: 'none'` prod; skips CSRF if `Authorization: Bearer` is present even though `protect` prefers cookie.
6. **Cross-origin cookie blocking (Vercel → Render)** (`generateToken.js:7-12`, `frontend/vercel.json:1-5`): Separate origins make `httpOnly` cookies third-party (blocked by Safari ITP / strict Chrome). Needs a Vercel `/api` proxy rewrite or shared parent domain.
7. **Password change doesn't log out frontend** (`userController.js:151-155` vs `Settings.tsx:99-105`): Backend revokes all tokens & clears cookies, while UI stays logged in showing a success toast until the next 401.
8. **Spurious double-`401` on `/login` & `/register` + boot race** (`AuthProvider.tsx:37-51, 62-75`, `api.ts:29-33`): `getMe()` runs on public routes and `/auth/me` isn't excluded from auto-refresh (`GET /auth/me` → `POST /auth/refresh` → double `401`). Slow initial `getMe()` failing after fast `login()` can clear the new session.
9. **CI `pytest tests/` import bug** (`.github/workflows/ci.yml:56`, `ml-service/tests/test_main.py:3`): Bare `pytest tests/` fails with `ModuleNotFoundError: No module named 'app'` without `python -m pytest` or `PYTHONPATH=.`.
10. **WhatsApp webhook timeout & `undo` idempotency gap** (`expenseController.js:113`, `whatsappController.js:111-147, 150`): Groq `timeout: 10000` with default `maxRetries: 2` can stall ~30s+ (exceeding Twilio's 15s limit); `MessageSid` check runs *after* `undo`/`category:` — a retry can delete two expenses.
11. **WhatsApp ignores `user.currency`** (`whatsappController.js:51-65, 160`): `parseHybrid` defaults to `'INR'`, so USD/EUR/GBP/AED users texting `"Lunch 25"` get stored as `₹25 INR`.
12. **`.normalizeEmail()` legacy login regression** (`authRoutes.js:17, 35`): Default `.normalizeEmail()` strips Gmail dots/`+tag`, locking out pre-existing accounts with dots/`+tag`.
13. **`TWILIO_WEBHOOK_URL` path/query stripping** (`env.js:42-49`, `twilioMiddleware.js:17-22`): `new URL(...).origin` strips path prefixes/queries, breaking HMAC validation if deployed under a prefix.
14. **LLM `<expense_message>` tag breakout** (`expenseController.js:125`): Raw message interpolated without stripping `</expense_message>`.

### Medium Regressions & Findings
- **`rateLimitMiddleware.js:3-4`** reads `NODE_ENV` before `dotenv.config()` runs (`index.js:20`, ESM import hoisting).
- **Deterministic parser bugs** (`expenseController.js:208-311`): `"burgers 2 for 300"` matches `rs 2` (`amount=2`, missing `\b`); `"spent 2 coffees for 150"` matches `spent 2`; `"Spent (-500) on lunch"` bypasses negative check; `"bought medicine 200"` matches `shopping` before `health`; ML fusion (`confidence >= 0.35`) can overwrite exact keyword matches with `'other'`.
- **UTC vs `user.timezone`** (`expenseController.js:115, 280, 342, 658`, `Budget.js:80-81`, `Dashboard.tsx:55-56`, `Budget.tsx:37-38`): IST `00:00–05:29` off-by-one day/month; `endOfMonth` drops `.999` ms.
- **`updateBudgetHandler` turns `null` into `0`** (`budgetRoutes.js:121-125`).
- **Mixed-currency display leaks:** `Dashboard.tsx:629,632` (rail uses profile `currency`), `Budget.tsx:147,241-244` (category breakdown divides multi-currency numerator by single-currency denominator), `Analytics.tsx` KPIs still show naive summed total.
- **`Settings.tsx` OTP UI bugs:** False `"Verification code sent"` toast if `otpSent: false`; misses `setWhatsappNotif(true)` after verify; doesn't sync `localStorage` `user`.
- **`TransactionList.tsx:102-105`:** CSV export drops active `source` and `search` filters.
- **`ConfirmDialog.tsx:27-34, 46`:** No focus trap, and `Escape`/backdrop close even while `loading={true}`.
- **`docker-compose.yml`:** Re-runs `npm ci` on every restart; omits Twilio env vars; no `frontend` service.
- **Duplicate `SIGINT` listener** (`db.js:33-37` exits before `index.js:118-126` `server.close()` completes).
- **Stale docs:** `DEVELOPMENT_PROGRESS.md` and `P3_COMPLETION_REPORT.md` still state `evaluate_model.py` is "pending" even though `ml-service/app/eval_report.json` (`2026-12-20T06:42:08Z`) already exists!

### Verified Clean
- `sanitizeUser` does **not** leak `password`, `phoneOtpHash`, `phoneOtpExpiresAt`, or `tokenVersion`.
- `POST /api/v1/whatsapp/send` strictly restricts target to `req.user.phone` with `phoneVerified === true`.
- `query.source` validated and allowlisted on `/expenses`, `/analytics`, `/export`; `search` regex escaped & capped at 100 chars.
- CSV formula neutralization handles leading whitespace (`/^\s*[=+\-@\t\r]/`) & RFC 4180 quoting.
- `Expense.amountMinor` enforces positive integer (`min: 1`, `Number.isInteger`).
- `Budget.getBudgetStatus` scopes `$match` by `ObjectId(userId)` + `budget.currency` and handles `amountMinor === 0` safely.
- `AppLayout.tsx`, `AuthShell.tsx`, `ThemeProvider.tsx`, `index.css` have no invalid Tailwind v3.4 utility classes.

---

## 3. Forensic Machine Learning Audit (`eval_report.json`)

| Metric | Value (Verified from `ml-service/app/eval_report.json`) |
|---|---:|
| Unique synthetic rows / base cores | `5,400` rows / `1,675` base cores |
| Random-split base-core overlap | **`975 / 1,080` (`90.28%`)** |
| Random-split accuracy / Macro-F1 | `1.0000` / `1.0000` *(inflated)* |
| `GroupShuffleSplit` accuracy / Macro-F1 | `1.0000` / `1.0000` *(`4,356` train / `1,044` test — still inflated!)* |
| **Independent OOD overall (`n=120`)** | **`62.50%` accuracy / `64.87%` Macro-F1 / `64.87%` Weighted-F1** |
| English OOD (`n=48`) | `77.08%` accuracy / `78.15%` Macro-F1 |
| Hinglish OOD (`n=48`) | `75.00%` accuracy / `73.55%` Macro-F1 |
| **Hindi Devanagari OOD (`n=24`)** | **`8.33%` accuracy (`2/24`) / `1.33%` Macro-F1** |
| Misclassified samples | `45 / 120` |

### Root-Cause Analysis
1. **Why Hindi = `8.33%` (`2/24`) AND why `bills` is over-predicted everywhere:**
   - **Zero Devanagari training samples** exist in `generate_training_data.py`.
   - Default `TfidfVectorizer` (`train_model.py:54-60`) uses `token_pattern=r"(?u)\b\w\w+\b"`, which **drops Unicode combining marks/matras (`Mn`/`Mc`)**, breaking Devanagari tokens apart, alongside `stop_words="english"`.
   - Every all-OOV query (all 24 Hindi rows + unseen English tokens like `earbuds`, `boat`, `uniqlo`, `charging`, `latte`, `aloo`, `pyaz`, `tamatar`) maps to the **all-zero TF-IDF vector `[0, 0, ..., 0]`**.
   - With balanced classes (`360` train rows each → equal prior `1/12 = 0.0833`), `MultinomialNB` hits a 12-way tie and **`np.argmax` deterministically picks index `0` alphabetically = `'bills'`**! Getting the 2 actual `bills` Hindi rows right yields literally `2/24 = 0.0833`.
2. **Why `GroupShuffleSplit` still hit `1.00`:**
   - Every category has completely **disjoint `{places}` and template keywords**. Grouping by `template + place` prevents identical base-core pairs, yet both `template` and `place` still appear separately in `X_train` and `X_test`.
3. **UI Honesty Bug:** `Dashboard.tsx:646` and `NaturalLanguageParser.tsx:125` display `metadata.test_accuracy` (`"100.0%"`) verbatim — misleading users/recruiters when true OOD accuracy is `62.50%` (`8.33%` Hindi).
4. **Abstention / Calibration:** Backend correctly skips ML override when `confidence < 0.35`, **but** FastAPI `/predict` itself returns `"bills"` with `~0.0833` confidence instead of abstaining (`"other"` / `is_ood: true`) when `tfidf_nnz == 0`.
5. **Orphaned Artifact:** `ml-service/app/vectorizer.joblib` (`149,116 B`, `2026-12-18`) is stale, unused by `main.py`, and still copied into the Docker image via `COPY app/ ./app/`.
6. **Future Training Rule:** Do **not** tune hyperparameters directly on the 120-row `independent_eval.csv`. Add realistic multilingual/Devanagari + overlapping-brand training data with `char_wb` n-grams (or multilingual embeddings), add OOD abstention, and evaluate on a **fresh held-out test set**.

---

## 4. Test, Build & Performance Execution Evidence

| Check | Directory | Exit Code | Result | Type |
|---|---|---:|---|---|
| `npm test` (`vitest run`) | `backend` | `0` | **5/5 files, 19/19 passed** (`17.33s`) | Unit + mocked `axios` contract tests |
| `npx tsc --noEmit` | `frontend` | `0` | **0 errors** (`strict: false` confirmed) | Static type check |
| `npm run lint` (`eslint --max-warnings 0`) | `frontend` | `0` | **0 errors, 0 warnings** | Static lint |
| `npm run build` *(prior turn)* | `frontend` | `0` | Entry `374.77 kB` (gzip `122.39 kB`), CSS `37.52 kB`, lazy `PieChart` `414.02 kB` | Production bundle |
| `py -m pytest tests/` *(user-verified locally)* | `ml-service` | `0` | **7/7 passed** | FastAPI TestClient |
| `npm audit` | `backend` | *Blocked* | `403 Forbidden` (offline sandbox) | Dependency scan |
| Frontend tests / E2E / DB integration | `frontend`/`backend` | — | **0 test files exist** | Missing |
| Lighthouse / API latency / Coverage | — | — | **Not measured** | Unavailable |

---

## 5. End-to-End Workflow Status

- **Register → Login → Refresh → Logout:** `PARTIAL` (works locally; non-atomic rotation, `tv` bypass, password change UI sync gap, double-401 on `/login`, cross-origin cookie blocking risk).
- **Manual / AI Expense Creation, Edit, Delete:** `PARTIAL` (core CRUD works; parser bugs on `"burgers 2 for 300"`, `"(-500)"`, `"bought medicine"`, and `NaturalLanguageParser` lacks currency dropdown).
- **Search, Filter, Sort, Paginate:** `PASS (static)` / CSV export drops `source` & `search`.
- **Budgets, 80% Warnings, Carry-Forward:** `PARTIAL` (80% warning & exceeded exist; **carry-forward missing**; `null → 0` bug; mixed-currency breakdown bug).
- **Phone Verification & WhatsApp:** `BLOCKED / PARTIAL` (OTP implemented, **no attempt lockout**, `+91` collision, ignores `user.currency`, **no live Twilio message verified**).
- **AI Failure → ML Fallback:** `PARTIAL` (`mlIntegration` contract tests pass; live Groq + live Uvicorn socket not re-run this pass).

---

## 6. BudgetBot Comparison

`github.com/RituGupta23/BudgetBot` is not publicly accessible (private/deleted/renamed), and `budget-bot-two.vercel.app` is unreachable from this offline sandbox. Only BudgetBot's public summary (React + JWT + Groq + Naive Bayes fallback + WhatsApp dual-logging + live Vercel deployment) is known. **Finova AI cannot be declared the winner without BudgetBot's source code**, and **BudgetBot is not scored**.

---

## 7. Final Scoring (Out of 100 — Evidence-Based)

| Category | Max | Initial | Final | Justification |
|---|---:|---:|---:|---|
| Feature completeness | 15 | 10 | **11** | Added Today spend, 80% alerts, source filter, sort, 404, ErrorBoundary, ConfirmDialog, OTP UI; still missing Landing, Onboarding, Forgot Password, carry-forward, FX |
| Frontend & UI/UX | 15 | 10 | **11** | Clean Unstop-style UI, 0 lint warnings, `isError`, a11y progress; penalized for `"100.0%"` badge, double-401 on `/login`, password-change sync bug, currency display bugs, `ConfirmDialog` focus trap, `strict: false`, blocked screenshots |
| Backend architecture | 10 | 6 | **7** | `env.js`, CSRF, rate limiters, real `/ready`, `SIGTERM`; penalized for `dotenv` import hoisting, duplicate `SIGINT`, 700+-line controller, inline routes, unused deps |
| Database design | 8 | 5 | **6** | `RefreshToken` TTL, `tokenVersion`, integer minor units, `$sum` agg, tx fallback; penalized for no `phoneOtpAttempts`, `+91`/`91` gap, non-atomic rotation, UTC-vs-timezone |
| AI & ML | 12 | 5 | **6** | Honest OOD eval (`62.5%`, EN `77.1%`, Hinglish `75.0%`, Hindi `8.3%`), root cause proven, unified pipeline; penalized for Hindi `8.3%`, `bills` tie-break, `90.28%` leakage, parser edge bugs, ML overwrite bug, LLM tag breakout |
| WhatsApp integration | 8 | 3 | **4** | Locked `/send`, OTP flow, `phoneVerified`, atomic `E11000`, HMAC; penalized for no OTP lockout, `+91` collision, `undo` before dedupe, ignores `user.currency`, webhook path stripping, unverified live |
| Security | 10 | 4 | **6** | Pure `httpOnly` cookie auth, HS256, hashed tokens, CSRF guard, NoSQL fixed, CSV fixed; penalized for CSRF fail-open + Bearer precedence, `tv` bypass, non-atomic rotation, OTP brute force, `.normalizeEmail()`, tag breakout |
| Testing & reliability | 8 | 2 | **4** | `19/19` backend + `7/7` Python + `0` lint warnings; penalized for `0` frontend/DB/E2E tests, mocked `axios` integration, `strict: false`, CI `pytest` path bug |
| Performance | 4 | 2 | **3** | Entry JS cut **−66%** (`374.77 kB`), `$sum` agg; penalized for unmeasured Lighthouse/API latencies & unbounded `/my` + CSV |
| Deployment readiness | 4 | 1 | **2** | `vercel.json`, `render.yaml`, `docker-compose.yml`, `ci.yml`, hardened `Dockerfile`; penalized for CI `pytest` bug, 3rd-party cookie blocking, missing Compose Twilio vars, orphaned `vectorizer.joblib`, undeployed |
| GitHub documentation | 3 | 1 | **2** | Accurate JS ESM README, Mermaid diagram, `LICENSE`; penalized for stale "pending eval" notes in progress/P3 docs, omitted `62.5%` OOD metrics, overstated `ConfirmDialog` |
| Resume value & originality | 3 | 2 | **2** | Stronger architecture than typical MERN CRUD + honest ML leakage audit; held back until P0 regressions fixed & live deployed |
| **Total** | **100** | **51** | **64 / 100** | **+13 strictly earned points** |

---

## 8. Resume Readiness & Interview Prep

- **Verdict:** **Almost ready** — strong engineering story once P0 regressions are fixed and all 3 services are deployed live. **Do NOT put `"100% ML accuracy"` or `"supports Hindi ML"` on your resume!**
- **3 Verified, Honest Resume Bullet Points:**
  1. **Built Finova AI**, a full-stack expense tracker (**React 18, TypeScript, Vite, Node.js/Express, MongoDB, Python FastAPI**) with minor-unit integer accounting, currency-scoped `$sum` budget aggregations (80% warning & overspend alerts), route-level code-splitting (entry JS reduced from `1.11 MB` to `375 kB`), and formula-safe CSV export.
  2. **Designed a unified 3-tier AI + ML parsing pipeline** combining **Groq LLM (`llama-3.1-8b-instant`)**, a **FastAPI `TF-IDF + MultinomialNB` service** (12 categories, confidence fusion, deterministic Hinglish fallback), and performed a **template-leakage & OOD audit** revealing `90.28%` random-split overlap vs `62.5%` independent OOD accuracy (`77.1%` EN, `75.0%` Hinglish, `8.3%` Devanagari Hindi).
  3. **Hardened authentication & Twilio WhatsApp webhooks** using `httpOnly` HS256 JWT cookies, SHA-256 hashed refresh-token rotation with reuse detection, constant-time HMAC-SHA1 signature verification, 6-digit OTP verification, atomic `MessageSid` idempotency, and automated tests (**19 backend Vitest + 7 Python pytest + 0 ESLint warnings**).
- **Claims That MUST NOT Appear on Your Resume:** `"100% ML accuracy"`, `"93.7% real-world accuracy"`, `"Hindi Devanagari ML support"`, `"Playwright E2E"`, `"full TypeScript strict mode"`, `"production-verified live WhatsApp"`, `"FX currency conversion"`, `"budget carry-forward"`.
- **20 Likely Technical Interview Questions:**
  1. Why did your random split hit `100%` accuracy while independent OOD scored `62.5%`?
  2. Why did `MultinomialNB` predict `bills` for every single unknown Hindi Devanagari input?
  3. Why did `GroupShuffleSplit` on `template+place` *still* return `100%`?
  4. How does `TfidfVectorizer`'s default `token_pattern` break Devanagari script?
  5. How would you prevent all-OOV queries from returning a class guess (abstention/calibration)?
  6. Explain your refresh-token rotation & reuse-detection race condition on concurrent tabs.
  7. Why does `verifyCsrfOrigin` fail open if `Origin` and `Referer` are missing under `sameSite: 'none'`?
  8. Why do `httpOnly` cookies break on separate Vercel and Render domains in Safari?
  9. Why did `rateLimitMiddleware.js` read `NODE_ENV` before `dotenv.config()` in ESM?
  10. How could `919876543210` and `+919876543210` cause cross-account WhatsApp hijacking?
  11. Why does Twilio retry cause double deletion if `undo` runs before `MessageSid` dedupe?
  12. Why did `.normalizeEmail()` break legacy Gmail dot/`+tag` logins?
  13. How do you defend against `</expense_message>` tag breakout in LLM prompts?
  14. Why store money as integer `amountMinor` and use MongoDB `$sum` aggregation?
  15. How do UTC boundaries produce off-by-one-day bugs for IST (`Asia/Kolkata`) users?
  16. Why should `Budget` prevent currency mixing instead of summing INR and USD?
  17. How do you test an auth flow without firing double-401s on `/login`?
  18. How did route-level `React.lazy` reduce your initial Vite chunk by 66%?
  19. Why does `ConfirmDialog` need a focus trap and `loading` guard on `Escape`?
  20. Why did bare `pytest tests/` fail in GitHub Actions while `python -m pytest` passed locally?

---

## 9. Prioritized Final Improvement Recommendations

1. **Must-Fix Before Deploy (P0 — ~1 day):**
   - Add `phoneOtpAttempts` lockout (max 5 tries) + separate rate limiters for `/link` vs `/verify` + canonical E.164 `+` normalization on `User.phone`.
   - Fix `tv` claim check (`(decoded.tv ?? 0) !== (user.tokenVersion || 0)`), make refresh-token rotation atomic (`findOneAndUpdate`), don't bump `tokenVersion` on normal logout replay.
   - Make `verifyCsrfOrigin` fail-closed on cookie requests + add Vercel `/api/*` rewrite proxy (solves cross-origin 3rd-party cookie blocking!).
   - Fix `rateLimitMiddleware.js` lazy/env reading, remove `.normalizeEmail()` dot-stripping (use `trim().toLowerCase()`), escape `<expense_message>` tags, pass `user.currency` into `parseHybrid`, set Groq `maxRetries: 0` inside WhatsApp webhook, move `MessageSid` dedupe *before* `undo`/`category:`.
   - Fix CI `.github/workflows/ci.yml:56` (`python -m pytest tests/`), fix password-change logout in `Settings.tsx`, skip `/auth/me` from auto-refresh in `api.ts` + guard initial `getMe()` race.
2. **High-Value Polish (P1 — ~1 day):**
   - Show honest OOD accuracy or `"ML Online"` (not `"100.0%"`) in Dashboard/Parser UI; delete orphaned `ml-service/app/vectorizer.joblib`; fix `eval_report.json` docs in `DEVELOPMENT_PROGRESS.md`, `P3_COMPLETION_REPORT.md`, and `README.md`.
   - Fix deterministic parser edge cases (`burgers 2`, `spent 2 coffees`, `(-500)`, `bought medicine`, ML `>= 0.35` overwrite), `updateBudgetHandler` `null → 0`, CSV export passing `source`/`search`, `Dashboard`/`Budget` mixed-currency math, `Settings` false OTP delivery toast, and `db.js` duplicate `SIGINT`.
3. **Portfolio Upgrade (P2 — ~2 days):**
   - Expand ML with Devanagari / char-wb n-grams + OOD abstention evaluated on a **fresh** held-out test set.
   - Add Supertest + MongoDB Memory Server integration tests, frontend component tests, enable `strict: true`, add focus trap to `ConfirmDialog`, capture real desktop/mobile screenshots + deploy live.

---

## Final Classification

### **Good portfolio project** *(Score: **64 / 100**)*

- **Deployment Ready?** **NO** (fix the P0 list above first).
- **Resume Ready?** **Conditional** (use only the verified honest bullets above; never claim `100%` ML accuracy or Hindi ML support).
- **Next Step:** Waiting for your explicit approval before modifying any code, committing, pushing, or deploying.
