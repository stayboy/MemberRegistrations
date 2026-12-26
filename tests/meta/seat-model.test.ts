import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(join(repoRoot, relative), 'utf8');

type Buckets = {
  offPeak?: readonly string[];
  peak?: readonly string[];
};

type Seats = {
  classes: Record<string, Buckets>;
  modelExceptions?: Record<string, { allowed: string; basis: string }>;
};

/**
 * The seat file to capability class mapping. `documents/agents/seats.json` names classes, not files,
 * and the file name is the only link between the two: a rung file inherits its class from its base
 * name, so `git-executor-fallback.md` ranks on the `git-executor` class like rung 1 does, and the
 * read-only reviewer is the `reviewer-pro` class.
 */
const SEAT_CLASS: Record<string, string> = {
  'git-executor.md': 'git-executor',
  'git-executor-fallback.md': 'git-executor',
  'publish-executor.md': 'publish-executor',
  'publish-executor-fallback.md': 'publish-executor',
  'reviewer.md': 'reviewer-pro',
};

const AGENT_DIR = '.opencode/agents';
const SEATS_FILE = 'documents/agents/seats.json';

const seats = JSON.parse(read(SEATS_FILE)) as Seats;
const seatFiles = readdirSync(join(repoRoot, AGENT_DIR))
  .filter((name) => name.endsWith('.md'))
  .sort();

/** The frontmatter `model:` value, or `null` when the frontmatter carries none. */
function frontmatterModel(text: string): string | null {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return /^model:[ \t]*(\S+)[ \t]*$/m.exec(frontmatter)?.[1] ?? null;
}

/** Every model a class ranks, in any window bucket. */
function rankedModels(className: string): string[] {
  const buckets = seats.classes[className] ?? {};
  return [...(buckets.offPeak ?? []), ...(buckets.peak ?? [])];
}

/** A model outside the class's ranked lists is accepted only as that class's recorded exception. */
function isUnlisted(className: string, model: string): boolean {
  const accepted = rankedModels(className);
  const exception = seats.modelExceptions?.[className];
  if (exception) accepted.push(exception.allowed);
  return !accepted.includes(model);
}

describe('seat models', () => {
  it('maps every seat file to a class that seats.json defines', () => {
    expect(seatFiles.length).toBeGreaterThan(0);
    for (const file of seatFiles) {
      const className = SEAT_CLASS[file];
      expect(className, `${AGENT_DIR}/${file} has no declared class`).toBeDefined();
      expect(
        seats.classes[className as string],
        `${className} has no entry in ${SEATS_FILE}`,
      ).toBeDefined();
    }
    for (const file of Object.keys(SEAT_CLASS)) {
      expect(seatFiles, `${AGENT_DIR}/${file} is mapped but absent`).toContain(file);
    }
  });

  it('pins every seat file to a model its class ranks or records as an exception', () => {
    for (const file of seatFiles) {
      const path = `${AGENT_DIR}/${file}`;
      const model = frontmatterModel(read(path));
      expect(model, `${path} carries no frontmatter model`).not.toBeNull();
      const className = SEAT_CLASS[file] as string;
      expect(
        isUnlisted(className, model as string),
        `${path} pins ${model}, which is in no ${className} list and is not its recorded exception`,
      ).toBe(false);
    }
  });

  it('fails a model that is in no list and is not the class exception', () => {
    expect(rankedModels('publish-executor').length).toBeGreaterThan(0);
    expect(isUnlisted('publish-executor', 'acme/ghost-model')).toBe(true);
    expect(isUnlisted('git-executor', 'acme/ghost-model')).toBe(true);
    expect(isUnlisted('no-such-class', 'opencode/beam-free')).toBe(true);
  });

  it('ranks the free rung first for the executors, then the probed working rung, and cline-pass last', () => {
    // Owner 2026-12-09: the free rung failed twice on two rounds, so the probed mimo rung led and the
    // free rung stayed last rather than being dropped (an exhausted monthly pass is not a dead model).
    // Superseded 2026-12-11 (owner; ollama credits exhausted): rung 1 was the cline-pass deepseek rung.
    // Superseded 2026-12-17 (owner): cleaned up to the free rung first, ollama mimo flash second (the
    // proven working executor), cline-pass last; the unreachable openrouter rung is dropped.
    // Superseded 2026-12-26 (owner): `ollama-cloud/glm-5.3-flash` is the git-executor third rung,
    // before cline-pass last; publish-executor keeps its third rung.
    const free = 'opencode/deepseek-v4.1-flash-free';
    const working = 'ollama-cloud/mimo-v2.6-flash';
    const glm = 'ollama-cloud/glm-5.3-flash';
    const last = 'cline-pass/cline-pass/deepseek-v4.1-flash-1017';
    for (const bucket of ['peak', 'offPeak'] as const) {
      expect(seats.classes['git-executor'][bucket], 'git-executor').toEqual([
        free,
        working,
        glm,
        last,
      ]);
      expect(seats.classes['publish-executor'][bucket], 'publish-executor').toEqual([
        free,
        working,
        last,
      ]);
    }
  });

  it('no longer accepts the retired beam-free model for any class', () => {
    // Beam denied shell on every dispatch, and its replacement was probed on
    // 2026-12-04 (owner): the rung is gone rather than parked in an exception.
    expect(isUnlisted('git-executor', 'opencode/beam-free')).toBe(true);
    expect(isUnlisted('worker-flash', 'opencode/beam-free')).toBe(true);
  });

  it('ranks no model twice in one bucket', () => {
    // The invariant behind the 2026-12-11 provider move's collapse (owner grill,
    // all yes): a duplicate id in one bucket is a half-restored list, not a rung.
    for (const [className, buckets] of Object.entries(seats.classes)) {
      for (const [bucket, list] of Object.entries(buckets)) {
        expect(
          new Set(list).size,
          `${className}.${bucket} ranks a model twice: ${list.join(', ')}`,
        ).toBe(list.length);
      }
    }
  });
});
