import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { DSA_TOPICS } from '@/src/lib/constants';
import { formatShortDate } from '@/src/lib/utils';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';

export function TopicsPage() {
  const navigate = useNavigate();
  const { analyses } = useAuth();
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);
  const setProblemText = useWorkspaceStore((s) => s.setProblemText);

  const [filter, setFilter] = useState('');
  const [selectedName, setSelectedName] = useState<string>(DSA_TOPICS[0].name);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of analyses) {
      for (const topic of row.topics) {
        const key = topic.toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return map;
  }, [analyses]);

  const filteredTopics = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return DSA_TOPICS.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q)
    );
  }, [filter]);

  const activeTopic = DSA_TOPICS.find((t) => t.name === selectedName) ?? DSA_TOPICS[0];
  const matchingProblems = useMemo(
    () =>
      analyses.filter((a) =>
        a.topics.some((t) => t.toLowerCase() === activeTopic.name.toLowerCase())
      ),
    [analyses, activeTopic]
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--bg-canvas)] lg:flex-row">
      {/* Left list/table of all 25 topics */}
      <div className="flex min-h-0 flex-1 flex-col border-b border-[var(--border-default)] bg-[var(--bg-surface)] lg:border-b-0 lg:border-r">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] px-4 py-3">
          <div>
            <h1 className="text-[15px] font-semibold text-[var(--text-primary)]">DSA Topics</h1>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {DSA_TOPICS.length} core topics matched against your analyses.
            </p>
          </div>
          <div className="relative w-full max-w-[240px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter topics..."
              className="h-7 pl-8 text-[12px]"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Topic</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Problems</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTopics.map((topic) => {
                const count = counts.get(topic.name.toLowerCase()) || 0;
                const active = topic.name === activeTopic.name;
                return (
                  <TableRow
                    key={topic.name}
                    onClick={() => setSelectedName(topic.name)}
                    className={`cursor-pointer ${active ? 'bg-[var(--bg-selected)]' : ''}`}
                  >
                    <TableCell className="font-medium">{topic.name}</TableCell>
                    <TableCell className="text-[12px] text-[var(--text-secondary)]">
                      {topic.category}
                    </TableCell>
                    <TableCell className="text-right font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                      {count}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Right detail panel */}
      <div className="flex w-full shrink-0 flex-col overflow-y-auto bg-[var(--bg-canvas)] p-4 lg:w-[400px] xl:w-[440px]">
        <div className="space-y-4">
          <div className="space-y-1 border-b border-[var(--border-default)] pb-3">
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              {activeTopic.category}
            </div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              {activeTopic.name}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">{activeTopic.summary}</p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold text-[var(--text-primary)]">
                Your problems ({matchingProblems.length})
              </h3>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => {
                  setProblemText('');
                  navigate('/solve');
                }}
              >
                Solve new
              </Button>
            </div>

            {matchingProblems.length === 0 ? (
              <div className="rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
                <EmptyState
                  message={`No analyzed problems tagged with ${activeTopic.name} yet.`}
                  actionLabel="Open Solve"
                  onAction={() => navigate('/solve')}
                />
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
                {matchingProblems.map((prob) => (
                  <button
                    key={prob.id}
                    type="button"
                    onClick={() => {
                      loadStoredAnalysis(prob);
                      navigate('/solve');
                    }}
                    className="flex w-full flex-col gap-0.5 px-3 py-2.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {prob.title}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {prob.platform} · {prob.optimalTimeComplexity || '—'} ·{' '}
                      {formatShortDate(prob.updatedAt)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
