import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { pathToFileURL } from 'url';
import connectDB from './config/db.js';
import { validateEnv, getAllowedOrigins } from './config/env.js';
import { verifyCsrfOrigin } from './middlewares/csrfMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import userRoutes from './routes/userRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';

dotenv.config();

const app = express();

// Trust first proxy (accurate client IP rate limiting & Twilio URL protocol behind Render/Railway)
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = getAllowedOrigins();
      // Allow non-browser tools (curl, Twilio webhooks, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.status = 403;
      err.isCorsError = true;
      return callback(err);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(cookieParser());
app.use(verifyCsrfOrigin);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Global rate limit (skip exact Twilio webhook/status endpoints)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 150 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path === '/v1/whatsapp/webhook' ||
    req.path === '/v1/whatsapp/webhook/' ||
    req.path === '/v1/whatsapp/status' ||
    req.path === '/v1/whatsapp/status/' ||
    process.env.NODE_ENV === 'test',
  message: { success: false, error: 'Too many requests from this IP, please try again later' },
});
app.use('/api/', limiter);

// Health & real MongoDB readiness endpoints
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/ready', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({ ready: dbReady, database: dbReady ? 'connected' : 'disconnected' });
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/expenses', expenseRoutes);
app.use('/api/v1/budgets', budgetRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/whatsapp', whatsappRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err.isCorsError) {
    return res.status(403).json({ success: false, error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, error: 'Invalid JSON payload' });
  }
  if (err.name === 'ValidationError') {
    const msg = Object.values(err.errors).map((e) => e.message)[0];
    return res.status(400).json({ success: false, error: msg });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: 'Invalid resource ID' });
  }
  const status = err.status || err.statusCode || 500;
  console.error('Unhandled error:', err.message);
  return res.status(status).json({
    success: false,
    error: process.env.NODE_ENV === 'production' && status >= 500 ? 'Internal server error' : err.message,
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  validateEnv();
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await mongoose.connection.close().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

const isMainModule = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMainModule) {
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err?.message || err);
  });
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err?.message || err);
    process.exit(1);
  });
  startServer().catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
}

export default app;
