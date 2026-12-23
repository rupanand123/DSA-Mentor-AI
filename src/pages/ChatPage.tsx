import { AlertCircle, Loader2, MessageSquare, RotateCcw, Send, Trash2 } from 'lucide-react';
import { type ComponentPropsWithoutRef, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CopyButton } from '@/src/components/shared/CopyButton';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Button } from '@/src/components/ui/button';
import { Label } from '@/src/components/ui/label';
import { Skeleton } from '@/src/components/ui/skeleton';
import { Switch } from '@/src/components/ui/switch';
import { Textarea } from '@/src/components/ui/textarea';
import { apiClient } from '@/src/lib/api-client';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { ChatMessage, ProblemPlatform, SupportedLanguage } from '@/src/types/dsa';

const SUGGESTED_PROMPTS = [
  {
    title: 'Explain sliding window',
    prompt: 'Explain the sliding window pattern with a clear template and when to use fixed vs variable windows.',
  },
  {
    title: 'Debug binary search bounds',
    prompt: 'How do I avoid infinite loops and off-by-one bugs between `lo < hi` and `lo <= hi` in binary search?',
  },
  {
    title: 'Compare hash map vs sorting',
    prompt: 'Compare using a hash map versus sorting for LeetCode Two Sum, including time, space, and duplicate handling.',
  },
  {
    title: 'Time complexity of recursion',
    prompt: 'Walk through how to compute time and auxiliary space complexity for recursive backtracking solutions.',
  },
] as const;

interface PendingChatRequest {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context?: {
    problem?: string;
    code?: string;
    language?: SupportedLanguage;
    platform?: ProblemPlatform;
  };
}

function MarkdownCode({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'code'> & { inline?: boolean }) {
  const match = /language-([\w+-]+)/.exec(className || '');
  const raw = String(children ?? '');
  const isBlock = Boolean(match) || raw.includes('\n');

  if (!isBlock) {
    return (
      <code
        className="rounded-[3px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1 py-0.5 font-mono text-[12px] text-[var(--text-primary)]"
        {...props}
      >
        {children}
      </code>
    );
  }

  const codeText = raw.replace(/\n$/, '');
  const langLabel = match ? match[1] : 'code';

  return (
    <div className="my-2.5 overflow-hidden rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-canvas)]">
      <div className="flex h-7 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5">
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{langLabel}</span>
        <CopyButton text={codeText} size="xs" />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-[1.55] text-[var(--text-primary)]">
        <code className={className} {...props}>
          {codeText}
        </code>
      </pre>
    </div>
  );
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatPage() {
  const chatMessages = useWorkspaceStore((s) => s.chatMessages);
  const addChatMessage = useWorkspaceStore((s) => s.addChatMessage);
  const clearChatMessages = useWorkspaceStore((s) => s.clearChatMessages);
  const includeChatContext = useWorkspaceStore((s) => s.includeChatContext);
  const setIncludeChatContext = useWorkspaceStore((s) => s.setIncludeChatContext);

  const problemText = useWorkspaceStore((s) => s.problemText);
  const platform = useWorkspaceStore((s) => s.platform);
  const language = useWorkspaceStore((s) => s.language);
  const customCode = useWorkspaceStore((s) => s.customCode);
  const currentAnalysis = useWorkspaceStore((s) => s.currentAnalysis);
  const activeCodeTab = useWorkspaceStore((s) => s.activeCodeTab);
  const setStatusMessage = useWorkspaceStore((s) => s.setStatusMessage);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayload, setFailedPayload] = useState<PendingChatRequest | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeCode =
    activeCodeTab === 'custom'
      ? customCode[language]
      : currentAnalysis?.code?.[activeCodeTab]?.[language] || customCode[language];

  const hasContext = Boolean(problemText.trim() || activeCode.trim());

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages.length, sending]);

  const executeChatRequest = async (payload: PendingChatRequest) => {
    setSending(true);
    setError(null);
    setFailedPayload(null);
    setStatusMessage('Waiting for coding chat response...');
    try {
      const res = await apiClient.sendChatMessage(payload);
      const assistantMessage: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: res.reply,
        isCodingRelated: res.isCodingRelated,
        modelUsed: res.modelUsed,
        createdAt: new Date().toISOString(),
      };
      addChatMessage(assistantMessage);
      setStatusMessage(res.isCodingRelated ? `Chat reply ready (${res.modelUsed})` : 'Off-topic request declined');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send chat message.';
      setError(msg);
      setFailedPayload(payload);
      setStatusMessage('Chat request failed');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (rawText?: string) => {
    const content = (rawText ?? input).trim();
    if (!content || sending) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...chatMessages, userMessage]
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content }));

    const context =
      includeChatContext && hasContext
        ? {
            problem: problemText.trim() ? problemText.slice(0, 12000) : undefined,
            code: activeCode.trim() ? activeCode.slice(0, 12000) : undefined,
            language,
            platform,
          }
        : undefined;

    addChatMessage(userMessage);
    if (!rawText) setInput('');

    await executeChatRequest({
      messages: nextHistory,
      context,
    });
  };

  const handleRetry = () => {
    if (!failedPayload || sending) return;
    void executeChatRequest(failedPayload);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleClear = () => {
    clearChatMessages();
    setError(null);
    setFailedPayload(null);
    setStatusMessage('Cleared chat conversation');
    textareaRef.current?.focus();
  };

  return (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      {/* Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <MessageSquare className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div className="min-w-0">
            <h1 className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
              Coding Chat
            </h1>
            <p className="hidden truncate text-[11px] text-[var(--text-muted)] sm:block">
              Scoped strictly to programming, DSA, debugging, complexity, and platform submission formats.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={chatMessages.length === 0 && !error}
          onClick={handleClear}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear</span>
        </Button>
      </div>

      {/* Scrollable thread */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {chatMessages.length === 0 && !sending ? (
          <div className="mx-auto flex max-w-[760px] flex-col gap-5 px-4 py-10">
            <div className="space-y-1.5">
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Ask a coding or DSA question
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Get step-by-step algorithm help, debug edge cases, or verify LeetCode and GeeksforGeeks submission signatures. Non-coding questions are declined automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => void handleSend(item.prompt)}
                  className="flex flex-col items-start gap-1 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-panel)] p-3 text-left transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </span>
                  <span className="line-clamp-2 text-[12px] text-[var(--text-secondary)]">
                    {item.prompt}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-[840px] divide-y divide-[var(--border-subtle)] px-4">
            {chatMessages.map((msg) => {
              const isUser = msg.role === 'user';
              const isRefusal = !isUser && msg.isCodingRelated === false;
              return (
                <article key={msg.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          isUser
                            ? 'font-semibold text-[var(--text-primary)]'
                            : 'font-semibold text-[var(--accent)]'
                        }
                      >
                        {isUser ? 'You' : 'DSA Mentor AI'}
                      </span>
                      {isRefusal && (
                        <span className="text-[11px] font-medium text-[var(--status-warning)]">
                          Scope notice
                        </span>
                      )}
                      {!isUser && msg.modelUsed && (
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {msg.modelUsed}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                      {formatMessageTime(msg.createdAt)}
                    </span>
                  </div>

                  {isUser ? (
                    <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-primary)]">
                      {msg.content}
                    </p>
                  ) : (
                    <div className="ide-prose text-[13px] leading-relaxed text-[var(--text-primary)]">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          pre: ({ children }) => <>{children}</>,
                          code: MarkdownCode,
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </article>
              );
            })}

            {sending && (
              <div className="py-4 space-y-2">
                <div className="text-[11px] font-semibold text-[var(--accent)]">
                  DSA Mentor AI
                </div>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-16 w-full" />
              </div>
            )}

            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Footer composer */}
      <div className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-panel)] px-4 py-3">
        <div className="mx-auto max-w-[840px] space-y-2.5">
          {error && (
            <Alert variant="error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                <div>
                  <AlertTitle>Message failed</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </div>
                {failedPayload && (
                  <Button type="button" variant="secondary" size="xs" onClick={handleRetry}>
                    <RotateCcw className="h-3 w-3" />
                    <span>Retry</span>
                  </Button>
                )}
              </div>
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Switch
                id="include-chat-context"
                checked={includeChatContext}
                onCheckedChange={setIncludeChatContext}
              />
              <Label
                htmlFor="include-chat-context"
                className="text-[12px] font-normal text-[var(--text-secondary)] cursor-pointer"
              >
                Include my current problem and editor code
              </Label>
            </div>
            {includeChatContext && hasContext && (
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {platform} · {LANGUAGE_META[language].label}
              </span>
            )}
          </div>

          <div className="flex items-end gap-2">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={8000}
              placeholder="Ask about an algorithm, debug your code, or request a LeetCode/GfG solution... (Enter to send, Shift+Enter for newline)"
              className="min-h-[68px] max-h-[180px] flex-1 resize-y bg-[var(--bg-surface)] text-[13px] leading-relaxed"
              disabled={sending}
            />
            <Button
              type="button"
              onClick={() => void handleSend()}
              disabled={sending || !input.trim()}
              className="h-9 shrink-0 px-3"
              aria-label="Send message"
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          {input.length > 6000 && (
            <div className="text-right font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
              {input.length} / 8000
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
