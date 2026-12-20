import { getAllowedOrigins } from '../config/env.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests.
 * Matches authMiddleware precedence: whenever a cookie token or refresh cookie is present,
 * Origin/Referer must match the allowlist. In production (sameSite: 'none'), requests with
 * no Origin/Referer/Sec-Fetch-Site fail closed.
 */
export const verifyCsrfOrigin = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  // Skip webhooks (authenticated via Twilio HMAC signature)
  if (
    req.originalUrl.startsWith('/api/v1/whatsapp/webhook') ||
    req.originalUrl.startsWith('/api/v1/whatsapp/status')
  ) {
    return next();
  }

  const hasCookieToken = Boolean(req.cookies?.token || req.cookies?.refreshToken);
  if (!hasCookieToken) return next();

  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;
  const secFetchSite = req.headers['sec-fetch-site'];
  const allowed = getAllowedOrigins();

  if (originHeader) {
    const cleanOrigin = String(originHeader).replace(/\/+$/, '');
    if (allowed.includes(cleanOrigin)) return next();
    return res.status(403).json({ success: false, error: 'CSRF check failed: origin not allowed' });
  }

  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin.replace(/\/+$/, '');
      if (allowed.includes(refOrigin)) return next();
      return res.status(403).json({ success: false, error: 'CSRF check failed: referer not allowed' });
    } catch {
      return res.status(403).json({ success: false, error: 'CSRF check failed: invalid referer' });
    }
  }

  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
    return next();
  }

  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ success: false, error: 'CSRF check failed: missing origin header' });
  }

  return next();
};
