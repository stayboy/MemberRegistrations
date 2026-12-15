# Round — notifications-u4a-plan-page (U4a: make the plan page whole)

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "begin" (2026-12-15) after the plans port merged (#346); mock sitting first, then the named wire gate + build |
| Base                   | `b513c45`                                                                                                                  |
| Tier                   | 2 — new wire reads, several feature components, mock re-cuts + protected-catalogue update; no migration, no auth change    |
| Mode                   | `attended` (U4 grill accepted in full, owner "all yes" 2026-12-15; staffing question settled at open, below)               |
| Worktree               | `notifications-u4a-plan-page` (this session) — sole checkout of `feat/notifications-u4a-plan-page` at open                 |
| Review rounds          | 0 build reviews yet; U4 grill (20 questions, accepted) + spec review ACCEPT (0813) precede this round                      |
| Gate runs in parent    | 1 (baseline)                                                                                                               |
| Spec                   | U4 amendment APPROVED at `8eea9272…`, landed `5dfb570` (#344): AC-92, FR-83, FR-53, FR-22 design panel clauses, API rows   |
| Workers                | `single`                                                                                                                   |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (U4a build); parent opencode/muse-ember-1.1-free (integration)                |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                    |

## Seats

| Seat         | Picked (local) | Period          | Class          | Candidate probed                                 | Basis                                                                                                                                                                                                                                                                                                                        |
| ------------ | -------------- | --------------- | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-15`   | off-peak        | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017`          | Owner directed at open (2026-12-15): minimax in seat, superseding the parent-session override kept minutes earlier; ranked peak fallback rung, tier unchanged. Superseded the same evening at the window flip: build proceeds on the ranked off-peak lead (this row); the seats exception was removed as the lead needs none |
| reviewer     | pending        | peak + off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`              | Tier 2 code-review rule (worker ran a different model); probed at close; free opencode 1214 leads at peak and off-peak alike (probed PROBE_OK 2026-12-15; rung failures disable to ollama 1214)                                                                                                                              |
| mock-builder | pending        | —               | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Pinned unclocked rung (seats.json, both periods); probed at the sitting                                                                                                                                                                                                                                                      |

## Why

The `notifications-plans` port (#346, `b513c45`) landed the plan-page shell — landing, page states,
Instances, Revise/Cancel/Re-freeze, the AC-52 card — with AC-92 recorded partial. U4a completes the
page: **Send controls**, the **Deliveries** and **Change notices** tabs, and the **Poster designs**
panel (the page's one authoring exception), behind the one wire gate the owner named for this round.
The composer and its doors are U4b; the publish-opening UI is its own round (build-plan rows).

## Plan

1. **Mock sitting before the first code commit** (§14, grill Q18): re-cut `28` on the ported page,
   sign `49` against the new base, and draw the new states (Poster designs panel + row menu, design
   upload dialog, design refusal, Change notices tab, plan-page Deliveries tab). Catalogue claims
   (`NTF-SUP-*` flip to PRESENT, new design claims) land via §10a — writer seat + 0813 review +
   record entry at the new hash.
2. **Wire gate (named by the owner 2026-12-15, U4a only)** — two additive reads, no migration:
   implement the plan-scoped deliveries read the API table already names (rows carry `instanceId`),
   and add the plan-scoped change-notices read (newest 50: date, title, timing, status with
   per-channel counts, reason label or sent reason text, author, instant). OpenAPI regenerated,
   snapshot + route/repo tests for both.
3. **UI**: API clients (suppressions, designs + reach, plan deliveries, change notices); Send
   controls (four cards, live list with Revoke, Add control dialog); Deliveries tab (read-only
   trace, bulk retry, per-instance retry assembling ids via `instanceId`); Change notices tab
   (newest-first list + true empty state; the composer doors land in U4b — see Deviations);
   Poster designs tab (Default poster panel beside the grid; per-slot Inherit checkbox
   (disabled while an own poster is held), Upload a poster/Replace poster button, Remove poster on own
   rows, resolved thumbnails against the API origin, reach-confirm dialog, refusal state, new-revision
   note; one Table with rowgroup headers whose button accessible names carry slot + roll-up).
4. **Tests + captures**: DOM tests per component and per design verb (PUT file, PUT `{"none":true}`,
   DELETE request assertions); e2e captures for every built signed state with parity rows; no
   zero-test command counts as a pass.
5. **Gates**: parent `verify:fast` + `verify`, targeted dom lanes, captures; Tier 2 review on
   flash:1214; commit + PR on the owner's words.

## Deviations

- **Staffing (owner, at open)**: the parent-session override first kept (question posed at open) was
  then switched by the owner to `ollama-cloud/minimax-m3.1-flash` in seat before any build code;
  `seats.json` `modelExceptions.worker-flash` is updated in the opening commit (superseding the
  `d9bdbae` parent-session entry). Tier 2 unchanged; the parent integrates and the flash:1214
  reviewer gate stays independent of the worker. Superseded at the evening window flip: the build
  proceeds on the ranked off-peak lead (ollama flash:1017) and the seats exception was removed as
  the lead needs none.
- **Grill seat ran off-ranking**: the U4 grill ran on `ollama-cloud/deepseek-v4.1-flash:1017`
  (off-peak preference) while `grill-flash` off-peak ranks only clinepass 1017 — recorded here; the
  frontier was presented verbatim and accepted in full.
- **Composer doors deferred to U4b**: the Change notices tab's general door, AC-104's per-date
  **Send a change notice** verb and the cancel-success handoff all open the composer (U4b, grill
  Q1/Q20). U4a's tab is the list and its empty state; the page ships without a notice verb this
  round, recorded partial as AC-92 already is.
- **Poster designs controls redesigned (owner-confirmed confusion, grill + owner Q4 modification)**: `Use no poster` vs `Remove` confused marker-vs-delete outcomes. Settled: Default panel beside the grid, per-slot inherit checkbox (disabled while an own poster is held - no tick-to-delete), Upload/Replace poster buttons, Remove poster (marker write) on own rows, no row menus. AC-92 amended before the re-cut; wire verbs unchanged.
- **Catalogue pass writer followed the window**: the sitting catalogue edit ran on the off-peak Ollama protected-writer serving (policy `0ebf3a0`); the stopped peak ClinePass pass left no partial edits.
- **Change-notices timing/counts are derived, not stored (Slice 1)**: `with_plan` iff the change instance's `send_at` is past `published_at` + 60s; a `with_plan` notice sent after its planned instant had arrived is indistinguishable from `now` and reads `now` (documented in `listNotices`). Per-channel counts are recipients reached (sent rows), denominator = whole audience. No migration was in the named gate.
- **Predecessor parked, port landed**: `notifications-plans` is PARKED at `5198aa8` (never pushed);
  its UI reached `main` via the closed `notifications-plans-port` round (#346). U4a extends that
  shell and rebuilds nothing it owns (no landing, card, Cancel/Revise/Re-freeze, `44`/`61` states).
- **Deliveries tab bound + plan-read `q` semantics (Tier 2 review fixes)**: the tab pages to exhaustion with a 200-page (10,000-row) guard; truncation surfaces in-panel and the landing stays the full-history read. Plan-scoped `q` matches member number only (the event is fixed by the path); cancelled-date rows are included in the plan log.
- **Fluent exception (recorded per §16)**: the design upload dialog's file picker is a hidden native `<input type="file">` — Fluent v9 has no file-input equivalent; drag-drop and Browse both stage through it.

## Review

Pending build. Reviewer at close: `reviewer-pro` on flash:1214 per the Tier 2 rule (the minimax
worker is a different model, so the split holds).

Seat: consistent — pending the close review; the reviewer seat (flash:1214) stays independent of the minimax worker.

## Mock sign-off

| Surface                                        | Mock                                                  | Capture                                                   | sha256              | Signer | Date       | Verdict |
| ---------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Plan - the notification plan page (U4a re-cut) | `mockups/notifications/28-notification-plan-page.png` | `ui/e2e/baseline/notifications-plan-page.png`             | `bfc7cdc288eba79c.` | owner  | 2026-12-15 | signed  |
| Plan - add a send control                      | `mockups/notifications/49-suppression-dialog.png`     | `ui/e2e/baseline/notifications-plan-add-control.png`      | `f0a35b52847618c9.` | owner  | 2026-12-15 | signed  |
| Plan - Poster designs tab                      | `mockups/notifications/62-plan-poster-designs.png`    | `ui/e2e/baseline/notifications-plan-poster-designs.png`   | `75fbba1a46f6a41c.` | owner  | 2026-12-15 | signed  |
| Plan - design upload dialog                    | `mockups/notifications/63-plan-design-upload.png`     | `ui/e2e/baseline/notifications-plan-design-upload.png`    | `0c7825773a4fc2f3.` | owner  | 2026-12-15 | signed  |
| Plan - design refused                          | `mockups/notifications/64-plan-design-refused.png`    | `ui/e2e/baseline/notifications-plan-design-refused.png`   | `8d905db647353d9d.` | owner  | 2026-12-15 | signed  |
| Plan - Change notices tab                      | `mockups/notifications/65-plan-change-notices.png`    | `ui/e2e/baseline/notifications-plan-change-notices.png`   | `8d6feeee52f47dd9.` | owner  | 2026-12-15 | signed  |
| Plan - Deliveries tab                          | `mockups/notifications/66-plan-deliveries.png`        | `ui/e2e/baseline/notifications-plan-deliveries.png`       | `da062d99b6127b0d.` | owner  | 2026-12-15 | signed  |
| Plan - suppress channel confirmation           | `mockups/notifications/67-plan-channel-suppress.png`  | `ui/e2e/baseline/notifications-plan-channel-suppress.png` | `0dcb96a6ccdfc4df.` | owner  | 2026-12-15 | signed  |
| Plan - Revisions tab open grid                 | `mockups/notifications/68-plan-revisions.png`         | `ui/e2e/baseline/notifications-plan-revisions.png`        | `605bbf8989e126ba.` | owner  | 2026-12-15 | signed  |

Mock coverage: claimed 9 · e2e-only 0 · deferred 0 · prose 0.

Captures for 49 and 62-68 are produced in Slice 3 against the built page (28's capture re-shot).

## Verification

- Baseline on `b513c45` before any U4a code: `verify:fast` 3/4 — the failures are the three PGlite migration files under full-suite load (`announce-once-migration`, `event-audiences-migration`, `event-parent-migration`), each isolated **pass** (4/4, 3/3, 9/9). Recorded Windows load-flake signature; CI `verify` is the witness.
- Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-15T12:30:29.911Z profile=fast steps=3/4 lines=30 bytes=4263

- Slice 1 (wire gate) parent spot-gate: plan-reads suites + snapshot/divergence **59 passed**; committed `24d0f9a`.
- Slice 2a (page restructure, Send controls, grouped Instances) parent gate: targeted dom (InstancesPanel, SendControlsPanel, EventPlanPage, PlansLandingPage) **57/57 passed**.
- Slice 2b (Deliveries/Change notices/Poster designs tabs) parent gate: targeted dom **63/63 passed** (worker full targeted claim 88 across 8 files).
- Slice 3 (captures + table-fit fix): parent `verify:fast` **4/4 PASS** (gate-run 2026-12-15T22:54:30.795Z); capture 28 visually verified (grouped Instances, switches, event strip all render; Failed column unclipped after the 720px-floor fix).
- Mock sitting signed by the owner 2026-12-15 (28 v51, 49 v8, 62 v8, 63 v6, 64 v7, 65 v7, 66 v8, 67 v3); catalogue §10a pass (states 62-67 authored, claims flipped/reworded/added) reviewed ACCEPT by 0813 and landed with its record entry. Sitting preceded this build per Q18; captures land with the build.

## Acceptance

Pending.
