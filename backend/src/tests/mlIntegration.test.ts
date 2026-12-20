import axios from 'axios';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { parseHybrid, getMLServiceStatus } from '../controllers/expenseController.js';

const CATEGORIES = [
  'food', 'groceries', 'transport', 'shopping', 'entertainment',
  'health', 'education', 'rent', 'bills', 'utilities', 'travel', 'other',
];

const createMockRes = () => {
  const res: any = {};
  res.json = vi.fn().mockReturnValue(res);
  res.status = vi.fn().mockReturnValue(res);
  return res;
};

describe('Backend-to-ML Integration Contract', () => {
  beforeEach(() => {
    process.env.ML_SERVICE_URL = 'http://ml-service.local:8000';
    delete process.env.GROQ_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports live ML status from /health and matches URL contract', async () => {
    const getSpy = vi.spyOn(axios, 'get').mockResolvedValueOnce({
      data: {
        status: 'healthy',
        model_loaded: true,
        categories: CATEGORIES,
        metadata: { model_type: 'TF-IDF + MultinomialNB', training_samples: 4320 },
      },
    } as any);

    const res = createMockRes();
    await getMLServiceStatus({} as any, res);

    expect(getSpy).toHaveBeenCalledWith('http://ml-service.local:8000/health', { timeout: 2500 });
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          online: true,
          modelLoaded: true,
          categories: CATEGORIES,
        }),
      })
    );
  });

  it('fuses ML /predict probabilities and top-3 categories when Groq is unset', async () => {
    const allProbabilities = Object.fromEntries(CATEGORIES.map((c) => [c, 0.01]));
    allProbabilities.food = 0.91;
    allProbabilities.groceries = 0.06;
    allProbabilities.other = 0.03;

    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { category: 'food', confidence: 0.91, all_probabilities: allProbabilities },
    } as any);

    const parsed = await parseHybrid('Paid 280 for dosa tonight');

    expect(postSpy).toHaveBeenCalledWith(
      'http://ml-service.local:8000/predict',
      { description: 'Paid 280 for dosa tonight' },
      { timeout: 3500 }
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.parser).toBe('ml');
    expect(parsed?.category).toBe('food');
    expect(parsed?.confidence).toBeCloseTo(0.91, 2);
    expect(parsed?.requiresConfirmation).toBe(false);
    expect(parsed?.mlPrediction?.topCategories).toHaveLength(3);
    expect(parsed?.mlPrediction?.topCategories[0].category).toBe('food');
  });

  it('flags requiresConfirmation when ML confidence is below threshold', async () => {
    const allProbabilities = Object.fromEntries(CATEGORIES.map((c) => [c, 0.04]));
    allProbabilities.food = 0.38;

    vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: { category: 'food', confidence: 0.38, all_probabilities: allProbabilities },
    } as any);

    const parsed = await parseHybrid('Paid 100 misc thing');
    expect(parsed).not.toBeNull();
    expect(parsed?.category).toBe('food');
    expect(parsed?.requiresConfirmation).toBe(true);
  });

  it('gracefully degrades to deterministic parser when ML service errors', async () => {
    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Request failed with status code 500'));

    const parsed = await parseHybrid('Spent 420 on uber ride today');
    expect(parsed).not.toBeNull();
    expect(parsed?.parser).toBe('deterministic');
    expect(parsed?.category).toBe('transport');
    expect(parsed?.amount).toBe(420);
  });

  it('reports online: false cleanly when ML service is unreachable', async () => {
    vi.spyOn(axios, 'get').mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = createMockRes();
    await getMLServiceStatus({} as any, res);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ online: false, modelLoaded: false }),
      })
    );
  });
});
