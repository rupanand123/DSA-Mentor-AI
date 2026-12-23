import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';

export function CopyButton({
  text,
  label = 'Copy',
  size = 'xs',
}: {
  text: string;
  label?: string;
  size?: 'xs' | 'sm' | 'icon';
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Clipboard permission denied');
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      onClick={handleCopy}
      aria-label={label}
      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {size !== 'icon' && <span>{copied ? 'Copied' : label}</span>}
    </Button>
  );
}
