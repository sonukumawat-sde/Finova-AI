import api from '@/services/api';

export interface ExpenseFormValues {
  description: string;
  amount: string;
  category: string;
  date: string;
  note?: string;
}

export interface ParsedExpense {
  amount: number;
  category: string;
  date: string;
  note: string;
  requiresConfirmation: boolean;
}

export interface Expense {
  id: string;
  description: string;
  amountMinor: number;
  currency: string;
  category: string;
  note?: string;
  transactionDate: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpensesQuery {
  page?: number;
  limit?: number;
  category?: string;
  source?: string;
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

export class ExpenseService {
  static async getExpenses(query?: ExpensesQuery): Promise<ExpensesResponse> {
    const params = new URLSearchParams();

    if (query) {
      if (query.page) params.append('page', String(query.page));
      if (query.limit) params.append('limit', String(query.limit));
      if (query.category) params.append('category', query.category);
      if (query.source) params.append('source', query.source);
      if (query.startDate) params.append('startDate', query.startDate);
      if (query.endDate) params.append('endDate', query.endDate);
    }

    const response = await api.get(`/expenses?${params.toString()}`);
    return response.data;
  }

  static async getExpense(id: string): Promise<Expense | null> {
    const response = await api.get(`/expenses/${id}`);
    return response.data.data;
  }

  static async createExpense(expense: ExpenseFormValues): Promise<Expense> {
    const response = await api.post('/expenses', {
      description: expense.description,
      amount: parseFloat(expense.amount),
      currency: 'INR',
      category: expense.category,
      note: expense.note,
      transactionDate: expense.date,
      source: 'web',
    });
    return response.data.data;
  }

  static async updateExpense(expense: {
    id: string;
    description: string;
    amount: string;
    category: string;
    date: string;
    note?: string;
  }): Promise<Expense> {
    const response = await api.patch(`/expenses/${expense.id}`, {
      description: expense.description,
      amount: parseFloat(expense.amount),
      category: expense.category,
      note: expense.note,
      transactionDate: expense.date,
    });
    return response.data.data;
  }

  static async deleteExpense(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`);
  }

  static async parseExpense(message: string): Promise<ParsedExpense> {
    const response = await api.post('/expenses/parse', { message });
    return response.data.data;
  }
}

export default ExpenseService;