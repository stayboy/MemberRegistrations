import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const recordPath = join(repoRoot, 'documents', 'agents', 'protected-doc-reviews.json');
const seatsPath = join(repoRoot, 'documents', 'agents', 'seats.json');
const canonicalDir =
  process.env.ORCHESTRATOR_SKILL_DIR ?? join(homedir(), '.agents', 'skills', 'orchestrator');
const canonicalPresent = existsSync(canonicalDir);

const REPO_PROTECTED = [
  'AGENTS.md',
  'documents/agents/orchestrator-policy.md',
  'documents/agents/component-first.md',
  'documents/agents/parallel-ui-api.md',
  'documents/lessons.md',
  'documents/rounds/README.md',
  '.github/merge-policy.md',
  'ui/e2e/baseline/README.md',
];

function markdownUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) return markdownUnder(full);
    return entry.name.endsWith('.md') ? [full] : [];
  });
}

/** Every markdown file under `.opencode/skills/`, relative to the repo root. */
function skillFiles(): string[] {
  const dir = join(repoRoot, '.opencode', 'skills');
  return existsSync(dir)
    ? markdownUnder(dir).map((file) => relative(repoRoot, file).replaceAll('\\', '/'))
    : [];
}

/** Every mock-claim catalogue (owner, 2026-11-22: the catalogues are protected). */
function mockClaimFiles(): string[] {
  const dir = join(repoRoot, 'documents', 'mock-claims');
  return existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith('.json'))
        .map((name) => `documents/mock-claims/${name}`)
    : [];
}

function protectedPaths(): string[] {
  const paths = [...REPO_PROTECTED, ...skillFiles(), ...mockClaimFiles()];
  if (canonicalPresent) {
    for (const file of markdownUnder(canonicalDir)) {
      paths.push(`canonical/${relative(canonicalDir, file).replaceAll('\\', '/')}`);
    }
  }
  return paths.sort();
}

function fileFor(path: string): string {
  return path.startsWith('canonical/')
    ? join(canonicalDir, path.slice('canonical/'.length))
    : join(repoRoot, path);
}

/** SHA-256 of the reviewed text: CRLF→LF, trailing whitespace trimmed, leading BOM dropped. */
function attestationHash(text: string): string {
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^\uFEFF/, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

interface Review {
  path: string;
  sha256: string;
  reviewedBy?: string;
  model: string;
  build?: string;
  reason: string;
  fallbackReason?: string;
  verdict?: string;
  attestation?: string;
  at?: string;
}

interface ReviewRecord {
  firstChoice: { model: string; build: string };
  fallback: { model: string; provider?: string; build?: string };
  previousWindowSeats?: string[];
  reviews: Review[];
}

function record(): ReviewRecord {
  return JSON.parse(readFileSync(recordPath, 'utf8')) as ReviewRecord;
}

function reviews(): Review[] {
  return record().reviews;
}

/** The record's first-choice reviewer; the record, not this file, names the seat. */
function firstChoice(): { model: string; build: string } {
  return record().firstChoice;
}

/** The record's window seat for 12:00-18:00 local Monday to Friday. */
function fallback(): { model: string; provider?: string; build?: string } {
  return record().fallback;
}

/** Window seats the record retired but that an older review may still name. */
function previousWindowSeats(): string[] {
  return record().previousWindowSeats ?? [];
}

describe('protected documents', () => {
  it('keeps a non-empty protected set with the entry points', () => {
    const paths = protectedPaths();
    expect(paths).toContain('AGENTS.md');
    expect(paths).toContain('documents/agents/orchestrator-policy.md');
    expect(paths).toContain('documents/agents/component-first.md');
    expect(paths).toContain('documents/agents/parallel-ui-api.md');
    expect(paths).toContain('documents/lessons.md');
    expect(paths).toContain('documents/rounds/README.md');
    expect(paths).toContain('.github/merge-policy.md');
    expect(paths).toContain('ui/e2e/baseline/README.md');
    if (canonicalPresent) expect(paths).toContain('canonical/SKILL.md');
    for (const path of paths) {
      expect(existsSync(fileFor(path)), `${path} is protected but missing`).toBe(true);
    }
  });

  it('attests every protected document', () => {
    const recorded = new Set(reviews().map((review) => review.path));
    const missing = protectedPaths().filter((path) => !recorded.has(path));
    expect(missing).toEqual([]);
  });

  it('matches every recorded hash to the current text', () => {
    const byPath = new Map(reviews().map((review) => [review.path, review]));
    for (const path of protectedPaths()) {
      const review = byPath.get(path);
      if (!review) continue;
      expect(
        attestationHash(readFileSync(fileFor(path), 'utf8')),
        `${path} changed after it was reviewed`,
      ).toBe(review.sha256);
    }
  });

  it('uses the first-choice reviewer, or the named window seat', () => {
    const { model: firstModel, build: firstBuild } = firstChoice();
    const windowSeats = new Set(
      [fallback().model, ...previousWindowSeats()].map((seat) => seat.toLowerCase()),
    );
    for (const review of reviews()) {
      if (windowSeats.has(review.model.toLowerCase())) {
        expect(
          review.fallbackReason?.trim(),
          `${review.path} fell back without a reason`,
        ).toBeTruthy();
        // The window entry names the seat, not the pin: its build is not asserted here.
        continue;
      }
      expect(review.model).toBe(firstModel);
      expect(review.build).toBe(firstBuild);
    }

    const seats = JSON.parse(readFileSync(seatsPath, 'utf8')) as {
      classes: Record<string, { peak?: string[] }>;
    };
    const barePeakSeat = seats.classes['reviewer-pro']?.peak?.[0]?.split('/').pop();
    expect(fallback().model).toBe(barePeakSeat);
  });

  it('requires a reason naming changes, why and rejected', () => {
    for (const review of reviews()) {
      const reason = review.reason.toLowerCase();
      expect(reason, `${review.path} lacks changes:`).toContain('changes:');
      expect(reason, `${review.path} lacks why:`).toContain('why:');
      expect(reason, `${review.path} lacks rejected:`).toContain('rejected:');
    }
  });

  it('has no orphan attestations', () => {
    const available = new Set(protectedPaths());
    const orphans = reviews()
      .map((review) => review.path)
      .filter(
        (path) => !available.has(path) && !(path.startsWith('canonical/') && !canonicalPresent),
      );
    expect(orphans).toEqual([]);
  });

  it('normalizes line endings and trailing whitespace but not content', () => {
    expect(attestationHash('a\r\nb\r\n')).toBe(attestationHash('a\nb\n'));
    expect(attestationHash('a\nb\n')).toBe(attestationHash('a  \nb\t\n'));
    expect(attestationHash('a\nb\n')).not.toBe(attestationHash('a\nc\n'));
  });
});
