# Round — member-notification-contract

|                        |                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                 |
| Tier                   | 2                                                                                      |
| Mode                   | `attended`                                                                             |
| Base                   | `9aec6f4`                                                                              |
| Review rounds          | 3                                                                                      |
| Gate runs in parent    | 5                                                                                      |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-10, AC-48)            |
| Workers                | `single`                                                                               |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (routes, schemas, OpenAPI, route tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                      |

**Wire gate (named by the owner, 2026-12-10, verbatim):** "unit 5, the member contract slice, is approved — the
wire change is authorised." This round is that slice (`member-notification-contract`): five member write routes, one
result schema and the `pendingCount` and `limit` fields on the existing inbox read, and a regenerated `openapi.json`.

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                             | Basis                                                       |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------ | ----------------------------------------------------------- |
| grill-flash  | `2026-12-10`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered the round | outside-window first rung; the round proves the load        |
| worker-flash | `2026-12-10`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched         | outside-window first rung; this dispatch is the day's probe |
| reviewer-pro | `2026-12-10`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — dispatched             | outside-window first rung (section 10a)                     |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out) - skill: `grill-me` (the wrapper calls `grilling`; the seat quoted the wrapper body before writing the round).

The owner answered **yes** to every question on 2026-12-10; the wire gate was named in the same message.

1. **The five routes' shape.** Extend `src/routes/member-notifications.ts`: `POST .../notifications/{id}/read` →
   200 `NotificationInboxMessage`; `POST .../notifications/read-all` → 200 `{ marked }` (new
   `NotificationReadAllResult`); `PUT .../notification-settings` → 200 `MemberNotificationSettings`;
   `POST .../notification-mutes` and `POST .../channel-blocks` → **201** `NotificationPreferenceRow`, matching the
   suppression, reason and template creates.
   _Recommendation: yes._ Cost: a repeat create answers 201 with a new row (supersession), not 409; `markRead`'s
   body is personal data, so `no-store` is mandatory there too. **Settled: yes.**

2. **The refusal codes.** Keep the Zod schemas strict (closed enums, `durationDays: 30|90|365`, `reason` trimmed
   ≤200) so the contract carries the sets; a **sole issue on a named field** maps to the repository's code at the
   route — `cadence → invalid_cadence`, `scopeType → invalid_scope_type`, `durationDays → invalid_duration`,
   `channel → invalid_channel`, `reason → reason_too_long` — while `event_not_found` and `period_not_found` come
   from the repository and anything else stays `validation_error`.
   _Recommendation: yes._ Cost: two bad fields answers the generic code, and the repository's own guards are
   unreachable from HTTP (kept for unit 6's in-process call) — one rule in two places. **Settled: yes.**

3. **`pendingCount`.** A required field on `notificationInboxList`, computed as a scalar subquery in `inboxFor`'s
   one SELECT: the member's whole pending total on every page, never a window count under the cursor predicate.
   _Recommendation: yes._ Cost: one correlated count per row; the field is a breaking addition to the shipped GET,
   traced only by the snapshot (no UI consumes the list). **Settled: yes.**

4. **`limit`.** The spec names `?cursor=&limit=` and the route ignores `limit`; implement an optional integer 1–100
   passed to `inboxFor(memberNo, cursor, limit?)` with the 50 default preserved and `nextCursor` from `limit + 1`.
   _Recommendation: yes._ Cost: a unit-4 signature gains an optional parameter and a test; deleting `limit` from
   the spec instead would need re-approval. **Settled: yes.**

5. **Source, actor, `no-store`.** Every write passes `'admin'` and `actorOf(req)` — never a client-supplied value —
   and all five responses set `no-store`. The read marks take no source and no actor and write no audit row.
   _Recommendation: yes._ Cost: "who marked it read" is not in the audit by design; the round records it as
   intentional. **Settled: yes.**

6. **OpenAPI and the snapshot.** Register the five paths beside the existing member block, add four components,
   carry `pendingCount` in the inbox example, add the paths to the snapshot test's list, and regenerate
   `openapi.json` mechanically from `buildOpenApiDocument()`.
   _Recommendation: yes._ Cost: key-order churn makes the diff larger than five paths. **Settled: yes.**

7. **Version and description.** Leave `2.2.0` and the description unchanged; the repo has not bumped it for a route
   addition since 2.2.0, and the snapshot test is the contract.
   _Recommendation: yes._ Cost: a client pinning 2.2.0 receives five new paths under the same number.
   **Settled: yes.**

8. **Tests.** Extend `notification-member-notification-reads.test.ts` for `pendingCount` on pages 1 and 2 (same
   value) and the `limit` bounds; add `tests/api/notification-member-writes.test.ts` over `createTestApp()`
   asserting status, body, persisted row, audit row (`source='admin'`, `actor='test-admin'`), the block's system
   message and one captured send, `no-store`, and every refusal. Extend unit 4's pooled-`pg` block
   (`notification-preference-writes.test.ts`) to cover the new `inboxFor` SQL — `pendingCount` and `limit` — because
   the route lane is PGlite only and AGENTS §12 requires both drivers for the repository's queries.
   _Recommendation: yes, amended after the plan gate (the `inboxFor` change adds SQL, so the `pg` lane must see it)._
   **Settled: yes.**

9. **Scope and tier.** Tier 2 with the named wire gate. In: five routes, schemas, `pendingCount`, `limit`, OpenAPI,
   snapshot, tests. Out: migration, USSD screens (unit 6), portal UI (unit 7). The backlog row "The notification
   write flow is split: repo-blocked and contract-blocked" is struck.
   _Recommendation: yes._ Cost: striking it removes the pointer that unit 6 can start on the shared writes.
   **Settled: yes.**

10. **Process and gates.** `worker-flash` implements; an independent `code-review` reviews the frozen tree; the
    parent integrates. Gates: `npm run verify` **with `TEST_DATABASE_URL`** (a scratch Postgres is a precondition)
    and `npm run smoke` (wire change). Branch `feat/member-notification-contract` at `9aec6f4`; brief fields from
    `round:preflight` (`tree ada517190923208587c42a4664fcf1ea2a095b97`).
    _Recommendation: yes._ Cost: the round cannot close on `verify:fast`; the scratch-Postgres step is manual.
    **Settled: yes.**

11. **Spec text.** **Amended after the plan gate.** N-10 already specifies `{ items, nextCursor, pendingCount }`,
    the `?cursor=&limit=` query, the pending-first ordering, idempotent mark-read and `read-all`; the member route
    table now also names the five writes' refusal codes and the inbox read's `limit` bounds and `pendingCount`
    (2026-12-10 changelog line), because the plan gate found the codes recorded nowhere in the spec while the same
    table names codes for other routes. The 201 choice stays a convention in OpenAPI; N-10's `no-store` sentence
    covers the two read marks, and the three writes' `no-store` rests on AGENTS §6.
    _Recommendation: yes._ **Settled: yes (owner re-approval follows the spec review).**

## Plan

**Goal.** The member-facing contract for the preference writes: the five routes the portal's Mutes & blocks round
(U3) calls, the one new result schema, and the inbox read's `pendingCount` and `limit`, with `openapi.json`
regenerated. The routes pass arguments to unit 4's repository; they add no SQL and no migration.

**Scope.**

- The five routes in `src/routes/member-notifications.ts`, with `'admin'` and `actorOf(req)` and `no-store`.
- Input schemas and the `NotificationReadAllResult` schema in `src/schemas/notifications.ts`; `pendingCount` on
  `notificationInboxListSchema`.
- `inboxFor` gains the scalar `pendingCount` and an optional `limit` (1–100, default 50).
- The OpenAPI paths and components, the inbox example carrying `pendingCount`, the snapshot test's path list, and a
  mechanically regenerated `openapi.json`.
- The two route test files, plus the `inboxFor` cases in unit 4's pooled-`pg` block.
- The backlog row struck.

**Expected files.** `src/routes/member-notifications.ts`, `src/schemas/notifications.ts`,
`src/repos/notification-preferences.ts`, `src/openapi.ts`, `openapi.json`,
`tests/api/notification-member-notification-reads.test.ts`, `tests/api/notification-member-writes.test.ts` (new),
`tests/api/notification-preference-writes.test.ts` (the `pg` `inboxFor` cases),
`tests/api/openapi-snapshot.test.ts`, `documents/backlog.md`.

**Acceptance criteria.**

1. The five routes exist with the bodies, statuses and response schemas in Q1; the three audited writes pass
   `'admin'` and `actorOf(req)`; all five set `Cache-Control: no-store`.
2. The strict input schemas carry the closed sets in the contract; a sole bad field maps to its named code, the
   repository's scope errors surface as `event_not_found`/`period_not_found`, and everything else is
   `validation_error` (422).
3. `GET .../notifications` returns `pendingCount` — the whole inbox's pending total — on every page, including page
   2 of a cursor walk; the same assertions pass on the pooled `pg` driver.
4. `?limit=` is honoured (1–100, default 50) and `nextCursor` reflects it; the existing cursor behaviour is
   unchanged; the same on `pg`.
5. `openapi.json` equals `buildOpenApiDocument()`, names the five new paths and their success examples, carries
   `pendingCount` in the inbox example, and the snapshot test's list includes the new paths; `info.version` stays
   `2.2.0`.
6. The route tests assert the persisted cadence/mute/block/read rows, the audit rows, the block's system message and
   one captured send, `no-store`, and every refusal.
7. No migration, no USSD screen, no portal UI.
8. `npm run verify` (with the pooled lane) and `npm run smoke` pass.

## Verification

| Gate        | Command                                     | Result                                                     |
| ----------- | ------------------------------------------- | ---------------------------------------------------------- |
| verify:fast | `npm run verify:fast`                       | pass                                                       |
| smoke       | `npm run smoke`                             | pass; one earlier run hit the 10s health window under load |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`) | pass, third attempt (see below)                            |

The first two full runs failed on infrastructure, not on the change: a PGlite migration file timed out at 15s with a
vitest worker crash (`exit code 2147483651`), then 9 pooled-`pg` suites timed out at their 60s hooks with another
worker crash. The file named in the first failure (`tests/db/event-audiences-migration.test.ts`) passes **3/3 in
5.9s** in isolation; the scratch container had 9 connections and no leftover databases, and after a container restart
the third run passed. Two automatic re-runs were used; a third failure would have parked the round.

gate-run 2026-12-10T09:19:49.069Z profile=full steps=7/7 lines=7 bytes=1168

Smoke on the same build: `smoke: PASS`.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                       |
| ----- | -------- | ------ | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | open    | `feat/member-notification-contract` from `main` (`9aec6f4`) — the owner's named wire gate and "yes" to Q10 declare the round |
| 2     | `parent` | commit | open    | this round doc — the branch rule's first step                                                                                |
| 3     | `parent` | commit | close   | the implementation and this round doc's close — Q10 declares commit                                                          |
| 4     | `parent` | push   | close   | the branch with upstream — Q10 names push                                                                                    |
| 5     | `parent` | pr     | close   | PR #303 against `main` — Q10 names the PR                                                                                    |
| 6     | `parent` | commit | fix     | the inbox cursor precision fix, its regression test and the backlog row — the CI failure's repair                            |
| 7     | `parent` | push   | fix     | update PR #303 — the same round                                                                                              |
| 8     | `parent` | merge  | close   | squash merge after the required checks and pull `main` — Q10 names merge                                                     |

## Mock sign-off

n/a — no mock. The round adds no drawn surface; the portal's Mutes & blocks screens are unit 7.

## Mock parity

n/a — no mock.

## Acceptance

| Criterion                                                                                | Met | Evidence                                                                                          | Verdict  |
| ---------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------- | -------- |
| 1. The five routes, statuses, `'admin'` + actor, `no-store`                              | yes | `member-notifications.ts:87-154`; `notification-member-writes.test.ts:82-419`                     | ACCEPTED |
| 2. Sole-issue → named code; scope errors from the repository; else generic               | yes | `parseWithCodes` (`:32-45`); `event_not_found`/`period_not_found` from `scopeName`; refusal tests | ACCEPTED |
| 3. `pendingCount` is the whole inbox on every page, including past the end               | yes | the count query in `inboxFor`; reads test pages 1, 2 and past-end; the `pg` case                  | ACCEPTED |
| 4. `?limit=` 1–100, default 50, `nextCursor` reflects it                                 | yes | `inboxLimitSchema`; `inboxFor`; limit-bound tests                                                 | ACCEPTED |
| 5. `openapi.json` equals the builder; five operations, examples, `pendingCount`; `2.2.0` | yes | `openapi-snapshot.test.ts`; the regenerated file (+555/−3)                                        | ACCEPTED |
| 6. Route tests assert rows, audit, the system message, one send, `no-store`, refusals    | yes | `notification-member-writes.test.ts` (11 tests)                                                   | ACCEPTED |
| 7. No migration, no USSD screen, no portal UI                                            | yes | the diff touches schemas, repo, routes, OpenAPI and tests only                                    | ACCEPTED |
| 8. `npm run verify` (pooled lane) and `npm run smoke` pass                               | yes | `gate-run` below; smoke on the rerun                                                              | ACCEPTED |

## Review

**Plan review, round 1 (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`, outside the 12:00-18:00 window): REWORK.**

Seat: consistent

One P1: Q11's "no spec edit" was false on the refusal codes — the member route table named codes for other routes
but none for the five writes, so the sole-issue mapping lived only in this record. Fixed by naming the codes and the
inbox read's `limit`/`pendingCount` in the route table, with a 2026-12-10 changelog line; the spec review and the
owner's re-approval precede the worker dispatch. One P2: `inboxFor` adds SQL (`pendingCount`, `limit`) that unit 4's
`pg` lane never exercises, and the route lane is PGlite only; the plan now extends the `pg` block. Nits: the inbox
example must carry `pendingCount` (now in Q6 and criterion 5), the wire gate echoes the slug, and the `no-store`
claim is narrowed to what N-10 and AGENTS §6 each cover.

**Spec review, round 1 (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** Two P2s: the changelog said the
contract already stated the refusals (it does not yet; it now reads "what the regenerated contract will state"), and
the sole-issue mapping had to name `scopeType → invalid_scope_type` (now spelled out in Q2). One nit applied: the
`read-all` row records that a known member with none pending returns `{ marked: 0 }`.

**Spec confirmation (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** No remaining P1 or P2.

**The owner re-approved the amended spec on 2026-12-10**; the worker dispatch follows.

**Code review (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`): Standards ACCEPT, Spec ACCEPT.** No P1 and no P2 on
the code; every criterion maps to code and a test. One P2 outside the diff: an older backlog row still claimed the
write flow was blocked, and its stale sentence now names the real remaining work (unit 6's USSD screens, unit 7's
portal screen). One nit applied: a wrong-typed value (`cadence: 123`, `reason: null`) answers the generic
`validation_error` instead of the field's named code, because in Zod 4 an enum failure carries `invalid_value` for
both cases, so the helper compares the submitted primitive with the field's expected type.

**CI (`verify`, 2026-12-10, run 48511325579): FAIL on one pooled-`pg` assertion** — the three-message `limit=1` walk
came back with an empty third page. Root cause: the inbox cursor carried `iso(created_at)`, truncated to milliseconds,
while the column keeps microseconds; a row created in the same millisecond but later than the truncated boundary was
skipped. Fixed by carrying `created_at_exact` in the cursor, with a deterministic same-millisecond regression test.
The local `verify` had passed only because the seeded rows were more than a millisecond apart.

## Deviations

- **The read marks are un-audited by design** (Q5): `read_at` is the only record of who read what, per unit 4 Q7.
- **The refusal rule exists twice** (Q2): the route maps the Zod issue to the repository's code, while the
  repository keeps its own guard for the in-process USSD call.
- **The plan gate added a spec line and a `pg` case**: the refusal codes and the inbox read's `limit`/`pendingCount`
  are now in the member route table (2026-12-10 changelog), and unit 4's `pg` block gains the `inboxFor` cases, so
  both drivers cover the new SQL.
- **CI caught a cursor precision defect the local run missed**: `inboxFor` built its cursor from `iso(created_at)`,
  truncating to milliseconds while the column keeps microseconds, so a row created in the same millisecond but later
  than the truncated boundary was skipped on the next page. The cursor now carries `created_at_exact`
  (`to_char(… 'US')`), the predicate is unchanged but exact, and a PGlite regression test seeds two messages at
  `.123456Z` and `.123999Z` to prove the older one is not skipped. The Deliveries cursor keeps the old pattern and
  is a backlog row.
