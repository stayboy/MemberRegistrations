# Round — preview-dialog-rail (align the shipped dialog to signed mock 29 v22)

|                        |                                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | DONE — review ACCEPT (flash:1214, no P1/P2); governance cherry-pick `ee4aec6` + this commit; awaiting owner's `push`/`pr` words |
| Base                   | `e744f17`                                                                                                                       |
| Tier                   | 1 — UI layout only; no behaviour, wire or copy change beyond placement                                                          |
| Mode                   | `attended` (owner-directed after signing mock 29 v22: right rail, both dropdowns kept)                                          |
| Worktree               | `preview-dialog-rail` (this session) — round opens in its own isolated worktree per AGENTS §9; sole checkout                    |
| Review rounds          | 0 (design settled by the signed drawing); parent acceptance + flash review at close                                             |
| Gate runs in parent    | 2 (baseline + final)                                                                                                            |
| Spec                   | none changed — layout follows signed mock 29 v22 (`9877adf8…` superseded by `c3ae31d4…`, catalogue #342)                        |
| Workers                | `single`                                                                                                                        |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (finish); parent opencode/muse-ember-1.1-free (integration)                        |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                         |

## Seats

| Seat     | Picked (local) | Period   | Class          | Candidate probed                        | Basis                                                                                                                                                                         |
| -------- | -------------- | -------- | -------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker   | `2026-12-15`   | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | off-peak preferred (owner ranking 2026-12-15: peak = 12:00-18:00 Mon-Fri → clinepass 1017 then minimax; off-peak → ollama 1017 then minimax; free last, explicit-change only) |
| reviewer | `2026-12-15`   | off-peak | `reviewer-pro` | `ollama-cloud/deepseek-v4.1-flash:1214` | Tier 2 rule analogue for this Tier 1: code review on flash:1214 (worker ran on flash:1017, not this model)                                                                    |

## Why

Mock 29 v22 (signed 2026-12-15, #342) moved the preview dialog's top controls into a right rail. The
shipped dialog (Leg U, #341) still uses the top layout, so the signed drawing and the build disagree —
the recorded drift in `ui/e2e/baseline/README.md`. This round aligns the shipped dialog to the drawing.

## Plan

1. Restructure `TemplatePreviewDialog` only: head keeps title + close; body becomes main column
   (intro copy + shared blocks) + right rail (`aside`, filters/counts): Sample event picker, Slot
   chooser + resolved line, Channel toggles (vertical), Recipients counts (stacked). Wizard step
   unchanged (signed 39e has no rail; slot fixed, no picker there).
2. Keep behaviour identical: picker always sends first match explicitly, 422 MessageBar + Refresh,
   no-sample copy, named-empty state, `focusSlotId` outline, channel fallback caption.
3. Update dialog DOM tests for the new placement; regenerate the state-29 capture
   (`notifications-preview.png`) and update the baseline README drift notes (remaining drifts:
   summary counts are fixture numbers, sample band detail, head-note poster caption).
4. Gates: `verify:fast` + UI dom lane + capture; Independent flash review; commit + PR.

## Deviations

- **Deps installed via the guard itself:** this worktree's first `node scripts/deps.mjs` run is its baseline install.
- **Worker handover chain (owner-directed):** the round opened on the then-ranked clinepass 1017 worker; the owner stopped it ("cline should not be active now") in favour of the ollama minimax fallback, then directed the preferred off-peak worker (`ollama-cloud/deepseek-v4.1-flash:1017`, verified off-peak Tue 08:29 GMT). Minimax reviewed the inherited draft without edits; the ollama worker finished (duplicate-`Close` test query fix, counts border, capture + README). Pre-existing vs finishing changes per file are in the worker report carried in the review packet.
- **Governance rides this branch:** the peak/off-peak terminology + worker-ranking commit (`23b5285` on `chore/mock-29-recut`) is cherry-picked here as `ee4aec6` so AGENTS/seats and the rail land together; the original branch commit is superseded by this pick once merged.

## Review

Independent review on `ollama-cloud/deepseek-v4.1-flash:1214` over the frozen staged diff: **ACCEPT, no P1/P2**. Five P3 polish notes: single-slot bare `Slot` label; two edge-state display deltas (counts shown with no blocks; preset-slot recovery via chooser when the slot is absent from `preview.slots`); dual `Close` accessible names (Fluent's own pattern — accepted); the rail's 1px start rule the drawing does not draw; baseline README's closed "three differences" count. The README count is fixed in this commit (docs-only, post-review); the rest are backlog, non-blocking.

Seat: consistent — the finish ran on the preferred off-peak `worker-flash` rung (ollama flash:1017); the reviewer is flash:1214 per the Tier 2 code-review rule (AGENTS §3), the worker having run a different model.

## Mock sign-off

| Surface                                         | Mock                                                | Capture                                     | sha256              | Signer | Date       | Verdict |
| ----------------------------------------------- | --------------------------------------------------- | ------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Plan - the notification preview (29 v22 re-cut) | `mockups/notifications/29-notification-preview.png` | `ui/e2e/baseline/notifications-preview.png` | `c3ae31d46cca2fd2.` | owner  | 2026-12-15 | signed  |

Mock coverage: claimed 1 · e2e-only 0 · deferred 0 · prose 0.

The capture carries the recorded drifts (fixture counts, sample band detail, head-note poster caption, head title) listed in `ui/e2e/baseline/README.md`; the rail drift itself is resolved by this round.

## Verification

- Baseline on `e744f17` before any rail code: `verify:fast` 3/4 — single load flake in `notification-plan-materialisation` (coarse-cadence case, 56 s under load), isolated **12/12 pass**. CI `verify` is the witness.

gate-run 2026-12-15T07:56:05.096Z profile=fast steps=3/4 lines=24 bytes=1849

- Final tree (rail build staged, before the docs-only README/round-doc amendments in this commit): parent `verify:fast` **4/4 PASS** — format, lint, typecheck, test.
- Worker lanes: dialog dom **12/12** (the previously failing placement assertion green after the query fix); dialog + wizard + door + editor + schedule panel **65/65**; notifications dom lane **106/106**; ui typecheck + lint + build green.
- Capture: `playwright test --config playwright.capture.config.ts -g "notification preview dialog"` **1 passed**; parent visually compared the regenerated `notifications-preview.png` against signed 29 v22 — head title + ×, rail order Sample → Slot + resolved → vertical Channel → boxed Recipients, render in the main column.
- Governance guards in this tree: seat-model, seat-rule-agreement, git-executor, protected-doc-review **26/26** (re-run after the cherry-pick; see commit `ee4aec6`).

gate-run 2026-12-15T08:43:47.464Z profile=fast steps=4/4 lines=4 bytes=752

## Acceptance

Parent accepts: the shipped dialog now matches the signed 29 v22 rail layout with behaviour preserved (explicit sample, 422 Refresh, no-sample, named-empty, door preset/caption, focus outline); the wizard step is untouched; the reviewer's P3s are recorded above as backlog (README count fixed here). Push/PR/merge await the owner's separate words.
