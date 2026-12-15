# Round - mock-verify-workflow

|                        |                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                   |
| Tier                   | 0                                                                                      |
| Mode                   | `attended`                                                                             |
| Base                   | `799d0e4`                                                                              |
| Review rounds          | 0                                                                                      |
| Gate runs in parent    | 0                                                                                      |
| Spec                   | `AGENTS.md` (process work; mock verification workflow)                                 |
| Workers                | `single`                                                                               |
| Implementer            | `worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (Tier 0 worker and guard test)` |
| Verbs this round needs | `branch, commit` (owner "yes" to opening the docs round, 2026-12-15; no wire gate)     |

Worktree: `C:\Users\skwar\.local\share\opencode\worktree\bf3bc8\notifications-plans`. Branch:
`docs/mock-verify-workflow` off `799d0e4`. `git-seat-budget:` default 12 briefs.

Record the mock verification workflow added by PR #347 (`capture-verify.spec.ts` + `playwright.verify.config.ts`)
in the governing documents, correct the stale "no pixel gate yet" text in the baseline README, make that README
an agent guide for the shoot → compare → commit → verify sequence, and add `ui/e2e/baseline/README.md` to the
protected document set (owner instruction, 2026-12-15).

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                           |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------- |
| worker-flash     | `2026-12-15`   | in     | `worker-flash`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | peak rung 1; guard test edit and Tier 0 worker-model review                     |
| protected-writer | `2026-12-15`   | in     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | single rung, unclocked, no fallback; writes the protected docs                  |
| reviewer-pro     | `2026-12-15`   | in     | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | protected-text review is 0813 only at peak and off-peak (AGENTS.md section 10a) |

## Plan

Files: `ui/e2e/baseline/README.md`, `.opencode/skills/mock-build/SKILL.md`, `documents/rounds/README.md`,
`AGENTS.md`, `documents/agents/orchestrator-policy.md`, `tests/meta/protected-doc-review.test.ts`,
`documents/agents/protected-doc-reviews.json`.

1. Draft the exact text for the five documentation files: `ui/e2e/baseline/README.md` (agent guide + stale
   sentence corrected), `.opencode/skills/mock-build/SKILL.md` (step 12 names the verify gate),
   `documents/rounds/README.md` (Mock sign-off paragraph names the verify twin), `AGENTS.md` (section 10a
   protected list) and `documents/agents/orchestrator-policy.md` (Protected documents paragraph).
2. Dispatch `protected-writer` for those five writes; verify exact bytes.
3. Dispatch `reviewer-pro` 0813 for the exact-text protected review with the gap pass over the amended documents;
   record findings and dispositions.
4. Update `tests/meta/protected-doc-review.test.ts` (`REPO_PROTECTED` + entry-point check) via `worker-flash`.
5. Add the `documents/agents/protected-doc-reviews.json` entries (parent, after review) with normalized hashes.
6. Dispatch the Tier 0 worker-model review on the final change; run meta suites (`protected-doc-review`,
   `mock-claims`, `mock-record`, `mock-shell-check`, `seat-model`) and `npm run verify:fast`; record results.

## Verification

| Gate                 | Command                                                                                                                                                                                  | Result  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| meta suites          | `npx vitest run tests/meta/protected-doc-review.test.ts tests/meta/mock-claims.test.ts tests/meta/mock-record.test.ts tests/meta/mock-shell-check.test.ts tests/meta/seat-model.test.ts` | pending |
| fast gate            | `npm run verify:fast`                                                                                                                                                                    | pending |
| protected review     | `reviewer-pro` `0813` exact-text review + gap pass on the amended protected docs                                                                                                         | pending |
| tier 0 worker review | separate `worker-flash` session on the final change                                                                                                                                      | pending |

gate-run 2026-12-15T13:25:44.354Z profile=precommit steps=0/4 lines=5 bytes=518

## Git writes

| Brief | Actor                 | Verb   | Variant                     | Reason     |
| ----- | --------------------- | ------ | --------------------------- | ---------- |
| 1     | `git-executor rung 1` | branch | `docs/mock-verify-workflow` | round open |
| 2     | `git-executor rung 1` | commit | `round doc`                 | round open |

## Mock sign-off

n/a — documentation only; no user-visible surface.

## Mock parity

n/a — no mock.

## Acceptance

Pending.
