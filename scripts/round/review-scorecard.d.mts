export interface ProtectedReviewRow {
  entries: number;
  accepted: number;
  fallback: number;
  first: string | null;
  last: string | null;
}

export interface RoundDocRow {
  lines: number;
  acceptLines: number;
  reworkLines: number;
  p1Lines: number;
  p2Lines: number;
  files: Set<string>;
}

export interface ScorecardRow {
  model: string;
  entries: number;
  accepted: number;
  fallback: number;
  first: string | null;
  last: string | null;
  lines: number;
  files: number;
  acceptLines: number;
  reworkLines: number;
  p1Lines: number;
  p2Lines: number;
}

export const CAVEATS: string[];

export function normaliseVerdict(value: unknown): string;
export function summariseProtectedReviews(
  record: unknown,
  models?: string[],
): Map<string, ProtectedReviewRow>;
export function summariseRoundDocs(
  texts: Array<{ file: string; text: string }>,
  models?: string[],
): Map<string, RoundDocRow>;
export function collectScorecard(options?: { root?: string; models?: string[] }): {
  rows: ScorecardRow[];
  caveats: string[];
};
