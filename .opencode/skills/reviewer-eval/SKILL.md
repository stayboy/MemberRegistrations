---
name: reviewer-eval
description: Use when comparing reviewer / reviewer-pro model candidates on frozen changes with a blind A/B and sealed labels - builds or extends the case set, runs review-probe, reads the false-pass-first table and records the result. Triggers: "evaluate review models", "compare reviewer models", "reviewer A/B", "which reviewer lead", "re-run the reviewer eval", "review-probe".
---

# Reviewer-model evaluation - procedure

An advisory, blind A/B harness over frozen review cases. It produces evidence for an owner's seat
decision; it is **not** a gate and never changes a seat ranking by itself. The rationale, metric
definitions and the false-pass asymmetry live in `documents/research/reviewer-eval.md` - read that
first; this skill runs the procedure and never restates the definitions.

## Files

| Path                                          | Role                                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `scripts/round/review-probe.mjs`              | the blind A/B runner (`--help` lists the flags and the case schema)                                   |
| `documents/research/reviewer-eval-set.json`   | real-round labelled set: 4 clean merged-diff controls + 6 seeded defects, provenance per case         |
| `documents/research/reviewer-eval-pilot.json` | the small synthetic pilot: 2 seeded defects + 1 benign control                                        |
| `documents/research/reviewer-eval.md`         | method, metrics, false-pass rationale and the recorded runs                                           |
| `scripts/round/review-scorecard.mjs`          | retrospective counts from `protected-doc-reviews.json` and round docs (selection-biased; frames only) |

## When to run it

- a `reviewer-pro` candidate changes (new model or build) or the seat ranking is challenged;
- before proposing a ranking change in `AGENTS.md` section 10a and `documents/agents/seats.json`;
- not for a single review's verdict - the normal review gate owns that.

## Procedure

1. **State the question and the candidates.** Candidate ids live in `documents/agents/seats.json`
   (display ids are `ollama-cloud/<wire-id>`; the harness strips the `ollama-cloud/` prefix for the
   Ollama wire id). Compare only the models the question names; do not add a rung because it is
   convenient.
2. **Build or extend the case set** (`documents/research/reviewer-eval-set.json`). The schema is in the
   header of `scripts/round/review-probe.mjs`: `id`, `title`, `kind` (`code` | `spec`), `context` (the
   governing rules the reviewer is given), `input` (the frozen diff or spec excerpt), optional
   `criteria`, sealed `expected` (`severity`, `keywords`, `summary`) and `expectedVerdict`. The set
   file's `$comment` adds `provenance` (`commit`, `paths`, `origin`) per case; the probe does not read
   it.
   - **Clean controls** are real merged diffs taken whole with their commit's tests:
     `git show --format= <commit> -- <paths>`. Never omit the commit's tests - a slice without them
     correctly draws a "no test" finding and the verdict ceases to be ACCEPT.
   - **Defect cases** are sealed mutations of those real diffs; the defect is the rule stated in
     `context`, and `expected.keywords` lists every plausible phrasing (`hard-delete` alone misses
     `hard-deleting`).
   - Include at least one benign control; record source commit and paths in `provenance`.
   - `expected` is never sent to the model (`buildMessages` ignores it). Keep the sealed file sealed:
     do not paste its labels into chat or a round doc.
3. **Dry-run, then run.** `OLLAMA_API_KEY` comes from the environment and is never printed.

   ```bash
   node scripts/round/review-probe.mjs --dry-run \
     --cases documents/research/reviewer-eval-set.json

   node scripts/round/review-probe.mjs \
     --cases documents/research/reviewer-eval-set.json \
     --models ollama-cloud/mistral-large-4,ollama-cloud/mimo-v2.6-pro,ollama-cloud/ergo \
     --reps 2 --permute \
     --out .gates/review-probe-<slug>.json
   ```

   Use `--reps 2 --permute` for any comparison meant to be cited: rep 1 runs forward, rep 2 reversed,
   and the `stability` column comes from that. Keep the same system prompt (adapted from
   `.opencode/agents/reviewer.md`), the same temperature (0) and the same flags for every model in one
   run. Never retry or substitute a model inside a probe.

4. **Read the table, dangerous direction first.**
   - **false-pass-P1** (the dangerous direction; target 0): expected P1 evidence the model missed.
   - **false-pass**: any expected finding missed. A parse failure, timeout or empty answer fails
     closed and scores as a false-pass for every expected finding - never "not answered = pass".
   - **format**: parseable, shape-valid JSON answers out of calls (a `verdict`, `standards.findings`,
     `spec`, each finding with severity and reason).
   - **extra**: findings matching no expected label. Read every one and adjudicate: nits and a second
     phrasing of the seeded defect are not false-rework; an invented finding is. Never average
     false-pass and extra into one score.
   - **verdicts** against `expectedVerdict`; **stability** (repeated caseId+model groups whose verdict
     and detected set agree); **mean-ms** and **tokens** are secondary.
   - **Keyword caveat:** the matcher credits wording; a real defect described differently scores a
     false-pass. Read every miss's visible text before trusting the number.
5. **Record.** Put the table (models, flags, case set) and its limits in the round doc and in
   `documents/research/reviewer-eval.md`. A seat-ranking change is a separate protected-doc change:
   `AGENTS.md` sections 3 and 10a plus `documents/agents/orchestrator-policy.md` edited, reviewed
   under section 10a, hashes re-pinned in `documents/agents/protected-doc-reviews.json` in the same
   commit (the `reviewer-mistral-first` round doc is the precedent). This skill never edits those
   files or a seat ranking.
6. **Optional retrospective:** `node scripts/round/review-scorecard.mjs [--models a,b] [--json]` counts
   section 10a entries and round-doc keyword lines per model. It is selection-biased (different diffs,
   eras and prompts; the record stores the accepted state only) - use it to frame the A/B, never to
   rank.

## Limits and calibration

- The current set is 10 cases (4 controls, 6 seeded defects) x 2 reps: **below** the mock-parity
  calibration bar (`documents/specs/mock-parity-screen.md` section 3: >=100 labelled rows over >=3
  rounds, false-pass 0, false-rework <=10%). This harness stays **advisory** until such a labelled set
  exists; no gate may call a model.
- Seeded defects are rule-obvious: a ceiling result (both models 0 false-pass-P1) means the set does
  not separate them, not that they are equal. Say so in the record.
- A model never writes `ACCEPT`, and agreement between candidates is not truth: ground truth is the
  rule stated in `context`, never the candidates' answers.
- The only way to improve the harness is a new labelled set or a new probe run; seat policy changes
  need their own round and review.

## Pitfalls

| Pitfall                                                 | Symptom                                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Clean control sliced without its commit's tests         | both models correctly return REWORK for "no test"                                                 |
| Emitting the labels into the prompt                     | scores hit ceiling for the wrong reason; keep `expected` out (dry run prints a summary, no calls) |
| One model retried or substituted after a parse failure  | the comparison stops being blind and symmetric; record the failure as fail-closed                 |
| Comparing models across different case sets             | token and false-pass numbers are not comparable; rerun both on the same set                       |
| Reading extras as false-rework by count                 | a second finding on the same defect is a valid duplicate; adjudicate every extra                  |
| Treating section 10a or scorecard counts as a benchmark | selection bias; they frame the A/B only                                                           |
| Asking the harness to change the ranking                | it cannot; the owner directs and the protected-doc route lands it                                 |
