import * as React from 'react';
import { cn } from '@/src/lib/utils';

export function Kbd({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border border-[var(--border-default)] bg-[var(--bg-panel)] px-1 font-mono text-[10px] font-medium leading-none text-[var(--text-muted)]',
        className
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
