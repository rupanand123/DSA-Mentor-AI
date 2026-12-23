import { Download } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { Button } from '@/src/components/ui/button';
import { AnalysesTable } from '@/src/features/dashboard/AnalysesTable';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';

export function SavedPage() {
  const navigate = useNavigate();
  const { user, analyses, toggleSaved, removeAnalysis, signInWithGoogle } = useAuth();
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);

  const savedRows = useMemo(() => analyses.filter((a) => a.saved), [analyses]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(savedRows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dsa-mentor-saved-problems.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported saved problems as JSON');
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
          <div>
            <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">Saved Problems</h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Bookmarked analyses stored in your account.
            </p>
          </div>
          {savedRows.length > 0 && (
            <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </Button>
          )}
        </div>

        <AnalysesTable
          data={savedRows}
          emptyMessage={
            user
              ? 'No bookmarked problems yet. Use the bookmark action in Solve or Dashboard to save problems here.'
              : 'Sign in with Google to save and sync problems across devices.'
          }
          emptyActionLabel={user ? 'Open Solve workspace' : 'Sign in with Google'}
          onEmptyAction={() => {
            if (user) {
              navigate('/solve');
            } else {
              void signInWithGoogle();
            }
          }}
          onOpen={(record) => {
            loadStoredAnalysis(record);
            navigate('/solve');
          }}
          onToggleSaved={(record) => {
            void toggleSaved(record.id, false)
              .then(() => toast.success('Removed from saved'))
              .catch((err: Error) => toast.error(err.message));
          }}
          onDelete={(record) => {
            void removeAnalysis(record.id)
              .then(() => toast.success('Deleted problem'))
              .catch((err: Error) => toast.error(err.message));
          }}
        />
      </div>
    </div>
  );
}
