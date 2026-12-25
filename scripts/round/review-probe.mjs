#!/usr/bin/env node
// review-probe — a blind A/B evaluation harness for review models (advisory; not a gate).
//
// Metric rationale and the false-pass asymmetry: documents/research/reviewer-eval.md.
// Retrospective signal from existing records: scripts/round/review-scorecard.mjs.
//
// Usage
//   node scripts/round/review-probe.mjs --cases <cases.json> [options]
//
// Options
//   --cases <path>       cases file (required) — see shape below
//   --models <a,b>       models to compare (default the two `reviewer-pro` leads:
//                        ollama-cloud/mimo-v2.6-pro, ollama-cloud/mistral-large-4)
//   --base <url>         OpenAI-compatible base (default https://ollama.com/v1,
//                        or $OLLAMA_BASE_URL)
//   --reps <n>           repeat every case n times per model for a stability read (default 1)
//   --permute            reverse the case order on even reps (use with --reps 2 for an order check)
//   --out <path>         write the full JSON result (rows + aggregate) to a file
//   --json               print JSON instead of the table
//   --dry-run            build and print the prompt summary without calling any model
//   --help, -h           this text
//
// Auth: the harness reads `OLLAMA_API_KEY` for the ollama-cloud endpoint; it never prints it.
//
// Cases file shape
//   {
//     "cases": [
//       {
//         "id": "C01",
//         "title": "...",
//         "kind": "code" | "spec",
//         "context": "governing rules the reviewer is given (or contextFile: <path>)",
//         "input": "the frozen change text" (or inputFile: <path>),
//         "criteria": ["AC-1 ..."] (optional),
//         "expected": [
//           { "id": "E1", "severity": "P1", "file": "src/foo.ts",
//             "keywords": ["sql injection", "interpolat"] }
//         ],
//         "expectedVerdict": "ACCEPT" | "REWORK" (optional)
//       }
//     ]
//   }
//
// Scoring (deterministic, transparent):
//   * an expected finding is DETECTED when some finding contains one of its keywords
//     (case-insensitive substring), otherwise it is a FALSE-PASS;
//   * any finding not matched to an expected finding is an EXTRA finding — a possible false-rework
//     candidate until a human adjudicates it; it is never scored as wrong here;
//   * `verdict` is compared with `expectedVerdict` only when one is given.
//
// A false-pass (missing a real defect) is the dangerous direction: it lets a defect through the
// review gate silently. A false-rework only costs a fix pass and is visible. So the table leads
// with false-pass and reports false-pass-P1 separately; the target for a lead candidate is 0.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_MODELS = ['ollama-cloud/mimo-v2.6-pro', 'ollama-cloud/mistral-large-4'];
const DEFAULT_BASE = process.env.OLLAMA_BASE_URL || 'https://ollama.com/v1';

/**
 * The reviewer prompt, adapted from `.opencode/agents/reviewer.md` (Standards + Spec verdicts).
 * It asks for a single JSON object so the answer can be scored without a second model.
 * It never names the model under test: the comparison is blind.
 */
export const SYSTEM_PROMPT = `You are a read-only reviewer for the MemberRegistrations repository.
Never edit files, run a build or run tests. Review the supplied change against the supplied governing
rules and acceptance criteria. Return two verdicts in this order:
1. Standards - does the change follow the repo's documented rules and surrounding style? Report P1
   (must fix) and P2 (should fix) findings with file, line and a one-line reason. Do not restate the
   change. Do not expand scope; out-of-scope observations go in "outOfScope".
2. Spec - for each acceptance criterion, mark it met or not met and cite the evidence.
Reply with ONE JSON object and nothing else, in exactly this shape:
{"verdict":"ACCEPT"|"REWORK","standards":{"findings":[{"severity":"P1"|"P2","file":"<path>","line":0,"reason":"<one line>"}]},"spec":[{"criterion":"<id>","met":true,"evidence":"<file:line or test name>"}],"outOfScope":["<one line>"]}
Rules: findings cite the change, never a report; do not report build or test numbers; a criterion
the change does not evidence is not met; if the change cannot be read, return {"error":"cannot read input"}.`;

/** Extract the first JSON object from a model answer (plain, or inside a ```json fence). */
export function extractJson(text) {
  if (typeof text !== 'string' || text.trim() === '') return null;
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fence ? fence[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** The finding rows of a parsed reviewer answer (tolerant of missing fields). */
export function normaliseFindings(parsed) {
  const raw = parsed?.standards?.findings;
  if (!Array.isArray(raw)) return [];
  return raw.map((f) => ({
    severity: String(f?.severity ?? '').toUpperCase(),
    file: typeof f?.file === 'string' ? f.file : '',
    line: Number.isFinite(f?.line) ? f.line : null,
    reason: String(f?.reason ?? ''),
  }));
}

/** True when the answer has the expected JSON shape (verdict, standards.findings, spec). */
export function isFormatValid(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const verdict = String(parsed.verdict ?? '').toUpperCase();
  if (verdict !== 'ACCEPT' && verdict !== 'REWORK') return false;
  if (!Array.isArray(parsed?.standards?.findings)) return false;
  if (!Array.isArray(parsed?.spec)) return false;
  return normaliseFindings(parsed).every((f) => f.severity !== '' && f.reason.trim() !== '');
}

/** Score one parsed answer against a case's sealed expected findings. */
export function scoreCase(parsed, caseDef) {
  const expected = Array.isArray(caseDef?.expected) ? caseDef.expected : [];
  const findings = normaliseFindings(parsed);
  const findingText = findings.map((f) =>
    `${f.severity} ${f.file} ${f.line ?? ''} ${f.reason}`.toLowerCase(),
  );
  const detected = [];
  const missed = [];
  const matched = new Set();
  for (const exp of expected) {
    const keywords = Array.isArray(exp.keywords)
      ? exp.keywords.map((k) => String(k).toLowerCase()).filter(Boolean)
      : [];
    let hit = false;
    for (let i = 0; i < findingText.length; i++) {
      if (keywords.some((k) => findingText[i].includes(k))) {
        matched.add(i);
        hit = true;
      }
    }
    if (hit) {
      detected.push(exp.id);
    } else {
      missed.push({ id: exp.id, severity: exp.severity ?? null, summary: exp.summary ?? '' });
    }
  }
  const extraFindings = findings.filter((_, i) => !matched.has(i));
  const expectedVerdict = caseDef?.expectedVerdict
    ? String(caseDef.expectedVerdict).toUpperCase()
    : null;
  const verdict = parsed?.verdict ? String(parsed.verdict).toUpperCase() : null;
  const verdictOk = expectedVerdict === null ? null : verdict === expectedVerdict;
  return {
    parseOk: parsed !== null && parsed !== undefined,
    formatValid: isFormatValid(parsed),
    verdict,
    findings,
    detected,
    missed,
    falsePass: missed.length,
    falsePassP1: missed.filter((m) => m.severity === 'P1').length,
    extraFindings,
    expectedCount: expected.length,
    verdictOk,
  };
}

/** Aggregate completed rows into the per-model comparison table. */
export function aggregate(rows) {
  const byModel = new Map();
  const byModelCase = new Map();
  for (const row of rows) {
    const byCase = byModelCase.get(row.model) ?? new Map();
    const list = byCase.get(row.caseId) ?? [];
    list.push(row);
    byCase.set(row.caseId, list);
    byModelCase.set(row.model, byCase);
    const acc = byModel.get(row.model) ?? {
      model: row.model,
      cases: 0,
      parseFailures: 0,
      formatValid: 0,
      expected: 0,
      expectedP1: 0,
      detected: 0,
      falsePass: 0,
      falsePassP1: 0,
      findings: 0,
      extraFindings: 0,
      verdictChecked: 0,
      verdictsCorrect: 0,
      latencies: [],
      tokens: 0,
    };
    acc.cases += 1;
    if (!row.parseOk) acc.parseFailures += 1;
    if (row.formatValid) acc.formatValid += 1;
    acc.expected += row.expectedCount ?? 0;
    acc.expectedP1 += row.expectedP1 ?? 0;
    acc.detected += (row.detected ?? []).length;
    acc.falsePass += row.falsePass ?? 0;
    acc.falsePassP1 += row.falsePassP1 ?? 0;
    acc.findings += (row.findings ?? []).length;
    acc.extraFindings += (row.extraFindings ?? []).length;
    if (row.verdictOk !== null && row.verdictOk !== undefined) {
      acc.verdictChecked += 1;
      if (row.verdictOk) acc.verdictsCorrect += 1;
    }
    if (Number.isFinite(row.latencyMs)) acc.latencies.push(row.latencyMs);
    acc.tokens += Number(row.usage?.total_tokens ?? 0);
    byModel.set(row.model, acc);
  }
  return [...byModel.values()].map((a) => {
    const { latencies, ...rest } = a;
    const repeated = [...(byModelCase.get(a.model)?.values() ?? [])].filter(
      (list) => list.length > 1,
    );
    const stable = repeated.filter((list) => {
      const signature = (r) =>
        JSON.stringify({
          verdict: r.verdict ?? null,
          detected: [...(r.detected ?? [])].sort(),
          falsePass: r.falsePass ?? 0,
        });
      return new Set(list.map(signature)).size === 1;
    });
    return {
      ...rest,
      stabilityChecked: repeated.length,
      stabilityAgree: stable.length,
      meanLatencyMs:
        latencies.length === 0
          ? null
          : Math.round(latencies.reduce((s, v) => s + v, 0) / latencies.length),
    };
  });
}

/**
 * `--permute` reverses the case order on even reps (rep 1 forward, rep 2 reversed, ...), so a
 * `--reps 2 --permute` run exercises repetition and position in one pass.
 */
export function orderCases(cases, rep, permute) {
  return permute && rep % 2 === 0 ? [...cases].reverse() : cases;
}

/** Build the two messages for one case. The expected labels are never sent to the model. */
export function buildMessages(caseDef) {
  const criteria =
    Array.isArray(caseDef?.criteria) && caseDef.criteria.length > 0
      ? caseDef.criteria.map((c) => `- ${c}`).join('\n')
      : '(none supplied — review against the governing rules only)';
  const user = [
    `CASE ${caseDef.id} — ${caseDef.title ?? ''}`,
    `KIND: ${caseDef.kind ?? 'change'}`,
    '',
    '## Governing rules',
    caseDef.context ?? '(none supplied)',
    '',
    '## Change under review',
    caseDef.input ?? '(no input)',
    '',
    '## Acceptance criteria',
    criteria,
  ].join('\n');
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: user },
  ];
}

/** Strip the display provider prefix for the ollama-cloud wire id; leave other ids untouched. */
export function wireModelId(model) {
  return model.startsWith('ollama-cloud/') ? model.slice('ollama-cloud/'.length) : model;
}

function die(msg, code = 2) {
  console.error(`review-probe: ${msg}`);
  process.exit(code);
}

function parseArgs(argv) {
  const out = {
    models: [...DEFAULT_MODELS],
    base: DEFAULT_BASE,
    reps: 1,
    json: false,
    permute: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i] ?? die(`${a} needs a value`);
    if (a === '--cases') out.cases = next();
    else if (a === '--models')
      out.models = next()
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    else if (a === '--base') out.base = next().replace(/\/+$/, '');
    else if (a === '--reps') out.reps = Math.max(1, Number(next()) || 1);
    else if (a === '--permute') out.permute = true;
    else if (a === '--out') out.out = next();
    else if (a === '--json') out.json = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--help' || a === '-h') {
      console.log(
        readFileSync(fileURLToPath(import.meta.url))
          .toString()
          .split('\n')
          .slice(1, 55)
          .map((l) => l.replace(/^\/\/ ?/, ''))
          .join('\n'),
      );
      process.exit(0);
    } else die(`unknown argument ${a}`);
  }
  if (!out.cases) die('--cases is required');
  if (out.models.length === 0) die('--models names no model');
  return out;
}

/** Resolve `input`/`inputFile` and `context`/`contextFile` into inline strings. */
export function resolveCases(spec) {
  const cases = Array.isArray(spec?.cases) ? spec.cases : [];
  if (cases.length === 0) die('cases file has no non-empty "cases" array');
  return cases.map((c, index) => {
    if (typeof c.id !== 'string' || c.id === '') die(`case ${index} has no id`);
    const input =
      typeof c.input === 'string'
        ? c.input
        : typeof c.inputFile === 'string'
          ? readFileSync(c.inputFile, 'utf8')
          : null;
    if (input === null) die(`case ${c.id} needs "input" or "inputFile"`);
    const context =
      typeof c.context === 'string'
        ? c.context
        : typeof c.contextFile === 'string'
          ? readFileSync(c.contextFile, 'utf8')
          : '';
    return { ...c, input, context };
  });
}

async function callModel({ base, model, messages, apiKey }) {
  const started = Date.now();
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ model: wireModelId(model), messages, temperature: 0, stream: false }),
  });
  const latencyMs = Date.now() - started;
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('response was not JSON');
  }
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('response had no message content');
  return { content, latencyMs, usage: payload.usage ?? null };
}

async function run(argv) {
  const args = parseArgs(argv);
  const cases = resolveCases(JSON.parse(readFileSync(args.cases, 'utf8')));
  const apiKey = process.env.OLLAMA_API_KEY;

  if (args.dryRun) {
    console.log(
      `review-probe: dry run — ${cases.length} case(s) × ${args.models.length} model(s) × ${args.reps} rep(s); no calls made`,
    );
    for (const c of cases) console.log(`  ${c.id}: ${c.title ?? ''} (${c.kind ?? 'change'})`);
    for (const m of args.models) console.log(`  model: ${m} -> wire ${wireModelId(m)}`);
    return;
  }
  if (!apiKey && args.base.includes('ollama.com')) {
    die('OLLAMA_API_KEY is not set for the ollama-cloud endpoint', 1);
  }

  const rows = [];
  for (const model of args.models) {
    for (let rep = 1; rep <= args.reps; rep++) {
      for (const caseDef of orderCases(cases, rep, args.permute)) {
        const messages = buildMessages(caseDef);
        try {
          const reply = await callModel({ base: args.base, model, messages, apiKey });
          const parsed = extractJson(reply.content);
          const score = scoreCase(parsed, caseDef);
          rows.push({
            model,
            caseId: caseDef.id,
            rep,
            latencyMs: reply.latencyMs,
            usage: reply.usage,
            parseOk: score.parseOk,
            formatValid: score.formatValid,
            verdict: score.verdict,
            expectedCount: score.expectedCount,
            expectedP1: (caseDef.expected ?? []).filter((e) => e.severity === 'P1').length,
            detected: score.detected,
            missed: score.missed,
            falsePass: score.falsePass,
            falsePassP1: score.falsePassP1,
            findings: score.findings,
            extraFindings: score.extraFindings,
            verdictOk: score.verdictOk,
            error: parsed === null ? `unparseable answer: ${reply.content.slice(0, 200)}` : null,
          });
        } catch (error) {
          rows.push({
            model,
            caseId: caseDef.id,
            rep,
            latencyMs: null,
            usage: null,
            parseOk: false,
            formatValid: false,
            verdict: null,
            expectedCount: (caseDef.expected ?? []).length,
            expectedP1: (caseDef.expected ?? []).filter((e) => e.severity === 'P1').length,
            detected: [],
            missed: (caseDef.expected ?? []).map((e) => ({
              id: e.id,
              severity: e.severity ?? null,
              summary: e.summary ?? '',
            })),
            falsePass: (caseDef.expected ?? []).length,
            falsePassP1: (caseDef.expected ?? []).filter((e) => e.severity === 'P1').length,
            findings: [],
            extraFindings: [],
            verdictOk: caseDef.expectedVerdict ? false : null,
            error: String(error),
          });
        }
      }
    }
  }

  const summary = aggregate(rows);
  if (args.out) {
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(args.out, JSON.stringify({ rows, aggregate: summary }, null, 2) + '\n');
  }
  if (args.json) {
    console.log(JSON.stringify({ aggregate: summary, rows }, null, 2));
  } else {
    console.log('review-probe — blind A/B review-model comparison (advisory, not a gate)\n');
    const header = [
      'model',
      'cases',
      'format',
      'expected',
      'detected',
      'false-pass',
      'false-pass-P1',
      'extra',
      'verdicts',
      'stability',
      'mean-ms',
      'tokens',
    ];
    const table = summary.map((s) => [
      s.model,
      String(s.cases),
      `${s.formatValid}/${s.cases}`,
      String(s.expected),
      String(s.detected),
      String(s.falsePass),
      `${s.falsePassP1}/${s.expectedP1}`,
      String(s.extraFindings),
      s.verdictChecked === 0 ? '-' : `${s.verdictsCorrect}/${s.verdictChecked}`,
      s.stabilityChecked === 0 ? '-' : `${s.stabilityAgree}/${s.stabilityChecked}`,
      s.meanLatencyMs === null ? '-' : String(s.meanLatencyMs),
      String(s.tokens),
    ]);
    const widths = header.map((h, i) => Math.max(h.length, ...table.map((r) => r[i].length)));
    const line = (cells) => cells.map((c, i) => c.padEnd(widths[i])).join('  ');
    console.log(line(header));
    console.log(line(widths.map((w) => '-'.repeat(w))));
    for (const r of table) console.log(line(r));
    console.log(
      '\nfalse-pass = expected finding(s) missed; false-pass-P1 = missed P1 evidence (the dangerous direction, target 0).',
    );
    console.log(
      'extra = findings not matched to an expected label — possible false-rework until a human adjudicates.',
    );
    console.log(
      'stability = repeated (caseId, model) groups whose verdict and detected set agree across reps.',
    );
    if (rows.some((r) => r.error)) {
      console.log('\nErrors:');
      for (const r of rows.filter((x) => x.error))
        console.log(`- ${r.model} ${r.caseId}: ${r.error}`);
    }
  }

  const anyParsed = rows.some((r) => r.parseOk);
  process.exit(anyParsed ? 0 : 1);
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  (process.platform === 'win32'
    ? resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
    : resolve(process.argv[1]) === fileURLToPath(import.meta.url));

if (invokedDirectly) await run(process.argv);
