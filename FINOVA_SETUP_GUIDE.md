# Finova AI - Step-by-Step Setup Guide

## Prerequisites (Install Once)

1. **Node.js** - Download LTS from nodejs.org (v18+)
2. **Python** - v3.9+ from python.org (check "Add Python to PATH")
3. **Git** - From git-scm.com
4. **VS Code** - Already open

### VS Code Extensions (Recommended):
- `ms-vscode.vscode-node` - Node.js development
- `ms-python.python` - Python development  
- `esbenp.prettier-vscode` - Code formatting
- `dbaeumer.vscode-eslint` - Linting

---

## Step 1: Open Project in VS Code

```powershell
# Navigate to project
cd /e/Project/Finova-AI

# Open in VS Code
code .
```

---

## Step 2: Set Up the Backend

### 2.1 Open Backend Terminal
- VS Code: `Terminal` → `New Terminal` → PowerShell
- Navigate: `cd e/Project/Finova-AI/backend`

### 2.2 Install Backend Dependencies
```powershell
npm install
```
> ⏱ Takes ~45 seconds. Installs: express, mongoose, bcryptjs, twilio, etc.

### 2.3 Create Environment File
```powershell
copy .env.example .env
```

### 2.4 Edit `.env` File
Open `backend\.env` in VS Code and fill in values (use defaults for testing):

```
PORT=5000
NODE_ENV=development
JWT_ACCESS_SECRET=finova_jwt_secret_key_2026_development_mode
JWT_REFRESH_SECRET=finova_refresh_secret_key_2026_development
MONGODB_URI=mongodb://127.0.0.1:27017/finova
CLIENT_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173
BCRYPT_SALT_ROUNDS=12

# ML Service
ML_SERVICE_URL=http://localhost:8000
API_URL=http://localhost:5000

# Twilio (WhatsApp) - Use test credentials for now
TWILIO_ACCOUNT_SID=AC1234567890abcdef1234567890abcdef
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_WHATSAPP_NUMBER=whatsapp:+1234567890
TWILIO_WEBHOOK_URL=http://localhost:5000/api/v1/whatsapp/webhook

# Groq AI
GROQ_API_KEY=your_groq_api_key_here
```

### 2.5 Start the Backend Server
```powershell
node src/index.js
```
> 📡 You should see: `Server running in development mode on port 5000`
> 📍 Test health: `curl http://localhost:5000/health` → `{"status":"ok",...}`

---

## Step 3: Set Up the Frontend

### 3.1 Open Frontend Terminal
- VS Code: New Terminal → PowerShell
- Navigate: `cd e/Project/Finova-AI/frontend`

### 3.2 Install Frontend Dependencies
```powershell
npm install
```
> ⏱ Takes ~30 seconds. Installs: react, tanstack-query, recharts, axios, etc.

### 3.3 Start the Frontend Development Server
```powershell
npm run dev
```
> 🎨 You should see: `Local: http://localhost:5173`

### 3.3 Open the App
- Click the local URL or open browser to `http://localhost:5173`
- You should see the Finova AI dashboard

---

## Step 4: Set Up the ML Service (Category Prediction)

### 4.1 Open ML Service Terminal
- VS Code: New Terminal → PowerShell
- Navigate: `cd e/Project/Finova-AI/ml-service`

### 4.2 Install ML Dependencies
```powershell
pip install -r requirements.txt
```
> ⏱ Takes ~50-60 seconds. Installs: fastapi, uvicorn, scikit-learn, pandas, numpy

### 4.3 Start the ML Service
```powershell
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
> 🧠 You should see: `INFO: Started server process [...]`
> 📡 Test endpoint: `curl -X POST http://localhost:8000/predict -H "Content-Type: application/json" -d '{"description":"lunch at restaurant"}'` → `{"category":"Food & Dining","confidence":0.xx}`

---

## Step 5: Verify Everything Works Together

| Service | Port | Command |
|---------|------|---------|
| Backend | 5000 | `node src/index.js` in `/backend` |
| Frontend | 5173 | `npm run dev` in `/frontend` |
| ML Service | 8000 | `uvicorn app.main:app --port 8000` in `/ml-service` |

### Test the Full Workflow:
1. Open `http://localhost:5173`
2. Click "Add Expense" → Fill form → Submit
3. OR go to `/parse` page → Enter description → Parse with AI
4. OR send WhatsApp message (if Twilio configured)

### Test API Endpoints:
- `GET http://localhost:5000/health` - Health check
- `GET http://localhost:5000/api/v1/expenses` - List expenses (needs auth)
- `POST http://localhost:8000/predict` - Test ML category prediction

---

## Step 6: Stop All Servers

When done, stop each:
- Backend terminal: `Ctrl+C`
- Frontend terminal: `Ctrl+C`  
- ML Service terminal: `Ctrl+C`

---

## Step 7: Git & GitHub Push (Optional)

```powershell
# In VS Code Terminal at project root
git status           # Check changes
git add .            # Stage all files
git commit -m "Your message"
# Then push using GitHub Desktop or your preferred method
```

---

## 📂 Project Structure

```
Finova-AI/
├── backend/           # Node.js Express API
│   ├── src/           # All source code
│   ├── .env.example  # Environment variables template
│   └── package.json  # Dependencies
├── frontend/          # React Vite UI
│ ├── src/           # React components & pages
│ ├── package.json   # Dependencies
│ └── vite.config.ts # Dev server config
├── ml-service/        # Python FastAPI ML
│ ├── app/           # FastAPI app
│ ├── training/      # Model training scripts
│ └── requirements.txt
├── .gitignore        # Git ignore rules
├── README.md         # Documentation
└── .env.example      # Environment template
```

---

## 💡 Tips & Troubleshooting

### Common Issues:

1. **"Port 5000 already in use"**
   - Kill existing: `taskkill /F /IM node.exe`
   - Or change port in `index.js` and `vite.config.ts`

2. **"Mongoose connection error"**
   - Ensure MongoDB is running, or use test setup: `npm test` (uses in-memory MongoDB)

3. **"ETIMEDOUT on ML service"**
   - Ensure ML service is running on port 8000
   - Check `ML_SERVICE_URL` in backend `.env`

4. **"CORS error"**
   - Ensure `.env` has `CLIENT_URL=http://localhost:5173` and `CORS_ORIGIN=http://localhost:5173`

5. **Frontend shows blank screen**
   - Check browser console for errors
   - Ensure backend is running first (API calls need server)

6. **WhatsApp webhook returns 403**
   - This is expected without real Twilio credentials
   - The code handles this gracefully with fallback parsing

7. **npm install fails with E404**
   - This happened earlier - I fixed it by removing invalid packages from package.json
   - Try: `npm install` again, it should work now

---

## 🎯 Next Steps After Running

1. **Test the app**: Create expenses, browse transactions, test filters
2. **Test WhatsApp**: Send message format like `"₹500 lunch today"`
3. **Test AI Parsing**: Use the `/parse` page
4. **Check Settings**: Toggle dark/light theme, update profile
5. **Run Tests**: `cd backend && npm test` (Vitest runs)
6. **Deploy**: Push to GitHub, set up production environment variables

---

**That's it!** You now have Finova AI running locally. The project is fully functional with all 24 phases implemented.

If you hit any issues, let me know and I'll help troubleshoot!