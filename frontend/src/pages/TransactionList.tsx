'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/providers/ThemeProvider';
import { formatCurrency, formatDate, getCategoryColor, getCategoryIcon, cn } from '@/lib/utils';
import { Card, Button, Input, Select, SelectTrigger, SelectContent, SelectValue, RadioGroup, RadioGroupItem, RadioGroupLabel } from '@/components/ui';
import { useNavigate } from 'react-router-dom';
import ExpenseService from '@/services/expense';

export default function TransactionList() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterDate, setFilterDate] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const navigate = useNavigate();

  const handleDelete = async (id: string) => {
    try {
      await ExpenseService.deleteExpense(id);
      setExpenses(prev => prev.filter(exp => exp.id !== id));
    } catch (err) {
      setError('Failed to delete expense');
    }
  };

  const handleEdit = (expense: any) => {
    navigate(`/transactions/${expense.id}/edit`);
  };

  const categoryOptions = [
    'All',
    'Food & Dining',
    'Transport',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Travel',
    'Other',
  ];

  const dateOptions = [
    'All',
    'This Month',
    'Last Month',
    'This Year',
  ];

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const data = await ExpenseService.getExpenses();
        setExpenses(data);
      } catch (err) {
        setError('Failed to load expenses');
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, []);

  const filteredExpenses = expenses.filter((expense: any) => {
    // Category filter
    if (filterCategory !== 'All' && expense.category !== filterCategory) {
      return false;
    }

    // Date filter
    const expenseDate = new Date(expense.transactionDate);
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    let dateMatch = true;
    if (filterDate === 'This Month') {
      dateMatch = expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear();
    } else if (filterDate === 'Last Month') {
      const lastMonth = month - 1 === 0 ? 12 : month - 1;
      const lastYear = month - 1 === 0 ? year - 1 : year;
      dateMatch = expenseDate.getMonth() === lastMonth - 1 && expenseDate.getFullYear() === lastYear;
    } else if (filterDate === 'This Year') {
      dateMatch = expenseDate.getFullYear() === year;
    }

    if (!dateMatch) return false;

    // Search filter
    if (searchQuery && !expense.description.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-gray-900 dark:bg-gray-900 antialiased">
      <nav className="border-b border-gray-700 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Finova AI</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className={cn('px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm')}
            >
              Dashboard
            </button>
            <button
              onClick={() => navigate('/transactions/new')}
              className={cn('px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-medium')}
            >
              Add Expense
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-6 shadow-sm mb-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
            <select
              onChange={(e) => setFilterCategory(e.target.value)}
              className={cn('bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600')}
              defaultValue="All"
            >
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <select
              onChange={(e) => setFilterDate(e.target.value)}
              className={cn('bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600')}
              defaultValue="All"
            >
              {dateOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <Input
              placeholder="Search expenses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn('bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600')}
            />
          </div>
        </div>

        {loading && (
          <div className="rounded-xl bg-gray-800 dark:bg-gray-700 p-8 text-center">
            <svg className="mx-auto mb-4 h-8 w-8 text-gray-400 animate-spin" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Loading expenses...</p>
          </div>
        )}

        {!loading && filteredExpenses.length === 0 && !error && (
          <div className="rounded-xl bg-gray-800 dark:bg-gray-700 p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">No expenses found</p>
            <p className="mt-2 text-sm">Add your first expense to get started</p>
          </div>
        )}

        {filteredExpenses.length > 0 && (
          <div className="overflow-x-auto rounded-lg bg-gray-900 dark:bg-gray-800 shadow-sm">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700 dark:border-gray-600">
                  <th className="p-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Category</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Description</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Amount</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense: any) => (
                  <tr key={expense.id} className="border-b border-gray-700 dark:border-gray-600 hover:bg-gray-900 dark:hover:bg-gray-800">
                    <td className="p-3 text-sm text-gray-900 dark:text-gray-100">
                      {formatDate(expense.transactionDate, { month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-3 text-sm">
                      <span className={cn(
                        'px-2 py-1 rounded text-xs font-medium',
                        getCategoryColor(expense.category),
                      )}>
                        {expense.category}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-gray-900 dark:text-gray-100">
                      {expense.description}
                    </td>
                    <td className="p-3 text-sm">
                      <span className={cn('text-primary font-medium')}>
                        {formatCurrency(expense.amountMinor)}
                      </span>
                    </td>
                    <td className="p-3 text-sm">
                      <Button
                        size="icon"
                        onClick={() => handleEdit(expense)}
                        className={cn('p-1.5 rounded-lg hover:bg-primary/10 transition-colors')}
                        aria-label="Edit expense"
                      >
                        <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9 9 0 105.95 6.95M15 3.055a9 9 0 10-5.95 12.45M15 12a3 3 0 01-3 3H9a3 3 0 003-3 3 3 0 013 3z" />
                        </svg>
                      </Button>
                      <Button
                        size="icon"
                        onClick={() => handleDelete(expense.id)}
                        className={cn('p-1.5 rounded-lg hover:bg-red-500/10 transition-colors')}
                        aria-label="Delete expense"
                      >
                        <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3.586m7 4.586a3 3 0 11-5.656-5.656M15 7a3 3 0 013 3h4a3 3 0 003-3v-3.586" />
                        </svg>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

export default TransactionList;

import TransactionList from '@/pages/TransactionList';