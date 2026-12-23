import type {
  AnalysisResponse,
  ChatResponse,
  CodeReviewResponse,
  CodeStyleMode,
  ExecuteResponse,
  HealthResponse,
  HintResponse,
  ProblemPlatform,
  SearchProblemResponse,
  SupportedLanguage,
} from '@/src/types/dsa';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}.`);
  }
  return data;
}

export const apiClient = {
  getHealth: () => requestJson<HealthResponse>('/api/health'),

  analyzeProblem: (payload: {
    problem: string;
    platform: ProblemPlatform;
    language: SupportedLanguage;
    codeStyle?: CodeStyleMode;
    signature?: string;
    constraints?: string;
    examples?: string;
    problemUrl?: string;
    deepThinking?: boolean;
  }) =>
    requestJson<AnalysisResponse>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHint: (payload: {
    problem: string;
    level: 1 | 2 | 3;
    platform: ProblemPlatform;
    previousHints?: string[];
  }) =>
    requestJson<HintResponse>('/api/hint', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  reviewCode: (payload: {
    problem: string;
    code: string;
    language: SupportedLanguage;
    platform: ProblemPlatform;
  }) =>
    requestJson<CodeReviewResponse>('/api/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendChatMessage: (payload: {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    context?: {
      problem?: string;
      code?: string;
      language?: SupportedLanguage;
      platform?: ProblemPlatform;
    };
  }) =>
    requestJson<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchProblem: (query: string) =>
    requestJson<SearchProblemResponse>('/api/search-problem', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  executeCode: (payload: {
    language: SupportedLanguage;
    code: string;
    stdin?: string;
    testCases?: Array<{
      id: string;
      name: string;
      input: string;
      expectedOutput: string;
    }>;
    timeoutMs?: number;
    memoryMb?: number;
  }) =>
    requestJson<ExecuteResponse>('/api/execute', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
