'use client';

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ExpenseService } from '@/services/expense';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

import { useTheme } from '@/providers/ThemeProvider';
import { cn, formatDate } from '@/lib/utils';
import { Button, Input, Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui';
import { Calendar } from 'lucide-react';

const expenseSchema = yup.object({
  description: yup.string().required('Description is required').min(2, 'Minimum 2 characters'),
  amount: yup.number().required('Amount is required').min(0.01, 'Amount must be greater than 0'),
  category: yup.string().required('Category is required'),
  date: yup.date().required('Date is required'),
  note: yup.string(),
});

interface ExpenseFormValues {
  description: string;
  amount: number;
  category: string;
  date: Date;
  note?: string;
}

export default function AddEditExpense() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { id } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<ExpenseFormValues>({
    resolver: yupResolver(expenseSchema),
    defaultValues: {
      description: '',
      amount: 0,
      category: 'Food & Dining',
      date: new Date(),
    },
  });

  const [categories] = useState([
    'Food & Dining',
    'Transport',
    'Shopping',
    'Entertainment',
    'Bills & Utilities',
    'Healthcare',
    'Education',
    'Travel',
    'Other',
  ]);

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (id) {
      setIsEditing(true);
      ExpenseService.getExpense(id).then((exp) => {
        if (exp) {
          setValue('description', exp.description);
          setValue('amount', exp.amountMinor / 100);
          setValue('category', exp.category);
          setValue('date', new Date(exp.transactionDate));
          setSelectedDate(new Date(exp.transactionDate));
        }
      });
    } else {
      setValue('description', '');
      setValue('amount', 0);
      setValue('category', 'Food & Dining');
      setValue('date', new Date());
    }
  }, [id, setValue]);

  const onSubmit = async (data: ExpenseFormValues) => {
    try {
      if (isEditing && id) {
        await ExpenseService.updateExpense({
          id,
          description: data.description,
          amountMinor: Math.round(data.amount * 100),
          category: data.category,
          transactionDate: data.date.toISOString(),
          note: data.note,
        });
      } else {
        await ExpenseService.createExpense({
          description: data.description,
          amountMinor: Math.round(data.amount * 100),
          category: data.category,
          transactionDate: data.date.toISOString(),
          note: data.note,
        });
      }
      navigate('/transactions');
    } catch (err) {
      alert('Failed to save expense');
    }
  };

  return (
    <div className={cn('min-h-screen antialiased', isDark ? 'bg-gray-900' : 'bg-gray-50')}>
      <header className="border-b border-gray-700 dark:border-gray-700">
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
            onClick={() => navigate('/transactions')}
            className={cn('px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm')}
          >
            Back to Transactions
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-6">
        <div className="rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 dark:border-gray-700 p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6">
            {isEditing ? 'Edit Expense' : 'Add Expense'}
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-1">
                Description
              </label>
              <Input
                {...register('description')}
                placeholder="Enter expense description"
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
                required
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.description.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-1">
                Amount (₹)
              </label>
              <Input
                type="number"
                {...register('amount', { valueAsNumber: true })}
                placeholder="0.00"
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
                required
              />
              {errors.amount && (
                <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.amount.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-1">
                Category
              </label>
              <Select onValueChange={(val: string) => setValue('category', val)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category" className="pl-3 pr-8 text-sm placeholder-gray-500" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category} className="py-2 px-3 text-sm focus:bg-gray-900 focus:text-gray-100">
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-1">
                Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  readOnly
                  value={formatDate(selectedDate, { month: 'short', day: 'numeric' })}
                  onFocus={() => {
                    // Date picker would open here
                  }}
                  className={cn('pl-10 ps-3 text-sm placeholder-gray-500', isDark && 'dark:text-gray-100 dark:placeholder-gray-500')}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 dark:text-gray-400 mb-1">
                Note (optional)
              </label>
              <Input
                placeholder="Add a note about this expense..."
                className={cn('w-full bg-gray-800 dark:bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-sm text-gray-200 dark:text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary transition-colors', isDark && 'dark:border-gray-600 dark:text-gray-100')}
              />
            </div>

            <Button
              type="submit"
              className={cn('w-full px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50', isSubmitting && 'opacity-80')}
              disabled={isSubmitting}
            >
              {isEditing ? 'Update Expense' : 'Add Expense'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}