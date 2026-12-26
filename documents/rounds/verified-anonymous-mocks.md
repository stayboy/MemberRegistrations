# Round - verified-anonymous-mocks (portal and USSD mock cuts for verified anonymous access)

|                        |                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - owner signed all states 2026-12-26; protected-writer catalogues updated, 10a ACCEPT recorded; commit/push/PR/merge words pending                                                         |
| Tier                   | 2 - mock/build artifact round feeding Round B (portal UI + USSD), protected catalogue updates                                                                                                   |
| Mode                   | `attended`                                                                                                                                                                                      |
| Base                   | `b46f08f` (approved spec package); spec amendment approved/committed on `chore/verified-anonymous-menu-grill` at `2bdf2d9` and pending merge                                                    |
| Review rounds          | 1 (10a catalogue review ACCEPT by off-peak `ollama-cloud/mistral-large-4`, 2026-12-26)                                                                                                          |
| Gate runs in parent    | 1 docs gate (pre-signature) + meta suite / capture checks (run after catalogue update)                                                                                                          |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25; menu-label/masked-hint amendment approved 2026-12-25 on `2bdf2d9`) + occurrence-media/USSD amendments |
| Workers                | `single`                                                                                                                                                                                        |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock-builder: mock cuts); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (integration)                                            |
| Verbs this round needs | `branch, commit` (round open; owner said "Or mock round"); integration `commit, push, pr, merge` await owner words                                                                              |

Worktree `wt-verify-mocks`, branch `chore/verified-anonymous-mocks`, base `b46f08f8` (approved spec commit). No other worktree has this branch checked out. Round B will consume these signed drawings. The branch is based on the spec commit before PR #396/#397 and the menu-label amendment `2bdf2d9`; merge sequencing must carry `2bdf2d9` before or with Round B so the `Events` label and `access.activities` glossary key land.

## Context

The approved spec adds officer controls in the portal event detail Media tab and a new anonymous USSD flow. This mock round cut/re-cut the affected states in the tracked mock store (`mockups/`) so the owner could sign them before Round B dispatches (owner-named Round B gate: `auth/security/visibility`; no implementation is part of this mock round).

Owner feedback folded into the cuts:

- **47**: row actions inline not recommended → per-row Fluent kebab overflow menu (`More actions for <title>`); `Verified access` column is a read-only `Allowed`/`Off`/`read-only` badge; the per-item `Allow verified anonymous access` Fluent checkbox lives in the Add/Edit media dialogs (`48`, new `57`); new `58` shows the open media row menu.
- **56**: show a masked event code with `*` mask → hints `48***1`, `73***6`, `21***9` (two visible prefix digits + three `*` + last visible digit) and explain redemptions as successful code entries, not unique people; `54` active panel shows `Code 48***1` + same explanation; `55` show-once plaintext is `482911` so the `48***1` hint is true.
- **USSD menu placement**: owner kept `5 Event access` top-level on the anonymous main menu (`6 Exit`, Back to main); the menu-grill frontier/answers are recorded in `documents/rounds/verified-anonymous-menu-grill.md` and committed at `2bdf2d9` on `chore/verified-anonymous-menu-grill`.
- **Events rename**: owner directed all user-facing top-level `Activities` labels/titles to `Events` — anonymous `3 Events`, member `2 Events`, console sidebar/member menu, `Events · today` / `Events · this week` / `Events · <date>`, and legacy USSD block sidebars in `headcount`, `mvp-offerings`, `offering-grid`, `mvp-hardening`. Verified sub-activity `1 Activities` labels (`63`–`67`) and internal keys/filenames (`activities.*`, `08-activities-today.png`) stay per owner Q1.

## Seats

| Seat             | Picked (local)  | Window        | Class              | Candidate probed                                            | Basis                                                                         |
| ---------------- | --------------- | ------------- | ------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| mock-builder     | `2026-12-25/26` | peak/off-peak | `mock-builder`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered | mock cuts for portal/USSD/legacy rename; follow-up recuts on the same session |
| protected-writer | `2026-12-26`    | off-peak      | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — answered          | off-peak protected-writer lead; updated the five catalogues                   |
| reviewer-pro     | `2026-12-26`    | off-peak      | `reviewer-pro`     | `ollama-cloud/mistral-large-4` — ACCEPT                     | off-peak reviewer-pro lead; §10a review of the five catalogue files           |

## Plan

Goal: cut/re-cut the portal and USSD mock states (and affected legacy sidebar labels) for the approved verified-anonymous-access flow, record history/archives, obtain owner signatures, update the protected catalogues via protected-writer, and pass the §10a review.

Expected artifacts:

- `mockups/v2-events/` re-cuts and new states 47–58 + history/README updates.
- `mockups/ussd/` re-cut menus/titles and new states 08/09/63–67 + history/README/simulator updates.
- `mockups/headcount/`, `mockups/mvp-offerings/`, `mockups/offering-grid/`, `mockups/mvp-hardening/` sidebar label recuts.
- Protected `documents/mock-claims/{v2-events,ussd,headcount,mvp-offerings,offering-grid}.json` updated by protected-writer with owner signatures 2026-12-26; `documents/parity/events-implementation.md` gains the five 54–58 unbuilt rows; `documents/agents/protected-doc-reviews.json` records the five ACCEPT reviews.

Acceptance criteria:

1. Portal states cover the per-item flag/badge/warning, occurrence code panel/show-once/list/void with masked hints and redemptions copy, row overflow menus, and the Edit dialog checkbox; complete shell and 1440-wide captures; 1:1 compare to archived prior states; history/README updated.
2. USSD states cover `Events` menu label/titles, top-level `5 Event access`/`6 Exit`, code prompt, verified hub, scheduled sub-activity list and media list (182 and Nalo 120 where applicable), empty/fallback copy, basic GSM 03.38 and budgets; history/README/simulator updated.
3. Every signed image is recorded in the five catalogues with current hash and owner signature 2026-12-26 (or preserved older signature where unchanged), and the signature request named the absolute folders.
4. Protected-writer updated only the five catalogues; §10a reviewer accepted the exact text; `protected-doc-review.test.ts`, `mock-claims.test.ts` and `events-implementation.test.ts` pass; no spec/src/ui/tests/package change by the mock-builder.

## Verification

| Gate                  | Command                                                   | Result                                                                                  |
| --------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| docs gate             | `node scripts/verify.mjs docs`                            | PASS 4/4 — `gate-run 2026-12-25T19:36:24.205Z` (pre-signature round doc)                |
| mock shell/capture    | `shell-check v2-events`; capture scripts                  | PASS: 55/55 shell; all captures stable on rerun; USSD 70 shots; console assertions pass |
| meta after catalogues | `npx vitest run tests/meta/mock-claims.test.ts`           | PASS 77/77                                                                              |
| meta parity           | `npx vitest run tests/meta/events-implementation.test.ts` | PASS 4/4 (five 54–58 ledger rows added)                                                 |
| meta protected docs   | `npx vitest run tests/meta/protected-doc-review.test.ts`  | PASS after five ACCEPT records appended (3 meta files 88/88 pass)                       |
| full meta             | `npx vitest run tests/meta`                               | PASS 16 files / 295 tests                                                               |

gate-run 2026-12-26T06:08:25.160Z profile=docs steps=4/4 lines=4 bytes=736

## Git writes

| Brief | Actor    | Verb   | Variant                             | Reason                                                                             |
| ----- | -------- | ------ | ----------------------------------- | ---------------------------------------------------------------------------------- |
| 1     | `parent` | branch | fallback after git-executor refusal | owner said "Or mock round" without a literal branch verb; mock round worktree cut  |
| 2     | `parent` | commit | fallback after git-executor refusal | round doc must be committed before mock-builder writes; owner said "Or mock round" |

## Mock sign-off

Owner **signed all states 2026-12-26** ("all signed") after the final signature request. Absolute folders named:
`mockups/v2-events/`, `mockups/ussd/`, `mockups/headcount/`, `mockups/mvp-offerings/`, `mockups/offering-grid/`, `mockups/mvp-hardening/` under `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\`.

Protected-writer updated the five catalogues; §10a reviewer (`ollama-cloud/mistral-large-4`) returned **ACCEPT** (no P1/P2) and the five reviews are recorded in `documents/agents/protected-doc-reviews.json`.

| Surface            | Mock (representative; full per-state hashes in catalogues) | Capture                  | sha256 (representative) | Signer | Date       | Verdict |
| ------------------ | ---------------------------------------------------------- | ------------------------ | ----------------------- | ------ | ---------- | ------- |
| Portal Media tab   | `mockups/v2-events/47-occurrence-media.png`                | live baseline in Round B | `4b290301…d6b83`        | owner  | 2026-12-26 | signed  |
| Portal show-once   | `mockups/v2-events/55-event-access-code-issued.png`        | live baseline in Round B | `f9bee2af…195d`         | owner  | 2026-12-26 | signed  |
| Portal masked list | `mockups/v2-events/56-event-access-code-list.png`          | live baseline in Round B | `1e26f178…5c0d`         | owner  | 2026-12-26 | signed  |
| Portal row menu    | `mockups/v2-events/58-media-row-menu.png`                  | live baseline in Round B | `7a9d24dd…0f0f`         | owner  | 2026-12-26 | signed  |
| USSD menu          | `mockups/ussd/01-anonymous-main.png`                       | n/a - mock catalogue     | `bff657b6…4a67`         | owner  | 2026-12-26 | signed  |
| USSD Titles        | `mockups/ussd/08-activities-today.png`                     | n/a - mock catalogue     | `d5f35628…330c`         | owner  | 2026-12-26 | signed  |
| USSD verified flow | `mockups/ussd/63-access-code.png`                          | n/a - mock catalogue     | `4af8e320…f872`         | owner  | 2026-12-26 | signed  |
| Legacy sidebar     | `mockups/headcount/01-read-first.png`                      | n/a - legacy set         | `52267cd0…d4d2d`        | owner  | 2026-12-26 | signed  |

Catalogue counts: `v2-events` 12 states (47–58; 5 new); `ussd` existing 3 re-pinned + presbyter-main/activities-today/activities-week + 7 new 63–67 access states; `headcount` 3 catalogued states re-pinned; `mvp-offerings` 6 reference states re-pinned; `offering-grid` 11 states re-pinned (`12-narrow` unchanged signed 2026-11-15). `63`–`67` were first signed 2026-12-25 and re-signed in the final set 2026-12-26. Older uncatalogued/stale pins remain as backlog.

## Mock parity

USSD handset states are mock-catalogue signed (no Playwright baseline for the handset mock set). Portal states 47–58 have live baseline recapture and copy/fixture parity in Round B; no live baseline was changed here. 1:1 comparisons: portal 47–58 vs archived previous versions (table band/panel/dialog deltas as recorded in `mockups/v2-events/history.json` and `1to1-*` sheets); USSD 01/02/03/44 diff only the menu-line box; 08/09 diff only the title line; legacy sets differ by 350 pixels in a 55×10 sidebar-label box except `mvp-hardening` (no history file; recut also refreshed a stale footer, five `01-active-offerings*` restored untouched).

## Acceptance

| Criterion | Met | Evidence                                                                                                                | Verdict  |
| --------- | --- | ----------------------------------------------------------------------------------------------------------------------- | -------- |
| AC1       | yes | `mockups/v2-events/` 47–58 + README/history; shell-check 55/55; capture stable                                          | ACCEPTED |
| AC2       | yes | `mockups/ussd/` 01/02/03/08/09/44 + 63–67; simulator/README/history; 182/120 guard                                      | ACCEPTED |
| AC3       | yes | five catalogues updated and hashes verified; owner signature 2026-12-26; absolute folders named                         | ACCEPTED |
| AC4       | yes | protected-writer touched only five catalogues; §10a ACCEPT (mistral-large-4); meta tests pass; parity ledger rows added | ACCEPTED |

## Review

Seat: consistent - Implementer row records the mock-builder dispatch (`worker cline-pass/cline-pass/deepseek-v4.1-flash-1017`) and parent integration; §10a protected-catalogue review by off-peak `reviewer-pro` `ollama-cloud/mistral-large-4` returned ACCEPT; no worker code slice, source or UI change is claimed in this round.

## Deviations

- Mock round worktree `wt-verify-mocks` is cut from `b46f08f8`, before PR #396/#397 and the menu-label amendment `2bdf2d9`; the mock files are file-disjoint from Round A (src/tests/API), but merge sequencing must include `2bdf2d9` so the Events label / access.activities glossary key lands before Round B.
- Owner instructed "Or mock round"; this slice ran alongside Round A so signed drawings were ready before Round B.
- `55` show-once plaintext changed `482913` → `482911` in the mock so the owner-approved hint `48***1` is true; no real code or token is represented.
- `mvp-hardening` has no history file; its recut also refreshed a stale footer (five `01-active-offerings*` images restored untouched). Legacy sets `headcount`/`mvp-offerings`/`offering-grid` recut only the sidebar label `Activities` → `Events`; pre-existing stale pins/missing files remain backlog items, untouched.
- `documents/parity/events-implementation.md` gained five unbuilt ledger rows 54–58 so `events-implementation.test.ts` passes; `protected-doc-reviews.json` appended five ACCEPT entries after the §10a review.
