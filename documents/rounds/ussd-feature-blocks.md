# Round - ussd-feature-blocks (round 3: admin USSD feature blocks + Coming up list)

|                        |                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — granularity delta APPROVED (2026-12-22); worker slice in progress                                               |
| Tier                   | 2 — migration + wire contract + USSD flow + independent review                                                         |
| Mode                   | `attended` (gates named by the owner's word; verbs wait for separate words)                                            |
| Base                   | `78e478b` (merged `main` after PR #388)                                                                                |
| Review rounds          | 1 (spec `member-notifications-spec` APPROVED as amended 2026-12-22; §2 reviews ACCEPT on the amendments)               |
| Gate runs in parent    | 1                                                                                                                      |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED as amended 2026-12-22)                        |
| Workers                | `single`                                                                                                               |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1214 (slice, peak); parent opencode/muse-ember-1.1-free (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                      |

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

Base (branch cut from merged main 8e478b, 2026-12-22):

gate-run 2026-12-22T12:51:53.565Z profile=fast steps=3/4 lines=28 bytes=2785

That run lost 2 tests in ests/api/notification-fanout.test.ts to 15 s load timeouts (1996 passed / 2 failed / 82 skipped); isolated re-run: 1 file, 10/10 passed (2026-12-22).

Slice verification pending.

## Acceptance

Pending.

## Review

Seat: pending — the Tier 2 review (and the named USSD review) follows the slice.

## Deviations

- Opened directly on the owner's "go onto round 3" (2026-12-22); round 2 merged (#388) and its
  worktree removed first.
