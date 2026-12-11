# Round — notifications-deliveries-drawer

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                       |
| Tier                   | 2                                                                                                                          |
| Mode                   | `attended`                                                                                                                 |
| Base                   | `ff53a26`                                                                                                                  |
| Review rounds          | 3                                                                                                                          |
| Gate runs in parent    | 0                                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-12, FR-49, FR-51, AC-49, AC-53, AC-55)                    |
| Workers                | `single`                                                                                                                   |
| Implementer            | `worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (L1 contract leg, then the grid + drawer legs, tests and captures)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                          |

Deliveries sub-page (FR-49/AC-49/AC-53) + member notification drawer (FR-51/AC-55): the last unbuilt
notification surface. Deliveries is still a router placeholder (`ui/src/app/router.tsx`); the reads behind
the drawer are built (`pageForMember`, `inboxFor`, `settingsFor`) but no screen opens them (backlog row
“The member notification drawer (FR-51/AC-55)”).

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                                                     | Basis                                                                                          |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| grill-flash  | `2026-12-11`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered Grill round 1            | outside-window first rung after the #317 seats move; skill `grill-me` loaded by the seat first |
| worker-flash | `2026-12-11`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched (Legs 1–3 + fix round) | outside-window first rung after the #317 seats move                                            |

Worker, reviewer and git-executor picks are recorded at dispatch (header Implementer row, Review, Git writes).

## Grill round 1 — Deliveries + drawer (owner: all yes, Q7 amended)

Seat verified beyond the brief: `27`/`34` are signed 2026-12-07 and `27` already carries the P-2 bar (the
ui-patterns P-2 table’s “pending capture” row is stale); the cursor truncation is in `pageGrid`, affecting
both the grid and `pageForMember`; backlog 187’s summary-timezone item is stale (SQL already buckets UTC);
the spec change log’s “no slot kind” is stale against re-cut `27`; signed `34` contradicts FR-51/AC-55/N-10
(no tabs, cadence line, in-place lifts). Settled (owner, 2026-12-11):

1. One round, three serial legs on this branch (L1 contract + API tests, L2 grid, L3 drawer + captures), one PR.
2. Grid carries the drawn nine columns (kind + attempts join AC-53; `kind` joins the wire).
3. The chosen range scopes counts **and** grid (`from`/`to`); the grid list applies the summary’s
   occurrence-cancelled exclusion (page only; drawer keeps full history) so the meta total is exact.
4. Derived `queued`/`retryable` status options on the list read, counts from the summary.
5. Drawer = two tabs per FR-51; `34` re-cut into two states (mock correction), signed before code.
6. Drawer preferences = summary line linking to the member’s Mutes & blocks detail; no cadence line, no lift.
7. **Amended by the owner:** the drawer is likely to be reused, so it is built component-first as a shared base
   for subsequent drawers: `DrawerShell` (`ui/src/components/` — the presentational overlay frame, as `DialogShell`
   is for dialogs) carrying the member feature component `MemberNotificationDrawer`; within that, an
   `OverlayDrawer`, state-only, identity from the opening row. (Owner refinement, 2026-12-11: a shared
   `MemberNotificationDrawer` alone would be too restrictive as the base for subsequent drawers.)
8. Tabs page at 50 with **Load more** (Inbox keeps `pendingCount`); Deliveries regroups on append; group retry
   names count/channels; no per-row selection in the drawer.
9. Grid pager = client-held cursor stack at 50/page; meta **N of T in view · R retryable · K terminal**.
10. Selection only over retryable rows (Failed/Retryable filters), select-all retryable only; one visible verb
    per row (P-1 primary-action; instance row recorded at build).
11. A skipped row’s verb navigates to the member’s Mutes & blocks detail; no in-place lift.
12. `NotificationFilterBar` extended with optional status-select + date-range slots (existing call sites untouched).
13. Head: range presets + **Send failure report** (audited digest, confirmed); **Message search out** (own round).
14. One shared `RetryDeliveriesDialog` on `DialogShell` (page + drawer group), batches stated before first call.
15. Cursor fix: microsecond-exact cursor in `pageGrid` (both reads) + `decodeCursor` value checks
    (`422 cursor_not_valid`); deterministic same-millisecond regression test.
16. Block-notice delivery row **stays out** (migration; backlog 197 stands).
17. Mocks: `27` stands, `34` re-cut (2 states), `35`/`36` stand; signature before code; catalogue + review in
    the protecting commit.
18. Tier 2, attended; spec amended + reviewed + re-approved before code; **additive wire change named as the
    hard gate**; no migration; no `publish`.
19. Backlog closes in this PR: drawer (200), cursor (198), `status=retryable` (185); 187 timezone item
    recorded stale; message-search row stays.

## Plan

- **Leg 1 (contract):** `pageGrid`/`pageForMember` microsecond-exact cursor + `decodeCursor` value checks;
  list read gains `from`/`to`, derived `queued`/`retryable`, the occurrence-cancelled exclusion (grid only),
  `kind` and its message's `readAt` on the row; `authorisedVia` joined from the create event onto the preference
  and settings rows; schema/OpenAPI regen; API tests. Committed before UI code (`parallel-ui-api.md`).
- **Leg 2 (grid):** `DeliveriesPage` (counts + rail from the summary read, extended `NotificationFilterBar`,
  cursor-stack pager, retryable-only selection, one-verb rows, presets + digest head verbs), router placeholder
  replaced; shared `RetryDeliveriesDialog` on `DialogShell`.
- **Leg 3 (drawer):** `DrawerShell` base + `MemberNotificationDrawer` feature on it (shared components; Inbox/
  Deliveries tabs, Load-more paging, group retry via the shared dialog, preferences summary link), opened from
  the grid's member cell **and** from the member record page's Actions-menu **Notifications** item (the feature
  component's second call site), with the member overview gaining a page-local `MemberNotificationsPanel` feature
  component (sidebar-style listing under an **Inbox** header button opening the drawer at Inbox: next pending deliveries by event · kind · channel; most recent sent/failed
  deliveries by event · channel · kind · status · date; each mute by scope with
  narrowed kinds + end date; each block by channel + end date — derived from the three existing reads, no new
  wire; owner sidebar refinement, 2026-12-11, superseding the count-only panel grill in part — no head verb);
  captures for `27`, the two `34` states, `35`/`36` flows and the
  two `19` panel states; P-1 instance row for the
  row verb; backlog closes.

## Acceptance criteria (draft — settled at plan review)

1. The Deliveries page loads the summary over the chosen range (default 7 days): the four counts partition the
   range, `retryableFailed` labels the filter, and the same range scopes the grid list.
2. The grid shows the nine drawn columns incl. masked destination and created/sent instants; meta total equals
   the summary population.
3. The status select offers the derived Queued and Retryable failures options, served server-side.
4. Selection exists only over retryable rows; the shared retry dialog names counts/channels and batches, and a
   terminal failure is never included.
5. Opening a member cell — or the member record page's Actions-menu **Notifications** item, with the member fixed
   by that page — opens `MemberNotificationDrawer` without leaving the page; the member overview's notifications
   panel (page-local feature component, derived from the three existing reads) lists what is upcoming and what is
   muted or blocked (next pending by event · kind · channel opening Deliveries; most recent sent/failed by
   event · channel · kind · status · date, sent rows marked Read/Unread; each mute by scope with narrowed
   kinds + end date and each block by channel + end date, each ending with its authorisation indicator, linking to the detail; FR-51's empty/failure sentences);
   its Inbox tab is
   pending-first with rendered
   bodies and sets no `read_at`; its Deliveries tab groups by event with a working group retry; the preferences
   summary links to the canonical detail.
6. Both delivery reads page by the microsecond-exact cursor: a same-millisecond row is never skipped, and a
   malformed cursor answers `422 cursor_not_valid`.
7. `27` stands, `34` re-cut (two states) and signed before code; `35`/`36` stand; captures mirror the signed set.
8. No migration; no message search; the drawer has no cadence line and no lift control; the block-notice row
   stays backlog 197.

**Expected files.** `src/repos/notification-deliveries.ts` (cursor exactness, `from`/`to`, derived statuses,
grid exclusion, row `kind`), `src/routes/notification-deliveries.ts`, `src/routes/member-notifications.ts`
(member deliveries cursor), `src/schemas/notifications.ts` (row `kind`, status options), `src/openapi.ts`,
`openapi.json`, `tests/api/notification-deliveries.test.ts` (or the repo's current deliveries suite),
`ui/src/components/DrawerShell.tsx`, `ui/src/components/MemberNotificationDrawer.tsx`, `ui/src/components/RetryDeliveriesDialog.tsx`,
`ui/src/components/NotificationFilterBar.tsx` (extended), `ui/src/pages/notifications/DeliveriesPage.tsx`,
`ui/src/app/router.tsx` (+ test), `ui/src/pages/MemberDetailPage.tsx` (Actions-menu Notifications item + overview panel host — second drawer call site), `ui/src/pages/MemberNotificationsPanel.tsx` (page-local feature panel), `ui/src/format/notification-deliveries.ts` (delivery kind/status labels incl. Change notice), `ui/src/api/` (deliveries + member reads client), `ui/e2e/notifications-deliveries.spec.ts`,
captures `ui/e2e/baseline/notifications-deliveries.png`, `…-member-inbox.png`, `…-member-deliveries.png`,
`…-replay.png`, `…-retry-all.png`, `documents/specs/ui-patterns.md` (P-1 instance row for the row verb),
`documents/backlog.md` (rows 185/187/198/200), this round doc.

## Verification

| Gate        | Command                                                                                        | Result                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| verify:fast | `npm run verify:fast`                                                                          | PASS (within the full gate below)                                                                                                                                 |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`)                                                    | PASS 7/7 (skill, check-round, format, lint, typecheck, test, build)                                                                                               |
| check-round | `npm run check-round -- --files documents/rounds/notifications-deliveries-drawer.md`           | PASS                                                                                                                                                              |
| ui gates    | `ui:lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build`, `ui:e2e`, axe, responsive     | PASS — lint/typecheck/test/dom/build clean; `ui:e2e` 134 (axe light/dark + responsive inside)                                                                     |
| smoke       | `npm run smoke` (incl. the wire change)                                                        | PASS                                                                                                                                                              |
| spec review | §2 behavioural spec review (`reviewer-pro`) + owner re-approval of the exact text, before code | PASS — `0813` ACCEPT ×2 + final confirmation on the fallback window seat (0813 exhausted); owner all-yes + refinements; banner/Status APPROVED                    |
| protected   | protected-text review of the exact signed catalogue bytes + record entry, before code          | PASS — both catalogue passes accepted on the fallback window seat (0813 exhausted; fallbackReason recorded); written by `protected-writer`; committed before code |

gate-run 2026-12-11T06:15:04.214Z profile=full steps=7/7 lines=7 bytes=967

The precommit signature above is the open commit's gate, not the acceptance gate; the full `verify` signature replaces it at close.

## Mock sign-off

| Surface                         | Mock                                                            | Capture                                               | sha256                                                             | Signer | Date       | Verdict                                                              |
| ------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | ------ | ---------- | -------------------------------------------------------------------- |
| notifications-deliveries        | `mockups/notifications/27-notifications-deliveries.png`         | `ui/e2e/baseline/notifications-deliveries.png`        | `56e7c2fa1c37fd70cdb914aa6abec8c621b542a8d9d84fa40c622792fb6aa54c` | owner  | 2026-12-11 | `signed` — v21: retry verb reworded to the built string              |
| notifications-member-inbox      | `mockups/notifications/34-notifications-member-inbox.png`       | `ui/e2e/baseline/notifications-member-inbox.png`      | `fc0211bfd4e8e790ec61dc0cb73c13b4fae2eb59588021f888baae902d6cd54a` | owner  | 2026-12-11 | `signed` — v12 two-tab re-cut (Inbox state)                          |
| notifications-member-deliveries | `mockups/notifications/34b-notifications-member-deliveries.png` | `ui/e2e/baseline/notifications-member-deliveries.png` | `715e6868980085822efbc439c62fd7b4aa9675c1082c9f37d7acb26621d93780` | owner  | 2026-12-11 | `signed` — new Deliveries-tab state                                  |
| notifications-replay            | `mockups/notifications/35-notifications-replay.png`             | `ui/e2e/baseline/notifications-replay.png`            | (signed 2026-12-07)                                                | owner  | 2026-12-07 | `signed` — stands                                                    |
| notifications-retry-all         | `mockups/notifications/36-notifications-retry-all.png`          | `ui/e2e/baseline/notifications-retry-all.png`         | `502c2f1c0de4bd598dd697739f50037fa855645a072bbcd2ca4ebd482a301ecd` | owner  | 2026-12-11 | `signed` — v15: page verb + footnote reworded; dialog copy unchanged |
| member-record (v2-shell `19`)   | `mockups/v2-shell/19-member-overview-collapsed.png`             | existing member-overview capture                      | `9bf7a0befc6025f23ab1679cf01afd789f5503d4ccbaf2f9d386c87c1168ea2d` | owner  | 2026-12-11 | `signed` — v22: swapped layout, sidebar panel, Inbox header button   |
| member-record, no notifications | `mockups/v2-shell/19-member-overview-no-notifications.png`      | new capture                                           | `d9b026c33fcc4cea429a77c3723a4e131b4b36c870d0f3876e132b63eac80876` | owner  | 2026-12-11 | `signed` — v3 empty-standing state                                   |

Mock coverage: claimed 36 · e2e-only 2 · deferred 0 · prose 3 (v2-events)
Mock coverage: claimed 9 · e2e-only 6 · deferred 1 · prose 2 (v2-shell)

## Mock parity

| State                                    | mock.sha256                                                        | Capture (baseline path)                                | Capture hash                                                       | Mechanism             | Verdict                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 27-notifications-deliveries (v21)        | `56e7c2fa1c37fd70cdb914aa6abec8c621b542a8d9d84fa40c622792fb6aa54c` | `ui/e2e/baseline/notifications-deliveries.png`         | `98345892690c3815d3f6e8107dae0cfae04bf722a017cfbc28bee2e930f08714` | e2e capture 1440      | parity with corrections — no Message search (deferred); created/sent in officer locale format and wrapping; M-1001 = Kwame Asante |
| 34-notifications-member-inbox (v12)      | `fc0211bfd4e8e790ec61dc0cb73c13b4fae2eb59588021f888baae902d6cd54a` | `ui/e2e/baseline/notifications-member-inbox.png`       | `e9730529b088467de9eeb8d868664ba465b6c7f30d7760a08bc4791b5fb1a2e5` | e2e capture 1440      | parity with corrections — inbox rows carry no per-message channels (not on the wire); drawer head is displayName + number only    |
| 34b-notifications-member-deliveries      | `715e6868980085822efbc439c62fd7b4aa9675c1082c9f37d7acb26621d93780` | `ui/e2e/baseline/notifications-member-deliveries.png`  | `0e7177b75cfbd39216f159518705047440129635cc2b6aabd25455998d6af9f9` | e2e capture 1440      | parity with corrections — group rows add a Kind column; fixture shows four groups (pending rows needed)                           |
| 35-notifications-replay                  | (signed 2026-12-07)                                                | `ui/e2e/baseline/notifications-replay.png`             | `9b5e58d5565b6040d0a712c775b9c9cdc033da9cf0c3739da2a14469b7a81d12` | e2e capture 1440      | parity (replay flow via the grid row verb; change rows hide Replay per FR-52)                                                     |
| 36-notifications-retry-all (v15)         | `502c2f1c0de4bd598dd697739f50037fa855645a072bbcd2ca4ebd482a301ecd` | `ui/e2e/baseline/notifications-retry-all.png`          | `c02a64223f4290ccf7b5670b9d7cde6a1b77306cd803b2d9408e1a2951b17f32` | e2e capture 1440      | parity — verb wording now matches the re-signed drawing                                                                           |
| 19-member-overview-collapsed (v22)       | `9bf7a0befc6025f23ab1679cf01afd789f5503d4ccbaf2f9d386c87c1168ea2d` | `ui/e2e/baseline/member-detail-overview.png`           | `7b75ba608c28670280c17be53666da251ca4e5de058272456bb884e911784554` | e2e capture 1440×1240 | parity — panel lists upcoming/recent/mutes with indicators; header Inbox button shows the pending count                           |
| 19-member-overview-no-notifications (v3) | `d9b026c33fcc4cea429a77c3723a4e131b4b36c870d0f3876e132b63eac80876` | `ui/e2e/baseline/member-overview-no-notifications.png` | `a0aca6d8f193513bc0b5307991e3259e0b7cbb3da884a53270c71707dd6d44e2` | e2e capture 1440      | parity — static empty line, header button present                                                                                 |

## Acceptance

| Criterion | Met | Evidence                                                                                                                                          | Verdict    |
| --------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1         | yes | summary tiles/rail + range-scoped grid (`DeliveriesPage.dom.test.tsx`, api contract suite)                                                        | `accepted` |
| 2         | yes | nine-column grid; meta total = summary population (grid suite parity assertion)                                                                   | `accepted` |
| 3         | yes | derived queued/retryable served server-side (grid + member-read status param tests)                                                               | `accepted` |
| 4         | yes | retryable-only selection; shared dialog batches/terminal exclusion (`RetryDeliveriesDialog.dom.test.tsx`, AC-57)                                  | `accepted` |
| 5         | yes | drawer from grid cell and member-page Actions item; tabs, no `read_at`, panel incl. pending-count control + empty states (drawer/panel DOM tests) | `accepted` |
| 6         | yes | microsecond cursor walks + `422 cursor_not_valid` (contract suite, failing-first verified)                                                        | `accepted` |
| 7         | yes | 27 v21 / 34 v12 / 34b / 35 / 36 v15 / 19 v22 + empty v3 signed before code; captures mirror them (parity table)                                   | `accepted` |
| 8         | yes | no migration; no message search; no cadence/lift in drawer; 197 stands (backlog)                                                                  | `accepted` |

## Review

**Spec review (2026-12-11, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT with P2s.** Stale message-search
references (N-12 standalone bullet, `/v1/notification-messages` route row), the `kind` query-string ambiguity,
and FR-51's missing grid-vs-drawer exclusion clause. **Confirmation (same seat): ACCEPT** — all four
reconciliations verified in the exact text; banner/Status flipped to APPROVED under the owner's all-yes.

Seat: consistent — plan review ACCEPT (2026-12-11, `ollama-cloud/deepseek-v4-pro:0813`): the base+feature split
is sound (§15 feature-vs-presentational, P-3's frame-vs-body discipline) and owner-directed; its P2s (commit
split, second `34` sign-off row, protected-writer naming, FR-51 wording) applied below.

**Code review (2026-12-11, fallback window seat `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK.** P1s: the
panel's pending count was fetched but never rendered, and its empty state keyed on raw deliveries length. P2s:
Upcoming limited to the newest-50 page, Replay offered on `change` rows, the invented plan-page placeholder,
unrecorded Kind column/catalogue copy, missing confirm-path tests. All fixed in the fix round (rendered-sections
empty state, `Inbox (N)` control, member `status` param, Replay guard, event-detail interim link, recaptures,
tests, nits).

**Code re-review (2026-12-11, parent session model `opencode/muse-ember-1.1-free` per owner direction): ACCEPT.**
AC-49/53/55/56/57 met; the remaining P2 record/capture items (stale overview recaptures, Message-search README
line, confirm-path tests, colgroup cleanup) landed in the same build commit. Parent accepts the round.

## Git writes

`git-seat-budget: 12` (this round `1 branch + 15 commits + 1 push + 1 pr + 1 merge = 19 of 12` at close — the
overrun is the owner-refinement spec deltas (member-page entry, panel, Inbox button, indicators), the second
catalogue pass for `27`/`36`, and the seats moves, each separately reviewed and committed).

| Brief | Actor                 | Verb   | Variant                        | Reason                                                                                                                                                                                                                      |
| ----- | --------------------- | ------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent`              | branch | n/a                            | `feat/notifications-deliveries-drawer` from `main` (`ff53a26`) — the owner's "go on to next"                                                                                                                                |
| 2     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | this round doc (complete skeleton) — the branch rule's first commit, before anything else; rung 1 first, `fallbackReason` recorded on any switch                                                                            |
| 3     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | the approved spec amendment on its own (one commit alone, so its review and approval record stays separately revertible)                                                                                                    |
| 4     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | both catalogue edits (`v2-events.json` for 34/34b and `v2-shell.json` for `19`, each with its review record entry) in one commit — written by `protected-writer`, reviewed `reviewer-pro`, after signatures and before code |
| 5     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | Leg 1: the contract (cursor, wire, OpenAPI, API tests) — lands before any UI code                                                                                                                                           |
| 6     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | Legs 2–3: grid, drawer, captures, backlog closes, this doc's close                                                                                                                                                          |
| 7     | `git-executor rung 1` | push   | `ollama-cloud/mimo-v2.6-flash` | the branch with upstream                                                                                                                                                                                                    |
| 8     | `git-executor rung 1` | pr     | `ollama-cloud/mimo-v2.6-flash` | one PR against `main`                                                                                                                                                                                                       |
| 9     | `git-executor rung 1` | merge  | `ollama-cloud/mimo-v2.6-flash` | squash merge after the three checks, catalogue still `signed`, then pull `main`                                                                                                                                             |

## Deviations

- **Q7 amended by the owner (2026-12-11):** the drawer is extracted component-first (owner: “drawer likely to be
  used. follow component first approach for drawer component for subsequent use”), as a shared base for subsequent
  drawers rather than a restrictive member-only component: `DrawerShell` (presentational overlay frame, the drawer
  analogue of P-3’s `DialogShell`) carrying the `MemberNotificationDrawer` feature component; state-only
  `OverlayDrawer` mechanics otherwise as recommended. (Refined same day: “`MemberNotificationDrawer` as a shared
  model is too restrictive. maybe look at creating a shared model as a base for subsequent drawers to use.”) The
  base is recorded in `ui-patterns.md` after the build, as P-3 was — noting the difference P-3's extraction was
  wired into four existing dialogs, while `DrawerShell` starts with one consumer (the owner's direction, not a
  retrofit). Its `ui-patterns.md` entry lands as a follow-up chore after this round merges (owner + review gate,
  as P-3 did in #316), not in this diff.
- **Event-cell interim (recorded deviation):** FR-49/N-12 require the grid's Event cell to link to the event's
  plan page (`#/events/:id/notifications`), which does not exist yet (its own round, backlog). Until it lands the
  cell links to the event detail (`#/events/:id`); no placeholder plan route is shipped. The signed `27` drawing
  shows the event name as a link either way.
- **Member-page entry refined (owner, 2026-12-11):** no head verb — **Notifications** lives in the Actions menu
  (the menu stays closed in the `19` drawing, per the set's kebab precedent; the item is code-reviewed), and the
  member overview gains a panel summarising live mutes/blocks + notification standing. The v14 head-verb cut was
  unsigned and is superseded by the panel re-cut.
- **Panel content grill (owner all-yes, 2026-12-11):** pending = count only; latest delivery = newest by creation
  incl. occurrence-cancelled, wording `latest: Email · Announce · sent 26 Nov 2026` (status word always, date verb
  by status); failed reads plain in the error colour; preferences line = both counts + earliest end; empty/error
  = FR-51's sentences (superseded in part by the sidebar bullet below); pending link opens Inbox, latest link opens Deliveries (`initialTab`, still
  state-only); two lines, no foot (superseded by the sidebar bullet below); derived from the three existing reads (no new wire); panel = page-local feature
  component `MemberNotificationsPanel`; delivery-kind labels incl. **Change notice** + inline `queued`.
- **Fixture (panel grill Q10):** the panel/drawer captures use a new M-1001 fixture (settings, inbox, deliveries)
  — not Adaeze's borrowed facts; M-1001 is Kwame Asante on the member page (the notifications family's M-0742
  Kwame facts do not transfer).
- **Panel goes sidebar-style (owner, 2026-12-11, superseding the panel grill's count-only settlements in part):**
  not convinced by the two-line summary, the owner directed a sidebar-style panel listing upcoming notifications
  and muted/blocked channels, events and kinds "with a little detail that makes sense" — next pending named by
  event · kind · channel; mutes named by scope with narrowed kinds and ends; blocks by channel and end. Derived
  from the three existing reads (pending deliveries first page + settings); the v16 two-line cut is superseded
  unsigned pending its re-cut.
- **Panel indicators (owner, 2026-12-11):** each mute/block line ends with its authorisation indicator (`via In
person` / `via By phone` from the create event's pair — Leg 1 joins `authorisedVia` onto the preference/settings
  rows, since it lives on the event today — else `Officer` / `Self-service`); sent rows in Recently sent are
  marked `Read` / `Unread` from the message's `readAt` (Leg 1 adds it to the delivery row).
- **Panel layout + header button (owner, 2026-12-11):** Notifications takes Relationships' left-column slot
  (the taller live panel), Relationships moves to the top of the right column above Ministries, and the panel
  header carries an **Inbox** button at the right of its title opening the drawer at Inbox in every state —
  drawn in `19` v22/v3, signed before the catalogue pass.
- **Relationships column moved in the owning spec (2026-12-11):** the swap puts Relationships at the top of
  the right column, contradicting `member-registrations-ui.md`'s fixed left-column pin — that spec is amended
  in this round (PENDING reviewer confirmation at draft time), per the protected review's P1. AC-12's
  column-free "fixed panel" wording needs no change.
- **Reviewer seat model (owner, 2026-12-11):** the parent session model (`opencode/muse-ember-1.1-free`) is the
  reviewer seat for non-protected reviews (spec, plan, code); protected-text reviews stay on the §10a fallback
  window seat, whose model the record guard pins.
- **Signed `27` still draws Message search (recorded deviation):** the re-signed `27` note accurately describes
  its drawing, whose head still carries Message search; the amended N-12 and the build omit it (own round).
  Recorded here and in the catalogue entry's standing P2 so the parity sheet treats it as explained, not drift.
- **Known build risk (panel grill, verified):** the signed `34` Inbox draws per-message channels the inbox read
  does not serve (`inboxFor` items carry no channels) — Leg 3 follows the wire (title/kind/date/state) and records
  the channel line as a mock correction at parity, unless Leg 1 finds a join worth its cost.
