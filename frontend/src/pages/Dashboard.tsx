'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/providers/ThemeProvider';
import { formatCurrency, formatDate, getCategoryColor, getCategoryIcon, cn } from '@/lib/utils';
import { Card, Button } from '@/components/ui';
import { useNavigate } from 'react-router-dom';
import ExpenseService from '@/services/expense';

const SummaryCard = ({
  title,
  amount,
  change,
  icon: Icon,
  className,
}: {
  title: string;
  amount: number;
  change: number;
  icon: React.ComponentType;
  className?: string;
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const bgColor = isDark
    ? 'bg-gradient-to-br from-gray-900 to-gray-800 via-gray-800/50'
    : 'bg-gradient-to-br from-white to-gray-50';
  const textColor = isDark ? 'text-gray-100' : 'text-gray-900';
  const borderColor = isDark ? 'border-gray-700' : 'border-gray-200';

  const changeColor = change >= 0 ? 'text-green-400' : 'text-red-400';
  const changeIcon = change >= 0 ? 'TrendingUp' : 'TrendingDown';

  return (
    <Card
      className={cn(
        'p-5',
        bgColor,
        borderColor,
        rounded-xl,
        shadow-sm,
        border-t-4,
        { [borderColor]: true },
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className={cn(textColor, text-sm, mb-1)}>{title}</h3>
          <p className={cn(textColor, text-sm, opacity-80)}>This month</p>
        </div>
        <div className="flex items-center gap-2">
          <Icon
            className={cn('h-5 w-5', change >= 0 ? 'text-green-400' : 'text-red-400')}
          />
          <span className={cn(changeColor, text-sm, font-medium)}>
            {change > 0 ? `+${change}` : change}
          </span>
        </div>
      </div>
    </Card>
  );
};

export default function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const bgGradient = isDark
    ? 'from-gray-900 via-gray-800/50 to-gray-700'
    : 'from-white to-gray-50';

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
            onClick={() => window.location.href = '/settings'}
            className={cn('px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors')}
          >
            Settings
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Total Spent Card */}
          <SummaryCard
            title="Total Spent"
            amount={0}
            change={0}
            icon={TrendingDown}
            className="border-t-4 border-green-500"
          />
          {/* Remaining Budget Card */}
          <SummaryCard
            title="Remaining Budget"
            amount={50000}
            change={-25000}
            icon={TrendingUp}
            className="border-t-4 border-blue-500"
          />
          {/* Category Breakdown Card */}
          <SummaryCard
            title="Category Breakdown"
            amount={0}
            change={0}
            icon={Grid}
            className="border-t-4 border-purple-500"
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Recent Transactions */}
          <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Recent Transactions</h3>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-800 dark:bg-gray-700">
                <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0">
                  <svg className="h-5 w-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-gray-100 font-medium">Coffee Shop</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nov 20, 2024</p>
                </div>
                <span className="text-green-400 font-medium">₹120</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-800 dark:bg-gray-700">
                <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0">
                  <svg className="h-5 w-5 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-gray-100 font-medium">Metro Ticket</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nov 19, 2024</p>
                </div>
                <span className="text-green-400 font-medium">₹45</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-800 dark:bg-gray-700">
                <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0">
                  <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-gray-100 font-medium">Online Purchase</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Nov 18, 2024</p>
                </div>
                <span className="text-red-400 font-medium">₹2,350</span>
              </div>
            </div>
          </div>

          {/* Upcoming Bills */}
          <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Upcoming Bills</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800 dark:bg-gray-700">
                <span className="text-gray-900 dark:text-gray-100 font-medium">Rent</span>
                <span className="text-green-400 font-medium">Due Nov 30</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800 dark:bg-gray-700">
                <span className="text-gray-900 dark:text-gray-100 font-medium">Internet</span>
                <span className="text-green-400 font-medium">Due Dec 5</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;

import Dashboard from '@/pages/Dashboard';