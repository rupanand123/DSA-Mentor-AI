import { DiffEditor, type DiffOnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { useResolvedTheme } from '@/src/components/shared/ThemeProvider';
import { Skeleton } from '@/src/components/ui/skeleton';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { SupportedLanguage } from '@/src/types/dsa';

export function CodeDiffEditor({
  original,
  modified,
  language,
  height = '340px',
}: {
  original: string;
  modified: string;
  language: SupportedLanguage;
  height?: string;
}) {
  const theme = useResolvedTheme();
  const fontSize = useWorkspaceStore((s) => s.settings.editorFontSize);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const diffEditorRef = useRef<Parameters<DiffOnMount>[0] | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !diffEditorRef.current) return;
      const { width, height: nextHeight } = entry.contentRect;
      if (width <= 0 || nextHeight <= 0) return;

      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        diffEditorRef.current?.layout({
          width: Math.floor(width),
          height: Math.floor(nextHeight),
        });
      });
    });

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleMount: DiffOnMount = (editor) => {
    diffEditorRef.current = editor;
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        window.requestAnimationFrame(() => {
          editor.layout({
            width: Math.floor(rect.width),
            height: Math.floor(rect.height),
          });
        });
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-[4px] border border-[var(--border-default)]"
      style={{ height }}
    >
      <DiffEditor
        original={original}
        modified={modified}
        language={LANGUAGE_META[language].monacoId}
        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
        onMount={handleMount}
        height="100%"
        width="100%"
        loading={
          <div className="h-full w-full space-y-2 p-4 bg-[var(--bg-surface)]">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        }
        options={{
          readOnly: true,
          fontSize,
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          renderSideBySide: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: false,
          originalEditable: false,
        }}
      />
    </div>
  );
}
