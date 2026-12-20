import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        className={cn(
          'inline-flex items-center justify-center rounded-full text-sm font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none',
          variant === 'default' && 'bg-[#0B70E0] text-white hover:bg-[#0960C4] disabled:bg-[#DCE7F6] disabled:text-[#4B617F] dark:disabled:bg-secondary dark:disabled:text-muted-foreground disabled:opacity-100',
          variant === 'secondary' && 'bg-secondary text-foreground hover:bg-[#E5E7EB] dark:hover:bg-secondary/80',
          variant === 'outline' && 'border border-border bg-card text-foreground hover:bg-secondary',
          variant === 'ghost' && 'hover:bg-secondary hover:text-foreground text-muted-foreground',
          variant === 'destructive' && 'bg-destructive text-destructive-foreground hover:opacity-90',
          variant === 'link' && 'text-[#0B70E0] underline-offset-4 hover:underline rounded-none',
          size === 'default' && 'h-10 py-2 px-5',
          size === 'sm' && 'h-8 py-1.5 px-3.5 text-xs',
          size === 'lg' && 'h-11 px-6 text-sm',
          size === 'icon' && 'h-9 w-9',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
