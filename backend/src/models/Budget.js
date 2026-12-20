import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountMinor: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [0, 'Budget amount cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Budget amount must be an integer in minor units',
      },
    },
    currency: {
      type: String,
      required: true,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR', 'GBP', 'AED'],
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

budgetSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });

budgetSchema.virtual('amount').get(function () {
  return this.amountMinor / 100;
});

budgetSchema.statics.upsertBudget = async function (
  userId,
  month,
  year,
  amountMinor,
  currency = 'INR'
) {
  return this.findOneAndUpdate(
    { userId, month, year },
    { $set: { amountMinor: Math.round(amountMinor), currency } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
};

/**
 * Compute live budget status using MongoDB aggregation.
 * Scopes expenses to the budget's currency so currencies are never summed together.
 * Returns uncapped utilization % and alertLevel ('none' | 'normal' | 'warning' | 'exceeded').
 */
budgetSchema.statics.getBudgetStatus = async function (
  userId,
  month,
  year,
  fallbackCurrency = 'INR'
) {
  const Expense = mongoose.model('Expense');
  const budget = await this.findOne({ userId, month, year });

  const targetCurrency = budget?.currency || fallbackCurrency || 'INR';
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const endOfMonth = new Date(Date.UTC(year, month, 1));

  const userObjectId =
    userId instanceof mongoose.Types.ObjectId
      ? userId
      : new mongoose.Types.ObjectId(String(userId));

  const [agg] = await Expense.aggregate([
    {
      $match: {
        userId: userObjectId,
        currency: targetCurrency,
        transactionDate: { $gte: startOfMonth, $lt: endOfMonth },
      },
    },
    {
      $group: {
        _id: null,
        spentMinor: { $sum: '$amountMinor' },
        count: { $sum: 1 },
      },
    },
  ]);

  const spentMinor = agg?.spentMinor || 0;

  if (!budget) {
    return {
      hasBudget: false,
      month,
      year,
      amountMinor: 0,
      amount: 0,
      spentMinor,
      spent: spentMinor / 100,
      remainingMinor: -spentMinor,
      remaining: -spentMinor / 100,
      utilization: 0,
      alertLevel: 'none',
      currency: targetCurrency,
    };
  }

  const remainingMinor = budget.amountMinor - spentMinor;
  const utilization =
    budget.amountMinor > 0
      ? Number(((spentMinor / budget.amountMinor) * 100).toFixed(2))
      : spentMinor > 0
        ? 100
        : 0;

  let alertLevel = 'normal';
  if (budget.amountMinor > 0 && spentMinor > budget.amountMinor) {
    alertLevel = 'exceeded';
  } else if (budget.amountMinor > 0 && utilization >= 80) {
    alertLevel = 'warning';
  } else if (budget.amountMinor === 0 && spentMinor > 0) {
    alertLevel = 'exceeded';
  }

  return {
    _id: budget._id,
    hasBudget: true,
    month,
    year,
    amountMinor: budget.amountMinor,
    amount: budget.amountMinor / 100,
    spentMinor,
    spent: spentMinor / 100,
    remainingMinor,
    remaining: remainingMinor / 100,
    utilization,
    alertLevel,
    currency: targetCurrency,
  };
};

const Budget = mongoose.model('Budget', budgetSchema);

export default Budget;
