# Round — announce-once-index (migration 0044)

|                        |                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED - built, independently reviewed ACCEPT; awaiting the owner merge word                                                      |
| Base                   | `7c1c314`                                                                                                                         |
| Tier                   | 2 — migration (path-derived floor); behaviour unchanged outside the guarantee mechanism                                           |
| Mode                   | `attended` (owner opened the round by name after the insight brief)                                                               |
| Worktree               | `announce-once-index` (this session) — round opens in its own isolated worktree per AGENTS §9; no second worktree has this branch |
| Review rounds          | 0 (design settled in the plan-opening round Q5/Q9 + backlog trigger); independent review at close                                 |
| Gate runs in parent    | 3                                                                                                                                 |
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
4. **No `CONCURRENTLY`** (the runner applies migration SQL in a transaction; the table is small). **Deployed-DB pre-flight** recorded for the owner's production `npm run db:migrate` step against the production `DATABASE_URL` (release-cutover and vercel-deploy runbooks; **not** the local `publish` seat, which only rebuilds Compose): before applying on a database that may hold rows, check for existing duplicates with
   `select plan_id, revision, slot_id, count(*) from notification_slot_instances where occurrence_date is null and slot_id is not null group by 1,2,3 having count(*) > 1;`
   Test/CI databases are fresh and cannot contain any.

## Plan

1. Migration `0044_notification_slot_announce_once`: the partial unique index above, plus the Drizzle mirror (`uniqueIndex` with the same `where`) so schema-drift stays green.
2. Remove the two pre-checks (plans repo `insertInstances`, horizon repo `insertInstances`) and update their comments to name the index.
3. Tests: migration-level failing-first (through 0043 a duplicate null-date insert succeeds; after 0044 it rejects on the new index) and the existing double-horizon announce-once suite passing through the index.
4. Gates: `verify:fast` + `npm run smoke` (§7 manual gate for migrations), independent review, then the owner's merge word.

## Deviations

- **Migration list asserted at round open** on `main` `7c1c314`: `src/db/migrations.ts` ends at `0043_notification_flier_plan_scoped`, so `0044` is free exactly as named in the backlog.
- **Two seed fixtures repaired to respect the invariant.** `notification-fanout` copied a null-date instance by direct SQL (now copies with its own slot row) and `notification-deliveries-contract` seeded 17 null-date instances (now dated). Both corrections are fixture-only; production paths were already index-safe via `ON CONFLICT DO NOTHING`.
- **Event-anchored slots join the guarantee.** The removed pre-check filtered `anchor === 'revision'` only; the index predicate covers every null-date slot. The reviewer adjudicated this spec-true (N-2 one instance otherwise; it also closes a re-insert loop the cancelled-exempt instant key left open).
- **Deferred P3s (reviewer, non-blocking):** the send-migration drift check compares index names only, not the new index's predicate against the Drizzle mirror (verified by reading + the DB `indexdef` assertion); and a pre-existing re-freeze path that can insert a second announce (new revision owns no instances; horizon re-resolves its revision-anchored slot at a later "now") — per-revision by design in N-2, backlogged for the maintenance round with a failing test, not fixed here.

## Review

Independent review (window `reviewer-pro`, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): **ACCEPT**. The predicate shape and event-anchored widening adjudicated spec-true; pre-check removal verified complete across all three instance writers; migration failure mode on a duplicates-holding database correct (transaction rolls back, no version recorded). One P2 folded into this close: the deployed-DB pre-flight is recorded against the owner's production `db:migrate` step, not the local `publish` seat.

Seat: consistent — ran as `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (window reviewer-pro pin), independent of the worker session.

## Verification

- Baseline on `7c1c314` before any 0044 code: `verify:fast` 3/4 — the single failure is the known Windows load flake in `event-audiences-migration` (23 s under parallel load), isolated **3/3 pass**. CI `verify` is the witness.

gate-run 2026-12-14T13:15:27.680Z profile=fast steps=3/4 lines=24 bytes=1673

- Built-tree attempt 1: 3/4 — two fixtures seeded duplicate null-date instances by direct SQL (now forbidden by the index); fixtures corrected (see Deviations), isolated re-runs green.
- Fixed tree: `verify:fast` **4/4 PASS**; targeted first (announce migration 4/4 incl. the predicate `indexdef`, schema-drift, plan-opening 30/30 with the double-horizon announce absorbed by the index).
- `npm run smoke` **PASS** on the final bytes (compiled server applying 0044 on PGlite).

gate-run 2026-12-14T13:26:27.930Z profile=fast steps=3/4 lines=26 bytes=3176
gate-run 2026-12-14T13:34:30.835Z profile=fast steps=4/4 lines=4 bytes=738

## Acceptance

| #   | Criterion                                                                           | Required | Evidence                                                                                     | Result   |
| --- | ----------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------- | -------- |
| 1   | Migration `0044` creates the partial unique index; Drizzle mirror matches           | yes      | migration test incl. `indexdef` predicate assertion; schema-drift green                      | ACCEPTED |
| 2   | Duplicates allowed before 0044, rejected after (failing-first)                      | yes      | through-0043 case inserts both rows; after-0044 case rejects naming the index                | ACCEPTED |
| 3   | Occurrence-anchored slots keep many instances per slot under one revision           | yes      | dated-pair case inserts under 0044 (distinct `send_at` clears the pre-existing instant key)  | ACCEPTED |
| 4   | Both materialiser pre-checks removed; double-horizon still yields one announce      | yes      | plan-opening suite 30/30 through the index; reviewer grep of all instance writers            | ACCEPTED |
| 5   | No wire change; no migration other than `0044`                                      | yes      | diff touches no routes/schemas/openapi; only `0044` added                                    | ACCEPTED |
| 6   | Deployed-DB pre-flight recorded against the production migrate step                 | yes      | decision 4 as corrected at close (owner `db:migrate`, production `DATABASE_URL`)             | ACCEPTED |
| 7   | Backlog item closed by this round; adjacent re-freeze path backlogged with evidence | yes      | announce-once row dropped; re-freeze duplicate-announce row added with its failing-test plan | ACCEPTED |
| 8   | Gate + smoke green on the final bytes                                               | yes      | verify:fast 4/4 (`13:34:30Z`); smoke PASS                                                    | ACCEPTED |
