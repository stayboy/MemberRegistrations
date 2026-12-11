# Round — notifications-deliveries-drawer

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                       |
| Tier                   | 2                                                                                                                          |
| Mode                   | `attended`                                                                                                                 |
| Base                   | `ff53a26`                                                                                                                  |
| Review rounds          | 1                                                                                                                          |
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

| Seat         | Picked (local) | Window | Class          | Candidate probed                                                          | Basis                                                                                          |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| grill-flash  | `2026-12-11`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered Grill round 1 | outside-window first rung after the #317 seats move; skill `grill-me` loaded by the seat first |
| worker-flash | `2026-12-11`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched (Leg 1)     | outside-window first rung after the #317 seats move                                            |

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

| Gate        | Command                                                                                        | Result  |
| ----------- | ---------------------------------------------------------------------------------------------- | ------- |
| verify:fast | `npm run verify:fast`                                                                          | pending |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`)                                                    | pending |
| check-round | `npm run check-round -- --files documents/rounds/notifications-deliveries-drawer.md`           | pending |
| ui gates    | `ui:lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build`, `ui:e2e`, axe, responsive     | pending |
| smoke       | `npm run smoke` (incl. the wire change)                                                        | pending |
| spec review | §2 behavioural spec review (`reviewer-pro`) + owner re-approval of the exact text, before code | pending |
| protected   | protected-text review of the exact signed catalogue bytes + record entry, before code          | pending |

gate-run 2026-12-11T00:57:35.986Z profile=precommit steps=4/4 lines=4 bytes=535

The precommit signature above is the open commit's gate, not the acceptance gate; the full `verify` signature replaces it at close.

## Mock sign-off

| Surface                         | Mock                                                            | Capture                                               | sha256                                                             | Signer | Date       | Verdict                                                            |
| ------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | ------ | ---------- | ------------------------------------------------------------------ |
| notifications-deliveries        | `mockups/notifications/27-notifications-deliveries.png`         | `ui/e2e/baseline/notifications-deliveries.png`        | (signed 2026-12-07)                                                | owner  | 2026-12-07 | `signed` — stands                                                  |
| notifications-member-inbox      | `mockups/notifications/34-notifications-member-inbox.png`       | `ui/e2e/baseline/notifications-member-inbox.png`      | `fc0211bfd4e8e790ec61dc0cb73c13b4fae2eb59588021f888baae902d6cd54a` | owner  | 2026-12-11 | `signed` — v12 two-tab re-cut (Inbox state)                        |
| notifications-member-deliveries | `mockups/notifications/34b-notifications-member-deliveries.png` | `ui/e2e/baseline/notifications-member-deliveries.png` | `715e6868980085822efbc439c62fd7b4aa9675c1082c9f37d7acb26621d93780` | owner  | 2026-12-11 | `signed` — new Deliveries-tab state                                |
| notifications-replay            | `mockups/notifications/35-notifications-replay.png`             | `ui/e2e/baseline/notifications-replay.png`            | (signed 2026-12-07)                                                | owner  | 2026-12-07 | `signed` — stands                                                  |
| notifications-retry-all         | `mockups/notifications/36-notifications-retry-all.png`          | `ui/e2e/baseline/notifications-retry-all.png`         | (signed 2026-12-07)                                                | owner  | 2026-12-07 | `signed` — stands                                                  |
| member-record (v2-shell `19`)   | `mockups/v2-shell/19-member-overview-collapsed.png`             | existing member-overview capture                      | `9bf7a0befc6025f23ab1679cf01afd789f5503d4ccbaf2f9d386c87c1168ea2d` | owner  | 2026-12-11 | `signed` — v22: swapped layout, sidebar panel, Inbox header button |
| member-record, no notifications | `mockups/v2-shell/19-member-overview-no-notifications.png`      | new capture                                           | `d9b026c33fcc4cea429a77c3723a4e131b4b36c870d0f3876e132b63eac80876` | owner  | 2026-12-11 | `signed` — v3 empty-standing state                                 |

## Review

**Spec review (2026-12-11, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT with P2s.** Stale message-search
references (N-12 standalone bullet, `/v1/notification-messages` route row), the `kind` query-string ambiguity,
and FR-51's missing grid-vs-drawer exclusion clause. **Confirmation (same seat): ACCEPT** — all four
reconciliations verified in the exact text; banner/Status flipped to APPROVED under the owner's all-yes.

Seat: consistent — plan review ACCEPT (2026-12-11, `ollama-cloud/deepseek-v4-pro:0813`): the base+feature split
is sound (§15 feature-vs-presentational, P-3's frame-vs-body discipline) and owner-directed; its P2s (commit
split, second `34` sign-off row, protected-writer naming, FR-51 wording) applied below.

## Git writes

`git-seat-budget: 12` (this round `1 branch + 12 commits + 1 push + 1 pr + 1 merge = 16 of 12` — the overrun is
the owner-refinement spec deltas (member-page entry, panel, Inbox button, indicators), each separately reviewed
and committed; the two catalogue files land in this one commit).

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
  retrofit).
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
- **Known build risk (panel grill, verified):** the signed `34` Inbox draws per-message channels the inbox read
  does not serve (`inboxFor` items carry no channels) — Leg 3 follows the wire (title/kind/date/state) and records
  the channel line as a mock correction at parity, unless Leg 1 finds a join worth its cost.
