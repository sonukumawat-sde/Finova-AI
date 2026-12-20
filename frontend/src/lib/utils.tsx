import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  UtensilsCrossed,
  Car,
  ShoppingBag,
  ShoppingCart,
  Gamepad2,
  FileText,
  HeartPulse,
  GraduationCap,
  Plane,
  MoreHorizontal,
  Home,
  Zap,
} from 'lucide-react';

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

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatAxisAmount(value: number): string {
  if (Math.abs(value) >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(0)}k`;
  return String(value);
}

export interface CategoryOption {
  value: string;
  label: string;
  color: string;
  hex: string;
  icon: React.ReactNode;
}

/* Vibrant Unstop-style pastel badges mapped to Finova's 12 categories */
export const CATEGORIES: CategoryOption[] = [
  { value: 'food', label: 'Food', hex: '#F97316', color: 'text-[#C2410C] bg-[#FFF1E6] dark:text-orange-300 dark:bg-orange-500/20', icon: <UtensilsCrossed className="h-3.5 w-3.5" /> },
  { value: 'groceries', label: 'Groceries', hex: '#10B981', color: 'text-[#047857] bg-[#E6F8EE] dark:text-emerald-300 dark:bg-emerald-500/20', icon: <ShoppingCart className="h-3.5 w-3.5" /> },
  { value: 'transport', label: 'Transport', hex: '#0073E6', color: 'text-[#1C4980] bg-[#E8F3FF] dark:text-sky-300 dark:bg-sky-500/20', icon: <Car className="h-3.5 w-3.5" /> },
  { value: 'shopping', label: 'Shopping', hex: '#7C3AED', color: 'text-[#5B21B6] bg-[#F1ECFF] dark:text-violet-300 dark:bg-violet-500/20', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
  { value: 'entertainment', label: 'Entertainment', hex: '#E11D48', color: 'text-[#BE123C] bg-[#FFEBF0] dark:text-rose-300 dark:bg-rose-500/20', icon: <Gamepad2 className="h-3.5 w-3.5" /> },
  { value: 'health', label: 'Health', hex: '#14B8A6', color: 'text-[#0F766E] bg-[#E6FAF7] dark:text-teal-300 dark:bg-teal-500/20', icon: <HeartPulse className="h-3.5 w-3.5" /> },
  { value: 'education', label: 'Education', hex: '#2563EB', color: 'text-[#1D4ED8] bg-[#EBF1FF] dark:text-blue-300 dark:bg-blue-500/20', icon: <GraduationCap className="h-3.5 w-3.5" /> },
  { value: 'rent', label: 'Rent', hex: '#1C4980', color: 'text-[#1C4980] bg-[#E6ECF5] dark:text-blue-200 dark:bg-blue-900/40', icon: <Home className="h-3.5 w-3.5" /> },
  { value: 'bills', label: 'Bills', hex: '#D99100', color: 'text-[#925E00] bg-[#FFF7DB] dark:text-amber-300 dark:bg-amber-500/20', icon: <FileText className="h-3.5 w-3.5" /> },
  { value: 'utilities', label: 'Utilities', hex: '#F1C035', color: 'text-[#855B00] bg-[#FFF8E1] dark:text-yellow-300 dark:bg-yellow-500/20', icon: <Zap className="h-3.5 w-3.5" /> },
  { value: 'travel', label: 'Travel', hex: '#0EA5E9', color: 'text-[#0369A1] bg-[#E5F6FF] dark:text-cyan-300 dark:bg-cyan-500/20', icon: <Plane className="h-3.5 w-3.5" /> },
  { value: 'other', label: 'Other', hex: '#64748B', color: 'text-[#334155] bg-[#F1F5F9] dark:text-slate-300 dark:bg-slate-500/20', icon: <MoreHorizontal className="h-3.5 w-3.5" /> },
];

export const CHART_COLORS = [
  '#1C4980', '#0073E6', '#10B981', '#F1C035',
  '#7C3AED', '#F97316', '#E11D48', '#14B8A6',
  '#2563EB', '#0EA5E9', '#D99100', '#64748B',
];

export function getCategoryColor(category: string): string {
  const cat = CATEGORIES.find((c) => c.value === category);
  return cat ? cat.color : CATEGORIES[CATEGORIES.length - 1].color;
}

export function getCategoryHex(category: string): string {
  const cat = CATEGORIES.find((c) => c.value === category);
  return cat ? cat.hex : '#64748B';
}

export function getCategoryIcon(category: string): React.ReactNode {
  const cat = CATEGORIES.find((c) => c.value === category);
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
