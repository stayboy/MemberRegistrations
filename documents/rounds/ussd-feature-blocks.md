# Round - ussd-feature-blocks (round 3: admin USSD feature blocks + Coming up list)

|                        |                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — slice implemented, gates green, Tier 2 ACCEPT (2026-12-23); owner push/pr/merge words pending                      |
| Tier                   | 2 — migration + wire contract + USSD flow + independent review                                                            |
| Mode                   | `attended` (gates named by the owner's word; verbs wait for separate words)                                               |
| Base                   | `78e478b` (merged `main` after PR #388)                                                                                   |
| Review rounds          | 1 (spec `member-notifications-spec` APPROVED as amended 2026-12-22; §2 reviews ACCEPT on the amendments)                  |
| Gate runs in parent    | 1                                                                                                                         |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED as amended 2026-12-22)                           |
| Workers                | `single`                                                                                                                  |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (slice); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                         |

Worktree `wt-notif-r3`, branch `feat/ussd-feature-blocks`, cut from `78e478b` (rounds 1–2 merged;
round worktrees removed).

**Window note (owner, 2026-12-22):** round opened in the peak window (12:45 local). Peak runs to
18:00 local; every dispatch after 18:00 picks from the off-peak ranking (worker paid rung
`ollama-cloud/deepseek-v4.1-flash:1214`, reviewer lead `ollama-cloud/mistral-large-4`,
protected-writer `ollama-cloud/deepseek-v4.1-flash:1017`, grill paid rungs windowed behind the free
1214 serving). Free rung was exhausted today (disabled for the day) at the round-2 merge.

## Context

Build round **3 of 3** of the approved member-notifications spec. This slice closes the programme:

- **Admin USSD feature blocks:** blockable set = the seven top-level USSD domains (Offerings,
  Activities, Attendance, Welfare, Notifications, Profile, Register). Any authenticated officer
  (V2 has no admin role) may block/unblock a domain church-wide with a **required reason**;
  current state + append-only `ussd_feature_block_events` audit (feature, blocked flag, actor,
  reason, timestamp), readable on the officer surface. Blocked domains are omitted from the
  member menu (remaining keys renumber); a stale session submitting inside a blocked domain gets
  `error.feature_blocked` ("Not available. Ask the office.") and returns to the main menu. The
  budget reason is never shown to members. Blocks are manual policy, independent of service-plan
  caps; `USSD_ENABLED` remains the only global off switch.
- **Coming up list (read-only):** event-plan sends become visible to the member in USSD as a
  read-only list (member-date notices included), promised in round 2's Q17. Placement is the
  round's open item (below).

Out of scope: automatic plan-driven USSD degradation (blocks are manual policy), the monthly
USSD session cap writer (SP-FR-4 gate when built), officer celebrations digest (backlog).

## Gates §17 must name

1. **Migration:** current-state block table + append-only `ussd_feature_block_events` audit
   (additive, both drivers).
2. **Wire contract:** officer block/unblock/list routes + USSD menu omission and
   `error.feature_blocked` responses — regenerated `openapi.json`.
3. **USSD review:** feature-block menu behaviour and the Coming up list go through the named
   review alongside the Tier 2 code review.

**Neither the migration nor the wire half may be dispatched until the owner's word names them**
(§17); the USSD review runs in the round either way once named.

**Owner word 2026-12-22: "Name all three (Recommended)" — migration, wire and USSD review all named; dispatch authorised (Coming-up placement grill first).**

## Open item requiring a grill (§2)

The Coming up list's **placement and content** (which screen, which sends, pagination, ordering)
was deferred to this round without a settled home. Per §2 every open question is settled by a
grill round: when the gates are named, a `grill-flash` round maps the placement frontier before
the slice dispatches, unless the owner answers directly.

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                                |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| worker           | 2026-12-22     | peak   | `worker-flash`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | free rung exhausted today (disabled for the day) → peak paid 1214 rung               |
| reviewer         | 2026-12-22     | peak   | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro`                     | peak lead mimo pro (owner, 2026-12-21); off-peak lead is mistral-large-4 after 18:00 |
| protected-writer | 2026-12-22     | peak   | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | peak provider order; needed for mock-claim catalogue additions (§10a)                |

## Mocks (R6 before close)

States to cut and get the owner's signature on: blocked-domain member menu (domain hidden, keys
renumbered), stale-session `error.feature_blocked` notice, officer block/unblock screen with
required reason + audit list, and the Coming up list once its placement is settled. Catalogue
entries are protected (`documents/mock-claims/*.json`): written through `protected-writer`,
reviewed under §10a, hash re-pinned in one commit. Reminder-related states keep the group-folder
convention (`mockups/ussd/reminders/`).

## Mock sign-off

| Mock                                               | State                       | Coverage          | Basis                                                       |
| -------------------------------------------------- | --------------------------- | ----------------- | ----------------------------------------------------------- |
| `mockups/ussd/66-blocked-member-menu.png`          | blocked-member-menu         | signed 2026-12-22 | silent absence, keys renumbered                             |
| `mockups/v2-shell/30-admin-ussd-menu.png`          | 30-admin-ussd-menu          | signed 2026-12-22 | Admin landing, parent+child selection, batch history        |
| `mockups/v2-shell/30b-admin-ussd-menu-confirm.png` | 30b-admin-ussd-menu-confirm | signed 2026-12-22 | dialog enumerates all selected, deselect, growth + backdrop |
| `mockups/v2-shell/30c-admin-ussd-menu-blocked.png` | 30c-admin-ussd-menu-blocked | signed 2026-12-22 | post-bulk success                                           |
| `mockups/ussd/48-inbox.png`                        | inbox                       | signed 2026-12-22 | 7 Upcoming, 120 trim (114/120)                              |
| `mockups/ussd/49-inbox-empty.png`                  | inbox-empty                 | signed 2026-12-22 | 7 Upcoming                                                  |
| `mockups/ussd/reminders/71-upcoming.png`           | upcoming                    | signed 2026-12-22 | Upcoming list                                               |
| `mockups/ussd/reminders/72-upcoming-empty.png`     | upcoming-empty              | signed 2026-12-22 | Nothing upcoming                                            |

Mock coverage: claimed 8 (round-3 states signed 2026-12-22) · e2e-only 0 · deferred 0 · prose 0

## Grill

Spec frontier settled by the spec round + three grill rounds (life-events, reminder-entry,
funeral/wedding/naming). The Coming up placement above is this round's single open item (grill or owner
direct answer); the owner's gate naming is the other open item.

## Plan

**Granularity delta (2026-12-22):** parent+child selection (not child-only strictly), per-screen audit, in-dialog enumeration/deselect/growth+backdrop, Upcoming rename, inbox 120 trim — drafted, §2 ACCEPT on `mistral-large-4`, **owner approved 2026-12-22**. Signed mocks catalogued (`b466d3e`). Worker slice next.

**Coming-up + landing amendment (2026-12-22):** grill Q17–Q24 + re-posed 1–8 all accepted; spec amended + §2 ACCEPT on `mistral-large-4`; **owner approved 2026-12-22**. Next: mock re-cuts (inbox 48/49, Coming up populated/empty, Admin landing/dialog/success/sidebar in v2-shell) for signature, then the worker slice (silent bulk blocks + Coming up). Silent-bulk amendment was §2-ACCEPTED earlier the same day.

Owner names the three gates → Coming up placement settled (grill or direct answer) → mocks cut
and signed (catalogue entries through `protected-writer` + §10a) → worker implements the slice
red-first → parent `verify:fast` + `smoke` (migration) → Tier 2 code review + USSD review →
owner words for push/pr/merge.

## Verification

Base (branch cut from merged `main` `78e478b`, 2026-12-22):

gate-run 2026-12-22T12:51:53.565Z profile=fast steps=3/4 lines=28 bytes=2785

That run lost 2 tests in `tests/api/notification-fanout.test.ts` to 15 s load timeouts (1996 passed / 2 failed / 82 skipped); isolated re-run: 1 file, 10/10 passed (2026-12-22).

Worker slice: `gate-run 2026-12-23T05:29:28.603Z profile=fast steps=3/4 lines=24 bytes=1686` — 2027 passed / 83 skipped / 1 failed (`event-audiences-migration` 15 s load timeout); isolated re-run 3/3 passed (4.01 s). Targeted backend 117 passed / 1 skipped; UI DOM AdminUssdMenuPage 9/9, router/OpenEnded 6/6, navigation 16/16; ui typecheck/lint/format PASS; openapi snapshot `--check` current.

Parent final gate: `gate-run 2026-12-23T05:40:22.572Z profile=fast steps=3/4 lines=19 bytes=1329` — `event-periods-write` failed at file load (`UNKNOWN: unknown error, read` in exceljs, 0 tests run under load; 2012 passed / 83 skipped), isolated re-run 1 file 16/16 passed (3.64 s).

PR #389 ui fix: `ui/src/assistant/routes.ts` gained the `/admin/ussd-menu` built descriptor the capability-bundle guard requires; `npm --prefix ui run test` 771 passed; worker verify:fast 3/4 with two 15 s load flakes isolated passing (`gate-run 2026-12-23T07:48:27.894Z`).

Parent `npm run smoke`: **PASS** (compiled server on PGlite, 2026-12-23).

## Acceptance

**ACCEPTED** by the parent at Tier 2 (2026-12-23) after independent review ACCEPT. Migration, wire and USSD gates named by the owner; three spec amendments (silent bulk blocking, Coming-up/Upcoming + portal landing, selection-granularity delta) each §2-ACCEPTED and owner-approved. Slice commit is the parent integration step; push, PR and merge await the owner's words.

Deferred / notes: officer reminder-verbs UI (PATCH-only), sessionless-pledge redesign, members birthday filter, inbox 48/49 label re-cut now done in this round; 67 notice state retired; P3 notes: per-row Upcoming evaluation round-trips (acceptable at 90-day caller-only scale), message row width 18→16 at 120 (signed frame trade).

## Review

Seat: consistent — Tier 2 + USSD review by `ollama-cloud/mistral-large-4` (off-peak `reviewer-pro` first rank, independent of worker `ollama-cloud/deepseek-v4.1-flash:1214`): **ACCEPT**, no P1/P2 findings; P3 notes recorded (per-candidate Upcoming evaluation queries at scale; 120 inbox row width 18→16 as signed). Earlier review attempt hit a worktree permission boundary; after the session moved into `wt-notif-r3` the full diff (22 modified + 10 new files) was reviewed against the approved spec, grill answers and signed catalogues. The named USSD review is satisfied by the same pass over the USSD flow and USSD mocks.

## Deviations

- Off-peak worker fallback: free opencode 1214 rung failed today (usage limit, disabled) → `ollama-cloud/deepseek-v4.1-flash:1214`; reviewer lead mistral-large-4. Session moved into `wt-notif-r3` before the Tier 2 review so the seat could read the round tree.
- Silent blocking supersedes the earlier `error.feature_blocked` notice (owner 2026-12-22); the 67 notice mock was retired pre-catalogue.

- Opened directly on the owner's "go onto round 3" (2026-12-22); round 2 merged (#388) and its
  worktree removed first.
