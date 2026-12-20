import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import {
  generateToken,
  generateRefreshToken,
  hashToken,
  getCookieOptions,
  ACCESS_MS,
  REFRESH_MS,
} from '../utils/generateToken.js';

// Constant-cost dummy hash for mitigating email-enumeration timing side-channel
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO9u6M6O5C4J/N0J4z4b0yN4R6X9wX1m.';

export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  phoneVerified: Boolean(user.phoneVerified),
  currency: user.currency,
  timezone: user.timezone,
  theme: user.theme,
  notificationPreferences: user.notificationPreferences,
  role: user.role,
});

async function issueSessionCookies(res, user) {
  const tokenVersion = user.tokenVersion || 0;
  const accessToken = generateToken(user._id, tokenVersion);
  const refreshTokenStr = generateRefreshToken(user._id, tokenVersion);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshTokenStr),
    expiresAt: new Date(Date.now() + REFRESH_MS),
  });

  res.cookie('token', accessToken, getCookieOptions(ACCESS_MS));
  res.cookie('refreshToken', refreshTokenStr, getCookieOptions(REFRESH_MS));

  return { accessToken, refreshTokenStr };
}

// @desc    Register new user
// @route   POST /api/v1/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, currency, timezone } = req.body;

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ success: false, error: 'User already exists with this email' });
    }

const normalizePhoneE164 = (phone) => {
  const cleaned = String(phone || '').trim().replace(/[\s()-]+/g, '');
  if (!cleaned) return undefined;
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
};

    const normalizedPhone = normalizePhoneE164(phone);

    if (normalizedPhone) {
      const phoneExists = await User.findOne({ phone: normalizedPhone });
      if (phoneExists) {
        return res.status(409).json({ success: false, error: 'Phone number is already registered' });
      }
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      ...(normalizedPhone ? { phone: normalizedPhone, phoneVerified: false } : {}),
      currency: currency || 'INR',
      timezone: timezone || 'Asia/Kolkata',
    });

    await issueSessionCookies(res, user);

    return res.status(201).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || 'field';
      return res.status(409).json({ success: false, error: `An account with that ${field} already exists` });
    }
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map((e) => e.message)[0];
      return res.status(400).json({ success: false, error: msg });
    }
    console.error('Register error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to register user' });
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      await bcrypt.compare(String(password), DUMMY_HASH);
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    await issueSessionCookies(res, user);

    return res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to login' });
  }
};

// @desc    Logout user & revoke refresh token
// @route   POST /api/v1/auth/logout
// @access  Public
export const logoutUser = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (token && typeof token === 'string') {
      await RefreshToken.updateOne(
        { tokenHash: hashToken(token), revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  } catch (err) {
    console.error('Logout token revoke error:', err.message);
  }

  const clearOptions = getCookieOptions();
  res.clearCookie('token', clearOptions);
  res.clearCookie('refreshToken', clearOptions);
  return res.json({ success: true, message: 'Logged out successfully' });
};

// @desc    Refresh access token with refresh-token rotation & reuse detection
// @route   POST /api/v1/auth/refresh
// @access  Public (requires valid refresh token cookie or body)
export const refreshToken = async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!token || typeof token !== 'string') {
    return res.status(401).json({ success: false, error: 'Refresh token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    const currentHash = hashToken(token);
    const newAccessToken = generateToken(decoded.id, decoded.tv ?? 0);
    const newRefreshToken = generateRefreshToken(decoded.id, decoded.tv ?? 0);
    const newHash = hashToken(newRefreshToken);

    // Atomic single-use rotation: prevents concurrent refresh tabs from forking token families
    const rotated = await RefreshToken.findOneAndUpdate(
      { tokenHash: currentHash, revokedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { revokedAt: new Date(), replacedByHash: newHash } },
      { new: false }
    );

    if (!rotated) {
      const existing = await RefreshToken.findOne({ tokenHash: currentHash });
      // Only trigger global family revocation when an ALREADY-ROTATED token is replayed (theft signal),
      // not when a user simply replays a token revoked by normal logout.
      if (existing?.revokedAt && existing?.replacedByHash) {
        await RefreshToken.updateMany(
          { userId: existing.userId, revokedAt: null },
          { $set: { revokedAt: new Date() } }
        );
        await User.findByIdAndUpdate(existing.userId, { $inc: { tokenVersion: 1 } });
        const clearOptions = getCookieOptions();
        res.clearCookie('token', clearOptions);
        res.clearCookie('refreshToken', clearOptions);
        return res.status(401).json({ success: false, error: 'Session invalidated due to token reuse' });
      }
      return res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.id).select('-password -__v');
    if (!user) {
      await RefreshToken.updateOne({ tokenHash: currentHash }, { $set: { replacedByHash: null } });
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    if ((decoded.tv ?? 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ success: false, error: 'Session revoked, please log in again' });
    }

    await RefreshToken.create({
      userId: user._id,
      tokenHash: newHash,
      expiresAt: new Date(Date.now() + REFRESH_MS),
    });

    res.cookie('token', newAccessToken, getCookieOptions(ACCESS_MS));
    res.cookie('refreshToken', newRefreshToken, getCookieOptions(REFRESH_MS));

    return res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
    }
    console.error('Refresh token error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to refresh session' });
  }
};

// @desc    Get current authenticated user
// @route   GET /api/v1/auth/me
// @access  Private
export const getMe = async (req, res) => {
  return res.json({
    success: true,
    data: sanitizeUser(req.user),
  });
};
