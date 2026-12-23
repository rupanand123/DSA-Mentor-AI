import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SETTINGS, STARTER_SNIPPETS } from '@/src/lib/constants';
import type {
  AnalysisResponse,
  ChatMessage,
  CodeReviewResponse,
  ExecuteResponse,
  HintResponse,
  ProblemPlatform,
  SampleTestCase,
  StoredAnalysis,
  SupportedLanguage,
  ThemePreference,
  UserSettings,
} from '@/src/types/dsa';

export type CodeTabKey = 'optimal' | 'bruteForce' | 'shortest' | 'custom';
export type AnalysisTabKey =
  | 'understanding'
  | 'approaches'
  | 'complexity'
  | 'dryRun'
  | 'edgeCases'
  | 'topics'
  | 'review';
export type BottomTabKey = 'tests' | 'console' | 'output';
export type LeftPaneTabKey = 'problem' | 'hints' | 'notes';

interface WorkspaceState {
  // Layout preferences (persisted)
  sidePanelOpen: boolean;
  bottomPanelOpen: boolean;
  activeLeftTab: LeftPaneTabKey;
  activeAnalysisTab: AnalysisTabKey;
  activeBottomTab: BottomTabKey;
  activeCodeTab: CodeTabKey;
  settings: UserSettings;

  // Current editor / problem draft
  currentAnalysisId: string | null;
  problemTitle: string;
  platform: ProblemPlatform;
  problemUrl: string;
  problemText: string;
  starterCode: string;
  constraintsText: string;
  examplesText: string;
  language: SupportedLanguage;
  deepThinking: boolean;
  notes: string;
  customCode: Record<SupportedLanguage, string>;
  testCases: SampleTestCase[];
  chatMessages: ChatMessage[];
  includeChatContext: boolean;

  // Transient analysis/runtime state
  currentAnalysis: AnalysisResponse | null;
  hints: Partial<Record<1 | 2 | 3, HintResponse>>;
  reviewResult: CodeReviewResponse | null;
  reviewDraftCode: string;
  executionResult: ExecuteResponse | null;
  cursorPosition: { line: number; col: number };
  lastRunTimeMs: number | null;
  statusMessage: string;
  commandPaletteOpen: boolean;

  // Actions
  setSidePanelOpen: (open: boolean) => void;
  toggleSidePanel: () => void;
  setBottomPanelOpen: (open: boolean) => void;
  toggleBottomPanel: () => void;
  setActiveLeftTab: (tab: LeftPaneTabKey) => void;
  setActiveAnalysisTab: (tab: AnalysisTabKey) => void;
  setActiveBottomTab: (tab: BottomTabKey) => void;
  setActiveCodeTab: (tab: CodeTabKey) => void;
  setCommandPaletteOpen: (open: boolean) => void;

  setTheme: (theme: ThemePreference) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setPlatform: (platform: ProblemPlatform) => void;
  setProblemTitle: (title: string) => void;
  setProblemUrl: (url: string) => void;
  setProblemText: (text: string) => void;
  setStarterCode: (code: string) => void;
  setConstraintsText: (text: string) => void;
  setExamplesText: (text: string) => void;
  setDeepThinking: (enabled: boolean) => void;
  setNotes: (notes: string) => void;
  setCustomCode: (language: SupportedLanguage, code: string) => void;
  setTestCases: (cases: SampleTestCase[]) => void;
  addChatMessage: (msg: ChatMessage) => void;
  clearChatMessages: () => void;
  setIncludeChatContext: (include: boolean) => void;

  setCurrentAnalysis: (id: string | null, analysis: AnalysisResponse | null) => void;
  setHint: (level: 1 | 2 | 3, hint: HintResponse) => void;
  clearHints: () => void;
  setReviewResult: (result: CodeReviewResponse | null) => void;
  setReviewDraftCode: (code: string) => void;
  setExecutionResult: (result: ExecuteResponse | null) => void;
  setCursorPosition: (line: number, col: number) => void;
  setStatusMessage: (msg: string) => void;

  loadStoredAnalysis: (record: StoredAnalysis) => void;
  resetProblem: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      sidePanelOpen: true,
      bottomPanelOpen: true,
      activeLeftTab: 'problem',
      activeAnalysisTab: 'understanding',
      activeBottomTab: 'tests',
      activeCodeTab: 'optimal',
      settings: { ...DEFAULT_SETTINGS },

      currentAnalysisId: null,
      problemTitle: '',
      platform: 'LeetCode',
      problemUrl: '',
      problemText: '',
      starterCode: '',
      constraintsText: '',
      examplesText: '',
      language: DEFAULT_SETTINGS.defaultLanguage,
      deepThinking: true,
      notes: '',
      customCode: { ...STARTER_SNIPPETS },
      testCases: [],
      chatMessages: [],
      includeChatContext: true,

      currentAnalysis: null,
      hints: {},
      reviewResult: null,
      reviewDraftCode: '',
      executionResult: null,
      cursorPosition: { line: 1, col: 1 },
      lastRunTimeMs: null,
      statusMessage: 'Ready',
      commandPaletteOpen: false,

      setSidePanelOpen: (open) => set({ sidePanelOpen: open }),
      toggleSidePanel: () => set((s) => ({ sidePanelOpen: !s.sidePanelOpen })),
      setBottomPanelOpen: (open) => set({ bottomPanelOpen: open }),
      toggleBottomPanel: () => set((s) => ({ bottomPanelOpen: !s.bottomPanelOpen })),
      setActiveLeftTab: (tab) => set({ activeLeftTab: tab }),
      setActiveAnalysisTab: (tab) => set({ activeAnalysisTab: tab }),
      setActiveBottomTab: (tab) => set({ activeBottomTab: tab }),
      setActiveCodeTab: (tab) => set({ activeCodeTab: tab }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      setTheme: (theme) => set((s) => ({ settings: { ...s.settings, theme } })),
      updateSettings: (partial) =>
        set((s) => ({
          settings: { ...s.settings, ...partial },
          language: partial.defaultLanguage ?? s.language,
        })),
      setLanguage: (language) => set({ language }),
      setPlatform: (platform) => set({ platform }),
      setProblemTitle: (problemTitle) => set({ problemTitle }),
      setProblemUrl: (problemUrl) => set({ problemUrl }),
      setProblemText: (problemText) => set({ problemText }),
      setStarterCode: (starterCode) => set({ starterCode }),
      setConstraintsText: (constraintsText) => set({ constraintsText }),
      setExamplesText: (examplesText) => set({ examplesText }),
      setDeepThinking: (deepThinking) => set({ deepThinking }),
      setNotes: (notes) => set({ notes }),
      setCustomCode: (language, code) =>
        set((s) => ({ customCode: { ...s.customCode, [language]: code } })),
      setTestCases: (testCases) => set({ testCases }),
      addChatMessage: (msg) =>
        set((s) => ({ chatMessages: [...s.chatMessages, msg].slice(-20) })),
      clearChatMessages: () => set({ chatMessages: [] }),
      setIncludeChatContext: (includeChatContext) => set({ includeChatContext }),

      setCurrentAnalysis: (id, analysis) =>
        set((s) => ({
          currentAnalysisId: id,
          currentAnalysis: analysis,
          problemTitle: analysis?.title || s.problemTitle,
          testCases: analysis?.sampleTests?.length ? analysis.sampleTests : s.testCases,
          activeCodeTab: analysis ? 'optimal' : s.activeCodeTab,
          customCode: analysis
            ? {
                python: analysis.code.optimal.python || s.customCode.python,
                javascript: analysis.code.optimal.javascript || s.customCode.javascript,
                cpp: analysis.code.optimal.cpp || s.customCode.cpp,
                java: analysis.code.optimal.java || s.customCode.java,
              }
            : s.customCode,
        })),
      setHint: (level, hint) => set((s) => ({ hints: { ...s.hints, [level]: hint } })),
      clearHints: () => set({ hints: {} }),
      setReviewResult: (reviewResult) => set({ reviewResult }),
      setReviewDraftCode: (reviewDraftCode) => set({ reviewDraftCode }),
      setExecutionResult: (executionResult) =>
        set({
          executionResult,
          lastRunTimeMs: executionResult ? executionResult.executionTimeMs : get().lastRunTimeMs,
        }),
      setCursorPosition: (line, col) => set({ cursorPosition: { line, col } }),
      setStatusMessage: (statusMessage) => set({ statusMessage }),

      loadStoredAnalysis: (record) =>
        set({
          currentAnalysisId: record.id,
          problemTitle: record.title,
          platform: record.platform,
          problemUrl: record.problemUrl,
          problemText: record.problemText,
          language: record.language,
          notes: record.notes,
          currentAnalysis: record.analysisData,
          testCases: record.analysisData?.sampleTests ?? [],
          activeCodeTab: 'optimal',
          activeAnalysisTab: 'understanding',
          activeLeftTab: 'problem',
          hints: {},
          reviewResult: null,
          reviewDraftCode: record.activeCode || record.analysisData?.code?.optimal?.[record.language] || '',
          customCode: {
            python: record.analysisData?.code?.optimal?.python || STARTER_SNIPPETS.python,
            javascript: record.analysisData?.code?.optimal?.javascript || STARTER_SNIPPETS.javascript,
            cpp: record.analysisData?.code?.optimal?.cpp || STARTER_SNIPPETS.cpp,
            java: record.analysisData?.code?.optimal?.java || STARTER_SNIPPETS.java,
            [record.language]:
              record.activeCode ||
              record.analysisData?.code?.optimal?.[record.language] ||
              STARTER_SNIPPETS[record.language],
          },
          executionResult: null,
          statusMessage: `Loaded "${record.title}"`,
        }),

      resetProblem: () =>
        set((s) => ({
          currentAnalysisId: null,
          problemTitle: '',
          problemUrl: '',
          problemText: '',
          starterCode: '',
          constraintsText: '',
          examplesText: '',
          notes: '',
          currentAnalysis: null,
          hints: {},
          reviewResult: null,
          reviewDraftCode: '',
          executionResult: null,
          testCases: [],
          customCode: { ...STARTER_SNIPPETS },
          activeCodeTab: 'optimal',
          activeLeftTab: 'problem',
          language: s.settings.defaultLanguage,
          statusMessage: 'Ready',
        })),
    }),
    {
      name: 'dsa-mentor-workspace-v1',
      partialize: (state) => ({
        sidePanelOpen: state.sidePanelOpen,
        bottomPanelOpen: state.bottomPanelOpen,
        activeLeftTab: state.activeLeftTab,
        activeAnalysisTab: state.activeAnalysisTab,
        activeBottomTab: state.activeBottomTab,
        settings: state.settings,
        language: state.language,
        platform: state.platform,
        deepThinking: state.deepThinking,
        problemTitle: state.problemTitle,
        problemUrl: state.problemUrl,
        problemText: state.problemText,
        starterCode: state.starterCode,
        constraintsText: state.constraintsText,
        examplesText: state.examplesText,
        notes: state.notes,
        testCases: state.testCases,
        chatMessages: state.chatMessages,
        includeChatContext: state.includeChatContext,
      }),
    }
  )
);
