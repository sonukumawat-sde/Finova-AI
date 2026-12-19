import express from 'express';
import Budget from '../models/Budget.js';
import { body, param } from 'express-validator';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/v1/budgets - Get all budgets for logged-in user
router.get(
  '/',
  async (req, res) => {
    try {
      const budgets = await Budget.find({ userId: req.user._id }).sort({ year: -1, month: -1 });
      res.json({
        success: true,
        data: budgets,
      });
    } catch (err) {
      console.error('Error fetching budgets:', err.message);
      res.status(500).json({ error: 'Failed to fetch budgets' });
    }
  }
);

// GET /api/v1/budgets/:id - Get single budget
router.get(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid budget ID'),
  ],
  async (req, res) => {
    try {
      const budget = await Budget.findOne({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!budget) {
        return res.status(404).json({ error: 'Budget not found' });
      }

      res.json({
        success: true,
        data: budget,
      });
    } catch (err) {
      console.error('Error fetching budget:', err.message);
      res.status(500).json({ error: 'Failed to fetch budget' });
    }
  }
);

// POST /api/v1/budgets - Create or update budget
router.post(
  '/',
  [
    body('amountMinor').optional().isInt({ min: 0 }).withMessage('Amount must be a positive number'),
    body('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
    body('year').optional().isInt({ min: 2024 }).withMessage('Year must be a valid year'),
  ],
  async (req, res) => {
    try {
      const { amountMinor, month, year } = req.body;

      if (!month || !year) {
        return res.status(400).json({ error: 'Month and year are required' });
      }

      // Get or create budget
      const budget = await Budget.getOrCreateBudget(
        req.user._id,
        month,
        year,
        amountMinor
      );

      res.json({
        success: true,
        data: budget,
      });
    } catch (err) {
      console.error('Error creating/updating budget:', err.message);
      res.status(500).json({ error: 'Failed to create/update budget' });
    }
  }
);

// PATCH /api/v1/budgets/:id - Update budget spent amount
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid budget ID'),
    body('spentMinor').optional().isInt({ min: 0 }).withMessage('Spent amount must be positive'),
  ],
  async (req, res) => {
    try {
      const budget = await Budget.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { spentMinor: req.body.spentMinor } },
        { new: true, runValidators: true }
      );

      if (!budget) {
        return res.status(404).json({ error: 'Budget not found' });
      }

      res.json({
        success: true,
        data: budget,
      });
    } catch (err) {
      console.error('Error updating budget:', err.message);
      res.status(500).json({ error: 'Failed to update budget' });
    }
  }
);

export default router;