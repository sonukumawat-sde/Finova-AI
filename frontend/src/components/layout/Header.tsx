'use client';

import { useTheme } from '@/providers/ThemeProvider';
import { cn } from '@/lib/utils';
import { Sun, Moon, Menu, X } from 'lucide-react';

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <header className="border-b border-gray-700 dark:border-gray-700 bg-gray-900 dark:bg-gray-800 fixed top-0 left-0 right-0 z-40">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center">
            <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16l-4-4 4-4m0 0l6 6-6 6M13 10l6 6-6 6" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Finova AI</h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="menu-button"
            aria-label="Open menu"
            className={cn(
              'p-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-700 transition-colors',
              isDark && 'dark:bg-gray-700',
            )}
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            onClick={() => toggleTheme()}
            className={cn('p-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-700 transition-colors', isDark && 'dark:bg-gray-700')}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}