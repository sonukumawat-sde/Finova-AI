'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/providers/ThemeProvider';
import { formatCurrency, formatDate, getCategoryColor, getCategoryIcon, cn } from '@/lib/utils';
import { Card, Button, Select, SelectTrigger, SelectContent, SelectValue, Input } from '@/components/ui';
import { useNavigate } from 'react-router-dom';
import ExpenseService from '@/services/expense';

export default function Analytics() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [selectedMonth, setSelectedMonth] = useState<string>('current');
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const monthOptions = [
    { value: 'current', label: 'Current Month' },
    { value: 'last-month', label: 'Last Month' },
    { value: 'this-year', label: 'This Year' },
    { value: 'last-year', label: 'Last Year' },
  ];

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const res = await ExpenseService.getExpenses();
        setExpenses(res);
        setLoading(false);
      } catch (err) {
        setError('Failed to load analytics data');
        setLoading(false);
      }
    };

    fetchExpenses();
  }, []);

  const filteredExpenses = expenses.filter((exp: any) => {
    const expDate = new Date(exp.transactionDate);

    if (selectedMonth === 'current') {
      const now = new Date();
      return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
    }

    if (selectedMonth === 'last-month') {
      const now = new Date();
      const lastMonth = now.getMonth() - 1;
      const lastYear = now.getMonth() - 1 < 0 ? now.getFullYear() - 1 : now.getFullYear();
      return expDate.getMonth() === lastMonth && expDate.getFullYear() === lastYear;
    }

    if (selectedMonth === 'this-year') {
      const now = new Date();
      return expDate.getFullYear() === now.getFullYear();
    }

    if (selectedMonth === 'last-year') {
      const now = new Date();
      return expDate.getFullYear() === now.getFullYear() - 1;
    }

    return true;
  });

  const categoryTotals: Record<string, number> = {};
  filteredExpenses.forEach((exp: any) => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amountMinor;
  });

  // Sort by amount descending
  const sortedCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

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
          <button
            onClick={() => navigate('/')}
            className={cn('px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm')}
          >
            Dashboard
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-6 shadow-sm mb-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={cn('bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600')}
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <Input
              placeholder="Search..."
              value={''}
              onChange={() => {}}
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
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Loading analytics...</p>
          </div>
        )}

        {!loading && (
          <div className="space-y-6">
            {/* Total Summary */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-gray-800 dark:bg-gray-700 p-6 shadow-sm">
                <h4 className="text-sm text-gray-500 dark:text-gray-400 mb-2">Total Spent</h4>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(
                    filteredExpenses.reduce((sum: number, exp: any) => sum + exp.amountMinor, 0)
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-gray-800 dark:bg-gray-700 p-6 shadow-sm">
                <h4 className="text-sm text-gray-500 dark:text-gray-400 mb-2">Avg/Month</h4>
                <p className="text-2xl font-medium text-gray-300">
                  ₹{(
                    (filteredExpenses.reduce((sum: number, exp: any) => sum + exp.amountMinor, 0) / Math.max(1, filteredExpenses.length)) / 100
                  ).toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl bg-gray-800 dark:bg-gray-700 p-6 shadow-sm">
                <h4 className="text-sm text-gray-500 dark:text-gray-400 mb-2">Transactions</h4>
                <p className="text-xl font-medium text-gray-300">
                  {filteredExpenses.length}
                </p>
              </div>
            </div>

            {/* Category Breakdown Chart */}
            <div className="grid max-w-2xl mx-auto grid-cols-1 gap-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Spending by Category</h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {sortedCategories.map(([category, amountMinor]) => {
                  const percentage = (
                    (amountMinor / filteredExpenses.reduce((sum: number, exp: any) => sum + exp.amountMinor, 0)) * 100
                  ).toFixed(1);
                  const colorClass = getCategoryColor(category);
                  const Icon = getCategoryIcon(category);
                  return (
                    <div key={category} className="flex items-center justify-between">
                      <span className={cn('text-gray-300 dark:text-gray-500', colorClass)}>{category}</span>
                      <span className="text-sm font-medium">{formatCurrency(amountMinor)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Monthly Trend */}
            <div className="grid max-w-2xl mx-auto grid-cols-1 gap-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Monthly Trend</h3>
              <div className="space-y-2">
                <div>
                  <span className="text-gray-400 dark:text-gray-500">Current Month</span>
                  <div className="w-full bg-gray-700 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="h-full rounded-tl-md rounded-tr-md bg-gradient-to-r from-emerald-500 to-sky-500"
                      style={{ width: '65%' }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">₹{formatCurrency(
                    filteredExpenses.filter((e: any) => new Date(e.transactionDate).getMonth() === new Date().getMonth()).reduce((s: number, e: any) => s + e.amountMinor, 0)
                  )}</span>
                </div>
                <div>
                  <span className="text-gray-400 dark:text-gray-500">Last Month</span>
                  <div className="w-full bg-gray-700 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="h-full rounded-tl-md rounded-tr-md bg-gradient-to-r from-emerald-300 to-sky-300"
                      style={{ width: '45%' }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">₹{formatCurrency(125000)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>)
      </main>
    </div>
  );
}

export default Analytics;

import Analytics from '@/pages/Analytics';