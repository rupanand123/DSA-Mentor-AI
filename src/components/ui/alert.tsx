import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const alertVariants = cva(
  'relative w-full rounded-[4px] border px-3 py-2.5 text-[13px] flex items-start gap-2.5',
  {
    variants: {
      variant: {
        default: 'bg-[var(--bg-panel)] border-[var(--border-default)] text-[var(--text-primary)]',
        error:
          'bg-[var(--status-error-bg)] border-[var(--status-error)]/35 text-[var(--status-error)]',
        warning:
          'bg-[var(--status-warning-bg)] border-[var(--status-warning)]/35 text-[var(--status-warning)]',
        success:
          'bg-[var(--status-success-bg)] border-[var(--status-success)]/35 text-[var(--status-success)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export function Alert({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  return <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 className={cn('font-medium leading-tight', className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn('text-[12px] leading-relaxed opacity-90 mt-0.5', className)} {...props} />;
}
