import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { CommandPalette } from '@/src/app/CommandPalette';
import { ActivityBar } from '@/src/app/layouts/ActivityBar';
import { SidePanel, SidePanelContent } from '@/src/app/layouts/SidePanel';
import { StatusBar } from '@/src/app/layouts/StatusBar';
import { TopBar } from '@/src/app/layouts/TopBar';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { ErrorBoundary } from '@/src/components/shared/ErrorBoundary';
import { Sheet, SheetContent, SheetTitle } from '@/src/components/ui/sheet';
import { useHotkeys } from '@/src/hooks/useHotkeys';
import { apiClient } from '@/src/lib/api-client';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';

export function AppShell() {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { analyses } = useAuth();
  const setCommandPaletteOpen = useWorkspaceStore((s) => s.setCommandPaletteOpen);
  const commandPaletteOpen = useWorkspaceStore((s) => s.commandPaletteOpen);
  const toggleSidePanel = useWorkspaceStore((s) => s.toggleSidePanel);
  const toggleBottomPanel = useWorkspaceStore((s) => s.toggleBottomPanel);

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: apiClient.getHealth,
    refetchInterval: 60_000,
    retry: 1,
  });

  const handleTriggerAnalyze = useCallback(() => {
    window.dispatchEvent(new CustomEvent('dsa-mentor:analyze'));
  }, []);

  const handleTriggerRunTests = useCallback(() => {
    window.dispatchEvent(new CustomEvent('dsa-mentor:run-tests'));
  }, []);

  useHotkeys({
    onCommandPalette: () => setCommandPaletteOpen(!commandPaletteOpen),
    onToggleSidePanel: toggleSidePanel,
    onToggleBottomPanel: toggleBottomPanel,
    onAnalyze: handleTriggerAnalyze,
    onRunTests: handleTriggerRunTests,
  });

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar onOpenMobileDrawer={() => setMobileDrawerOpen(true)} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <ActivityBar />
        <SidePanel />

        <main className="min-w-0 flex-1 overflow-hidden bg-[var(--bg-surface)]">
          <ErrorBoundary>
            <Outlet context={{ health: healthQuery.data }} />
          </ErrorBoundary>
        </main>
      </div>

      <StatusBar health={healthQuery.data} />

      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent side="left" className="p-0">
          <SheetTitle className="sr-only">Workspace Explorer</SheetTitle>
          <SidePanelContent onNavigateItem={() => setMobileDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <CommandPalette
        analyses={analyses}
        onTriggerAnalyze={handleTriggerAnalyze}
        onTriggerRunTests={handleTriggerRunTests}
      />
    </div>
  );
}
