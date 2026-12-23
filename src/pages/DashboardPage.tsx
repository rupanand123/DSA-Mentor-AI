import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';
import { AnalysesTable } from '@/src/features/dashboard/AnalysesTable';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { StoredAnalysis } from '@/src/types/dsa';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    analyses,
    loadingAnalyses,
    analysesError,
    toggleSaved,
    removeAnalysis,
    signInWithGoogle,
  } = useAuth();
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);
  const resetProblem = useWorkspaceStore((s) => s.resetProblem);

  const stats = useMemo(() => {
    const savedCount = analyses.filter((a) => a.saved).length;
    const topicSet = new Set<string>();
    const langCounts: Record<string, number> = {};
    for (const row of analyses) {
      for (const t of row.topics) topicSet.add(t);
      langCounts[row.language] = (langCounts[row.language] || 0) + 1;
    }
    const topLangKey = Object.entries(langCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const topLanguage = topLangKey
      ? LANGUAGE_META[topLangKey as keyof typeof LANGUAGE_META]?.label || topLangKey
      : '—';

    return {
      total: analyses.length,
      saved: savedCount,
      topics: topicSet.size,
      topLanguage,
    };
  }, [analyses]);

  const handleOpen = (record: StoredAnalysis) => {
    loadStoredAnalysis(record);
    navigate('/solve');
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
          <div>
            <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">Dashboard</h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Recent problem analyses and workspace totals from your records.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!user && (
              <Button type="button" variant="secondary" size="sm" onClick={() => void signInWithGoogle()}>
                Sign in with Google
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => {
                resetProblem();
                navigate('/solve');
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Analyze problem</span>
            </Button>
          </div>
        </div>

        {/* Plain hairline-separated counters computed strictly from real data */}
        <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] sm:grid-cols-4">
          {[
            { label: 'Analyzed problems', value: String(stats.total) },
            { label: 'Saved problems', value: String(stats.saved) },
            { label: 'Topics covered', value: String(stats.topics) },
            { label: 'Most used language', value: stats.topLanguage },
          ].map((item) => (
            <div key={item.label} className="px-4 py-3">
              <div className="text-[11px] text-[var(--text-muted)]">{item.label}</div>
              <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-[var(--text-primary)]">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {analysesError && (
          <Alert variant="error">
            <div>
              <AlertTitle>Could not load cloud records</AlertTitle>
              <AlertDescription>{analysesError}</AlertDescription>
            </div>
          </Alert>
        )}

        {loadingAnalyses ? (
          <div className="space-y-2 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <AnalysesTable
            data={analyses}
            emptyMessage={
              user
                ? 'No analyses yet. Open the Solve workspace to analyze your first DSA problem.'
                : 'Sign in with Google to sync saved problems, or open Solve to analyze problems right away.'
            }
            emptyActionLabel="Open Solve workspace"
            onEmptyAction={() => navigate('/solve')}
            onOpen={handleOpen}
            onToggleSaved={(record) => {
              void toggleSaved(record.id, !record.saved).catch((err: Error) =>
                toast.error(err.message)
              );
            }}
            onDelete={(record) => {
              void removeAnalysis(record.id)
                .then(() => toast.success('Removed analysis'))
                .catch((err: Error) => toast.error(err.message));
            }}
          />
        )}
      </div>
    </div>
  );
}
