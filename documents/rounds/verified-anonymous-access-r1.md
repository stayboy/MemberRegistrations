# Round - verified-anonymous-access-r1 (Round A: migration + engine/API for verified anonymous access)

|                        |                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - Round A dispatched; worker implementation in progress                                                                                                      |
| Tier                   | 2 - migration, bearer wire contract, authentication/visibility and security review                                                                                |
| Mode                   | `attended`                                                                                                                                                        |
| Base                   | `b46f08f` (approved spec package; PR #396 open)                                                                                                                   |
| Review rounds          | 0                                                                                                                                                                 |
| Gate runs in parent    | 0                                                                                                                                                                 |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25) + occurrence-media/USSD/event-audience/API amendments                   |
| Workers                | `single`                                                                                                                                                          |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1214 (Round A engine/API, pending dispatch); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (integration) |
| Verbs this round needs | `branch, commit` (round open; owner dispatched Round A); integration verbs `push, pr, merge` await owner words                                                    |

Worktree `wt-verify-anon`, branch `feat/verified-anonymous-access-r1`, base `b46f08f8` (the approved spec commit; PR #396 `chore/verified-anonymous-access` -> `main` is open separately). No other worktree has this branch checked out.

## Context

Round A of the approved two-round verified-anonymous-access build sequence (owner gates named 2026-12-25: **Round A — migration, wire-contract, auth/security/visibility**; **Round B — auth/security/visibility** after owner-signed mocks/catalogues). The approved standalone spec is the source of truth; the exact cross-spec amendments are in the occurrence-media, USSD, event-audience and API specs.

Round A delivers the **migration and engine/API** only:

- migration `0051_verified_anonymous_access`: `occurrence_access_codes`, `occurrence_access_events`, and the `occurrence_media_items` allow-flag columns plus Drizzle schema mirror/drift;
- six-digit CSPRNG code mint/format/normalisation and HMAC-SHA-256 hash under `USSD_CODE_PEPPER` with `event-access:` domain separation (no new secret);
- repository/service for occurrence access codes (issue/supersede/list/void, aggregate redemption count/last timestamp, expiry default/7-day cap/event timezone, derived statuses, live eligibility and verified-read data for occurrence context + scheduled sub-activities + flagged live media including sub-activity-owned items);
- fixed-window redemption attempt limit in Postgres `auth_rate_limits` under `event-access:<USSD phone hash>` (5 per phone hash per 15 minutes);
- bearer routes: extend `PATCH /v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}` with `allowVerifiedAnonymous` and item response field; add `GET/POST /v1/events/{eventId}/occurrences/{occurrenceId}/access-codes` and `POST .../access-codes/{codeId}/void`; audit events; `409 code_not_active`; no-store on access-code reads/issue/void;
- OpenAPI snapshot/descriptions and tests on PGlite and pg; no UI/USSD/glossary/mocks and no `/m` route change.

Out of scope for Round A: portal UI controls/dialogs, USSD `access.*` states/glossary/guard, mocks/baselines, any change to `/m/{token}`, legacy `/m/<16-hex>`, short-host routes/limiter/OpenAPI, and any new dependency/external processor. Spec edits are not authorised: stop and report if a conflict appears.

## Gates §17

Owner-named gates for Round A (2026-12-25): **migration, wire-contract, auth/security/visibility**. No external data processor and no `/m` change. The Tier 2 reviewer gate (Standards + Spec, plus the named wire-contract and auth/security/visibility review) follows worker integration.

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                                    | Basis                                                                            |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| worker-flash | `2026-12-25`   | peak   | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` (dispatch pending) | peak paid 1214 rung after free OpenCode rung exhausted today; Round A engine/API |
| reviewer-pro | `2026-12-25`   | peak   | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro` (pending)                              | peak reviewer-pro lead; worker on 1214 so reviewer is reviewer-pro               |

## Plan

Goal: implement the approved Round A migration and engine/API for verification-code-gated anonymous access to event occurrence sub-activities and flagged occurrence media, with both-driver tests and regenerated OpenAPI, without UI/USSD.

Scope and expected files (worker may adjust exact module names only if matching existing structure; report deviations):

- `src/db/migrations.ts` (new `0051_verified_anonymous_access`), `src/db/schema.ts` (Drizzle mirror), drift test updates;
- code/domain helpers for 6-digit format/normalisation, `event-access:` HMAC, CSPRNG mint/retry, expiry calculation/status;
- repository/service for occurrence access codes and verified reads, plus flag/audit support and rate limiter;
- `src/schemas/occurrence-media.ts` (or new schema module), `src/routes/occurrence-media.ts`, app wiring, `src/openapi.ts` snapshot;
- tests: `tests/db/*` both-driver migration/repository tests, `tests/api/*` route/visibility/privacy/OpenAPI tests, and existing occurrence-media API test updates for the new item field.

Acceptance criteria:

1. Migration `0051_verified_anonymous_access` creates `occurrence_access_codes` and `occurrence_access_events`, adds the three allow-flag columns to `occurrence_media_items` (not revisions) with checks/default off and append-only/no-delete history semantics; Drizzle mirror and schema-drift test agree; applies on an existing PGlite database and on pg.
2. Issuing an occurrence access code stores only the `event-access:` HMAC-SHA-256 hash, shows a 6-digit plaintext only in the `201` response, retries on hash collision, enforces at most one active code per occurrence by transactional supersede (`void_reason='superseded'` plus audit), defaults expiry to occurrence end in `events.timezone`, enforces override cap occurrence end + 7 days and future explicit expiry after occurrence end, and derives statuses active/expired/voided (no `used`).
3. Listing returns newest-first codes with no plaintext/hash, status/issuer/expiry/void/redeem aggregates and `Cache-Control: no-store`; voiding sets actor/time/optional reason, answers `409 code_not_active` for already-voided/expired and `404 not_found` for unknown/wrong-occurrence code, and works as safe revocation on archived/cancelled history.
4. Per-route error convention matches the spec: unknown/mismatched occurrence `404 not_found`; non-shared (member-scoped) or `member_date` occurrence `422 occurrence_not_eligible` on every access-code route and flag PATCH; archived/cancelled writes `409 event_archived`/`409 occurrence_cancelled`; draft issue `409 event_not_active`; draft flag PATCH allowed; draft/active/archived/cancelled access-code list readable; withdrawn media flag PATCH `409 media_withdrawn`; every write requires `X-Actor-Id` and appends audit events.
5. Media flag PATCH accepts `allowVerifiedAnonymous: boolean` and every occurrence-media item response carries `allowVerifiedAnonymous` (default false; replacement preserves flag/actor/time; copy-to-future rows start off); no occurrence-level toggle; no exposure before Post/active event/live code.
6. Verified-read engine enforces the live eligibility set (shared/not member-scoped, non-member-date, non-cancelled, active event; published non-withdrawn non-expired item with flag; scheduled sub-activity; unvoided unexpired code; anonymous session); an audience-restricted occurrence is eligible via a valid code (Q10) while the anonymous Activities list stays `Everyone`-only. Returns occurrence context, scheduled sub-activities and allowed media metadata (title, kind, shortened host/path) and increments aggregate redemption once per successful verification idempotently; redemption attempts consume `event-access:<USSD phone hash>` in `auth_rate_limits` at 5/15 minutes.
7. OpenAPI snapshot/descriptions include the extended PATCH/item field and new routes; `/m/{token}`, legacy `/m/<16-hex>`, short-host routes/headers/statuses/limiter/OpenAPI are unchanged; no new dependency, no new config secret, no raw phone/code/token/member PII in logs/responses.
8. Tests fail before/after where applicable and pass on PGlite (and pg when configured); `npm run verify:fast` (and `npm run smoke` if run by parent) green; no UI/USSD/glossary/mock files touched.

## Verification

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-25T19:30:02.719Z profile=docs steps=4/4 lines=4 bytes=733

## Git writes

| Brief | Actor    | Verb   | Variant                                     | Reason                                                                                                   |
| ----- | -------- | ------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | fallback after git-executor refusal         | git-executor refused because owner dispatch brief lacked literal `branch` verb; owner dispatched Round A |
| 2     | `parent` | commit | fallback after git-executor refusal pattern | round doc must be committed before worker writes; owner dispatched Round A                               |

## Acceptance

| Criterion | Met     | Evidence | Verdict |
| --------- | ------- | -------- | ------- |
| AC1       | pending | -        | OPEN    |
| AC2       | pending | -        | OPEN    |
| AC3       | pending | -        | OPEN    |
| AC4       | pending | -        | OPEN    |
| AC5       | pending | -        | OPEN    |
| AC6       | pending | -        | OPEN    |
| AC7       | pending | -        | OPEN    |
| AC8       | pending | -        | OPEN    |

## Deviations

- Round A runs in the existing `wt-verify-anon` worktree after the approved spec commit was pushed on `chore/verified-anonymous-access` (PR #396); the worktree was switched to new branch `feat/verified-anonymous-access-r1` at `b46f08f8` so it keeps the installed dependencies. The PR for Round A, when authorised, must exclude the spec-only PR merge dependency or be based on `b46f08f` until PR #396 lands.
- Owner instructed "Push to pr. After dispatch round a" and "Or mock round"; Round A is dispatched now; the mock round is tracked as the next slice before Round B.

## Review

Seat: consistent - the Implementer row records the Round A worker dispatch (pending) as `worker cline-pass/cline-pass/deepseek-v4.1-flash-1214` and the parent integration on the same 1214 build; the Tier 2 reviewer gate (`ollama-cloud/mimo-v2.6-pro`) follows worker delivery, so no review verdict is claimed yet.
