import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Skeleton } from '@/src/components/ui/skeleton';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { StoredAnalysis } from '@/src/types/dsa';

export function SidePanelContent({ onNavigateItem }: { onNavigateItem?: () => void }) {
  const navigate = useNavigate();
  const { user, analyses, loadingAnalyses, signInWithGoogle } = useAuth();
  const currentAnalysisId = useWorkspaceStore((s) => s.currentAnalysisId);
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);
  const resetProblem = useWorkspaceStore((s) => s.resetProblem);

  const [filter, setFilter] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const filtered = analyses.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        item.topics.some((t) => t.toLowerCase().includes(q))
      );
    });

    const map = new Map<string, StoredAnalysis[]>();
    for (const item of filtered) {
      const topic = item.topics[0] || 'Uncategorized';
      const arr = map.get(topic) ?? [];
      arr.push(item);
      map.set(topic, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [analyses, filter]);

  const toggleGroup = (name: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const openRecord = (record: StoredAnalysis) => {
    loadStoredAnalysis(record);
    navigate('/solve');
    onNavigateItem?.();
  };

  return (
    <div className="flex h-full w-full flex-col bg-[var(--bg-panel)]">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3">
        <span className="text-[11px] font-semibold tracking-wide text-[var(--text-secondary)]">
          Explorer
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => {
            resetProblem();
            navigate('/solve');
            onNavigateItem?.();
          }}
          aria-label="New problem"
          className="h-6 w-6"
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="border-b border-[var(--border-subtle)] p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter problems or topics..."
            className="h-7 pl-7 text-[12px]"
            aria-label="Filter problems"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-1.5 py-2">
        {loadingAnalyses ? (
          <div className="space-y-2 px-1.5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-5/6" />
            <Skeleton className="h-5 w-24 mt-3" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : grouped.length === 0 ? (
          <div className="space-y-2.5 px-2 py-4 text-[12px] text-[var(--text-muted)]">
            <p>
              {filter.trim()
                ? 'No matching problems found.'
                : user
                  ? 'Analyze a problem in Solve to populate your explorer tree.'
                  : 'Problems you analyze appear here. Sign in to sync across devices.'}
            </p>
            {!user && !filter.trim() && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => void signInWithGoogle()}
              >
                Sign in with Google
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {grouped.map(([topic, items]) => {
              const isCollapsed = Boolean(collapsedGroups[topic]);
              return (
                <div key={topic}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(topic)}
                    className="flex w-full items-center gap-1 rounded-[3px] px-1.5 py-1 text-left text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    )}
                    {isCollapsed ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    ) : (
                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{topic}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {items.length}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="ml-3 border-l border-[var(--border-subtle)] pl-1.5">
                      {items.map((record) => {
                        const active = record.id === currentAnalysisId;
                        return (
                          <button
                            key={record.id}
                            type="button"
                            onClick={() => openRecord(record)}
                            className={`flex w-full items-center gap-1.5 rounded-[3px] px-1.5 py-1 text-left text-[12px] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--bg-selected)] text-[var(--text-primary)] font-medium'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                            <span className="min-w-0 flex-1 truncate">{record.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact mobile nav links inside drawer */}
      <div className="border-t border-[var(--border-subtle)] p-2 md:hidden">
        <div className="grid grid-cols-2 gap-1">
          {[
            { to: '/', label: 'Dashboard' },
            { to: '/solve', label: 'Solve' },
            { to: '/chat', label: 'Chat' },
            { to: '/playground', label: 'Playground' },
            { to: '/topics', label: 'Topics' },
            { to: '/saved', label: 'Saved' },
            { to: '/history', label: 'History' },
            { to: '/settings', label: 'Settings' },
          ].map((item) => (
            <Button
              key={item.to}
              type="button"
              variant="ghost"
              size="xs"
              className="justify-start"
              onClick={() => {
                navigate(item.to);
                onNavigateItem?.();
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SidePanel() {
  const open = useWorkspaceStore((s) => s.sidePanelOpen);
  if (!open) return null;

  return (
    <aside className="hidden w-[240px] shrink-0 border-r border-[var(--border-default)] md:flex">
      <SidePanelContent />
    </aside>
  );
}
