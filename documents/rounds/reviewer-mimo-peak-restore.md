# Round - reviewer-mimo-peak-restore

|                        |                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — owner direction 2026-12-21; protected amendment reviewed ACCEPT on the mimo peak seat                                                              |
| Tier                   | 1 — review-seat ranking and worker model only, no product behaviour                                                                                           |
| Mode                   | `attended` (owner gave the direction directly, 2026-12-21)                                                                                                    |
| Base                   | `4cbb753`                                                                                                                                                     |
| Review rounds          | 1                                                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                                                             |
| Spec                   | `AGENTS.md` sections 3, 10a and 17; `documents/agents/orchestrator-policy.md` — governance text                                                               |
| Workers                | `single`                                                                                                                                                      |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected text); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (seats, round doc, integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                             |

## Plan

Owner direction (2026-12-21), superseding the 2026-12-17 ranking where it says otherwise:

1. **Reviewer, peak.** `reviewer-pro` peak restores the mimo chain: `ollama-cloud/mimo-v2.6-pro`,
   then `cline-pass/cline-pass/mimo-v2.6-pro`, then `ollama-cloud/deepseek-v4-pro:0813`. Off-peak
   rank is unchanged (free opencode 1214, paid 1214, `0813`). Owner answers: "Peak mimo chain;
   off-peak unchanged (Recommended)".
2. **Worker, both windows.** On the 1214 build with the free serving first and minimax flash kept as
   fallback in both windows: peak `opencode/deepseek-v4.1-flash-free` →
   `cline-pass/cline-pass/deepseek-v4.1-flash-1214` → `ollama-cloud/minimax-m3.1-flash`; off-peak
   the same minus `ollama-cloud/deepseek-v4.1-flash:1214` in place of the cline-pass serving. Owner
   answers: "take 1, with free (1214) first" and "keep minimax flash fallback for worker in peak
   and offpeak".

`AGENTS.md` (§3 Tier 2, §10a reviewer ranking, §17 Worker seat) and
`documents/agents/orchestrator-policy.md` (window paragraph and Worker table row) carry the old
ranking and are protected: amended through the `protected-writer` seat, reviewed under §10a and
re-pinned in `documents/agents/protected-doc-reviews.json` in this same commit.
`documents/agents/seats.json` mirrors both rankings and its notes; its `reviewer-pro` fallback entry
in the record follows the new peak lead (`mimo-v2.6-pro`) as the test requires.

## Verification

Base (branch cut, 2026-12-21):

gate-run 2026-12-21T15:34:07.804Z profile=fast steps=3/4 lines=25 bytes=1914

That run lost `tests/db/announce-once-migration.test.ts > 0044 ... announce-once index` to the
known 15 s timeout under load (1 failed / 1938 passed); isolated re-run: 1 file, 4/4 passed
(2026-12-21).

Second full run (post-commit): gate-run 2026-12-21T15:43:05.994Z profile=fast steps=3/4 — two 15 s
load timeouts (`notification-plan-opening` 1, `event-audiences-migration` 1; 1937 passed / 2 failed);
isolated re-run of both files: 2 files, 33/33 passed (2026-12-21). Guard tests (`protected-doc-review`,
`seat-model`, `seat-rule-agreement`): 20/20 passed. Pre-commit on the policy commit: gate-run
2026-12-21T15:39:11.547Z profile=precommit steps=4/4. This is the round's second full-suite timeout
event; both failing files pass isolated, no third full run attempted.

## Acceptance

**ACCEPTED.** Section 10a review on ollama-cloud/mimo-v2.6-pro (peak seat): REWORK (3 findings: stale peak parenthetical in §10a, off-peak code-reviewer fall-through, stale worker-window sentence in the policy paragraph) then **ACCEPT** on the fixed bytes. The §10a record entries for AGENTS.md and documents/agents/orchestrator-policy.md are re-pinned in this commit with the amended text. Owner direction 2026-12-21: reviewer-pro peak mimo chain, off-peak unchanged; worker-flash 1214 free first, minimax flash fallback both windows.

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                                         |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| protected-writer | 2026-12-21     | peak   | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Peak provider order; ollama weekly limit exhausted                                            |
| reviewer         | 2026-12-21     | peak   | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro`                     | Owner direction 2026-12-21: peak reviewer is mimo pro, away from 1214; reviews this amendment |

## Deviations

- Opened directly on the owner's direction "take 2. keep minimax flash fallback for worker in peak and offpeak" (2026-12-21).
