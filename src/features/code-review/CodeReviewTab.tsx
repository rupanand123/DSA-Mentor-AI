import { useMutation } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CopyButton } from '@/src/components/shared/CopyButton';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { Label } from '@/src/components/ui/label';
import { Skeleton } from '@/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Textarea } from '@/src/components/ui/textarea';
import { CodeDiffEditor } from '@/src/features/editor/CodeDiffEditor';
import { apiClient } from '@/src/lib/api-client';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';

export function CodeReviewTab({ onApplyCorrected }: { onApplyCorrected: (code: string) => void }) {
  const language = useWorkspaceStore((s) => s.language);
  const platform = useWorkspaceStore((s) => s.platform);
  const problemText = useWorkspaceStore((s) => s.problemText);
  const reviewDraftCode = useWorkspaceStore((s) => s.reviewDraftCode);
  const setReviewDraftCode = useWorkspaceStore((s) => s.setReviewDraftCode);
  const reviewResult = useWorkspaceStore((s) => s.reviewResult);
  const setReviewResult = useWorkspaceStore((s) => s.setReviewResult);
  const customCode = useWorkspaceStore((s) => s.customCode);
  const setStatusMessage = useWorkspaceStore((s) => s.setStatusMessage);

  const [reviewError, setReviewError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiClient.reviewCode({
        problem: problemText,
        code: reviewDraftCode,
        language,
        platform,
      }),
    onMutate: () => {
      setReviewError(null);
      setStatusMessage('Reviewing code with Gemini...');
    },
    onSuccess: (data) => {
      setReviewResult(data);
      setStatusMessage(`Code review completed (${data.issues.length} findings)`);
      toast.success('Code review complete');
    },
    onError: (err: Error) => {
      setReviewError(err.message);
      setStatusMessage('Code review failed');
    },
  });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="review-code-input">
            Paste your {LANGUAGE_META[language].label} solution to review ({platform} format)
          </Label>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setReviewDraftCode(customCode[language] || '')}
          >
            Load from editor
          </Button>
        </div>
        <Textarea
          id="review-code-input"
          value={reviewDraftCode}
          onChange={(e) => setReviewDraftCode(e.target.value)}
          placeholder={`Paste your code here to check for syntax, logical, runtime, TLE, MLE, algorithm, and ${platform} submission format issues...`}
          className="min-h-[140px] font-mono text-[12px]"
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={mutation.isPending || !reviewDraftCode.trim()}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Reviewing...</span>
              </>
            ) : (
              'Run Code Review'
            )}
          </Button>
        </div>
      </div>

      {reviewError && (
        <Alert variant="error">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <AlertTitle>Review failed</AlertTitle>
            <AlertDescription>{reviewError}</AlertDescription>
          </div>
        </Alert>
      )}

      {mutation.isPending && (
        <div className="space-y-2">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      )}

      {reviewResult && !mutation.isPending && (
        <div className="space-y-4">
          <Alert variant={reviewResult.isCorrect ? 'success' : 'warning'}>
            {reviewResult.isCorrect ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1">
              <AlertTitle>
                {reviewResult.isCorrect ? 'Solution looks correct' : 'Issues detected'}
              </AlertTitle>
              <AlertDescription>
                <p>{reviewResult.summary}</p>
                <p className="mt-1 font-mono text-[11px] tabular-nums">
                  Detected Time: {reviewResult.detectedComplexity.time} · Space:{' '}
                  {reviewResult.detectedComplexity.space}
                </p>
              </AlertDescription>
            </div>
          </Alert>

          {reviewResult.issues.length > 0 && (
            <div className="rounded-[4px] border border-[var(--border-default)] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Severity</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Issue & Fix</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reviewResult.issues.map((issue, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="whitespace-nowrap font-medium capitalize">
                        <span
                          className={
                            issue.severity === 'error'
                              ? 'text-[var(--status-error)]'
                              : issue.severity === 'warning'
                                ? 'text-[var(--status-warning)]'
                                : 'text-[var(--text-secondary)]'
                          }
                        >
                          {issue.severity}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap uppercase font-mono text-[11px] text-[var(--text-secondary)]">
                        {issue.category}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-[11px] text-[var(--text-muted)]">
                        {issue.lineHint || '—'}
                      </TableCell>
                      <TableCell className="space-y-1 text-[12px]">
                        <p className="text-[var(--text-primary)]">{issue.description}</p>
                        <p className="text-[var(--text-secondary)]">Fix: {issue.fix}</p>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {reviewResult.changesExplanation.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                Summary of changes
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-[12px] text-[var(--text-secondary)]">
                {reviewResult.changesExplanation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                Original vs Corrected Diff
              </span>
              <div className="flex items-center gap-1.5">
                <CopyButton text={reviewResult.correctedCode} label="Copy corrected" size="xs" />
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => onApplyCorrected(reviewResult.correctedCode)}
                >
                  Apply to editor
                </Button>
              </div>
            </div>
            <CodeDiffEditor
              original={reviewDraftCode}
              modified={reviewResult.correctedCode}
              language={language}
              height="320px"
            />
          </div>
        </div>
      )}
    </div>
  );
}
