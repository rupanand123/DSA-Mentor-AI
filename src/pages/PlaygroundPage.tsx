import { useMutation } from '@tanstack/react-query';
import { Loader2, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { toast } from 'sonner';
import { CopyButton } from '@/src/components/shared/CopyButton';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { CodeEditor } from '@/src/features/editor/CodeEditor';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { apiClient } from '@/src/lib/api-client';
import { LANGUAGE_META, STARTER_SNIPPETS } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { ExecuteResponse, SampleTestCase, SupportedLanguage } from '@/src/types/dsa';

export function PlaygroundPage() {
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const defaultLanguage = useWorkspaceStore((s) => s.language);
  const settings = useWorkspaceStore((s) => s.settings);
  const setStatusMessage = useWorkspaceStore((s) => s.setStatusMessage);

  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [codeByLang, setCodeByLang] = useState<Record<SupportedLanguage, string>>({
    ...STARTER_SNIPPETS,
  });
  const [cases, setCases] = useState<SampleTestCase[]>([
    { id: 'pg_1', name: 'Sample 1', input: 'hello', expectedOutput: 'hello' },
  ]);
  const [result, setResult] = useState<ExecuteResponse | null>(null);

  const runMutation = useMutation({
    mutationFn: () =>
      apiClient.executeCode({
        language,
        code: codeByLang[language],
        testCases: cases.length > 0 ? cases : undefined,
        timeoutMs: settings.runnerTimeoutMs,
        memoryMb: settings.runnerMemoryMb,
      }),
    onMutate: () => setStatusMessage('Executing playground code...'),
    onSuccess: (res) => {
      setResult(res);
      setStatusMessage(`Playground finished in ${res.executionTimeMs} ms`);
      if (res.status === 'unsupported') {
        toast.warning(res.message || 'Compiler unavailable on host');
      }
    },
    onError: (err: Error) => {
      setStatusMessage('Execution failed');
      toast.error(err.message);
    },
  });

  const addCase = () => {
    setCases((prev) => [
      ...prev,
      { id: `pg_${Date.now()}`, name: `Case ${prev.length + 1}`, input: '', expectedOutput: '' },
    ]);
  };

  const editorPane = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">Playground</span>
          <div className="w-[120px]">
            <Select value={language} onValueChange={(v) => setLanguage(v as SupportedLanguage)}>
              <SelectTrigger className="h-7 text-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LANGUAGE_META) as SupportedLanguage[]).map((lang) => (
                  <SelectItem key={lang} value={lang}>
                    {LANGUAGE_META[lang].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              setCodeByLang((prev) => ({ ...prev, [language]: STARTER_SNIPPETS[language] }))
            }
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </Button>
          <CopyButton text={codeByLang[language]} size="xs" />
          <Button
            type="button"
            size="sm"
            disabled={runMutation.isPending}
            onClick={() => runMutation.mutate()}
          >
            {runMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>Run</span>
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <CodeEditor
          value={codeByLang[language]}
          language={language}
          onChange={(val) => setCodeByLang((prev) => ({ ...prev, [language]: val }))}
        />
      </div>
    </div>
  );

  const testsPane = (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--bg-surface)] p-3 space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-[12px] font-semibold text-[var(--text-primary)]">
          Custom Test Cases
        </Label>
        <Button type="button" variant="secondary" size="xs" onClick={addCase}>
          <Plus className="h-3 w-3" />
          <span>Add case</span>
        </Button>
      </div>

      <div className="space-y-2">
        {cases.map((tc, idx) => (
          <div
            key={tc.id}
            className="grid grid-cols-1 gap-2 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-panel)] p-2.5 sm:grid-cols-[120px_1fr_1fr_auto]"
          >
            <Input
              value={tc.name}
              onChange={(e) =>
                setCases((prev) =>
                  prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                )
              }
              className="h-7 text-[12px]"
              placeholder="Name"
            />
            <Input
              value={tc.input}
              onChange={(e) =>
                setCases((prev) =>
                  prev.map((row, i) => (i === idx ? { ...row, input: e.target.value } : row))
                )
              }
              className="h-7 font-mono text-[12px]"
              placeholder="stdin"
            />
            <Input
              value={tc.expectedOutput}
              onChange={(e) =>
                setCases((prev) =>
                  prev.map((row, i) =>
                    i === idx ? { ...row, expectedOutput: e.target.value } : row
                  )
                )
              }
              className="h-7 font-mono text-[12px]"
              placeholder="expected stdout"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setCases((prev) => prev.filter((r) => r.id !== tc.id))}
              aria-label={`Delete ${tc.name}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </Button>
          </div>
        ))}
      </div>

      {result?.status === 'unsupported' && (
        <Alert variant="warning">
          <div>
            <AlertTitle>Compiler unavailable</AlertTitle>
            <AlertDescription>{result.message}</AlertDescription>
          </div>
        </Alert>
      )}

      {result?.status === 'compile_error' && (
        <Alert variant="error">
          <div>
            <AlertTitle>Compilation failed</AlertTitle>
            <AlertDescription>
              <pre className="whitespace-pre-wrap font-mono text-[11px]">{result.stderr}</pre>
            </AlertDescription>
          </div>
        </Alert>
      )}

      {result && result.results.length > 0 && (
        <div className="rounded-[4px] border border-[var(--border-default)] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case</TableHead>
                <TableHead>Expected</TableHead>
                <TableHead>Actual</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.results.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="font-mono text-[12px]">{r.expectedOutput || '—'}</TableCell>
                  <TableCell className="font-mono text-[12px]">
                    {r.stderr ? r.stderr : r.actualOutput || '(empty)'}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`text-[12px] font-medium ${
                        r.passed ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'
                      }`}
                    >
                      {r.passed ? 'Passed' : r.timedOut ? 'Timeout' : 'Failed'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-[12px] tabular-nums">
                    {r.executionTimeMs} ms
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );

  if (!isDesktop) {
    return (
      <div className="flex h-full flex-col overflow-y-auto">
        <div className="h-[360px] shrink-0 border-b border-[var(--border-default)]">
          {editorPane}
        </div>
        <div className="flex-1">{testsPane}</div>
      </div>
    );
  }

  return (
    <Group orientation="horizontal" className="h-full w-full">
      <Panel defaultSize="58%" minSize="35%">
        {editorPane}
      </Panel>
      <Separator className="w-[1px] bg-[var(--border-default)] hover:bg-[var(--accent)]" />
      <Panel defaultSize="42%" minSize="28%">
        {testsPane}
      </Panel>
    </Group>
  );
}
