const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amountMinor: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    required: true,
    enum: ['INR', 'USD', 'EUR', 'GBP', 'AED'],
    default: 'INR'
  },
  category: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    enum: [
      'food',
      'groceries',
      'transport',
      'shopping',
      'entertainment',
      'health',
      'education',
      'rent',
      'bills',
      'utilities',
      'travel',
      'other'
    ]
  },
  note: {
    type: String,
    default: '',
    trim: true,
    maxlength: [200, 'Note cannot exceed 200 characters']
  },
  transactionDate: {
    type: Date,
    required: true,
    index: true
  },
  source: {
    type: String,
    enum: ['web', 'whatsapp'],
    default: 'web'
  },
  externalMessageId: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  }
}, {
  timestamps: true
});

// Compound index for user + date queries
expenseSchema.index({ userId: 1, transactionDate: -1 });

// Virtual for amount in major units
expenseSchema.virtual('amount').get(function () {
  // Convert minor units to major units
  if (this.currency === 'INR') return this.amountMinor / 100;
  return this.amountMinor / 100;
});

// Static method to find expenses by date range
expenseSchema.statics.findByDateRange = function (userId, startDate, endDate) {
  return this.find({
    userId,
    transactionDate: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ transactionDate: -1 });
};

// Static method to get category breakdown
expenseSchema.statics.getCategoryBreakdown = function (userId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        userId,
        transactionDate: {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $group: {
        _id: '$category',
        totalAmount: { $sum: '$amountMinor' },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalAmount: -1 } }
  ]);
};

const Expense = mongoose.model('Expense', expenseSchema);

module.exports = Expense;