# Round - verified-anonymous-access-b (Round B: portal Media tab verified-access UI + USSD Event access flow)

|                        |                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - Round B dispatched; portal UI and USSD implementation pending                                                                                                                                                        |
| Tier                   | 2 - portal UI, USSD host sub-flow, auth/security/visibility review                                                                                                                                                          |
| Mode                   | `attended`                                                                                                                                                                                                                  |
| Base                   | `cd0006eb` (main after Round A2 PR #405; includes Round A `bdeefe47`, signed mocks `60764c1f`, menu/mask spec amendment `a15fd251`)                                                                                         |
| Review rounds          | 0                                                                                                                                                                                                                           |
| Gate runs in parent    | 0                                                                                                                                                                                                                           |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25; menu-label/masked-hint amendment approved 2026-12-25) + `member-registrations-ussd.md` + `member-registrations-api.md` amendments |
| Workers                | `single` (two sequential worker slices: portal UI, then USSD; file-disjoint by track)                                                                                                                                       |
| Implementer            | worker opencode/deepseek-v4.1-flash-free (portal UI and USSD); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration)                                                                                                   |
| Verbs this round needs | `branch, commit` (round open; owner said "go on to round b"); integration verbs `push, pr, merge` await owner words                                                                                                         |

Worktree `wt-verify-b`, branch `feat/verified-anonymous-access-b`, base `cd0006eb`. No other worktree has this branch checked out.

`git-seat-budget: 12` = 2 parent fallback briefs (branch + round-doc commit) + 1 merge brief covering commit -> push -> PR -> checks -> squash merge -> pull, within the default 12.

## Context

Round B is the final build round of the approved verified-anonymous-access sequence (spec Build sequence item 4): the portal Media tab officer controls and the anonymous USSD `Event access` host sub-flow, consuming the owner-signed mocks landed at `60764c1f` (portal `v2-events` 47-58 incl. new 54-58; USSD `01/02/03/08/09/44` re-cuts and new `63`-`67`; legacy sidebar `Events` re-cuts). Round A (`bdeefe47`) delivered migration `0051` plus the access-code engine/bearer routes; Round A2 (`cd0006eb`) added the nullable `code_hint`/`codeHint` masked hint. Those contracts are frozen and on main: the portal and USSD consume them without a migration or wire-contract change.

Owner-named gate for Round B (2026-12-25): **`auth/security/visibility`**. No new dependency or external data processor; no `/m` or short-host change; no spec or protected-document edit.

## Gates §17

Owner-named gate for Round B (2026-12-25): **`auth/security/visibility`**. The Tier 2 reviewer gate (Standards + Spec, plus auth/security/visibility review) follows worker integration. No spec edit is authorised: stop and report if a conflict appears.

## Seats

| Seat         | Picked (local) | Window   | Class          | Candidate probed                                          | Basis                                                                                                                                                             |
| ------------ | -------------- | -------- | -------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker-flash | `2026-12-26`   | off-peak | `worker-flash` | `opencode/deepseek-v4.1-flash-free` - answered `PROBE_OK` | free OpenCode 1214 serving leads worker-flash in both windows; owner direction 2026-12-26 limits free seat choices to deepseek flash free and muse-ember-1.1-free |
| reviewer-pro | `2026-12-26`   | off-peak | `reviewer-pro` | `ollama-cloud/mistral-large-4` - answered `PROBE_OK`      | off-peak reviewer-pro lead; worker runs on the 1214 build so the Tier 2 code reviewer is reviewer-pro                                                             |

## Plan

Goal: deliver the officer verified-access controls in the portal event detail Media tab and the anonymous USSD `Event access` flow (`access.code`, `access.event`, `access.activities`, `access.media`) with the `Events` top-level menu label, against the signed mocks and the approved specs, without a migration, wire-contract change, new dependency or spec edit.

Scope and expected files (worker may adjust exact module names only if matching existing structure; report deviations):

- Portal UI: `ui/src/api/occurrence-media.ts` (allow-flag item/inputs, access-code list/issue/void client), `ui/src/pages/OccurrenceMediaPanel.tsx` (per-item `Verified access` read-only badge, per-row Fluent kebab menu, Add/Edit dialog Fluent checkbox + warning, occurrence `Event access code` panel: issue with optional expiry/supersede confirmation, show-once dialog with copy, code history with masked hints/redemptions/void reason, void action, read-only states), `ui/src/pages/OccurrenceMedia.dom.test.tsx`, `ui/src/api/occurrence-media.test.ts` as needed; e2e assertions in `ui/e2e/events.spec.ts` if the existing media flow needs updates (and capture expectations where the signed mocks change the visual).
- USSD: `src/ussd/glossary.ts` (`menu.activities` = `Events`, `menu.event_access`, `prompt.event_code`, `access.activities`, `access.empty`, `access.link_fallback`), `src/ussd/screens.ts` (host sub-flow states return null; activity domain label), `src/ussd/machine.ts` (main menu entry and `Events` label; `access.code` prompt/normalisation/generic errors; verified context in session; `access.event` hub; `access.activities`; `access.media`; live re-check on every render/read; `9 Back`/`00 Main`), `src/ussd/services.ts` and `src/create-app.ts` (inject `OccurrenceAccessCodeRepository`; redeem/readVerified with the USSD phone hash; session-context-only verified ids), `src/ussd/adapters.ts` only if provider pageSize/budget needs it (no new pageSize key).
- Tests: `tests/api/ussd-event-access.test.ts` (or existing USSD API test files), updates to `tests/unit/ussd-glossary.test.ts`, `tests/unit/ussd-budget.test.ts`, `tests/helpers/ussd-context.ts`, and existing USSD menu/feature-block tests for the `Events` label; `ui/src/pages/OccurrenceMedia.dom.test.tsx`, `ui/src/api/occurrence-media.test.ts`; `documents/parity/events-implementation.md` rows 47-58 updated truthfully when gating tests exist.

Acceptance criteria:

1. Portal Media tab per-item control: the table shows a read-only `Verified access` badge (`Allowed` / `Off` / `read-only`), row verbs live in a per-row Fluent overflow/kebab menu (`More actions for <title>`), and the Add/Edit media dialogs carry the Fluent `Checkbox` `Allow verified anonymous access` (default off) with the warning that allowed links/PDFs remain shareable by link and must not contain member personal data; writes send `allowVerifiedAnonymous` on create/replace/patch as the API accepts; withdrawn/cancelled/archived rows are read-only; no occurrence-level toggle; all controls use Fluent UI v9 primitives (no bespoke menus/dialogs/tables/raw controls).
2. Portal Event access code panel: `Issue code` with optional expiry override showing the occurrence-end default and the 7-day cap (explicit future expiry required after the occurrence end), supersede confirmation when an active code exists, show-once dialog showing the six-digit plaintext with Copy and copy that closing it ends it (never listed, looked up or recovered; no SMS/WhatsApp/email; no attendance or member row), active panel masked hint (`Code 48***1`), code history with masked `Event code` hint (`48***1`; legacy rows `******`), status (`Active`/`Expired`/`Voided`), issued by/at, expiry, redemption count, last redeemed, `Void` with optional reason, and the redemptions explanation (successful code entries, repeat sessions count again, not unique people); any authenticated officer may use it with no per-officer implication; cancelled/archived read-only states match the signed mocks 47-58.
3. Portal API client and DOM tests: `ui/src/api/occurrence-media.ts` covers the new allow-flag field/inputs and access-code list/issue/void endpoints; `ui/src/pages/OccurrenceMedia.dom.test.tsx` exercises the new states and verbs (allowed/off/read-only badges, add/edit checkbox + warning, post/withdraw verified-access line, issue default/override/supersede, show-once + copy, history/hints/redemptions, void with reason, read-only and error surfaces); `npm --prefix ui run lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build` pass.
4. USSD menu/glossary: anonymous main menu is `1 Register / 2 Offerings / 3 Events / 4 Attendance / 5 Event access / 6 Exit`; member menu shows top-level `Events` with no `Event access` entry; glossary `menu.activities` = `Events`; keys `menu.event_access`, `prompt.event_code`, `access.activities`, `access.empty`, `access.link_fallback` carry the exact approved full/short copy; internal `activities.*` keys and the verified `1 Activities` label are unchanged; glossary full/short length and GSM 03.38 guards pass.
5. USSD verified flow: `access.code`, `access.event`, `access.activities`, `access.media` are host sub-flow states (not a new blockable domain; `domainForState`/`screenForState` return null; no new pageSize key); `5 Event access` is always shown and opens `access.code` (or `access.event` directly after a live re-check when already verified); code input trims and ignores ASCII whitespace/hyphens and requires six ASCII digits; generic `error.code_invalid` for unknown/expired/voided/superseded/ineligible codes and `error.too_many_tries` at 5 per phone hash/15 minutes; a valid code stores verified code/occurrence ids in session context only, increments the aggregate redemption count/last-redeemed once per verification (repeat frames idempotent), and opens `access.event`; hub shows occurrence context (event name, date/time in event timezone, venue when budget permits; venue dropped at Nalo 120) with `1 Activities` only when scheduled sub-activities exist, `2 Media` only when allowed live media exists, `access.empty` when neither, `9 Back` to anonymous main, `00 Main`; `access.activities` lists non-cancelled scheduled sub-activities (name truncated at 24 chars, start + optional end time) paged with `media` pageSize (2/1, `0 More`), `9 Back` to `access.event`; `access.media` mirrors `activities.media` (title, type, shortened first-party link) paged with `media` pageSize, `9 Back`; never shows `activities.media_link_sms` on the anonymous path and uses truthful `access.link_fallback` when a link cannot fit without truncating a URL.
6. USSD live loss and boundaries: every `access.event`/`access.activities`/`access.media` render/list read re-checks code/occurrence/sub-activity/media/flag live; a code that expires/voids/supersedes or an occurrence that becomes ineligible clears the verified context and returns to `access.code` with generic `error.code_invalid` (no removed item names); removing one item/flag drops it from the list and `access.empty` when nothing remains; an identified member cannot reach `access.*`; the ordinary anonymous Activities list/detail stays `Everyone`-only with no Media action, sub-activity schedule or code entry; no member/registration/attendance/headcount/contribution/notification row is created by redemption or reads; no raw phone/code/PII in responses/logs; no new dependency/secret.
7. USSD tests: API/unit tests drive `POST /ussd/session` through the anonymous menu and the full `access.*` flow, covering menu labels, prompt, normalisation, generic errors, rate limit, aggregate redemption/repeat idempotency, direct re-entry while verified, all live-loss causes, hub/activities/media at 182 and Nalo 120, pagination, empty state, link fallback, never-SMS copy, no row creation, identified-member denial; budget and glossary guards include the new states; all pass.
8. Traceability and gates: `documents/parity/events-implementation.md` rows 47-58 updated truthfully (implemented verdict with an existing gating test title each; `tests/meta/events-implementation.test.ts` passes); no spec, protected-document, mock-catalogue, manifest or `/m` change; `npm run verify:fast`, `npm run ui:test`, `npm run ui:test:dom`, `npm run ui:lint`, `npm run ui:typecheck`, `npm run ui:build` and `npm run smoke` pass; changed files stay in scope.

## Verification

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-26T07:50:10.348Z profile=docs steps=4/4 lines=4 bytes=732

## Cost ledger

| Seat class               | Model                               | Outcome             | Wall-clock | Tokens     | Skills loaded |
| ------------------------ | ----------------------------------- | ------------------- | ---------- | ---------- | ------------- |
| worker-flash (probe)     | `opencode/deepseek-v4.1-flash-free` | answered `PROBE_OK` | n/a        | unreported | none          |
| reviewer-pro (probe)     | `ollama-cloud/mistral-large-4`      | answered `PROBE_OK` | n/a        | unreported | none          |
| worker-flash (portal UI) | `opencode/deepseek-v4.1-flash-free` | pending             | pending    | unreported | none          |
| worker-flash (USSD)      | `opencode/deepseek-v4.1-flash-free` | pending             | pending    | unreported | none          |
| reviewer-pro (Tier 2)    | `ollama-cloud/mistral-large-4`      | pending             | pending    | unreported | none          |

## Git writes

| Brief | Actor    | Verb   | Variant                                     | Reason                                                                                          |
| ----- | -------- | ------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | fallback after git-executor refusal pattern | owner said "go on to round b" without a literal branch verb; fresh round worktree cut from main |
| 2     | `parent` | commit | fallback after git-executor refusal pattern | round doc must be committed before worker writes; owner said "go on to round b"                 |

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

- Owner instructed "go on to round b"; fresh worktree `wt-verify-b` on branch `feat/verified-anonymous-access-b` cut from main `cd0006eb` (the Round A2 worktree `wt-verify-a2` was the source of the installed dependencies; no lockfile changed between `60764c1f` and `cd0006eb`).
- Worker runs on the free OpenCode 1214 serving `opencode/deepseek-v4.1-flash-free` per the worker-flash ranking in both windows and the owner's 2026-12-26 direction that free seat choices are limited to `opencode/deepseek-v4.1-flash-free` and `opencode/muse-ember-1.1-free`. Portal UI and USSD are dispatched as sequential worker slices on the one worktree so each track's tests run without collision; the files are disjoint by track.

## Review

Seat: consistent - the Implementer row records the Round B worker slices (portal UI, USSD; pending) as `worker opencode/deepseek-v4.1-flash-free` and the parent integration on `ollama-cloud/deepseek-v4.1-flash:1214`; the Tier 2 reviewer gate (`ollama-cloud/mistral-large-4`) follows worker delivery, so no review verdict is claimed yet.
