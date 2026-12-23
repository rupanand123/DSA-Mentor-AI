import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { toast } from 'sonner';
import { auth, googleProvider } from '@/src/lib/firebase';
import {
  clearUnsavedHistory,
  createAnalysisRecord,
  deleteAnalysisRecord,
  ensureUserProfile,
  listUserAnalyses,
  saveUserSettings,
  toggleSavedFlag,
  updateAnalysisCode,
  updateAnalysisNotes,
} from '@/src/lib/firestore-service';
import { useWorkspaceStore } from '@/src/store/useWorkspaceStore';
import type {
  AnalysisResponse,
  ProblemPlatform,
  StoredAnalysis,
  SupportedLanguage,
  UserSettings,
} from '@/src/types/dsa';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  analyses: StoredAnalysis[];
  loadingAnalyses: boolean;
  analysesError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshAnalyses: () => Promise<void>;
  persistAnalysis: (params: {
    id: string;
    title: string;
    platform: ProblemPlatform;
    problemUrl: string;
    problemText: string;
    language: SupportedLanguage;
    saved: boolean;
    notes: string;
    activeCode: string;
    analysisData: AnalysisResponse;
  }) => Promise<void>;
  toggleSaved: (id: string, saved: boolean) => Promise<void>;
  saveNotes: (id: string, notes: string) => Promise<void>;
  saveCode: (id: string, code: string, language: SupportedLanguage) => Promise<void>;
  removeAnalysis: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  persistSettings: (settings: UserSettings) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [analyses, setAnalyses] = useState<StoredAnalysis[]>([]);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);
  const [analysesError, setAnalysesError] = useState<string | null>(null);

  const updateSettings = useWorkspaceStore((s) => s.updateSettings);

  const loadForUser = useCallback(
    async (activeUser: User) => {
      setLoadingAnalyses(true);
      setAnalysesError(null);
      try {
        const [profileSettings, rows] = await Promise.all([
          ensureUserProfile(activeUser),
          listUserAnalyses(activeUser.uid),
        ]);
        updateSettings(profileSettings);
        setAnalyses(rows);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Could not load cloud workspace data.';
        setAnalysesError(msg);
      } finally {
        setLoadingAnalyses(false);
      }
    },
    [updateSettings]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadForUser(nextUser);
      } else {
        setAnalyses([]);
        setAnalysesError(null);
      }
    });
    return () => unsub();
  }, [loadForUser]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success('Signed in with Google');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in was cancelled or blocked.';
      if (!msg.includes('popup-closed-by-user')) {
        toast.error(msg);
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setAnalyses([]);
    toast.success('Signed out');
  }, []);

  const refreshAnalyses = useCallback(async () => {
    if (!user) return;
    setLoadingAnalyses(true);
    setAnalysesError(null);
    try {
      const rows = await listUserAnalyses(user.uid);
      setAnalyses(rows);
    } catch (error) {
      setAnalysesError(error instanceof Error ? error.message : 'Failed to refresh records.');
    } finally {
      setLoadingAnalyses(false);
    }
  }, [user]);

  const persistAnalysis = useCallback(
    async (params: {
      id: string;
      title: string;
      platform: ProblemPlatform;
      problemUrl: string;
      problemText: string;
      language: SupportedLanguage;
      saved: boolean;
      notes: string;
      activeCode: string;
      analysisData: AnalysisResponse;
    }) => {
      const nowIso = new Date().toISOString();
      const optimistic: StoredAnalysis = {
        id: params.id,
        ownerId: user?.uid || 'local',
        title: params.title,
        platform: params.platform,
        problemUrl: params.problemUrl,
        problemText: params.problemText,
        language: params.language,
        saved: params.saved,
        topics: params.analysisData.topics.map((t) => t.name).slice(0, 15),
        optimalTimeComplexity: params.analysisData.approaches.optimal.timeComplexity,
        optimalSpaceComplexity: params.analysisData.approaches.optimal.spaceComplexity,
        notes: params.notes,
        activeCode: params.activeCode,
        analysisData: params.analysisData,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setAnalyses((prev) => [optimistic, ...prev.filter((r) => r.id !== params.id)]);

      if (!user) return;
      await createAnalysisRecord({ uid: user.uid, ...params });
    },
    [user]
  );

  const toggleSaved = useCallback(
    async (id: string, saved: boolean) => {
      setAnalyses((prev) =>
        prev.map((r) => (r.id === id ? { ...r, saved, updatedAt: new Date().toISOString() } : r))
      );
      if (!user) {
        toast.error('Sign in with Google to save problems across sessions.');
        return;
      }
      await toggleSavedFlag(user.uid, id, saved);
    },
    [user]
  );

  const saveNotes = useCallback(
    async (id: string, notes: string) => {
      setAnalyses((prev) =>
        prev.map((r) => (r.id === id ? { ...r, notes, updatedAt: new Date().toISOString() } : r))
      );
      if (!user) return;
      await updateAnalysisNotes(user.uid, id, notes);
    },
    [user]
  );

  const saveCode = useCallback(
    async (id: string, code: string, language: SupportedLanguage) => {
      setAnalyses((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, activeCode: code, language, updatedAt: new Date().toISOString() } : r
        )
      );
      if (!user) return;
      await updateAnalysisCode(user.uid, id, code, language);
    },
    [user]
  );

  const removeAnalysis = useCallback(
    async (id: string) => {
      setAnalyses((prev) => prev.filter((r) => r.id !== id));
      if (!user) return;
      await deleteAnalysisRecord(user.uid, id);
    },
    [user]
  );

  const clearHistory = useCallback(async () => {
    const unsavedIds = analyses.filter((r) => !r.saved).map((r) => r.id);
    setAnalyses((prev) => prev.filter((r) => r.saved));
    if (!user || unsavedIds.length === 0) return;
    await clearUnsavedHistory(user.uid, unsavedIds);
  }, [analyses, user]);

  const persistSettings = useCallback(
    async (next: UserSettings) => {
      updateSettings(next);
      if (!user) return;
      await saveUserSettings(user.uid, next);
    },
    [user, updateSettings]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        analyses,
        loadingAnalyses,
        analysesError,
        signInWithGoogle,
        signOutUser,
        refreshAnalyses,
        persistAnalysis,
        toggleSaved,
        saveNotes,
        saveCode,
        removeAnalysis,
        clearHistory,
        persistSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
