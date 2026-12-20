import User from '../models/User.js';
import Expense from '../models/Expense.js';
import { format } from 'date-fns';
import { parseHybrid } from './expenseController.js';

const VALID_CATEGORIES = [
  'food', 'groceries', 'transport', 'shopping', 'entertainment',
  'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other',
];

const escapeXml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const sendTwiml = (res, message, status = 200) => {
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n  <Message>${escapeXml(message)}</Message>\n</Response>`;
  res.set('Content-Type', 'text/xml');
  return res.status(status).send(twiml);
};

const normalizeWhatsAppFrom = (number) => {
  const raw = String(number || '').trim();
  return raw.startsWith('whatsapp:') ? raw : `whatsapp:${raw}`;
};

const getConfiguredWebhookUrl = () => {
  if (process.env.TWILIO_WEBHOOK_URL) return process.env.TWILIO_WEBHOOK_URL;
  const base = process.env.TWILIO_WEBHOOK_BASE_URL || process.env.API_URL || 'http://localhost:5000';
  return `${base.replace(/\/$/, '')}/api/v1/whatsapp/webhook`;
};

const formatCurrency = (amountMinor, currency = 'INR') => {
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
};

/**
 * Unified expense message parser (reuses the exact 3-tier Groq + ML + deterministic pipeline).
 * Respects user.currency and disables Groq retries so webhooks finish inside Twilio's 15s limit.
 */
export const parseExpenseMessage = async (message, defaultCurrency = 'INR') => {
  const parsed = await parseHybrid(message, {
    defaultCurrency,
    groqTimeoutMs: 6500,
    groqMaxRetries: 0,
  });
  if (!parsed) {
    return { amount: null, category: 'other', confidence: 0, note: message, date: new Date(), currency: defaultCurrency };
  }
  return {
    amount: parsed.amount,
    currency: parsed.currency || defaultCurrency,
    category: VALID_CATEGORIES.includes(parsed.category) ? parsed.category : 'other',
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.7,
    note: parsed.note || 'WhatsApp expense',
    date: new Date(`${parsed.date}T00:00:00.000Z`),
    parser: parsed.parser,
  };
};

/**
 * Handle incoming WhatsApp message
 * POST /api/v1/whatsapp/webhook
 */
export const handleWhatsAppMessage = async (req, res) => {
  try {
    const { From, Body, MessageSid } = req.body || {};

    if (!From || !Body) {
      return sendTwiml(res, 'Missing sender or message body.', 400);
    }

    const rawPhone = String(From).replace(/^whatsapp:/i, '').replace(/[\s()-]+/g, '').trim();
    const digitsOnly = rawPhone.replace(/^\+/, '');
    const withPlus = `+${digitsOnly}`;

    const user = await User.findOne({ phone: { $in: [rawPhone, digitsOnly, withPlus] } });

    if (!user) {
      return sendTwiml(
        res,
        `Welcome to Finova AI! Please register on our web app first and verify your WhatsApp number in Settings.\nVisit: ${process.env.CLIENT_URL || 'http://localhost:5173'}/register`
      );
    }

    const allowUnverifiedDev =
      process.env.NODE_ENV !== 'production' && process.env.ALLOW_UNVERIFIED_WHATSAPP === 'true';
    if (!user.phoneVerified && !allowUnverifiedDev) {
      return sendTwiml(
        res,
        'Your WhatsApp number is not verified yet. Please complete OTP verification in Settings on Finova AI.'
      );
    }

    if (!user.notificationPreferences?.whatsapp) {
      return sendTwiml(
        res,
        'WhatsApp expense tracking is disabled. Enable it in Settings on the web app.'
      );
    }

    // Check MessageSid idempotency BEFORE undo/category commands to prevent duplicate mutations on Twilio retry
    if (MessageSid) {
      const existingExpense = await Expense.findOne({ externalMessageId: MessageSid });
      if (existingExpense) {
        return sendTwiml(res, 'This message was already processed.');
      }
    }

    const trimmedBody = String(Body).trim();

    if (/^undo$/i.test(trimmedBody)) {
      const lastExpense = await Expense.findOneAndDelete({
        userId: user._id,
        source: 'whatsapp',
      }).sort({ createdAt: -1 });

      if (!lastExpense) {
        return sendTwiml(res, 'No recent WhatsApp expense found to undo.');
      }

      return sendTwiml(
        res,
        `Undone: deleted ${lastExpense.category.toUpperCase()} expense of ${formatCurrency(lastExpense.amountMinor, lastExpense.currency)}.`
      );
    }

    const categoryMatch = trimmedBody.match(/^category\s*:\s*([a-z]+)$/i);
    if (categoryMatch) {
      const nextCategory = categoryMatch[1].toLowerCase();
      if (!VALID_CATEGORIES.includes(nextCategory)) {
        return sendTwiml(res, `Invalid category. Choose one of: ${VALID_CATEGORIES.join(', ')}`);
      }
      const updated = await Expense.findOneAndUpdate(
        { userId: user._id, source: 'whatsapp' },
        { $set: { category: nextCategory } },
        { sort: { createdAt: -1 }, new: true }
      );
      if (!updated) {
        return sendTwiml(res, 'No recent WhatsApp expense found to update.');
      }
      return sendTwiml(res, `Updated last expense category to ${nextCategory.toUpperCase()}.`);
    }

    const parsed = await parseExpenseMessage(trimmedBody, user.currency || 'INR');
    if (!parsed.amount) {
      return sendTwiml(
        res,
        'I could not detect a valid positive amount. Try e.g. "Rs 500 lunch" or "Aaj chai par 20 rupaye".'
      );
    }

    const amountMinor = Math.round(parsed.amount * 100);
    const expenseCurrency = parsed.currency || user.currency || 'INR';

    try {
      await Expense.create({
        userId: user._id,
        amountMinor,
        currency: expenseCurrency,
        category: parsed.category,
        note: String(parsed.note || 'WhatsApp expense').slice(0, 200),
        transactionDate: parsed.date,
        source: 'whatsapp',
        ...(MessageSid ? { externalMessageId: MessageSid } : {}),
      });
    } catch (createErr) {
      // Atomic idempotency guard against concurrent Twilio webhook retries
      if (createErr?.code === 11000) {
        return sendTwiml(res, 'This message was already processed.');
      }
      throw createErr;
    }

    const formattedAmount = formatCurrency(amountMinor, expenseCurrency);
    const formattedDate = format(parsed.date, 'MMM dd, yyyy');
    const confidenceText = parsed.confidence < 0.7
      ? `\n(${Math.round(parsed.confidence * 100)}% confident. Reply "category: <name>" to change it.)`
      : '';

    return sendTwiml(
      res,
      `Expense recorded!\n\nCategory: ${parsed.category.toUpperCase()}\nAmount: ${formattedAmount}\nNote: ${parsed.note}\nDate: ${formattedDate}${confidenceText}\n\nReply "undo" to delete this expense.`
    );
  } catch (error) {
    console.error('WhatsApp webhook error:', error.message);
    return sendTwiml(res, 'Sorry, something went wrong. Please try again later.', 500);
  }
};

/**
 * Handle WhatsApp status callbacks (delivery receipts)
 * POST /api/v1/whatsapp/status
 */
export const handleWhatsAppStatus = async (req, res) => {
  return res.status(200).send('OK');
};

/**
 * Send WhatsApp message ONLY to the authenticated user's own verified number
 * POST /api/v1/whatsapp/send
 */
export const sendWhatsAppMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const targetPhone = req.user?.phone;

    if (!targetPhone || !req.user?.phoneVerified) {
      return res.status(403).json({
        success: false,
        error: 'Verify your WhatsApp phone number in Settings before sending messages.',
      });
    }

    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_WHATSAPP_NUMBER) {
      return res.status(503).json({ success: false, error: 'Twilio WhatsApp is not configured on the server' });
    }

    const twilioMod = await import('twilio');
    const twilioClient = twilioMod.default(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    const result = await twilioClient.messages.create({
      from: normalizeWhatsAppFrom(process.env.TWILIO_WHATSAPP_NUMBER),
      to: normalizeWhatsAppFrom(targetPhone),
      body: String(message).trim().slice(0, 500),
    });

    return res.json({ success: true, messageSid: result.sid });
  } catch (error) {
    console.error('Send WhatsApp error:', error.message);
    return res.status(500).json({ success: false, error: 'Failed to send message' });
  }
};

/**
 * Get WhatsApp configuration status
 * GET /api/v1/whatsapp/config
 */
export const getWhatsAppConfig = async (req, res) => {
  return res.json({
    success: true,
    configured: Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_NUMBER
    ),
    webhookUrl: getConfiguredWebhookUrl(),
  });
};
