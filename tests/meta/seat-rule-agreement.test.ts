import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(join(repoRoot, relative), 'utf8');

const GIT_RUNGS = ['.opencode/agents/git-executor.md', '.opencode/agents/git-executor-fallback.md'];

/**
 * The exact `permissions:` list from a seat file's frontmatter, as it is written: the key's own line is
 * dropped and every indented line under it is kept, line endings included, so the comparison is on bytes
 * rather than on a re-render. A key added above the list is ignored, and a key added below it ends it.
 */
function permissionBlock(file: string): string | null {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(read(file))?.[1] ?? '';
  const block = /^permissions:[ \t]*\r?\n((?:[ \t]+\S.*\r?\n?)+)/m.exec(frontmatter)?.[1];
  return block ?? null;
}

/**
 * One owner per seat rule (`documents/agents/orchestrator-policy.md`, owner 2026-11-17): a rule stated
 * twice drifts, and the hash tripwire proves only that the reviewed text landed - never that two files
 * agree. This asserts the split, not the wording: the policy carries the mechanics, the seat file the
 * refusal and no default, the merge policy the pointer and no arithmetic. A widening drift (a second
 * file permitting what another forbids) is the direction this test exists to catch.
 */
describe('seat rule agreement', () => {
  const policy = read('documents/agents/orchestrator-policy.md');
  const mergePolicy = read('.github/merge-policy.md');
  const fallback = read('.opencode/agents/git-executor-fallback.md');
  const agents = read('AGENTS.md');

  it('keeps the budget default, the 0-parks rule and the retry in the policy', () => {
    expect(policy).toContain('12 briefs by default');
    expect(policy).toContain('parking every verb');
    expect(policy).toContain('retried **once');
  });

  it('leaves the seat file the refusal, and no default it could infer', () => {
    expect(fallback).toContain('REFUSED: no git-seat-budget');
    expect(fallback).not.toMatch(/or `12` when it declares none/);
    expect(fallback).not.toMatch(/default is 12/);
  });

  it('leaves the merge policy the pointer, and no arithmetic', () => {
    expect(mergePolicy).toContain('orchestrator-policy.md');
    expect(mergePolicy).not.toMatch(/12 briefs/);
    expect(mergePolicy).not.toMatch(/0` parks/);
  });

  it('names the ownership table, so the split itself has a home', () => {
    expect(policy).toContain('One owner per seat rule');
    expect(policy).toContain('A drift is asymmetric');
  });

  it("carries the ownership table's five rules", () => {
    for (const rule of [
      'What a verb authorises',
      "A brief's shape",
      "A round's budget amount",
      'The default (12 briefs)',
      'The model ids and their candidates',
    ]) {
      expect(policy).toContain(rule);
    }
  });

  it('leaves AGENTS.md the pointer, and no arithmetic of its own', () => {
    expect(agents).toContain('orchestrator-policy.md');
    expect(agents).not.toMatch(/12 briefs/);
    expect(agents).not.toMatch(/0` parks/);
  });

  it('keeps the two git-executor rungs on byte-identical permission lists', () => {
    // Two rungs drift the moment one gains a pattern the other lacks, and the symptom is a dispatch that
    // answers `shell-permission-denied` only after the fallback has spent a rung. The lists are asserted
    // as equal bytes rather than generated, so a missing pattern fails here with both names in the message.
    const [rung1File, rung2File] = GIT_RUNGS;
    const rung1 = permissionBlock(rung1File);
    const rung2 = permissionBlock(rung2File);
    expect(rung1, `${rung1File} carries no permissions: block`).not.toBeNull();
    expect(rung2, `${rung2File} carries no permissions: block`).not.toBeNull();
    expect(rung2, `${rung1File} and ${rung2File} permission lists differ`).toBe(rung1);

    for (const [file, block] of [
      [rung1File, rung1 as string],
      [rung2File, rung2 as string],
    ] as const) {
      expect(block, `${file} cannot run the merge wait`).toContain("resource: 'gh pr checks *'");
    }
  });
});
