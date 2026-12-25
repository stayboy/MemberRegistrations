export interface CaseExpected {
  id: string;
  severity?: string;
  file?: string;
  summary?: string;
  keywords?: string[];
}

export interface CaseDef {
  id: string;
  title?: string;
  kind?: string;
  context?: string;
  input?: string;
  inputFile?: string;
  contextFile?: string;
  criteria?: string[];
  expected?: CaseExpected[];
  expectedVerdict?: string;
}

export interface ReviewFinding {
  severity: string;
  file: string;
  line: number | null;
  reason: string;
}

export interface ParsedReview {
  verdict?: string;
  standards?: { findings?: Array<Partial<ReviewFinding>> };
  spec?: unknown[];
  outOfScope?: string[];
  error?: string;
}

export interface MissedFinding {
  id: string;
  severity: string | null;
  summary: string;
}

export interface ScoreResult {
  parseOk: boolean;
  formatValid: boolean;
  verdict: string | null;
  findings: ReviewFinding[];
  detected: string[];
  missed: MissedFinding[];
  falsePass: number;
  falsePassP1: number;
  extraFindings: ReviewFinding[];
  expectedCount: number;
  verdictOk: boolean | null;
}

export interface Row {
  model: string;
  caseId: string;
  rep: number;
  latencyMs: number | null;
  usage: { total_tokens?: number } | null;
  parseOk: boolean;
  formatValid: boolean;
  verdict: string | null;
  expectedCount: number;
  expectedP1: number;
  detected: string[];
  missed: MissedFinding[];
  falsePass: number;
  falsePassP1: number;
  findings: ReviewFinding[];
  extraFindings: ReviewFinding[];
  verdictOk: boolean | null;
  error: string | null;
}

export interface AggregateRow {
  model: string;
  cases: number;
  parseFailures: number;
  formatValid: number;
  expected: number;
  expectedP1: number;
  detected: number;
  falsePass: number;
  falsePassP1: number;
  findings: number;
  extraFindings: number;
  verdictChecked: number;
  verdictsCorrect: number;
  stabilityChecked: number;
  stabilityAgree: number;
  meanLatencyMs: number | null;
  tokens: number;
}

export const DEFAULT_MODELS: string[];
export const SYSTEM_PROMPT: string;

export function extractJson(text: string): ParsedReview | null;
export function normaliseFindings(parsed: ParsedReview | null): ReviewFinding[];
export function isFormatValid(parsed: ParsedReview | null): boolean;
export function scoreCase(parsed: ParsedReview | null, caseDef: CaseDef): ScoreResult;
export function aggregate(rows: Row[]): AggregateRow[];
export function orderCases<T>(cases: T[], rep: number, permute: boolean): T[];
export function buildMessages(caseDef: CaseDef): Array<{ role: string; content: string }>;
export function wireModelId(model: string): string;
export function resolveCases(spec: { cases?: CaseDef[] }): CaseDef[];
