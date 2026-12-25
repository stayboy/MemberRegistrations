#!/usr/bin/env node
// review-scorecard — retrospective reviewer-model signal from the records the repo already keeps.
//
// Advisory and selection-biased: the records are not a controlled experiment. They summarise what
// happened, not why one model is better. See documents/research/reviewer-eval.md.
//
// Usage
//   node scripts/round/review-scorecard.mjs [--models a,b] [--root <dir>] [--json]
//
// Sources (read-only):
//   documents/agents/protected-doc-reviews.json   accepted §10a review records (model, verdict, fallback)
//   documents/rounds/*.md                          review prose — ACCEPT / REWORK lines naming a model
//
// The §10a record verdict is almost always "accepted": it stores the final accepted state, not the
// first-pass outcome. Round-doc lines are prose and a line may match both ACCEPT and REWORK. Treat
// the numbers as a starting point for a blind A/B (review-probe.mjs), never as a ranking proof.

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_MODELS = ['mimo-v2.6-pro', 'mistral-large-4'];
const REVIEW_RECORD = 'documents/agents/protected-doc-reviews.json';
const ROUNDS_DIR = 'documents/rounds';

/** Normalise a §10a record verdict to "accepted" (case and spelling vary in the corpus). */
export function normaliseVerdict(value) {
  const v = String(value ?? '')
    .trim()
    .toLowerCase();
  if (v === 'accepted' || v === 'accept' || v === 'pass') return 'accepted';
  return v || 'unknown';
}

/** Count §10a record entries for the listed models. */
export function summariseProtectedReviews(record, models = DEFAULT_MODELS) {
  const out = new Map(
    models.map((model) => [
      model,
      { entries: 0, accepted: 0, fallback: 0, first: null, last: null },
    ]),
  );
  for (const review of record?.reviews ?? []) {
    const model = String(review.model ?? '');
    const row = out.get(model);
    if (!row) continue;
    row.entries += 1;
    if (normaliseVerdict(review.verdict) === 'accepted') row.accepted += 1;
    if (review.fallbackReason) row.fallback += 1;
    const at = typeof review.at === 'string' ? review.at.slice(0, 10) : null;
    if (at) {
      if (row.first === null || at < row.first) row.first = at;
      if (row.last === null || at > row.last) row.last = at;
    }
  }
  return out;
}

/** Scan round-doc text for lines that name a model; count prose verdict words on those lines. */
export function summariseRoundDocs(texts, models = DEFAULT_MODELS) {
  const out = new Map(
    models.map((model) => [
      model,
      { lines: 0, acceptLines: 0, reworkLines: 0, p1Lines: 0, p2Lines: 0, files: new Set() },
    ]),
  );
  for (const { file, text } of texts) {
    for (const line of String(text).split(/\r?\n/)) {
      for (const model of models) {
        if (!line.includes(model)) continue;
        const row = out.get(model);
        row.lines += 1;
        row.files.add(file);
        if (/\bACCEPT(?:ED)?\b/.test(line)) row.acceptLines += 1;
        if (/\bREWORK\b/.test(line)) row.reworkLines += 1;
        if (/\bP1s?\b/.test(line)) row.p1Lines += 1;
        if (/\bP2s?\b/.test(line)) row.p2Lines += 1;
      }
    }
  }
  return out;
}

function parseArgs(argv) {
  const out = { models: DEFAULT_MODELS, root: process.cwd(), json: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i] ?? die(`${a} needs a value`);
    if (a === '--models')
      out.models = next()
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    else if (a === '--root') out.root = resolve(next());
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') {
      console.log(
        readFileSync(fileURLToPath(import.meta.url))
          .toString()
          .split('\n')
          .slice(1, 20)
          .map((l) => l.replace(/^\/\/ ?/, ''))
          .join('\n'),
      );
      process.exit(0);
    } else die(`unknown argument ${a}`);
  }
  if (out.models.length === 0) die('--models names no model');
  return out;
}

function die(msg) {
  console.error(`review-scorecard: ${msg}`);
  process.exit(2);
}

export function collectScorecard({ root = process.cwd(), models = DEFAULT_MODELS } = {}) {
  let record = { reviews: [] };
  try {
    record = JSON.parse(readFileSync(join(root, REVIEW_RECORD), 'utf8'));
  } catch {
    // A tree without the record still reports round-doc prose only.
  }
  let texts = [];
  try {
    texts = readdirSync(join(root, ROUNDS_DIR))
      .filter((name) => name.endsWith('.md'))
      .map((name) => ({
        file: name,
        text: readFileSync(join(root, ROUNDS_DIR, name), 'utf8'),
      }));
  } catch {
    // No rounds directory: protected-record side only.
  }
  const protectedRows = summariseProtectedReviews(record, models);
  const roundRows = summariseRoundDocs(texts, models);
  const rows = models.map((model) => {
    const p = protectedRows.get(model);
    const r = roundRows.get(model);
    return {
      model,
      entries: p.entries,
      accepted: p.accepted,
      fallback: p.fallback,
      first: p.first,
      last: p.last,
      lines: r.lines,
      files: r.files.size,
      acceptLines: r.acceptLines,
      reworkLines: r.reworkLines,
      p1Lines: r.p1Lines,
      p2Lines: r.p2Lines,
    };
  });
  return { rows, caveats: CAVEATS };
}

export const CAVEATS = [
  'advisory retrospective, not a controlled A/B: models ran on different diffs, eras and prompt contexts',
  '§10a record verdicts store the final accepted state (subject to the DO NOT REWRITE history); first-pass REWORK lives only in round-doc prose',
  'round-doc line counts are keyword hits, not review passes, and a line may name more than one model or verdict word',
  'use review-probe.mjs for a blind A/B on frozen inputs with sealed labels; use this scorecard only to frame that run',
];

function formatTable(rows) {
  const header = [
    'model',
    '§10a entries',
    'accepted',
    'fallbackReason',
    'first',
    'last',
    'round lines',
    'files',
    'ACCEPT lines',
    'REWORK lines',
    'P1 lines',
    'P2 lines',
  ];
  const out = rows.map((r) => [
    r.model,
    String(r.entries),
    String(r.accepted),
    String(r.fallback),
    r.first ?? '-',
    r.last ?? '-',
    String(r.lines),
    String(r.files),
    String(r.acceptLines),
    String(r.reworkLines),
    String(r.p1Lines),
    String(r.p2Lines),
  ]);
  const widths = header.map((h, i) => Math.max(h.length, ...out.map((row) => row[i].length)));
  const line = (cells) => cells.map((c, i) => c.padEnd(widths[i])).join('  ');
  return [line(header), line(widths.map((w) => '-'.repeat(w))), ...out.map(line)].join('\n');
}

function run(argv) {
  const args = parseArgs(argv);
  const { rows, caveats } = collectScorecard({ root: args.root, models: args.models });
  if (args.json) {
    console.log(JSON.stringify({ rows, caveats }, null, 2));
    return;
  }
  console.log(
    'review-scorecard — retrospective reviewer-model signal (advisory, selection-biased)\n',
  );
  console.log(formatTable(rows));
  console.log('\nCaveats:');
  for (const c of caveats) console.log(`- ${c}`);
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  (process.platform === 'win32'
    ? resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
    : resolve(process.argv[1]) === fileURLToPath(import.meta.url));

if (invokedDirectly) run(process.argv);
