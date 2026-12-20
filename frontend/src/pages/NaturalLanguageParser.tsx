import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import { NaturalLanguageParser } from '@/components/expense/NaturalLanguageParser';
import ExpenseService, { ParsedExpense } from '@/services/expense';
import { useAuth } from '@/providers/AuthProvider';

export default function NaturalLanguageParserPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const handleSaveExpense = async (parsed: ParsedExpense) => {
    await ExpenseService.createExpense({
      note: parsed.note || `${parsed.category} expense`,
      amount: parsed.amount,
      currency: parsed.currency || user?.currency || 'INR',
      category: parsed.category,
      date: parsed.date,
    });
    toast.success('Expense saved!');
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['budget-status'] });
    navigate('/transactions');
  };

  return (
    <AppLayout breadcrumb="Finova AI">
      <NaturalLanguageParser onSaveExpense={handleSaveExpense} />
    </AppLayout>
  );
}
