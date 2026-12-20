import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Loader2,
  Sparkles,
  Plus,
  Calendar,
  Globe,
  MessageCircle,
  ArrowUpRight,
  ChevronRight,
  Wallet,
  Cpu,
  BarChart3,
  Clock,
  TrendingDown,
  Download,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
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
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import ExpenseService from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { useAuth } from '@/providers/AuthProvider';
import { formatCurrency, formatDate, formatAxisAmount, getCategoryColor, getCategoryIcon, CATEGORIES, cn } from '@/lib/utils';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';

const QUICK_CATEGORIES = ['all', 'food', 'groceries', 'transport', 'shopping', 'bills', 'health'];

const CHART_BLUES = [
  '#0B70E0', '#1C4980', '#38BDF8', '#64748B',
  '#94A3B8', '#0EA5E9', '#2563EB', '#475569',
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currency = user?.currency || 'INR';

  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [quickText, setQuickText] = useState('');
  const [exporting, setExporting] = useState(false);

  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)).toISOString();

  const { data: recentData, isLoading: loadingExpenses, isError: expensesError, refetch: refetchExpenses } = useQuery({
    queryKey: ['expenses', 'dashboard', selectedCat],
    queryFn: () =>
      ExpenseService.getExpenses({
        page: 1,
        limit: 6,
        category: selectedCat !== 'all' ? selectedCat : undefined,
      }),
  });

  const { data: budgetStatus, isLoading: loadingBudget, isError: budgetError, refetch: refetchBudget } = useQuery({
    queryKey: ['budget-status', now.getMonth() + 1, now.getFullYear()],
    queryFn: () => ExpenseService.getBudgetStatus(now.getMonth() + 1, now.getFullYear()),
  });

  const { data: monthAnalytics, isLoading: loadingAnalytics, isError: analyticsError, refetch: refetchAnalytics } = useQuery({
    queryKey: ['analytics', 'current-month'],
    queryFn: () => ExpenseService.getAnalytics({ startDate: startOfMonth, endDate: endOfMonth }),
  });

  const { data: yearAnalytics } = useQuery({
    queryKey: ['analytics', 'this-year-trend'],
    queryFn: () =>
      ExpenseService.getAnalytics({
        startDate: `${now.getFullYear()}-01-01`,
        endDate: `${now.getFullYear()}-12-31`,
      }),
  });

  const { data: mlStatus } = useQuery({
    queryKey: ['ml-status'],
    queryFn: () => ExpenseService.getMLStatus(),
    staleTime: 30_000,
    retry: false,
  });

  const quickAddMutation = useMutation({
    mutationFn: async (text: string) => {
      const parsed = await ExpenseService.parseExpense(text);
      return ExpenseService.createExpense({
        note: parsed.note || `${parsed.category} expense`,
        amount: parsed.amount,
        currency: parsed.currency || currency,
        category: parsed.category,
        date: parsed.date,
      });
    },
    onSuccess: (created) => {
      setQuickText('');
      toast.success(`Added ${formatCurrency(created.amountMinor, created.currency)} · ${created.category}`);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Include an amount like "Lunch 250 today"')),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await ExpenseService.exportCSV();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finova-expenses-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  const isLoading = loadingExpenses || loadingBudget || loadingAnalytics;
  const hasLoadError = expensesError || budgetError || analyticsError;
  const recentExpenses = recentData?.data || [];
  const categoryData = monthAnalytics?.categoryBreakdown || [];
  const monthlyTrend = yearAnalytics?.monthlySummary || [];
  const totalSpentMinor = monthAnalytics?.totalAmountMinor || 0;
  const todaySpentMinor = monthAnalytics?.todayAmountMinor || 0;
  const txCount = monthAnalytics?.totalExpenses || 0;
  const hasBudget = budgetStatus?.hasBudget ?? false;
  const budgetMinor = budgetStatus?.amountMinor ?? 0;
  const budgetCurrency = budgetStatus?.currency || currency;
  const remainingMinor = budgetStatus?.remainingMinor ?? 0;
  const utilization = budgetStatus?.utilization ?? 0;
  const alertLevel = budgetStatus?.alertLevel || 'none';
  const getCategoryLabel = (cat: string) => CATEGORIES.find((c) => c.value === cat)?.label || cat;
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <AppLayout
      breadcrumb="Dashboard"
      title={`Welcome back, ${firstName}`}
      subtitle={`Financial overview for ${monthLabel} · ${txCount} ${txCount === 1 ? 'transaction' : 'transactions'} recorded`}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting} className="gap-1.5">
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button size="sm" onClick={() => navigate('/transactions/new')} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </Button>
        </div>
      }
    >
      {hasLoadError ? (
        <div className="rounded-2xl border border-destructive/25 bg-destructive/10 p-6 text-center space-y-3">
          <p className="font-semibold text-destructive">Failed to load dashboard data</p>
          <p className="text-xs text-muted-foreground">Check that the backend server is running and try again.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              refetchExpenses();
              refetchBudget();
              refetchAnalytics();
            }}
          >
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. RESTORED 4-KPI SUMMARY ROW (Clean Unstop Pure-White Card Style) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Spent This Month</p>
                <span className="h-8 w-8 rounded-lg bg-[#EDF4FC] dark:bg-secondary text-[#0B70E0] flex items-center justify-center">
                  <TrendingDown className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">{formatCurrency(totalSpentMinor, currency)}</p>
              <p className="text-xs text-muted-foreground mt-1">Across {txCount} entries</p>
            </Card>

            <Card
              className="p-5 cursor-pointer hover:border-[#0B70E0]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B70E0]"
              role="button"
              tabIndex={0}
              onClick={() => navigate('/budget')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/budget'); } }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  {hasBudget ? (remainingMinor < 0 ? 'Over Budget' : 'Remaining Budget') : 'Monthly Budget'}
                </p>
                <span className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                  alertLevel === 'exceeded'
                    ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                    : alertLevel === 'warning'
                      ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                      : 'bg-[#EDF4FC] dark:bg-secondary text-[#0B70E0]'
                }`}>
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              {hasBudget ? (
                <>
                  <p className={`text-2xl font-bold tabular-nums mt-2 ${remainingMinor < 0 ? 'text-destructive' : ''}`}>
                    {formatCurrency(Math.abs(remainingMinor), budgetCurrency)}
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        alertLevel === 'exceeded' ? 'bg-destructive' : alertLevel === 'warning' ? 'bg-amber-500' : 'bg-[#0B70E0]'
                      }`}
                      style={{ width: `${Math.min(100, utilization)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 tabular-nums">
                    {utilization.toFixed(0)}% of {formatCurrency(budgetMinor, budgetCurrency)}
                    {alertLevel === 'warning' ? ' · 80% warning' : alertLevel === 'exceeded' ? ' · Exceeded' : ''}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-semibold mt-2">Not set</p>
                  <p className="text-xs text-[#0B70E0] font-medium mt-1">Click to set limit →</p>
                </>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Top Category</p>
                <span className="h-8 w-8 rounded-lg bg-secondary text-foreground flex items-center justify-center">
                  <BarChart3 className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-bold capitalize truncate mt-2">
                {categoryData.length > 0 ? getCategoryLabel(categoryData[0].category) : '—'}
              </p>
              <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                {categoryData.length > 0
                  ? `${formatCurrency(categoryData[0].amountMinor, currency)} (${categoryData[0].count} ${categoryData[0].count === 1 ? 'item' : 'items'})`
                  : 'No spending yet'}
              </p>
            </Card>

            <Card
              className="p-5 cursor-pointer hover:border-[#0B70E0]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B70E0]"
              role="button"
              tabIndex={0}
              onClick={() => navigate('/parse')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/parse'); } }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Spent Today</p>
                <span className="h-8 w-8 rounded-lg bg-secondary text-[#1C4980] dark:text-sky-300 flex items-center justify-center">
                  <Cpu className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">{formatCurrency(todaySpentMinor, currency)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                ML: <strong className={mlStatus?.online ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}>{mlStatus?.online ? 'Online' : 'Standby'}</strong>
              </p>
            </Card>
          </div>

          {/* 2. Quick Add with FinovaAI (Calm Pale-Periwinkle Strip) */}
          <div className="unstop-ai-banner rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Quick Add with <span className="text-[#0B70E0]">FinovaAI</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Type an expense in plain English — Groq LLM + FastAPI ML auto-categorize it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/parse')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B70E0] hover:underline"
              >
                Open Full AI Parser <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickText.trim()) quickAddMutation.mutate(quickText.trim());
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-card border border-[#DCE7F6] dark:border-border rounded-full p-1.5 pl-4"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Sparkles className="h-4 w-4 text-[#0B70E0] shrink-0" />
                <input
                  id="quick-add-input"
                  name="quickExpense"
                  type="text"
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  disabled={quickAddMutation.isPending}
                  placeholder='e.g. "Spent 250 on lunch at cafe today" or "Uber 480"'
                  aria-label="Quick add expense in natural language"
                  className="flex-1 bg-transparent text-sm py-1.5 outline-none placeholder:text-muted-foreground min-w-0"
                />
              </div>
              <Button type="submit" size="sm" disabled={!quickText.trim() || quickAddMutation.isPending} className="h-9 px-5 shrink-0">
                {quickAddMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Parse & Add'}
              </Button>
            </form>
          </div>

          {/* 3. RESTORED INTERACTIVE CHARTS ROW (Monthly Trend + Category Donut) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Monthly Spending Trend</CardTitle>
                  <CardDescription>{now.getFullYear()} outflow overview</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/analytics')} className="gap-1">
                  Analytics <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="h-64">
                {monthlyTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                    Add expenses to unlock your spending trend chart.
                  </div>
                ) : monthlyTrend.length === 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyTrend} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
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
                      <Bar dataKey="amount" fill="#0B70E0" radius={[8, 8, 0, 0]} maxBarSize={64} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="finovaCleanArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0B70E0" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#0B70E0" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="month" fontSize={12} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                      <YAxis width={52} tickFormatter={formatAxisAmount} fontSize={12} stroke="hsl(var(--muted-foreground))" tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '12px',
                          color: 'hsl(var(--foreground))',
                        }}
                        formatter={(value: number) => [formatCurrency(Math.round(value * 100), currency), 'Spent']}
                      />
                      <Area type="monotone" dataKey="amount" stroke="#0B70E0" strokeWidth={2.5} dot={{ r: 4, fill: '#0B70E0' }} fill="url(#finovaCleanArea)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle>Category Split</CardTitle>
                <CardDescription>This month&apos;s distribution</CardDescription>
              </CardHeader>
              <CardContent>
                {categoryData.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-sm text-muted-foreground">
                    No category data yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoryData.map((c) => ({ name: getCategoryLabel(c.category), value: c.amount }))}
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={76}
                            paddingAngle={2}
                            strokeWidth={0}
                            dataKey="value"
                          >
                            {categoryData.map((_, idx) => (
                              <Cell key={idx} fill={CHART_BLUES[idx % CHART_BLUES.length]} />
                            ))}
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
                        <span className="text-[10px] text-muted-foreground">Total</span>
                        <span className="text-xs font-bold tabular-nums">{formatCurrency(totalSpentMinor, currency)}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 max-h-20 overflow-y-auto pr-1">
                      {categoryData.slice(0, 4).map((item, idx) => {
                        const pct = totalSpentMinor > 0 ? (item.amountMinor / totalSpentMinor) * 100 : 0;
                        return (
                          <div key={item.category} className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 capitalize">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_BLUES[idx % CHART_BLUES.length] }} />
                              {getCategoryLabel(item.category)}
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                              <strong className="text-foreground">{formatCurrency(item.amountMinor, currency)}</strong> ({pct.toFixed(0)}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 4. RECENT EXPENSES FEED + RIGHT STICKY OVERVIEW RAIL (Exact Unstop Screenshot 1) */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
            <div className="xl:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Recent Expenses</h2>
                <button
                  type="button"
                  onClick={() => navigate('/transactions')}
                  className="text-xs font-semibold text-[#0B70E0] hover:underline inline-flex items-center gap-1"
                >
                  View all <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 pb-1">
                {QUICK_CATEGORIES.map((cat) => {
                  const active = selectedCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCat(cat)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border whitespace-nowrap transition-all shrink-0',
                        active
                          ? 'border-[#0B70E0] bg-[#F0F7FF] text-[#111827] dark:bg-[#0B70E0]/15 dark:text-white'
                          : 'border-border bg-card text-[#374151] dark:text-muted-foreground hover:bg-secondary'
                      )}
                    >
                      {cat !== 'all' && <span className="opacity-75">{getCategoryIcon(cat)}</span>}
                      <span>{cat === 'all' ? 'All' : getCategoryLabel(cat)}</span>
                    </button>
                  );
                })}
              </div>

              {recentExpenses.length === 0 ? (
                <div className="unstop-feed-card p-10 text-center space-y-3">
                  <p className="font-semibold">No expenses found</p>
                  <p className="text-sm text-muted-foreground">Try another category or add an expense above.</p>
                  <Button size="sm" onClick={() => navigate('/transactions/new')} className="gap-1.5">
                    <Plus className="h-4 w-4" /> Add Manually
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentExpenses.map((exp) => (
                    <div
                      key={exp._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/transactions/${exp._id}/edit`)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/transactions/${exp._id}/edit`); } }}
                      className="unstop-feed-card p-5 cursor-pointer flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B70E0]"
                    >
                      <div className="min-w-0 space-y-2 flex-1">
                        <div>
                          <h3 className="text-[15px] font-semibold text-foreground truncate">
                            {exp.note || getCategoryLabel(exp.category)}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                            {formatCurrency(exp.amountMinor, exp.currency)} · Logged via {exp.source === 'whatsapp' ? 'WhatsApp Bot' : 'Finova Web'}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(exp.transactionDate)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 capitalize">
                            {exp.source === 'whatsapp' ? <MessageCircle className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                            {exp.source}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-[#374151] dark:text-foreground capitalize">
                            {getCategoryLabel(exp.category)}
                          </span>
                          <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-[#374151] dark:text-foreground">
                            {exp.currency}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end justify-between self-stretch shrink-0 gap-3">
                        <div className={`h-12 w-12 rounded-xl border border-border flex items-center justify-center ${getCategoryColor(exp.category)}`}>
                          {getCategoryIcon(exp.category)}
                        </div>
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {formatCurrency(exp.amountMinor, exp.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Sticky "Overview" Rail */}
            <aside className="xl:col-span-4 unstop-rail p-4 space-y-3">
              <h3 className="text-sm font-bold text-foreground px-1">Quick Overview</h3>

              <button
                type="button"
                onClick={() => navigate('/budget')}
                className="w-full bg-card rounded-xl p-3 border border-border/70 flex items-center gap-3 text-left hover:border-[#0B70E0]/40 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-[#EDF4FC] dark:bg-secondary text-[#0B70E0] flex items-center justify-center shrink-0">
                  <Wallet className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold truncate">
                    {hasBudget ? `${formatCurrency(Math.abs(remainingMinor), budgetCurrency)} ${remainingMinor < 0 ? 'Over' : 'Left'}` : 'Set Monthly Budget'}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {hasBudget ? `${utilization.toFixed(0)}% of ${formatCurrency(budgetMinor, budgetCurrency)}` : 'Track limits live'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/parse')}
                className="w-full bg-card rounded-xl p-3 border border-border/70 flex items-center gap-3 text-left hover:border-[#0B70E0]/40 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-[#F3F4F6] dark:bg-secondary text-[#1C4980] dark:text-sky-300 flex items-center justify-center shrink-0">
                  <Cpu className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold truncate">
                    {mlStatus?.online ? 'FastAPI ML Online' : 'ML Service Standby'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {mlStatus?.online
                      ? 'TF-IDF + NB · 12 categories'
                      : 'Groq LLM + Fallback ready'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/analytics')}
                className="w-full bg-card rounded-xl p-3 border border-border/70 flex items-center gap-3 text-left hover:border-[#0B70E0]/40 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-[#F3F4F6] dark:bg-secondary text-foreground flex items-center justify-center shrink-0">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold truncate">Full Analytics</p>
                  <p className="text-xs text-muted-foreground truncate">Period filters &amp; exports</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>

              {categoryData.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground px-1">Top Categories</p>
                  {categoryData.slice(0, 4).map((item) => {
                    const pct = totalSpentMinor > 0 ? (item.amountMinor / totalSpentMinor) * 100 : 0;
                    return (
                      <div key={item.category} className="bg-card rounded-xl p-3 border border-border/70 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold capitalize">{getCategoryLabel(item.category)}</span>
                          <span className="font-bold tabular-nums">{formatCurrency(item.amountMinor, currency)}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div className="h-full rounded-full bg-[#0B70E0]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground px-1 pt-1">
                <Clock className="h-3 w-3" />
                <span>Synced live with MongoDB</span>
              </div>
            </aside>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
