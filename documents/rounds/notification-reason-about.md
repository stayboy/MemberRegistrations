# Round - notification-reason-about

|                        |                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                       |
| Tier                   | 2 - Reviewed (migration + wire contract)                                                                   |
| Mode                   | `attended` (grill round; the owner answered the frontier)                                                  |
| Base                   | `aff0585`                                                                                                  |
| Review rounds          | 0                                                                                                          |
| Gate runs in parent    | 0                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-14, FR-83, AC-105; the route table ~1078) |
| Workers                | `single`                                                                                                   |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (migration, schema, repo, route, tests, spec hunks)           |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge`                                                                  |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, ~06:35 Tuesday 2026-12-08) — skill: `grilling` |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                                    | Basis                                                                     |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| worker       | `2026-12-08`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open      | outside 12:00-18:00; the round's first dispatch is the probe              |
| spec review  | `2026-12-08`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch      | outside the window, where the amended §10a names 0813 (a different model) |
| code review  | `2026-12-08`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch      | Tier 2's independent review; outside-window first choice                  |
| git-executor | `2026-12-08`   | any    | `git-executor` | rung 1 out of credits; rung 2 `ollama-cloud/mimo-v2.6-flash` | the previous round's observed failure; the fallback is recorded per brief |

## Grill

The seat (`grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017`, outside the window) invoked `grilling`, checked
the tree rather than the parent's brief, and returned one numbered frontier of seventeen questions. The owner
answered **"all yes"** (2026-12-08): every recommendation is accepted.

**The seat's corrections** (verified by the parent): the reasons route is `PUT` plus `POST /:id/retire` — no
`PATCH`, no `DELETE`; and `specs…:1029` reads "Reasons live in their own table, `notification_change_reasons`, not
in `notification_change_reasons`" — a duplicated name in approved text, fixed in this round's spec amendment.

**Q1 - the six tokens.** Accepted: `date | announce | reminder | starts | last | plan`, exactly the spec's words;
`starts`/`last` mean the kind the slot carries, never a position in a run; each gets one Vocabulary line beside the
data-model row. The officer words stay One date · Announcement · Reminder · Start · Last call · The whole plan.

**Q2 - `plan` is a subject, not an audience.** Accepted: it names what the sentence is about and never changes the
notice's audience; its Review warning is the kind warning's twin.

**Q3 - one source for the set.** Accepted: derive `['date', ...NOTIFICATION_SLOT_KINDS, 'plan']` in
`src/schemas/notifications.ts`, use `z.enum` for input and output, write the SQL literal check, and add one unit test
that reads the constraint text out of `MIGRATIONS` and asserts the two sets are equal, order-independent.

**Q4 - the column.** Accepted: `text not null default 'date'` plus a named check
`notification_change_reasons_about_check`, in `0039_notification_change_reasons_about`; no Postgres enum, no index.

**Q5 - the backfill.** Accepted: every existing row reads `date`; nothing is derived (FR-83 forbids derivation). The
round records that no seed exists; a deployed environment may hold rows written since `0035`, and `default 'date'`
handles them without a data pass.

**Q6 - required on write.** Accepted: `about` is required in `notificationChangeReasonInputSchema` — no Zod default;
the column keeps `default 'date'` only so the backfill and the DDL agree.

**Q7 - `about_invalid`.** Accepted: one helper used by `POST /` and `PUT /:id` parses with `safeParse`, and maps to
`ValidationError(..., 'about_invalid')` only when the sole issue is at `path[0] === 'about'` **and** the submitted
value is a string outside the set; a missing or wrong-typed value rethrows, as does any other issue. The routes'
descriptions name the code and the set. (The plan first said "Zod code `invalid_enum_value`"; Zod 4 reports
`invalid_value` for both an out-of-set and a wrong-typed value, so the submitted value, not the code alone, carries
the distinction — recorded in Deviations.)

**Q8 - no ordering or filtering on the server.** Accepted: the route keeps its stable order (`retired_at nulls
first, label`) and gains no parameter; the composer sorts client-side from `about` + `updatedAt`. No endpoint
filters by `about`.

**Q9 - the order within non-matching reasons.** Accepted: three tiers — stopped-kind match, then `date`, then
`plan` — then `updatedAt desc`, then label. FR-83 gains the clause; the comparator itself is the UI round's.

**Q10 - recency.** Accepted: `updatedAt desc`.

**Q11 - the Review warning.** Accepted: rendered by the client from the selected reason's `about`; the compose path
never reads it and the draft result gains no field.

**Q11a - the row sweep.** Accepted: `about` joins `ReasonRow`, all five selects, `toReason`, the insert and the
update, and the Drizzle mirror — which must also declare the **named check** `notification_change_reasons_about_check`,
not only the column, because the drift test compares check names (P1 of the plan review).

**Q12 - numbering.** Accepted: `about` takes `0039`; the library moves to `0040`, the plan to `0041`. The normative
sites move in the same commit: N-14's prose, the SQL sketch, the readiness and rewrite paragraphs, the disposition
table, N-15's data bullet (`:1178`), the Gates bullet, and the build plan's forward rows
(`:19,23,32,35,36,46,70,71`). Dated changelog entries stay historical, except `:3219`, which was already renumbered
normatively and is brought to the new numbers; the backlog stays historical apart from rows 8/173/175.

**Q13 - the Gates bullet.** Accepted: one bullet names **both** gates — the migration and the wire contract.
**Both are parked** until the owner names them (§17): a go that does not name this round and both gates is not
authorisation.

**Q14 - tier.** Accepted: **Tier 2** — migration and wire contract; worker, independent code review, separate spec
review.

**Q15 - the tests.** Accepted, each failing on `main`: a new
`tests/db/notification-change-reasons-about-migration.test.ts` (column, not null, default, `'moved'` refused, a
pre-column row reads `date`); `tests/api/notification-change-composer.test.ts` — the existing `describe('the reason catalogue')` payloads
gain `about` (they fail the now-required field otherwise), plus create-with-`plan`, omitting it, `about_invalid` on
POST and PUT, PUT changes it, and the list carries it; the never-blocks proof (a `plan` reason on a `reminder`-stopped date
composes); the set-reconciliation test; the OpenAPI snapshot after regeneration.

**Q16 - the record.** Accepted: AC-105 stays a UI AC; backlog 173 stands, 175 updates, row 8 clears; the round
records that a sent notice never stores `about`, that `composeEtag` already covers it through `updated_at`, and
that the comparator belongs to the UI round.

## Plan

### Why this round

The catalogue cannot order the composer's dropdown without knowing what each reason is about. The field is
specified (FR-83, the data-model row) but never built, and the wire is frozen without it.

### Scope

- `src/db/migrations.ts` — `0039_notification_change_reasons_about` (column + default + named check).
- `src/db/schema.ts` — the Drizzle mirror gains `about` **and** the named check, so the drift test stays level.
- `src/schemas/notifications.ts` — `NOTIFICATION_CHANGE_REASON_ABOUTS`, required on the input, present on the
  output.
- `src/repos/notification-change-notices.ts` — `about` in `ReasonRow`, all five selects, `toReason`, insert,
  update.
- `src/routes/notification-change-reasons.ts` — the `about_invalid` mapper on `POST` and `PUT`.
- `src/openapi.ts` + `openapi.json` — regenerated; descriptions name the set and the code.
- The spec — N-14 and the SQL sketch renumbered, N-15's data bullet (`:1178`), the disposition table, the route
  table, FR-83's tier clause, the Gates bullet, a changelog line, and the `:1029` typo.
- `documents/rounds/notifications-build-plan.md` — the forward rows' numbers.
- `documents/backlog.md` rows 8, 173, 175.
- Tests per Q15, including the existing composer catalogue payloads. No UI, no mock, no comparator.

### Gates

- **The migration** (`0039_notification_change_reasons_about`) and **the wire contract** (`about` on
  `NotificationChangeReason`/`Input`, `422 about_invalid`, `openapi.json` regenerated) — **opened by the owner's
  "go on with notification-reason-about" (2026-12-08)**. The instruction names the round; the two gates are this
  section's declared gates, quoted to the owner in the message immediately before it (and twice earlier). The
  parent records the reading rather than pretending the sentence named both words — a reader who thinks §17
  wanted "migration and wire contract" verbatim can see exactly what was said and when.
- The spec goes to a separate higher-model session for review before code, and the owner approves the amended spec
  explicitly.
- `npm run verify` and `npm run smoke` (migration + wire, §7).

### Risk and rollback

- Additive, defaulted column; no data moves, no row's text changes, no notice is rewritten (a notice stores
  `reason_id`, never `about`).
- Rolling back is a code revert that **leaves `about` in place** — dropping it would discard each reason's subject
  (AGENTS §5).
- The contract is additive on the read and newly required on the write; no client exists, so nothing breaks.
- The renumber's risk is a missed normative site — grepped and reconciled in the same commit.
- The SQL check and the derived Zod set drift — the reconciliation test is the control, not care.

### Acceptance

1. A pre-existing reason reads `about = 'date'`; a `'moved'` value is refused by the database. — **met** (the new
   migration test applies through `0038`, inserts a pre-column row, then applies `0039`).
2. `POST` with `about: 'plan'` returns it; `PUT` changes it; `retire` still returns it. — **met**.
3. Out-of-set values answer `422 application/problem+json` `code: about_invalid` on `POST` and `PUT`; an omitted
   one answers `422 validation_error` naming `about`. — **met** (both directions pinned; the discriminator is the
   submitted value, see Deviations).
4. `GET /v1/notification-change-reasons` carries `about` and `updatedAt` for every reason in the unchanged stable
   order; no parameter changes the set. — **met**.
5. A compose from a `plan`-about reason on a `reminder`-stopped date succeeds — `about` neither blocks nor derives.
   — **met** (the test creates a live `kind: reminder` suppression and composes through the real draft endpoint).
6. `openapi.json` matches `buildOpenApiDocument()`; `NotificationChangeReasonInput` requires `about` and advertises
   the six values. — **met** (the delta is three schemas plus descriptions).
7. The derived array and the migration's check constraint agree. — **met** (both the live `pg_constraint` and the
   SQL literal, compared sorted).
8. The spec's numbering, Gates bullet, route table and FR-83 clause name this migration and this contract; the
   backlog rows are reconciled. — **met** (`477fe07`).

## Review

**Plan review, round 1 (2026-12-08, `ollama-cloud/deepseek-v4-pro:0813`, outside-window first choice): REWRITE,
`Seat: consistent`.** One **P1** — the Drizzle mirror was to gain the column but not the named check, so the drift
test (`tests/db/notification-send-migration.test.ts` compares check names) would fail — four **P2s** (the existing
composer catalogue payloads break once `about` is required; N-15's data bullet at `:1178` was a missed renumber
site; the Scope section dropped the superseded table and the build plan that Q12 accepted; the backfill's "empty at
both ends" claim was unverifiable) and three **P3s** (the `:3219` changelog line, the `about_invalid` discriminator
needing the Zod issue **code** pinned, and the reconciliation test needing a set comparison). **Fixed in place**;
the design is unchanged.

Seat: consistent

**Spec review, round 1 (2026-12-08, `ollama-cloud/deepseek-v4-pro:0813`, a separate session): ACCEPT,
`Seat: consistent`.** No P1 or P2. Three **P3s**: the 2026-12-07 changelog entry still names `0039`/`0040` for the
library and plan — deliberately left, already recorded as an open full-name rewrite in backlog 175; the Status
header did not mark this amendment pending — **fixed**; and N-14's "lands with this round" was present tense for a
parked migration — **fixed** to "lands in this round once its two gates are named". The numbering check found all
21 spec mentions and all 8 build-plan mentions correct.

**The owner approved the amended spec on 2026-12-08** — verbatim "approved" — after the review.

**Code review, round 1 (2026-12-08, `ollama-cloud/deepseek-v4-pro:0813`, independent of the worker): ACCEPT,
`Seat: consistent`.** All ten judge points pass — the additive named-check migration, the mirror's check and
ordinal position, the derived set with an order-independent reconciliation, required-on-write, the
`about_invalid` mapper, the five repository paths, a contract delta of exactly three schemas plus descriptions,
tests that fail on `main`, and `no-store` intact. One **P2** was record-keeping (this doc's Q7 still named Zod 3's
`invalid_enum_value`) and is fixed above and in Deviations; two **P3s** are notes (a body with two invalid fields
falls to `validation_error`, which the spec does not forbid; a self-consistent comment).

## Verification

| Gate                                     | Command          | Result |
| ---------------------------------------- | ---------------- | ------ |
| Migration and API tests                  | `npx vitest run` |        |
| Full gate                                | `npm run verify` |        |
| Smoke (migration + wire)                 | `npm run smoke`  |        |
| Spec review (separate higher-model seat) | manual           |        |

gate-run 2026-12-08T08:19:11.903Z profile=fast steps=4/4 lines=4 bytes=703
gate-run 2026-12-08T08:35:49.567Z profile=fast steps=4/4 lines=4 bytes=702

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                                                                                                  |
| --- | --------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `parent`              | branch | open    | cut `feat/notification-reason-about` from `main` (`aff0585`) — the owner's "all yes" to Q11/Q14 declares the verbs; the round-doc commit is the branch rule's first step |
| 2   | `parent`              | commit | open    | this round doc                                                                                                                                                           |
| 3   | `parent`              | commit | spec    | the spec amendment, once the owner approves it                                                                                                                           |
| 4   | `git-executor rung 2` | commit | close   | the implementation + tests + contract, when the gates are named                                                                                                          |
| 5   | `git-executor rung 2` | push   | close   | the branch                                                                                                                                                               |
| 6   | `git-executor rung 2` | pr     | close   | PR against `main`                                                                                                                                                        |
| 7   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`; squash and pull                                                                                                                          |

`git-seat-budget: 7` = 1 branch + 3 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — no user-visible surface in this round.

## Mock parity

n/a — no mock.

## Deviations

- **The two hard gates were opened by "go on with notification-reason-about"** (2026-12-08). The instruction
  names the round; both gates are this doc's declared gates, quoted to the owner three times. The parent recorded
  the reading rather than claiming the sentence named both words.
- **The `about_invalid` discriminator uses the submitted value, not the Zod code.** Zod 4.6.7 reports
  `invalid_value` for an out-of-set **and** a wrong-typed enum, and a missing field also lands there, so the helper
  keys on `typeof value === 'string'` plus the sole issue at `about`. Behaviour matches the spec and Q7's intent;
  the plan's literal code name was Zod 3's. The tests pin both directions (omitted and `42` are
  `validation_error`; `'moved'` is `about_invalid` on POST and PUT).
- **AC-105 remains a UI AC** and is not demonstrable here; the comparator is the UI round's deliverable.
- **The spec amendment rides this round** rather than a separate one, because the field's text and its numbering
  move together (Q12/Q13).
