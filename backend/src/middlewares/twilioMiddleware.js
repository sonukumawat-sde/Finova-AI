import crypto from 'crypto';
import twilio from 'twilio';

/**
 * Compute expected Twilio webhook signature using Twilio's HMAC-SHA1 spec:
 * base64(HMAC-SHA1(authToken, url + sorted(key + value)))
 */
export const computeTwilioSignature = (authToken, url, params = {}) => {
  const sortedKeys = Object.keys(params).sort();
  const data = sortedKeys.reduce((acc, key) => acc + key + (params[key] ?? ''), url);
  return crypto.createHmac('sha1', authToken).update(data).digest('base64');
};

/**
 * Build the public URL that Twilio signed.
 */
const getWebhookUrl = (req) => {
  // Prefer exact full TWILIO_WEBHOOK_URL (preserves path prefixes and query strings)
  if (process.env.TWILIO_WEBHOOK_URL) {
    return process.env.TWILIO_WEBHOOK_URL.trim();
  }
  if (process.env.TWILIO_WEBHOOK_BASE_URL) {
    return `${process.env.TWILIO_WEBHOOK_BASE_URL.replace(/\/$/, '')}${req.originalUrl}`;
  }
  return `${req.protocol}://${req.get('host')}${req.originalUrl}`;
};

/**
 * Twilio webhook signature verification middleware.
 * Verifies that incoming requests are genuinely from Twilio using constant-time comparison.
 */
export const verifyTwilioSignature = (req, res, next) => {
  const twilioSignature = req.headers?.['x-twilio-signature'];

  if (!twilioSignature || typeof twilioSignature !== 'string') {
    return res.status(403).json({ error: 'Missing Twilio signature' });
  }

  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    console.error('TWILIO_AUTH_TOKEN not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const url = getWebhookUrl(req);
  const bodyParams = req.body || {};

  let isValid = false;
  try {
    if (typeof twilio.validateRequest === 'function') {
      isValid = twilio.validateRequest(authToken, twilioSignature, url, bodyParams);
    }
    if (!isValid) {
      const expectedSignature = computeTwilioSignature(authToken, url, bodyParams);
      const expectedBuffer = Buffer.from(expectedSignature);
      const providedBuffer = Buffer.from(twilioSignature);
      if (expectedBuffer.length === providedBuffer.length) {
        isValid = crypto.timingSafeEqual(expectedBuffer, providedBuffer);
      }
    }
  } catch (err) {
    console.error('Twilio signature comparison error:', err);
    return res.status(403).json({ error: 'Invalid Twilio signature' });
  }

  if (!isValid) {
    console.warn('Invalid Twilio signature', {
      ip: req.ip,
      url: req.originalUrl,
    });
    return res.status(403).json({ error: 'Invalid Twilio signature' });
  }

  return next();
};

// Backwards-compatible alias
export const validateTwilioRequest = verifyTwilioSignature;

/**
 * Optional Twilio validation - logs warning but doesn't block.
 */
export const optionalTwilioValidation = (req, res, next) => {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    return next();
  }

  const twilioSignature = req.headers?.['x-twilio-signature'];
  if (!twilioSignature || typeof twilioSignature !== 'string') {
    console.warn('Missing X-Twilio-Signature header (optional validation)');
    return next();
  }

  const url = getWebhookUrl(req);
  const expectedSignature = computeTwilioSignature(authToken, url, req.body || {});
  const providedBuffer = Buffer.from(twilioSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    providedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    console.warn('Twilio signature validation failed (optional)');
  }

  return next();
};
