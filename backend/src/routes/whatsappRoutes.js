const express = require('express');
const { handleWhatsAppMessage, handleWhatsAppStatus, sendWhatsAppMessage, getWhatsAppConfig } = require('../controllers/whatsappController');
const { verifyTwilioSignature } = require('../middlewares/twilioMiddleware');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

// Public webhook endpoints (Twilio calls these)
// Apply Twilio signature verification to webhook endpoints
router.post('/webhook', verifyTwilioSignature, handleWhatsAppMessage);
router.post('/status', verifyTwilioSignature, handleWhatsAppStatus);

// Protected endpoints (require authentication)
router.post('/send', protect, sendWhatsAppMessage);
router.get('/config', protect, getWhatsAppConfig);

module.exports = router;