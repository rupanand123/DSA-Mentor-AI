import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CopyButton } from '@/src/components/shared/CopyButton';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { useWorkspaceStore, type BottomTabKey } from '@/src/store/useWorkspaceStore';

export function BottomPanel({
  onRunTests,
  isRunning,
  onRegenerateStdin,
  isRegenerating = false,
}: {
  onRunTests: () => void;
  isRunning: boolean;
  onRegenerateStdin?: () => void;
  isRegenerating?: boolean;
}) {
  const activeBottomTab = useWorkspaceStore((s) => s.activeBottomTab);
  const setActiveBottomTab = useWorkspaceStore((s) => s.setActiveBottomTab);
  const executionResult = useWorkspaceStore((s) => s.executionResult);
  const testCases = useWorkspaceStore((s) => s.testCases);
  const setTestCases = useWorkspaceStore((s) => s.setTestCases);
  const currentAnalysis = useWorkspaceStore((s) => s.currentAnalysis);
  const platform = useWorkspaceStore((s) => s.platform);
  const activeCodeTab = useWorkspaceStore((s) => s.activeCodeTab);

  const isPlatformCode = Boolean(
    currentAnalysis &&
      activeCodeTab !== 'custom' &&
      (currentAnalysis.codeStyle === 'platform' ||
        (!currentAnalysis.codeStyle && platform !== 'Custom'))
  );

  const [newName, setNewName] = useState('');
  const [newInput, setNewInput] = useState('');
  const [newExpected, setNewExpected] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAddCase = () => {
    if (!newInput.trim() && !newExpected.trim()) return;
    setTestCases([
      ...testCases,
      {
        id: `tc_${Date.now()}`,
        name: newName.trim() || `Case ${testCases.length + 1}`,
        input: newInput,
        expectedOutput: newExpected,
      },
    ]);
    setNewName('');
    setNewInput('');
    setNewExpected('');
    setShowAddForm(false);
  };

  const handleRemoveCase = (id: string) => {
    setTestCases(testCases.filter((tc) => tc.id !== id));
  };

  return (
    <Tabs
      value={activeBottomTab}
      onValueChange={(v) => setActiveBottomTab(v as BottomTabKey)}
      className="flex h-full flex-col bg-[var(--bg-surface)]"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-panel)] pr-2">
        <TabsList className="border-b-0 bg-transparent">
          <TabsTrigger value="tests">
            Test Results
            {executionResult?.results.length ? (
              <span className="ml-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                ({executionResult.results.filter((r) => r.passed).length}/{executionResult.results.length})
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="console">Console</TabsTrigger>
          <TabsTrigger value="output">Output</TabsTrigger>
        </TabsList>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add case</span>
          </Button>
          {executionResult?.stdout && (
            <CopyButton text={executionResult.stdout} label="Copy output" size="xs" />
          )}
        </div>
      </div>

      {/* TEST RESULTS TAB */}
      <TabsContent value="tests" className="min-h-0 flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {showAddForm && (
          <div className="grid grid-cols-1 gap-2 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-panel)] p-2.5 sm:grid-cols-[140px_1fr_1fr_auto]">
            <Input
              placeholder="Case name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-7 text-[12px]"
            />
            <Input
              placeholder="stdin input"
              value={newInput}
              onChange={(e) => setNewInput(e.target.value)}
              className="h-7 font-mono text-[12px]"
            />
            <Input
              placeholder="Expected stdout"
              value={newExpected}
              onChange={(e) => setNewExpected(e.target.value)}
              className="h-7 font-mono text-[12px]"
            />
            <Button type="button" size="sm" onClick={handleAddCase}>
              Save
            </Button>
          </div>
        )}

        {executionResult?.status === 'unsupported' && (
          <Alert variant="warning">
            <div>
              <AlertTitle>Runtime unavailable</AlertTitle>
              <AlertDescription>{executionResult.message}</AlertDescription>
            </div>
          </Alert>
        )}

        {executionResult?.status === 'compile_error' && (
          <Alert variant="error">
            <div>
              <AlertTitle>Compilation failed</AlertTitle>
              <AlertDescription>
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px]">
                  {executionResult.stderr}
                </pre>
              </AlertDescription>
            </div>
          </Alert>
        )}

        {isPlatformCode && (
          <Alert variant="warning">
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div>
                <AlertTitle>Platform submission format ({platform})</AlertTitle>
                <AlertDescription>
                  Local execution expects a stdin/stdout program. Paste-ready class solutions cannot run in this runner.
                </AlertDescription>
              </div>
              {onRegenerateStdin && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  disabled={isRegenerating}
                  onClick={onRegenerateStdin}
                >
                  {isRegenerating ? 'Regenerating...' : 'Regenerate as Custom (stdin)'}
                </Button>
              )}
            </div>
          </Alert>
        )}

        {currentAnalysis?.codeStyle === 'stdin' && currentAnalysis.stdinFormat && (
          <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">Input format (stdin): </span>
            <span className="font-mono">{currentAnalysis.stdinFormat}</span>
          </div>
        )}

        {testCases.length > 0 && (
          <p className="text-[11px] text-[var(--text-muted)]">
            AI-suggested expected outputs are unverified until executed.
          </p>
        )}

        {testCases.length === 0 ? (
          <EmptyState
            message="No test cases configured yet. Analyze a problem to populate sample cases or add a custom test case."
            actionLabel="Add test case"
            onAction={() => setShowAddForm(true)}
          />
        ) : (
          <div className="rounded-[4px] border border-[var(--border-default)] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case</TableHead>
                  <TableHead>Input</TableHead>
                  <TableHead>Expected</TableHead>
                  <TableHead>Actual</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Time</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {testCases.map((tc) => {
                  const res = executionResult?.results.find((r) => r.id === tc.id);
                  return (
                    <TableRow key={tc.id}>
                      <TableCell className="font-medium whitespace-nowrap">{tc.name}</TableCell>
                      <TableCell className="font-mono text-[12px] max-w-[180px] truncate">
                        {tc.input || '—'}
                      </TableCell>
                      <TableCell className="font-mono text-[12px] max-w-[180px] truncate">
                        {tc.expectedOutput || '—'}
                      </TableCell>
                      <TableCell className="font-mono text-[12px] max-w-[200px] truncate">
                        {res ? (res.stderr ? res.stderr : res.actualOutput || '(empty)') : 'Not run'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {!res ? (
                          <span className="text-[12px] text-[var(--text-muted)]">Pending</span>
                        ) : res.passed ? (
                          <span className="text-[12px] font-medium text-[var(--status-success)]">
                            Passed
                          </span>
                        ) : res.timedOut ? (
                          <span className="text-[12px] font-medium text-[var(--status-warning)]">
                            Timeout
                          </span>
                        ) : (
                          <span className="text-[12px] font-medium text-[var(--status-error)]">
                            Failed
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[12px] tabular-nums text-[var(--text-secondary)]">
                        {res ? `${res.executionTimeMs} ms` : '—'}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          aria-label={`Remove ${tc.name}`}
                          onClick={() => handleRemoveCase(tc.id)}
                        >
                          <Trash2 className="h-3 w-3 text-[var(--text-muted)]" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {testCases.length > 0 && !executionResult && !isPlatformCode && (
          <div className="flex justify-end">
            <Button type="button" variant="secondary" size="xs" disabled={isRunning} onClick={onRunTests}>
              Run all cases
            </Button>
          </div>
        )}
      </TabsContent>

      {/* CONSOLE TAB */}
      <TabsContent value="console" className="min-h-0 flex-1 overflow-y-auto p-3 font-mono text-[12px]">
        {!executionResult ? (
          <p className="text-[var(--text-muted)]">No execution logs yet.</p>
        ) : executionResult.stderr ? (
          <pre className="whitespace-pre-wrap text-[var(--status-error)]">{executionResult.stderr}</pre>
        ) : (
          <p className="text-[var(--text-secondary)]">
            Completed in {executionResult.executionTimeMs} ms with no stderr output.
          </p>
        )}
      </TabsContent>

      {/* OUTPUT TAB */}
      <TabsContent value="output" className="min-h-0 flex-1 overflow-y-auto p-3 font-mono text-[12px]">
        {executionResult?.stdout ? (
          <pre className="whitespace-pre-wrap text-[var(--text-primary)]">{executionResult.stdout}</pre>
        ) : (
          <p className="text-[var(--text-muted)]">
            Standard output from your last run appears here.
          </p>
        )}
      </TabsContent>
    </Tabs>
  );
}
