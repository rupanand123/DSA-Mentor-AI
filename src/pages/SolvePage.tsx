import { useMutation } from '@tanstack/react-query';
import {
  Bookmark,
  BookmarkCheck,
  Code2,
  FlaskConical,
  Loader2,
  PanelLeft,
  Play,
  Rows3,
  TerminalSquare,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Group, Panel, Separator, usePanelRef } from 'react-resizable-panels';
import { toast } from 'sonner';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { CopyButton } from '@/src/components/shared/CopyButton';
import { Button } from '@/src/components/ui/button';
import { Kbd } from '@/src/components/ui/kbd';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { AnalysisDock } from '@/src/features/analysis/AnalysisDock';
import { CodeEditor } from '@/src/features/editor/CodeEditor';
import { BottomPanel } from '@/src/features/execution/BottomPanel';
import { ProblemPane } from '@/src/features/problem-solver/ProblemPane';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { apiClient } from '@/src/lib/api-client';
import { LANGUAGE_META } from '@/src/lib/constants';
import { sanitizeId } from '@/src/lib/validation';
import { useWorkspaceStore, type CodeTabKey } from '@/src/store/useWorkspaceStore';

export function SolvePage() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { user, analyses, persistAnalysis, toggleSaved, saveCode } = useAuth();

  const platform = useWorkspaceStore((s) => s.platform);
  const setPlatform = useWorkspaceStore((s) => s.setPlatform);
  const problemTitle = useWorkspaceStore((s) => s.problemTitle);
  const problemUrl = useWorkspaceStore((s) => s.problemUrl);
  const problemText = useWorkspaceStore((s) => s.problemText);
  const starterCode = useWorkspaceStore((s) => s.starterCode);
  const constraintsText = useWorkspaceStore((s) => s.constraintsText);
  const examplesText = useWorkspaceStore((s) => s.examplesText);
  const language = useWorkspaceStore((s) => s.language);
  const deepThinking = useWorkspaceStore((s) => s.deepThinking);
  const notes = useWorkspaceStore((s) => s.notes);
  const settings = useWorkspaceStore((s) => s.settings);
  const currentAnalysisId = useWorkspaceStore((s) => s.currentAnalysisId);
  const currentAnalysis = useWorkspaceStore((s) => s.currentAnalysis);
  const setCurrentAnalysis = useWorkspaceStore((s) => s.setCurrentAnalysis);
  const activeCodeTab = useWorkspaceStore((s) => s.activeCodeTab);
  const setActiveCodeTab = useWorkspaceStore((s) => s.setActiveCodeTab);
  const customCode = useWorkspaceStore((s) => s.customCode);
  const setCustomCode = useWorkspaceStore((s) => s.setCustomCode);
  const testCases = useWorkspaceStore((s) => s.testCases);
  const bottomPanelOpen = useWorkspaceStore((s) => s.bottomPanelOpen);
  const setBottomPanelOpen = useWorkspaceStore((s) => s.setBottomPanelOpen);
  const toggleBottomPanel = useWorkspaceStore((s) => s.toggleBottomPanel);
  const setActiveBottomTab = useWorkspaceStore((s) => s.setActiveBottomTab);
  const setExecutionResult = useWorkspaceStore((s) => s.setExecutionResult);
  const setStatusMessage = useWorkspaceStore((s) => s.setStatusMessage);
  const setReviewDraftCode = useWorkspaceStore((s) => s.setReviewDraftCode);
  const setActiveAnalysisTab = useWorkspaceStore((s) => s.setActiveAnalysisTab);

  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [problemCollapsed, setProblemCollapsed] = useState(false);
  const [analysisCollapsed, setAnalysisCollapsed] = useState(false);
  const [mobileSection, setMobileSection] = useState<'problem' | 'editor' | 'analysis' | 'tests'>('problem');
  const formatRef = useRef<(() => void) | null>(null);
  const codeSaveTimerRef = useRef<number | null>(null);
  const problemPanelRef = usePanelRef();
  const analysisPanelRef = usePanelRef();
  const bottomPanelRef = usePanelRef();

  const currentRecord = analyses.find((a) => a.id === currentAnalysisId);
  const isSaved = Boolean(currentRecord?.saved);
  const ext = LANGUAGE_META[language].extension;

  const activeCodeValue =
    activeCodeTab === 'custom'
      ? customCode[language]
      : currentAnalysis?.code?.[activeCodeTab]?.[language] || customCode[language];

  const isPlatformCode = Boolean(
    currentAnalysis &&
      activeCodeTab !== 'custom' &&
      (currentAnalysis.codeStyle === 'platform' ||
        (!currentAnalysis.codeStyle && platform !== 'Custom'))
  );

  const analyzeMutation = useMutation({
    mutationFn: (overrides?: {
      platform?: 'LeetCode' | 'GeeksforGeeks' | 'Custom';
      codeStyle?: 'platform' | 'stdin';
      signature?: string;
    }) => {
      const targetPlatform = overrides?.platform ?? platform;
      const targetCodeStyle =
        overrides?.codeStyle ?? (targetPlatform === 'Custom' ? 'stdin' : 'platform');
      const targetSignature =
        overrides?.signature !== undefined
          ? overrides.signature || undefined
          : starterCode.trim() || undefined;

      return apiClient.analyzeProblem({
        problem: problemText,
        platform: targetPlatform,
        language,
        codeStyle: targetCodeStyle,
        signature: targetSignature,
        constraints: constraintsText || undefined,
        examples: examplesText || undefined,
        problemUrl: problemUrl || undefined,
        deepThinking,
      });
    },
    onMutate: (overrides) => {
      setAnalyzeError(null);
      const targetPlatform = overrides?.platform ?? platform;
      setStatusMessage(
        overrides?.codeStyle === 'stdin'
          ? 'Regenerating as Custom (stdin)...'
          : deepThinking
            ? `Analyzing for ${targetPlatform} with high reasoning depth...`
            : `Analyzing for ${targetPlatform}...`
      );
    },
    onSuccess: async (data, overrides) => {
      const targetPlatform = overrides?.platform ?? platform;
      const nextId = sanitizeId(`prob_${Date.now()}`);
      setCurrentAnalysis(nextId, data);
      setReviewDraftCode(data.code.optimal[language] || '');
      setActiveAnalysisTab('understanding');
      analysisPanelRef.current?.expand();
      setAnalysisCollapsed(false);
      setStatusMessage(`Analysis complete (${data.modelUsed})`);
      if (!isDesktop) setMobileSection('analysis');

      try {
        await persistAnalysis({
          id: nextId,
          title: data.title || problemTitle || 'Untitled Problem',
          platform: targetPlatform,
          problemUrl,
          problemText,
          language,
          saved: false,
          notes,
          activeCode: data.code.optimal[language] || '',
          analysisData: data,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not persist analysis to cloud.';
        toast.error(msg);
      }
      toast.success(
        overrides?.codeStyle === 'stdin'
          ? 'Regenerated runnable Custom (stdin) solution'
          : 'Problem analyzed'
      );
    },
    onError: (err: Error) => {
      setAnalyzeError(err.message);
      setStatusMessage('Analysis failed');
      toast.error(err.message);
    },
  });

  const executeMutation = useMutation({
    mutationFn: (mode: 'run' | 'tests') =>
      apiClient.executeCode({
        language,
        code: activeCodeValue,
        testCases: mode === 'tests' ? testCases : undefined,
        stdin: mode === 'run' ? testCases[0]?.input ?? '' : '',
        timeoutMs: settings.runnerTimeoutMs,
        memoryMb: settings.runnerMemoryMb,
      }),
    onMutate: (mode) => {
      setBottomPanelOpen(true);
      setActiveBottomTab(mode === 'tests' ? 'tests' : 'output');
      setStatusMessage(mode === 'tests' ? 'Running test cases...' : 'Executing code...');
      if (!isDesktop) setMobileSection('tests');
    },
    onSuccess: (res, mode) => {
      setExecutionResult(res);
      if (res.status === 'unsupported') {
        setStatusMessage(`${LANGUAGE_META[language].label} runtime unavailable on host`);
        toast.warning(res.message || 'Compiler unavailable');
      } else if (res.status === 'compile_error') {
        setStatusMessage('Compilation failed');
        toast.error('Compilation failed');
      } else if (mode === 'tests' && res.results.length > 0) {
        const passed = res.results.filter((r) => r.passed).length;
        setStatusMessage(`${passed}/${res.results.length} tests passed in ${res.executionTimeMs} ms`);
      } else {
        setStatusMessage(`Executed in ${res.executionTimeMs} ms`);
      }
    },
    onError: (err: Error) => {
      setStatusMessage('Execution failed');
      toast.error(err.message);
    },
  });

  const handleAnalyze = useCallback(() => {
    if (problemText.trim().length < 10) {
      toast.error('Paste at least 10 characters of the problem statement.');
      return;
    }
    if (!analyzeMutation.isPending) {
      analyzeMutation.mutate(undefined);
    }
  }, [analyzeMutation, problemText]);

  const handleRegenerateAsStdin = useCallback(() => {
    if (problemText.trim().length < 10) {
      toast.error('Paste at least 10 characters of the problem statement.');
      return;
    }
    if (analyzeMutation.isPending) return;
    setPlatform('Custom');
    analyzeMutation.mutate({
      platform: 'Custom',
      codeStyle: 'stdin',
      signature: '',
    });
  }, [analyzeMutation, problemText, setPlatform]);

  const handleRunTests = useCallback(() => {
    if (isPlatformCode) {
      toast.warning('Platform submission code cannot run in the local stdin runner. Regenerate as Custom (stdin).');
      return;
    }
    if (!activeCodeValue.trim()) {
      toast.error('No code to execute.');
      return;
    }
    if (!executeMutation.isPending) {
      executeMutation.mutate(testCases.length > 0 ? 'tests' : 'run');
    }
  }, [activeCodeValue, executeMutation, isPlatformCode, testCases.length]);

  useEffect(() => {
    const onAnalyzeEvent = () => handleAnalyze();
    const onRunTestsEvent = () => handleRunTests();
    window.addEventListener('dsa-mentor:analyze', onAnalyzeEvent);
    window.addEventListener('dsa-mentor:run-tests', onRunTestsEvent);
    return () => {
      window.removeEventListener('dsa-mentor:analyze', onAnalyzeEvent);
      window.removeEventListener('dsa-mentor:run-tests', onRunTestsEvent);
    };
  }, [handleAnalyze, handleRunTests]);

  useEffect(() => {
    return () => {
      if (codeSaveTimerRef.current) window.clearTimeout(codeSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const panel = bottomPanelRef.current;
    if (!panel || !isDesktop) return;
    if (bottomPanelOpen && panel.isCollapsed()) {
      panel.expand();
    } else if (!bottomPanelOpen && !panel.isCollapsed()) {
      panel.collapse();
    }
  }, [bottomPanelOpen, bottomPanelRef, isDesktop]);

  const handleToggleProblemPane = useCallback(() => {
    const panel = problemPanelRef.current;
    if (!panel) return;
    if (panel.isCollapsed()) {
      panel.expand();
      setProblemCollapsed(false);
    } else {
      panel.collapse();
      setProblemCollapsed(true);
    }
  }, [problemPanelRef]);

  const handleToggleAnalysisPane = useCallback(() => {
    const panel = analysisPanelRef.current;
    if (!panel) return;
    if (panel.isCollapsed()) {
      panel.expand();
      setAnalysisCollapsed(false);
    } else {
      panel.collapse();
      setAnalysisCollapsed(true);
    }
  }, [analysisPanelRef]);

  const handleEditorChange = (next: string) => {
    setActiveCodeTab('custom');
    setCustomCode(language, next);
    if (currentAnalysisId && user) {
      if (codeSaveTimerRef.current) window.clearTimeout(codeSaveTimerRef.current);
      codeSaveTimerRef.current = window.setTimeout(() => {
        void saveCode(currentAnalysisId, next, language).catch(() => undefined);
      }, 1500);
    }
  };

  const handleLoadApproachCode = (tab: CodeTabKey) => {
    setActiveCodeTab(tab);
    if (!isDesktop) setMobileSection('editor');
  };

  const handleApplyCorrected = (code: string) => {
    setCustomCode(language, code);
    setActiveCodeTab('custom');
    if (!isDesktop) setMobileSection('editor');
    toast.success('Applied corrected code to editor');
  };

  const handleToggleSave = () => {
    if (!currentAnalysisId) {
      toast.error('Analyze the problem first before saving.');
      return;
    }
    void toggleSaved(currentAnalysisId, !isSaved)
      .then(() => {
        if (user) toast.success(isSaved ? 'Removed from saved' : 'Saved problem');
      })
      .catch((err: Error) => toast.error(err.message));
  };

  const codeTabs: Array<{ key: CodeTabKey; label: string }> = [
    { key: 'optimal', label: `solution.${ext}` },
    { key: 'bruteForce', label: `brute_force.${ext}` },
    { key: 'shortest', label: `shortest.${ext}` },
    { key: 'custom', label: `scratch.${ext}` },
  ];

  const editorSection = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      {/* File-style tabs + toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-b border-[var(--border-default)] bg-[var(--bg-panel)] pr-2">
        <div className="flex min-w-0 items-center overflow-x-auto">
          {codeTabs.map((tab) => {
            const active = activeCodeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCodeTab(tab.key)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 border-b-2 border-r border-r-[var(--border-subtle)] px-2.5 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'border-b-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium'
                    : 'border-b-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Code2 className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1 py-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={executeMutation.isPending || isPlatformCode}
            onClick={() => executeMutation.mutate('run')}
          >
            {executeMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            <span>Run</span>
          </Button>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                disabled={executeMutation.isPending || isPlatformCode}
                onClick={() => executeMutation.mutate('tests')}
              >
                <FlaskConical className="h-3 w-3" />
                <span>Tests</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <span>
                {isPlatformCode
                  ? 'Platform submission code cannot run via stdin'
                  : 'Run test cases'}
              </span>
              {!isPlatformCode && <Kbd>Ctrl+Enter</Kbd>}
            </TooltipContent>
          </Tooltip>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => formatRef.current?.()}
          >
            Format
          </Button>
          <CopyButton text={activeCodeValue} size="xs" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleToggleSave}
            aria-label={isSaved ? 'Remove bookmark' : 'Save problem'}
            title={isSaved ? 'Saved' : 'Save problem'}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </Button>
          <div className="mx-0.5 hidden h-4 w-px bg-[var(--border-default)] lg:block" />
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={`hidden h-6 w-6 lg:inline-flex ${
                  !problemCollapsed ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
                onClick={handleToggleProblemPane}
                aria-label={problemCollapsed ? 'Expand problem pane' : 'Collapse problem pane'}
                aria-pressed={!problemCollapsed}
              >
                <PanelLeft className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <span>{problemCollapsed ? 'Show problem pane' : 'Collapse problem pane'}</span>
            </TooltipContent>
          </Tooltip>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={`hidden h-6 w-6 lg:inline-flex ${
                  !analysisCollapsed ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
                onClick={handleToggleAnalysisPane}
                aria-label={analysisCollapsed ? 'Expand analysis dock' : 'Collapse analysis dock'}
                aria-pressed={!analysisCollapsed}
              >
                <Rows3 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <span>{analysisCollapsed ? 'Show analysis dock' : 'Collapse analysis dock'}</span>
            </TooltipContent>
          </Tooltip>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={`hidden h-6 w-6 lg:inline-flex ${
                  bottomPanelOpen ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
                onClick={toggleBottomPanel}
                aria-label={bottomPanelOpen ? 'Collapse tests panel' : 'Expand tests panel'}
                aria-pressed={bottomPanelOpen}
              >
                <TerminalSquare className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <span>{bottomPanelOpen ? 'Collapse tests panel' : 'Show tests panel'}</span>
              <Kbd>Ctrl+J</Kbd>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {isPlatformCode && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
          <span>
            Platform submission code ({platform}) is paste-ready and cannot run in the local stdin test runner.
          </span>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            disabled={analyzeMutation.isPending}
            onClick={handleRegenerateAsStdin}
          >
            {analyzeMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              'Regenerate as Custom (stdin)'
            )}
          </Button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-hidden">
        <CodeEditor
          value={activeCodeValue}
          language={language}
          onChange={handleEditorChange}
          onMountRef={(fn) => {
            formatRef.current = fn;
          }}
        />
      </div>
    </div>
  );

  // Narrow screen stacked tabs layout
  if (!isDesktop) {
    return (
      <Tabs
        value={mobileSection}
        onValueChange={(v) => setMobileSection(v as typeof mobileSection)}
        className="flex h-full flex-col"
      >
        <TabsList className="shrink-0">
          <TabsTrigger value="problem">Problem</TabsTrigger>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
          <TabsTrigger value="tests">Tests</TabsTrigger>
        </TabsList>
        <TabsContent value="problem" className="min-h-0 flex-1">
          <ProblemPane
            isAnalyzing={analyzeMutation.isPending}
            analyzeError={analyzeError}
            onAnalyze={handleAnalyze}
          />
        </TabsContent>
        <TabsContent value="editor" className="min-h-0 flex-1">
          {editorSection}
        </TabsContent>
        <TabsContent value="analysis" className="min-h-0 flex-1">
          <AnalysisDock
            isAnalyzing={analyzeMutation.isPending}
            onLoadApproachCode={handleLoadApproachCode}
            onApplyCorrectedCode={handleApplyCorrected}
          />
        </TabsContent>
        <TabsContent value="tests" className="min-h-0 flex-1">
          <BottomPanel
            onRunTests={handleRunTests}
            isRunning={executeMutation.isPending}
            onRegenerateStdin={handleRegenerateAsStdin}
            isRegenerating={analyzeMutation.isPending}
          />
        </TabsContent>
      </Tabs>
    );
  }

  // Desktop IDE collapsible split-pane layout
  return (
    <Group orientation="horizontal" className="h-full w-full">
      {/* Left Pane: Problem + Hints + Notes (collapsible) */}
      <Panel
        id="solve-problem-pane"
        panelRef={problemPanelRef}
        defaultSize="34%"
        minSize="22%"
        maxSize="55%"
        collapsible
        collapsedSize="0%"
        onResize={() => {
          const collapsed = Boolean(problemPanelRef.current?.isCollapsed());
          setProblemCollapsed((prev) => (prev === collapsed ? prev : collapsed));
        }}
      >
        <div className="h-full w-full overflow-hidden">
          <ProblemPane
            isAnalyzing={analyzeMutation.isPending}
            analyzeError={analyzeError}
            onAnalyze={handleAnalyze}
          />
        </div>
      </Panel>

      <Separator
        onDoubleClick={handleToggleProblemPane}
        className="relative w-[1px] bg-[var(--border-default)] transition-colors hover:bg-[var(--accent)] data-[resize-handle-active]:bg-[var(--accent)] after:absolute after:inset-y-0 after:-left-[3px] after:-right-[3px] after:z-10"
      />

      {/* Right Pane: Editor / Collapsible Analysis Dock / Collapsible Bottom Execution Panel */}
      <Panel id="solve-workspace-pane" defaultSize="66%" minSize="40%">
        <Group orientation="vertical" className="h-full w-full">
          <Panel id="solve-editor-pane" defaultSize="46%" minSize="22%">
            {editorSection}
          </Panel>

          <Separator
            onDoubleClick={handleToggleAnalysisPane}
            className="relative h-[1px] bg-[var(--border-default)] transition-colors hover:bg-[var(--accent)] data-[resize-handle-active]:bg-[var(--accent)] after:absolute after:inset-x-0 after:-top-[3px] after:-bottom-[3px] after:z-10"
          />

          <Panel
            id="solve-analysis-dock"
            panelRef={analysisPanelRef}
            defaultSize="32%"
            minSize="18%"
            collapsible
            collapsedSize="0%"
            onResize={() => {
              const collapsed = Boolean(analysisPanelRef.current?.isCollapsed());
              setAnalysisCollapsed((prev) => (prev === collapsed ? prev : collapsed));
            }}
          >
            <div className="h-full w-full overflow-hidden">
              <AnalysisDock
                isAnalyzing={analyzeMutation.isPending}
                onLoadApproachCode={handleLoadApproachCode}
                onApplyCorrectedCode={handleApplyCorrected}
              />
            </div>
          </Panel>

          <Separator
            onDoubleClick={toggleBottomPanel}
            className="relative h-[1px] bg-[var(--border-default)] transition-colors hover:bg-[var(--accent)] data-[resize-handle-active]:bg-[var(--accent)] after:absolute after:inset-x-0 after:-top-[3px] after:-bottom-[3px] after:z-10"
          />

          <Panel
            id="solve-bottom-panel"
            panelRef={bottomPanelRef}
            defaultSize="22%"
            minSize="14%"
            maxSize="45%"
            collapsible
            collapsedSize="0%"
            onResize={() => {
              const collapsed = Boolean(bottomPanelRef.current?.isCollapsed());
              const isOpen = useWorkspaceStore.getState().bottomPanelOpen;
              if (isOpen === collapsed) {
                setBottomPanelOpen(!collapsed);
              }
            }}
          >
            <div className="h-full w-full overflow-hidden">
              <BottomPanel
                onRunTests={handleRunTests}
                isRunning={executeMutation.isPending}
                onRegenerateStdin={handleRegenerateAsStdin}
                isRegenerating={analyzeMutation.isPending}
              />
            </div>
          </Panel>
        </Group>
      </Panel>
    </Group>
  );
}
