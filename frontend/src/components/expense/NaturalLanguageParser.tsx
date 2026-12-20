import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2, CheckCircle2, AlertCircle, Sparkles, Cpu, Info } from 'lucide-react';
import { ExpenseService, ParsedExpense } from '@/services/expense';
import { getErrorMessage } from '@/services/api';
import { Button, Input, Textarea, Card, CardContent } from '@/components/ui';
import { formatCurrency, CATEGORIES } from '@/lib/utils';

interface NaturalLanguageParserProps {
  onParseSuccess?: (parsed: ParsedExpense) => void;
  onSaveExpense?: (expense: ParsedExpense) => Promise<void>;
}

const PARSER_LABELS: Record<string, string> = {
  'groq+ml': 'Groq LLM + ML Classifier',
  ml: 'FastAPI ML Model',
  groq: 'Groq LLM',
  deterministic: 'Fallback Parser',
};

export function NaturalLanguageParser({ onParseSuccess, onSaveExpense }: NaturalLanguageParserProps) {
  const [inputText, setInputText] = useState('');
  const [parsedExpense, setParsedExpense] = useState<ParsedExpense | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: mlStatus } = useQuery({
    queryKey: ['ml-status'],
    queryFn: () => ExpenseService.getMLStatus(),
    staleTime: 30_000,
    retry: false,
  });

  const parseMutation = useMutation({
    mutationFn: (message: string) => ExpenseService.parseExpense(message),
    onSuccess: (data) => {
      setErrorMsg(null);
      setParsedExpense(data);
      onParseSuccess?.(data);
    },
    onError: (err) => setErrorMsg(getErrorMessage(err, 'Failed to parse expense message')),
  });

  const saveMutation = useMutation({
    mutationFn: async (expense: ParsedExpense) => {
      if (!onSaveExpense) {
        throw new Error('Save handler is not configured.');
      }
      await onSaveExpense(expense);
    },
    onSuccess: () => {
      setInputText('');
      setParsedExpense(null);
      setErrorMsg(null);
    },
    onError: (err) => setErrorMsg(getErrorMessage(err, 'Failed to save expense')),
  });

  const handleParse = () => {
    if (!inputText.trim()) return;
    setErrorMsg(null);
    parseMutation.mutate(inputText.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleParse();
    }
  };

  const handleSave = () => {
    if (!parsedExpense || parsedExpense.amount <= 0) {
      setErrorMsg('Please enter a valid positive amount before saving.');
      return;
    }
    saveMutation.mutate(parsedExpense);
  };

  const examples = [
    'Spent 250 on lunch at cafe today',
    'Paid 1500 for grocery shopping yesterday',
    'Uber ride to airport 680',
    'Netflix subscription 649',
  ];

  const getCategoryLabel = (val: string) =>
    CATEGORIES.find((c) => c.value === val)?.label || val;

  return (
    <div className="space-y-6">
      {/* EXACT UNSTOP "Speak AI" Two-Tone Pale Periwinkle Hero Banner */}
      <div className="unstop-ai-banner rounded-2xl p-6 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-lg">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.12] text-[#111827] dark:text-white">
            Finova AI
            <span className="block text-[#0B70E0]">Expense Parser</span>
          </h2>
          <p className="text-sm text-[#4B5563] dark:text-muted-foreground">
            Extract amount, category, date, and note from natural language in seconds.
          </p>
        </div>

        {/* Clean Minimal White Bubble Cluster (echoing Speak AI's right-side chips) */}
        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          {['Groq LLM', 'TF-IDF + NB', '12 Categories', 'Smart Fallback'].map((label) => (
            <div
              key={label}
              className="rounded-2xl bg-white dark:bg-card border border-[#E2E8F5] dark:border-border px-4 py-3 text-xs font-semibold text-[#111827] dark:text-foreground text-center shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)]"
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Header row with status pill (exact Speak AI "Start Practicing" + Credits pill) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-foreground">Start Parsing</h3>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF4FC] dark:bg-secondary border border-[#DCE7F6] dark:border-border px-3.5 py-1.5 text-xs font-medium text-[#111827] dark:text-foreground">
          <Cpu className="h-3.5 w-3.5 text-[#0B70E0]" />
          <span>{mlStatus?.online ? 'ML Classifier' : 'Engine Status'}</span>
          <Info className="h-3 w-3 text-muted-foreground" />
          <span className="rounded-full bg-card px-2 py-0.5 font-bold tabular-nums">
            {mlStatus?.online ? 'Online · 12 Cats' : 'Standby'}
          </span>
        </div>
      </div>

      {/* Outer Ice-Blue Framed White Input Card (exact Speak AI card treatment) */}
      <div className="rounded-2xl bg-[#EEF4FC] dark:bg-secondary/40 border border-[#DCE7F6] dark:border-border p-3">
        <Card className="border-0 shadow-none">
          <CardContent className="p-5 sm:p-6 space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                {errorMsg}
              </div>
            )}

            <Textarea
              id="nl-parser-input"
              name="expenseText"
              placeholder="e.g. Spent 250 on lunch at cafe today — or Paid 1500 for groceries yesterday"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={3}
              aria-label="Describe your expense in natural language"
              className="resize-none rounded-xl border-border text-[15px] p-4 focus-visible:ring-[#0B70E0]"
              disabled={parseMutation.isPending}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {examples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setInputText(ex)}
                    className="text-xs px-3 py-1.5 rounded-full border border-border bg-[#F9FAFB] dark:bg-secondary hover:bg-[#F0F7FF] hover:border-[#0B70E0]/40 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {ex}
                  </button>
                ))}
              </div>

              <Button
                onClick={handleParse}
                disabled={!inputText.trim() || parseMutation.isPending}
                className="px-7 h-10 shrink-0 gap-2"
              >
                {parseMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Parsing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Start Parse
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clean White Review Card */}
      {parsedExpense && (
        <div className="rounded-2xl bg-[#EEF4FC] dark:bg-secondary/40 border border-[#C9DCF5] dark:border-border p-3 animate-fadeIn">
          <Card className="border-0 shadow-none">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                  <span>Parsed Result — Review &amp; Save</span>
                </div>
                {parsedExpense.parser && (
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                    {PARSER_LABELS[parsedExpense.parser] || parsedExpense.parser}
                  </span>
                )}
              </div>

              {parsedExpense.mlPrediction && parsedExpense.mlPrediction.topCategories.length > 0 && (
                <div className="rounded-xl bg-[#F9FAFB] dark:bg-secondary/50 border border-border p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">
                      ML Confidence · <strong className="text-foreground capitalize">{getCategoryLabel(parsedExpense.mlPrediction.category)}</strong>
                    </span>
                    <span className="font-bold text-[#0B70E0] tabular-nums">
                      {(parsedExpense.mlPrediction.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B70E0] transition-all duration-500"
                      style={{ width: `${Math.min(100, parsedExpense.mlPrediction.confidence * 100)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {parsedExpense.mlPrediction.topCategories.map((item) => (
                      <button
                        key={item.category}
                        type="button"
                        aria-pressed={parsedExpense.category === item.category}
                        onClick={() =>
                          setParsedExpense({ ...parsedExpense, category: item.category, requiresConfirmation: false })
                        }
                        className={`text-xs px-3 py-1 rounded-full border transition-colors tabular-nums ${
                          parsedExpense.category === item.category
                            ? 'bg-[#0B70E0] text-white border-[#0B70E0]'
                            : 'bg-card border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {getCategoryLabel(item.category)} ({(item.probability * 100).toFixed(0)}%)
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="parsed-amount" className="text-xs font-medium text-muted-foreground">
                    Amount ({formatCurrency(Math.round(parsedExpense.amount * 100), parsedExpense.currency || 'INR')})
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="parsed-amount"
                      name="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="rounded-xl font-semibold tabular-nums flex-1"
                      value={parsedExpense.amount || ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        setParsedExpense({ ...parsedExpense, amount: v === '' ? 0 : parseFloat(v) || 0 });
                      }}
                    />
                    <select
                      id="parsed-currency"
                      name="currency"
                      aria-label="Currency"
                      value={parsedExpense.currency || 'INR'}
                      onChange={(e) => setParsedExpense({ ...parsedExpense, currency: e.target.value })}
                      className="flex h-10 w-24 rounded-xl border border-input bg-card px-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="AED">AED</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parsed-category" className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    Category
                    {parsedExpense.requiresConfirmation && <AlertCircle className="h-3.5 w-3.5 text-amber-500" />}
                  </label>
                  <select
                    id="parsed-category"
                    name="category"
                    value={parsedExpense.category}
                    onChange={(e) =>
                      setParsedExpense({ ...parsedExpense, category: e.target.value, requiresConfirmation: false })
                    }
                    className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parsed-date" className="text-xs font-medium text-muted-foreground">Date</label>
                  <Input id="parsed-date" name="date" type="date" className="rounded-xl" value={parsedExpense.date} onChange={(e) => setParsedExpense({ ...parsedExpense, date: e.target.value })} />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="parsed-note" className="text-xs font-medium text-muted-foreground">Note</label>
                  <Input id="parsed-note" name="note" className="rounded-xl" value={parsedExpense.note} onChange={(e) => setParsedExpense({ ...parsedExpense, note: e.target.value })} />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button variant="ghost" onClick={() => setParsedExpense(null)}>Dismiss</Button>
                <Button onClick={handleSave} disabled={saveMutation.isPending} className="px-6">
                  {saveMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Expense
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
