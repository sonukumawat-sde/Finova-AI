import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AppLayout from '@/components/layout/AppLayout';
import ExpenseService from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { formatCurrency, formatAxisAmount, toLocalDateString, CATEGORIES, cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button } from '@/components/ui';

const CLEAN_BLUES = [
  '#0B70E0', '#1C4980', '#38BDF8', '#64748B',
  '#94A3B8', '#0EA5E9', '#2563EB', '#475569',
];

const PERIODS = [
  { id: 'this-month', label: 'This Month' },
  { id: 'last-month', label: 'Last Month' },
  { id: 'this-year', label: 'This Year' },
  { id: 'all', label: 'All Time' },
] as const;

export default function Analytics() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';
  const [period, setPeriod] = useState<'this-month' | 'last-month' | 'this-year' | 'all'>('this-year');
  const [exporting, setExporting] = useState(false);

  const getBounds = () => {
    const now = new Date();
    if (period === 'this-month') {
      return {
        startDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1)),
        endDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      };
    }
    if (period === 'last-month') {
      return {
        startDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        endDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    }
    if (period === 'this-year') {
      return { startDate: `${now.getFullYear()}-01-01`, endDate: `${now.getFullYear()}-12-31` };
    }
    return {};
  };

  const bounds = getBounds();

  const { data: analytics, isLoading, isError, error } = useQuery({
    queryKey: ['analytics', period],
    queryFn: () => ExpenseService.getAnalytics(bounds),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await ExpenseService.exportCSV(bounds);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finova-analytics-${period}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report exported');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export report'));
    } finally {
      setExporting(false);
    }
  };

  const totalMinor = analytics?.totalAmountMinor || 0;
  const totalCount = analytics?.totalExpenses || 0;
  const avgMinor = totalCount > 0 ? Math.round(totalMinor / totalCount) : 0;
  const categories = analytics?.categoryBreakdown || [];
  const monthly = analytics?.monthlySummary || [];
  const getCategoryLabel = (cat: string) => CATEGORIES.find((c) => c.value === cat)?.label || cat;

  return (
    <AppLayout
      breadcrumb="Analytics"
      title="Spending Analytics"
      subtitle="Clear category breakdowns and monthly trend insights."
      actions={
        <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting} className="gap-1.5">
          {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Export CSV
        </Button>
      }
    >
      {/* Clean Period Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pb-1 mb-5">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={cn(
              'px-4 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-all',
              period === p.id
                ? 'border-[#0B70E0] bg-[#F0F7FF] text-[#111827] dark:bg-[#0B70E0]/15 dark:text-white'
                : 'border-border bg-card text-muted-foreground hover:bg-secondary'
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isError && (
        <div className="mb-6 rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">
          {getErrorMessage(error, 'Failed to load analytics')}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
        </div>
      ) : (
        <div className="space-y-5">
          {analytics?.hasMixedCurrencies && (
            <div className="rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              Multiple currencies detected in this period:{' '}
              {Object.entries(analytics.currencyTotals || {})
                .map(([cur, v]) => `${formatCurrency(v.amountMinor, cur)} (${cur})`)
                .join(' · ')}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="p-5">
              <p className="text-xs font-medium text-muted-foreground">Total Spent</p>
              <p className="text-2xl font-bold tabular-nums mt-1.5">{formatCurrency(totalMinor, currency)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-muted-foreground">Average Transaction</p>
              <p className="text-2xl font-bold tabular-nums mt-1.5">{formatCurrency(avgMinor, currency)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-muted-foreground">Total Entries</p>
              <p className="text-2xl font-bold tabular-nums mt-1.5">{totalCount}</p>
            </Card>
          </div>

          {totalCount === 0 ? (
            <Card>
              <CardContent className="py-16 text-center text-muted-foreground text-sm">
                No transactions found for this period.
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="lg:col-span-5">
                  <CardHeader>
                    <CardTitle>Category Split</CardTitle>
                    <CardDescription>Share across active categories</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72 relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categories.map((c) => ({ name: getCategoryLabel(c.category), value: c.amount }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={94}
                          paddingAngle={2}
                          strokeWidth={0}
                          dataKey="value"
                        >
                          {categories.map((_, idx) => <Cell key={idx} fill={CLEAN_BLUES[idx % CLEAN_BLUES.length]} />)}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            borderColor: 'hsl(var(--border))',
                            borderRadius: '12px',
                            color: 'hsl(var(--foreground))',
                          }}
                          formatter={(value: number) => formatCurrency(Math.round(value * 100), currency)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[11px] text-muted-foreground">Total</span>
                      <span className="text-sm font-bold tabular-nums">{formatCurrency(totalMinor, currency)}</span>
                    </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-7">
                  <CardHeader>
                    <CardTitle>Monthly Trend</CardTitle>
                    <CardDescription>Outflow per month</CardDescription>
                  </CardHeader>
                  <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthly} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="month" fontSize={12} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                        <YAxis width={52} tickFormatter={formatAxisAmount} fontSize={12} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                        <Tooltip
                          cursor={{ fill: 'hsl(var(--secondary))' }}
                          contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            borderColor: 'hsl(var(--border))',
                            borderRadius: '12px',
                            color: 'hsl(var(--foreground))',
                          }}
                          formatter={(value: number) => [formatCurrency(Math.round(value * 100), currency), 'Spent']}
                        />
                        <Bar dataKey="amount" fill="#0B70E0" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Category Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3.5">
                  {categories.map((item, idx) => {
                    const pct = totalMinor > 0 ? (item.amountMinor / totalMinor) * 100 : 0;
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium capitalize flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CLEAN_BLUES[idx % CLEAN_BLUES.length] }} />
                            {getCategoryLabel(item.category)}
                            <span className="text-muted-foreground">({item.count} entries)</span>
                          </span>
                          <span className="tabular-nums">
                            <strong className="font-semibold">{formatCurrency(item.amountMinor, currency)}</strong>{' '}
                            <span className="text-muted-foreground">({pct.toFixed(1)}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: CLEAN_BLUES[idx % CLEAN_BLUES.length] }} />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
    </AppLayout>
  );
}
