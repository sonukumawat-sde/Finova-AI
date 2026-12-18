'use client';

import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  asChild?: boolean;
}

export const Input = React.forwardRef<
  HTMLInputElement,
  InputProps>
(({ className, asChild, ...props }, ref) => {
  const Comp = asChild ? props.asChild || 'input' : 'input';

  return (
    <Comp
      className={cn(
        'block w-full rounded-md border border-gray-400 bg-gray-50 p-2.5 text-sm shadow-sm placeholder-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-50 transition-colors',
        'dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-500',
        className,
      )}
      {...props}
      ref={ref}
    >
      {children}
    </Comp>
  );
});

Input.displayName = 'Input';