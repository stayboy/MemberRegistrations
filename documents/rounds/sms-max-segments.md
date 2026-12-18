# Round - sms-max-segments (the SMS segment cap, finally enforced)

|                        |                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "go on to sms_max_segments" (2026-12-18); grill seat writing the frontier       |
| Tier                   | 1 — pending grill (Q1 settles it; a defaults field carries a migration gate, §17)            |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                              |
| Base                   | `92289f1`                                                                                    |
| Review rounds          | 0                                                                                            |
| Gate runs in parent    | 1                                                                                            |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-57, AC-64, budgets clause) |
| Workers                | `single`                                                                                     |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                      |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                            |

## Context

Settled by `next-round-grill` Q6 (owner all-yes): `sms_max_segments` plus the template save cap is
the next notifications item. The gap, verified on `92289f1`:

- **FR-57** (spec ~2064): a configurable `sms_max_segments` (default 3) on the defaults, enforced
  **at save and at publish**, is the backlogged goal; the save-time refusal this clause used to carry
  was **withdrawn** 2026-12-09 (AC-64/N-7). `notificationDefaultsSchema` carries no such field and no
  template-save path measures segments to refuse — the backlog row says so plainly.
- **The only enforced cap today** is a hardcoded `SMS_MAX_SEGMENTS = 3` in the change-notice path
  (`src/repos/notification-change-notices.ts:42`, refused at `:772`) — one rule in code, invisible
  to officers.
- **AC-64** has no segment clause at all (only the empty WhatsApp parameter and four USSD screens).
- **The budgets clause** (spec ~891): the U1b-1 editor's segment and screen counters are
  **limit-free** — measured count with no cap — and `sms_confirm_threshold` stays the spend guard,
  not a length guard.
- **Seam with service plans** (SP-FR-8, approved 2026-12-18): the plan's per-channel SMS cap is a
  spend rule at fan-out; this cap is a content rule at template save/publish. Both must read the
  renderer's segment measurement through **one helper** so a message is never measured twice by two
  definitions.
- **Data decision owed:** an over-cap template already in a fixture (or in a live register) needs an
  explicit policy — refuse on next save, warn, or migrate — because enforcement turns existing
  content into a rule violation.

Design questions the grill must settle: tier and scope; the defaults field (column → **migration
gate, §17**), its default value and bounds; enforcement points (save, publish, both — and whether
preview/read refuse or only flag); replacing the change-notice hardcode with the field; the AC-64
amendment; editor/preview cap display (limit-free counters become capped); the over-cap fixture/data
policy; the shared measurement helper and where it lives; the interaction with the plan's per-channel
SMS cap; and what evidence closes it.

## Seats

| Seat        | Picked (local) | Window | Class         | Candidate probed                                            | Basis                                                                                                                                   |
| ----------- | -------------- | ------ | ------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | 2026-12-18     | peak   | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered | Free opencode rung exhausted for the day (publish dispatch 08:47); clock past 12:00, so peak order puts cline-pass first among the paid |

## Grill

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-18T13:01:25.385Z profile=fast steps=4/4 lines=4 bytes=916

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet.

## Deviations

- The round opens on the owner's word "go on to sms_max_segments" (2026-12-18), selected by Q6 of the
  next-round-grill round.
