import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Trash2,
  Edit2,
  Download,
  Plus,
  Loader2,
  Search,
  Calendar,
  Globe,
  MessageCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import ExpenseService from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate, toLocalDateString, getCategoryColor, getCategoryIcon, CATEGORIES } from '@/lib/utils';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button, Input } from '@/components/ui';

export default function TransactionList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [category, setCategory] = useState<string>('all');
  const [source, setSource] = useState<string>('all');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [dateRange, setDateRange] = useState<string>('all');
  const [search, setSearch] = useState<string>(searchParams.get('q') || '');
  const [page, setPage] = useState<number>(1);
  const [exporting, setExporting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const computeDateBounds = () => {
    const now = new Date();
    if (dateRange === 'this-month') {
      return {
        startDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1)),
        endDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      };
    }
    if (dateRange === 'last-month') {
      return {
        startDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
        endDate: toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    }
    if (dateRange === 'this-year') {
      return {
        startDate: `${now.getFullYear()}-01-01`,
        endDate: `${now.getFullYear()}-12-31`,
      };
    }
    return {};
  };

  const bounds = computeDateBounds();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['expenses', { page, category, source, sort, dateRange, search }],
    queryFn: () =>
      ExpenseService.getExpenses({
        page,
        limit: 15,
        category: category !== 'all' ? category : undefined,
        source: source !== 'all' ? source : undefined,
        sort,
        search: search.trim() || undefined,
        ...bounds,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      setDeletingId(id);
      return ExpenseService.deleteExpense(id);
    },
    onSuccess: () => {
      toast.success('Expense deleted');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete expense')),
    onSettled: () => setDeletingId(null),
  });

  const handleDelete = (id: string, label: string) => {
    setDeleteTarget({ id, label });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await ExpenseService.exportCSV({
        category: category !== 'all' ? category : undefined,
        source: source !== 'all' ? source : undefined,
        search: search.trim() || undefined,
        ...bounds,
      });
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

  const expenses = data?.data || [];
  const pagination = data?.pagination;
  const pageTotalsByCurrency = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.currency] = (acc[e.currency] || 0) + e.amountMinor;
    return acc;
  }, {});
  const pageTotalLabel = Object.entries(pageTotalsByCurrency)
    .map(([cur, amt]) => formatCurrency(amt, cur))
    .join(' + ');
  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (source !== 'all' ? 1 : 0) +
    (dateRange !== 'all' ? 1 : 0) +
    (search.trim() ? 1 : 0);
  const getCategoryLabel = (val: string) => CATEGORIES.find((c) => c.value === val)?.label || val;

  return (
    <AppLayout
      breadcrumb="Expenses"
      title={`${pagination?.total ?? expenses.length} Expenses`}
      subtitle="Search, filter, update, or export your transactions cleanly."
      actions={
        <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting} className="gap-1.5">
          {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Export CSV
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Clean Unstop Filter Chips Row (Screenshot 1) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-border bg-card text-xs font-medium text-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="h-5 min-w-5 px-1 rounded-full bg-[#0B70E0] text-white text-[11px] font-bold inline-flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </div>

          <select
            id="tx-category-filter"
            name="category"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30"
          >
            <option value="all">Category: All</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <select
            id="tx-source-filter"
            name="source"
            aria-label="Filter by source"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30"
          >
            <option value="all">Source: All</option>
            <option value="web">Web App</option>
            <option value="whatsapp">WhatsApp</option>
          </select>

          <select
            id="tx-sort"
            name="sort"
            aria-label="Sort expenses"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as typeof sort);
              setPage(1);
            }}
            className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="highest">Amount: High → Low</option>
            <option value="lowest">Amount: Low → High</option>
          </select>

          <select
            id="tx-date-filter"
            name="dateRange"
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-[#0B70E0]/30"
          >
            <option value="all">Date: All Time</option>
            <option value="this-month">This Month</option>
            <option value="last-month">Last Month</option>
            <option value="this-year">This Year</option>
          </select>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              id="tx-search"
              name="search"
              aria-label="Search transaction notes"
              placeholder="Search note..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-9 pl-9 rounded-full text-xs bg-card"
            />
          </div>

          {!isLoading && expenses.length > 0 && (
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
              Page total: <strong className="text-foreground">{pageTotalLabel}</strong>
            </span>
          )}
        </div>

        {isError && (
          <div className="rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">
            {getErrorMessage(error, 'Failed to load expenses')}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-[#0B70E0]" />
          </div>
        ) : expenses.length === 0 ? (
          <div className="unstop-feed-card p-12 text-center space-y-3">
            <p className="font-semibold text-base">No matching expenses</p>
            <p className="text-sm text-muted-foreground">Try clearing filters or record a new expense.</p>
            <Button onClick={() => navigate('/transactions/new')} className="gap-1.5 mt-1">
              <Plus className="h-4 w-4" /> Add Expense
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {expenses.map((exp) => (
              <div key={exp._id} className="unstop-feed-card p-5 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-2.5 flex-1">
                  <div>
                    <h3 className="text-[16px] font-semibold text-foreground truncate">
                      {exp.note || getCategoryLabel(exp.category)}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                      {formatCurrency(exp.amountMinor, exp.currency)} · {exp.currency}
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
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between self-stretch shrink-0 gap-3">
                  <div className={`h-12 w-12 rounded-xl border border-border flex items-center justify-center ${getCategoryColor(exp.category)}`}>
                    {getCategoryIcon(exp.category)}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/transactions/${exp._id}/edit`)}
                      className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-[#0B70E0] hover:border-[#0B70E0]/40 transition-colors"
                      aria-label="Edit expense"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exp._id, exp.note || exp.category)}
                      disabled={deletingId === exp._id}
                      className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
                      aria-label="Delete expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {pagination && pagination.pages > 1 && (
              <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground">
                <span>Page {pagination.page} of {pagination.pages} ({pagination.total} total)</span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                  <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Expense"
        description={`Delete "${deleteTarget?.label || ''}"? This action cannot be undone.`}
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
