# Round - notifications-r3b

|                        |                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                           |
| Tier                   | 2                                                                                                              |
| Mode                   | `attended`                                                                                                     |
| Base                   | `60f3fa7`                                                                                                      |
| Review rounds          | 0                                                                                                              |
| Gate runs in parent    | 0                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-14, FR-33, FR-45, FR-50, FR-52, FR-53, FR-84) |
| Workers                | `single`                                                                                                       |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (migrations, routes, repos, tests)                                |
| Verbs this round needs | `n/a - no git writes yet`                                                                                      |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                   |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | --------------------------------------- |
| worker   | `2026-12-07`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` - answered | outside 12:00-18:00, ollama-cloud first |
| reviewer | `2026-12-07`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` - answered     | the §10a/§2 seat, unchanged             |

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
   `POST /v1/notification-deliveries/retry` (bulk, FR-53: the 100 cap and `422 batch_too_large`, sequential batches
   named in the response, per-row actor audit);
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

- **The migration** (`0037`/`0038`) - the owner names this round and that gate before it is applied.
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

## Verification

gate-run 2026-12-07T11:55:17.006Z profile=fast steps=4/4 lines=4 bytes=702

At open: a clean-tree gate on the round doc only — 4/4 (the first run failed on this doc's own
formatting, fixed with prettier; no test ran red).

## Acceptance

1. `0037` and `0038` land, and `N-14`, the build plan and backlog row 175 carry the reconciled numbers.
2. All eleven endpoints answer with a handler; the divergence list's section C is empty of R3b rows after this round.
3. FR-52's replay checks and audit; FR-53's cap and batches; FR-50's authorisation pair and `409`; the digest's
   `409 digest_unconfigured` and audit.
4. No wire-contract change: `openapi.json` untouched.
5. `verify` 4/4 + `smoke` pass; both drivers' repository tests pass.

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

## Deviations
