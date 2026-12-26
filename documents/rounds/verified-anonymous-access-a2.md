# Round - verified-anonymous-access-a2 (Round A2: masked code hint migration + codeHint API)

|                        |                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - Tier 2 ACCEPT; parent gates green; owner said "merge" (full chain commit -> push -> PR -> checks -> squash merge -> pull)                                |
| Tier                   | 2 - migration, bearer wire contract (`codeHint`), authentication/visibility and security review                                                                 |
| Mode                   | `attended`                                                                                                                                                      |
| Base                   | `60764c1f` (main after PR #401 mocks)                                                                                                                           |
| Review rounds          | 1                                                                                                                                                               |
| Gate runs in parent    | 2                                                                                                                                                               |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25; menu-label/masked-hint amendment approved 2026-12-25) + API amendment |
| Workers                | `single`                                                                                                                                                        |
| Implementer            | worker opencode/deepseek-v4.1-flash-free (Round A2 masked code hint migration/API); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration)                  |
| Verbs this round needs | `branch, commit` (round open; owner said "dispatch round a2"); integration verbs `push, pr, merge` await owner words                                            |

Worktree `wt-verify-a2`, branch `feat/verified-anonymous-access-a2`, base `60764c1f` (main after PR #401 mocks). No other worktree has this branch checked out.

`git-seat-budget: 12` = 2 parent fallback briefs (branch + round-doc commit) + 1 merge brief covering commit -> push -> PR -> checks -> squash merge -> pull, within the default 12.

## Context

Round A2 of the approved verified-anonymous-access build sequence (spec Build sequence item 2; owner answered mock 56 with option A - masked hint `NN***N` - and reconfirmed the Round A gates for Round A2 on 2026-12-25). Round A already landed migration `0051_verified_anonymous_access`, the access-code engine and bearer routes on main (`bdeefe47`). The owner-signed mock round landed at `60764c1f` (portal states 54/56 show `Code 48***1`, `48***1`/`73***6`/`21***9` and explain redemptions as successful code entries, not unique people).

Round A2 delivers the small backend-only masked-hint follow-up:

- migration `0052_occurrence_access_code_hint`: nullable `code_hint text` on `occurrence_access_codes` with check `code_hint is null or code_hint ~ '^[0-9]{2}\*{3}[0-9]$'`; no backfill - pre-existing rows stay null and display `******`; the 0051 table/checks are otherwise unchanged;
- new issuance writes the masked `NN***N` hint (first two digits + `***` + last digit, derived from the plaintext at issue before discarding it) alongside the existing `event-access:` HMAC hash; full plaintext stays show-once in the `201` issue response only, never stored, logged, listed or recoverable;
- `AccessCode` item responses for issue, list and void gain `codeHint` (`NN***N` string for new codes, `null` for pre-existing legacy rows); list/void still never return the plaintext or hash, and `Cache-Control: no-store` is unchanged;
- Drizzle schema mirror and drift test; OpenAPI snapshot/descriptions; both-driver DB tests and bearer API tests.

Out of scope for Round A2: portal UI controls/dialogs (Round B), USSD `access.*` states/glossary/guard (Round B), mocks/catalogues/baselines, any change to `/m/{token}`, legacy `/m/<16-hex>`, short-host routes/limiter/OpenAPI, media flag PATCH, and any new dependency/external processor. Spec edits are not authorised: stop and report if a conflict appears.

## Gates §17

Owner-named gates for Round A2 (reconfirmed 2026-12-25 with the 56 A masked-hint answer): **migration, wire-contract, auth/security/visibility**. No external data processor and no `/m` change. The Tier 2 reviewer gate (Standards + Spec, plus migration, wire-contract and auth/security/visibility review) follows worker integration.

## Seats

| Seat         | Picked (local) | Window   | Class          | Candidate probed                                          | Basis                                                                                                                                                             |
| ------------ | -------------- | -------- | -------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker-flash | `2026-12-26`   | off-peak | `worker-flash` | `opencode/deepseek-v4.1-flash-free` - answered `PROBE_OK` | free OpenCode 1214 serving leads worker-flash in both windows; owner direction 2026-12-26 limits free seat choices to deepseek flash free and muse-ember-1.1-free |
| reviewer-pro | `2026-12-26`   | off-peak | `reviewer-pro` | `ollama-cloud/mistral-large-4` - answered `PROBE_OK`      | off-peak reviewer-pro lead; worker runs on the 1214 build so the Tier 2 code reviewer is reviewer-pro                                                             |

## Plan

Goal: add the owner-approved masked display hint `code_hint` (`NN***N`) to occurrence access codes through the `0052` nullable migration, expose `codeHint` on every access-code item response, mirror the column in Drizzle, regenerate the OpenAPI snapshot and cover the change with both-driver DB and bearer API tests, with no UI/USSD/mock/spec change.

Scope and expected files (worker may adjust exact module names only if matching existing structure; report deviations):

- `src/db/migrations.ts` (new `0052_occurrence_access_code_hint`), `src/db/schema.ts` (Drizzle mirror), drift test updates;
- `src/domain/occurrence-access.ts` masked-hint derivation from the six-digit plaintext;
- `src/repos/occurrence-access-codes.ts` store `code_hint` at issue and project `codeHint` on issue/list/void;
- `src/schemas/occurrence-access.ts` `accessCodeSchema` gains nullable `codeHint`; `src/openapi.ts` snapshot/descriptions;
- tests: `tests/db/occurrence-access-codes.test.ts`, `tests/db/occurrence-access-migration.test.ts`, `tests/db/schema-drift.test.ts`, `tests/api/occurrence-access-codes.test.ts`, `tests/api/openapi-snapshot.test.ts`.

Acceptance criteria:

1. Migration `0052_occurrence_access_code_hint` adds nullable `code_hint text` to `occurrence_access_codes` with check `code_hint is null or code_hint ~ '^[0-9]{2}\*{3}[0-9]$'`; applies on an existing 0051 PGlite database and on pg; existing rows stay null with no backfill; Drizzle mirror and schema-drift test agree.
2. Issuing a code stores the masked hint derived from the plaintext (`NN***N`: first two digits + `***` + last digit, e.g. `482911` -> `48***1`) with the existing `event-access:` HMAC hash; the full plaintext is returned only once in the `201` response and never stored, logged, listed or recoverable; new issuance always stores a hint matching the plaintext.
3. Issue item, list items and void item responses all include `codeHint` (`NN***N` for new codes; `null` for pre-existing legacy rows, which clients display `******`); list/void still never expose plaintext or hash; `Cache-Control: no-store`, statuses, supersede and void semantics are unchanged.
4. OpenAPI snapshot/descriptions include `codeHint` on `AccessCode` and the issue/list/void response schemas; no other wire contract changes (media flag PATCH, 404/409/422 error mapping, `/m/{token}`, `/m/<16-hex>` and short-host routes unchanged); no new dependency or config secret.
5. Both-driver DB tests and bearer API tests cover 0052 (existing-DB migration, check constraint, stored hint matches plaintext, legacy null row, plaintext never stored in DB or listed) and pass; tests fail before and pass after where applicable; `npm run verify:fast` and `npm run smoke` (parent) green; no UI/USSD/mock/spec files touched.

## Verification

| Gate               | Command                                                                                                                                                                                                           | Result                                                                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| docs (round open)  | `node scripts/verify.mjs docs`                                                                                                                                                                                    | PASS 4/4 - `gate-run 2026-12-26T06:43:13.656Z profile=docs steps=4/4 lines=4 bytes=733`                                                               |
| worker targeted    | `npx vitest run tests/db/occurrence-access-migration.test.ts tests/db/occurrence-access-codes.test.ts tests/db/schema-drift.test.ts tests/api/occurrence-access-codes.test.ts tests/api/openapi-snapshot.test.ts` | PASS 5 files / 50 tests (PGlite; pg suites skip without `TEST_DATABASE_URL`)                                                                          |
| worker fast run 1  | `npm run verify:fast`                                                                                                                                                                                             | FAIL 3/4 - unrelated timeout `tests/api/notification-plan-materialisation.test.ts` (15000ms); isolated rerun PASS 12/12                               |
| worker fast rerun  | `npm run verify:fast`                                                                                                                                                                                             | PASS 4/4 - `gate-run 2026-12-26T07:02:30.537Z profile=fast steps=4/4 lines=4 bytes=711`; 179 files passed / 1 skipped, 2147 tests passed / 83 skipped |
| worker smoke       | `npm run smoke`                                                                                                                                                                                                   | PASS (`smoke: PASS`)                                                                                                                                  |
| parent fast        | `npm run verify:fast`                                                                                                                                                                                             | PASS 4/4 - `gate-run 2026-12-26T07:08:31.253Z profile=fast steps=4/4 lines=4 bytes=711`                                                               |
| parent smoke       | `npm run smoke`                                                                                                                                                                                                   | PASS (`smoke: PASS`)                                                                                                                                  |
| docs (post-review) | `node scripts/verify.mjs docs`                                                                                                                                                                                    | PASS 4/4 - `gate-run 2026-12-26T07:11:43.703Z profile=docs steps=4/4 lines=4 bytes=732`                                                               |

gate-run 2026-12-26T07:08:31.253Z profile=fast steps=4/4 lines=4 bytes=711

## Git writes

| Brief | Actor    | Verb   | Variant                                     | Reason                                                                                                       |
| ----- | -------- | ------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | fallback after git-executor refusal pattern | owner said "dispatch round a2" without a literal branch verb; fresh round worktree cut from main             |
| 2     | `parent` | commit | fallback after git-executor refusal pattern | round doc must be committed before worker writes; owner said "dispatch round a2"                             |
| 3     | `parent` | merge  | fallback after git-executor pattern         | owner said "merge" while work uncommitted; full chain commit -> push -> PR -> checks -> squash merge -> pull |

## Acceptance

| Criterion | Met | Evidence                                                                                                                                                                                                                                       | Verdict  |
| --------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AC1       | yes | `0052_occurrence_access_code_hint` in `src/db/migrations.ts` + `src/db/schema.ts`; existing-0051 rewind/legacy-null/check tests in `tests/db/occurrence-access-migration.test.ts`; `tests/db/schema-drift.test.ts`                             | ACCEPTED |
| AC2       | yes | `accessCodeHint` in `src/domain/occurrence-access.ts`; `code_hint` stored alongside HMAC at issue in `src/repos/occurrence-access-codes.ts`; plaintext show-once only; DB/API tests assert stored hint matches and row/list/log lack plaintext | ACCEPTED |
| AC3       | yes | `toAccessCode` maps `codeHint` for issue/list/void; API tests cover masked new codes, legacy `null` list/void, no-store, statuses/supersede/void unchanged                                                                                     | ACCEPTED |
| AC4       | yes | `codeHint: z.string().nullable()` in `src/schemas/occurrence-access.ts`; `src/openapi.ts` + `openapi.json` regenerated; `tests/api/openapi-snapshot.test.ts` strengthened; no other wire change                                                | ACCEPTED |
| AC5       | yes | targeted 5 files / 50 tests pass; `verify:fast` PASS 4/4 (`07:08:31.253Z`) after one unrelated timeout isolated/rerun; `smoke` PASS; no UI/USSD/mock/spec/manifest/`/m` files touched                                                          | ACCEPTED |

## Deviations

- Owner instructed "dispatch round a2"; fresh worktree `wt-verify-a2` on branch `feat/verified-anonymous-access-a2` cut from main `60764c1f` (the old Round A worktree was removed after merge).
- Worker runs on the free OpenCode 1214 serving `opencode/deepseek-v4.1-flash-free` per the worker-flash ranking in both windows and the owner's 2026-12-26 direction that free seat choices are limited to `opencode/deepseek-v4.1-flash-free` and `opencode/muse-ember-1.1-free`.
- `openapi.json` was regenerated via `npx tsx scripts/openapi-snapshot.mjs`; the committed snapshot moved with the schema/description change (the file list in the brief omitted it but the snapshot test requires it in sync).
- Pooled `pg` driver suites were skipped locally because `TEST_DATABASE_URL` is unset; the new migration/repository assertions live in the existing both-driver suites and run on `pg` when configured.
- Flake record (AGENTS §8): worker `verify:fast` run 1 failed 3/4 on unrelated timeout `tests/api/notification-plan-materialisation.test.ts` (15000ms); isolated rerun PASS 12/12; second full `verify:fast` PASS 4/4 at `2026-12-26T07:02:30.537Z` (one re-run used). Parent `verify:fast` PASS 4/4 at `2026-12-26T07:08:31.253Z`; parent `smoke` PASS.
- Tier 2 P3 notes (non-blocking): `ACCESS_CODE_HINT_PATTERN` is exported from `src/domain/occurrence-access.ts` and currently unused in `src/` (the SQL check and tests carry the pattern; kept as the documented domain contract for Round B); no code change required.

## Review

Seat: consistent - Tier 2 independent Standards + Spec + migration/wire-contract/auth-security-visibility review by off-peak `reviewer-pro` `ollama-cloud/mistral-large-4` returned **ACCEPT** with no P1/P2 findings (shell was permission-denied in the reviewer session, so it reviewed the working-tree files by direct reads; the parent ran the gates). P3 notes only: `ACCESS_CODE_HINT_PATTERN` exported but unused in `src/` (documented contract, non-blocking), and the acceptance table was filled by the parent on accept. The Implementer row records the Round A2 worker `opencode/deepseek-v4.1-flash-free` and parent integration on `ollama-cloud/deepseek-v4.1-flash:1214`.
