export type SupportedLanguage = 'python' | 'java' | 'cpp' | 'javascript';
export type ProblemPlatform = 'LeetCode' | 'GeeksforGeeks' | 'Custom';
export type CodeStyleMode = 'platform' | 'stdin';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface SampleTestCase {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface ComplexityInfo {
  best: string;
  average: string;
  worst: string;
  space: string;
  explanation: string;
}

export interface ApproachDetail {
  title: string;
  explanation: string;
  algorithm?: string;
  pseudocode: string;
  dataStructures?: string[];
  alternativeApproaches?: string[];
  whyBetter?: string;
  tradeOffs?: string;
  timeComplexity: string;
  spaceComplexity: string;
  inefficiencyNote?: string;
}

export interface MultiLanguageCode {
  python: string;
  java: string;
  cpp: string;
  javascript: string;
}

export interface DryRunStep {
  step: number;
  state: string;
  variables: string;
  dataStructure: string;
  action: string;
}

export interface TopicDetection {
  name: string;
  reason: string;
}

export interface EdgeCaseItem {
  caseName: string;
  inputExample: string;
  expectedBehavior: string;
}

export interface AnalysisResponse {
  title: string;
  problemSummary: string;
  whatIsAsked: string;
  inputOutput: string;
  stdinFormat?: string;
  codeStyle?: CodeStyleMode;
  signatureProvided?: boolean;
  constraints: string[];
  observations: string[];
  mainChallenge: string;
  topics: TopicDetection[];
  approaches: {
    bruteForce: ApproachDetail;
    optimal: ApproachDetail;
    shortest: ApproachDetail;
  };
  complexity: ComplexityInfo;
  code: {
    optimal: MultiLanguageCode;
    bruteForce: MultiLanguageCode;
    shortest: MultiLanguageCode;
  };
  dryRun: DryRunStep[];
  edgeCases: EdgeCaseItem[];
  sampleTests: SampleTestCase[];
  interviewTips: string[];
  modelUsed: string;
  deepThinkingUsed: boolean;
}

export interface HintResponse {
  level: 1 | 2 | 3;
  title: string;
  content: string;
  modelUsed: string;
}

export interface CodeReviewIssue {
  category: 'syntax' | 'logical' | 'runtime' | 'tle' | 'mle' | 'algorithm' | 'format' | 'style';
  severity: 'error' | 'warning' | 'info';
  lineHint: string;
  description: string;
  fix: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isCodingRelated?: boolean;
  modelUsed?: string;
  createdAt: string;
}

export interface ChatResponse {
  isCodingRelated: boolean;
  reply: string;
  modelUsed: string;
}

export interface CodeReviewResponse {
  summary: string;
  isCorrect: boolean;
  detectedComplexity: {
    time: string;
    space: string;
  };
  issues: CodeReviewIssue[];
  correctedCode: string;
  changesExplanation: string[];
  modelUsed: string;
}

export interface SearchSource {
  title: string;
  url: string;
}

export interface SearchProblemResponse {
  summary: string;
  suggestedTitle: string;
  suggestedPlatform: ProblemPlatform;
  extractedStatement: string;
  sources: SearchSource[];
  modelUsed: string;
}

export interface ExecutionTestResult {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  stderr: string;
  passed: boolean;
  timedOut: boolean;
  executionTimeMs: number;
}

export interface ExecuteResponse {
  status: 'completed' | 'compile_error' | 'unsupported' | 'runtime_error';
  language: SupportedLanguage;
  stdout: string;
  stderr: string;
  executionTimeMs: number;
  message?: string;
  results: ExecutionTestResult[];
  allPassed: boolean;
}

export interface HealthResponse {
  status: 'online' | 'offline';
  model: string;
  fastModel: string;
  runners: {
    javascript: boolean;
    python: boolean;
    cpp: boolean;
    java: boolean;
  };
  timestamp: string;
}

export interface StoredAnalysis {
  id: string;
  ownerId: string;
  title: string;
  platform: ProblemPlatform;
  problemUrl: string;
  problemText: string;
  language: SupportedLanguage;
  saved: boolean;
  topics: string[];
  optimalTimeComplexity: string;
  optimalSpaceComplexity: string;
  notes: string;
  activeCode: string;
  analysisData: AnalysisResponse;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  theme: ThemePreference;
  defaultLanguage: SupportedLanguage;
  editorFontSize: number;
  runnerTimeoutMs: number;
  runnerMemoryMb: number;
}
