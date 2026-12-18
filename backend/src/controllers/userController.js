const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * GET /api/v1/users/profile - Get user profile
 */
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -__v');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    console.error('Error fetching profile:', err.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

/**
 * PATCH /api/v1/users/profile - Update user profile
 */
const updateProfile = async (req, res) => {
  try {
    const { name, phone, currency, timezone, theme } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if phone is being updated and if it's already taken
    if (phone && phone !== user.phone) {
      const phoneExists = await User.findOne({ phone });
      if (phoneExists) {
        return res.status(400).json({ error: 'Phone number already in use' });
      }
      user.phone = phone;
      user.phoneVerified = false; // Reset verification status
    }

    if (name) user.name = name;
    if (currency) user.currency = currency;
    if (timezone) user.timezone = timezone;
    if (theme) user.theme = theme;

    await user.save();

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        phoneVerified: user.phoneVerified,
        currency: user.currency,
        timezone: user.timezone,
        theme: user.theme,
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (err) {
    console.error('Error updating profile:', err.message);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

/**
 * PATCH /api/v1/users/preferences - Update notification preferences
 */
const updatePreferences = async (req, res) => {
  try {
    const { notificationPreferences } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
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

    res.json({
      success: true,
      data: {
        notificationPreferences: user.notificationPreferences,
      },
    });
  } catch (err) {
    console.error('Error updating preferences:', err.message);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
};

/**
 * PATCH /api/v1/users/password - Update password
 */
const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (err) {
    console.error('Error updating password:', err.message);
    res.status(500).json({ error: 'Failed to update password' });
  }
};

/**
 * DELETE /api/v1/users/account - Delete account
 */
const deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);

    res.json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (err) {
    console.error('Error deleting account:', err.message);
    res.status(500).json({ error: 'Failed to delete account' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePreferences,
  updatePassword,
  deleteAccount,
};