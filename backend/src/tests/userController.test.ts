// Basic test to verify test infrastructure works
import { describe, it, expect, beforeEach } from 'vitest';
import { MongoClient } from 'mongodb';
import { User } from '../models/User.js';

describe('User Model - Test Infrastructure', () => {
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

  it('should create a user with hashed password', async () => {
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      phone: '+1234567890',
    };

    const user = new User(userData);
    await user.save();

    expect(user._id).toBeDefined();
    expect(user.name).toBe('Test User');
    expect(user.email).toBe('test@example.com');
    expect(user.role).toBe('user');
    expect(user.notificationPreferences.whatsapp).toBe(true);
  });

  it('should hash password before saving', async () => {
    const userData = {
      name: 'Test User',
      email: 'test2@example.com',
      password: 'password123',
    };

    const user = new User(userData);
    await user.save();

    // Password should be hashed (not plain text)
    expect(user.password).not.toBe('password123');
    expect(user.password.length).toBeGreaterThan(20);
  });

  it('should match password with bcrypt', async () => {
    const userData = {
      name: 'Test User',
      email: 'test3@example.com',
      password: 'password123',
    };

    const user = new User(userData);
    await user.save();

    const isMatch = await user.matchPassword('password123');
    expect(isMatch).toBe(true);

    const isWrong = await user.matchPassword('wrongpassword');
    expect(isWrong).toBe(false);
  });
});