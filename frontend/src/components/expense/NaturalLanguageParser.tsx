'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';
import { ExpenseService, ParsedExpense } from '@/services/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency, getCategoryColor, getCategoryIcon, CATEGORIES } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface NaturalLanguageParserProps {
  onParseSuccess?: (parsed: ParsedExpense) => void;
  onSaveExpense?: (expense: ParsedExpense) => Promise<void>;
}

export function NaturalLanguageParser({ onParseSuccess, onSaveExpense }: NaturalLanguageParserProps) {
  const [inputText, setInputText] = useState('');
  const [parsedExpense, setParsedExpense] = useState<ParsedExpense | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const parseMutation = useMutation({
    mutationFn: (message: string) => ExpenseService.parseExpense(message),
    onSuccess: (data) => {
      setParsedExpense(data);
      setShowPreview(true);
      onParseSuccess?.(data);
    },
    onError: (error) => {
      console.error('Parse failed:', error);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (expense: ParsedExpense) => {
      if (onSaveExpense) {
        await onSaveExpense(expense);
      }
    },
    onSuccess: () => {
      setInputText('');
      setParsedExpense(null);
      setShowPreview(false);
    },
  });

  const handleParse = () => {
    if (!inputText.trim()) return;
    parseMutation.mutate(inputText.trim());
  };

  const handleSave = () => {
    if (parsedExpense) {
      saveMutation.mutate(parsedExpense);
    }
  };

  const handleDismiss = () => {
    setParsedExpense(null);
    setShowPreview(false);
  };

  const getCategoryLabel = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category);
    return cat ? cat.label : category;
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Natural Language Expense Entry
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Type naturally, e.g. 'Spent 250 on lunch at cafe today' or 'Paid 1500 for grocery shopping yesterday'"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={3}
            className="resize-none"
            disabled={parseMutation.isPending}
          />
          <Button
            onClick={handleParse}
            disabled={!inputText.trim() || parseMutation.isPending}
            className="w-full"
            size="lg"
          >
            {parseMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Parsing...
              </>
            ) : (
              'Parse with AI'
            )}
          </Button>
        </CardContent>
      </Card>

      {showPreview && parsedExpense && (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Parsed Expense Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Amount</label>
                <p className="text-lg font-semibold">
                  {formatCurrency(parsedExpense.amount, 'INR')}
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Category</label>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(parsedExpense.category)}`}
                  >
                    {getCategoryIcon(parsedExpense.category)}
                    {getCategoryLabel(parsedExpense.category)}
                  </span>
                  {parsedExpense.requiresConfirmation && (
                    <AlertCircle className="h-3 w-3 text-yellow-500" title="Category needs confirmation" />
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Date</label>
                <p>{new Date(parsedExpense.date).toLocaleDateString()}</p>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Note</label>
                <p className="truncate max-w-[150px]">{parsedExpense.note}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <Button variant="ghost" onClick={handleDismiss}>
                Dismiss
              </Button>
              <Button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Expense'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!showPreview && !parseMutation.isPending && (
        <div className="text-center py-8 text-muted-foreground">
          <Sparkles className="mx-auto h-12 w-12 opacity-30" />
          <p className="mt-2">Type your expense in natural language and let AI parse it for you</p>
        </div>
      )}
    </div>
  );
}