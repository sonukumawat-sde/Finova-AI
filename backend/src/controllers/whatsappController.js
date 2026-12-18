const User = require('../models/User');
const Expense = require('../models/Expense');
const axios = require('axios');
const { format } = require('date-fns');

// ML service URL for category prediction
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

/**
 * Parse natural language expense message
 * Extracts amount, category, note, and date from user message
 */
const parseExpenseMessage = async (message) => {
  try {
    // Call ML service for category prediction
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, {
      description: message
    }, { timeout: 5000 });

    const predictedCategory = response.data.category;
    const confidence = response.data.confidence;

    // Simple regex-based extraction for amount and date
    // Amount patterns: "₹500", "Rs 500", "500 rupees", "$50", "50 dollars", "500"
    const amountPatterns = [
      /(?:₹|Rs\.?|INR)\s*(\d+(?:[.,]\d+)?)/i,
      /(\d+(?:[.,]\d+)?)\s*(?:rupees?|rs|inr)/i,
      /(\d+(?:[.,]\d+)?)\s*(?:\$|USD|dollars?)/i,
      /(\d+(?:[.,]\d+)?)/
    ];

    let amount = null;
    for (const pattern of amountPatterns) {
      const match = message.match(pattern);
      if (match) {
        amount = parseFloat(match[1].replace(',', ''));
        break;
      }
    }

    // Date patterns: "today", "yesterday", "2024-01-15", "15/01/2024", "Jan 15"
    let date = new Date();
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('today')) {
      date = today;
    } else if (lowerMessage.includes('yesterday')) {
      date = yesterday;
    } else {
      // Try to parse date from message
      const datePatterns = [
        /(\d{4}-\d{2}-\d{2})/,  // YYYY-MM-DD
        /(\d{2}\/\d{2}\/\d{4})/, // DD/MM/YYYY
        /(\d{2}-\d{2}-\d{4})/,   // DD-MM-YYYY
        /(\w{3}\s+\d{1,2})/,     // Jan 15
      ];
      for (const pattern of datePatterns) {
        const match = message.match(pattern);
        if (match) {
          const parsed = new Date(match[1]);
          if (!isNaN(parsed.getTime())) {
            date = parsed;
            break;
          }
        }
      }
    }

    // Extract note (remove amount and category indicators)
    let note = message;
    if (amount) {
      note = note.replace(/(?:₹|Rs\.?|INR|\$|USD)\s*\d+(?:[.,]\d+)?/gi, '');
      note = note.replace(/\d+(?:[.,]\d+)?\s*(?:rupees?|rs|inr|dollars?)/gi, '');
    }
    // Remove date indicators
    note = note.replace(/\b(today|yesterday)\b/gi, '');
    note = note.replace(/\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}|\d{2}-\d{2}-\d{4}|\w{3}\s+\d{1,2}/g, '');
    note = note.trim().replace(/^[.,\s]+|[.,\s]+$/g, '');

    return {
      amount,
      category: predictedCategory,
      confidence,
      note: note || 'WhatsApp expense',
      date
    };
  } catch (error) {
    console.error('ML service error:', error.message);
    // Fallback: use keyword matching
    return fallbackParseExpense(message);
  }
};

/**
 * Fallback parsing when ML service is unavailable
 */
const fallbackParseExpense = (message) => {
  const lowerMessage = message.toLowerCase();
  const categories = {
    food: ['food', 'lunch', 'dinner', 'breakfast', 'meal', 'restaurant', 'cafe', 'snack'],
    groceries: ['grocery', 'groceries', 'supermarket', 'market', 'vegetables', 'fruits'],
    transport: ['uber', 'ola', 'taxi', 'bus', 'train', 'metro', 'fuel', 'petrol', 'diesel', 'parking'],
    shopping: ['shopping', 'bought', 'purchase', 'amazon', 'flipkart', 'mall', 'clothes', 'shoes'],
    entertainment: ['movie', 'cinema', 'netflix', 'spotify', 'game', 'concert', 'show'],
    health: ['doctor', 'hospital', 'medicine', 'pharmacy', 'medical', 'health', 'clinic'],
    education: ['course', 'book', 'study', 'education', 'learning', 'udemy', 'coursera'],
    rent: ['rent', 'rental'],
    bills: ['bill', 'electricity', 'water', 'internet', 'wifi', 'phone', 'mobile', 'recharge'],
    utilities: ['utility', 'gas', 'electric'],
    travel: ['travel', 'flight', 'hotel', 'trip', 'vacation', 'booking'],
    other: []
  };

  let predictedCategory = 'other';
  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      predictedCategory = category;
      break;
    }
  }

  // Extract amount
  const amountMatch = message.match(/(?:₹|Rs\.?|INR|\$|USD)?\s*(\d+(?:[.,]\d+)?)/i);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(',', '')) : null;

  return {
    amount,
    category: predictedCategory,
    confidence: 0.5,
    note: message,
    date: new Date()
  };
};

/**
 * Format currency for display
 */
const formatCurrency = (amountMinor, currency = 'INR') => {
  const major = amountMinor / 100;
  if (currency === 'INR') {
    return `₹${major.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  }
  return `$${major.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

/**
 * Handle incoming WhatsApp message
 * POST /api/v1/whatsapp/webhook
 */
const handleWhatsAppMessage = async (req, res) => {
  try {
    const { From, Body, MessageSid } = req.body;

    if (!From || !Body) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Extract phone number from WhatsApp format: "whatsapp:+1234567890"
    const phoneNumber = From.replace('whatsapp:', '').replace('+', '');

    // Find user by phone number
    const user = await User.findOne({ phone: phoneNumber });

    if (!user) {
      // Send welcome message for unregistered users
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>Welcome to Finova AI! 🎉

Please register on our web app first, then link your WhatsApp number in Settings to start tracking expenses via WhatsApp.

Visit: ${process.env.CLIENT_URL || 'http://localhost:5173'}/register</Message>
</Response>`;
      res.set('Content-Type', 'text/xml');
      return res.send(twiml);
    }

    // Check if user has WhatsApp notifications enabled
    if (!user.notificationPreferences?.whatsapp) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>WhatsApp expense tracking is disabled. Enable it in Settings on the web app.</Message>
</Response>`;
      res.set('Content-Type', 'text/xml');
      return res.send(twiml);
    }

    // Check for duplicate message (idempotency)
    const existingExpense = await Expense.findOne({ externalMessageId: MessageSid });
    if (existingExpense) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>This message was already processed.</Message>
</Response>`;
      res.set('Content-Type', 'text/xml');
      return res.send(twiml);
    }

    // Parse the expense message
    const parsed = await parseExpenseMessage(Body);

    if (!parsed.amount) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>I couldn't detect an amount in your message. Please include an amount like "₹500 lunch" or "Spent 50 dollars on groceries".</Message>
</Response>`;
      res.set('Content-Type', 'text/xml');
      return res.send(twiml);
    }

    // Convert amount to minor units (paise/cents)
    const amountMinor = Math.round(parsed.amount * 100);

    // Create expense
    const expense = await Expense.create({
      userId: user._id,
      amountMinor,
      currency: user.currency,
      category: parsed.category,
      note: parsed.note,
      transactionDate: parsed.date,
      source: 'whatsapp',
      externalMessageId: MessageSid
    });

    // Get category emoji
    const categoryEmojis = {
      food: '🍔', groceries: '🛒', transport: '🚌', shopping: '🛍️',
      entertainment: '🎮', health: '💊', education: '📚', rent: '🏠',
      bills: '📄', utilities: '💡', travel: '✈️', other: '📦'
    };
    const emoji = categoryEmojis[parsed.category] || '📦';

    // Format response
    const formattedAmount = formatCurrency(amountMinor, user.currency);
    const formattedDate = format(parsed.date, 'MMM dd, yyyy');

    let confidenceText = '';
    if (parsed.confidence < 0.7) {
      confidenceText = ` (I'm ${Math.round(parsed.confidence * 100)}% sure this is ${parsed.category}. Reply "category: [correct category]" to fix it.)`;
    }

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>✅ Expense recorded!

${emoji} ${parsed.category.toUpperCase()}: ${formattedAmount}
📝 ${parsed.note}
📅 ${formattedDate}${confidenceText}

Reply "undo" to delete this expense.</Message>
</Response>`;

    res.set('Content-Type', 'text/xml');
    res.send(twiml);

  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>Sorry, something went wrong. Please try again later.</Message>
</Response>`;
    res.set('Content-Type', 'text/xml');
    res.status(500).send(twiml);
  }
};

/**
 * Handle WhatsApp status callbacks (delivery receipts)
 * POST /api/v1/whatsapp/status
 */
const handleWhatsAppStatus = async (req, res) => {
  // Log status for monitoring
  console.log('WhatsApp status callback:', req.body.MessageSid, req.body.MessageStatus);
  res.status(200).send('OK');
};

/**
 * Send WhatsApp message to user
 * POST /api/v1/whatsapp/send
 */
const sendWhatsAppMessage = async (req, res) => {
  try {
    const { phone, message } = req.body;

    if (!phone || !message) {
      return res.status(400).json({ error: 'Phone and message are required' });
    }

    const twilioClient = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    const formattedPhone = phone.startsWith('whatsapp:') ? phone : `whatsapp:${phone}`;

    const result = await twilioClient.messages.create({
      from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
      to: formattedPhone,
      body: message
    });

    res.json({ success: true, messageSid: result.sid });
  } catch (error) {
    console.error('Send WhatsApp error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

/**
 * Get WhatsApp configuration status
 * GET /api/v1/whatsapp/config
 */
const getWhatsAppConfig = async (req, res) => {
  res.json({
    configured: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_NUMBER),
    webhookUrl: `${process.env.API_URL || 'http://localhost:5000'}/api/v1/whatsapp/webhook`
  });
};

module.exports = {
  handleWhatsAppMessage,
  handleWhatsAppStatus,
  sendWhatsAppMessage,
  getWhatsAppConfig,
  parseExpenseMessage
};