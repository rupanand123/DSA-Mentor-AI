import { CodeBlock } from '@/src/components/shared/CodeBlock';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { CodeReviewTab } from '@/src/features/code-review/CodeReviewTab';
import {
  useWorkspaceStore,
  type AnalysisTabKey,
  type CodeTabKey,
} from '@/src/store/useWorkspaceStore';

export function AnalysisDock({
  isAnalyzing,
  onLoadApproachCode,
  onApplyCorrectedCode,
}: {
  isAnalyzing: boolean;
  onLoadApproachCode: (approach: CodeTabKey) => void;
  onApplyCorrectedCode: (code: string) => void;
}) {
  const analysis = useWorkspaceStore((s) => s.currentAnalysis);
  const activeTab = useWorkspaceStore((s) => s.activeAnalysisTab);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveAnalysisTab);

  const renderLoading = () => (
    <div className="space-y-3 p-3">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );

  const renderEmpty = () => (
    <EmptyState message="Paste a coding problem and run Analyze to inspect problem understanding, brute-force vs optimal approaches, complexity, dry run, edge cases, and detected topics." />
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as AnalysisTabKey)}
      className="flex h-full flex-col bg-[var(--bg-surface)]"
    >
      <TabsList className="shrink-0">
        <TabsTrigger value="understanding">Understanding</TabsTrigger>
        <TabsTrigger value="approaches">Approaches</TabsTrigger>
        <TabsTrigger value="complexity">Complexity</TabsTrigger>
        <TabsTrigger value="dryRun">Dry Run</TabsTrigger>
        <TabsTrigger value="edgeCases">Edge Cases</TabsTrigger>
        <TabsTrigger value="topics">Topics</TabsTrigger>
        <TabsTrigger value="review">Review</TabsTrigger>
      </TabsList>

      <TabsContent value="understanding" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : (
          <div className="space-y-4 text-[13px]">
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {analysis.title}
              </h3>
              <p className="mt-1 text-[var(--text-secondary)]">{analysis.problemSummary}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-2">
              <div>
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                  What the problem asks
                </h4>
                <p className="mt-1 text-[var(--text-secondary)]">{analysis.whatIsAsked}</p>
              </div>
              <div>
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Inputs and expected output
                </h4>
                <p className="mt-1 text-[var(--text-secondary)]">{analysis.inputOutput}</p>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                Main challenge
              </h4>
              <p className="mt-1 text-[var(--text-secondary)]">{analysis.mainChallenge}</p>
            </div>

            {analysis.codeStyle === 'stdin' && analysis.stdinFormat && (
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2.5">
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Standard input (stdin) format
                </h4>
                <p className="mt-1 font-mono text-[12px] text-[var(--text-secondary)]">
                  {analysis.stdinFormat}
                </p>
              </div>
            )}

            {analysis.codeStyle === 'platform' && analysis.signatureProvided === false && (
              <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2.5 text-[12px] text-[var(--text-secondary)]">
                No starter code template was pasted, so the function signature was inferred from the problem statement. Verify the method name and parameter types match the platform editor.
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-2">
              <div>
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">Constraints</h4>
                <ul className="mt-1 list-disc space-y-1 pl-4 font-mono text-[12px] text-[var(--text-secondary)]">
                  {analysis.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Key observations
                </h4>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] text-[var(--text-secondary)]">
                  {analysis.observations.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>

            {analysis.interviewTips.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Interview notes
                </h4>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] text-[var(--text-secondary)]">
                  {analysis.interviewTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </TabsContent>

      <TabsContent value="approaches" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : (
          <div className="space-y-5">
            {(
              [
                {
                  key: 'bruteForce' as const,
                  label: 'Brute Force',
                  data: analysis.approaches.bruteForce,
                },
                {
                  key: 'optimal' as const,
                  label: 'Optimal',
                  data: analysis.approaches.optimal,
                },
                {
                  key: 'shortest' as const,
                  label: 'Shortest / Efficient',
                  data: analysis.approaches.shortest,
                },
              ] as const
            ).map(({ key, label, data }) => (
              <section
                key={key}
                className="space-y-2.5 border-b border-[var(--border-subtle)] pb-4 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
                    <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                      {data.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                      Time: {data.timeComplexity} · Space: {data.spaceComplexity}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => onLoadApproachCode(key)}
                    >
                      Open in editor
                    </Button>
                  </div>
                </div>

                <p className="text-[13px] text-[var(--text-secondary)]">{data.explanation}</p>

                {data.algorithm && (
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Algorithm: </span>
                    {data.algorithm}
                  </p>
                )}

                {data.dataStructures && data.dataStructures.length > 0 && (
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Data structures: </span>
                    {data.dataStructures.join(', ')}
                  </p>
                )}

                {data.whyBetter && (
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Why it improves: </span>
                    {data.whyBetter}
                  </p>
                )}

                {data.inefficiencyNote && (
                  <p className="text-[12px] text-[var(--status-warning)]">
                    Limitation: {data.inefficiencyNote}
                  </p>
                )}

                {data.tradeOffs && (
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Trade-offs: </span>
                    {data.tradeOffs}
                  </p>
                )}

                {data.alternativeApproaches && data.alternativeApproaches.length > 0 && (
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="font-medium text-[var(--text-primary)]">Alternatives: </span>
                    {data.alternativeApproaches.join(' · ')}
                  </p>
                )}

                <CodeBlock code={data.pseudocode} title={`${label} pseudocode`} />
              </section>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="complexity" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-panel)] sm:grid-cols-4">
              {[
                { label: 'Best-case time', value: analysis.complexity.best },
                { label: 'Average-case time', value: analysis.complexity.average },
                { label: 'Worst-case time', value: analysis.complexity.worst },
                { label: 'Auxiliary space', value: analysis.complexity.space },
              ].map((item) => (
                <div key={item.label} className="p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">{item.label}</div>
                  <div className="mt-1 font-mono text-[14px] font-semibold tabular-nums text-[var(--text-primary)]">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <h4 className="text-[12px] font-semibold text-[var(--text-primary)]">
                Plain-English explanation
              </h4>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {analysis.complexity.explanation}
              </p>
            </div>
          </div>
        )}
      </TabsContent>

      <TabsContent value="dryRun" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : analysis.dryRun.length === 0 ? (
          <EmptyState message="No dry run steps were returned for this problem." />
        ) : (
          <div className="rounded-[4px] border border-[var(--border-default)] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Step</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Variables</TableHead>
                  <TableHead>Data Structure</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analysis.dryRun.map((row) => (
                  <TableRow key={row.step}>
                    <TableCell className="font-mono text-[12px] tabular-nums text-[var(--text-muted)]">
                      {row.step}
                    </TableCell>
                    <TableCell className="font-mono text-[12px]">{row.state}</TableCell>
                    <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                      {row.variables}
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                      {row.dataStructure}
                    </TableCell>
                    <TableCell className="text-[12px]">{row.action}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>

      <TabsContent value="edgeCases" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : analysis.edgeCases.length === 0 ? (
          <EmptyState message="No specific edge cases were returned." />
        ) : (
          <div className="rounded-[4px] border border-[var(--border-default)] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case</TableHead>
                  <TableHead>Input example</TableHead>
                  <TableHead>Expected behavior</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analysis.edgeCases.map((ec, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium whitespace-nowrap">{ec.caseName}</TableCell>
                    <TableCell className="font-mono text-[12px] text-[var(--text-secondary)]">
                      {ec.inputExample}
                    </TableCell>
                    <TableCell className="text-[12px] text-[var(--text-secondary)]">
                      {ec.expectedBehavior}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TabsContent>

      <TabsContent value="topics" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {isAnalyzing ? (
          renderLoading()
        ) : !analysis ? (
          renderEmpty()
        ) : analysis.topics.length === 0 ? (
          <EmptyState message="No topics identified." />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-[4px] border border-[var(--border-default)]">
            {analysis.topics.map((topic, i) => (
              <div key={i} className="p-3">
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {topic.name}
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{topic.reason}</p>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="review" className="min-h-0 flex-1 overflow-y-auto p-3.5">
        <CodeReviewTab onApplyCorrected={onApplyCorrectedCode} />
      </TabsContent>
    </Tabs>
  );
}
