# Round — preview-dialog-rail (align the shipped dialog to signed mock 29 v22)

|                        |                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner opened the round ("begin", 2026-12-15); build next after baseline gate                              |
| Base                   | `e744f17`                                                                                                        |
| Tier                   | 1 — UI layout only; no behaviour, wire or copy change beyond placement                                           |
| Mode                   | `attended` (owner-directed after signing mock 29 v22: right rail, both dropdowns kept)                           |
| Worktree               | `preview-dialog-rail` (this session) — round opens in its own isolated worktree per AGENTS §9; sole checkout     |
| Review rounds          | 0 (design settled by the signed drawing); parent acceptance + flash review at close                              |
| Gate runs in parent    | 1                                                                                                                |
| Spec                   | none changed — layout follows signed mock 29 v22 (`9877adf8…` superseded by `c3ae31d4…`, catalogue #342)         |
| Workers                | `single`                                                                                                         |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (build); parent opencode/muse-ember-1.1-free (integration) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                          |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                          |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| worker   | `2026-12-15`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window ranking (free passed over per standing owner rule)                                              |
| reviewer | pending        | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4.1-flash:1214`          | Tier 2 rule analogue for this Tier 1: code review on flash:1214 (API-verified; registry lag recorded in seats) |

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

## Review

Pending.

Seat: consistent — worker ran on the ranked non-free `worker-flash` rung; the flash reviewer is per the Tier 2 rule recorded in AGENTS §3 (this Tier 1 layout change takes the same code-review seat by parent acceptance).

## Verification

- Baseline on `e744f17` before any rail code: `verify:fast` 3/4 — single load flake in `notification-plan-materialisation` (coarse-cadence case, 56 s under load), isolated **12/12 pass**. CI `verify` is the witness.

gate-run 2026-12-15T07:56:05.096Z profile=fast steps=3/4 lines=24 bytes=1849

## Acceptance

Pending.
