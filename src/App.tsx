import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from '@/src/app/layouts/AppShell';
import { AuthProvider } from '@/src/components/shared/AuthProvider';
import { ErrorBoundary } from '@/src/components/shared/ErrorBoundary';
import { ThemeProvider, useResolvedTheme } from '@/src/components/shared/ThemeProvider';
import { TooltipProvider } from '@/src/components/ui/tooltip';
import { ChatPage } from '@/src/pages/ChatPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { HistoryPage } from '@/src/pages/HistoryPage';
import { PlaygroundPage } from '@/src/pages/PlaygroundPage';
import { SavedPage } from '@/src/pages/SavedPage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { SolvePage } from '@/src/pages/SolvePage';
import { TopicsPage } from '@/src/pages/TopicsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ThemedToaster() {
  const theme = useResolvedTheme();
  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      toastOptions={{
        style: {
          borderRadius: '4px',
          fontSize: '12px',
          border: '1px solid var(--border-default)',
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
        },
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <TooltipProvider>
              <BrowserRouter>
                <Routes>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/solve" element={<SolvePage />} />
                    <Route path="/chat" element={<ChatPage />} />
                    <Route path="/playground" element={<PlaygroundPage />} />
                    <Route path="/topics" element={<TopicsPage />} />
                    <Route path="/saved" element={<SavedPage />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Routes>
              </BrowserRouter>
              <ThemedToaster />
            </TooltipProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
