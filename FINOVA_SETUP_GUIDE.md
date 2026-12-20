# Finova AI — Local Setup Guide

Follow these steps in Windows PowerShell to run all 3 services locally.

## 1. Prerequisites
- **Node.js** >= 18 (`node -v`)
- **Python** >= 3.11 (`py --version`; verified locally on **3.14.3**)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/finova`) or MongoDB Atlas URI

## 2. Environment Setup

Copy `.env.example` to `backend/.env` and fill in at minimum:
- `MONGODB_URI`
- `JWT_ACCESS_SECRET` (32+ random characters in production)
- `JWT_REFRESH_SECRET` (different from access secret)
- Optional: `GROQ_API_KEY`, `GROQ_MODEL=llama-3.1-8b-instant`
- Optional: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`, `TWILIO_WEBHOOK_URL`

## 3. Terminal 1 — Python ML Service (Port 8000)

```powershell
cd e:\Project\Finova-AI\ml-service
pip install -r requirements.txt -r requirements-dev.txt
py datasets/generate_training_data.py
py training/train_model.py
py training/evaluate_model.py
py -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Quick check:
```powershell
curl.exe -X POST http://localhost:8000/predict -H "Content-Type: application/json" -d "{\"description\":\"chai aur samosa at cafe\"}"
```
Expected category: `"food"` (lowercase category IDs).

## 4. Terminal 2 — Backend API (Port 5000)

```powershell
cd e:\Project\Finova-AI\backend
npm install
npm run dev
```

Quick checks:
- `http://localhost:5000/health` → `{"status":"ok",...}`
- `http://localhost:5000/ready` → `{"ready":true,"database":"connected"}`

## 5. Terminal 3 — Frontend UI (Port 5173)

```powershell
cd e:\Project\Finova-AI\frontend
npm install
npm run dev
```

Open `http://localhost:5173` and create an account.

## 6. Verification Commands

```powershell
# Backend tests
cd e:\Project\Finova-AI\backend
npm test

# Frontend checks
cd e:\Project\Finova-AI\frontend
npx tsc --noEmit
npm run lint
npm run build

# ML service evaluation & tests
cd e:\Project\Finova-AI\ml-service
py training/evaluate_model.py
py -m pytest tests/
```

## Troubleshooting

- **Backend fails at startup with `Invalid environment configuration`:** Verify `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` are set in `backend/.env` and that the two secrets differ.
- **ML status shows Standby:** Ensure Terminal 1 is running `uvicorn` on port `8000`.
- **OTP verification without Twilio in local dev:** When `NODE_ENV !== 'production'` and Twilio is unconfigured, `Settings` displays a dev-mode 6-digit OTP so you can test the verification flow locally.
- **CORS error:** Ensure `CLIENT_URL=http://localhost:5173` in `backend/.env` and restart the backend.
