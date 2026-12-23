import {
  Bookmark,
  BookOpen,
  Code2,
  History,
  LayoutDashboard,
  MessageSquare,
  PanelLeft,
  Settings,
  TerminalSquare,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Kbd } from '@/src/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/src/components/ui/tooltip';
import { cn } from '@/src/lib/utils';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/solve', label: 'Solve Workspace', icon: Code2 },
  { to: '/chat', label: 'Coding Chat', icon: MessageSquare },
  { to: '/playground', label: 'Playground', icon: TerminalSquare },
  { to: '/topics', label: 'Topics', icon: BookOpen },
  { to: '/saved', label: 'Saved Problems', icon: Bookmark },
  { to: '/history', label: 'History', icon: History },
] as const;

export function ActivityBar() {
  const sidePanelOpen = useWorkspaceStore((s) => s.sidePanelOpen);
  const toggleSidePanel = useWorkspaceStore((s) => s.toggleSidePanel);

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden w-12 shrink-0 flex-col items-center justify-between border-r border-[var(--border-default)] bg-[var(--bg-activity)] py-1.5 md:flex"
    >
      <div className="flex w-full flex-col items-center gap-0.5">
        {NAV_ITEMS.map((item) => (
          <Tooltip key={item.to} delayDuration={200}>
            <TooltipTrigger asChild>
              <NavLink
                to={item.to}
                end={'end' in item ? item.end : false}
                aria-label={item.label}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-9 w-full items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[var(--accent)]',
                    isActive &&
                      'bg-[var(--bg-panel)] text-[var(--text-primary)] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[2px] before:bg-[var(--accent)]'
                  )
                }
              >
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </NavLink>
            </TooltipTrigger>
            <TooltipContent side="right">{item.label}</TooltipContent>
          </Tooltip>
        ))}

        <div className="my-1 h-px w-6 bg-[var(--border-default)]" />

        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={toggleSidePanel}
              aria-label="Toggle side explorer"
              aria-pressed={sidePanelOpen}
              className={cn(
                'flex h-9 w-full items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer',
                sidePanelOpen && 'text-[var(--text-primary)]'
              )}
            >
              <PanelLeft className="h-[17px] w-[17px]" strokeWidth={1.6} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>Toggle Explorer</span>
            <Kbd>Ctrl+B</Kbd>
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="flex w-full flex-col items-center">
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <NavLink
              to="/settings"
              aria-label="Settings"
              className={({ isActive }) =>
                cn(
                  'relative flex h-9 w-full items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]',
                  isActive &&
                    'bg-[var(--bg-panel)] text-[var(--text-primary)] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[2px] before:bg-[var(--accent)]'
                )
              }
            >
              <Settings className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </NavLink>
          </TooltipTrigger>
          <TooltipContent side="right">Settings</TooltipContent>
        </Tooltip>
      </div>
    </aside>
  );
}
