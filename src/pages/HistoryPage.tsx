import { Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { LANGUAGE_META } from '@/src/lib/constants';
import { formatDateGroup, formatTimeShort } from '@/src/lib/utils';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { StoredAnalysis } from '@/src/types/dsa';

export function HistoryPage() {
  const navigate = useNavigate();
  const { user, analyses, clearHistory, removeAnalysis, signInWithGoogle } = useAuth();
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, StoredAnalysis[]>();
    for (const item of analyses) {
      const label = formatDateGroup(item.updatedAt);
      const bucket = map.get(label) ?? [];
      bucket.push(item);
      map.set(label, bucket);
    }
    return Array.from(map.entries());
  }, [analyses]);

  const unsavedCount = analyses.filter((a) => !a.saved).length;

  const handleClear = () => {
    void clearHistory()
      .then(() => {
        setConfirmOpen(false);
        toast.success('Cleared unsaved history');
      })
      .catch((err: Error) => toast.error(err.message));
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
          <div>
            <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">History</h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Past analyses grouped by date. Saved problems are preserved when clearing history.
            </p>
          </div>
          {unsavedCount > 0 && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear history ({unsavedCount})</span>
            </Button>
          )}
        </div>

        {groups.length === 0 ? (
          <div className="rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <EmptyState
              message={
                user
                  ? 'No analysis history recorded yet.'
                  : 'Sign in with Google to retain your analysis history across sessions.'
              }
              actionLabel={user ? 'Open Solve workspace' : 'Sign in with Google'}
              onAction={() => {
                if (user) navigate('/solve');
                else void signInWithGoogle();
              }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map(([dateLabel, items]) => (
              <section key={dateLabel} className="space-y-1.5">
                <h2 className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  {dateLabel}
                </h2>
                <div className="rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>Problem</TableHead>
                        <TableHead>Platform</TableHead>
                        <TableHead>Language</TableHead>
                        <TableHead>Optimal Time</TableHead>
                        <TableHead className="w-16" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="font-mono text-[12px] tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                            {formatTimeShort(row.updatedAt)}
                          </TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={() => {
                                loadStoredAnalysis(row);
                                navigate('/solve');
                              }}
                              className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline cursor-pointer text-left"
                            >
                              {row.title}
                            </button>
                          </TableCell>
                          <TableCell className="text-[12px] text-[var(--text-secondary)]">
                            {row.platform}
                          </TableCell>
                          <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                            {LANGUAGE_META[row.language].label}
                          </TableCell>
                          <TableCell className="font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                            {row.optimalTimeComplexity || '—'}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label={`Delete ${row.title}`}
                              onClick={() => {
                                void removeAnalysis(row.id)
                                  .then(() => toast.success('Entry deleted'))
                                  .catch((err: Error) => toast.error(err.message));
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear unsaved history?</DialogTitle>
            <DialogDescription>
              This removes {unsavedCount} unsaved analysis records. Bookmarked problems in Saved will remain untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={handleClear}>
              Clear history
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
