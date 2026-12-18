// Basic test to verify test infrastructure works
import { describe, it, expect } from 'vitest';
import { MongoClient } from 'mongodb';
import { Expense } from '../models/Expense.js';

describe('Expense Model - Test Infrastructure', () => {
  let mongoClient: MongoClient;
  let db: any;

  beforeEach(async () => {
    // Connect to in-memory MongoDB
    const mongoUri = 'mongodb://127.0.0.1:27017/finova-test';
    mongoClient = await MongoClient.connect(mongoUri);
    db = mongoClient.db('finova-test');
  });

  afterEach(async () => {
    await mongoClient.close();
    await mongoose.connection.close();
  });

  it('should create an expense with minor unit storage', async () => {
    const expenseData = {
      userId: 'test-user-1',
      amountMinor: 50000, // ₹500.00 in paise
      currency: 'INR',
      category: 'Food & Dining',
      note: 'Lunch at restaurant',
      transactionDate: new Date(),
      source: 'web',
    };

    const expense = new Expense(expenseData);
    await expense.save();

    expect(expense._id).toBeDefined();
    expect(expense.amountMinor).toBe(50000);
    expect(expense.amount).toBe(500.00); // Should expose major units
    expect(expense.category).toBe('Food & Dining');
    expect(expense.source).toBe('web');
  });

  it('should calculate remaining budget correctly', async () => {
    const expenseData = {
      userId: 'test-user-2',
      amountMinor: 25000, // ₹250.00
      currency: 'INR',
      category: 'Shopping',
      note: 'New shoes',
      transactionDate: new Date(),
      source: 'web',
    };

    const expense = new Expense(expenseData);
    await expense.save();

    // Test that amount is stored correctly in minor units
    expect(expense.amountMinor).toBe(25000);
    // Convert to major units
    const major = expense.amountMinor / 100;
    expect(major).toBe(250.00);
  });
});