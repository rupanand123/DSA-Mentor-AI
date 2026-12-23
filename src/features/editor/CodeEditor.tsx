import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { useResolvedTheme } from '@/src/components/shared/ThemeProvider';
import { Skeleton } from '@/src/components/ui/skeleton';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { SupportedLanguage } from '@/src/types/dsa';

interface CodeEditorProps {
  value: string;
  language: SupportedLanguage;
  onChange?: (val: string) => void;
  readOnly?: boolean;
  height?: string;
  onMountRef?: (formatFn: () => void) => void;
}

export function CodeEditor({
  value,
  language,
  onChange,
  readOnly = false,
  height = '100%',
  onMountRef,
}: CodeEditorProps) {
  const theme = useResolvedTheme();
  const fontSize = useWorkspaceStore((s) => s.settings.editorFontSize);
  const setCursorPosition = useWorkspaceStore((s) => s.setCursorPosition);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !editorRef.current) return;
      const { width, height: nextHeight } = entry.contentRect;
      if (width <= 0 || nextHeight <= 0) return;

      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        editorRef.current?.layout({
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

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      setCursorPosition(e.position.lineNumber, e.position.column);
    });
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
    if (onMountRef) {
      onMountRef(() => {
        void editor.getAction('editor.action.formatDocument')?.run();
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={height !== '100%' ? { height } : undefined}
    >
      <Editor
        height="100%"
        width="100%"
        language={LANGUAGE_META[language].monacoId}
        value={value}
        onChange={(next) => onChange?.(next ?? '')}
        onMount={handleMount}
        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
        loading={
          <div className="h-full w-full space-y-2 p-4 bg-[var(--bg-surface)]">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        }
        options={{
          readOnly,
          fontSize,
          fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: false,
          lineNumbers: 'on',
          tabSize: 4,
          wordWrap: 'off',
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'line',
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
          },
          overviewRulerBorder: false,
        }}
      />
    </div>
  );
}
