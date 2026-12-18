'use client';

import { useEffect, useState } from 'react';
import { useTheme } from '@/providers/ThemeProvider';
import { Card, Input, Select, SelectTrigger, SelectContent, SelectValue, Button } from '@/components/ui';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');

  useEffect(() => {
    // Fetch user profile
    const storedName = localStorage.getItem('userName');
    const storedEmail = localStorage.getItem('userEmail');
    if (storedName) setName(storedName);
    if (storedEmail) setEmail(storedEmail);
  }, []);

  const handleSave = async () => {
    try {
      localStorage.setItem('userName', name);
      localStorage.setItem('userEmail', email);
      alert('Profile saved successfully!');
    } catch (err) {
      alert('Failed to save profile');
    }
  };

  const [phone, setPhone] = useState<string>('');

  useEffect(() => {
    // Fetch user profile
    const storedName = localStorage.getItem('userName');
    const storedEmail = localStorage.getItem('userEmail');
    const storedPhone = localStorage.getItem('userPhone');
    if (storedName) setName(storedName);
    if (storedEmail) setEmail(storedEmail);
    if (storedPhone) setPhone(storedPhone);
  }, []);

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
        <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-8 shadow-sm mb-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">Profile Settings</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                Email
              </label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
                readOnly
              />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-400 dark:text-gray-500 cursor-pointer">
              <input
                type="checkbox"
                checked={theme === 'dark'}
                onChange={() => toggleTheme()}
                className="rounded border-gray-600 dark:border-gray-500 w-5 h-5 focus:ring-primary"
              />
              <span>Dark Mode</span>
            </label>
          </div>

          <div className="mt-8 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                WhatsApp Phone Number
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
                disabled={!user?._id}
              />
              <small className="text-xs text-gray-500 dark:text-gray-400">
                Link your WhatsApp number to receive expense tracking alerts
              </small>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-2">
                WhatsApp Notifications
              </label>
              <Input
                type="checkbox"
                checked={user?.notificationPreferences?.whatsapp ?? true}
                onChange={(e) => {
                  // TODO: Update user notification preferences via API
                  // await updateNotificationPreferences(e.target.checked);
                  setName(prev => {
                    // State update placeholder
                    return prev;
                  });
                }}
                className={cn('rounded border-gray-600 dark:border-gray-500 w-5 h-5 focus:ring-primary', isDark && 'dark:border-gray-500')}
              />
              <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                Enable WhatsApp expense tracking notifications
              </span>
            </div>
          </div>

          <div className="mt-8 text-right">
            <Button
              onClick={handleLogout}
              className={cn('w-full px-6 py-3 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors text-sm font-medium')}
            >
              Log Out
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Settings;

import Settings from '@/pages/Settings';