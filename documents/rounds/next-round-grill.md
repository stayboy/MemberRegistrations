# Round - next-round-grill

|                        |                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "grill on next round of work" (2026-12-17); grill seat writing the frontier |
| Tier                   | 1 — pending grill (Q1 settles it)                                                        |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                          |
| Base                   | `a70dd1b`                                                                                |
| Review rounds          | 0                                                                                        |
| Gate runs in parent    | 1                                                                                        |
| Spec                   | whatever the chosen next round amends; this doc only selects it                          |
| Workers                | `single`                                                                                 |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                  |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                        |

## Context

The owner asked to grill on the **next round of work** (2026-12-17), after confirming U4 is done.

U4 status: **done.** U4a (#349, the plan page made whole), U4b (#356, the composer and its doors), and the
chained follow-ons — template-revisions pane (#354), publish summary + required reason (#352),
publish-opening UI (#357), Reasons catalogue page + editor (#358) — are merged. What U4 left behind is
deferred P3 notes and a few owed backlog rows.

Remaining candidates (from `documents/backlog.md` unless named otherwise):

- **Deferred P3 batches:** `U4b composer deferred P3s`, `Publish door deferred P3s` (round 1),
  `Reasons-page deferred P3s`, `CI gating P3s` (the last: `AGENTS.md` §7 prose to name the
  mock-claims trigger).
- **CI saving (round ci-path-aware-gating Q13):** the no-op UI lanes still run `npm ci` unconditionally
  and `ui-e2e` rebuilds the bundle `ui` already built — measured ~2–3 min per docs-only PR left on the
  table.
- **Publish path:** no Docker Hub credential (override in force, S3 flier path unproven), and the publish
  seat returned `shell-permission-denied` on both rungs (the parent route was a recorded Q8 departure).
- **Notifications programme:** parity ledger; plan-scoped preview door on the Poster designs panel;
  AC-84 per-event isolation unwitnessed; plans landing coverage reason; plan preview fidelity (share the
  renderer, give every block its html); `sms_max_segments` field and template save cap; click-to-insert
  palette rollout beyond the reason editor; adaptive `@` insertion at cursor (grill refinement).
- **Capture drift:** three pre-existing screens (`notifications-plans`,
  `notification-plan-not-revised`, `notification-plan-cancel`) need a re-shoot/recalibration.
- **Owed backlog rows from publish-opening:** series unarchive AC-110 UI, pre-act reach read, plan-page
  `counts.sms` vs `smsReach` guard mismatch.
- **Release/ops:** production cutover, secrets, release tag, provider configuration, acceptance-page
  hosting, backup/restore drill, alerting, smoke/rollback runbook.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                    | Basis                                                                                                                                       |
| ----------- | -------------- | -------- | ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | 2026-12-17     | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answering | Free opencode rung disabled for the day (usage limit); the clock is past 18:00, so off-peak order puts the ollama rung first among the paid |

## Grill

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-17T19:58:19.799Z profile=fast steps=4/4 lines=4 bytes=712

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet.

## Deviations

- The round opens on the owner's word "grill on next round of work" (2026-12-17). No code changes; this
  doc only selects the next round through the owner's answers.
