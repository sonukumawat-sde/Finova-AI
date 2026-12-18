const crypto = require('crypto');

/**
 * Twilio webhook signature verification middleware
 * Verifies that incoming requests are genuinely from Twilio
 * https://www.twilio.com/docs/usage/webhooks/webhooks-security
 */
const verifyTwilioSignature = (req, res, next) => {
  // Get the Twilio signature from headers
  const twilioSignature = req.headers['x-twilio-signature'];

  if (!twilioSignature) {
    return res.status(403).json({ error: 'Missing Twilio signature' });
  }

  // Get the full URL that Twilio called
  const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

  // For form data, Twilio uses the raw body with params sorted alphabetically
  // We need to reconstruct the parameter string
  let params = '';

  // Get all params from body (for urlencoded form data)
  const bodyParams = req.body || {};

  // Sort params alphabetically and create query string
  const sortedKeys = Object.keys(bodyParams).sort();
  params = sortedKeys.map(key => `${key}=${bodyParams[key]}`).join('&');

  // Compute expected signature
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    console.error('TWILIO_AUTH_TOKEN not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  const expectedSignature = crypto
    .createHmac('sha1', authToken)
    .update(url + params)
    .digest('base64');

  // Compare signatures using constant-time comparison
  const providedSignature = twilioSignature;

  // Check if signatures match
  let match = false;
  try {
    // Use timingSafeEqual for constant-time comparison
    const expectedBuffer = Buffer.from(expectedSignature);
    const providedBuffer = Buffer.from(providedSignature);

    if (expectedBuffer.length === providedBuffer.length) {
      match = crypto.timingSafeEqual(expectedBuffer, providedBuffer);
    }
  } catch (err) {
    console.error('Signature comparison error:', err);
  }

  if (!match) {
    console.warn('Invalid Twilio signature', {
      ip: req.ip,
      url: req.originalUrl,
      expected: expectedSignature.substring(0, 10) + '...',
      provided: providedSignature.substring(0, 10) + '...'
    });
    return res.status(403).json({ error: 'Invalid Twilio signature' });
  }

  next();
};

module.exports = { verifyTwilioSignature };