import express from 'express';
import { query } from 'express-validator';
import Budget from '../models/Budget.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { getAnalytics } from '../controllers/expenseController.js';

const router = express.Router();

const CATEGORIES = [
  'food', 'groceries', 'transport', 'shopping', 'entertainment',
  'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other',
];

router.use(protect);

router.get(
  '/',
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

router.get(
  '/budget-status',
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

      const budgetStatus = await Budget.getBudgetStatus(
        req.user._id,
        month,
        year,
        req.user.currency || 'INR'
      );
      return res.json({ success: true, data: budgetStatus });
    } catch (err) {
      console.error('Error fetching budget status:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to fetch budget status' });
    }
  }
);

export default router;
