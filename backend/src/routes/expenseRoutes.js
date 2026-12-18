const express = require('express');
const { body, param, query } = require('express-validator');
const { protect } = require('../middlewares/authMiddleware');
const {
  getMyExpenses,
  getExpenses,
  getExpense,
  createExpense,
  parseExpense,
  deleteExpense,
  updateExpense,
  exportExpensesCSV,
  getAnalytics,
} = require('../controllers/expenseController');

const router = express.Router();

// GET /api/v1/expenses/my - Get expenses for logged-in user (simpler endpoint)
router.get(
  '/my',
  protect,
  getMyExpenses
);

// GET /api/v1/expenses - Get all expenses for logged-in user with filtering and pagination
router.get(
  '/',
  protect,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('category').optional().isIn([
      'food', 'groceries', 'transport', 'shopping', 'entertainment',
      'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other'
    ]),
    query('source').optional().isIn(['web', 'whatsapp']),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  getExpenses
);

// GET /api/v1/expenses/:id - Get single expense
router.get(
  '/:id',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid expense ID'),
  ],
  getExpense
);

// POST /api/v1/expenses - Create a new expense
router.post(
  '/',
  protect,
  [
    body('amountMinor').optional().isInt({ min: 0 }).withMessage('Amount must be a positive number'),
    body('amount').optional().isNumeric().withMessage('Amount must be a valid number'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']),
    body('category').optional().isIn([
      'food', 'groceries', 'transport', 'shopping', 'entertainment',
      'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other'
    ]),
    body('note').optional().isString().isLength({ max: 200 }),
    body('transactionDate').optional().isISO8601().toDate(),
    body('source').optional().isIn(['web', 'whatsapp']),
  ],
  createExpense
);

// POST /api/v1/expenses/parse - Parse natural language expense message
router.post(
  '/parse',
  parseExpense
);

// DELETE /api/v1/expenses/:id - Delete an expense
router.delete(
  '/:id',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid expense ID'),
  ],
  deleteExpense
);

// PATCH /api/v1/expenses/:id - Update an expense
router.patch(
  '/:id',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid expense ID'),
    body('category').optional().isIn([
      'food', 'groceries', 'transport', 'shopping', 'entertainment',
      'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other'
    ]),
    body('note').optional().isString().isLength({ max: 200 }),
    body('transactionDate').optional().isISO8601().toDate(),
  ],
  updateExpense
);

// CSV export endpoint
router.get(
  '/export',
  protect,
  exportExpensesCSV
);

// GET /api/v1/expenses/analytics - Get expense analytics
router.get(
  '/analytics',
  protect,
  getAnalytics
);

module.exports = router;