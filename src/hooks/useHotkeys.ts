import { useEffect } from 'react';

interface HotkeyHandlers {
  onCommandPalette?: () => void;
  onToggleSidePanel?: () => void;
  onToggleBottomPanel?: () => void;
  onRunTests?: () => void;
  onAnalyze?: () => void;
}

export function useHotkeys(handlers: HotkeyHandlers) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;

      const key = event.key.toLowerCase();
      if (key === 'k' && !event.shiftKey) {
        event.preventDefault();
        handlers.onCommandPalette?.();
      } else if (key === 'b' && !event.shiftKey) {
        event.preventDefault();
        handlers.onToggleSidePanel?.();
      } else if (key === 'j' && !event.shiftKey) {
        event.preventDefault();
        handlers.onToggleBottomPanel?.();
      } else if (key === 'enter' && !event.shiftKey) {
        if (handlers.onRunTests) {
          event.preventDefault();
          handlers.onRunTests();
        }
      } else if (key === 'a' && event.shiftKey) {
        if (handlers.onAnalyze) {
          event.preventDefault();
          handlers.onAnalyze();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
