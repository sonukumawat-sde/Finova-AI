import rateLimit from 'express-rate-limit';

const createLimiter = ({ windowMs, prodMax, devMax, message }) =>
  rateLimit({
    windowMs,
    max: () => (process.env.NODE_ENV === 'production' ? prodMax : devMax),
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: { success: false, error: message },
  });

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  prodMax: 20,
  devMax: 100,
  message: 'Too many authentication attempts, please try again later',
});

export const aiParseLimiter = createLimiter({
  windowMs: 60 * 1000,
  prodMax: 20,
  devMax: 60,
  message: 'Too many AI parse requests, please slow down',
});

export const whatsappSendLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  prodMax: 10,
  devMax: 30,
  message: 'Too many WhatsApp messages requested, please try again later',
});

export const otpVerifyLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  prodMax: 10,
  devMax: 30,
  message: 'Too many verification attempts, please try again later',
});
