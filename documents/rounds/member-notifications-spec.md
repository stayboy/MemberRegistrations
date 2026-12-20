# Round - member-notifications-spec (member-chosen reminder calendars)

|                        |                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner directed a `to-spec` + grill pass on member notification schedules (2026-12-20); grill next |
| Tier                   | 1 — design/spec round; no code until the spec is approved                                                |
| Mode                   | `attended` (owner\'s answers settle the grill; approval is a separate word)                              |
| Base                   | `a3279be`                                                                                                |
| Review rounds          | 0                                                                                                        |
| Gate runs in parent    | 1                                                                                                        |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (DRAFT, this round)                       |
| Workers                | `single`                                                                                                 |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (spec synthesis, integration)`                             |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                        |

## Context

The owner asked (2026-12-20): a member who finds the notification schedule unsuitable — or who
needs more, at a paid request — should be able to define their own calendar for an event; a pledge
against an event offering or a standalone offering is the typical case where a member has a
preferred schedule. Direction: take this and the related earlier findings through `to-spec` and a
grill to identify missed features.

Findings the draft rests on (verified 2026-12-20 in the worker-crash round context):

- Pledge reminders are **inserted but never sent**: creation writes three SMS rows (−7d, due, +7d;
  past ones cancelled), officers can add deduped rows, the worklist reads `nextReminder` — and no
  dispatch path exists. `runNotificationTick` sweeps only slot instances and pending deliveries.
- The events-offerings spec already decides the shape: reminders at −7/0/+7, **opt-out and quiet
  hours** (Q6, NFR-8), delivery deferred to "the delivery integration" — this spec is that
  integration.
- Member-side controls partly exist: cadence (`all`/`essential`/`minimal`, officer-set in the
  drawer; the spec marks the member surface historical/superseded 2026-12-10), event/period mutes
  (30/90/365d, inbox still written), channel blocks self-service via USSD (N-10).
- **Personal notifications do not exist**: no per-member one-off reminder concept; per-member
  personalisation beyond the closed variable set is excluded; user-defined variables are a backlog
  row.
- The notifications spec explicitly excludes "Unifying the pledge `reminders` table or birthday
  wishes with this pipeline" — this spec keeps reminders their own rows and shares only the
  dispatcher seam, so it does not reverse that exclusion.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed | Basis                                 |
| ----------- | -------------- | -------- | ------------- | ---------------- | ------------------------------------- |
| grill-flash | pending        | off-peak | `grill-flash` | —                | Free rung first per class at dispatch |

## Grill

Pending the grill seat's missed-feature pass.

## Plan

Grill → amend spec → reviewer pass → owner approval → build rounds (dispatch first, then member
schedule editing, then personal notifications) each behind their own gates.

## Verification

Round open: the branch passes the docs gate before the grill dispatches.

gate-run 2026-12-20T05:21:52.968Z profile=docs steps=4/4 lines=4 bytes=733

## Acceptance

Pending.

## Review

Seat: pending — the spec review follows the grill answers.

## Deviations

- Opened on the owner\'s 2026-12-20 direction. Code work elsewhere (worker-crash round) continues
  independently; this round is design-only until approval.
