import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountMinor: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be greater than zero'],
      validate: {
        validator: Number.isInteger,
        message: 'Amount must be an integer in minor units',
      },
    },
    currency: {
      type: String,
      required: true,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR', 'GBP', 'AED'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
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
        'other',
      ],
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Note cannot exceed 200 characters'],
    },
    transactionDate: {
      type: Date,
      required: [true, 'Transaction date is required'],
      index: true,
    },
    source: {
      type: String,
      enum: ['web', 'whatsapp'],
      default: 'web',
    },
    externalMessageId: {
      type: String,
      sparse: true,
      unique: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for user history & WhatsApp undo/update queries
expenseSchema.index({ userId: 1, transactionDate: -1 });
expenseSchema.index({ userId: 1, source: 1, createdAt: -1 });

expenseSchema.virtual('amount').get(function () {
  return this.amountMinor / 100;
});

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
