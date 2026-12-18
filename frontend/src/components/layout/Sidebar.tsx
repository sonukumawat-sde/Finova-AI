'use client';

import { useTheme } from '@/providers/ThemeProvider';
import { cn } from '@/lib/utils';
import { Moon, Sun, Sparkles, LayoutDashboard, Receipt, Wallet, BarChart3, Settings, Sparkles as SparklesIcon } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export default function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/transactions', label: 'Transactions', icon: Receipt },
    { path: '/parse', label: 'AI Parser', icon: SparklesIcon },
    { path: '/budget', label: 'Budget', icon: Wallet },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-gray-900 via-gray-800/90 to-gray-700 border-r border-gray-700 shadow-2xl p-6 transform transition-transform md:translate-x-0 rtl:rtl:translate-x--[300px] rtl:transform rtl:md:translate-x-0 z-50">
      <div className="flex items-center justify-between mb-8">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center">
          <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Finova AI</h2>
      </div>

      <nav className="space-y-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => window.location.href = item.path}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
                'hover:bg-gray-800 dark:hover:bg-gray-700',
                isActive
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-300 dark:text-gray-400',
                isDark && 'dark:border',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-6 border-t border-gray-700 dark:border-gray-600">
        <button
          onClick={() => toggleTheme()}
          className={cn(
            'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
            'hover:bg-gray-800 dark:hover:bg-gray-700',
            'text-gray-300 dark:text-gray-400',
            isDark && 'group-data-[state=selected]:bg-gray-900 group-data-[state=selected]:text-white',
          )}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>
    </div>
  );
}