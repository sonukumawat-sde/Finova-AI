import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import ExpenseService from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { CATEGORIES, cn, toLocalDateString } from '@/lib/utils';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Input, Textarea } from '@/components/ui';

const expenseSchema = z.object({
  note: z.string().trim().min(1, 'Description / note is required').max(200, 'Max 200 characters'),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED']),
  category: z.string().min(1, 'Category is required'),
  date: z.string().min(1, 'Date is required'),
});

type FormValues = z.infer<typeof expenseSchema>;

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2500];

export default function AddEditExpense() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [loadingExpense, setLoadingExpense] = useState(isEditing);
  const [loadFailed, setLoadFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      note: '',
      amount: undefined as unknown as number,
      currency: user?.currency || 'INR',
      category: 'food',
      date: toLocalDateString(),
    },
  });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoadingExpense(true);
    setLoadFailed(false);
    ExpenseService.getExpense(id)
      .then((exp) => {
        if (cancelled) return;
        reset({
          note: exp.note || '',
          amount: exp.amountMinor / 100,
          currency: (exp.currency as FormValues['currency']) || 'INR',
          category: exp.category,
          date: toLocalDateString(new Date(exp.transactionDate)),
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadFailed(true);
        setFormError(getErrorMessage(err, 'Failed to load expense'));
      })
      .finally(() => {
        if (!cancelled) setLoadingExpense(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reset]);

  const onSubmit = async (values: FormValues) => {
    if (loadFailed) return;
    setFormError(null);
    try {
      if (isEditing && id) {
        await ExpenseService.updateExpense(id, values);
        toast.success('Expense updated');
      } else {
        await ExpenseService.createExpense({
          note: values.note || '',
          amount: Number(values.amount),
          currency: values.currency || user?.currency || 'INR',
          category: values.category || 'other',
          date: values.date || toLocalDateString(),
        });
        toast.success('Expense added');
      }
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
      navigate('/transactions');
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save expense'));
    }
  };

  return (
    <AppLayout
      breadcrumb={isEditing ? 'Edit Expense' : 'New Expense'}
      title={isEditing ? 'Edit Expense' : 'Add Expense'}
      subtitle="Enter amount, choose a category, and save to your ledger."
      actions={
        <Button variant="outline" size="sm" onClick={() => navigate('/transactions')} className="gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Button>
      }
    >
      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>{isEditing ? 'Edit transaction' : 'Transaction details'}</CardTitle>
            <CardDescription>All amounts are stored cleanly in minor units</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingExpense ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {formError && (
                  <div className="rounded-xl bg-destructive/10 border border-destructive/25 px-4 py-2.5 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label htmlFor="amount" className="text-xs font-medium text-muted-foreground">Amount</label>
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0.00"
                        className="h-11 text-lg font-semibold tabular-nums rounded-xl"
                        error={Boolean(errors.amount)}
                        {...register('amount')}
                      />
                      {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="currency" className="text-xs font-medium text-muted-foreground">Currency</label>
                      <select
                        id="currency"
                        {...register('currency')}
                        className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30"
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                        <option value="AED">AED</option>
                      </select>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex flex-wrap gap-2">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setValue('amount', amt, { shouldValidate: true })}
                          className="text-xs font-medium px-3 py-1 rounded-full border border-border bg-secondary/60 hover:bg-[#F0F7FF] hover:border-[#0B70E0]/40 tabular-nums transition-colors"
                        >
                          +{amt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-muted-foreground">Category</legend>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {CATEGORIES.map((cat) => {
                          const active = field.value === cat.value;
                          return (
                            <button
                              key={cat.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() => field.onChange(cat.value)}
                              className={cn(
                                'flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition-all',
                                active
                                  ? 'border-[#0B70E0] bg-[#F0F7FF] text-[#111827] dark:bg-[#0B70E0]/15 dark:text-white'
                                  : 'border-border bg-card text-muted-foreground hover:bg-secondary'
                              )}
                            >
                              {cat.icon}
                              <span className="truncate">{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
                </fieldset>

                <div className="space-y-1.5">
                  <label htmlFor="date" className="text-xs font-medium text-muted-foreground">Date</label>
                  <Input id="date" type="date" className="h-11 rounded-xl" error={Boolean(errors.date)} {...register('date')} />
                  {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="note" className="text-xs font-medium text-muted-foreground">Description / Note</label>
                  <Textarea id="note" rows={3} className="rounded-xl resize-none" placeholder="e.g. Team lunch" {...register('note')} />
                  {errors.note && <p className="text-xs text-destructive">{errors.note.message}</p>}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <Button type="button" variant="outline" onClick={() => navigate('/transactions')}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting || loadFailed} className="px-6">
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {isEditing ? 'Update Expense' : 'Save Expense'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
