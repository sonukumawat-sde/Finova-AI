import express from 'express';
import { body, param, query } from 'express-validator';
import { protect } from '../middlewares/authMiddleware.js';
import { aiParseLimiter } from '../middlewares/rateLimitMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import {
  getMyExpenses,
  getExpenses,
  getExpense,
  createExpense,
  parseExpense,
  deleteExpense,
  updateExpense,
  exportExpensesCSV,
  getAnalytics,
  getMLServiceStatus,
} from '../controllers/expenseController.js';

const CATEGORIES = [
  'food', 'groceries', 'transport', 'shopping', 'entertainment',
  'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other',
];

const router = express.Router();

// All expense routes require authentication
router.use(protect);

// Static routes MUST come before /:id to avoid route shadowing

// GET /api/v1/expenses/my - Get all expenses for logged-in user
router.get('/my', getMyExpenses);

// GET /api/v1/expenses/export - Export expenses as CSV
router.get(
  '/export',
  [
    query('category').optional().isIn([...CATEGORIES, 'all']),
    query('source').optional().isIn(['web', 'whatsapp']),
    query('search').optional().isString().isLength({ max: 100 }),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  validateRequest,
  exportExpensesCSV
);

// GET /api/v1/expenses/ml-status - Live Python FastAPI ML service health
router.get('/ml-status', getMLServiceStatus);

// GET /api/v1/expenses/analytics - Get expense analytics
router.get(
  '/analytics',
  [
    query('category').optional().isIn([...CATEGORIES, 'all']),
    query('source').optional().isIn(['web', 'whatsapp']),
    query('search').optional().isString().isLength({ max: 100 }),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  validateRequest,
  getAnalytics
);

// POST /api/v1/expenses/parse - Parse natural language expense message
router.post(
  '/parse',
  aiParseLimiter,
  [
    body('message').isString().trim().notEmpty().withMessage('Message is required')
      .isLength({ max: 500 }).withMessage('Message cannot exceed 500 characters'),
  ],
  validateRequest,
  parseExpense
);

// GET /api/v1/expenses - List expenses with filtering, search, sorting, and pagination
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('category').optional().isIn([...CATEGORIES, 'all']),
    query('source').optional().isIn(['web', 'whatsapp']),
    query('sort').optional().isIn(['newest', 'oldest', 'highest', 'lowest']),
    query('search').optional().isString().isLength({ max: 100 }),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  validateRequest,
  getExpenses
);

// POST /api/v1/expenses - Create a new expense
router.post(
  '/',
  [
    body('amountMinor').optional().isInt({ min: 1 }).withMessage('Amount must be greater than 0'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']),
    body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
    body('note').optional().isString().isLength({ max: 200 }),
    body('description').optional().isString().isLength({ max: 200 }),
    body('transactionDate').optional().isISO8601(),
    body('date').optional().isISO8601(),
    body('source').optional().isIn(['web', 'whatsapp']),
  ],
  validateRequest,
  createExpense
);

// GET /api/v1/expenses/:id - Get single expense
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid expense ID')],
  validateRequest,
  getExpense
);

// PATCH & PUT /api/v1/expenses/:id - Update an expense
const updateValidators = [
  param('id').isMongoId().withMessage('Invalid expense ID'),
  body('amountMinor').optional().isInt({ min: 1 }).withMessage('Amount must be greater than 0'),
  body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('note').optional().isString().isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 200 }),
  body('transactionDate').optional().isISO8601(),
  body('date').optional().isISO8601(),
];

router.patch('/:id', updateValidators, validateRequest, updateExpense);
router.put('/:id', updateValidators, validateRequest, updateExpense);

// DELETE /api/v1/expenses/:id - Delete an expense
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid expense ID')],
  validateRequest,
  deleteExpense
);

export default router;
