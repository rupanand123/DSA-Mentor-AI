import { zodResolver } from '@hookform/resolvers/zod';
import * as Collapsible from '@radix-ui/react-collapsible';
import { useMutation } from '@tanstack/react-query';
import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';
import { z } from 'zod';
import { useAuth } from '@/src/components/shared/AuthProvider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/src/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Kbd } from '@/src/components/ui/kbd';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Switch } from '@/src/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Textarea } from '@/src/components/ui/textarea';
import { apiClient } from '@/src/lib/api-client';
import { useWorkspaceStore, type LeftPaneTabKey } from '@/src/store/useWorkspaceStore';
import type { ProblemPlatform, SearchSource } from '@/src/types/dsa';

const ProblemFormSchema = z.object({
  problemText: z.string().trim().min(10, 'Paste at least 10 characters of the problem statement.'),
  problemUrl: z.string().max(500).optional(),
  constraintsText: z.string().max(4000).optional(),
  examplesText: z.string().max(4000).optional(),
});

type ProblemFormValues = z.infer<typeof ProblemFormSchema>;

export function ProblemPane({
  isAnalyzing,
  analyzeError,
  onAnalyze,
}: {
  isAnalyzing: boolean;
  analyzeError: string | null;
  onAnalyze: () => void;
}) {
  const { user, saveNotes } = useAuth();
  const activeLeftTab = useWorkspaceStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useWorkspaceStore((s) => s.setActiveLeftTab);
  const platform = useWorkspaceStore((s) => s.platform);
  const setPlatform = useWorkspaceStore((s) => s.setPlatform);
  const problemUrl = useWorkspaceStore((s) => s.problemUrl);
  const setProblemUrl = useWorkspaceStore((s) => s.setProblemUrl);
  const problemText = useWorkspaceStore((s) => s.problemText);
  const setProblemText = useWorkspaceStore((s) => s.setProblemText);
  const starterCode = useWorkspaceStore((s) => s.starterCode);
  const setStarterCode = useWorkspaceStore((s) => s.setStarterCode);
  const constraintsText = useWorkspaceStore((s) => s.constraintsText);
  const setConstraintsText = useWorkspaceStore((s) => s.setConstraintsText);
  const examplesText = useWorkspaceStore((s) => s.examplesText);
  const setExamplesText = useWorkspaceStore((s) => s.setExamplesText);
  const deepThinking = useWorkspaceStore((s) => s.deepThinking);
  const setDeepThinking = useWorkspaceStore((s) => s.setDeepThinking);
  const notes = useWorkspaceStore((s) => s.notes);
  const setNotes = useWorkspaceStore((s) => s.setNotes);
  const currentAnalysisId = useWorkspaceStore((s) => s.currentAnalysisId);
  const setProblemTitle = useWorkspaceStore((s) => s.setProblemTitle);
  const resetProblem = useWorkspaceStore((s) => s.resetProblem);
  const hints = useWorkspaceStore((s) => s.hints);
  const setHint = useWorkspaceStore((s) => s.setHint);
  const setStatusMessage = useWorkspaceStore((s) => s.setStatusMessage);

  const [extrasOpen, setExtrasOpen] = useState(Boolean(constraintsText || examplesText));
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSources, setSearchSources] = useState<SearchSource[]>([]);
  const [hintLoading, setHintLoading] = useState<1 | 2 | 3 | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  const [openHints, setOpenHints] = useState<string[]>([]);
  const [noteSaveState, setNoteSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const noteTimerRef = useRef<number | null>(null);

  const form = useForm<ProblemFormValues>({
    resolver: zodResolver(ProblemFormSchema),
    values: {
      problemText,
      problemUrl,
      constraintsText,
      examplesText,
    },
  });

  const searchMutation = useMutation({
    mutationFn: (query: string) => apiClient.searchProblem(query),
    onMutate: () => setStatusMessage('Searching public problem details...'),
    onSuccess: (res) => {
      setProblemText(res.extractedStatement);
      setProblemTitle(res.suggestedTitle);
      setPlatform(res.suggestedPlatform);
      setSearchSources(res.sources);
      setStatusMessage(`Loaded grounded summary for "${res.suggestedTitle}"`);
      toast.success('Problem details retrieved from web search');
    },
    onError: (err: Error) => {
      setStatusMessage('Search failed');
      toast.error(err.message);
    },
  });

  const handleSubmit = form.handleSubmit(() => {
    onAnalyze();
  });

  const handleRequestHint = async (level: 1 | 2 | 3) => {
    if (problemText.trim().length < 10) {
      toast.error('Enter a problem statement before requesting a hint.');
      return;
    }
    setHintError(null);
    setHintLoading(level);
    setStatusMessage(`Generating Hint ${level}...`);
    try {
      const previousHints = ([1, 2, 3] as const)
        .filter((l) => l < level && hints[l])
        .map((l) => hints[l]!.content);
      const res = await apiClient.getHint({
        problem: problemText,
        level,
        platform,
        previousHints,
      });
      setHint(level, res);
      setOpenHints((prev) => (prev.includes(`hint-${level}`) ? prev : [...prev, `hint-${level}`]));
      setStatusMessage(`Hint ${level} ready`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch hint.';
      setHintError(msg);
      setStatusMessage('Hint request failed');
    } finally {
      setHintLoading(null);
    }
  };

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    };
  }, []);

  const handleNotesChange = (next: string) => {
    setNotes(next);
    if (!currentAnalysisId || !user) return;
    setNoteSaveState('saving');
    if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(() => {
      void saveNotes(currentAnalysisId, next)
        .then(() => setNoteSaveState('saved'))
        .catch(() => setNoteSaveState('idle'));
    }, 1200);
  };

  return (
    <Tabs
      value={activeLeftTab}
      onValueChange={(v) => setActiveLeftTab(v as LeftPaneTabKey)}
      className="flex h-full flex-col bg-[var(--bg-surface)]"
    >
      <TabsList className="shrink-0">
        <TabsTrigger value="problem">Problem</TabsTrigger>
        <TabsTrigger value="hints">Hints</TabsTrigger>
        <TabsTrigger value="notes">Notes</TabsTrigger>
      </TabsList>

      {/* PROBLEM TAB */}
      <TabsContent value="problem" className="min-h-0 flex-1 overflow-y-auto p-3">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Grounded search lookup */}
          <div className="space-y-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2.5">
            <Label htmlFor="problem-search" className="text-[11px]">
              Look up a public problem with Google Search
            </Label>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="problem-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. LeetCode 146 LRU Cache"
                  className="h-7 pl-7 text-[12px]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim().length >= 3) {
                      e.preventDefault();
                      searchMutation.mutate(searchQuery.trim());
                    }
                  }}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={searchMutation.isPending || searchQuery.trim().length < 3}
                onClick={() => searchMutation.mutate(searchQuery.trim())}
              >
                {searchMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Fetch'
                )}
              </Button>
            </div>
            {searchSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-[11px] text-[var(--text-muted)]">
                <span>Sources:</span>
                {searchSources.slice(0, 4).map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-0.5 text-[var(--accent)] hover:underline truncate max-w-[180px]"
                  >
                    <span className="truncate">{src.title}</span>
                    <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="platform-select">Platform</Label>
              <Select
                value={platform}
                onValueChange={(v) => setPlatform(v as ProblemPlatform)}
              >
                <SelectTrigger id="platform-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LeetCode">LeetCode</SelectItem>
                  <SelectItem value="GeeksforGeeks">GeeksforGeeks</SelectItem>
                  <SelectItem value="Custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="problem-url">URL (optional reference)</Label>
              <Input
                id="problem-url"
                value={problemUrl}
                onChange={(e) => setProblemUrl(e.target.value)}
                placeholder="https://leetcode.com/problems/..."
              />
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Private or restricted problem pages are not accessed directly from URLs. Paste the statement below.
          </p>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label htmlFor="problem-statement">Problem statement</Label>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                {problemText.length} chars
              </span>
            </div>
            <Textarea
              id="problem-statement"
              value={problemText}
              onChange={(e) => {
                setProblemText(e.target.value);
                form.setValue('problemText', e.target.value);
              }}
              placeholder="Paste the full coding problem description, function signature, input/output format, and examples..."
              className="min-h-[190px] font-sans text-[13px] leading-relaxed"
            />
            {form.formState.errors.problemText && (
              <p className="text-[11px] text-[var(--status-error)]">
                {form.formState.errors.problemText.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label htmlFor="starter-code">Starter code from the site (optional)</Label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {platform === 'Custom' ? 'Optional signature' : 'Paste-ready template'}
              </span>
            </div>
            <Textarea
              id="starter-code"
              value={starterCode}
              onChange={(e) => setStarterCode(e.target.value)}
              placeholder={
                platform === 'GeeksforGeeks'
                  ? 'class Solution:\n    def solve(self, arr):\n        # code here'
                  : 'class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:'
              }
              className="min-h-[96px] font-mono text-[12px] leading-relaxed"
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              When provided, generated code keeps the exact class name, method name, parameter names/types, and return type.
            </p>
          </div>

          <Collapsible.Root open={extrasOpen} onOpenChange={setExtrasOpen}>
            <Collapsible.Trigger className="flex w-full items-center justify-between rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              <span>Additional constraints & examples</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${extrasOpen ? 'rotate-180' : ''}`}
              />
            </Collapsible.Trigger>
            <Collapsible.Content className="mt-2 space-y-2">
              <div className="space-y-1">
                <Label htmlFor="constraints-input">Constraints</Label>
                <Textarea
                  id="constraints-input"
                  value={constraintsText}
                  onChange={(e) => setConstraintsText(e.target.value)}
                  placeholder="e.g. 1 <= nums.length <= 10^5"
                  className="min-h-[64px] font-mono text-[12px]"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="examples-input">Examples</Label>
                <Textarea
                  id="examples-input"
                  value={examplesText}
                  onChange={(e) => setExamplesText(e.target.value)}
                  placeholder="Input: ...\nOutput: ..."
                  className="min-h-[72px] font-mono text-[12px]"
                />
              </div>
            </Collapsible.Content>
          </Collapsible.Root>

          <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-2">
            <div>
              <Label htmlFor="deep-thinking" className="text-[12px] text-[var(--text-primary)]">
                High reasoning depth
              </Label>
              <p className="text-[11px] text-[var(--text-muted)]">
                Uses deeper analysis before returning optimal proofs and code.
              </p>
            </div>
            <Switch
              id="deep-thinking"
              checked={deepThinking}
              onCheckedChange={setDeepThinking}
            />
          </div>

          {analyzeError && (
            <Alert variant="error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <AlertTitle>Analysis failed</AlertTitle>
                <AlertDescription>{analyzeError}</AlertDescription>
              </div>
            </Alert>
          )}

          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" disabled={isAnalyzing} className="flex-1">
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <span>Analyze Problem</span>
                  <Kbd className="ml-1 border-white/25 bg-white/15 text-white">Ctrl+Shift+A</Kbd>
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={resetProblem}
              aria-label="Clear workspace"
              title="Reset workspace"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      </TabsContent>

      {/* HINTS TAB */}
      <TabsContent value="hints" className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
        <p className="text-[12px] text-[var(--text-secondary)]">
          Reveal hints one level at a time without exposing full code.
        </p>

        {hintError && (
          <Alert variant="error">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <AlertTitle>Hint generation failed</AlertTitle>
              <AlertDescription>{hintError}</AlertDescription>
            </div>
          </Alert>
        )}

        <Accordion type="multiple" value={openHints} onValueChange={setOpenHints} className="space-y-2">
          {([1, 2, 3] as const).map((level) => {
            const labels: Record<1 | 2 | 3, string> = {
              1: 'Hint 1: Conceptual direction',
              2: 'Hint 2: Algorithm suggestion',
              3: 'Hint 3: Detailed approach',
            };
            const loaded = hints[level];
            const isLoading = hintLoading === level;

            return (
              <AccordionItem key={level} value={`hint-${level}`}>
                <AccordionTrigger>{labels[level]}</AccordionTrigger>
                <AccordionContent>
                  {isLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-5/6" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                  ) : loaded ? (
                    <div className="ide-prose">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{loaded.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-[var(--text-muted)]">
                        Not requested yet.
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="xs"
                        disabled={hintLoading !== null}
                        onClick={() => void handleRequestHint(level)}
                      >
                        Reveal Hint {level}
                      </Button>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </TabsContent>

      {/* NOTES TAB */}
      <TabsContent value="notes" className="min-h-0 flex-1 flex flex-col p-3 gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="problem-notes">Personal notes</Label>
          <span className="text-[11px] text-[var(--text-muted)]">
            {!user
              ? 'Stored locally until signed in'
              : !currentAnalysisId
                ? 'Analyze first to sync notes'
                : noteSaveState === 'saving'
                  ? 'Saving...'
                  : noteSaveState === 'saved'
                    ? 'Saved'
                    : 'Synced'}
          </span>
        </div>
        <Textarea
          id="problem-notes"
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          placeholder="Record edge cases, invariants, or follow-up variations..."
          className="flex-1 min-h-[220px] font-mono text-[12px] leading-relaxed resize-none"
        />
      </TabsContent>
    </Tabs>
  );
}
