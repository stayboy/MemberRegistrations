import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const SEAT_FILES = [
  '.opencode/agents/git-executor.md',
  '.opencode/agents/git-executor-fallback.md',
];
const CANARY_FILES = [...SEAT_FILES, 'documents/rounds/git-beam-seat.md'];
const SEATS_FILE = 'documents/agents/seats.json';

/** A bearer/password/secret/token assignment, not the words themselves. */
const SECRET_SHAPE = /\b(bearer|password|secret|token)\b\s*[:=]\s*["']?[A-Za-z0-9_-]{16,}/i;

type Seats = { classes: Record<string, { anyWindow?: readonly string[] }> };

const seats = JSON.parse(readFileSync(join(repoRoot, SEATS_FILE), 'utf8')) as Seats;
/** The class's unclocked ranking; the file name is the rung label, so entry `n` belongs in rung `n + 1`. */
const GIT_RUNGS = seats.classes['git-executor'].anyWindow ?? [];

function read(path: string): string {
  return readFileSync(join(repoRoot, path), 'utf8');
}

/** The frontmatter `model:` value, or `null` when the frontmatter carries none. */
function frontmatterModel(text: string): string | null {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return /^model:[ \t]*(\S+)[ \t]*$/m.exec(frontmatter)?.[1] ?? null;
}

describe('git executor seat', () => {
  it("pins each rung to its place in seats.json's ranking", () => {
    // This guard used to assert the inversion by literal - rung 1 pinned the free rung that seats.json had
    // demoted to last - so it ratified the drift and two green CI runs never saw it. The owner's ranking is
    // the source of truth, and this test reads it rather than restating it (round `git-seat-merge-chain`).
    expect(GIT_RUNGS.length, `${SEATS_FILE} ranks no git-executor rung`).toBeGreaterThan(1);
    for (const [index, file] of SEAT_FILES.entries()) {
      expect(frontmatterModel(read(file)), `${file} must pin seats.json's rung ${index + 1}`).toBe(
        GIT_RUNGS[index],
      );
    }
  });

  it('permits the merge wait in both rungs, because the seat observes the rollup itself', () => {
    for (const file of SEAT_FILES) {
      expect(read(file), `${file} cannot run gh pr checks`).toContain("resource: 'gh pr checks *'");
    }
  });

  it('names the rung in the trailer, never a model a file cannot observe', () => {
    const trailers = ['Model-Seat: git-executor rung 1', 'Model-Seat: git-executor rung 2'];
    for (const [index, file] of SEAT_FILES.entries()) {
      const text = read(file);
      expect(text, `${file} must append its rung's trailer`).toContain(trailers[index]);
      expect(text, `${file} still names the retired beam-free model`).not.toContain('beam-free');
      expect(text, `${file} puts a model id in the trailer`).not.toMatch(
        /Model-Seat: git-executor \(/,
      );
    }
  });

  it('forbids the destructive commands and hook bypasses', () => {
    for (const file of SEAT_FILES) {
      const text = read(file);
      for (const needle of [
        'push origin main',
        '--force',
        'reset --hard',
        'clean -fd',
        'branch -D',
        '--no-verify',
        '--admin',
      ]) {
        expect(text, `${file} lacks ${needle}`).toContain(needle);
      }
    }
  });

  it('quotes the tree ref, because the harness rewrites an unquoted one', () => {
    // Probed on 2026-11-17: `git rev-parse HEAD^{tree}` is rewritten into a PowerShell
    // `-encodedCommand` and git answers `fatal: ambiguous argument 'dAByAGUAZQA='`, while
    // `git rev-parse 'HEAD^{tree}'` returns the tree. The seat's own tree guard must be runnable.
    for (const file of SEAT_FILES) {
      const text = read(file);
      expect(text, `${file} must quote HEAD^{tree}`).toContain("git rev-parse 'HEAD^{tree}'");
      expect(text, `${file} carries an unquoted HEAD^{tree}`).not.toContain(
        'git rev-parse HEAD^{tree}',
      );
    }
  });

  it('keeps the git-state-only rule and carries no secret-shaped string', () => {
    expect(read(SEAT_FILES[0])).toContain(
      'Never print environment values, tokens, credentials or file contents',
    );
    for (const file of CANARY_FILES) {
      expect(read(file), `${file} carries a secret-shaped string`).not.toMatch(SECRET_SHAPE);
    }
  });
});
