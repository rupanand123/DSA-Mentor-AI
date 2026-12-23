import { toast } from 'sonner';
import { useAuth } from '@/src/components/shared/AuthProvider';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { LANGUAGE_META } from '@/src/lib/constants';
import { clampInt, BLUEPRINT_LIMITS } from '@/src/lib/validation';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type { SupportedLanguage, ThemePreference } from '@/src/types/dsa';

export function SettingsPage() {
  const { user, persistSettings, signInWithGoogle, signOutUser } = useAuth();
  const settings = useWorkspaceStore((s) => s.settings);

  const updateField = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) => {
    const next = { ...settings, [key]: value };
    void persistSettings(next)
      .then(() => {
        toast.success(user ? 'Settings synced to account' : 'Settings updated locally');
      })
      .catch((err: Error) => toast.error(err.message));
  };

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-6">
      <div className="mx-auto max-w-[720px] space-y-6">
        <div className="border-b border-[var(--border-default)] pb-3">
          <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">Settings</h1>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Configure editor appearance, default language, and sandbox execution limits.
          </p>
        </div>

        <section className="divide-y divide-[var(--border-subtle)] rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <Label htmlFor="theme-pref" className="text-[13px] text-[var(--text-primary)]">
                Theme
              </Label>
              <p className="text-[12px] text-[var(--text-muted)]">
                Match your operating system or force Light / Dark mode.
              </p>
            </div>
            <div className="w-[160px]">
              <Select
                value={settings.theme}
                onValueChange={(v) => updateField('theme', v as ThemePreference)}
              >
                <SelectTrigger id="theme-pref">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="system">System</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <Label htmlFor="default-lang" className="text-[13px] text-[var(--text-primary)]">
                Default language
              </Label>
              <p className="text-[12px] text-[var(--text-muted)]">
                Selected automatically when starting a new problem workspace.
              </p>
            </div>
            <div className="w-[160px]">
              <Select
                value={settings.defaultLanguage}
                onValueChange={(v) => updateField('defaultLanguage', v as SupportedLanguage)}
              >
                <SelectTrigger id="default-lang">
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
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <Label htmlFor="font-size" className="text-[13px] text-[var(--text-primary)]">
                Editor font size (px)
              </Label>
              <p className="text-[12px] text-[var(--text-muted)]">
                Range: {BLUEPRINT_LIMITS.FONT_SIZE_MIN} to {BLUEPRINT_LIMITS.FONT_SIZE_MAX} px.
              </p>
            </div>
            <Input
              id="font-size"
              type="number"
              min={BLUEPRINT_LIMITS.FONT_SIZE_MIN}
              max={BLUEPRINT_LIMITS.FONT_SIZE_MAX}
              value={settings.editorFontSize}
              onChange={(e) =>
                updateField(
                  'editorFontSize',
                  clampInt(
                    Number(e.target.value),
                    BLUEPRINT_LIMITS.FONT_SIZE_MIN,
                    BLUEPRINT_LIMITS.FONT_SIZE_MAX
                  )
                )
              }
              className="w-[120px] font-mono tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <Label htmlFor="runner-timeout" className="text-[13px] text-[var(--text-primary)]">
                Runner time limit (ms)
              </Label>
              <p className="text-[12px] text-[var(--text-muted)]">
                Per test case timeout ({BLUEPRINT_LIMITS.TIMEOUT_MS_MIN}–{BLUEPRINT_LIMITS.TIMEOUT_MS_MAX} ms).
              </p>
            </div>
            <Input
              id="runner-timeout"
              type="number"
              step={500}
              min={BLUEPRINT_LIMITS.TIMEOUT_MS_MIN}
              max={BLUEPRINT_LIMITS.TIMEOUT_MS_MAX}
              value={settings.runnerTimeoutMs}
              onChange={(e) =>
                updateField(
                  'runnerTimeoutMs',
                  clampInt(
                    Number(e.target.value),
                    BLUEPRINT_LIMITS.TIMEOUT_MS_MIN,
                    BLUEPRINT_LIMITS.TIMEOUT_MS_MAX
                  )
                )
              }
              className="w-[120px] font-mono tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <Label htmlFor="runner-memory" className="text-[13px] text-[var(--text-primary)]">
                Runner memory limit (MB)
              </Label>
              <p className="text-[12px] text-[var(--text-muted)]">
                Heap limit applied where supported ({BLUEPRINT_LIMITS.MEMORY_MB_MIN}–{BLUEPRINT_LIMITS.MEMORY_MB_MAX} MB).
              </p>
            </div>
            <Input
              id="runner-memory"
              type="number"
              step={64}
              min={BLUEPRINT_LIMITS.MEMORY_MB_MIN}
              max={BLUEPRINT_LIMITS.MEMORY_MB_MAX}
              value={settings.runnerMemoryMb}
              onChange={(e) =>
                updateField(
                  'runnerMemoryMb',
                  clampInt(
                    Number(e.target.value),
                    BLUEPRINT_LIMITS.MEMORY_MB_MIN,
                    BLUEPRINT_LIMITS.MEMORY_MB_MAX
                  )
                )
              }
              className="w-[120px] font-mono tabular-nums"
            />
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-primary)]">Account Sync</div>
            <p className="text-[12px] text-[var(--text-muted)]">
              {user
                ? `Signed in as ${user.email}. Analyses, notes, and settings sync to Firestore.`
                : 'Sign in with Google to save analyses and sync workspace preferences.'}
            </p>
          </div>
          {user ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => void signOutUser()}>
              Sign out
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={() => void signInWithGoogle()}>
              Sign in with Google
            </Button>
          )}
        </section>
      </div>
    </div>
  );
}
