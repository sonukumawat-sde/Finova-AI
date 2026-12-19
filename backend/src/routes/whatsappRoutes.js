import express from 'express';
import { handleWhatsAppMessage, handleWhatsAppStatus, sendWhatsAppMessage, getWhatsAppConfig } from '../controllers/whatsappController.js';
import { verifyTwilioSignature } from '../middlewares/twilioMiddleware.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public webhook endpoints (Twilio calls these)
// Apply Twilio signature verification to webhook endpoints
router.post('/webhook', verifyTwilioSignature, handleWhatsAppMessage);
router.post('/status', verifyTwilioSignature, handleWhatsAppStatus);

// Protected endpoints (require authentication)
router.post('/send', protect, sendWhatsAppMessage);
router.get('/config', protect, getWhatsAppConfig);

export default router;