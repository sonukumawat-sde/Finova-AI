import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import RefreshToken from '../models/RefreshToken.js';
import { hashToken } from '../utils/generateToken.js';
import { parseExpenseDeterministic } from '../controllers/expenseController.js';

describe('Hardened Parser & Financial Models', () => {
  it('rejects negative amounts instead of converting them to positive', () => {
    expect(parseExpenseDeterministic('Spent -500 on lunch')).toBeNull();
    expect(parseExpenseDeterministic('refund -200 food')).toBeNull();
  });

  it('uses word boundaries to avoid substring category collisions', () => {
    const upgrade = parseExpenseDeterministic('Paid 500 for cloud upgrade');
    expect(upgrade?.category).not.toBe('rent');

    const business = parseExpenseDeterministic('Spent 1200 on business seminar');
    expect(business?.category).not.toBe('transport');
  });

  it('supports Hinglish verbs, merchants, and multiple currencies', () => {
    const chai = parseExpenseDeterministic('Aaj chai par 20 rupaye kharch kiye');
    expect(chai?.amount).toBe(20);
    expect(chai?.category).toBe('food');
    expect(chai?.currency).toBe('INR');

    const sabzi = parseExpenseDeterministic('Kal sabzi aur doodh par 350 kharch hue');
    expect(sabzi?.amount).toBe(350);
    expect(sabzi?.category).toBe('groceries');

    const euro = parseExpenseDeterministic('Paid 50 eur for hotel');
    expect(euro?.currency).toBe('EUR');
    expect(euro?.category).toBe('travel');

    const gbp = parseExpenseDeterministic('Spent £25.50 on coffee');
    expect(gbp?.currency).toBe('GBP');
    expect(gbp?.amount).toBe(25.5);

    const coffees = parseExpenseDeterministic('2 coffees for 150');
    expect(coffees?.amount).toBe(150);
    expect(coffees?.category).toBe('food');

    const iso = parseExpenseDeterministic('2026-04-01 lunch 220');
    expect(iso?.amount).toBe(220);
    expect(iso?.date).toBe('2026-04-01');
  });

  it('handles regression edge cases: burgers 2, spent 2 coffees, (-500), Sector -15, bought medicine, defaultCurrency', () => {
    const burgers = parseExpenseDeterministic('burgers 2 for 300');
    expect(burgers?.amount).toBe(300);
    expect(burgers?.category).toBe('food');

    const spentCoffees = parseExpenseDeterministic('spent 2 coffees for 150');
    expect(spentCoffees?.amount).toBe(150);
    expect(spentCoffees?.category).toBe('food');

    expect(parseExpenseDeterministic('Spent (-500) on lunch')).toBeNull();

    const sectorLunch = parseExpenseDeterministic('Sector -15 lunch 200');
    expect(sectorLunch?.amount).toBe(200);
    expect(sectorLunch?.category).toBe('food');

    const medicine = parseExpenseDeterministic('bought medicine 200');
    expect(medicine?.amount).toBe(200);
    expect(medicine?.category).toBe('health');

    const usdDefault = parseExpenseDeterministic('Lunch 25', 'USD');
    expect(usdDefault?.amount).toBe(25);
    expect(usdDefault?.currency).toBe('USD');
  });

  it('enforces positive integer minor units on Expense and Budget models', () => {
    const zeroExpense = new Expense({
      userId: new mongoose.Types.ObjectId(),
      amountMinor: 0,
      currency: 'INR',
      category: 'food',
      transactionDate: new Date(),
    });
    expect(zeroExpense.validateSync()?.errors.amountMinor).toBeDefined();

    const floatExpense = new Expense({
      userId: new mongoose.Types.ObjectId(),
      amountMinor: 100.5,
      currency: 'INR',
      category: 'food',
      transactionDate: new Date(),
    });
    expect(floatExpense.validateSync()?.errors.amountMinor).toBeDefined();

    const validBudget = new Budget({
      userId: new mongoose.Types.ObjectId(),
      amountMinor: 2500000,
      currency: 'INR',
      month: 12,
      year: 2026,
    });
    expect(validBudget.validateSync()).toBeUndefined();
  });

  it('hashes refresh tokens deterministically with SHA-256', () => {
    const h1 = hashToken('sample-refresh-token');
    const h2 = hashToken('sample-refresh-token');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe('sample-refresh-token');

    const rt = new RefreshToken({
      userId: new mongoose.Types.ObjectId(),
      tokenHash: h1,
      expiresAt: new Date(Date.now() + 60_000),
    });
    expect(rt.validateSync()).toBeUndefined();
  });
});
