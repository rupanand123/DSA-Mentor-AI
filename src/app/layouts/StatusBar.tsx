import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { HealthResponse } from '@/src/types/dsa';

export function StatusBar({ health }: { health?: HealthResponse }) {
  const language = useWorkspaceStore((s) => s.language);
  const cursorPosition = useWorkspaceStore((s) => s.cursorPosition);
  const lastRunTimeMs = useWorkspaceStore((s) => s.lastRunTimeMs);
  const statusMessage = useWorkspaceStore((s) => s.statusMessage);

  const runnerOnline = health?.status === 'online';
  const langAvailable = health?.runners ? health.runners[language] : false;

  return (
    <footer className="flex h-[22px] shrink-0 items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--bg-activity)] px-2.5 text-[11px] text-[var(--text-secondary)]">
      <div className="flex min-w-0 items-center gap-3 overflow-hidden">
        <span className="truncate font-mono">{health?.model || 'gemini-helium'}</span>
        <span className="text-[var(--text-muted)]" aria-hidden="true">
          |
        </span>
        <span className="shrink-0 whitespace-nowrap">
          Runner: {runnerOnline ? (langAvailable ? 'online' : 'compiler unavailable') : 'offline'}
        </span>
        <span className="hidden text-[var(--text-muted)] sm:inline" aria-hidden="true">
          |
        </span>
        <span className="hidden truncate text-[var(--text-muted)] sm:inline">{statusMessage}</span>
      </div>

      <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
        {lastRunTimeMs !== null && (
          <span className="hidden sm:inline">{lastRunTimeMs} ms</span>
        )}
        <span className="hidden md:inline">
          Ln {cursorPosition.line}, Col {cursorPosition.col}
        </span>
        <span>{LANGUAGE_META[language].label}</span>
      </div>
    </footer>
  );
}
