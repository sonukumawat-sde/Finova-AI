'use client';

import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { NaturalLanguageParser } from '@/components/expense/NaturalLanguageParser';
import ExpenseService from '@/services/expense';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function NaturalLanguageParserPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const createExpenseMutation = useMutation({
    mutationFn: async (parsed: { amount: number; category: string; date: string; note: string }) => {
      return ExpenseService.createExpense({
        description: parsed.note,
        amount: String(parsed.amount / 100),
        category: parsed.category,
        date: parsed.date,
        note: parsed.note,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      navigate('/transactions');
    },
  });

  const handleParseSuccess = (parsed: { amount: number; category: string; date: string; note: string; requiresConfirmation: boolean }) => {
    console.log('Parsed expense:', parsed);
  };

  const handleSaveExpense = async (parsed: { amount: number; category: string; date: string; note: string; requiresConfirmation: boolean }) => {
    // Convert amount to minor units (paise)
    const amountMinor = Math.round(parsed.amount * 100);
    await createExpenseMutation.mutateAsync({
      amount: amountMinor,
      category: parsed.category,
      date: parsed.date,
      note: parsed.note,
    });
  };

  return (
    <div className="min-h-screen bg-gray-900 dark:bg-gray-900 antialiased">
      <nav className="border-b border-gray-700 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="text-gray-900 dark:text-gray-100 hover:bg-gray-800 dark:hover:bg-gray-700"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Finova AI</h2>
          </div>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">AI Expense Parser</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Type your expense in natural language and let AI extract the details for you.
          </p>
        </div>

        <NaturalLanguageParser
          onParseSuccess={handleParseSuccess}
          onSaveExpense={handleSaveExpense}
        />
      </main>
    </div>
  );
}