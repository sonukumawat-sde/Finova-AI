const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amountMinor: {
    type: Number,
    required: [true, 'Budget amount is required'],
    min: [0, 'Budget amount must be positive']
  },
  currency: {
    type: String,
    required: true,
    enum: ['INR', 'USD', 'EUR', 'GBP', 'AED'],
    default: 'INR'
  },
  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },
  year: {
    type: Number,
    required: true
  },
  spentMinor: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Unique constraint: one budget per user per month/year
budgetSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });

// Virtual for amount in major units
budgetSchema.virtual('amount').get(function () {
  if (this.currency === 'INR') return this.amountMinor / 100;
  return this.amountMinor / 100;
});

// Virtual for remaining budget
budgetSchema.virtual('remaining').get(function () {
  return this.amountMinor - this.spentMinor;
});

// Virtual for utilization percentage
budgetSchema.virtual('utilizationPercentage').get(function () {
  if (this.amountMinor === 0) return 0;
  return Math.min((this.spentMinor / this.amountMinor) * 100, 100);
});

// Static method to get or create budget
budgetSchema.statics.getOrCreateBudget = async function (userId, month, year, amountMinor) {
  let budget = await this.findOne({ userId, month, year });

  if (budget) {
    // Update spent amount if needed
    return budget;
  }

  budget = await this.create({
    userId,
    month,
    year,
    amountMinor
  });

  return budget;
};

// Static method to get budget status
budgetSchema.statics.getBudgetStatus = async function (userId, month, year) {
  const budget = await this.findOne({ userId, month, year });

  if (!budget) {
    return {
      hasBudget: false,
      amount: 0,
      spent: 0,
      remaining: 0,
      utilization: 0
    };
  }

  // Calculate spending for the month from expenses
  const Expense = mongoose.model('Expense');
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 1);

  const expenses = await Expense.find({
    userId,
    transactionDate: {
      $gte: startOfMonth,
      $lt: endOfMonth
    }
  });

  const spentMinor = expenses.reduce((sum, exp) => sum + exp.amountMinor, 0);

  return {
    hasBudget: true,
    amount: budget.amountMinor / 100,
    spent: spentMinor / 100,
    remaining: (budget.amountMinor - spentMinor) / 100,
    utilization: Math.min((spentMinor / budget.amountMinor) * 100, 100),
    budgetId: budget._id
  };
};

const Budget = mongoose.model('Budget', budgetSchema);

module.exports = Budget;