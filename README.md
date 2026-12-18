# Finova AI - Expense Tracking Application

A full-stack AI-powered expense tracking web application built with modern technologies.

## Architecture

### Frontend
- **React 18** with **React Router v6**
- **TanStack Query** for server-state management
- **Tailwind CSS** with dark/light theme support
- **shadcn/ui** component library
- **Zod** for schema validation
- **React Hook Form** for form handling
- **Axios** for API calls
- **Lucide React** for icons
- **Recharts** for data visualization

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **MongoDB** with **Mongoose** ODM
- **JWT authentication** with httpOnly cookies
- **bcryptjs** for password hashing
- **Groq AI** API for natural language expense extraction
- **Python FastAPI** ML service for category prediction
- **Twilio** WhatsApp API integration
- **Helmet**, **CORS**, **Rate Limiting** for security

### ML Service
- **Python FastAPI** with TF-IDF + MultinomialNB model
- ~94% accuracy on 10,000 training samples across 12 categories
- Batch prediction endpoint

## Project Structure

```
Finova-AI/
├── backend/           # Node.js + Express API
├── frontend/          # React + Vite UI
├── ml-service/        # Python FastAPI category prediction
├── docs/             # Documentation
└── scripts/          # Utility scripts
```

## Getting Started

### Prerequisites

- Node.js >= 18
- Python >= 3.9
- MongoDB (local or Atlas)
- Twilio account (for WhatsApp integration)
- Groq API key (for AI expense parsing)

### Installation

#### Backend

```bash
cd backend
npm install
# Or: npm ci
```

Set up environment variables:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```
PORT=5000
NODE_ENV=development
JWT_ACCESS_SECRET=your_jwt_access_secret
JWT_REFRESH_SECRET=your_jwt_refresh_secret
MONGODB_URI=mongodb://localhost:27017/finova
CLIENT_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

# Security
BCRYPT_SALT_ROUNDS=12

# ML Service
ML_SERVICE_URL=http://localhost:8000
API_URL=http://localhost:5000

# Twilio (WhatsApp)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_WHATSAPP_NUMBER=whatsapp:+1234567890
TWILIO_WEBHOOK_URL=http://localhost:5000/api/v1/whatsapp/webhook

# Groq AI
GROQ_API_KEY=your_groq_api_key
```

Start the backend:

```bash
npm run dev
# or: npm start
```

#### Frontend

```bash
cd frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

#### ML Service

```bash
cd ml-service
pip install -r requirements.txt
```

Start the ML service:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API Endpoints

### Authentication (`/api/v1/auth`)
- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /logout` - Logout user
- `POST /refresh` - Refresh JWT access token

### Expenses (`/api/v1/expenses`)
- `GET /` - List expenses with pagination, filtering, search
- `POST /` - Create new expense (with Groq AI parsing)
- `GET /:id` - Get expense by ID
- `PUT /:id` - Update expense
- `DELETE /:id` - Delete expense
- `POST /parse` - Parse natural language expense
- `GET /analytics` - Expense analytics

### Budgets (`/api/v1/budgets`)
- `GET /` - List budgets
- `POST /` - Create budget
- `GET /:id` - Get budget by ID
- `PUT /:id` - Update budget
- `DELETE /:id` - Delete budget
- `GET /status` - Budget status

### Users (`/api/v1/users`)
- `GET /profile` - Get user profile
- `PUT /profile` - Update profile
- `PUT /password` - Change password
- `DELETE /account` - Delete account
- `GET /whatsapp/config` - WhatsApp config status
- `POST /whatsapp/link` - Link WhatsApp number

### WhatsApp (`/api/v1/whatsapp`)
- `POST /webhook` - Incoming message webhook (verifyTwilioSignature)
- `POST /status` - Status callback
- `POST /send` - Send WhatsApp message (auth required)
- `GET /config` - WhatsApp configuration status

## Security Features

- **Helmet.js** - Security HTTP headers
- **CORS** - Configured origins with credential support
- **Rate Limiting** - 100 requests per 15 minutes per IP
- **JWT Authentication** - Access (15m) + Refresh (30d) tokens
- **bcrypt Password Hashing** - 12 salt rounds
- **httpOnly Cookies** - JWT storage for XSS protection
- **Twilio Signature Verification** - HMAC-SHA1 with constant-time comparison
- **Input Validation** - Zod schemas
- **SQL/NoSQL Injection Prevention** - Parameterized queries, schema validation

## Dark/Light Theme

The application supports automatic dark/light mode based on:
- System preference (`prefers-color-scheme`)
- User manual selection via Settings
- LocalStorage persistence

## Deployment

### Production Checklist

1. Set `NODE_ENV=production`
2. Use strong JWT secrets
3. Set up MongoDB Atlas or production MongoDB
4. Configure Twilio production numbers and webhook URLs
5. Set Groq API key with proper rate limits
6. Enable Helmet, CORS, and rate limiting appropriately
7. Set up HTTPS/SSL certificate
8. Configure domain and DNS
9. Set up process manager (PM2, Docker, etc.)
10. Set up logging and monitoring

### Docker Deployment

See `docker-compose.yml` for full stack deployment.

### CI/CD

GitHub Actions workflows available in `.github/workflows/`.

## Testing

- **Vitest** - Unit tests for utilities and components
- **Supertest** - Integration tests for API endpoints
- **Playwright** - E2E tests for critical user flows

Run tests:

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## License

MIT