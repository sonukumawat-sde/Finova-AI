import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000;

export const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  ...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
});

export const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

export const generateToken = (userId, tokenVersion = 0) =>
  jwt.sign(
    { id: userId, tv: tokenVersion },
    process.env.JWT_ACCESS_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );

export const generateRefreshToken = (userId, tokenVersion = 0) =>
  jwt.sign(
    { id: userId, tv: tokenVersion, jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { algorithm: 'HS256', expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );

export { ACCESS_MS, REFRESH_MS };
