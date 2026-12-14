# Round — announce-once-index (migration 0044)

|                        |                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — gate named by the owner ("begin", 2026-12-14); build starts                                                                |
| Base                   | `7c1c314`                                                                                                                         |
| Tier                   | 2 — migration (path-derived floor); behaviour unchanged outside the guarantee mechanism                                           |
| Mode                   | `attended` (owner opened the round by name after the insight brief)                                                               |
| Worktree               | `announce-once-index` (this session) — round opens in its own isolated worktree per AGENTS §9; no second worktree has this branch |
| Review rounds          | 0 (design settled in the plan-opening round Q5/Q9 + backlog trigger); independent review at close                                 |
| Gate runs in parent    | 1                                                                                                                                 |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-70, N-2) — mechanism only, no behaviour change                  |
| Workers                | `single`                                                                                                                          |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (build); parent opencode/muse-ember-1.1-free (integration, git)             |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                           |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                 |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ----------------------------------------------------- |
| worker   | `2026-12-14`   | in     | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | free rung only on explicit owner change (not given)   |
| reviewer | pending        | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | window pin (12:00-18:00 Mon-Fri); independent session |

## Named gate (this round)

**Migration `0044`** (owner, 2026-12-14 — "begin" in response to the insight brief naming this round's gate): a partial unique index making FR-70's "exactly once per plan revision" a database guarantee. No wire change, no deleted route. This is the backlog item _"Announce-once index (migration 0044)"_, whose trigger was "the round immediately after the flier realignment".

## Why

Today the once-only rule is a blocking pre-check in both materialisers (Revise opening in `notification-plans.ts`, the daily horizon job in `notification-instances.ts`). Two concurrent writers can both pass the check before either commits, then both insert — one duplicate announce to the whole audience. The existing unique key `(plan_id, coalesce(occurrence_date), send_at)` cannot catch it: a revision-anchored slot's `send_at` is "now" at each materialisation, so a re-run keys differently.

## Decisions recorded (round-doc level; no spec behaviour changes)

1. **Index shape:** `unique (plan_id, revision, slot_id) where occurrence_date is null and slot_id is not null`. The predicate names the null-date slots (revision- and event-anchored); occurrence-anchored slots keep many instances per slot untouched, and change instances (slot null) are excluded.
2. **No `status <> 'cancelled'` exemption.** A superseded or cancelled revision is never re-materialised (the horizon only runs in-force revisions), so including cancelled rows cannot block a legitimate insert; excluding them would reopen exactly the duplicate window the index exists to close.
3. **Pre-checks removed.** Both materialisers drop the announced-set pre-check and rely on the index plus their existing bare `ON CONFLICT DO NOTHING`; comments updated from "blocking pre-check" to the index guarantee.
4. **No `CONCURRENTLY`** (the runner applies migration SQL in a transaction; the table is small). **Deployed-DB pre-flight** recorded for the publish step: before applying on a database that may hold rows, check for existing duplicates with
   `select plan_id, revision, slot_id, count(*) from notification_slot_instances where occurrence_date is null and slot_id is not null group by 1,2,3 having count(*) > 1;`
   Test/CI databases are fresh and cannot contain any.

## Plan

1. Migration `0044_notification_slot_announce_once`: the partial unique index above, plus the Drizzle mirror (`uniqueIndex` with the same `where`) so schema-drift stays green.
2. Remove the two pre-checks (plans repo `insertInstances`, horizon repo `insertInstances`) and update their comments to name the index.
3. Tests: migration-level failing-first (through 0043 a duplicate null-date insert succeeds; after 0044 it rejects on the new index) and the existing double-horizon announce-once suite passing through the index.
4. Gates: `verify:fast` + `npm run smoke` (§7 manual gate for migrations), independent review, then the owner's merge word.

## Deviations

- **Migration list asserted at round open** on `main` `7c1c314`: `src/db/migrations.ts` ends at `0043_notification_flier_plan_scoped`, so `0044` is free exactly as named in the backlog.

## Review

Pending the independent review at close.

Seat: consistent — worker and reviewer run on the ranked window seats in separate sessions; no fallback needed at dispatch. The reviewer verdict replaces this paragraph at close.

## Verification

- Baseline on `7c1c314` before any 0044 code: `verify:fast` 3/4 — the single failure is the known Windows load flake in `event-audiences-migration` (23 s under parallel load), isolated **3/3 pass**. CI `verify` is the witness.

gate-run 2026-12-14T13:15:27.680Z profile=fast steps=3/4 lines=24 bytes=1673

## Acceptance

Pending.
