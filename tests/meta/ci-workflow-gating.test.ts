import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// A text guard over the workflow, not a YAML parse: the invariants below are
// about indentation and step shape, and a parser dependency is not worth it.
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lines = readFileSync(join(repoRoot, '.github', 'workflows', 'ci.yml'), 'utf8')
  .replace(/\r\n/g, '\n')
  .split('\n');

const JOB_KEY = /^ {2}([A-Za-z0-9_-]+):\s*$/;

/** Every job's lines, keyed by job name. Job keys sit at two spaces under `jobs:`. */
function jobBlocks(): Map<string, string[]> {
  const blocks = new Map<string, string[]>();
  const start = lines.findIndex((line) => line === 'jobs:');
  if (start === -1) return blocks;

  let current: string[] | undefined;
  for (const line of lines.slice(start + 1)) {
    const key = JOB_KEY.exec(line);
    if (key) {
      current = [];
      blocks.set(key[1], current);
    } else if (current) {
      current.push(line);
    }
  }
  return blocks;
}

/** Split a job block into steps; a step item starts with six spaces and a dash. */
function steps(block: string[]): string[][] {
  const parsed: string[][] = [];
  let current: string[] | undefined;
  for (const line of block) {
    if (/^ {6}- /.test(line)) {
      current = [line];
      parsed.push(current);
    } else if (current) {
      current.push(line);
    }
  }
  return parsed;
}

function stepContaining(block: string[], needle: string): string[] | undefined {
  return steps(block).find((step) => step.some((line) => line.includes(needle)));
}

function stepRunning(block: string[], command: string): string[] | undefined {
  return steps(block).find((step) => step.some((line) => line.trim() === `run: ${command}`));
}

const blocks = jobBlocks();

describe('ci workflow gating', () => {
  it('keeps the required jobs', () => {
    expect([...blocks.keys()]).toEqual(
      expect.arrayContaining(['verify', 'ui', 'ui-e2e', 'mobile', 'mobile-e2e']),
    );
  });

  it('creates every required check: no job carries a job-level if', () => {
    for (const [name, block] of blocks) {
      const jobLevelIf = block.filter((line) => /^ {4}if:/.test(line));
      expect(jobLevelIf, `job ${name} must not be skipped`).toEqual([]);
    }
  });

  it('declares all lane outputs on the changes job', () => {
    const changes = (blocks.get('changes') ?? []).join('\n');
    expect(changes).toContain('docs: ${{ steps.lanes.outputs.docs }}');
    expect(changes).toContain('ui: ${{ steps.lanes.outputs.ui }}');
    expect(changes).toContain('mobile: ${{ steps.lanes.outputs.mobile }}');
  });

  it('writes full defaults before detection and cannot fail the changes job', () => {
    const step = stepContaining(blocks.get('changes') ?? [], 'node scripts/ci/classify-lanes.mjs');
    expect(step).toBeDefined();
    const text = (step ?? []).join('\n');
    expect(text).toContain('id: lanes');
    expect(text).toContain('continue-on-error: true');
    expect(text).toContain('echo "docs=false" >> "$GITHUB_OUTPUT"');
    expect(text).toContain('echo "ui=true" >> "$GITHUB_OUTPUT"');
    expect(text).toContain('echo "mobile=true" >> "$GITHUB_OUTPUT"');
  });

  it('keeps the changes checkout and setup-node non-fatal', () => {
    const block = blocks.get('changes') ?? [];
    for (const needle of ['actions/checkout@v5', 'actions/setup-node@v5']) {
      const step = stepContaining(block, needle);
      expect(step, needle).toBeDefined();
      expect((step ?? []).join('\n'), needle).toContain('continue-on-error: true');
    }
  });

  it('runs the full verify unless the docs output is true, and the docs profile only then', () => {
    const block = blocks.get('verify') ?? [];

    const full = stepContaining(block, "needs.changes.outputs.docs != 'true'");
    expect(full).toBeDefined();
    expect((full ?? []).join('\n')).toContain('run: npm run verify');

    const docs = stepContaining(block, "needs.changes.outputs.docs == 'true'");
    expect(docs).toBeDefined();
    expect((docs ?? []).join('\n')).toContain('run: node scripts/verify.mjs docs');
  });

  it('keeps the verify checkout, round-docs check and npm ci unconditional', () => {
    const block = blocks.get('verify') ?? [];
    for (const needle of ['actions/checkout@v5', 'node scripts/check-round.mjs', 'run: npm ci']) {
      const step = stepContaining(block, needle);
      expect(step, needle).toBeDefined();
      expect((step ?? []).join('\n'), needle).not.toContain('if:');
    }
  });

  it('gates every heavy ui step on the ui output', () => {
    const block = blocks.get('ui') ?? [];
    for (const command of [
      'npm run ui:lint',
      'npm run ui:typecheck',
      'npm run ui:test',
      'npm run ui:test:dom',
      'npm run ui:build',
    ]) {
      const step = stepRunning(block, command);
      expect(step, command).toBeDefined();
      expect((step ?? []).join('\n'), command).toContain("needs.changes.outputs.ui != 'false'");
    }

    expect(stepContaining(block, "needs.changes.outputs.ui == 'false'")).toBeDefined();
    expect((stepRunning(block, 'npm ci') ?? []).join('\n')).not.toContain('if:');
  });

  it('gates the e2e run on the ui output', () => {
    const block = blocks.get('ui-e2e') ?? [];
    const step = stepRunning(block, 'npm run ui:e2e');
    expect(step).toBeDefined();
    expect((step ?? []).join('\n')).toContain("needs.changes.outputs.ui != 'false'");

    expect(stepContaining(block, "needs.changes.outputs.ui == 'false'")).toBeDefined();
    expect((stepRunning(block, 'npm ci') ?? []).join('\n')).not.toContain('if:');
  });

  it('gates the mobile verify step on the mobile output and the workspace being present', () => {
    const block = blocks.get('mobile') ?? [];
    const step = stepRunning(block, 'npm run verify:mobile');
    expect(step).toBeDefined();
    const text = (step ?? []).join('\n');
    expect(text).toContain("needs.changes.outputs.mobile != 'false'");
    expect(text).toContain("hashFiles('mobile/package.json') != ''");

    const noop = stepContaining(block, "needs.changes.outputs.mobile == 'false'");
    expect(noop).toBeDefined();
    expect((noop ?? []).join('\n')).toContain("hashFiles('mobile/package.json') == ''");
    expect((stepRunning(block, 'npm ci') ?? []).join('\n')).not.toContain('if:');
  });

  it('gates the mobile e2e run on the mobile output and the workspace being present', () => {
    const block = blocks.get('mobile-e2e') ?? [];
    const step = stepRunning(block, 'npm run mobile:e2e');
    expect(step).toBeDefined();
    const text = (step ?? []).join('\n');
    expect(text).toContain("needs.changes.outputs.mobile != 'false'");
    expect(text).toContain("hashFiles('mobile/package.json') != ''");

    const noop = stepContaining(block, "needs.changes.outputs.mobile == 'false'");
    expect(noop).toBeDefined();
    expect((noop ?? []).join('\n')).toContain("hashFiles('mobile/package.json') == ''");
    expect((stepRunning(block, 'npm ci') ?? []).join('\n')).not.toContain('if:');
  });

  it('documents the API 26 floor for the Maestro mobile smoke', () => {
    const text = (blocks.get('mobile-e2e') ?? []).join('\n');
    expect(text).toContain('API 26');
  });

  it('pins the Playwright container to the root playwright devDependency', () => {
    const manifest = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
      devDependencies?: Record<string, string>;
    };
    const version = manifest.devDependencies?.playwright;
    expect(version).toBeTruthy();

    for (const job of ['ui-e2e', 'mobile']) {
      const block = blocks.get(job) ?? [];
      const text = block.join('\n');
      const image = /^ {6}image:\s*(\S+)\s*$/m.exec(text)?.[1];
      expect(image, job).toBeDefined();
      expect(image, job).toBe(`mcr.microsoft.com/playwright:v${version}-noble`);
      expect(text, job).toContain('options: --ipc=host');
    }
    // The image carries Chromium and its system libraries; the apt install is gone.
    expect(lines.join('\n')).not.toContain('--with-deps');
  });
});
