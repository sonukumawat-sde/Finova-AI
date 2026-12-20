import { describe, it, expect, vi, beforeEach } from 'vitest';
import { verifyTwilioSignature, computeTwilioSignature } from '../middlewares/twilioMiddleware.js';

const createMockRes = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('Twilio Signature Middleware', () => {
  const authToken = 'test-twilio-auth-token';

  beforeEach(() => {
    process.env.TWILIO_AUTH_TOKEN = authToken;
    delete process.env.TWILIO_WEBHOOK_BASE_URL;
  });

  it('returns 403 when X-Twilio-Signature header is missing', () => {
    const req: any = {
      headers: {},
      protocol: 'http',
      originalUrl: '/api/v1/whatsapp/webhook',
      get: () => 'localhost:5000',
      body: {},
      ip: '127.0.0.1',
    };
    const res = createMockRes();
    const next = vi.fn();

    verifyTwilioSignature(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a valid Twilio HMAC-SHA1 signature', () => {
    const url = 'http://localhost:5000/api/v1/whatsapp/webhook';
    const body = { Body: 'Rs 200 lunch', From: 'whatsapp:+919876543210' };
    const sig = computeTwilioSignature(authToken, url, body);

    const req: any = {
      headers: { 'x-twilio-signature': sig },
      protocol: 'http',
      originalUrl: '/api/v1/whatsapp/webhook',
      get: () => 'localhost:5000',
      body,
      ip: '127.0.0.1',
    };
    const res = createMockRes();
    const next = vi.fn();

    verifyTwilioSignature(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('rejects a tampered Twilio signature', () => {
    const req: any = {
      headers: { 'x-twilio-signature': 'invalid-signature==' },
      protocol: 'http',
      originalUrl: '/api/v1/whatsapp/webhook',
      get: () => 'localhost:5000',
      body: { Body: 'Rs 200 lunch' },
      ip: '127.0.0.1',
    };
    const res = createMockRes();
    const next = vi.fn();

    verifyTwilioSignature(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
