'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/providers/ThemeProvider';
import { formatCurrency, formatDate, getCategoryColor, cn } from '@/lib/utils';
import { Card, Input, Button, Select, SelectTrigger, SelectContent, SelectValue } from '@/components/ui';
import { useNavigate } from 'react-router-dom';
import ExpenseService from '@/services/expense';

export default function BudgetPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [monthlyBudget, setMonthlyBudget] = useState<number>(500000); // ₹5L default
  const [spentThisMonth, setSpentThisMonth] = useState<number>(250000);
  const [categories, setCategories] = useState<Record<string, number>>({});

  const [editBudget, setEditBudget] = useState<number>(500000);
  const [showEditModal, setShowEditModal] = useState(false);

  // Fetch expenses and calculate spent
  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const res = await ExpenseService.getExpenses();
      return res;
    },
  });

  // Calculate spent from expenses
  useEffect(() => {
    if (expenses.length === 0) {
      setSpentThisMonth(0);
      return;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let totalSpent = 0;
    const categoryTotals: Record<string, number> = {};

    expenses.forEach((exp: any) => {
      const expDate = new Date(exp.transactionDate);
      if (expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear) {
        totalSpent += exp.amountMinor;
        const category = exp.category;
        categoryTotals[category] = (categoryTotals[category] || 0) + exp.amountMinor;
      }
    });

    setSpentThisMonth(totalSpent / 100);
    setCategories(categoryTotals);
  }, [expenses]);

  const handleBudgetChange = (e: any) => {
    setEditBudget(e.target.value);
  };

  const handleSaveBudget = async () => {
    try {
      await ExpenseService.updateBudget(editBudget * 100);
      setMonthlyBudget(editBudget);
      setShowEditModal(false);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
    } catch (err) {
      alert('Failed to update budget');
    }
  };

  const remaining = Math.max(0, monthlyBudget - spentThisMonth);
  const utilization = monthlyBudget > 0 ? (spentThisMonth / monthlyBudget) * 100 : 0;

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
        <div className="grid max-w-3xl mx-auto grid-cols-1 gap-6 md:grid-cols-2">
          {/* Budget Card */}
          <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-8 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">Monthly Budget</h3>

            <Input
              type="number"
              placeholder="₹5,00,000"
              value={editBudget}
              onChange={handleBudgetChange}
              className={cn(
                'w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-lg text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors',
                isDark && 'dark:border-gray-600 dark:text-gray-100',
              )}
            />

            <div className="mt-6 flex items-center justify-between">
              <span className="text-gray-500 dark:text-gray-400 text-sm">₹{monthlyBudget.toLocaleString()}</span>
              <Button
                onClick={() => setShowEditModal(true)}
                className={cn('px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm')}
              >
                Edit Budget
              </Button>
            </div>

            {/* Progress Bar */}
            <div className="mt-6 h-8 rounded-full bg-gray-800 dark:bg-gray-700 overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-tl-md rounded-tr-md bg-gradient-to-r',
                  utilization > 80 ? 'from-red-500' : utilization > 50 ? 'from-yellow-500' : 'from-green-500',
                  utilization > 80 ? 'to-red-600' : utilization > 50 ? 'to-yellow-600' : 'to-green-600',
                  isDark && 'dark:opacity-90',
                  isDark && 'dark:scale-100',
                )}
                style={{ width: `${utilization}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>Spent: ₹{spentThisMonth.toLocaleString()}</span>
              <span>Remaining: ₹{remaining.toLocaleString()}</span>
            </div>
          </div>

          {/* Category Breakdown Chart placeholder */}
          <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-8 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">Category Breakdown</h3>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {Object.entries(categories).slice(0, 5).map(([category, amount]) => {
                const percentage = monthlyBudget > 0 ? (amount / monthlyBudget) * 100 : 0;
                const colorClass = getCategoryColor(category);
                return (
                  <div key={category} className="flex items-center justify-between">
                    <span className="text-gray-400 dark:text-gray-500">{category}</span>
                    <span className="font-medium">{amount.toLocaleString()}</span>
                  </div>
                );
              })}
              {Object.keys(categories).length > 5 && (
                <div>
                  <span className="text-gray-400 dark:text-gray-500 text-sm">+{(Object.keys(categories).length - 5)} more categories</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default BudgetPage;

import BudgetPage from '@/pages/Budget';