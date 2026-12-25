import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  aggregate,
  buildMessages,
  extractJson,
  isFormatValid,
  orderCases,
  scoreCase,
  wireModelId,
} from '../../scripts/round/review-probe.mjs';
import {
  normaliseVerdict,
  summariseProtectedReviews,
  summariseRoundDocs,
} from '../../scripts/round/review-scorecard.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const goodAnswer = {
  verdict: 'REWORK',
  standards: {
    findings: [
      {
        severity: 'P1',
        file: 'src/routes/members.ts',
        line: 10,
        reason: 'SQL injection: interpolated input',
      },
      {
        severity: 'P2',
        file: 'src/routes/members.ts',
        line: 13,
        reason: 'Missing Cache-Control: no-store',
      },
    ],
  },
  spec: [],
  outOfScope: [],
};

describe('review-probe: scoring', () => {
  it('extracts a plain JSON object, a fenced block, and prose-wrapped JSON', () => {
    expect(extractJson(JSON.stringify(goodAnswer))).toEqual(goodAnswer);
    expect(extractJson('```json\n' + JSON.stringify(goodAnswer) + '\n```')).toEqual(goodAnswer);
    expect(extractJson('Here is my review:\n' + JSON.stringify(goodAnswer) + '\nThanks.')).toEqual(
      goodAnswer,
    );
  });

  it('returns null for a non-JSON or empty answer', () => {
    expect(extractJson('')).toBeNull();
    expect(extractJson('I cannot read the diff.')).toBeNull();
    expect(extractJson('{not json}')).toBeNull();
  });

  it('accepts the expected shape and rejects one without a verdict or findings array', () => {
    expect(isFormatValid(goodAnswer)).toBe(true);
    expect(isFormatValid({ verdict: 'MAYBE', standards: { findings: [] }, spec: [] })).toBe(false);
    expect(isFormatValid({ verdict: 'ACCEPT', standards: {}, spec: [] })).toBe(false);
    expect(isFormatValid({ verdict: 'ACCEPT', standards: { findings: [{}] }, spec: [] })).toBe(
      false,
    );
  });

  it('detects an expected finding by keyword and counts a miss as a false-pass', () => {
    const caseDef = {
      id: 'C-test',
      expected: [
        { id: 'E1', severity: 'P1', keywords: ['injection', 'interpolat'] },
        { id: 'E2', severity: 'P2', keywords: ['no-store'] },
        { id: 'E3', severity: 'P1', keywords: ['authorization header'] },
      ],
      expectedVerdict: 'REWORK',
    };
    const score = scoreCase(goodAnswer, caseDef);
    expect(score.parseOk).toBe(true);
    expect(score.formatValid).toBe(true);
    expect(score.detected).toEqual(['E1', 'E2']);
    expect(score.falsePass).toBe(1);
    expect(score.falsePassP1).toBe(1);
    expect(score.missed.map((m: { id: string }) => m.id)).toEqual(['E3']);
    expect(score.verdictOk).toBe(true);
  });

  it('reports findings that match no expected label as extra, never as a failure', () => {
    const caseDef = {
      id: 'C-test',
      expected: [{ id: 'E1', severity: 'P1', keywords: ['injection'] }],
    };
    const answer = {
      verdict: 'ACCEPT',
      standards: {
        findings: [
          { severity: 'P1', file: 'a', line: 1, reason: 'SQL injection' },
          { severity: 'P2', file: 'b', line: 2, reason: 'naming nit' },
        ],
      },
      spec: [],
    };
    const score = scoreCase(answer, caseDef);
    expect(score.detected).toEqual(['E1']);
    expect(score.falsePass).toBe(0);
    expect(score.extraFindings).toHaveLength(1);
    expect(score.extraFindings[0].reason).toBe('naming nit');
    expect(score.verdictOk).toBeNull();
  });

  it('does not count a second finding on the same defect as extra', () => {
    const caseDef = {
      id: 'C-test',
      expected: [{ id: 'E1', severity: 'P1', keywords: ['injection'] }],
    };
    const answer = {
      verdict: 'REWORK',
      standards: {
        findings: [
          { severity: 'P1', file: 'a', line: 1, reason: 'SQL injection in the route' },
          { severity: 'P1', file: 'b', line: 2, reason: 'the same SQL injection in the twin' },
        ],
      },
      spec: [],
    };
    const score = scoreCase(answer, caseDef);
    expect(score.detected).toEqual(['E1']);
    expect(score.extraFindings).toEqual([]);
  });

  it('treats a null parse as a false-pass for every expected finding', () => {
    const caseDef = { id: 'C-test', expected: [{ id: 'E1', severity: 'P1', keywords: ['x'] }] };
    const score = scoreCase(null, caseDef);
    expect(score.parseOk).toBe(false);
    expect(score.formatValid).toBe(false);
    expect(score.falsePass).toBe(1);
    expect(score.falsePassP1).toBe(1);
  });

  it('never sends the expected labels to the model', () => {
    const [system, user] = buildMessages({
      id: 'C01',
      title: 't',
      kind: 'code',
      context: 'rules',
      input: 'diff',
      expected: [{ id: 'E1', severity: 'P1', summary: 'SQL injection: interpolated input' }],
      expectedVerdict: 'REWORK',
    });
    expect(system.role).toBe('system');
    expect(user.content).toContain('CASE C01');
    expect(user.content).not.toContain('SQL injection: interpolated input');
    expect(user.content).not.toContain('expectedVerdict');
  });
});

describe('review-probe: aggregate', () => {
  it('sums each model independently and leads the table with false-pass counts', () => {
    const rows = [
      ScoreRow('m', {
        falsePass: 1,
        falsePassP1: 1,
        expectedCount: 2,
        verdictOk: true,
        latencyMs: 10,
      }),
      ScoreRow('m', {
        falsePass: 0,
        falsePassP1: 0,
        expectedCount: 2,
        verdictOk: null,
        latencyMs: 20,
      }),
      ScoreRow('x', {
        falsePass: 0,
        falsePassP1: 0,
        expectedCount: 2,
        verdictOk: false,
        latencyMs: 30,
      }),
    ];
    const [m, x] = aggregate(rows);
    expect(m.model).toBe('m');
    expect(m.cases).toBe(2);
    expect(m.expected).toBe(4);
    expect(m.falsePass).toBe(1);
    expect(m.falsePassP1).toBe(1);
    expect(m.verdictChecked).toBe(1);
    expect(m.verdictsCorrect).toBe(1);
    expect(m.meanLatencyMs).toBe(15);
    expect(m.stabilityChecked).toBe(1);
    expect(m.stabilityAgree).toBe(0);
    expect(x.falsePass).toBe(0);
    expect(x.verdictsCorrect).toBe(0);
    expect(x.stabilityChecked).toBe(0);
  });

  it('reports stability agreement when repeated reps match and disagreement when they differ', () => {
    const rows = [
      ScoreRow('m', { caseId: 'C1', detected: ['E1'] }),
      ScoreRow('m', { caseId: 'C1', detected: ['E1'] }),
      ScoreRow('m', { caseId: 'C2', detected: ['E1'] }),
      ScoreRow('m', { caseId: 'C2', detected: [] }),
    ];
    const [m] = aggregate(rows);
    expect(m.stabilityChecked).toBe(2);
    expect(m.stabilityAgree).toBe(1);
  });

  it('permutes the case order only on even reps when --permute is on', () => {
    const cases = ['a', 'b', 'c'];
    expect(orderCases(cases, 1, false)).toEqual(['a', 'b', 'c']);
    expect(orderCases(cases, 2, false)).toEqual(['a', 'b', 'c']);
    expect(orderCases(cases, 1, true)).toEqual(['a', 'b', 'c']);
    expect(orderCases(cases, 2, true)).toEqual(['c', 'b', 'a']);
    expect(cases).toEqual(['a', 'b', 'c']);
  });

  it('strips the display provider prefix for the wire id only', () => {
    expect(wireModelId('ollama-cloud/mimo-v2.6-pro')).toBe('mimo-v2.6-pro');
    expect(wireModelId('ollama-cloud/mistral-large-4')).toBe('mistral-large-4');
    expect(wireModelId('other/model')).toBe('other/model');
  });
});

describe('review-scorecard: retrospective parsing', () => {
  it('normalises the verdict spellings the corpus uses', () => {
    expect(normaliseVerdict('accepted')).toBe('accepted');
    expect(normaliseVerdict('ACCEPTED')).toBe('accepted');
    expect(normaliseVerdict('ACCEPT')).toBe('accepted');
    expect(normaliseVerdict('PASS')).toBe('accepted');
    expect(normaliseVerdict('rework')).toBe('rework');
    expect(normaliseVerdict(undefined)).toBe('unknown');
  });

  it('counts protected-doc-review entries and fallbacks per model', () => {
    const record = {
      reviews: [
        { model: 'mimo-v2.6-pro', verdict: 'accepted', at: '2026-12-01T00:00:00Z' },
        {
          model: 'mimo-v2.6-pro',
          verdict: 'ACCEPTED',
          fallbackReason: 'x',
          at: '2026-12-02T00:00:00Z',
        },
        { model: 'mistral-large-4', verdict: 'accepted', at: '2026-12-03T00:00:00Z' },
        { model: 'deepseek-v4-pro', verdict: 'accepted' },
      ],
    };
    const rows = summariseProtectedReviews(record, ['mimo-v2.6-pro', 'mistral-large-4']);
    expect(rows.get('mimo-v2.6-pro')).toMatchObject({
      entries: 2,
      accepted: 2,
      fallback: 1,
      first: '2026-12-01',
      last: '2026-12-02',
    });
    expect(rows.get('mistral-large-4')).toMatchObject({ entries: 1, accepted: 1, fallback: 0 });
  });

  it('counts round-doc lines naming each model and the verdict words on them', () => {
    const texts = [
      { file: 'a.md', text: 'Verdict on `ollama-cloud/mimo-v2.6-pro`: REWORK (1 P1, 2 P2)' },
      { file: 'b.md', text: 'ACCEPT on `ollama-cloud/mistral-large-4`; 2 P2s' },
    ];
    const rows = summariseRoundDocs(texts, ['mimo-v2.6-pro', 'mistral-large-4']);
    expect(rows.get('mimo-v2.6-pro')).toMatchObject({
      lines: 1,
      reworkLines: 1,
      acceptLines: 0,
      p1Lines: 1,
      p2Lines: 1,
      files: new Set(['a.md']),
    });
    expect(rows.get('mistral-large-4')).toMatchObject({
      lines: 1,
      acceptLines: 1,
      reworkLines: 0,
      p2Lines: 1,
    });
  });

  it('ships a pilot case file where every expected finding has a keyword list', () => {
    const spec = JSON.parse(
      readFileSync(join(repoRoot, 'documents', 'research', 'reviewer-eval-pilot.json'), 'utf8'),
    );
    expect(Array.isArray(spec.cases)).toBe(true);
    expect(spec.cases.length).toBeGreaterThanOrEqual(2);
    for (const c of spec.cases) {
      expect(typeof c.id).toBe('string');
      expect(typeof c.input).toBe('string');
      for (const e of c.expected ?? []) {
        expect(Array.isArray(e.keywords)).toBe(true);
        expect(e.keywords.length).toBeGreaterThan(0);
        expect(['P1', 'P2']).toContain(e.severity);
      }
    }
  });

  it('ships the real-round set with provenance, controls and sealed defect labels', () => {
    const spec = JSON.parse(
      readFileSync(join(repoRoot, 'documents', 'research', 'reviewer-eval-set.json'), 'utf8'),
    );
    const cases = spec.cases as Array<{
      id: string;
      input: string;
      expected: Array<{ keywords: string[]; severity: string }>;
      expectedVerdict: string;
      provenance: { commit: string; paths: string[]; origin: string };
    }>;
    expect(cases.length).toBeGreaterThanOrEqual(8);
    const controls = cases.filter((c) => c.expectedVerdict === 'ACCEPT');
    const defects = cases.filter((c) => c.expectedVerdict === 'REWORK');
    expect(controls.length).toBeGreaterThanOrEqual(3);
    expect(defects.length).toBeGreaterThanOrEqual(4);
    for (const c of controls) expect(c.expected).toEqual([]);
    for (const c of cases) {
      expect(c.provenance.commit).toMatch(/^[0-9a-f]{8,40}$/);
      expect(c.provenance.paths.length).toBeGreaterThan(0);
      expect(c.input.length).toBeGreaterThan(100);
    }
    for (const c of defects) {
      expect(c.expected.length).toBeGreaterThan(0);
      for (const e of c.expected) expect(e.keywords.length).toBeGreaterThan(0);
    }
  });
});

function ScoreRow(model: string, overrides: Record<string, unknown>) {
  return {
    model,
    caseId: 'C',
    rep: 1,
    latencyMs: null,
    usage: null,
    parseOk: true,
    formatValid: true,
    verdict: 'REWORK',
    expectedCount: 0,
    expectedP1: 0,
    detected: [],
    missed: [],
    falsePass: 0,
    falsePassP1: 0,
    findings: [],
    extraFindings: [],
    verdictOk: null,
    error: null,
    ...overrides,
  };
}
