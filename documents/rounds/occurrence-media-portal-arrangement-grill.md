# Round - occurrence-media-portal-arrangement-grill (occurrence-row affordance and re-cut scope)

|                        |                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - owner frontier unanswered; arrangement to settle before mock re-cut and signature                                                                |
| Tier                   | 2 - grill round feeding build round 2 (`occurrence-media-portal`); independent review of the build follows                                              |
| Mode                   | `attended`                                                                                                                                              |
| Base                   | `6c521c6`                                                                                                                                               |
| Review rounds          | 0                                                                                                                                                       |
| Gate runs in parent    | 0                                                                                                                                                       |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23; Q21 leaves the occurrence-row affordance open; answers amend it) |
| Workers                | `single`                                                                                                                                                |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (round doc via the grill-flash seat)                                                                       |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                                                       |

Worktree `wt-occ-r2`, branch `feat/occurrence-media-portal`, base `6c521c6`. The worktree also carries the
`mock-builder`'s uncommitted round-2 mock states and generators (`mockups/v2-events/02-event-detail.*`,
`38`–`52`, `build-occurrence-media.mjs`, `capture-occurrence-media.mjs`, README/history, and additive
`mockups/notifications` edits). This grill touches none of them and writes only this file.

## Context

Build round 2 (`documents/rounds/occurrence-media-portal.md`) delivers the portal event detail's
occurrence surfaces against the approved occurrence-media spec (Q4–Q8, Q12, Q21, Q22, Q26). The spec settles
**what** the occurrence row offers - **Mark opened** today-only on an active event's non-cancelled occurrence,
explicit future **Scheduled open**, append-only **Void opening**, per-occurrence **Sub-activities** and
**Media**, draft preparation, active occurrence-level writes, and archived-event/cancelled-occurrence
read-only - but Q21 says only "occurrence-row actions/panels" and does not name the affordance. This round
changes the surface arrangement, so the owner must settle this frontier before the remaining states are cut
to match and before signature (mock-build skill step 13).

The drawings and build as they stand in this worktree:

- **New and re-cut states draw an inline run.** `02-event-detail` v8 (uncommitted, re-cut from its signed
  v6; target pending re-signature) and the fifteen new states `38`–`52` draw the verbs inline in
  `.row-actions`, one `.link-btn` per verb (`View rows`, then `Mark opened` / `Scheduled open` /
  `Void opening`, `Sub-activities`, `Media`, `Cancel`). At 1440 px the five-verb run wraps to two lines.
  In `02`, `8 Nov` and `15 Nov` carry `Opened · time` markers but no `Void opening`; only `22 Nov` has it,
  and the future `29 Nov` row has no `Scheduled open`. `38` (Sunday Evening Service, today `13 Dec 2026`)
  draws `Mark opened` on today, `Scheduled open` on `20 Dec`, and `Void opening` on the opened `6 Dec` row.
  `52` draws `View rows`, `Sub-activities` and `Media` on the cancelled row, opening read-only panels.
- **Existing signed/catalogued states differ.**
  - `13-event-detail-draft` (signed 2026-12-16; baseline `ui/e2e/baseline/event-detail-draft.png`) draws a
    per-row kebab (`More actions for <date>`) and no inline verbs. Its v7 cut adopted the landing-grid row
    grammar.
  - `28`–`32` are generated from `13` by `build-publish-states.mjs` and carry the same closed kebab,
    signed 2026-12-16 with baselines `event-publish-*.png`.
  - `14-event-detail-archived` (signed 2026-12-01; no baseline) draws **inline `View rows` only**, not a
    kebab; its catalogue note records that each date draws `Cancel` disabled beside `View rows`.
  - `22-event-detail-period` (signed 2026-12-01; baseline `event-detail-period.png`) draws plain text
    `View rows` in its own `mock-table`, with no action column or controls.
  - `02-event-detail` is catalogued signed against its old v6 hash `72810299…`; its working-tree v8 PNG is
    the re-cut target pending re-signature.
- **Legacy frames.** `08-series-detail-entry` is the old series-detail entry and has no occurrence rows;
  `09-event-detail-cancelled` is an uncatalogued 1480×1000 legacy frame with one cancelled row drawn as
  plain text `View rows`. Neither is a state in the current `documents/mock-claims/v2-events.json`.
- **The build's current row idiom and the pattern rule.** `ui/src/pages/EventDetailPage.tsx` currently
  renders `View rows` and `Cancel` as inline transparent Fluent `Button`s; on a draft event `Cancel` is
  disabled with the reason shown, and on archived/cancelled rows it is hidden (AC-62). `ui-patterns.md`
  P-1 (current, owner-approved 2026-11-25) says a data-grid row's actions live in a trailing icon-only
  `RowActionsMenu`, with a `primary-action` variant allowing one dominant task verb visible; the shared
  `RowActionsMenu` component exists (`ui/src/components/RowActionsMenu.tsx`). Time-critical **Mark opened**
  and **Void opening** are distinct from secondary authoring **Sub-activities**/**Media** and destructive
  **Cancel**.
- **Excluded and not reopened.** `34-event-detail-member-date` correctly stays without these verbs (Q12
  excludes `member_date`). The panels in `44`/`47` sit below the occurrence table; that placement is drawn
  and is not reopened here.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                        | Basis                                                                                                                                                                   |
| ----------- | -------------- | -------- | ------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-23`   | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1214` | parent dispatch; `grill-me` resolved and wrapped `grilling`, which this seat loaded before writing the round; serving model recorded in the Grill seat line and session |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me (wrapper resolved; grilling loaded)

❓ **Q1** - **Occurrence-row control idiom (inline run, kebab, or hybrid)**: should the occurrence row keep one inline `.row-actions` run for all applicable verbs as `02` v8 and `38`–`52` draw, move all row verbs into the per-row kebab that `13`/`28`–`32` draw, or use a hybrid? Under a hybrid, which verbs are time-critical enough to stay visible and which are secondary? **Mark opened** (today only) and **Void opening** (correction) are time-critical; **Scheduled open** is opening-family preparation; **Sub-activities**, **Media** and **Cancel** are secondary (Cancel destructive); `View rows` is the existing inline attendance control. This surface also straddles P-1's trailing row menu and the shipped detail's inline `View rows | Cancel`; note that a disabled draft Cancel must keep its reason shown (AC-62).

➡️ Recommendation: yes - adopt P-1's `primary-action` shape for occurrence rows: keep `View rows` inline as the existing control and render the row's one opening-family verb inline beside it (`Mark opened` on today's unopened active occurrence; `Scheduled open` on a future unopened active occurrence; `Void opening` on an unvoided opened occurrence); move `Sub-activities`, `Media` and destructive `Cancel` into the trailing kebab (`More actions for <date>`, using `RowActionsMenu`), in that order with a separator before `Cancel`, omitting the kebab when it has no items. On draft rows the disabled `Cancel` keeps its reason visibly shown outside the closed menu as AC-62 requires. The panels stay below the occurrence table; only the row affordance changes.

Cost: a second `RowActionsMenu` call site on `EventDetailPage`; re-cut `02` again and adjust the `38`–`52` backgrounds; redraw `13`/`28`–`32` (currently full-kebab) and `14`/`22` to split the verbs; tests that click `Cancel`/`Sub-activities`/`Media` need an open-menu step (direct `View rows for <date>` clicks can stay); mocks should draw at least one kebab open to show the secondary items; and the two visible controls (`View rows` + opening verb) are a small deviation from P-1's one-dominant-verb wording to record in the spec/round doc. The all-inline alternative is cheaper (matches shipped `EventDetailPage` and the already-cut `02`/`38`–`52`, no new menu; cost is the two-line action cell and an explicit P-1 exception/spec note); the full-kebab alternative is most compact but hides time-critical Mark opened/Void opening one click deep and contradicts today's signed `02` run.

---

❓ **Q2** - **Exact verb availability by event status and occurrence state**: which verbs should each row show, and does the set differ on active, draft, archived and cancelled surfaces? The spec settles the behaviours but not every row-state combination: manual **Mark opened** is active-only and today-only; **Scheduled open** takes an explicit future instant; **Void opening** corrects an open fact; draft events allow preparation; archived events and cancelled occurrences are read-only; `member_date` is excluded. Should active/non-cancelled rows show **Void opening** on every unvoided opened occurrence (past or today), **Scheduled open** on future unopened dates (including when a schedule is already set, because the dialog replaces/clears it), **Mark opened** only on today's unopened occurrence and no opening verb on past unopened rows, with **Sub-activities**/**Media**/**Cancel** available on every active non-cancelled row? Should draft rows show preparation **Sub-activities**/**Media** and disabled **Cancel** with its reason, and no opening verbs? Should archived events and cancelled occurrences show no write or opening verbs, keeping only `View rows` and the read-only panel entries settled in Q3?

➡️ Recommendation: yes - apply this matrix: **Active, non-cancelled** - `Mark opened` on today's unopened occurrence only; `Scheduled open` on future unopened occurrences (even when `Opening set · time` already exists); `Void opening` on every unvoided opened occurrence, past or today; no opening verb on past unopened rows; `Sub-activities`, `Media` and `Cancel` on every active non-cancelled occurrence before or after its end (Q8/Q12, AC-62). **Draft** - `Sub-activities` and `Media` for preparation, no opening verbs (triggers fire only on active events and manual Mark opened is active-only), `Cancel` disabled with its reason visible (AC-62), `View rows`. **Archived / cancelled occurrence** - no opening, Cancel or write verbs; `View rows` plus the read-only panel entries per Q3. **`member_date`** - no occurrence verbs or panels (Q12).

Cost: explicit condition branches and tests per status/date; `02` gains `Void opening` on its opened `8 Nov`/`15 Nov`/`22 Nov` rows and `Scheduled open` on its future `29 Nov` row; `13` draft rows show preparation verbs and the disabled Cancel reason; `30`/`31` active publish states show the active matrix while `28`/`29`/`32` stay draft; `14` and `22` follow their statuses. If the owner wants **Scheduled open** available on today's row too, or **Void opening** limited to today, the matrix and those drawings change.

---

❓ **Q3** - **Read-only panels on archived events and cancelled occurrences**: when an event is archived or an occurrence is cancelled, should its occurrence rows keep entry points (`Sub-activities`, `Media`, placed in the kebab under Q1) that open the two panels read-only with the existing `Read-only` chip and no Add/Edit/Post/Withdraw/Cancel/opening verb, or should those entry points disappear and leave only `View rows` (history visible only through the API)? `52` already draws the cancelled case with both panels reachable and read-only; `14` currently draws only `View rows`.

➡️ Recommendation: yes - keep `View rows` and the read-only `Sub-activities`/`Media` entry points on archived events and cancelled occurrences; the panels open with `Read-only` and expose no write verb, and the row carries no opening, Cancel or authoring verb.

Cost: `52` already draws this; `14` must be re-cut to add the two read-only entries; `EventDetailPage` and both panels need read-only branches and tests. Hiding the panels is cheaper for `14` but leaves archived/cancelled sub-activities and media uninspectable in the portal and makes `52` wrong.

---

❓ **Q4** - **Re-cut `13-event-detail-draft` and its `28`–`32` publish cascade in this round**: `13` is signed, draws shared occurrences with a full per-row kebab and no new verbs, and is the source `build-publish-states.mjs` rewrites into `28`–`32`. Should the mock-builder re-cut `13` and all five publish states together in this round to the settled affordance and status matrix, with `28`/`29`/`32` showing draft rows (preparation verbs, disabled Cancel reason) and `30`/`31` showing active rows, and record all six as `target` pending owner re-signature? Or should the cascade wait?

➡️ Recommendation: yes - re-cut `13` and `28`–`32` together in this round; update `build-publish-states.mjs` anchors with the re-cut `13`; `28`/`29`/`32` keep draft row verbs and `30`/`31` take the active matrix; all six are recorded `target` until the owner re-signs.

Cost: six drawings and five recaptured baselines (`event-detail-draft`, `event-publish-*`), with six signed states dropped through `target` and the catalogue updated/reviewed; deferring leaves the signed draft and publish cascade showing a different row affordance from the built detail (mock drift) and makes `13` an unusable stable base for the next publish-door round.

---

❓ **Q5** - **Re-cut `14-event-detail-archived` in this round**: `14` is signed (no baseline) and draws an archived event's shared occurrences as inline `View rows` only, with a catalogue note saying Cancel is disabled beside View rows. Should `14` be re-cut in the same pass to the settled affordance and the archived read-only matrix from Q2/Q3 (no write or opening verb, `View rows` plus any read-only panel entries), dropping its signature through `target` pending re-signature?

➡️ Recommendation: yes - re-cut `14` in this pass so the archived status has an honest signed drawing matching the built detail and the settled read-only rule.

Cost: one mock redraw, no baseline, one catalogue note/claim update and `target` pending re-signature. Leaving it signed keeps a drawing that shows only inline `View rows` (and no read-only panel entries) against a build whose archived occurrence rows follow the new arrangement and matrix; the note's Cancel-placement wording also becomes false.

---

❓ **Q6** - **Re-cut `22-event-detail-period` in this round**: `22` is a signed active period event (baseline `event-detail-period.png`) on its own older page idiom, showing shared occurrences as plain text `View rows` in a `mock-table` with no action controls. The built detail renders period events on the same occurrence row as any active event. Should `22` be re-cut in this pass - updating only its occurrence-row action controls to the settled affordance and active matrix while keeping its period provenance/layout - dropping its signature through `target` pending re-signature?

➡️ Recommendation: yes - re-cut `22`'s occurrence rows to the active matrix and settled affordance in this round, keeping the period page's own layout and provenance; record it `target` until re-signed.

Cost: the separate `build-event-detail-period.mjs` generator and its `mock-table` need action controls and styles; one drawing plus the `event-detail-period.png` baseline recapture; its catalogue signature drops through `target`. Deferring leaves signed `22` showing active shared occurrences with no new verbs, drifting from the built detail and the active matrix.

---

❓ **Q7** - **Legacy `08-series-detail-entry` and `09-event-detail-cancelled` in the re-cut scope**: `08` is the old series-detail entry and has no occurrence table; `09` is an uncatalogued 1480×1000 legacy frame whose single cancelled row is plain text `View rows`. Neither appears in the current `v2-events` catalogue. Should both be left untouched in this round (with `09` recorded as a legacy/retire candidate in the backlog), or should `09` also be re-cut or retired now?

➡️ Recommendation: yes - leave `08` and `09` untouched in this round; record `09` as a legacy/retire candidate in `documents/backlog.md`. Neither carries a current catalogue signature to drift, and `08` has no shared occurrence rows.

Cost: the old legacy images remain in `mockups/` with the old idiom and frame; re-cutting `09` or retiring it would cost a small separate pass (about half a day) and is not needed for round-2 parity. Re-cutting `08` is unnecessary because it draws no occurrence rows.

---

❓ **Q8** - **Catalogue, signature and baseline consequence of the re-cut**: every new state (`38`–`52`) and every touched existing state (`02`, `13`, `28`–`32`, `14`, `22` if accepted) changes its PNG and catalogue hash. Should all of them enter `documents/mock-claims/v2-events.json` as `target` until the owner signs each one (voiding the old signatures on the touched states through `target`), with the catalogue edit going through `protected-writer` and the §10a review, the re-cut baselines (`event-detail`, `event-detail-draft`, `event-publish-*`, `event-detail-period`) recaptured in the same build round and new `capture.spec.ts`/`capture-verify.spec.ts` cases added for the new page states, and no worker building against an unsigned state?

➡️ Recommendation: yes - record every new or re-cut state as `target` pending owner re-signature; update `documents/mock-claims/v2-events.json` (hashes, notes and any falsified quotes) via `protected-writer` and the §10a review; recapture all affected baselines and add the new capture cases in the same build round; update `documents/mock-links.md` and `mockups/v2-events/README.md`; dispatch the worker only against owner-signed states.

Cost: one protected-document review pass plus an owner signing sitting over 24 states (15 new `38`–`52` and 9 existing `02`, `13`, `28`–`32`, `14`, `22`); 8 existing baselines recaptured plus new baselines for the new page states; the build waits if signatures lag. Leaving old signatures or hashes in place would be false, and auto-signing is not permitted in this attended round. Note `02-event-detail.png` is already modified uncommitted against its signed v6 hash, so recording it as `target` is required before the worker can rely on it.

## Plan

Goal: map the arrangement design tree for settling the occurrence-row affordance and the re-cut scope of the remaining round-2 mock states, and put the whole current frontier to the owner in one numbered round with a recommendation and cost per question.

Scope: documents only - this round writes this file and nothing else. No spec edit, source or test edit, mock cut, catalogue entry, protected-file edit or commit by the seat. The answers settle the arrangement; the spec/round doc and mock re-cuts follow, and the worker builds only after the owner signs the settled states.

Expected files: `documents/rounds/occurrence-media-portal-arrangement-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round covering the control idiom, event-status verb matrix, read-only panels, the exact re-cut scope (`13` + `28`–`32`, `14`, `22`, `08`/`09`), and the catalogue/baseline/signature consequence.
2. Every question carries a recommendation and a cost and rests on a spec line or a file/drawing in this worktree.
3. The seat writes only this document; the parent presents the round and records the answers.
4. The verification section carries a real gate-run signature line from `node scripts/verify.mjs docs` in this worktree.
5. `node scripts/check-round.mjs --files documents/rounds/occurrence-media-portal-arrangement-grill.md` passes.

## Verification

Run in this worktree (`feat/occurrence-media-portal`, base `6c521c6`, with the mock-builder's uncommitted mock states present):

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-23T19:36:14.347Z profile=docs steps=4/4 lines=4 bytes=728

## Acceptance

| Criterion | Met | Evidence                          | Verdict                     |
| --------- | --- | --------------------------------- | --------------------------- |
| AC1       | yes | `## Grill`, Q1–Q8                 | OPEN - owner answer pending |
| AC2       | yes | every Q has Recommendation + Cost | OPEN - owner answer pending |
| AC3       | yes | `## Context`, `## Seats`          | OPEN - owner answer pending |
| AC4       | yes | real `gate-run` line above        | ACCEPTED (verification)     |
| AC5       | yes | `check-round --files`             | ACCEPTED (gate)             |

The frontier is open; the owner's answers settle the arrangement, then the mock-builder re-cuts the
accepted scope and the owner signs the new/re-cut drawings before the worker builds.

## Review

Seat: consistent - this is a grill round, not an implementation: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change, code change, mock cut or catalogue entry is claimed; the Tier 2 review of the build follows the owner's answers and the signed mocks.

## Mock sign-off

This round writes no drawing itself; the signed mocks the frontier rests on are named here so R6 resolves
when the build's diff touches the surface. The detail drawing (`02-event-detail`) was a re-cut target when
this grill ran and was owner-signed 2026-12-24 with the rest of the round-2 set.

| Mock                                    | State        | Coverage          | Basis                                                                                               |
| --------------------------------------- | ------------ | ----------------- | --------------------------------------------------------------------------------------------------- |
| `mockups/v2-events/01-events-list.png`  | events list  | signed 2026-12-22 | untouched signed drawing the frontier rests on; its row-menu grammar is the P-1 precedent Q1 weighs |
| `mockups/v2-events/02-event-detail.png` | event detail | signed 2026-12-24 | re-cut to the settled arrangement and owner-signed 2026-12-24 with the round-2 set                  |

Mock coverage: claimed 37 · e2e-only 2 · deferred 2 · prose 2

## Mock parity

n/a - no mock compared; this round changes no surface.

## Deviations

- Tier 2 parent-authored: the `grill-flash` seat wrote this round doc only; no worker slice is authorised by this grill and no spec, source, mock, catalogue or protected file is touched.
- Base row names `6c521c6` per the brief; the worktree also carries the mock-builder's uncommitted round-2 mock states and generators (`mockups/v2-events/02-event-detail.*`, `38`–`52`, build/capture scripts, README/history; additive `mockups/notifications` edits), left untouched by this seat.
- The brief's note that `14-event-detail-archived` draws a per-row kebab does not match the file read in this worktree: `14` draws inline `View rows` only; `13` and its `28`–`32` cascade draw the kebab; `22` draws plain text `View rows`; `08` has no occurrence rows; `09` is an uncatalogued legacy frame. Q1 and Q4–Q7 use the file facts.
- `02-event-detail.png` is modified uncommitted from its signed catalogue hash; this grill treats it as re-cut target pending re-signature and takes `01-events-list.png` as the untouched signed mock it rests on.
- Panels placement below the occurrence table (`44`/`47`) is treated as drawn and not reopened; this grill asks only affordance, status availability and re-cut scope.
