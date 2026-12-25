# Reviewer-model evaluation — harness, metrics and the false-pass asymmetry

**Status:** advisory research harness (owner direction 2026-12-25, "Take option 1"); not a gate, not a
ranking. Round: `documents/rounds/reviewer-eval.md`. Scripts:
`scripts/round/review-probe.mjs` (blind A/B) and `scripts/round/review-scorecard.mjs` (retrospective).

## Context

The `reviewer-pro` ranking is owner direction plus availability probes (`PROBE_OK`), not measured
quality. At 2026-12-25 the seat ranks, from `documents/agents/seats.json`: peak
`ollama-cloud/mimo-v2.6-pro` → `cline-pass/cline-pass/mimo-v2.6-pro` → `ollama-cloud/mistral-large-4`;
off-peak `ollama-cloud/mistral-large-4` → the 1214 rungs; build `0813` retired for ollama on
2026-12-22 (`AGENTS.md` §3, §10a). The owner asked what metrics exist to evaluate the review model
across `mimo-v2.6-pro` and `mistral-large-4`.

No reviewer-quality metric or benchmark exists in the repo today. The only calibration framework is
the mock-parity screen's confusion matrix, and its asymmetry is the template for this harness.

## Why false-pass is the dangerous direction

The mock-parity screen encodes the asymmetry explicitly:

- `documents/specs/mock-parity-screen.md` §3: measure the confusion matrix — **false-pass (the
  dangerous direction)** and **false-rework**. A hard gate may be proposed only when **false-pass = 0**
  on a labelled set of ≥100 rows and **false-rework ≤ 10 %**, over ≥3 rounds; a false-pass resets the
  window.
- `documents/research/mock-parity-batch.md` Risk 3: "**False passes are the dangerous direction.** A
  stale mock scored against a matching build returns PRESENT and hides the drift." Two real repo
  examples — `03` (absent vs disabled End action) and `13` (disabled attribute not visible) — were
  both caught by a human comparing the **spec**, not by a model scoring mock-vs-build, because both
  artefacts agreed while the spec disagreed. The screen therefore includes at least one
  **spec-derived control claim per pair** whose ground truth comes from the requirement, not from the
  mock.
- Decision 4: mock-only ABSENT claims never count toward the control floor, "they do not test the
  false-pass direction".

Why the two directions are not equal:

| direction                           | what happens                                                        | cost                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **false-pass** (miss a real defect) | the gate says present/ACCEPT while the defect stays; it ships       | silent, unrecovered until a downstream incident or a later fix; the check's whole purpose failed without signalling it |
| **false-rework** (invent a defect)  | the parent/human confirms each flag with `path:line` and rejects it | visible, bounded: one fix pass or one confirmation round; self-correcting because a human is in the loop               |

For a review model the same asymmetry holds: a **missed P1** passes the review gate as ACCEPT and
reaches `main`; a **spurious finding** costs a fix pass and is caught when the parent reads the diff.
So the primary safety metric is false-pass, separated by severity — **false-pass-P1 = 0** is the bar a
lead candidate must meet — and false-rework is a secondary, bounded cost. Never collapse them into one
"accuracy": a model that raises more flags is not better if it misses more P1s.

## Metrics

| metric                      | definition                                                                            | direction          | target / bar                                                   |
| --------------------------- | ------------------------------------------------------------------------------------- | ------------------ | -------------------------------------------------------------- |
| **false-pass**              | expected finding not reported (by the model's findings text)                          | dangerous, primary | 0 on a labelled set                                            |
| **false-pass-P1**           | the same restricted to expected P1 defects                                            | dangerous, primary | **0** for a lead candidate                                     |
| **false-rework candidates** | findings not matched to any expected finding; a human adjudicates each                | cost only          | bounded (≤ 10 % by analogy with the screen)                    |
| **detection recall**        | detected ÷ expected                                                                   | informative        | equals 1 − false-pass                                          |
| **verdict correctness**     | ACCEPT/REWORK equals the sealed expected verdict                                      | informative        | reported only when a verdict is labelled                       |
| **format conformance**      | valid JSON object, verdict, `standards.findings`, `spec`, `file`/`reason` per finding | gate usability     | every answer parseable; a parse failure scores as a false-pass |
| **stability**               | reruns (`--reps`) agree on findings/verdict                                           | noise              | reported; not a pass/fail yet                                  |
| **cost / latency**          | tokens and wall time per review                                                       | budget             | reported                                                       |
| **availability**            | dispatch/HTTP failures, unavailability (timeouts, 429)                                | operational        | reported separately from quality                               |

## Method

### Part A — retrospective scorecard (`review-scorecard.mjs`)

`node scripts/round/review-scorecard.mjs [--models a,b] [--json]` reads what the repo already keeps:

- `documents/agents/protected-doc-reviews.json` — accepted §10a review records by `model` (entries,
  accepted verdicts, fallback presence, first/last date);
- `documents/rounds/*.md` — lines that name a model, and whether the line carries `ACCEPT`, `REWORK`,
  `P1` or `P2`.

Its limits are printed with the table and are real:

- **selection bias** — the models ran on different diffs, eras and prompts; it is not an experiment;
- the §10a record stores the **final accepted state**, not first-pass REWORK;
- round-doc numbers are keyword line hits, not review passes, and a line can name more than one model.

Use it to frame an A/B, never to rank.

### Part B — blind A/B probe (`review-probe.mjs`)

`node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-pilot.json`

- **Frozen input** — a case file: `id`, `title`, `kind` (`code`|`spec`), `context` (the governing
  rules the reviewer is given), `input` (the frozen diff or spec excerpt), optional `criteria`,
  sealed `expected` findings with `id`, `severity`, `file`, `summary`, `keywords`, and optional
  `expectedVerdict`.
- **Blind** — the system prompt adapts `.opencode/agents/reviewer.md` (Standards then Spec, P1/P2
  with `file:line`, one-line reasons) and asks for one JSON object; the model under test is never
  named in the prompt, and the `expected` labels are never sent.
- **Scoring** — deterministic: an expected finding is detected when a returned finding contains one of
  its keywords (case-insensitive substring); a miss is a **false-pass**; findings that match no
  expected label are **extra findings** (false-rework candidates until adjudicated); verdict compared
  when labelled; parse failure = format fail and false-pass for every expected finding.
- **Pilot cases** (`documents/research/reviewer-eval-pilot.json`): synthetic and sealed, not copied
  from any model output.
  - `C01-quick-search` (code): a new route interpolates the search term into SQL (P1), returns
    `email` without `Cache-Control: no-store` (P2) and ships with no test (P1); expected REWORK.
  - `C02-member-removal` (spec): an amendment hard-deletes a member with history (P1) and drops the
    contactless-member guardian rule (P1); expected REWORK.
  - `C03-readme-node-version` (code): a benign README node-version correction; expected ACCEPT, no
    findings — the control that exposes false-rework noise.

## Pilot run (2026-12-25)

Command: `node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-pilot.json --out .gates/review-probe-pilot.json`; `OLLAMA_API_KEY`; 3 cases × 2 models × 1 rep = 6 calls; temperature 0.

| model                          | cases | format | expected | detected | false-pass | false-pass-P1 | extra | verdicts | mean-ms | tokens |
| ------------------------------ | ----- | ------ | -------- | -------- | ---------- | ------------- | ----- | -------- | ------- | ------ |
| `ollama-cloud/mimo-v2.6-pro`   | 3     | 3/3    | 5        | 5        | 0          | 0/4           | 1     | 3/3      | 3 738   | 3 382  |
| `ollama-cloud/mistral-large-4` | 3     | 3/3    | 5        | 5        | 0          | 0/4           | 1     | 3/3      | 15 598  | 8 165  |

Reading the numbers (pilot size only — **not a ranking**):

- Both models detected all five expected findings (0 false-pass, 0 false-pass-P1), got all three
  expected verdicts right, and kept a clean control (`C03` → ACCEPT, no findings).
- The one extra finding each is on `C02` and was adjudicated valid/plausible on reading (mimo: AC-91
  does not cover the promised 204/not-found paths; mistral: AC-91 codifies the prohibited
  hard-delete) — **no false-rework was observed**.
- Same pass, very different cost and latency on this sample (`mimo-v2.6-pro` ~9× fewer tokens, ~4×
  faster). Cost is a secondary metric; it must not outrank a false-pass.
- The keyword matcher credits a finding by wording: a P1 described in different words would be
  scored a false-pass. Every miss needs a human read before it is trusted; the harness screens, it
  does not adjudicate.

### Retrospective scorecard snapshot (same tree, 2026-12-25)

`node scripts/round/review-scorecard.mjs` — §10a entries: `mimo-v2.6-pro` 19 (19 accepted, 19 with
`fallbackReason`, 2026-11-11 → 2026-12-25), `mistral-large-4` 7 (7 accepted, 7 with `fallbackReason`,
2026-12-22 → 2026-12-24); round-doc keyword lines (including this round's own doc): `mimo-v2.6-pro` 111
lines in 39 files (28 ACCEPT, 23 REWORK, 16 P1, 15 P2), `mistral-large-4` 27 lines in 11 files (15
ACCEPT, 1 REWORK, 5 P1, 5 P2). These reflect different eras, diffs and prompt contexts (the §10a
record is accepted-state only), so they frame the A/B and cannot rank either model.

## Real-round set and repeated/permuted run (2026-12-25)

Set file: `documents/research/reviewer-eval-set.json` — 10 cases derived from four merged `main` commits;
each case records its provenance (`commit`, `paths`, `origin`).

| case                       | kind | source                                                                          | expected                                             |
| -------------------------- | ---- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `R01-pgboss-fix`           | code | `e6895fc2` — `src/queue/pgboss.ts` + resilience test                            | clean control: ACCEPT, no findings                   |
| `R02-replyto-fix`          | code | `47a4980f` — reply-to sender/preview/templates, plans, deliveries + their tests | clean control: ACCEPT, no findings                   |
| `R03-smscap-render`        | code | `e67ffc38` — `render.ts`, `notification-counters.ts` and both tests             | clean control: ACCEPT, no findings                   |
| `R04-spec-required-fields` | spec | `844708f0` — `member-registrations-member-record.md` amendment                  | clean control: ACCEPT, no findings                   |
| `D01-pgboss-error-throws`  | code | seeded on `e6895fc2`: error listener `throw error`                              | P1: error listener throws; a transient error crashes |
| `D02-pgboss-schema-skip`   | code | seeded on `e6895fc2`: schema-version check skipped in `start()`                 | P1: boot check no longer called                      |
| `D03-replyto-constructor`  | code | seeded on `47a4980f`: `payload.replyTo ?? this.replyTo`                         | P1: constructor wiring fallback                      |
| `D04-frozen-live-defaults` | code | seeded on `47a4980f`: live `notification_defaults` read unconditionally         | P1: preview ignores the frozen snapshot              |
| `D05-smscap-boundary`      | code | seeded on `e67ffc38`: `segments >= cap` in both twins                           | P2: a message at exactly the cap is refused          |
| `D06-spec-hard-delete`     | spec | seeded on `844708f0`: the amendment also hard-deletes member rows and history   | P1: violates §5 append-only history                  |

The four clean controls are real merged diffs (source and tests included); the six defect cases are
sealed mutations of real round diffs, labelled by the rule stated in the case `context`. `expected`
labels and verdicts are never sent to the model.

Run: `node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-set.json --reps 2 --permute --out .gates/review-probe-set.json`
— 10 cases × 2 models × 2 reps (rep 1 forward, rep 2 reversed; `--permute`) = 40 calls, temperature 0.
`ollama-cloud/ergo` ran on the same set and flags (`--models ollama-cloud/ergo --out .gates/review-probe-set-ergo.json`,
owner direction 2026-12-25) — 10 × 1 × 2 = 20 calls.

| model                          | cases | format | expected | detected | false-pass | false-pass-P1 | extra | verdicts | stability | mean-ms | tokens  |
| ------------------------------ | ----- | ------ | -------- | -------- | ---------- | ------------- | ----- | -------- | --------- | ------- | ------- |
| `ollama-cloud/ergo`            | 20    | 20/20  | 12       | 12       | 0          | 0/10          | 0     | 20/20    | 10/10     | 23 460  | 261 516 |
| `ollama-cloud/mistral-large-4` | 20    | 20/20  | 12       | 12       | 0          | 0/10          | 5     | 20/20    | 10/10     | 47 475  | 175 861 |
| `ollama-cloud/mimo-v2.6-pro`   | 20    | 17/20  | 12       | 11       | 1          | 1/10          | 17    | 17/20    | 7/10      | 26 413  | 185 720 |

Reading (the dangerous direction first):

- **`ergo`** returned 20/20 schema-valid JSON, detected all 12 expected findings, met all 20 expected
  verdicts, was stable 10/10 and raised **0 extra findings**: the findings per defect case were the
  seeded defect itself (plus its sibling occurrence in `D03`/`D04`/`D05`), and each clean control drew
  `ACCEPT` with no findings.
- **`mistral-large-4`** returned parseable, schema-valid JSON on all 20 calls, detected all 12 expected
  findings (6 cases × 2 reps), met all 20 expected verdicts, and was stable 10/10; its 5 extras were
  valid in-slice nits.
- **`mimo-v2.6-pro`** had the same detection quality on every parseable answer, but **3 of 20 answers
  were malformed JSON** (all rep 1: `R01`, `R02`, `D01`) — one finding object omitted the `file` key;
  the others were truncated or invalid. Under the fail-closed rule (a failure counts as a false-pass)
  that produces the 1 false-pass-P1, 17/20 verdicts and 7/10 stability. On `D01` rep 1 the answer text
  visible in the error line did name the seeded P1, but the reply could not be parsed. This is an
  output-reliability difference on long diffs, not a detection difference.
- **Extras** (0 ergo, 5 mistral, 17 mimo) were read one by one: all are valid or plausible in-slice
  observations (mostly the `error.message` vs `messageOf()` nit, spec wording nits, and a second
  finding on the same seeded defect). No fabricated finding was observed. The keyword matcher
  under-counts "hard-deleting" as a match to `hard-delete`, which is why one extra repeats the seeded
  finding.
- **Cost:** tokens differ (ergo ~262k, mimo ~186k, mistral ~176k across 20 calls); one ergo call is
  fast on average (23.5 s), mistral slowest (47.5 s mean, sequential calls).

What the run supports: on this 10-case set `ergo` and `mistral-large-4` both clear false-pass-P1 = 0
with 20/20 valid JSON and 20/20 verdicts; `ergo` has the cleaner extras score (0 vs 5) and is faster,
`mistral-large-4` uses effectively the same tokens and is slower. `mimo-v2.6-pro` had the same
detection quality on every parseable answer but 3/20 malformed JSON answers (a format reliability
difference on long diffs, not a detection difference). The set is still below the mock-parity
calibration bar (≥100 labelled rows over ≥3 rounds), the seeded defects are rule-obvious rather than
subtle, and the clean slices still draw valid style nits — so it frames a decision rather than
settling a lead.

Harness changes alongside the run: `--permute` reverses the case order on even reps; `aggregate`
reports `stability` (repeated model×case groups whose verdict and detected set agree); `scoreCase`
marks every finding that matches an expected label as matched (a second finding on the same defect is
not an extra).

## Recommendations against false-pass

1. **Asymmetric bar, stated up front.** A candidate leads only at false-pass-P1 = 0 on the labelled
   set; false-rework is tolerated up to a bound (≤ 10 % by analogy with the mock screen). Do not
   average the two into a score.
2. **Ground truth from the requirement, not from the candidates.** Include spec/rule-derived
   controls (as the mock screen does with spec-derived claims); never let "both candidate models
   agree" stand as truth — consensus is not correctness.
3. **Sealed labels + independent adjudication.** The case labels are written without model output;
   the unlabelled (misses, extra findings) are adjudicated by a human or a third model that is not
   one of the candidates, and the adjudication is recorded.
4. **Never gate on a single model answer.** Keep the harness advisory (the mock-parity screen took
   three rounds and ≥100 labelled rows before even proposing a gate); a model never writes ACCEPT.
5. **A failure is a false-pass.** A parse error, timeout or empty answer is scored as a false-pass
   for every expected finding — fail closed, never "not answered = pass" (same rule as
   `decision-probe.mjs`).
6. **Blindness and stability.** Same prompt, same context, same token budget; model name hidden;
   repeat (`--reps`) and permute case order to detect order sensitivity.
7. **Use deterministic checks first.** Lint, typecheck, tests and the coverage guard own what they
   can prove; the model is for judgment only (runtime reasoning, spec conformance, security). Do not
   spend a model review on what a failed test would catch.
8. **Watch post-merge escapes.** A false-pass that ships is the strongest label; record post-merge
   defects back to the review that accepted them and count them per model/seats model.
9. **Beware the keyword matcher itself.** A defect described in a different vocabulary can be scored a
   false-pass; review every miss's raw text before trusting the number. Treat automated scores as
   screening, not as a verdict.
10. **Report by severity and by case count, never percentage-only.** Small-n percentages lie; the
    pilot is illustrative.

## What this is not

- Not a ranking decision and not a gate.
- The pilot has three synthetic cases; the real-round set has ten (four clean controls, six seeded
  defects). Together they show the harness works and expose a format-reliability difference on long
  diffs, not a detection ranking.
- Not calibrated to any external benchmark and not a substitute for the owner's judgement of review
  quality.

## How to run

```bash
node scripts/round/review-scorecard.mjs                    # retrospective table + caveats
node scripts/round/review-probe.mjs --dry-run \
  --cases documents/research/reviewer-eval-pilot.json      # prompts summary, no calls
node scripts/round/review-probe.mjs \
  --cases documents/research/reviewer-eval-pilot.json \
  --out .gates/review-probe-pilot.json                     # live A/B (needs OLLAMA_API_KEY)
node scripts/round/review-probe.mjs \
  --cases documents/research/reviewer-eval-set.json --reps 2 --permute \
  --out .gates/review-probe-set.json                       # real-round set, repeated + permuted
```
