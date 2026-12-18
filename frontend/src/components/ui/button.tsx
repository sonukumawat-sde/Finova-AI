'use client';

import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  ButtonProps>
(({ className, asChild, children, ...props }, ref) => {
  const Comp = asChild ? props.asChild || 'button' : 'button';

  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
        'hover:bg-primary/90 hover:text-primary-foreground',
        'bg-primary text-primary-foreground',
        'active:bg-primary/80',
        'shadow-sm',
        className,
      )}
      {...props}
      ref={ref}
    >
      {children}
    </Comp>
  );
});

Button.displayName = 'Button';