import express from 'express';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// GET /api/v1/analytics - Get expense analytics
router.get(
  '/',
  async (req, res) => {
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
);

// GET /api/v1/analytics/budget-status - Get budget status for current month
router.get(
  '/budget-status',
  async (req, res) => {
    try {
      const now = new Date();
      const month = now.getMonth() + 1; // getMonth is 0-indexed
      const year = now.getFullYear();

      const budgetStatus = await Budget.getBudgetStatus(
        req.user._id,
        month,
        year
      );

      res.json({
        success: true,
        data: budgetStatus,
      });
    } catch (err) {
      console.error('Error fetching budget status:', err.message);
      res.status(500).json({ error: 'Failed to fetch budget status' });
    }
  }
);

export default router;