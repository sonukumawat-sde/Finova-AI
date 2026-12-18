'use client';

import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

export interface CardProps {
  className?: string;
  children: ReactNode;
}

export const Card = React.forwardRef<
  HTMLDivElement,
  CardProps>
(({ className, children, ...props }, ref) => {
  return (
    <div
      className={cn(
        'rounded-lg border bg-white p-6 shadow-sm',
        'dark:border-gray-700 dark:bg-gray-800',
        className,
      )}
      {...props}
      ref={ref}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';