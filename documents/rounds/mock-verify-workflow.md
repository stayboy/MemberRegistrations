# Round - mock-verify-workflow

|                        |                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                 |
| Tier                   | 0                                                                                      |
| Mode                   | `attended`                                                                             |
| Base                   | `799d0e4`                                                                              |
| Review rounds          | 1 (0813 protected-text review; plus the Tier 0 worker-model review)                    |
| Gate runs in parent    | 2 (meta suites; `verify:fast`)                                                         |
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

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                                                              |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| worker-flash     | `2026-12-15`   | in     | `worker-flash`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | peak rung 1; guard test edit; separate session for the Tier 0 worker-model review (ACCEPT)                         |
| protected-writer | `2026-12-15`   | in     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | single rung, unclocked, no fallback; wrote the five protected docs (exact bytes parent-verified against the draft) |
| reviewer-pro     | `2026-12-15`   | in     | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | protected-text review is 0813 only at peak and off-peak (AGENTS.md section 10a); exact-text ACCEPT + gap pass      |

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

| Gate                 | Command                                                                                                                                                                                  | Result                                                                                                                                                                        |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| meta suites          | `npx vitest run tests/meta/protected-doc-review.test.ts tests/meta/mock-claims.test.ts tests/meta/mock-record.test.ts tests/meta/mock-shell-check.test.ts tests/meta/seat-model.test.ts` | pass — 5 files, 111 tests                                                                                                                                                     |
| fast gate            | `npm run verify:fast`                                                                                                                                                                    | pass — 4/4 (format, lint, typecheck, test)                                                                                                                                    |
| protected review     | `reviewer-pro` `0813` exact-text review + gap pass on the amended protected docs                                                                                                         | ACCEPT — all five normalized hashes recomputed and matched the claimed bytes; guard/policy/AGENTS agreement verified; four gap proposals recorded, owner-pending, not applied |
| tier 0 worker review | separate `worker-flash` session on the final change                                                                                                                                      | ACCEPT — six P3 findings, all answered in `## Review`; no rework required                                                                                                     |

gate-run 2026-12-15T13:41:00.907Z profile=fast steps=4/4 lines=4 bytes=728

## Review

**0813 protected-text review (ACCEPT).** The seat read the exact working-tree bytes of the five amended
protected documents, recomputed all five normalized sha256 values against the claimed hashes, confirmed the
protected-set membership moves together across `AGENTS.md` section 10a, `documents/agents/orchestrator-policy.md`
and the guard's `REPO_PROTECTED` + entry-point assertion, verified the README's facts (eleven `test()` cases in
`capture-verify.spec.ts`, `MAX_DIFF_PIXELS = 0`, `testIgnore: '**/capture*.spec.ts'`, `snapshotPathTemplate` into
`e2e/baseline/`), and confirmed the rejected over-claims are absent. Raw findings: none blocking; one nit — the
README procedure step 4, SKILL step 12 and rounds README sign-off paragraph agree and all point at the README as
procedure owner. Gap pass (proposals, **owner-pending**, not auto-accepted, not applied):

1. Hard-coded "eleven" will drift; keep the count only in the dated calibration sentence and phrase elsewhere as
   the screens `capture-verify.spec.ts` names. Cost: low — one phrasing edit, no mechanism.
2. "Plans and event-detail" mis-describes the eleven (the deliveries capture is neither). Cost: trivial.
3. State that the verify case mirrors the capture case's exact route, viewport and settled interactions. Cost: low
   — one sentence.
4. Require a round that re-shoots a covered baseline to record the verify-gate result, mirroring gate-run
   discipline. Cost: moderate — round-doc field or `check-round` assertion; the one finding with a new rule.

**Tier 0 worker-model review (ACCEPT, cline-pass/cline-pass/deepseek-v4.1-flash-1017, separate session).** All
five hashes matched, the trio and guard agree, the record grew 26 → 31 with 0813 first-choice entries, and the
stale "no pixel gate yet" text is gone from the governing docs. Findings and answers:

- **F1 (P3) — README step 1 `--grep` scoping does not work as written from the repo root** (`npm run ui:capture`
  wraps `npm --prefix ui run capture`). Non-blocking: unscoped `npm run ui:capture` is the primary instruction.
  Disposition: recorded as owner-pending gap **5** in this doc and the record reasons, not applied because the
  README is protected. The working form is `npm --prefix ui run capture -- --grep "<case>"` or run from `ui/`.
- **F2 (P3) — "plans and event-detail" wording undercounts the category set.** No action; already gap 2 above,
  owner-pending.
- **F3 (P3) — the record's `policy` prose named a retired peak seat.** Fixed: the record's `policy` string now
  reads 0813 at peak and off-peak (owner, 2026-12-15; the peak seat serves code reviews only; earlier windows in
  `previousWindowSeats`). Not a protected document, so no hash changes.
- **F4 (P3) — "zero tolerance" sits beside `maxDiffPixels: 0` while Playwright's per-pixel `threshold` stays at
  its default 0.2.** Accepted as written; the text names the calibrated knob beside the phrase. Precision change
  deferred as optional.
- **F5 (P3) — round-doc gate bookkeeping was inconsistent (counter 0, rows pending, an earlier failed precommit
  signature 13:25).** Fixed: `Gate runs in parent` is 2, the verification rows carry the real results, and the
  passing `verify:fast` signature is the recorded line.
- **F6 (P3) — `AGENTS.md` section 7 still lists no pixel gate.** Coherent by design (local shooting-machine gate,
  not a repo gate); folded into gap 4 rather than adding new section 7 text now.

## Git writes

Budget: default 12 briefs. Actual briefs: 6 (`branch` re-issued after a missing-tree refusal; the round-doc
commit re-issued after two check-round content failures; the final commit). Retries were content fixes and
shape re-issues, not verb changes.

| Brief | Actor                 | Verb   | Variant                        | Reason      | Result                                                                   |
| ----- | --------------------- | ------ | ------------------------------ | ----------- | ------------------------------------------------------------------------ |
| 1     | `git-executor rung 1` | branch | `docs/mock-verify-workflow`    | round open  | refused — brief lacked `tree:`; re-issued as brief 2                     |
| 2     | `git-executor rung 1` | branch | `docs/mock-verify-workflow`    | round open  | RESULT: branch @ 799d0e4; shell-denied read retried once per rule        |
| 3     | `git-executor rung 1` | commit | `round doc`                    | round open  | rejected by check-round — missing gate-run signature and bad Implementer |
| 4     | `git-executor rung 1` | commit | `round doc`                    | round open  | rejected by check-round — Implementer scope split on `;`; fixed          |
| 5     | `git-executor rung 1` | commit | `round doc`                    | round open  | RESULT `cc49c8d`; precommit 4/4                                          |
| 6     | `git-executor rung 1` | commit | `final: docs + guard + record` | round close | RESULT: this commit                                                      |

## Mock sign-off

n/a — documentation only; no user-visible surface.

## Mock parity

n/a — no mock.

## Acceptance

| #   | Criterion                                                                                          | Evidence                                                                                                                                                                          | Verdict  |
| --- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Workflow docs record the capture-verify gate and the new-screen requirement                        | `ui/e2e/baseline/README.md` Agent procedure; `.opencode/skills/mock-build/SKILL.md` step 12; `documents/rounds/README.md` Mock sign-off paragraph                                 | ACCEPTED |
| 2   | Baseline README is an agent guide and the stale "no pixel gate yet" text is corrected              | README `## Agent procedure` + calibrated zero-tolerance/±35 B jitter paragraph; 0813 review confirmed facts against `capture-verify.spec.ts` / `playwright.verify.config.ts`      | ACCEPTED |
| 3   | `ui/e2e/baseline/README.md` is protected across all three naming lists and the guard, with records | `AGENTS.md` section 10a; `documents/agents/orchestrator-policy.md`; `tests/meta/protected-doc-review.test.ts`; five 0813 entries at `documents/agents/protected-doc-reviews.json` | ACCEPTED |
| 4   | Protected 0813 exact-text review ACCEPT; gap findings dispositioned and owner-pending recorded     | `## Review`; record reasons; meta suites 111/111; no gap proposal applied without the owner                                                                                       | ACCEPTED |
| 5   | Tier 0 worker-model review ACCEPT with every finding answered; fast gate green                     | `## Review` F1–F6; `gate-run 2026-12-15T13:41:00.907Z profile=fast steps=4/4 lines=4 bytes=728`                                                                                   | ACCEPTED |
