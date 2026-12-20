import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Trash2, AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import ExpenseService from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { formatCurrency, CATEGORIES } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input } from '@/components/ui';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function BudgetPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());
  const [budgetInput, setBudgetInput] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);

  const { data: status, isLoading: loadingStatus, isError: statusError, refetch: refetchStatus } = useQuery({
    queryKey: ['budget-status', month, year],
    queryFn: () => ExpenseService.getBudgetStatus(month, year),
  });

  const { data: allBudgets = [], isLoading: loadingList, isError: listError } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => ExpenseService.getBudgets(),
  });

  const startDate = new Date(Date.UTC(year, month - 1, 1)).toISOString();
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)).toISOString();

  const { data: analytics } = useQuery({
    queryKey: ['analytics', 'budget-month', month, year],
    queryFn: () => ExpenseService.getAnalytics({ startDate, endDate }),
  });

  useEffect(() => {
    setBudgetInput(status?.hasBudget ? String(status.amount) : '');
  }, [status]);

  const saveMutation = useMutation({
    mutationFn: (amountMajor: number) =>
      ExpenseService.saveBudget({
        month,
        year,
        amountMinor: Math.round(amountMajor * 100),
        currency: status?.hasBudget ? status.currency : currency,
      }),
    onSuccess: () => {
      toast.success(`Budget saved for ${MONTH_NAMES[month - 1]} ${year}`);
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save budget')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ExpenseService.deleteBudget(id),
    onSuccess: () => {
      toast.success('Budget deleted');
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete budget')),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(budgetInput);
    if (!Number.isFinite(val) || val < 0) {
      toast.error('Please enter a valid non-negative budget amount');
      return;
    }
    saveMutation.mutate(val);
  };

  const spentMinor = status?.spentMinor || 0;
  const amountMinor = status?.amountMinor || 0;
  const remainingMinor = status?.remainingMinor || 0;
  const utilization = status?.utilization || 0;
  const alertLevel = status?.alertLevel || 'none';
  const categories = analytics?.categoryBreakdown || [];
  const getCategoryLabel = (cat: string) => CATEGORIES.find((c) => c.value === cat)?.label || cat;

  return (
    <AppLayout
      breadcrumb="Budgets"
      title="Monthly Budgets"
      subtitle="Set clear monthly spending limits and monitor live utilization."
      actions={
        <div className="flex items-center gap-2">
          <select id="budget-month" name="month" aria-label="Select month" value={month} onChange={(e) => setMonth(Number(e.target.value))} className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30">
            {MONTH_NAMES.map((name, idx) => <option key={name} value={idx + 1}>{name}</option>)}
          </select>
          <select id="budget-year" name="year" aria-label="Select year" value={year} onChange={(e) => setYear(Number(e.target.value))} className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30">
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      }
    >
      {statusError || listError ? (
        <div className="rounded-2xl border border-destructive/25 bg-destructive/10 p-6 text-center space-y-3">
          <p className="font-semibold text-destructive">Failed to load budget data</p>
          <Button size="sm" variant="outline" onClick={() => refetchStatus()}>Retry</Button>
        </div>
      ) : loadingStatus ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Clean Unstop Screenshot 3: Pure-White 2-Column Card Grid */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Set Budget Card */}
            <div className="unstop-feed-card p-6 flex flex-col justify-between space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{MONTH_NAMES[month - 1]} {year} Limit</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Updates overwrite the existing budget for this month automatically.
                </p>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="rounded-xl bg-[#F9FAFB] dark:bg-secondary/50 border border-border p-4 space-y-2">
                  <label htmlFor="budgetAmount" className="text-xs font-medium text-muted-foreground">
                    Monthly Target ({status?.hasBudget ? status.currency : currency})
                  </label>
                  <Input
                    id="budgetAmount"
                    name="budgetAmount"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 25000"
                    className="h-11 rounded-xl bg-card font-semibold text-lg tabular-nums"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Current spend: <strong className="text-foreground">{formatCurrency(spentMinor, status?.currency || currency)}</strong>
                  </span>
                  <Button type="submit" disabled={saveMutation.isPending} className="gap-1.5 px-5">
                    {saveMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Save <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </form>
            </div>

            {/* Live Status Card */}
            <div className="unstop-feed-card p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Live Utilization</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {status?.hasBudget
                      ? `${formatCurrency(spentMinor, status.currency)} spent of ${formatCurrency(amountMinor, status.currency)}`
                      : 'No limit configured for this month yet.'}
                  </p>
                </div>
                {status?.hasBudget && (
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    alertLevel === 'exceeded'
                      ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                      : alertLevel === 'warning'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        : 'bg-[#EDF4FC] text-[#0B70E0] dark:bg-[#0B70E0]/15'
                  }`}>
                    {alertLevel === 'exceeded' || alertLevel === 'warning' ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    {alertLevel === 'exceeded' ? 'Exceeded' : alertLevel === 'warning' ? '80% Warning' : 'On Track'}
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#F9FAFB] dark:bg-secondary/50 border border-border p-4 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold tabular-nums">
                    {status?.hasBudget ? `${utilization.toFixed(1)}%` : '—'}
                  </span>
                  <span className={`text-sm font-semibold tabular-nums ${remainingMinor < 0 ? 'text-destructive' : 'text-foreground'}`}>
                    {status?.hasBudget ? `${formatCurrency(Math.abs(remainingMinor), status.currency)} ${remainingMinor < 0 ? 'over' : 'left'}` : ''}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      alertLevel === 'exceeded' ? 'bg-destructive' : alertLevel === 'warning' ? 'bg-amber-500' : 'bg-[#0B70E0]'
                    }`}
                    style={{ width: `${Math.min(100, utilization)}%` }}
                  />
                </div>
                {status?.hasBudget && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-center">
                    <div className="rounded-lg bg-card border border-border/70 py-2 px-1">
                      <p className="text-[10px] text-muted-foreground">Budget</p>
                      <p className="text-xs font-bold tabular-nums mt-0.5">{formatCurrency(amountMinor, status.currency)}</p>
                    </div>
                    <div className="rounded-lg bg-card border border-border/70 py-2 px-1">
                      <p className="text-[10px] text-muted-foreground">Spent</p>
                      <p className="text-xs font-bold tabular-nums mt-0.5">{formatCurrency(spentMinor, status.currency)}</p>
                    </div>
                    <div className="rounded-lg bg-card border border-border/70 py-2 px-1">
                      <p className="text-[10px] text-muted-foreground">Remaining</p>
                      <p className={`text-xs font-bold tabular-nums mt-0.5 ${remainingMinor < 0 ? 'text-destructive' : 'text-foreground'}`}>{formatCurrency(remainingMinor, status.currency)}</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                Aggregated live from all web &amp; WhatsApp expenses inside {MONTH_NAMES[month - 1]} {year}.
              </p>
            </div>
          </div>

          {/* Breakdown + Saved Budgets */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Category Breakdown</CardTitle>
                <CardDescription>{MONTH_NAMES[month - 1]} {year}</CardDescription>
              </CardHeader>
              <CardContent>
                {categories.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No expenses this month.</p>
                ) : (
                  <div className="space-y-3.5">
                    {categories.map((item) => {
                      const catTotal = analytics?.totalAmountMinor || spentMinor;
                      const pct = catTotal > 0 ? Math.min(100, (item.amountMinor / catTotal) * 100) : 0;
                      return (
                        <div key={item.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium capitalize">{getCategoryLabel(item.category)}</span>
                            <span className="tabular-nums text-muted-foreground">
                              <strong className="text-foreground">{formatCurrency(item.amountMinor, analytics?.currency || currency)}</strong> ({pct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                            <div className="h-full rounded-full bg-[#0B70E0]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Saved Monthly Budgets</CardTitle>
                <CardDescription>Manage historical targets</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingList ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#0B70E0]" />
                ) : allBudgets.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">No saved budgets yet.</p>
                ) : (
                  <div className="divide-y divide-border/70">
                    {allBudgets.map((b) => (
                      <div key={b._id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold">{MONTH_NAMES[b.month - 1]} {b.year}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{formatCurrency(b.amountMinor, b.currency)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: b._id, label: `${MONTH_NAMES[b.month - 1]} ${b.year}` })}
                          className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
                          aria-label="Delete budget"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Monthly Budget"
        description={`Delete the budget for ${deleteTarget?.label || ''}? Your expenses will not be affected.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id, { onSettled: () => setDeleteTarget(null) });
          }
        }}
      />
    </AppLayout>
  );
}
