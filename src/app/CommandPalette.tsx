import { Command } from 'cmdk';
import {
  Bookmark,
  BookOpen,
  Code2,
  History,
  LayoutDashboard,
  MessageSquare,
  Moon,
  Play,
  Plus,
  Search,
  Settings,
  Sun,
  TerminalSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle } from '@/src/components/ui/dialog';
import { Kbd } from '@/src/components/ui/kbd';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { StoredAnalysis, SupportedLanguage } from '@/src/types/dsa';

interface CommandPaletteProps {
  analyses: StoredAnalysis[];
  onTriggerAnalyze?: () => void;
  onTriggerRunTests?: () => void;
}

export function CommandPalette({
  analyses,
  onTriggerAnalyze,
  onTriggerRunTests,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const open = useWorkspaceStore((s) => s.commandPaletteOpen);
  const setOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const toggleSidePanel = useWorkspaceStore((s) => s.toggleSidePanel);
  const toggleBottomPanel = useWorkspaceStore((s) => s.toggleBottomPanel);
  const setLanguage = useWorkspaceStore((s) => s.setLanguage);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const theme = useWorkspaceStore((s) => s.settings.theme);
  const resetProblem = useWorkspaceStore((s) => s.resetProblem);
  const loadStoredAnalysis = useWorkspaceStore((s) => s.loadStoredAnalysis);

  const runAction = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const navItems = [
    { label: 'Go to Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'Go to Solve Workspace', path: '/solve', icon: Code2 },
    { label: 'Go to Coding Chat', path: '/chat', icon: MessageSquare },
    { label: 'Go to Playground', path: '/playground', icon: TerminalSquare },
    { label: 'Go to DSA Topics', path: '/topics', icon: BookOpen },
    { label: 'Go to Saved Problems', path: '/saved', icon: Bookmark },
    { label: 'Go to Analysis History', path: '/history', icon: History },
    { label: 'Go to Settings', path: '/settings', icon: Settings },
  ];

  const itemClass =
    'flex cursor-pointer items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] data-[selected=true]:bg-[var(--accent-subtle)] data-[selected=true]:text-[var(--accent)]';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className="max-w-[560px] overflow-hidden p-0">
        <DialogTitle className="sr-only">Workspace Command Palette</DialogTitle>
        <Command loop className="flex w-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
          <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-3">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <Command.Input
              placeholder="Search commands, routes, languages, or saved problems..."
              className="h-10 w-full bg-transparent text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <Kbd>Esc</Kbd>
          </div>
          <Command.List className="max-h-[360px] overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-[12px] text-[var(--text-muted)]">
              No matching commands or problems.
            </Command.Empty>

            <Command.Group
              heading="Workspace Actions"
              className="mb-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              <Command.Item
                className={itemClass}
                onSelect={() =>
                  runAction(() => {
                    resetProblem();
                    navigate('/solve');
                  })
                }
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-3.5 w-3.5" />
                  New Problem Workspace
                </span>
              </Command.Item>
              {onTriggerAnalyze && (
                <Command.Item className={itemClass} onSelect={() => runAction(onTriggerAnalyze)}>
                  <span className="flex items-center gap-2">
                    <Code2 className="h-3.5 w-3.5" />
                    Analyze Current Problem
                  </span>
                  <Kbd>Ctrl+Shift+A</Kbd>
                </Command.Item>
              )}
              {onTriggerRunTests && (
                <Command.Item className={itemClass} onSelect={() => runAction(onTriggerRunTests)}>
                  <span className="flex items-center gap-2">
                    <Play className="h-3.5 w-3.5" />
                    Run Test Cases
                  </span>
                  <Kbd>Ctrl+Enter</Kbd>
                </Command.Item>
              )}
              <Command.Item className={itemClass} onSelect={() => runAction(toggleSidePanel)}>
                <span>Toggle Side Explorer</span>
                <Kbd>Ctrl+B</Kbd>
              </Command.Item>
              <Command.Item className={itemClass} onSelect={() => runAction(toggleBottomPanel)}>
                <span>Toggle Bottom Panel</span>
                <Kbd>Ctrl+J</Kbd>
              </Command.Item>
              <Command.Item
                className={itemClass}
                onSelect={() => runAction(() => setTheme(theme === 'dark' ? 'light' : 'dark'))}
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme
                </span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Navigation"
              className="mb-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {navItems.map((item) => (
                <Command.Item
                  key={item.path}
                  className={itemClass}
                  onSelect={() => runAction(() => navigate(item.path))}
                >
                  <span className="flex items-center gap-2">
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Editor Language"
              className="mb-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
            >
              {(Object.keys(LANGUAGE_META) as SupportedLanguage[]).map((lang) => (
                <Command.Item
                  key={lang}
                  className={itemClass}
                  onSelect={() => runAction(() => setLanguage(lang))}
                >
                  <span>Set Language: {LANGUAGE_META[lang].label}</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    .{LANGUAGE_META[lang].extension}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            {analyses.length > 0 && (
              <Command.Group
                heading="Recent & Saved Problems"
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]"
              >
                {analyses.slice(0, 12).map((record) => (
                  <Command.Item
                    key={record.id}
                    value={`${record.title} ${record.platform} ${record.topics.join(' ')}`}
                    className={itemClass}
                    onSelect={() =>
                      runAction(() => {
                        loadStoredAnalysis(record);
                        navigate('/solve');
                      })
                    }
                  >
                    <span className="truncate">{record.title}</span>
                    <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                      {record.platform}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
