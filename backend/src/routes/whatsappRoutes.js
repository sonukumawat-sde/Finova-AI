import express from 'express';
import { body } from 'express-validator';
import {
  handleWhatsAppMessage,
  handleWhatsAppStatus,
  sendWhatsAppMessage,
  getWhatsAppConfig,
} from '../controllers/whatsappController.js';
import { verifyTwilioSignature } from '../middlewares/twilioMiddleware.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { whatsappSendLimiter } from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();

router.post('/webhook', verifyTwilioSignature, handleWhatsAppMessage);
router.post('/status', verifyTwilioSignature, handleWhatsAppStatus);

router.post(
  '/send',
  protect,
  whatsappSendLimiter,
  [
    body('message')
      .isString()
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('Message must be between 1 and 500 characters'),
  ],
  validateRequest,
  sendWhatsAppMessage
);

router.get('/config', protect, getWhatsAppConfig);

export default router;
