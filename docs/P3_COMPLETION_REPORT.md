# Finova AI — P3 Completion Report

**Date:** 2026-12-20  
**Scope:** P3 improvements, Python dependency alignment, ML template-leakage investigation, independent multilingual evaluation suite, backend-to-ML integration tests, final UI/a11y polish, and documentation sync.  
**Git / Deploy Status:** **No commits, pushes, or deployments performed** (paused pending explicit user approval).

---

## 1. Python Dependency Alignment

| Artifact | Change Applied |
|---|---|
| `ml-service/requirements.txt` | Aligned runtime pins with verified local Python `3.14.3` stack (`fastapi==0.168.3`, `scikit-learn==1.10.0`, `pandas==3.1.2`, `joblib==1.6.0`; safe bounds `uvicorn>=0.32.0`, `numpy>=2.2.0`, `pydantic>=2.9.0`). Removed unused `pydantic-settings`, `python-multipart`. |
| `ml-service/requirements-dev.txt` | Split test dependencies cleanly: `pytest==9.2.0`, `httpx==0.29.0`. |
| `ml-service/Dockerfile` | Updated base image `python:3.11-slim` → **`python:3.14-slim`** so container pickle format matches local training runtime; kept non-root `appuser`, `$PORT`, and `HEALTHCHECK`. |
| `.github/workflows/ci.yml` | Updated `python-version: "3.14"`, installs both `requirements.txt` and `requirements-dev.txt`, executes `generate_training_data.py`, `train_model.py`, `evaluate_model.py`, and `pytest tests/`. |
| `README.md` & `FINOVA_SETUP_GUIDE.md` | Updated prerequisite to Python >= 3.11 (verified locally on `3.14.3`), added `requirements-dev.txt` and `evaluate_model.py`, and explicitly disclosed synthetic template-leakage caveats. |

---

## 2. Template-Level Data Leakage Investigation (Root Cause of `1.00` Accuracy)

Inspecting the user-verified `ml-service/app/metadata.json` (`2026-12-20T06:29:04Z`: `5,400` unique samples, `4,320` train, `1,080` test, `1.0` accuracy / Macro-F1 / Weighted-F1 across all 12 classes) explains why the synthetic model scored `100%`:

1. **Disjoint category vocabularies:** Each category in `generate_training_data.py` uses a completely non-overlapping list of `{places}` (e.g., `Swiggy`/`Zomato` only in `food`, `Blinkit`/`Zepto` only in `groceries`, `BESCOM`/`Indane` only in `utilities`, `Jio`/`Airtel` only in `bills`, `IndiGo`/`IRCTC` only in `travel`).
2. **Base-phrase overlap across random splits:** Each `{template} × {place}` produces only ~100–240 unique base phrases per category, repeated across `450` rows with only random prefixes (`paid for `, `spent on `), suffixes (`today`, `yesterday`, `aaj`, `kal`), or amounts (`rs 250`). Random `train_test_split` places the **same core base phrase** in both `X_train` and `X_test`.
3. **Bag-of-words memorization:** `TF-IDF (1,2-grams) + MultinomialNB` achieves `1.00` simply by memorizing those disjoint place/template tokens — **this MUST NOT be reported as real-world production accuracy.**

### Remediation Artifacts Created (Ready for Local Execution)
- **`ml-service/datasets/independent_eval.csv`:** 120 hand-written out-of-distribution rows (10 per class × 12 classes) covering **English, Hinglish, and Hindi (Devanagari)** with zero shared templates and unseen merchants/phrasing.
- **`ml-service/training/evaluate_model.py`:** Measures:
  1. Exact **base-core template leakage %** under random `train_test_split`
  2. Leakage-free **`GroupShuffleSplit`** score (zero shared base phrases across train/test)
  3. **Out-of-distribution accuracy / Macro-F1 / Weighted-F1** on `independent_eval.csv`, broken down by language (`english`, `hinglish`, `hindi`) + misclassified examples → outputs `ml-service/app/eval_report.json`.

> **Verified Result (`ml-service/app/eval_report.json`, `2026-12-20T06:42:08Z`):** Random-split base-core overlap = **`90.28%`** (`975/1,080`); `GroupShuffleSplit` = `1.00` (disjoint `{places}`); **Independent OOD (`n=120`) = `62.50%` accuracy / `64.87%` Macro-F1** (English `77.08%`, Hinglish `75.00%`, **Hindi Devanagari `8.33%`** — `45/120` misclassified). See [FINAL_VERIFICATION_REPORT.md](FINAL_VERIFICATION_REPORT.md).

---

## 3. New Automated Tests Added

- **`ml-service/tests/test_main.py` (7 tests, ready for local pytest):**
  - `test_health_endpoint` (asserts `healthy` & `model_loaded: True`)
  - `test_categories_endpoint`
  - `test_model_info_endpoint`
  - `test_predict_success_returns_valid_probabilities` (asserts `food`, `0 <= conf <= 1`, probability sum `≈ 1.0`)
  - `test_predict_batch_success` (3 predictions, exact categories, probability sums `≈ 1.0`)
  - `test_predict_rejects_empty_description`
  - `test_predict_batch_rejects_oversized_item`
- **`backend/src/tests/mlIntegration.test.ts` (5 tests, verified PASS via `npm test`):**
  - Verifies exact backend-to-ML HTTP contract (`/health` & `/predict` URL, payload, timeouts), ML probability fusion + top-3 sorting (`parser: 'ml'`), `requiresConfirmation` on low confidence (`0.38`), graceful degradation to `deterministic` on `500`, and `online: false` when unreachable.
  - *Note:* Uses `vi.spyOn(axios, ...)` because the Windows sandbox blocks loopback socket connections inside automated runs; live Uvicorn socket testing should be done locally.

---

## 4. Remaining Frontend Polish & Accessibility Completed

- **`frontend/src/pages/AddEditExpense.tsx`:** Converted Category label/grid to semantic `<fieldset>`/`<legend>`, added `aria-pressed`, improved 320px responsiveness (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4`), disabled submit when edit fetch fails.
- **`frontend/src/pages/Analytics.tsx`:** Changed period filter row to `flex-wrap` (no hidden horizontal scroll on mobile).
- **`frontend/src/components/expense/NaturalLanguageParser.tsx`:** Added explicit error throw if `onSaveExpense` prop is omitted so it never silently clears input.
- **`frontend/src/main.tsx`:** Enabled `future={{ v7_startTransition: true }}` on `<RouterProvider>` to eliminate the React Router v7 warning.

---

## 5. Final Verification Results (Actual Executed Outputs)

| Check | Directory | Exit Code | Result |
|---|---|---:|---|
| `npm test` (`vitest run`) | `backend` | `0` | **5/5 files, 19/19 tests passed** (`7.57s`) |
| `npx tsc --noEmit` | `frontend` | `0` | **0 errors** (`strict: false`) |
| `npm run lint` (`eslint --max-warnings 0`) | `frontend` | `0` | **0 errors, 0 warnings** |
| `npm run build` (`vite build`) | `frontend` | `0` | **`2206` modules**, entry `index-Ct1HIOM3.js` `374.77 kB` (gzip `122.39 kB`), CSS `37.52 kB`, lazy `PieChart` `414.02 kB`, zero warnings |
| User-run local ML retrain (`Python 3.14.3`) | `ml-service` | `0` | `5,400` rows, `1.0` synthetic accuracy, `4/4` initial pytest, `pip check` clean |
| `py training/evaluate_model.py && py -m pytest tests/` | `ml-service` | `0` | **7/7 pytest passed**; `eval_report.json` OOD `62.50%` (EN `77.08%`, Hinglish `75.00%`, Hindi `8.33%`) |
| `npm audit` | `backend` | *Blocked* | Offline sandbox returns `403 Forbidden` to `registry.npmjs.org` |

---

## 6. Remaining Blockers Before Final Deployment

1. **Run new ML evaluation & expanded pytest locally (Python 3.14.3):**
   ```powershell
   cd e:\Project\Finova-AI\ml-service
   py training/evaluate_model.py
   py -m pytest tests/
   ```
   Review `ml-service/app/eval_report.json` — specifically check **Hindi (Devanagari)** and **Hinglish** OOD accuracy (expected to be much lower than `1.00`, because English TF-IDF `stop_words='english'` + Latin-only training data won't cover Devanagari tokens; document honestly or expand training data before advertising multilingual ML).
2. **Live external service verification:** Test Groq API live response, MongoDB Atlas connection, and real Twilio WhatsApp webhook (requires ngrok or deployed HTTPS URL + valid Twilio sandbox credentials).
3. **Optional hardening before scaling:** Full Supertest + MongoDB Memory Server backend route integration tests, Playwright E2E tests, and enabling `strict: true` in `frontend/tsconfig.json`.
4. **Deployment approval:** GitHub push, Vercel deployment, and Render deployment are **not started** and await your explicit go-ahead.
