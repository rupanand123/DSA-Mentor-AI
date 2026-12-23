import { LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { useResolvedTheme } from '@/src/components/shared/ThemeProvider';
import { Button } from '@/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { Kbd } from '@/src/components/ui/kbd';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { LANGUAGE_META } from '@/src/lib/constants';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { SupportedLanguage } from '@/src/types/dsa';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/solve': 'Solve',
  '/chat': 'Coding Chat',
  '/playground': 'Playground',
  '/topics': 'Topics',
  '/saved': 'Saved',
  '/history': 'History',
  '/settings': 'Settings',
};

export function TopBar({ onOpenMobileDrawer }: { onOpenMobileDrawer: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const resolvedTheme = useResolvedTheme();
  const { user, signingIn, signInWithGoogle, signOutUser, persistSettings } = useAuth();

  const language = useWorkspaceStore((s) => s.language);
  const setLanguage = useWorkspaceStore((s) => s.setLanguage);
  const problemTitle = useWorkspaceStore((s) => s.problemTitle);
  const settings = useWorkspaceStore((s) => s.settings);
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);

  const routeLabel = ROUTE_LABELS[location.pathname] || 'Workspace';

  const handleToggleTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    void persistSettings({ ...settings, theme: nextTheme });
  };

  return (
    <header className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-activity)] px-2.5">
      {/* Left: mobile drawer + brand + breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenMobileDrawer}
          aria-label="Open explorer sidebar"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="shrink-0 whitespace-nowrap text-[13px] font-semibold tracking-tight text-[var(--text-primary)] cursor-pointer hover:text-[var(--accent)] transition-colors"
        >
          DSA Mentor AI
        </button>

        <span className="hidden text-[var(--text-muted)] sm:inline" aria-hidden="true">
          /
        </span>
        <span className="hidden shrink-0 text-[12px] text-[var(--text-secondary)] sm:inline">
          {routeLabel}
        </span>

        {location.pathname === '/solve' && problemTitle && (
          <>
            <span className="hidden text-[var(--text-muted)] lg:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden max-w-[200px] truncate text-[12px] font-medium text-[var(--text-primary)] lg:inline">
              {problemTitle}
            </span>
          </>
        )}
      </div>

      {/* Center: Command Palette trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        className="hidden h-7 w-full max-w-[340px] items-center justify-between gap-2 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-[12px] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--text-secondary)] sm:flex cursor-pointer"
        aria-label="Open command palette"
      >
        <span className="flex items-center gap-1.5 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search or run a command...</span>
        </span>
        <Kbd className="shrink-0">Ctrl+K</Kbd>
      </button>

      {/* Right: Language select, theme toggle, user auth menu */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="hidden w-[112px] md:block">
          <Select value={language} onValueChange={(v) => setLanguage(v as SupportedLanguage)}>
            <SelectTrigger className="h-7 text-[12px]" aria-label="Select programming language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LANGUAGE_META) as SupportedLanguage[]).map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {LANGUAGE_META[lang].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setCommandPaletteOpen(true)}
          className="sm:hidden"
          aria-label="Search commands"
        >
          <Search className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleToggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </Button>

        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-7 items-center gap-1.5 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                aria-label="Account menu"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Account avatar'}
                    referrerPolicy="no-referrer"
                    className="h-4 w-4 rounded-[3px] object-cover"
                  />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-[var(--accent)] text-[10px] font-semibold text-white">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[100px] truncate lg:inline">
                  {user.displayName || user.email}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="font-normal">
                <div className="truncate font-medium text-[var(--text-primary)]">
                  {user.displayName || 'Developer'}
                </div>
                <div className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                <Settings className="h-3.5 w-3.5" />
                Workspace Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void signOutUser()}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="h-7 px-2.5 text-[12px]"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
          </Button>
        )}
      </div>
    </header>
  );
}
