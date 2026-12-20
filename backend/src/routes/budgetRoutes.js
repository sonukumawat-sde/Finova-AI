import express from 'express';
import Budget from '../models/Budget.js';
import { body, param, query } from 'express-validator';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/v1/budgets/status - Get live budget status for month/year (defaults to current)
router.get(
  '/status',
  [
    query('month').optional().isInt({ min: 1, max: 12 }),
    query('year').optional().isInt({ min: 2020, max: 2100 }),
  ],
  validateRequest,
  async (req, res) => {
    try {
      const now = new Date();
      const month = req.query.month ? parseInt(req.query.month, 10) : now.getUTCMonth() + 1;
      const year = req.query.year ? parseInt(req.query.year, 10) : now.getUTCFullYear();

      const status = await Budget.getBudgetStatus(
        req.user._id,
        month,
        year,
        req.user.currency || 'INR'
      );
      return res.json({ success: true, data: status });
    } catch (err) {
      console.error('Error fetching budget status:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to fetch budget status' });
    }
  }
);

// GET /api/v1/budgets - Get all budgets for logged-in user
router.get('/', async (req, res) => {
  try {
    const budgets = await Budget.find({ userId: req.user._id }).sort({ year: -1, month: -1 });
    return res.json({ success: true, data: budgets });
  } catch (err) {
    console.error('Error fetching budgets:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch budgets' });
  }
});

// GET /api/v1/budgets/:id - Get single budget
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid budget ID')],
  validateRequest,
  async (req, res) => {
    try {
      const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
      if (!budget) {
        return res.status(404).json({ success: false, error: 'Budget not found' });
      }
      return res.json({ success: true, data: budget });
    } catch (err) {
      console.error('Error fetching budget:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to fetch budget' });
    }
  }
);

// POST /api/v1/budgets - Create or update monthly budget
router.post(
  '/',
  [
    body('amountMinor').optional().isInt({ min: 0 }).withMessage('Amount must be a non-negative integer'),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Amount must be non-negative'),
    body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
    body('year').isInt({ min: 2020, max: 2100 }).withMessage('Year must be valid'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']),
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { amountMinor, amount, month, year, currency } = req.body;

      let targetAmountMinor;
      if (amountMinor !== undefined && amountMinor !== null) {
        targetAmountMinor = Math.round(Number(amountMinor));
      } else if (amount !== undefined && amount !== null) {
        targetAmountMinor = Math.round(Number(amount) * 100);
      } else {
        return res.status(400).json({ success: false, error: 'Budget amount is required' });
      }

      const budget = await Budget.upsertBudget(
        req.user._id,
        parseInt(month, 10),
        parseInt(year, 10),
        targetAmountMinor,
        currency || req.user.currency || 'INR'
      );

      return res.status(200).json({ success: true, data: budget });
    } catch (err) {
      console.error('Error creating/updating budget:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to save budget' });
    }
  }
);

// PATCH & PUT /api/v1/budgets/:id - Update budget amount or currency (spentMinor is always computed live)
const updateBudgetValidators = [
  param('id').isMongoId().withMessage('Invalid budget ID'),
  body('amountMinor').optional().isInt({ min: 0 }),
  body('amount').optional().isFloat({ min: 0 }),
  body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP', 'AED']),
];

const updateBudgetHandler = async (req, res) => {
  try {
    const updates = {};
    if (req.body.amountMinor !== undefined && req.body.amountMinor !== null) {
      updates.amountMinor = Math.round(Number(req.body.amountMinor));
    } else if (req.body.amount !== undefined && req.body.amount !== null) {
      updates.amountMinor = Math.round(Number(req.body.amount) * 100);
    }
    if (req.body.currency !== undefined) {
      updates.currency = req.body.currency;
    }

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!budget) {
      return res.status(404).json({ success: false, error: 'Budget not found' });
    }

    return res.json({ success: true, data: budget });
  } catch (err) {
    console.error('Error updating budget:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to update budget' });
  }
};

router.patch('/:id', updateBudgetValidators, validateRequest, updateBudgetHandler);
router.put('/:id', updateBudgetValidators, validateRequest, updateBudgetHandler);

// DELETE /api/v1/budgets/:id - Delete a budget
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid budget ID')],
  validateRequest,
  async (req, res) => {
    try {
      const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
      if (!budget) {
        return res.status(404).json({ success: false, error: 'Budget not found' });
      }
      return res.json({ success: true, message: 'Budget deleted successfully' });
    } catch (err) {
      console.error('Error deleting budget:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to delete budget' });
    }
  }
);

export default router;
