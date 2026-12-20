import express from 'express';
import { body } from 'express-validator';
import { registerUser, loginUser, logoutUser, refreshToken, getMe } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { authLimiter } from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();

const VALID_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED'];

router.post(
  '/register',
  authLimiter,
  [
    body('name').isString().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
    body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters'),
    body('phone')
      .optional({ values: 'falsy' })
      .isString()
      .customSanitizer((v) => String(v).replace(/[\s()-]+/g, ''))
      .matches(/^\+?[1-9][0-9]{6,15}$/)
      .withMessage('Enter a valid phone number'),
    body('currency').optional().isIn(VALID_CURRENCIES).withMessage('Unsupported currency'),
    body('timezone').optional().isString().trim().isLength({ min: 2, max: 64 }),
  ],
  validateRequest,
  registerUser
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().toLowerCase().isEmail().withMessage('Valid email is required'),
    body('password').isString().isLength({ min: 1, max: 128 }).withMessage('Password is required'),
  ],
  validateRequest,
  loginUser
);

router.post('/logout', logoutUser);
router.post('/refresh', authLimiter, refreshToken);
router.get('/me', protect, getMe);

export default router;
