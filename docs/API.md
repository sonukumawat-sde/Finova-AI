# Finova AI — API Reference

Base URL (local development):

- **Backend API:** `http://localhost:5000/api/v1`
- **ML Service:** `http://localhost:8000`

All protected backend endpoints accept authentication via the `httpOnly` `token` cookie (preferred) or `Authorization: Bearer <access_token>`. State-changing requests that carry auth cookies also pass through CSRF `Origin` / `Referer` / `Sec-Fetch-Site` validation (`backend/src/middlewares/csrfMiddleware.js`).

Supported currencies: `INR`, `USD`, `EUR`, `GBP`, `AED`.  
Supported categories (12): `food`, `groceries`, `transport`, `shopping`, `entertainment`, `health`, `education`, `rent`, `bills`, `utilities`, `travel`, `other`.

---

## Health & Readiness

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns process health status and ISO timestamp (`200 OK`). |
| `GET` | `/ready` | Public | Checks live MongoDB connection (`mongoose.connection.readyState === 1`). Returns `200` when connected or `503` otherwise. |

---

## Authentication (`/api/v1/auth`)

Rate-limited via `authLimiter` (20 req / 15 min in production; 100 in development).

| Method | Path | Auth | Request Body / Params | Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | `name` (2–50), `email`, `password` (8–128), optional `phone`, `currency`, `timezone` | Creates user, hashes password (`bcryptjs`), issues `token` (15m) and `refreshToken` (30d) `httpOnly` cookies, stores SHA-256 hash in `RefreshToken`. |
| `POST` | `/auth/login` | Public | `email`, `password` | Verifies credentials (dummy bcrypt compare on missing user), rotates and sets `httpOnly` auth cookies. |
| `POST` | `/auth/refresh` | Cookie | `refreshToken` cookie | Validates HS256 JWT + `tokenVersion`, rotates token hash in DB. Replaying a revoked token triggers reuse detection and invalidates user sessions. |
| `POST` | `/auth/logout` | Cookie | — | Revokes refresh token record if present and clears `token` & `refreshToken` cookies. |
| `GET` | `/auth/me` | Protected | — | Returns the authenticated user profile (sanitized; never exposes `password`, OTP hash, or `tokenVersion`). |

---

## Users (`/api/v1/users`)

All routes require `protect`.

| Method | Path | Rate Limit | Request Body | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/users/profile` | Global | — | Returns current user profile. |
| `PATCH` / `PUT` | `/users/profile` | Global | Optional `name`, `phone`, `currency`, `timezone`, `theme` (`light`/`dark`/`system`) | Updates allowed profile fields. |
| `PATCH` | `/users/preferences` | Global | `notificationPreferences.email` (bool), `notificationPreferences.whatsapp` (bool) | Updates notification toggles. |
| `PATCH` / `PUT` | `/users/password` | Global | `currentPassword`, `newPassword` (8–128) | Verifies current password, updates hash, increments `tokenVersion` to revoke active sessions, clears cookies. |
| `GET` | `/users/whatsapp/config` | Global | — | Returns user's WhatsApp link/verification status and backend Twilio configuration flag. |
| `POST` | `/users/whatsapp/link` | `whatsappSendLimiter` (10 / 15m prod) | `phone` (E.164 or 7–16 digits) | Generates a 6-digit OTP (hashed, 10-minute expiry, attempt counter reset). Sends via Twilio when configured. |
| `POST` | `/users/whatsapp/verify` | `otpVerifyLimiter` (10 / 15m prod) | `otp` (`^\d{6}$`) | Verifies OTP, enforces attempt limit via `phoneOtpAttempts`, marks `phoneVerified: true`. |
| `DELETE` | `/users/account` | Global | — | Deletes user account and associated data. |

---

## Expenses & AI Parsing (`/api/v1/expenses`)

All routes require `protect`. Static routes are registered before `/:id`.

| Method | Path | Rate Limit | Query / Body | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/expenses` | Global | Query: `page` (>=1), `limit` (1–100), `category`, `source` (`web`/`whatsapp`), `sort` (`newest`/`oldest`/`highest`/`lowest`), `search` (max 100 chars, regex-escaped), `startDate`, `endDate` (ISO 8601) | Paginated, filtered expense list. |
| `GET` | `/expenses/my` | Global | — | Returns all expenses for the authenticated user. |
| `POST` | `/expenses` | Global | Body: `amountMinor` (int > 0) or `amount` (float > 0), optional `currency`, `category`, `note`/`description` (max 200), `transactionDate`/`date` (ISO 8601), `source` (`web`/`whatsapp`) | Stores monetary value as integer minor units (`amountMinor`). |
| `GET` | `/expenses/:id` | Global | Param: `id` (Mongo ObjectId) | Fetch single expense scoped to authenticated user. |
| `PATCH` / `PUT` | `/expenses/:id` | Global | Param: `id`; optional updatable expense fields | Updates expense scoped to authenticated user. |
| `DELETE` | `/expenses/:id` | Global | Param: `id` | Deletes expense scoped to authenticated user. |
| `POST` | `/expenses/parse` | `aiParseLimiter` (20 / min prod) | Body: `message` (string, 1–500 chars) | Runs the 3-tier hybrid pipeline (`Groq LLM` + `FastAPI ML` + `deterministic fallback`). Returns structured preview (`amount`, `currency`, `category`, `date`, `note`, `parser`, `confidence`, `requiresConfirmation`, optional `mlPrediction` with top-3 categories). Does **not** persist to MongoDB until confirmed by the user. |
| `GET` | `/expenses/ml-status` | Global | — | Checks FastAPI ML service `/health` (`2500ms` timeout) and returns `online`, `modelLoaded`, `categories`, and `metadata`. |
| `GET` | `/expenses/analytics` | Global | Query: `category`, `source`, `search`, `startDate`, `endDate` | Aggregated spending analytics (category breakdown, time series, currency totals). |
| `GET` | `/expenses/export` | Global | Query: `category`, `source`, `search`, `startDate`, `endDate` | Exports filtered expenses as RFC 4180 CSV with leading-whitespace formula-injection neutralization. |

---

## Budgets (`/api/v1/budgets`)

All routes require `protect`. Budget utilization is computed live via MongoDB `$sum` aggregation scoped to the budget's currency (never summing mixed currencies together).

| Method | Path | Query / Body | Notes |
| --- | --- | --- | --- |
| `GET` | `/budgets` | — | Lists all budgets for authenticated user sorted by `year`, `month` descending. |
| `GET` | `/budgets/status` | Query: optional `month` (1–12), `year` (2020–2100) | Defaults to current UTC month/year. Returns `amountMinor`, `spentMinor`, `remainingMinor`, uncapped `utilization` %, and `alertLevel` (`none` / `normal` / `warning` at >= 80% / `exceeded`). |
| `GET` | `/budgets/:id` | Param: `id` (Mongo ObjectId) | Fetch single budget scoped to authenticated user. |
| `POST` | `/budgets` | Body: `month`, `year`, `amountMinor` (int >= 0) or `amount` (float >= 0), optional `currency` | Upserts monthly budget (`unique { userId, month, year }`). |
| `PATCH` / `PUT` | `/budgets/:id` | Param: `id`; optional `amountMinor`, `amount`, `currency` | Updates budget limit/currency (`spentMinor` is always calculated live). |
| `DELETE` | `/budgets/:id` | Param: `id` | Deletes budget scoped to authenticated user. |

---

## Analytics (`/api/v1/analytics`)

All routes require `protect`.

| Method | Path | Query | Notes |
| --- | --- | --- | --- |
| `GET` | `/analytics` | `category`, `source`, `search`, `startDate`, `endDate` | Reuses `getAnalytics` controller for dashboard/analytics charts and multi-currency breakdowns. |
| `GET` | `/analytics/budget-status` | `month`, `year` | Returns live `Budget.getBudgetStatus(...)` summary for the requested period. |

---

## WhatsApp Integration (`/api/v1/whatsapp`)

| Method | Path | Auth / Security | Request / Notes |
| --- | --- | --- | --- |
| `POST` | `/whatsapp/webhook` | Twilio HMAC-SHA1 (`verifyTwilioSignature`, `crypto.timingSafeEqual`) | Receives incoming Twilio WhatsApp messages (`From`, `Body`, `MessageSid`). Skips CSRF and global IP rate limit. Enforces `phoneVerified`, checks `externalMessageId` (`MessageSid`) idempotency **before** `undo` / `category: <name>` commands, runs `parseHybrid` with `user.currency`, `groqTimeoutMs: 6500`, `groqMaxRetries: 0`, and responds with XML-escaped TwiML. |
| `POST` | `/whatsapp/status` | Twilio HMAC-SHA1 (`verifyTwilioSignature`) | Receives Twilio delivery status callbacks. |
| `POST` | `/whatsapp/send` | `protect` + `whatsappSendLimiter` (10 / 15m prod) | Body: `message` (1–500 chars). Restricted strictly to the authenticated user's own verified phone number. |
| `GET` | `/whatsapp/config` | `protect` | Returns Twilio configuration state (never leaks credentials). |

---

## Python ML Microservice (`ml-service`, port `8000`)

Defined in `ml-service/app/main.py` using FastAPI and Pydantic v2 validation. CORS is restricted via `ALLOWED_ORIGINS`.

| Method | Path | Request Body | Response / Notes |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Returns `status` (`healthy`/`degraded`), `model_loaded`, `categories`, and `metadata`. |
| `POST` | `/predict` | `{ "description": "string (1–500 chars)" }` | Returns `category`, `confidence` (`0.0–1.0`), and `all_probabilities` across all 12 categories. Returns `503` if model is unavailable. |
| `POST` | `/predict/batch` | `{ "descriptions": ["..."] }` (1–100 items, each <= 500 chars) | Returns `{ "predictions": [...] }`. |
| `GET` | `/categories` | — | Returns `{ "categories": [...] }` (12 canonical lowercase category IDs). |
| `GET` | `/model/info` | — | Returns `ml-service/app/metadata.json` (`503` if missing). |
