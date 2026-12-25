# Round - reviewer-mistral-first

|                        |                                                                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — owner direction 2026-12-25; §10a review ACCEPT on mistral-large-4 (one P2 fixed); merging on the owner's "stage that and merge that only"                            |
| Tier                   | 1 — reviewer-pro ranking only, no product behaviour                                                                                                                             |
| Mode                   | `attended` (owner gave the direction directly, 2026-12-25)                                                                                                                      |
| Base                   | `bdeefe47`                                                                                                                                                                      |
| Review rounds          | 1                                                                                                                                                                               |
| Gate runs in parent    | 1                                                                                                                                                                               |
| Spec                   | `AGENTS.md` sections 3 and 10a; `documents/agents/orchestrator-policy.md` — governance text; evidence: the 2026-12-25 blind real-round A/B (the unmerged `reviewer-eval` round) |
| Workers                | `single`                                                                                                                                                                        |
| Implementer            | `parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (policy, seats, round doc)`                                                                                              |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                               |

## Seats

| Seat     | Picked (local) | Window   | Class          | Candidate probed               | Basis                                                                                                              |
| -------- | -------------- | -------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| reviewer | 2026-12-25     | off-peak | `reviewer-pro` | `ollama-cloud/mistral-large-4` | Owner direction 2026-12-25; the amended lead reviews its own promotion (precedent: the 2026-12-22 0813 retirement) |

## Plan

Owner direction (2026-12-25), on the blind real-round A/B results (the 2026-12-25 `reviewer-eval`
round run, unmerged):
**`reviewer-pro` keeps `ollama-cloud/mistral-large-4` as its first rung in both peak and off-peak** — it
led off-peak since 2026-12-22 and now leads peak too (`mimo-v2.6-pro` was the 2026-12-21 peak lead).

1. `documents/agents/seats.json`: `reviewer-pro.peak` becomes `ollama-cloud/mistral-large-4`,
   `ollama-cloud/mimo-v2.6-pro`, `cline-pass/cline-pass/mimo-v2.6-pro`; off-peak unchanged; the
   `reviewer-pro` note records the 2026-12-25 direction and the A/B evidence.
2. `AGENTS.md` sections 3 and 10a: the ranking text leads `mistral-large-4` in both windows; the
   now-moot "leading rung other than `mistral-large-4` parks" sentence is replaced by the general
   disabled-rung rule; peak's following rungs and off-peak's 1214 rungs unchanged.
3. `documents/agents/orchestrator-policy.md`: the Seats paragraph, the Reviewer table row and the
   reviewer paragraph say the class leads `mistral-large-4` in both periods; the window orders the
   rungs behind it.
4. `documents/agents/protected-doc-reviews.json`: `fallback.model` follows the new peak lead
   (`mistral-large-4`), and the two amended protected documents get fresh §10a review entries with the
   exact reviewed hashes after the review returns ACCEPT.

Acceptance criteria:

1. `reviewer-pro.peak[0]` and `reviewer-pro.offPeak[0]` are both `ollama-cloud/mistral-large-4` in
   `documents/agents/seats.json`.
2. `AGENTS.md` section 3, section 10a and `documents/agents/orchestrator-policy.md` describe the same
   ranking; no stale sentence says peak leads the mimo chain.
3. The §10a review on `mistral-large-4` (the amended lead) returns ACCEPT on the exact bytes; both
   hashes are re-pinned in `protected-doc-reviews.json`.
4. `tests/meta/protected-doc-review.test.ts`, `seat-model.test.ts`, `seat-rule-agreement.test.ts` and
   the docs gate pass.

## Verification

| Gate         | Command                                                                                                                       | Result                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| docs profile | `node scripts/verify.mjs docs`                                                                                                | PASS 4/4 — signature below                                                                                                     |
| round doc    | `node scripts/check-round.mjs --files documents/rounds/reviewer-mistral-first.md`                                             | `check-round: ok (1 round doc)`                                                                                                |
| meta tests   | `npx vitest run tests/meta/protected-doc-review.test.ts tests/meta/seat-model.test.ts tests/meta/seat-rule-agreement.test.ts` | 20/20 passed (3 files)                                                                                                         |
| §10a review  | `reviewer` subagent on the amended bytes (`ollama-cloud/mistral-large-4`)                                                     | ACCEPT; P2 on `seats.json` `$comment` fixed; AGENTS.md sha256 `4a461749…`, orchestrator-policy.md sha256 `6833528a…` re-pinned |

Gate-run signature:

gate-run 2026-12-25T21:14:57.580Z profile=docs steps=4/4 lines=4 bytes=736

## Acceptance

ACCEPTED (Tier 1) — owner direction 2026-12-25; §10a reviewer-pro review ACCEPT with one P2
(`seats.json` `$comment` stale 0813 sentence) fixed; `reviewer-pro.peak[0]` and `offPeak[0]` are both
`ollama-cloud/mistral-large-4`; hashes re-pinned in `protected-doc-reviews.json`; 20/20 meta tests and
the docs gate pass. Merging on the owner's "stage that and merge that only" (2026-12-25).

## Git writes

| Brief | Actor                   | Verb   | Variant                                                                                | Reason                                                                                                                                                               |
| ----- | ----------------------- | ------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent`                | branch | -                                                                                      | cut `chore/reviewer-mistral-first` from `origin/main` `bdeefe47` in its own worktree                                                                                 |
| 2     | `git-executor rung 1/2` | merge  | `opencode/deepseek-v4.1-flash-free` (rung 1) → `ollama-cloud/mimo-v2.6-flash` (rung 2) | owner "stage that and merge that only": commit the five ranking files, push, open the PR, wait `verify`/`ui`/`ui-e2e`, squash merge, delete branch (`checks: chain`) |

`git-seat-budget: 2` = `1 branch + 1 merge` (the merge brief carries the commit, push, PR and merge
chain per the merge-policy glossary).

## Mock sign-off

n/a — no user-visible surface (governance text and seat mapping only).

## Mock parity

n/a — no mock.

## Deviations

- The `protected-writer` seat is not dispatchable in this harness, so the parent applied the protected
  edits; the §10a reviewer-pro review of the exact bytes is the control and its record carries the
  amended hashes.
- This round is a fresh branch `chore/reviewer-mistral-first` from `origin/main` (`bdeefe47`); the
  `reviewer-eval` harness changes stay uncommitted on the old `chore/reviewer-eval` worktree and are
  not part of this merge.
- The reviewer seat's shell was permission-denied, so it reviewed the exact working-tree text without
  `git diff`; the parent verified the diff. Its one P2 (`seats.json` `$comment` stale 0813 sentence) was
  fixed after the review without changing the protected bytes, so the recorded hashes stand.
- `documents/research/reviewer-eval.md` is not on `main`; the seats note and this round doc name the
  unmerged `reviewer-eval` round as the evidence instead of linking the missing file.
