# Round - notifications-plan-materialised

|                        |                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - **parked at the destructive gate**                                                                                               |
| Tier                   | 2 - Reviewed (destructive migration + wire contract)                                                                                    |
| Mode                   | `attended` (the grill's R2 round; the owner answered "all yes")                                                                         |
| Base                   | `33ab2c2`                                                                                                                               |
| Review rounds          | 0                                                                                                                                       |
| Gate runs in parent    | 0                                                                                                                                       |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-14, N-15, FR-10-FR-14, FR-49, FR-63, FR-71-FR-82, FR-97)               |
| Workers                | `single`                                                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017                                                                                            |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                 |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 08:25 Wednesday 2026-12-09) — skill: `grilling`; `grill-me` read and quoted |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                               | Basis                                                 |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| worker       | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open | outside 12:00-18:00                                   |
| spec review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | outside the window, where section 10a names 0813      |
| code review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | Tier 2's independent review                           |
| git-executor | `2026-12-09`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash`                          | the free rung's replacement, recorded in `seats.json` |

## Grill

The seat did the compliance step and proved it (`grill-me body:` quoted; `loaded: grill-me (read) -> grilling`). The owner
answered **"all yes"** (2026-12-09) to the eighteen-question frontier; the destructive gate is **not** covered by it.

**Q1-Q18 accepted:**

- **Tier 2, one commit** — a contract-first split is impossible because every plan fixture moves with the routes.
- **The destructive set, in one transaction**, in this order: delivery events, deliveries, non-system messages,
  plan-shaped fliers, instances, change notices, plan slots, **the plan-scoped template table** (it holds the FK into
  `notification_plan_revisions`, so it goes before them), plan revisions, plans; the survivors are the library, defaults
  (rewritten), reasons, preferences, suppressions, template fliers and `system` messages.
- **The plan model**: one plan row per event; each revision is a materialisation carrying the frozen
  `(template_id, template_revision)`; slots copy the template's `slot_id` and carry the resolver's positions.
- **Publishing a template moves no plan in force**; the read gains `newerReadyRevision`.
- **Re-freeze refuses a changed schedule** (`409 template_schedule_changed`), takes a fresh default snapshot, and keeps
  earlier instances on their own revision.
- **Send-time resolution**: the instance's frozen revision, override-else-kind, the override standing alone; the inbox
  written iff the slot carries an SMS body.
- **`inbox_skipped`** gains its column; **`skip_reason`** gains `no_template` in the check and the enum.
- **The plan's bounds widen to 20 / ±20160** and its anchor becomes `revision`; the stored defaults preset is rewritten
  **and `DEFAULT_SLOT_TEMPLATE` moves with it** (its `announce` row still says `publish`), so the silent `safeParse →
DEFAULT_SLOT_TEMPLATE` fallback in the defaults read cannot resurrect the retired anchor.
- **The plan wire**: `PUT /v1/events/{eventId}/notification-plan`, its `…/preview` and `…/publish`, **and the three
  event-scoped flier verbs** (`PUT/GET/DELETE /v1/events/{eventId}/flier`) retire with their schemas and fixtures;
  `POST /revisions` and `POST /re-freeze` arrive; the revision status becomes `in_force|superseded|cancelled` (retiring
  `draft` and `published`), and the plan read becomes `not_revised|in_force|cancelled`.
- **The in-force stub is wired**, `GET /v1/notification-plans` lands, and the defaults preset takes the template shape.
- **The six FR-14 variables** are folded in.
- **`body_not_allowed` is closed** by validating `change` in `content.kinds` at save.
- **The rehearsal** runs on a local copy with before/after counts.
- **No drawing in this round**; U4 carries three signatures.
- **The tests** are named: `tests/db/notification-plan-materialised-migration.test.ts` (both drivers),
  `tests/api/notification-plan-materialisation.test.ts`, `tests/api/notification-plans-landing.test.ts`, and one shared
  fixture helper for the ~15 plan-touching suites the route change moves.

## Plan

The build follows Q2-Q13 and Q17 exactly; the parent writes the spec Status reconciliation and the build plan's R2 row
first (Q18), and the round does not pass the gate until the owner names it.

### Gates

- **The destructive migration `0041_notification_plan_materialised` and the plan wire contract** — **OPENED** by the
  owner on 2026-12-09: "agreed with all 2", answering the parent's message whose first item was the gate sentence
  `notifications-plan-materialised: the destructive migration 0041_notification_plan_materialised and the plan wire
contract`. The parent records the reading rather than pretending the reply repeated the words.
- The spec Status reconciliation and the build plan's row land before the first code commit.
- `npm run verify`; `npm run smoke`; the rehearsal.

### Risk and rollback

- The destructive drops are an AGENTS §5 exception, recorded per table; the rehearsal is the control.
- The plan read is a rewrite, not a patch; the shared fixture helper makes the route change one edit plus call sites.
- Rollback is a forward migration and a code revert; the dropped rows are not recoverable, which the rehearsal and the
  round doc state.

### Acceptance

1. The owner's gate sentence is quoted beside the R2 row before any DDL runs.
2. The destructive set leaves the survivors intact, proved on a copy with before/after counts.
3. A plan materialises from the frozen revision, carries the template `slot_id`s, and a later template edit never
   changes an existing instance's render.
4. Re-freeze refuses a changed schedule with `409 template_schedule_changed` and adopts a content-only newer revision.
5. The plan wire serves the new read, `POST /revisions`, `POST /re-freeze`, the in-force read and the Plans landing; the
   retired routes are gone from the snapshot.
6. `verify` and `smoke` pass.

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK, `Seat: consistent`.** One **P1** - the
destructive order put the plan-scoped template table last, but it holds the FK into `notification_plan_revisions`, so a
delete would fail there and only a cascade would mask it - and two **P2s**: the retirement undercounted by the three
event-scoped flier verbs, and the widening named the stored preset but not `DEFAULT_SLOT_TEMPLATE`, whose `publish`
anchor is the fallback target. Three **P3s** (the status rename imprecise; the fail-before tests named as a count; which
surface each re-freeze code belongs to). **All fixed above.**

Seat: consistent

## Review

**Code review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT with two P2s.** One was real and
material: the **preview numbered reminders by schedule array order** while the send ranked by resolved instant, and
FR-14/FR-16/FR-78 require one resolver - an editor preview could show a different run-up number from the one that
sends. The other was coverage lost with the retired publish route (`slot_in_past`, `duplicate_slot_time`,
`cadence_too_coarse`, `event_not_active`), plus P3s (a migration-test header claiming survivors it never seeded; the six
variables thinly asserted). **Fixed:** `reminderPositions()` in `plan.ts` is the single resolver both paths call, with a
test where array order and resolved order differ; the four refusals are asserted on `POST /revisions` with nothing
materialised; the migration test seeds and asserts reasons, preferences, suppressions and the template-shaped flier;
and the renderer tests cover the six atoms. The second pass returned **ACCEPT, no findings**.

Seat: consistent

## Verification

| Gate      | Command          | Result |
| --------- | ---------------- | ------ |
| Rehearsal | manual on a copy |        |
| Full gate | `npm run verify` |        |
| Smoke     | `npm run smoke`  |        |

gate-run 2026-12-09T08:31:46.954Z profile=fast steps=4/4 lines=4 bytes=1041

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                         |
| --- | --------------------- | ------ | ------- | ----------------------------------------------------------------------------------------------- |
| 1   | `parent`              | branch | open    | cut `feat/notifications-plan-materialised` from `main` (`33ab2c2`) — the owner's "go onto next" |
| 2   | `parent`              | commit | open    | this round doc                                                                                  |
| 3   | `git-executor rung 2` | commit | close   | the migration, the wire, the repo, the tests and the rehearsal                                  |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                                             |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                             |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                                  |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — no drawing is cut; U4 carries `28`'s re-cut and the `44`/`49` signatures.

## Mock parity

n/a — the parity ledger is untouched.

## Deviations

- **The destructive gate is parked.** The owner's "all yes" accepted the eighteen questions; it does not name the
  migration, so no DDL runs until the sentence lands.
- **The spec Status reconciliation needs the owner's one-sentence re-approval** after a reviewer pass on the landed
  2026-12-03 amendments, before R2's first code commit.
