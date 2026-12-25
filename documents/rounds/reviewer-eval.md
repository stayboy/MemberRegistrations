# Round - reviewer-eval

|                        |                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — owner direction 2026-12-25; harness, real-round set and skill landing on the owner's "merge"; skill §10a ACCEPT on mistral-large-4 |
| Tier                   | 1 — tooling and research note, no product behaviour                                                                                           |
| Mode                   | `attended` (owner answered the harness question directly, 2026-12-25)                                                                         |
| Base                   | `4a14a549` (round start; landing PR base `c495e0e2`)                                                                                          |
| Review rounds          | 0                                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                                             |
| Spec                   | `documents/research/reviewer-eval.md` (research note; no product spec changes)                                                                |
| Workers                | `single`                                                                                                                                      |
| Implementer            | `parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (harness, tests, research note)`                                                       |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                             |

Worktree: `C:\Users\skwar\AppData\Local\Temp\opencode\wt-reviewer-eval-main`; branch:
`chore/reviewer-eval-main` (no second worktree holds this branch).

## Seats

| Seat         | Picked (local) | Window   | Class | Candidate probed                                             | Basis                                                                                                  |
| ------------ | -------------- | -------- | ----- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| implementer  | 2026-12-25     | off-peak | —     | `cline-pass/cline-pass/deepseek-v4.1-flash-1214`             | Session model; the owner directed the harness build directly ("Take option 1"), no worker dispatch     |
| probe models | 2026-12-25     | —        | —     | `ollama-cloud/mimo-v2.6-pro`, `ollama-cloud/mistral-large-4` | The two `reviewer-pro` lead candidates the owner asked to evaluate; `OLLAMA_API_KEY` endpoint answered |

## Plan

The owner asked whether there are metrics to evaluate the review model across `mimo-v2.6-pro` and
`mistral-large-4` (2026-12-25) and chose the harness build (option 1). This round adds an advisory
tooling harness; it changes no product behaviour and no seat ranking.

1. Add `scripts/round/review-scorecard.mjs` — retrospective signal from records the repo already
   keeps (`documents/agents/protected-doc-reviews.json`, `documents/rounds/*.md`), with its
   selection-bias caveats printed beside the table.
2. Add `scripts/round/review-probe.mjs` — blind A/B harness over frozen cases with sealed labels:
   same system prompt adapted from `.opencode/agents/reviewer.md`, model name hidden, deterministic
   keyword scoring, false-pass separated from extra findings, parse failure scored as a false-pass.
3. Add `documents/research/reviewer-eval.md` — the method, the metrics, why false-pass is the
   dangerous direction (from `documents/specs/mock-parity-screen.md` §3 and
   `documents/research/mock-parity-batch.md` Risk 3), recommendations against it, and the pilot
   results; plus `documents/research/reviewer-eval-pilot.json` with three synthetic sealed cases
   (two seeded defects, one benign control).
4. Add `tests/meta/review-probe.test.ts` covering extraction, format validation, scoring, aggregation
   and the scorecard parsers.
5. Run the harness on the pilot (3 cases × 2 models) and record the result; run the docs gate
   profile.
6. Follow-up for weight (owner: "go to that next step"): build the real-round set
   `documents/research/reviewer-eval-set.json` (4 clean merged-diff controls + 6 seeded mutations of
   real round diffs, provenance per case), extend `review-probe.mjs` with `--permute` and stability
   (and count every finding matching an expected label, not only the first), and run 2 reps × 2
   models × 10 cases with permutation.
7. Skill (owner: "prepare skill"): add the protected skill `.opencode/skills/reviewer-eval/SKILL.md`
   describing how to invoke the harness for future reviewer-model comparisons, review it under §10a
   on `mistral-large-4` and record its exact hash in `protected-doc-reviews.json`.

Acceptance criteria:

1. `review-scorecard.mjs` prints per-model counts from the two sources with caveats, and `--json`
   returns the same data.
2. `review-probe.mjs` builds the prompt without the expected labels, scores a detected finding, a
   false-pass (including P1), extra findings and verdicts, aggregates per model and never prints
   `OLLAMA_API_KEY`.
3. `tests/meta/review-probe.test.ts` passes in the root meta suite (`npm run test -- tests/meta`… or
   `npx vitest run tests/meta/review-probe.test.ts`).
4. The research note records the false-pass rationale, metric definitions, recommendations and the
   pilot run table (with its small-n limits).
5. `node scripts/verify.mjs docs` passes and the doc passes `node scripts/check-round.mjs --files
documents/rounds/reviewer-eval.md`; `prettier --check` passes.
6. The real-round set builds without a labelling gap (the commit's tests are in each clean control),
   `--reps 2 --permute` runs on it and the note records the result and its limits.
7. The `reviewer-eval` skill exists under `.opencode/skills/`, is reviewed under §10a (ACCEPT) and its
   protected-doc record entry carries the exact hash.

## Verification

| Gate         | Command                                                                                                                                                                       | Result                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| docs profile | `node scripts/verify.mjs docs`                                                                                                                                                | PASS 4/4 — signature below                                                                                                                                                                                             |
| round doc    | `node scripts/check-round.mjs --files documents/rounds/reviewer-eval.md`                                                                                                      | `check-round: ok (1 round doc)`                                                                                                                                                                                        |
| meta test    | `npx vitest run tests/meta/review-probe.test.ts`                                                                                                                              | 17/17 passed                                                                                                                                                                                                           |
| lint         | `npm run lint`                                                                                                                                                                | exit 0                                                                                                                                                                                                                 |
| typecheck    | `npm run typecheck`                                                                                                                                                           | exit 0                                                                                                                                                                                                                 |
| scorecard    | `node scripts/round/review-scorecard.mjs`                                                                                                                                     | passes; table in the research note                                                                                                                                                                                     |
| pilot probe  | `node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-pilot.json --out .gates/review-probe-pilot.json`                                                | 2 models × 3 cases, 0 false-pass, 0/4 false-pass-P1 on both; table in the research note                                                                                                                                |
| real-round   | `node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-set.json --reps 2 --permute --out .gates/review-probe-set.json`                                 | mistral 20/20 format, 0 false-pass-P1, 20/20 verdicts, 10/10 stability; mimo 17/20 format (3 malformed JSON on rep 1), 1/10 false-pass-P1 from one of them, 17/20 verdicts, 7/10 stability; table in the research note |
| ergo probe   | `node scripts/round/review-probe.mjs --cases documents/research/reviewer-eval-set.json --reps 2 --permute --models ollama-cloud/ergo --out .gates/review-probe-set-ergo.json` | ergo 20/20 format, 12/12 detected, 0 false-pass-P1, 0 extras, 20/20 verdicts, 10/10 stability; table in the research note                                                                                              |
| skill §10a   | `reviewer` subagent on `.opencode/skills/reviewer-eval/SKILL.md` (`ollama-cloud/mistral-large-4`)                                                                             | ACCEPT after two P2 wording fixes; sha256 `8c29dcd1…` recorded in `protected-doc-reviews.json`; 37/37 meta tests passed                                                                                                |

Gate-run signature:

gate-run 2026-12-25T22:06:26.319Z profile=docs steps=4/4 lines=4 bytes=742

## Git writes

| Brief | Actor                   | Verb   | Variant                                                                                | Reason                                                                                                                                                                                                                                    |
| ----- | ----------------------- | ------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent`                | branch | -                                                                                      | cut `chore/reviewer-eval` from `main` (`4a14a549`) in its own worktree                                                                                                                                                                    |
| 2     | `git-executor rung 2`   | commit | `ollama-cloud/mimo-v2.6-flash`                                                         | this round doc, the harness scripts, the pilot cases, the research note and the tests, in one commit (owner "commit", 2026-12-25); fallbackReason: rung 1 (`opencode/deepseek-v4.1-flash-free`) hit the free usage limit before any write |
| 3     | `parent`                | branch | -                                                                                      | cut `chore/reviewer-eval-main` from `origin/main` (`c495e0e2`) in its own worktree for the landing PR                                                                                                                                     |
| 4     | `git-executor rung 1/2` | merge  | `opencode/deepseek-v4.1-flash-free` (rung 1) → `ollama-cloud/mimo-v2.6-flash` (rung 2) | owner "merge": commit the reviewer-eval files, push, open the PR, wait `verify`/`ui`/`ui-e2e`, squash merge, delete branch (`checks: chain`)                                                                                              |

`git-seat-budget` spend: 4 briefs = `1 branch + 1 commit + 1 branch + 1 merge chain`; both branches were
cut by the parent in the worktree.

## Acceptance

Tier 1 — the harness, real-round set, probe changes, research note and the `reviewer-eval` skill
(§10a ACCEPT, hash recorded) land together on the owner's "merge" (2026-12-25). The ranking change that
used the results landed separately as `c495e0e2` (PR #398). No product behaviour changes.

## Mock sign-off

n/a — no user-visible surface (tooling and research note only).

## Mock parity

n/a — no mock.

## Deviations

- The owner answered the design question directly ("Take option 1"); no `grill-flash` seat ran. The
  design choices (case format, keyword scoring, false-pass-P1 as primary) are recorded in
  `documents/research/reviewer-eval.md` rather than a seat-run grill.
- The commit brief was dispatched to git-executor rung 1 first; rung 1 returned
  `FALLBACK: free-usage-limit` before any write (no staged files, no commit), so the brief re-ran on
  rung 2 (`ollama-cloud/mimo-v2.6-flash`). The branch was cut by the parent in the worktree.
- The pilot case file is synthetic (seeded defects and one benign control), not a labelled set from
  history; it proves the harness and is not a ranking.
- The real-round set went through three full runs before the final one: the first omitted the clean
  commits' test files (so both models correctly flagged "no test" on a clean control), the second
  fixed `R03`/`D05` and the multi-finding matcher but not `R01`/`R02`/`D01`–`D04`; the third added
  the remaining commits' test files and is the run recorded in the note. The two superseded runs are
  not cited as results.
- The follow-up files (`reviewer-eval-set.json`, probe changes, note and round-doc edits after commit
  `982a57c`) are uncommitted on `chore/reviewer-eval`; the owner's commit verb has not been given for
  this increment.
- `ollama-cloud/ergo` was added to the same set at the owner's direction 2026-12-25 ("Do this
  comparison metric with ergo on ollama"); it ran on the same cases and flags
  (`--reps 2 --permute --models ollama-cloud/ergo`) in a separate 20-call invocation after the
  result was reported.
- The `reviewer-eval` skill was prepared at the owner's direction ("prepare skill") after the harness
  round; reviewed under §10a on `mistral-large-4` (ACCEPT after two P2 wording fixes) with its hash
  recorded in `protected-doc-reviews.json`; it must land in the same commit as that record entry.
