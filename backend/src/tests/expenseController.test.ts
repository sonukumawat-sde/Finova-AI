import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import { parseExpenseDeterministic } from '../controllers/expenseController.js';

describe('Expense Model & Parser', () => {
  it('validates a valid expense document with minor units', () => {
    const expense = new Expense({
      userId: new mongoose.Types.ObjectId(),
      amountMinor: 50000,
      currency: 'INR',
      category: 'food',
      note: 'Lunch at restaurant',
      transactionDate: new Date(),
      source: 'web',
    });

    const validationError = expense.validateSync();
    expect(validationError).toBeUndefined();
    expect(expense.amountMinor).toBe(50000);
    expect(expense.amount).toBe(500);
    expect(expense.category).toBe('food');
  });

  it('rejects invalid expense category', () => {
    const expense = new Expense({
      userId: new mongoose.Types.ObjectId(),
      amountMinor: 25000,
      currency: 'INR',
      category: 'invalid_category',
      note: 'Test',
      transactionDate: new Date(),
      source: 'web',
    });

    const validationError = expense.validateSync();
    expect(validationError).toBeDefined();
    expect(validationError?.errors.category).toBeDefined();
  });

  it('parses natural language expense messages deterministically', () => {
    const lunch = parseExpenseDeterministic('Spent 250 on lunch at cafe today');
    expect(lunch).not.toBeNull();
    expect(lunch?.amount).toBe(250);
    expect(lunch?.category).toBe('food');

    const uber = parseExpenseDeterministic('Paid Rs 420.50 for Uber yesterday');
    expect(uber).not.toBeNull();
    expect(uber?.amount).toBe(420.5);
    expect(uber?.category).toBe('transport');

    const noAmount = parseExpenseDeterministic('bought coffee without price');
    expect(noAmount).toBeNull();
  });
});
