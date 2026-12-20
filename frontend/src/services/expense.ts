import api from '@/services/api';

export interface ExpenseFormValues {
  note: string;
  amount: number;
  currency?: string;
  category: string;
  date: string;
}

export interface MLPrediction {
  category: string;
  confidence: number;
  topCategories: Array<{ category: string; probability: number }>;
}

export interface MLServiceStatus {
  online: boolean;
  url: string;
  modelLoaded: boolean;
  categories: string[];
  metadata: {
    model_type?: string;
    training_samples?: number;
    test_accuracy?: number;
  } | null;
}

export interface ParsedExpense {
  amount: number;
  currency?: string;
  category: string;
  date: string;
  note: string;
  requiresConfirmation: boolean;
  parser?: string;
  confidence?: number;
  mlPrediction?: MLPrediction;
}

export interface Expense {
  _id: string;
  id?: string;
  userId: string;
  amountMinor: number;
  amount?: number;
  currency: string;
  category: string;
  note: string;
  transactionDate: string;
  source: 'web' | 'whatsapp';
  createdAt: string;
  updatedAt: string;
}

export interface ExpensesQuery {
  page?: number;
  limit?: number;
  category?: string;
  source?: string;
  sort?: 'newest' | 'oldest' | 'highest' | 'lowest';
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface ExpensesResponse {
  success: boolean;
  data: Expense[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface Budget {
  _id: string;
  userId: string;
  amountMinor: number;
  amount?: number;
  currency: string;
  month: number;
  year: number;
  spentMinor: number;
}

export interface BudgetStatus {
  _id?: string;
  hasBudget: boolean;
  month: number;
  year: number;
  amountMinor: number;
  spentMinor: number;
  remainingMinor: number;
  amount: number;
  spent: number;
  remaining: number;
  utilization: number;
  alertLevel?: 'none' | 'normal' | 'warning' | 'exceeded';
  currency: string;
}

export interface AnalyticsSummary {
  totalExpenses: number;
  totalAmountMinor: number;
  totalAmount: number;
  todayAmountMinor?: number;
  todayAmount?: number;
  currency?: string;
  hasMixedCurrencies?: boolean;
  currencyTotals?: Record<string, { count: number; amountMinor: number; amount: number }>;
  categoryBreakdown: Array<{
    category: string;
    count: number;
    amountMinor: number;
    amount: number;
  }>;
  monthlySummary: Array<{
    month: string;
    count: number;
    amountMinor: number;
    amount: number;
  }>;
}

export class ExpenseService {
  static async getExpenses(query?: ExpensesQuery): Promise<ExpensesResponse> {
    const params = new URLSearchParams();
    if (query) {
      if (query.page) params.append('page', String(query.page));
      if (query.limit) params.append('limit', String(query.limit));
      if (query.category && query.category !== 'all') params.append('category', query.category);
      if (query.source && query.source !== 'all') params.append('source', query.source);
      if (query.sort) params.append('sort', query.sort);
      if (query.search) params.append('search', query.search);
      if (query.startDate) params.append('startDate', query.startDate);
      if (query.endDate) params.append('endDate', query.endDate);
    }

    const qs = params.toString();
    const { data } = await api.get<ExpensesResponse>(qs ? `/expenses?${qs}` : '/expenses');
    return data;
  }

  static async getExpense(id: string): Promise<Expense> {
    const { data } = await api.get<{ success: boolean; data: Expense }>(`/expenses/${id}`);
    return data.data;
  }

  static async createExpense(expense: ExpenseFormValues): Promise<Expense> {
    const { data } = await api.post<{ success: boolean; data: Expense }>('/expenses', {
      amount: expense.amount,
      currency: expense.currency || 'INR',
      category: expense.category.toLowerCase(),
      note: expense.note,
      transactionDate: expense.date,
      source: 'web',
    });
    return data.data;
  }

  static async updateExpense(id: string, expense: Partial<ExpenseFormValues>): Promise<Expense> {
    const payload: Record<string, unknown> = {};
    if (expense.amount !== undefined) payload.amount = expense.amount;
    if (expense.currency) payload.currency = expense.currency;
    if (expense.category) payload.category = expense.category.toLowerCase();
    if (expense.note !== undefined) payload.note = expense.note;
    if (expense.date) payload.transactionDate = expense.date;

    const { data } = await api.patch<{ success: boolean; data: Expense }>(`/expenses/${id}`, payload);
    return data.data;
  }

  static async deleteExpense(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`);
  }

  static async parseExpense(message: string): Promise<ParsedExpense> {
    const { data } = await api.post<{ success: boolean; data: ParsedExpense }>('/expenses/parse', { message });
    return data.data;
  }

  static async getMLStatus(): Promise<MLServiceStatus> {
    const { data } = await api.get<{ success: boolean; data: MLServiceStatus }>('/expenses/ml-status');
    return data.data;
  }

  static async exportCSV(
    query?: Pick<ExpensesQuery, 'category' | 'source' | 'search' | 'startDate' | 'endDate'>
  ): Promise<Blob> {
    const params = new URLSearchParams();
    if (query?.category && query.category !== 'all') params.append('category', query.category);
    if (query?.source && query.source !== 'all') params.append('source', query.source);
    if (query?.search?.trim()) params.append('search', query.search.trim());
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    const qs = params.toString();
    const { data } = await api.get(qs ? `/expenses/export?${qs}` : '/expenses/export', {
      responseType: 'blob',
    });
    return data;
  }

  static async getAnalytics(query?: { startDate?: string; endDate?: string }): Promise<AnalyticsSummary> {
    const params = new URLSearchParams();
    if (query?.startDate) params.append('startDate', query.startDate);
    if (query?.endDate) params.append('endDate', query.endDate);
    const qs = params.toString();
    const { data } = await api.get<{ success: boolean; data: AnalyticsSummary }>(
      qs ? `/analytics?${qs}` : '/analytics'
    );
    return data.data;
  }

  static async getBudgetStatus(month?: number, year?: number): Promise<BudgetStatus> {
    const params = new URLSearchParams();
    if (month) params.append('month', String(month));
    if (year) params.append('year', String(year));
    const qs = params.toString();
    const { data } = await api.get<{ success: boolean; data: BudgetStatus }>(
      qs ? `/budgets/status?${qs}` : '/budgets/status'
    );
    return data.data;
  }

  static async getBudgets(): Promise<Budget[]> {
    const { data } = await api.get<{ success: boolean; data: Budget[] }>('/budgets');
    return data.data;
  }

  static async saveBudget(payload: { month: number; year: number; amountMinor: number; currency?: string }): Promise<Budget> {
    const { data } = await api.post<{ success: boolean; data: Budget }>('/budgets', payload);
    return data.data;
  }

  static async deleteBudget(id: string): Promise<void> {
    await api.delete(`/budgets/${id}`);
  }
}

export default ExpenseService;
