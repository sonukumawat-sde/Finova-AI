const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middlewares/authMiddleware');
const {
  getProfile,
  updateProfile,
  updatePreferences,
  updatePassword,
  deleteAccount,
} = require('../controllers/userController');

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/v1/users/profile - Get user profile
router.get('/profile', getProfile);

// PATCH /api/v1/users/profile - Update user profile
router.patch(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
    body('phone').optional().trim().matches(/^[\+]?[1-9][0-9]{0,15}$/).withMessage('Invalid phone number format'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']).withMessage('Invalid currency'),
    body('timezone').optional().isString().withMessage('Invalid timezone'),
    body('theme').optional().isIn(['light', 'dark', 'system']).withMessage('Invalid theme'),
  ],
  updateProfile
);

// PATCH /api/v1/users/preferences - Update notification preferences
router.patch(
  '/preferences',
  [
    body('notificationPreferences.email').optional().isBoolean(),
    body('notificationPreferences.whatsapp').optional().isBoolean(),
  ],
  updatePreferences
);

// PATCH /api/v1/users/password - Update password
router.patch(
  '/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  updatePassword
);

// DELETE /api/v1/users/account - Delete account
router.delete('/account', deleteAccount);

module.exports = router;