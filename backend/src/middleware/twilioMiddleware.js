import crypto from 'crypto';

/**
 * Twilio Request Validation Middleware
 * Validates that incoming requests are genuinely from Twilio
 * using the X-Twilio-Signature header
 */
export const validateTwilioRequest = (req, res, next) => {
  // Skip validation in development if not configured
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    console.warn('TWILIO_AUTH_TOKEN not set, skipping Twilio validation');
    return next();
  }

  // Get the Twilio signature from headers
  const twilioSignature = req.headers['x-twilio-signature'] || req.headers['X-Twilio-Signature'];

  if (!twilioSignature) {
    console.warn('Missing X-Twilio-Signature header');
    return res.status(403).json({ error: 'Invalid request signature' });
  }

  // Reconstruct the URL that Twilio used to sign the request
  // Use the public URL if configured, otherwise reconstruct from request
  const baseUrl = process.env.TWILIO_WEBHOOK_BASE_URL ||
    `${req.protocol}://${req.get('host')}`;
  const url = `${baseUrl}${req.originalUrl}`;

  // For POST requests with form data, Twilio sorts parameters alphabetically
  // and concatenates them as key=value pairs
  let data = '';
  if (req.method === 'POST' && req.body) {
    const params = Object.keys(req.body).sort();
    data = params.map(key => `${key}=${req.body[key]}`).join('');
  }

  // Compute expected signature
  const expectedSignature = crypto
    .createHmac('sha1', authToken)
    .update(url + data)
    .digest('base64');

  // Compare signatures using timing-safe comparison
  const providedBuffer = Buffer.from(twilioSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
    console.warn('Twilio signature validation failed');
    return res.status(403).json({ error: 'Invalid request signature' });
  }

  next();
};

/**
 * Optional Twilio validation - logs warning but doesn't block
 * Useful for development or when validation is not critical
 */
export const optionalTwilioValidation = (req, res, next) => {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    return next();
  }

  const twilioSignature = req.headers['x-twilio-signature'] || req.headers['X-Twilio-Signature'];

  if (!twilioSignature) {
    console.warn('Missing X-Twilio-Signature header (optional validation)');
    return next();
  }

  const baseUrl = process.env.TWILIO_WEBHOOK_BASE_URL ||
    `${req.protocol}://${req.get('host')}`;
  const url = `${baseUrl}${req.originalUrl}`;

  let data = '';
  if (req.method === 'POST' && req.body) {
    const params = Object.keys(req.body).sort();
    data = params.map(key => `${key}=${req.body[key]}`).join('');
  }

  const expectedSignature = crypto
    .createHmac('sha1', authToken)
    .update(url + data)
    .digest('base64');

  const providedBuffer = Buffer.from(twilioSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
    console.warn('Twilio signature validation failed (optional)');
  }

  next();
};