import crypto from 'crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import RefreshToken from '../models/RefreshToken.js';
import { getCookieOptions, hashToken } from '../utils/generateToken.js';
import { sanitizeUser } from './authController.js';

const cleanPhone = (val) => {
  const raw = String(val || '').trim().replace(/[\s()-]+/g, '');
  if (!raw) return '';
  return raw.startsWith('+') ? raw : `+${raw}`;
};
const PHONE_REGEX = /^\+[1-9][0-9]{6,15}$/;
const MAX_OTP_ATTEMPTS = 5;

const isTwilioConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_NUMBER
  );

const getConfiguredWebhookUrl = () => {
  if (process.env.TWILIO_WEBHOOK_URL) return process.env.TWILIO_WEBHOOK_URL;
  const base = process.env.TWILIO_WEBHOOK_BASE_URL || process.env.API_URL || 'http://localhost:5000';
  return `${base.replace(/\/$/, '')}/api/v1/whatsapp/webhook`;
};

/**
 * GET /api/v1/users/profile - Get user profile
 */
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -__v');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    return res.json({ success: true, data: sanitizeUser(user) });
  } catch (err) {
    console.error('Error fetching profile:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch profile' });
  }
};

/**
 * PATCH/PUT /api/v1/users/profile - Update user profile
 */
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, currency, timezone, theme } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (phone !== undefined) {
      const cleanedPhone = cleanPhone(phone);
      if (!cleanedPhone) {
        user.phone = undefined;
        user.phoneVerified = false;
        user.phoneOtpHash = null;
        user.phoneOtpExpiresAt = null;
      } else if (cleanedPhone !== user.phone) {
        if (!PHONE_REGEX.test(cleanedPhone)) {
          return res.status(400).json({ success: false, error: 'Invalid phone number format' });
        }
        const phoneExists = await User.findOne({ phone: cleanedPhone, _id: { $ne: user._id } });
        if (phoneExists) {
          return res.status(409).json({ success: false, error: 'Phone number already in use' });
        }
        user.phone = cleanedPhone;
        user.phoneVerified = false;
        user.phoneOtpHash = null;
        user.phoneOtpExpiresAt = null;
        user.phoneOtpAttempts = 0;
      }
    }

    if (name !== undefined) user.name = String(name).trim();
    if (currency !== undefined) user.currency = currency;
    if (timezone !== undefined) user.timezone = timezone;
    if (theme !== undefined) user.theme = theme;

    await user.save();
    return res.json({ success: true, data: sanitizeUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, error: 'Phone number already in use' });
    }
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map((e) => e.message)[0];
      return res.status(400).json({ success: false, error: msg });
    }
    console.error('Error updating profile:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
};

/**
 * PATCH /api/v1/users/preferences - Update notification preferences
 */
export const updatePreferences = async (req, res) => {
  try {
    const { notificationPreferences } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (notificationPreferences) {
      if (typeof notificationPreferences.email === 'boolean') {
        user.notificationPreferences.email = notificationPreferences.email;
      }
      if (typeof notificationPreferences.whatsapp === 'boolean') {
        user.notificationPreferences.whatsapp = notificationPreferences.whatsapp;
      }
    }

    await user.save();
    return res.json({
      success: true,
      data: { notificationPreferences: user.notificationPreferences },
    });
  } catch (err) {
    console.error('Error updating preferences:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update preferences' });
  }
};

/**
 * PATCH/PUT /api/v1/users/password - Update password and revoke all active sessions
 */
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, error: 'New password must be different from current password' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    const clearOptions = getCookieOptions();
    res.clearCookie('token', clearOptions);
    res.clearCookie('refreshToken', clearOptions);

    return res.json({
      success: true,
      message: 'Password updated successfully. Please log in again.',
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map((e) => e.message)[0];
      return res.status(400).json({ success: false, error: msg });
    }
    console.error('Error updating password:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update password' });
  }
};

/**
 * GET /api/v1/users/whatsapp/config - User WhatsApp config status
 */
export const getUserWhatsAppConfig = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('phone phoneVerified notificationPreferences');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    return res.json({
      success: true,
      data: {
        configured: isTwilioConfigured(),
        phone: user.phone || null,
        phoneVerified: Boolean(user.phoneVerified),
        whatsappEnabled: Boolean(user.notificationPreferences?.whatsapp),
        webhookUrl: getConfiguredWebhookUrl(),
      },
    });
  } catch (err) {
    console.error('Error fetching WhatsApp config:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch WhatsApp configuration' });
  }
};

/**
 * POST /api/v1/users/whatsapp/link - Stage phone number & send 6-digit OTP
 */
export const linkWhatsApp = async (req, res) => {
  try {
    const cleanedPhone = cleanPhone(req.body.phone);
    if (!PHONE_REGEX.test(cleanedPhone)) {
      return res.status(400).json({ success: false, error: 'Please provide a valid phone number' });
    }

    const existing = await User.findOne({ phone: cleanedPhone, _id: { $ne: req.user._id } });
    if (existing) {
      return res.status(409).json({ success: false, error: 'Phone number is already linked to another account' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isDevOrTest = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
    const otp = String(crypto.randomInt(100000, 1000000));
    let delivered = false;
    if (isTwilioConfigured()) {
      try {
        const twilioMod = await import('twilio');
        const client = twilioMod.default(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
        const from = String(process.env.TWILIO_WHATSAPP_NUMBER).startsWith('whatsapp:')
          ? process.env.TWILIO_WHATSAPP_NUMBER
          : `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`;
        const to = cleanedPhone.startsWith('whatsapp:') ? cleanedPhone : `whatsapp:${cleanedPhone}`;
        await client.messages.create({
          from,
          to,
          body: `Your Finova AI WhatsApp verification code is ${otp}. It expires in 10 minutes.`,
        });
        delivered = true;
      } catch (err) {
        console.error('Failed to deliver WhatsApp OTP:', err.message);
      }
    }

    // Do not wipe an already-verified phone if OTP delivery fails in production
    if (!delivered && !isDevOrTest) {
      return res.status(503).json({
        success: false,
        error: 'Unable to send WhatsApp OTP right now. Please try again later.',
      });
    }

    const phoneChanged = user.phone !== cleanedPhone;
    user.phone = cleanedPhone;
    if (phoneChanged) user.phoneVerified = false;
    user.phoneOtpHash = hashToken(otp);
    user.phoneOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.phoneOtpAttempts = 0;
    await user.save();

    return res.json({
      success: true,
      data: {
        phone: user.phone,
        phoneVerified: Boolean(user.phoneVerified),
        otpSent: delivered,
        notificationPreferences: user.notificationPreferences,
        ...(isDevOrTest && !delivered ? { devOtp: otp } : {}),
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, error: 'Phone number is already linked to another account' });
    }
    console.error('Error linking WhatsApp:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to link WhatsApp number' });
  }
};

/**
 * POST /api/v1/users/whatsapp/verify - Verify 6-digit OTP with attempt lockout
 */
export const verifyWhatsAppOTP = async (req, res) => {
  try {
    const code = String(req.body.otp || '').trim();
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ success: false, error: 'Enter the 6-digit verification code' });
    }

    const user = await User.findById(req.user._id).select('+phoneOtpHash +phoneOtpExpiresAt +phoneOtpAttempts');
    if (!user || !user.phone || !user.phoneOtpHash || !user.phoneOtpExpiresAt) {
      return res.status(400).json({ success: false, error: 'No active verification request found' });
    }

    if ((user.phoneOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.phoneOtpHash = null;
      user.phoneOtpExpiresAt = null;
      user.phoneOtpAttempts = 0;
      await user.save();
      return res.status(429).json({ success: false, error: 'Too many invalid attempts. Request a new OTP.' });
    }

    if (user.phoneOtpExpiresAt < new Date()) {
      user.phoneOtpHash = null;
      user.phoneOtpExpiresAt = null;
      user.phoneOtpAttempts = 0;
      await user.save();
      return res.status(400).json({ success: false, error: 'Verification code expired. Request a new code.' });
    }

    const providedBuf = Buffer.from(hashToken(code));
    const storedBuf = Buffer.from(user.phoneOtpHash);
    if (providedBuf.length !== storedBuf.length || !crypto.timingSafeEqual(providedBuf, storedBuf)) {
      user.phoneOtpAttempts = (user.phoneOtpAttempts || 0) + 1;
      await user.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - user.phoneOtpAttempts);
      return res.status(400).json({
        success: false,
        error: remaining > 0 ? `Invalid verification code (${remaining} attempts left)` : 'Too many invalid attempts. Request a new OTP.',
      });
    }

    user.phoneVerified = true;
    user.phoneOtpHash = null;
    user.phoneOtpExpiresAt = null;
    user.phoneOtpAttempts = 0;
    user.notificationPreferences.whatsapp = true;
    await user.save();

    return res.json({
      success: true,
      data: {
        phone: user.phone,
        phoneVerified: true,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (err) {
    console.error('Error verifying WhatsApp OTP:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to verify WhatsApp number' });
  }
};

/**
 * DELETE /api/v1/users/account - Cascade delete user data with transaction fallback
 */
export const deleteAccount = async (req, res) => {
  const userId = req.user._id;
  let session = null;

  try {
    session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await Expense.deleteMany({ userId }, { session });
        await Budget.deleteMany({ userId }, { session });
        await RefreshToken.deleteMany({ userId }, { session });
        await User.findByIdAndDelete(userId, { session });
      });
    } catch (txErr) {
      // Standalone MongoDB instances do not support transactions; fall back safely
      if (
        txErr.code === 20 ||
        String(txErr.message || '').includes('Transaction numbers are only allowed')
      ) {
        await Expense.deleteMany({ userId });
        await Budget.deleteMany({ userId });
        await RefreshToken.deleteMany({ userId });
        await User.findByIdAndDelete(userId);
      } else {
        throw txErr;
      }
    }

    const clearOptions = getCookieOptions();
    res.clearCookie('token', clearOptions);
    res.clearCookie('refreshToken', clearOptions);

    return res.json({ success: true, message: 'Account and associated data deleted successfully' });
  } catch (err) {
    console.error('Error deleting account:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to delete account' });
  } finally {
    if (session) await session.endSession().catch(() => {});
  }
};
