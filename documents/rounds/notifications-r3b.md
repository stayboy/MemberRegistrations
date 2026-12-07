# Round - notifications-r3b

|                        |                                                                                                                                                                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                                                                                                       |
| Tier                   | 2                                                                                                                                                                                                                                                                          |
| Mode                   | `attended`                                                                                                                                                                                                                                                                 |
| Base                   | `60f3fa7`                                                                                                                                                                                                                                                                  |
| Review rounds          | 0                                                                                                                                                                                                                                                                          |
| Gate runs in parent    | 0                                                                                                                                                                                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-14, FR-33, FR-45, FR-50, FR-52, FR-53, FR-84)                                                                                                                                                             |
| Workers                | `single`                                                                                                                                                                                                                                                                   |
| Implementer            | worker ollama-cloud/glm-5.3-flash (migrations, routes, repos, tests)                                                                                                                                                                                                       |
| Verbs this round needs | `commit`, `push`, `pr`, `merge` — the owner's 2026-12-07 "merge" authorises the whole chain (AGENTS §9; `.github/merge-policy.md`'s Verb glossary). The line said `n/a - no git writes yet` at open, before the gate was named; corrected here when the owner's go arrived |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                                | Basis                                                                          |
| -------- | -------------- | ------ | -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| worker   | `2026-12-07`   | in     | `worker-flash` | `ollama-cloud/glm-5.3-flash` - owner-picked                     | inside 12:00-18:00; seats.json updated 2026-12-07; the first dispatch confirms |
| reviewer | `2026-12-07`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` - owner-picked | inside 12:00-18:00, resolved from `cline-pass/deepseek-v4.1-1017`              |

## Plan

### Why this round

Grill 11 (round `notifications-mocks-final`, 2026-12-07) put R3b first: it is the only slice with **one** gate, and it
closes a lie already on `main` - eleven endpoints are advertised in `openapi.json` and answer 404
(`documents/rounds/notifications-contract-divergence.md`, section C). The build plan names the whole authorisation as
"R3b, migration gate" (`documents/rounds/notifications-build-plan.md`).

### What lands

1. **`0037_notification_replay`** - the replay pointer and its audit:
   - `notification_deliveries.replay_of` (uuid, null), with a **partial unique index** so an original is replayed at
     most once (`replay_of` null is the original; one replay per original, FR-52).
   - **The unit key is relaxed**: `notification_deliveries_unit_key` is today a **full unique index** on
     `(instance_id, member_id, channel)` (`src/db/migrations.ts:2520`), and a replay row carries exactly that triple, so
     the first replay could never persist. `0037` drops and recreates it as a **partial** index
     `... where replay_of is null`, so the _originals_ stay unique per unit and a replay row may sit beside its
     original; with `replay_of` unique per original, a unit therefore holds one original and at most one replay.
   - `notification_delivery_events` (the retry/replay audit: `delivery_id`, `actor`, `event` in a closed set
     (`replay` | `retry` | `retry_bulk`), `replay_of` (null except for a replay), `at`) - it does not exist in `src/`
     today.
2. **`0038_notification_lift_authorisation`** - `notification_preference_events.authorised_via`
   (`in_person | phone | ussd_code`, null) and `reference` (text, null), a `check` constraint closing the enum, and a
   check `(authorised_via is null) = (reference is null)` so a lift cannot record one without the other; a lift sets
   both, other writes leave them null (FR-50).
3. **The eleven contracted handlers**, one route file per family, each behind the bearer and Zod-validated:
   `POST /v1/notification-deliveries/{id}/replay` (FR-52's checks, `409 replay_not_valid` naming the failed ones, the
   actor and the original in `notification_delivery_events`, `422`/`409` as the contract says);
   `POST /v1/notification-deliveries/retry` (bulk, FR-53: the 100 cap and `422 batch_too_large`, the counts and
   per-id outcomes named, the actor per retried row; the sequential batches are the client's obligation to state
   and run, not the response's);
   `GET /v1/notification-deliveries` (the cross-event grid, the four counts over the range, `no-store`);
   `GET /v1/notification-summary`; `GET /v1/notification-preferences`;
   `POST /v1/notification-digest` (on demand, `409 digest_unconfigured`, audited);
   `GET /v1/members/{memberNo}/notifications`; `GET /v1/members/{memberNo}/notification-deliveries`;
   `GET /v1/members/{memberNo}/notification-settings`;
   `POST /v1/members/{memberNo}/notification-mutes/{id}/revoke` and
   `POST /v1/members/{memberNo}/channel-blocks/{id}/revoke` (FR-50's `409 preference_not_live`, the authorisation
   recorded).
4. **The numbering reconciliation** (docs, no gate): `0037`/`0038` are R3b's, so the reshape's provisional numbers
   become `0039`/`0040`. Five places say otherwise today and all are corrected here, across four owners: **N-14**'s
   ledger (line ~948, "Readiness lands in `0037`") **and** its SQL block (`(0037)`/`(0038)`, line ~970); the spec's
   **Gates** section (`0037_notification_templates_first` / `0038_notification_plan_materialised`, line ~2639); the
   **build plan**'s R3b row (the retired `0035`/`0036`); and **backlog row 175**, whose stale-number reconciliation
   falls due in this round.

### Out of scope

No UI. No `0039`/`0040` (the library and the plan rewiring). No template/slot-pattern contract - that is R1's.
No scheduler change: the digest handler is the on-demand send the contract names; the daily job keeps its own round.

### Gates

- **The migration** (`0037`/`0038`) — named to the owner as "R3b, migration gate" and answered **"ok"**
  (2026-12-07, attended, recorded here): the authorisation is the owner's response to a message that
  named this round and this gate. The migration is no longer parked.
- No wire change: every endpoint above is already in `openapi.json`; a handler against a contracted endpoint is not a
  contract change (`notifications-build-plan.md`).

### Risk and rollback

Both migrations are **non-destructive**: `0037` adds a column and a table and recreates one index as partial (the rows
are untouched); `0038` adds two nullable columns and their checks. A rollback that drops them loses the `replay_of`
pointer - the only link from a replay to its original - while `notification_delivery_events` holds the retry/replay
history, so the table stays (matching the build plan's rollback). Nothing in this round can park except the migration
gate itself; the numbering edits are docs.

`FR-45`'s divergence is recorded, not fixed: the built single retry audits in `notification_preference_events`
(`field: 'delivery_retry'`, `src/repos/notification-deliveries.ts`), while FR-45 names
`notification_delivery_events`. The new table serves bulk retry and replay; reconciling the single retry is a backlog
row, not this round's scope.

### Tests and exit

- Every handler has an API test (PGlite): replay writes the new row and refuses a second, a change notice, a
  non-`sent` row and a cancelled instance with the named checks; the bulk retry honours the cap and the audit; the
  digest refuses `409 digest_unconfigured` and records its actor; each read carries `no-store`; a lift records
  `authorised_via` and `reference` and refuses a second lift `409 preference_not_live`.
- Both drivers: `pg` on Neon and PGlite - the same repository tests (AGENTS §12).
- `npm run smoke` (migrations, auth, wire-contract and cross-cutting, per AGENTS §7) and `npm run verify`.

## Git writes

| #   | Actor                 | Verb                    | Variant      | Content                                                                                                                                                                                         |
| --- | --------------------- | ----------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `parent`              | branch                  | open         | cut `feat/notifications-r3b` from `60f3fa7`; round doc committed (`c8acc9a`, rebased to `1b107da` after the seat merge)                                                                         |
| 2   | `parent`              | commit, push, pr, merge | seat changes | `chore/window-seats` -> **#286**, squash `430f2c3`, branch deleted — the owner's "merge seat changes before proceeding"; the R3b branch carries it via the rebase                               |
| 3   | `git-executor rung 2` | commit                  | round close  | the round's change set (27 paths: 14 modified, 13 added) + this doc, staged exactly as the brief's `files:` names them — `1f4183f`; rung 1 refused (`fallbackReason: free usage limit reached`) |
| 4   | `git-executor rung 2` | commit                  | record       | this table's actor correction and the fallback note, after `1f4183f`                                                                                                                            |
| 5   | `git-executor rung 2` | push                    | round close  | `feat/notifications-r3b` to `origin`                                                                                                                                                            |
| 6   | `git-executor rung 2` | pr                      | round close  | PR to `main`, body authored by the parent                                                                                                                                                       |
| 7   | `git-executor rung 2` | merge                   | round close  | squash + delete branch once `verify`, `ui` and `ui-e2e` are green; then pull `main`                                                                                                             |

`git-seat-budget: 1 branch (spent) + 3 commits (1 spent) + 1 push + 1 pr + 2 merges (1 spent on the seat change) — 8 briefs, within the 12 default` — the owner's `merge` authorises the round's close chain, one verb per brief; the seat change's chain was the owner's "merge seat changes before proceeding". Rung 1's first dispatch returned `FALLBACK: free usage limit reached` without running a command, so the chain runs on rung 2 (`ollama-cloud/mimo-v2.6-flash`), with the classification recorded here and in each commit's trailer. The dispatches that returned `FALLBACK` ran no verb; none was a metered rung, so the cap is untouched.

## Verification

gate-run 2026-12-07T11:55:17.006Z profile=fast steps=4/4 lines=4 bytes=702

At open: a clean-tree gate on the round doc only — 4/4 (the first run failed on this doc's own
formatting, fixed with prettier; no test ran red).

**Worker** (`ollama-cloud/glm-5.3-flash`): `0037`/`0038` in the ledger; eleven handlers to their frozen
contracts; 46 API tests + 4 migration tests; the numbering reconciliation (N-14, the Gates section, the
build plan's Lands and Ordering rows, backlog 175); `verify:fast` **4/4**. The worker flags five
contract drifts, a forced `on conflict … where replay_of is null` on the fan-out insert, and two test
amendments emptied by the handlers landing — all recorded in `documents/backlog.md` (the five-drifts
row) rather than silently changed.

**Parent gates**: `npm run smoke` — **PASS** (migrations, auth, cross-cutting through PGlite, the §7
gate for a migration round). `npm run verify` — **5/7 locally**: the full gate's pooled `pg` lane needs
`TEST_DATABASE_URL`, which this machine does not have; that lane runs in CI on the PR (as `verify` did
for #285 and #286), so the pooled checks are covered there rather than skipped. `verify:fast` re-run by
the parent after the backlog rows: **4/4**.

## Acceptance

1. `0037` and `0038` land, and `N-14`, the build plan and backlog row 175 carry the reconciled numbers. —
   **met**; the reconciliation completed in the fix leg (the build plan's Lands/Ordering/Rollback rows,
   backlog `175`/`177`, the spec's `kind_bodies` sentence, and the dated changelog line).
2. All eleven endpoints answer with a handler; the divergence list's section C is empty of R3b rows. —
   **met**; the divergence test asserts the empty state in both directions (a returning phantom and an
   empty list both fail it).
3. FR-52's replay checks and audit; FR-53's cap and per-id outcomes; FR-50's authorisation pair and
   `409`; the digest's `409 digest_unconfigured` and audit. — **met** after the fix leg (the five contract
   drifts are record, not silence; FR-45's terminal refusal now holds on the single path too).
4. No wire-contract change: `openapi.json` untouched. — **met** (the worker's and the parent's `git
status` both confirm).
5. `verify` + `smoke`; both drivers. — **met locally as**: `smoke` **PASS** (twice — at the worker leg and
   after the fix leg), `verify:fast` **4/4** (`gate-run 2026-12-07T15:14:24.649Z`; 1529 tests), and the
   full gate's pooled `pg` lane has no local `TEST_DATABASE_URL` and runs in CI on the PR (as it did for
   #285/#286). The same repository tests are the ones both drivers run against (PGlite locally, `pg` in
   the pooled lane).

## Review

**Plan review, round 1 (2026-12-07, `0813`): REWORK, `Seat: consistent`.** One **P1** — the plan
omitted that `notification_deliveries_unit_key` is a full unique index on
`(instance_id, member_id, channel)` (`src/db/migrations.ts:2520`), so the first replay row could never
persist — plus two **P2s** (the numbering list missed the spec's Gates section and N-14's readiness
line; no rollback in the plan) and three **P3s** (the digest is FR-33/AC-51, not FR-84; the built
single retry's audit lives in `notification_preference_events`; the `authorised_via` mechanism and the
audit's event set were unnamed). **Fixed:** `0037` drops and recreates the unit key as a partial index
`where replay_of is null` (originals unique per unit, one replay per original, no replay-of-replay);
the reconciliation names all five places across four owners; a "Risk and rollback" section; FR-33 in
the header; the FR-45 divergence recorded as a backlog row; the enum/check pair on `0038`; the audit
columns and their closed set.

**Plan review, round 2 (2026-12-07, `0813`): ACCEPT, `Seat: consistent`.** All seven findings closed;
the reviewer confirmed the partial-index shape holds "one original and at most one replay" per unit.
One nit (the item said "four places" for five) is fixed.

Seat: consistent

**Code review, round 1 (2026-12-07, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, the owner's
2026-12-07 window seat per Grill 12): REWORK, `Seat: consistent`.** Two **P1s** — the summary counts
missed FR-49's occurrence-cancelled exclusion, and the single retry accepts a terminal failure against
FR-45/AC-47 while a test enshrined the contrary — five **P2s** (the replay cadence check passed the
delivery id instead of the instance id; the bulk retry ignored a live kind/slot suppression; a replay
race and a non-UUID bulk id both reached the 500 handler unmapped; the new Drizzle table was absent
from both mirror sets and the mirror dropped the `on delete cascade`), and fourteen **P3s** (an
empty-page cursor, a dead clause, the digest's provider send inside the lock transaction, `live=false`
refused against a boolean contract, false comments, numbering leftovers, a wrong "batches" wording, and
the missing changelog line). **Fix leg:** every P1/P2 closed and the P3s fixed or recorded; parent gates
re-run (`smoke` PASS, `verify:fast` **4/4**, `gate-run 2026-12-07T15:14:24.649Z`, 1529 tests).

**Code review, round 2 (2026-12-07, same seat): ACCEPT, `Seat: consistent`.** All findings verified
closed against the working tree; no P1/P2 remains. Four **non-blocking P3s** are recorded as a backlog
row (the summary range's session-timezone `::date`, cursor value validation, the route docstring, the
historical retired numbers) rather than reopening an accepted review; both judgment calls (the build
plan's `:35` rollback row, accepting `live=false` as the live read) judged sound. The snapshot test
holds `openapi.json` in substance; `ui/` rides nothing.

Seat: consistent

## Deviations
