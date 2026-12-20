import express from 'express';
import { body } from 'express-validator';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { whatsappSendLimiter, otpVerifyLimiter } from '../middlewares/rateLimitMiddleware.js';
import {
  getProfile,
  updateProfile,
  updatePreferences,
  updatePassword,
  getUserWhatsAppConfig,
  linkWhatsApp,
  verifyWhatsAppOTP,
  deleteAccount,
} from '../controllers/userController.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);

const profileValidators = [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .customSanitizer((v) => String(v).replace(/[\s()-]+/g, ''))
    .matches(/^\+?[1-9][0-9]{6,15}$/)
    .withMessage('Invalid phone number format'),
  body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']).withMessage('Invalid currency'),
  body('timezone').optional().isString().trim().isLength({ min: 2, max: 64 }).withMessage('Invalid timezone'),
  body('theme').optional().isIn(['light', 'dark', 'system']).withMessage('Invalid theme'),
];

router.patch('/profile', profileValidators, validateRequest, updateProfile);
router.put('/profile', profileValidators, validateRequest, updateProfile);

router.patch(
  '/preferences',
  [
    body('notificationPreferences.email').optional().isBoolean(),
    body('notificationPreferences.whatsapp').optional().isBoolean(),
  ],
  validateRequest,
  updatePreferences
);

const passwordValidators = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters'),
];

router.patch('/password', passwordValidators, validateRequest, updatePassword);
router.put('/password', passwordValidators, validateRequest, updatePassword);

router.get('/whatsapp/config', getUserWhatsAppConfig);
router.post(
  '/whatsapp/link',
  whatsappSendLimiter,
  [
    body('phone')
      .trim()
      .customSanitizer((v) => String(v).replace(/[\s()-]+/g, ''))
      .matches(/^\+?[1-9][0-9]{6,15}$/)
      .withMessage('Invalid phone number format'),
  ],
  validateRequest,
  linkWhatsApp
);
router.post(
  '/whatsapp/verify',
  otpVerifyLimiter,
  [body('otp').trim().matches(/^\d{6}$/).withMessage('Enter a 6-digit verification code')],
  validateRequest,
  verifyWhatsAppOTP
);

router.delete('/account', deleteAccount);

export default router;
