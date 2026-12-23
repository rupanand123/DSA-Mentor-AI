import { CopyButton } from '@/src/components/shared/CopyButton';
import { cn } from '@/src/lib/utils';

export function CodeBlock({
  code,
  title,
  className,
}: {
  code: string;
  title?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-canvas)]',
        className
      )}
    >
      <div className="flex h-7 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5">
        <span className="font-mono text-[11px] text-[var(--text-muted)] truncate">
          {title || 'pseudocode'}
        </span>
        <CopyButton text={code} size="xs" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-[1.55] text-[var(--text-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
