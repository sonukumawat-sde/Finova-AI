const Expense = require('../models/Expense');
const Groq = require('groq-sdk');

/**
 * Parse expense using Groq API
 */
async function parseWithGroq(message) {
  try {
    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      // Fall back to deterministic parsing
      return parseExpenseDeterministic(message);
    }

    const groq = new Groq({ apiKey: groqApiKey });

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a financial expense parser. Extract the amount, currency, category, date, and description from the user's message. Respond ONLY with a valid JSON object with these exact keys: amount (number in INR), currency (string like 'INR'), category (one of: food, groceries, transport, shopping, entertainment, health, education, rent, bills, utilities, travel, other), date (ISO date string YYYY-MM-DD), description (string). If any field cannot be determined, use reasonable defaults: amount=0, currency='INR', category='other', date=today, description=''. The response must be ONLY the JSON object, no markdown formatting, no code blocks, no extra text."
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0,
      max_tokens: 500,
    });

    const content = chatCompletion.choices[0].message.content.trim();

    // Parse the JSON response
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      // If JSON parsing fails, try to extract JSON from the response
      const jsonMatch = content.match(/\\{.*\\}/s);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        return parseExpenseDeterministic(message);
      }
    }

    // Validate required fields
    if (!parsed.amount || !parsed.category) {
      return parseExpenseDeterministic(message);
    }

    // Ensure reasonable defaults
    parsed.currency = parsed.currency || 'INR';
    parsed.date = parsed.date || new Date().toISOString().split('T')[0];
    parsed.description = parsed.description || '';

    return {
      amount: Math.round(parsed.amount),
      category: parsed.category,
      date: parsed.date,
      note: parsed.description,
      requiresConfirmation: parsed.category === 'other',
    };
  } catch (error) {
    console.error('Groq API error:', error.message);
    // Fall back to deterministic parsing
    return parseExpenseDeterministic(message);
  }
}

/**
 * Parse expense using deterministic keyword matching (fallback)
 */
function parseExpenseDeterministic(message) {
  const amountMatch = message.match(/[\d,]+\.?\d*/);
  if (!amountMatch) return null;

  const amountStr = amountMatch[0].replace(/,/g, '');
  const amount = parseFloat(amountStr);

  if (isNaN(amount) || amount <= 0) return null;

  // Extract category using keyword matching
  const lowerMessage = message.toLowerCase();

  let category = 'other';
  const categoryKeywords = {
    food: ['lunch', 'dinner', 'breakfast', 'meal', 'restaurant', 'cafe', 'food', 'snacks', 'chai'],
    groceries: ['grocery', 'supermarket', 'mart', 'vegetables', 'fruits', 'essentials', 'daily needs'],
    transport: ['uber', 'ola', 'auto', 'taxi', 'bus', 'metro', 'fuel', 'petrol', 'diesel', 'transport'],
    shopping: ['shopping', 'buy', 'purchase', 'amazon', 'flipkart', 'store', 'market'],
    entertainment: ['movie', 'netflix', 'concert', 'show', 'game', 'entertainment', 'ticket'],
    health: ['hospital', 'doctor', 'medicine', 'health', 'pharmacy', 'checkup'],
    education: ['course', 'fee', 'education', 'books', 'college', 'university'],
    rent: ['rent', 'accommodation', 'hostel'],
    bills: ['bill', 'electricity', 'water', 'internet', 'phone', 'utility'],
    utilities: ['electricity', 'water', 'gas', 'internet', 'phone'],
    travel: ['flight', 'train', 'bus travel', 'travel', 'ticket', 'journey'],
  };

  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(kw => lowerMessage.includes(kw))) {
      category = cat;
      break;
    }
  }

  // Determine date
  let date = new Date();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  // Check for "today" keyword
  if (/\\btoday\\b/i.test(message)) {
    date = new Date();
  }
  // Check for "yesterday" keyword
  else if (/\\byesterday\\b/i.test(message)) {
    date = new Date(yesterday);
  }
  // Check for explicit date patterns like "12/25/2024" or "12-25-2024"
  else {
    const dateMatch = message.match(/\\d{1,2}[\\/-]\\d{1,2}[\\/-]\\d{2,4}/);
    if (dateMatch) {
      const parsed = new Date(dateMatch[0]);
      if (!isNaN(parsed)) {
        date = parsed;
      }
    }
  }

  // Format date as YYYY-MM-DD
  const formattedDate = new Date(date).toISOString().split('T')[0];

  // Extract note (remove amount and category keywords from message)
  let note = message;
  // Remove amount
  note = note.replace(amountMatch[0], '').trim();
  // Remove category keywords
  const keywordsToRemove = ['food', 'groceries', 'transport', 'shopping', 'entertainment', 'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other'];
  keywordsToRemove.forEach(kw => {
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    note = note.replace(regex, '').trim();
  });
  // Clean up
  note = note.replace(/^\s+|\s+$/g, '');
  if (note.length > 100) note = note.substring(0, 100);
  if (note === '') note = 'Expense';

  return {
    amount: Math.round(amount),
    category,
    date: formattedDate,
    note,
    requiresConfirmation: category === 'other',
  };
}

/**
 * GET /api/v1/expenses/my - Get expenses for logged-in user
 */
async function getMyExpenses(req, res) {
  try {
    const expenses = await Expense.find({ userId: req.user._id })
      .sort({ transactionDate: -1 });
    res.json({
      success: true,
      data: expenses,
    });
  } catch (err) {
    console.error('Error fetching expenses:', err.message);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
}

/**
 * GET /api/v1/expenses - Get all expenses with filtering and pagination
 */
async function getExpenses(req, res) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build filter query
    const filter = { userId: req.user._id };

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.source) {
      filter.source = req.query.source;
    }

    if (req.query.startDate || req.query.endDate) {
      filter.transactionDate = {};
      if (req.query.startDate) {
        filter.transactionDate.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.transactionDate.$lte = new Date(req.query.endDate);
      }
    }

    // Count total documents
    const total = await Expense.countDocuments(filter);

    // Fetch expenses with pagination
    const expenses = await Expense.find(filter)
      .sort({ transactionDate: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      data: expenses,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      }
    });
  } catch (err) {
    console.error('Error fetching expenses:', err.message);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
}

/**
 * GET /api/v1/expenses/:id - Get single expense
 */
async function getExpense(req, res) {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({
      success: true,
      data: expense,
    });
  } catch (err) {
    console.error('Error fetching expense:', err.message);
    res.status(500).json({ error: 'Failed to fetch expense' });
  }
}

/**
 * POST /api/v1/expenses - Create a new expense
 */
async function createExpense(req, res) {
  try {
    const { amountMinor, amount, currency, category, note, transactionDate, source } = req.body;

    // Determine the amount in minor units
    let amountToUse;
    if (amountMinor !== undefined) {
      amountToUse = amountMinor;
    } else if (amount !== undefined) {
      // Convert from major to minor units
      amountToUse = Math.round(parseFloat(amount) * 100);
    } else {
      return res.status(400).json({ error: 'Amount is required' });
    }

    // Determine the currency
    const currencyToUse = currency || 'INR';

    // Determine the transaction date
    let dateToUse;
    if (transactionDate) {
      dateToUse = new Date(transactionDate);
      if (isNaN(dateToUse)) {
        return res.status(400).json({ error: 'Invalid transaction date' });
      }
    } else {
      dateToUse = new Date();
    }

    // Determine the source
    const sourceToUse = source || 'web';

    // Create the expense
    const newExpense = new Expense({
      userId: req.user._id,
      amountMinor: amountToUse,
      currency: currencyToUse,
      category,
      note,
      transactionDate: dateToUse,
      source: sourceToUse,
    });

    await newExpense.save();

    res.status(201).json({
      success: true,
      data: newExpense,
    });
  } catch (err) {
    console.error('Error creating expense:', err.message);
    res.status(500).json({ error: 'Failed to create expense' });
  }
}

/**
 * POST /api/v1/expenses/parse - Parse natural language expense message
 */
async function parseExpense(req, res) {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Trim the message
    const trimmedMessage = message.trim();

    if (trimmedMessage.length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    // Try Groq API first, fall back to deterministic parsing
    const parsed = await parseWithGroq(trimmedMessage);

    if (parsed) {
      res.json({
        success: true,
        data: parsed,
      });
    } else {
      res.status(500).json({ error: 'Failed to parse expense' });
    }
  } catch (err) {
    console.error('Error parsing expense:', err.message);
    res.status(500).json({ error: 'Failed to parse expense' });
  }
}

/**
 * DELETE /api/v1/expenses/:id - Delete an expense
 */
async function deleteExpense(req, res) {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({
      success: true,
      message: 'Expense deleted successfully',
    });
  } catch (err) {
    console.error('Error deleting expense:', err.message);
    res.status(500).json({ error: 'Failed to delete expense' });
  }
}

/**
 * PATCH /api/v1/expenses/:id - Update an expense
 */
async function updateExpense(req, res) {
  try {
    const updates = {};

    if (req.body.category) updates.category = req.body.category;
    if (req.body.note !== undefined) updates.note = req.body.note;
    if (req.body.transactionDate) {
      updates.transactionDate = new Date(req.body.transactionDate);
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({
      success: true,
      data: expense,
    });
  } catch (err) {
    console.error('Error updating expense:', err.message);
    res.status(500).json({ error: 'Failed to update expense' });
  }
}

/**
 * GET /api/v1/expenses/export - Export expenses as CSV
 */
async function exportExpensesCSV(req, res) {
  try {
    const { startDate, endDate, category } = req.query;

    // Build filter
    const filter = { userId: req.user._id };

    if (category) {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) {
        filter.transactionDate.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.transactionDate.$lte = new Date(endDate);
      }
    }

    const expenses = await Expense.find(filter).sort({ transactionDate: -1 });

    // Generate CSV
    const csvRows = [
      ['Date', 'Description', 'Category', 'Amount', 'Currency', 'Source']
    ];

    expenses.forEach(exp => {
      const date = exp.transactionDate.toLocaleDateString();
      const amount = exp.currency === 'INR'
        ? `(₹${(exp.amountMinor / 100).toFixed(2)})`
        : `${(exp.amountMinor / 100).toFixed(2)} ${exp.currency}`;
      csvRows.push([
        date,
        exp.note || '',
        exp.category,
        amount,
        exp.currency,
        exp.source,
      ]);
    });

    // Generate filename
    const exportDate = new Date().toISOString().split('T')[0];
    const filename = `finova-expenses-${exportDate}.csv`;

    // Set headers for CSV download
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', `attachment; filename="${filename}"`);

    // Write CSV
    const csvContent = csvRows.map(row => row.map(field => `"${field}"`).join(',')).join('\n');
    res.send(csvContent);
  } catch (err) {
    console.error('Error exporting CSV:', err.message);
    res.status(500).json({ error: 'Failed to export CSV' });
  }
}

/**
 * GET /api/v1/expenses/analytics - Get expense analytics
 */
async function getAnalytics(req, res) {
  try {
    const { startDate, endDate } = req.query;

    // Build filter
    const filter = { userId: req.user._id };

    if (startDate || endDate) {
      filter.transactionDate = {};
      if (startDate) {
        filter.transactionDate.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.transactionDate.$lte = new Date(endDate);
      }
    }

    // Get all expenses in date range
    const expenses = await Expense.find(filter);

    // Calculate analytics
    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amountMinor, 0);

    // By category
    const categoryBreakdown = {};
    expenses.forEach(exp => {
      const cat = exp.category;
      if (!categoryBreakdown[cat]) {
        categoryBreakdown[cat] = { count: 0, amount: 0 };
      }
      categoryBreakdown[cat].count += 1;
      categoryBreakdown[cat].amount += exp.amountMinor;
    });

    // Convert to display format
    const categorySummary = Object.entries(categoryBreakdown).map(([cat, data]) => ({
      category: cat,
      count: data.count,
      amount: (data.amount / 100).toFixed(2),
    }));

    // By month (group by year-month)
    const monthlyData = {};
    expenses.forEach(exp => {
      const monthKey = exp.transactionDate.toISOString().substring(0, 7); // YYYY-MM
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { count: 0, amount: 0 };
      }
      monthlyData[monthKey].count += 1;
      monthlyData[monthKey].amount += exp.amountMinor;
    });

    const monthlySummary = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      count: data.count,
      amount: (data.amount / 100).toFixed(2),
    }));

    // Sort by month descending
    monthlySummary.sort((a, b) => b.month.localeCompare(a.month));

    res.json({
      success: true,
      data: {
        totalExpenses,
        totalAmount: (totalAmount / 100).toFixed(2),
        categoryBreakdown: categorySummary,
        monthlySummary,
      }
    });
  } catch (err) {
    console.error('Error fetching analytics:', err.message);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
}

module.exports = {
  getMyExpenses,
  getExpenses,
  getExpense,
  createExpense,
  parseExpense,
  deleteExpense,
  updateExpense,
  exportExpensesCSV,
  getAnalytics,
};