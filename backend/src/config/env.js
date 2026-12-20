/**
 * Validate required backend environment variables at startup.
 * Never prints secret values.
 */
const stripTrailingSlash = (url) => String(url || '').trim().replace(/\/+$/, '');

export function validateEnv() {
  const isProd = process.env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  if (!process.env.MONGODB_URI) {
    errors.push('MONGODB_URI is required');
  }

  if (!process.env.JWT_ACCESS_SECRET) {
    errors.push('JWT_ACCESS_SECRET is required');
  } else if (isProd && process.env.JWT_ACCESS_SECRET.length < 32) {
    errors.push('JWT_ACCESS_SECRET must be at least 32 characters in production');
  }

  if (!process.env.JWT_REFRESH_SECRET) {
    errors.push('JWT_REFRESH_SECRET is required');
  } else if (isProd && process.env.JWT_REFRESH_SECRET.length < 32) {
    errors.push('JWT_REFRESH_SECRET must be at least 32 characters in production');
  }

  if (
    process.env.JWT_ACCESS_SECRET &&
    process.env.JWT_REFRESH_SECRET &&
    process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET
  ) {
    errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }

  if (isProd && !process.env.CLIENT_URL && !process.env.CORS_ORIGIN) {
    warnings.push('CLIENT_URL / CORS_ORIGIN not set in production — browser CORS requests will be blocked');
  }

  if (isProd && process.env.ALLOW_UNVERIFIED_WHATSAPP === 'true') {
    warnings.push('ALLOW_UNVERIFIED_WHATSAPP=true is ignored in production for security');
  }

  if (!process.env.GROQ_API_KEY) {
    warnings.push('GROQ_API_KEY not set — AI parser will fall back to ML + deterministic parsing');
  }

  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    warnings.push('Twilio credentials not set — WhatsApp integration is disabled');
  }

  if (process.env.TWILIO_WEBHOOK_URL) {
    try {
      new URL(process.env.TWILIO_WEBHOOK_URL);
    } catch {
      warnings.push('TWILIO_WEBHOOK_URL is not a valid URL');
    }
  }

  if (warnings.length > 0 && process.env.NODE_ENV !== 'test') {
    for (const msg of warnings) {
      console.warn(`[env] ${msg}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  }
}

export function getAllowedOrigins() {
  const isProd = process.env.NODE_ENV === 'production';
  const raw = [
    process.env.CLIENT_URL,
    process.env.CORS_ORIGIN,
    ...(isProd ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173']),
  ]
    .filter(Boolean)
    .flatMap((val) => val.split(',').map(stripTrailingSlash))
    .filter(Boolean);

  return Array.from(new Set(raw));
}
