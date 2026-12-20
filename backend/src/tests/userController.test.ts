import { describe, it, expect } from 'vitest';
import User from '../models/User.js';

describe('User Model Validation', () => {
  it('validates a valid user document', () => {
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      phone: '+919876543210',
    });

    const error = user.validateSync();
    expect(error).toBeUndefined();
    expect(user.role).toBe('user');
    expect(user.currency).toBe('INR');
    expect(user.notificationPreferences?.whatsapp).toBe(true);
  });

  it('allows user creation without a phone number', () => {
    const user = new User({
      name: 'No Phone User',
      email: 'nophone@example.com',
      password: 'password123',
    });

    const error = user.validateSync();
    expect(error).toBeUndefined();
  });

  it('rejects invalid email and short password', () => {
    const user = new User({
      name: 'Bad User',
      email: 'not-an-email',
      password: '123',
    });

    const error = user.validateSync();
    expect(error).toBeDefined();
    expect(error?.errors.email).toBeDefined();
    expect(error?.errors.password).toBeDefined();
  });
});
