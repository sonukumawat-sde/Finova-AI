import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { UtensilsCrossed, Car, ShoppingBag, Gamepad2, FileText, HeartPulse, GraduationCap, Plane, MoreHorizontal } from 'lucide-react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amountMinor: number, currency = 'INR'): string {
  const amount = amountMinor / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(d);
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

export interface CategoryOption {
  value: string;
  label: string;
  color: string;
  icon: React.ReactNode;
}

export const CATEGORIES: CategoryOption[] = [
  { value: 'food', label: 'Food', color: 'text-emerald-500 bg-emerald-500/10', icon: <UtensilsCrossed className="h-3 w-3" /> },
  { value: 'groceries', label: 'Groceries', color: 'text-green-500 bg-green-500/10', icon: <ShoppingBag className="h-3 w-3" /> },
  { value: 'transport', label: 'Transport', color: 'text-sky-500 bg-sky-500/10', icon: <Car className="h-3 w-3" /> },
  { value: 'shopping', label: 'Shopping', color: 'text-purple-500 bg-purple-500/10', icon: <ShoppingBag className="h-3 w-3" /> },
  { value: 'entertainment', label: 'Entertainment', color: 'text-pink-500 bg-pink-500/10', icon: <Gamepad2 className="h-3 w-3" /> },
  { value: 'health', label: 'Health', color: 'text-red-500 bg-red-500/10', icon: <HeartPulse className="h-3 w-3" /> },
  { value: 'education', label: 'Education', color: 'text-indigo-500 bg-indigo-500/10', icon: <GraduationCap className="h-3 w-3" /> },
  { value: 'rent', label: 'Rent', color: 'text-amber-500 bg-amber-500/10', icon: <FileText className="h-3 w-3" /> },
  { value: 'bills', label: 'Bills', color: 'text-orange-500 bg-orange-500/10', icon: <FileText className="h-3 w-3" /> },
  { value: 'utilities', label: 'Utilities', color: 'text-orange-500 bg-orange-500/10', icon: <FileText className="h-3 w-3" /> },
  { value: 'travel', label: 'Travel', color: 'text-teal-500 bg-teal-500/10', icon: <Plane className="h-3 w-3" /> },
  { value: 'other', label: 'Other', color: 'text-slate-500 bg-slate-500/10', icon: <MoreHorizontal className="h-3 w-3" /> },
];

export function getCategoryColor(category: string): string {
  const cat = CATEGORIES.find(c => c.value === category);
  return cat ? cat.color : CATEGORIES[CATEGORIES.length - 1].color;
}

export function getCategoryIcon(category: string): React.ReactNode {
  const cat = CATEGORIES.find(c => c.value === category);
  return cat ? cat.icon : CATEGORIES[CATEGORIES.length - 1].icon;
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}