# Round - verified-anonymous-access-r1 (Round A: migration + engine/API for verified anonymous access)

|                        |                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - Tier 2 ACCEPT; parent gates green; owner authorised merge chain 2026-12-25 ("merge round a & pr #396")                                   |
| Tier                   | 2 - migration, bearer wire contract, authentication/visibility and security review                                                              |
| Mode                   | `attended`                                                                                                                                      |
| Base                   | `b46f08f` (approved spec package; PR #396 open)                                                                                                 |
| Review rounds          | 1 (Tier 2 ACCEPT by off-peak `ollama-cloud/mistral-large-4`; P2 test fixes applied)                                                             |
| Gate runs in parent    | 4 (fast x3 incl one ENOBUFS flake isolated; smoke)                                                                                              |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25) + occurrence-media/USSD/event-audience/API amendments |
| Workers                | `single`                                                                                                                                        |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1214 (Round A engine/API); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge` (owner said "merge round a & pr #396": merge chain commit -> push -> PR -> checks -> squash merge -> pull)    |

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

| Seat         | Picked (local) | Window   | Class          | Candidate probed                                            | Basis                                                                                                           |
| ------------ | -------------- | -------- | -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| worker-flash | `2026-12-25`   | off-peak | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` — answered | 1214 build (provider window drift from off-peak ollama-cloud serving; same model build, recorded in Deviations) |
| reviewer-pro | `2026-12-25`   | off-peak | `reviewer-pro` | `ollama-cloud/mistral-large-4` — ACCEPT                     | off-peak reviewer-pro lead; worker ran on 1214 so reviewer is reviewer-pro                                      |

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

| Gate            | Command                         | Result                                                                                                                            |
| --------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| fast (pre-fix)  | `npm run verify:fast`           | PASS 4/4 — `gate-run 2026-12-25T19:53:57.138Z profile=fast steps=4/4 lines=4 bytes=713`                                           |
| smoke           | `npm run smoke`                 | PASS                                                                                                                              |
| fast re-run 1   | `npm run verify:fast`           | FAIL 3/4 — `tests/api/members-guardians.test.ts` `connect ENOBUFS 127.0.0.1` (unrelated); isolated rerun PASS 24 passed/2 skipped |
| fast re-run 2   | `npm run verify:fast`           | PASS 4/4 — `gate-run 2026-12-25T20:09:49.942Z profile=fast steps=4/4 lines=4 bytes=713`                                           |
| worker targeted | `npx vitest run ...` (10 files) | PASS 77 tests; P2-fix rerun `tests/db/occurrence-access-codes.test.ts tests/api/openapi-snapshot.test.ts` PASS 17 tests           |

gate-run 2026-12-25T20:09:49.942Z profile=fast steps=4/4 lines=4 bytes=713

## Git writes

| Brief | Actor    | Verb   | Variant                                     | Reason                                                                                                   |
| ----- | -------- | ------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | fallback after git-executor refusal         | git-executor refused because owner dispatch brief lacked literal `branch` verb; owner dispatched Round A |
| 2     | `parent` | commit | fallback after git-executor refusal pattern | round doc must be committed before worker writes; owner dispatched Round A                               |

## Acceptance

| Criterion | Met | Evidence                                                                                                                                         | Verdict  |
| --------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| AC1       | yes | `src/db/migrations.ts` 0051 + `src/db/schema.ts`; `tests/db/schema-drift.test.ts`; `tests/db/occurrence-access-migration.test.ts` (both drivers) | ACCEPTED |
| AC2       | yes | `src/domain/occurrence-access.ts`; `src/repos/occurrence-access-codes.ts` issue/mint/supersede; expiry tests incl DST fall-back                  | ACCEPTED |
| AC3       | yes | repo list/void + router no-store; `tests/api/occurrence-access-codes.test.ts` list/void/404/409/`code_not_active`/archived-cancelled history     | ACCEPTED |
| AC4       | yes | `assertOccurrenceEligible`/route error convention + actor/audit; API + DB tests for 404/422/409/draft/archived/cancelled/withdrawn               | ACCEPTED |
| AC5       | yes | flag PATCH/item response/replacement/copy-off/audit; API flag tests and verified-list exclusion tests                                            | ACCEPTED |
| AC6       | yes | `redeem`/`readVerified` live checks, Q10 restricted audience, scheduled sub-activities, flagged live media, aggregate idempotency, 5/15m limit   | ACCEPTED |
| AC7       | yes | OpenAPI schema/routes regenerated + `/m` and short-host pin test; no dependency/secret; no raw code/phone/PII in DB/list/log                     | ACCEPTED |
| AC8       | yes | `verify:fast` PASS 4/4 (`20:09:49.942Z`) after one unrelated ENOBUFS flake isolated and rerun; `smoke` PASS; no UI/USSD/mock/spec files touched  | ACCEPTED |

## Deviations

- Round A runs in the existing `wt-verify-anon` worktree after the approved spec commit was pushed on `chore/verified-anonymous-access` (PR #396); the worktree was switched to new branch `feat/verified-anonymous-access-r1` at `b46f08f8` so it keeps the installed dependencies. The PR for Round A, when authorised, must exclude the spec-only PR merge dependency or be based on `b46f08f` until PR #396 lands.
- Owner instructed "Push to pr. After dispatch round a" and "Or mock round"; Round A is dispatched now; the mock round is tracked as the next slice before Round B.
- Worker dispatch used `cline-pass/cline-pass/deepseek-v4.1-flash-1214` at 19:33 UTC (off-peak window): same 1214 build as the off-peak ollama-cloud serving, provider window drift only; recorded for the seat audit.
- Tier 2 P2 test-coverage fixes applied after ACCEPT: added a `America/New_York` DST fall-back end-of-day expiry case to `tests/db/occurrence-access-codes.test.ts` (both-driver suite) and an explicit `/m/{token}` + `/{code}` OpenAPI pin to `tests/api/openapi-snapshot.test.ts`; removed unused `accessCodeParamsSchema`; neutralised `assertOccurrenceEligible` wording; cross-referenced the two `event-access:` prefixes.
- Reviewer out-of-scope note logged to `documents/backlog.md`: occurrence deletion guards in `events.ts`/`members.ts` do not yet name `occurrence_access_codes`/`occurrence_access_events`; the `on delete restrict` FK already blocks deletion of history-bearing occurrences.
- Flake record (AGENTS §8): `verify:fast` run at 20:06:10Z failed 3/4 on unrelated `tests/api/members-guardians.test.ts` (`connect ENOBUFS 127.0.0.1`); isolated rerun passed 24 passed/2 skipped; automatic full re-run 2 passed 4/4 at 20:09:49.942Z (one re-run used).

## Review

Seat: consistent - Tier 2 independent Standards + Spec + migration/wire-contract/auth-security-visibility review by off-peak `reviewer-pro` `ollama-cloud/mistral-large-4` returned **ACCEPT** with no P1 findings; the two P2 test-coverage findings (DST expiry case, explicit `/m` OpenAPI pin) and P3 cleanups were applied by the parent and the targeted tests plus `verify:fast` re-ran green. The Implementer row records the worker `cline-pass/cline-pass/deepseek-v4.1-flash-1214` and parent integration on the same 1214 build.
