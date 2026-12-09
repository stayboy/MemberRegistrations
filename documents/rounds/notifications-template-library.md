# Round - notifications-template-library

|                        |                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                    |
| Tier                   | 2 - Reviewed (migration + wire contract)                                                                                                |
| Mode                   | `attended` (the grill's R1 round; the owner answered "all yes")                                                                         |
| Base                   | `e2cfb37`                                                                                                                               |
| Review rounds          | 0                                                                                                                                       |
| Gate runs in parent    | 1                                                                                                                                       |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-15, FR-64-FR-89, AC-93-AC-95)                                          |
| Workers                | `single`                                                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (contract PR, then migration, repo, routes and tests)                                      |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                 |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 03:00 Wednesday 2026-12-09) — skill: `grilling`; `grill-me` read and quoted |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                               | Basis                                                                   |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| worker       | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open | outside 12:00-18:00; the first dispatch is the probe                    |
| spec review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | outside the window, where section 10a names 0813                        |
| code review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | Tier 2's independent review                                             |
| git-executor | `2026-12-09`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash` — promoted 2026-12-09    | the free rung failed twice; the replacement is recorded in `seats.json` |

## Grill

The seat (`grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017`, outside the window) did the compliance step and
proved it (`grill-me body:` quoted; `loaded: grill-me (read) -> grilling (Skill tool)`). It corrected the parent's
drawing path — the library states are **`mockups/notifications/45`-`48`**, not `v2-events` — and the owner answered
**"all yes"** (2026-12-09).

**The precondition (Q1).** The 2026-12-02 kinds-and-readiness amendment - whose clauses R1 builds (FR-86-FR-89,
AC-93-AC-96) - is **pending the reviewer seat and the owner's re-approval** by its own Status block. R1 does not build
before that pass and the owner's explicit approval.

**Q2-Q18 accepted:**

- **Additive contract only** — twelve template route-method pairs and their schemas; the plan routes, the retired plan
  schema and the three event-flier verbs stay until R2 deletes them with their own gate. The divergence page's
  "resolved by R1" claims are corrected to R2.
- **The list read** the signed landing needs: `?state=all|draft|ready|archived&q=`, head `revision`, derived `state`,
  kinds from the head, scope labels resolved server-side, and the three counts (matching events, in force, older in
  force); one statement with lateral counts.
- **The detail read carries `revisions[]`** newest first, and `revisionCount` = the head number. The drawing's
  "Revisions 4 · r8" is a defect, corrected at UI1's open as a §14 re-cut (protected catalogue).
- **The ETag is `rN.<canonical hash of the stored draft>`**, not the revision number, so a peer's save is detected
  while the officer's own failed save is not punished. The canonical form is the revision's `scope`, `schedule` and
  `content`, serialised as JSON with sorted keys, no insignificant whitespace and numbers as stored; its test is
  `tests/unit/notification-template-schemas.test.ts` :: "hashes the same draft to the same ETag and a changed one to a
  new ETag".
- **Create carries the whole write** including the preset slots the client copied; no server-side defaulting; an
  absent schedule is an empty draft.
- **The five-row schedule in 45 is a preset value**, not `DEFAULT_SLOT_TEMPLATE`; UI1 seeds it through Admin.
- **Two vocabularies and bounds for one round**: a template anchor set (`revision`) and 20 slots / ±20160; the landed
  plan enum stays `publish` and 12 / ±10080 until R2.
- **Scope targets** stored as ids, labels resolved at read; `tag` is in the enum and refused `422 unknown_target` at
  save.
- **Each template slot carries a stable `slotId`** for per-slot overrides, with `positionInKind`/`kindCount` derived
  by the **resolver** - the one function R2's materialisation also calls - and an override on the first slot of its
  kind, or on an unknown `slotId`, is `422 slot_override_invalid`.
- **An inbox body without an SMS body is refused** `422 inbox_without_sms`.
- **`event_fliers` is widened, not swapped**: nullable plan columns stay, template columns added, one exactly-one-
  shape check.
- **`0040` renames the old table's constraints and indexes**, and R1 updates every reference: about nineteen in
  `src/repos/notification-plans.ts`, `notification-instances.ts`, `notification-deliveries.ts` and
  `notification-change-notices.ts`, the Drizzle mirror, and the four tests that assert constraint or table names
  (`tests/db/event-notifications-migration.test.ts`, `tests/db/notification-send-migration.test.ts`,
  `tests/api/notification-plans.test.ts`, `tests/api/notification-preview.test.ts`).
- **No audit table**: attribution rides the template and revision columns.
- **Publish returns the full detail and is idempotent; archive is idempotent and has no un-archive.**
- **Tests split by PR**: PR1 schema-only plus the snapshot; PR2 the migration on both drivers, the repo, the API
  cases and the flier re-key, with `smoke`.
- **Tier 2**, single worker, no mock gate. The migration's name is the **spec's**: `0040_notification_templates_first`
  (N-14, N-15 and the Gates section all carry it, and the 2026-12-08 changelog records the renumber). The **build
  plan's standing list** dropped the `_first` and is what gets corrected — not the spec.

## Plan

### Scope

- **Precondition**: the spec pass on the 2026-12-02 amendment, then the owner's re-approval.
- **PR1, contract-only**: the twelve template routes in `src/openapi.ts` and the schemas in
  `src/schemas/notifications.ts` (template record, revision, scope, schedule with `slotId`, content, the ETag, the
  error codes), the regenerated `openapi.json`, the twelve template paths added to the snapshot's **named-path
  list** (`tests/api/openapi-snapshot.test.ts:16-36`), and the schema-only tests.
- **PR2, handlers**: `0040_notification_templates_first` (rename aside with its constraints and indexes, the library tables,
  the `event_fliers` widening), the Drizzle mirror, the repository, the routes, the API cases, the flier re-key, and
  the six plan queries' textual rename.
- **Docs**: the divergence page's R2 correction; the **build plan's** `0040_notification_templates` becomes
  `0040_notification_templates_first` to match the spec (the second spec pass confirmed the spec is right and the
  plan is the stale one); the spec header's approval record after the owner's word.

### Gates

- **The migration** `0040_notification_templates_first` — the spec names it, the standing list carries the gate; the
  owner's "all yes" names the round and the list names the gate.
- **The template wire contract** — the same.
- The spec pass and the owner's re-approval come **before PR1**: the contract itself encodes the amendment's wire
  shapes, so §2's "before the implementer builds against it" reaches the contract, not just the handlers.
- `npm run verify`; `npm run smoke` (migration + wire).

### Risk and rollback

- The rename-aside is textual but its rollback is a companion migration; the round says so.
- A canonical ETag that disagrees with itself is a self-inflicted `409`; its test is the seam.
- A 13-20-slot template cannot materialise until R2 widens the plan check; unreachable in R1.
- Archive is irreversible by design; the confirmation copy says so.

### Acceptance

1. The spec pass and the owner's re-approval are recorded **before PR1**.
2. PR1 adds the twelve routes and schemas and removes nothing; the snapshot moves only by addition.
3. `0040` renames the plan-scoped table aside with its constraints and indexes, creates the library, and widens
   `event_fliers`; the drift check passes on both drivers.
4. The library serves the list, the detail with its revisions, create, revise with the canonical ETag, publish,
   archive and the flier verbs, with the error codes named.
5. `verify` and `smoke` pass; the plan-side references are textually renamed and still green.

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK, `Seat: consistent`.** One **P1** -
the gate order put the spec pass "before PR2", while the contract PR itself encodes the amendment's wire shapes, so
§2 reaches PR1 - and five **P2s**: the migration name's basis and N-14's `_first` both stale, the canonical ETag
undefined with no named test, the rename-aside's "six queries" undercounting ~19 references across four repos and
four test files, Q11 not naming the resolver, and PR1's snapshot named-path list not extended; plus three **P3s**.
**Fixed in the plan above.**

**Spec pass (2026-12-09, the same model, separate session): REWORK on the amendment itself.** Two **P1s** - the
per-slot override keyed on an undefined `slotId`, and a Status block that claimed "APPROVED" for the very clauses
four other places call pending - and four **P2s** (the inbox-without-SMS rule absent, the `tag` refusal point split
between FR-88 and FR-89, the two bounds sets contradicted by FR-3/N-2/FR-70, and no actor columns in the template data
bullet). The clauses are amended; the second pass runs before PR1, then the owner's re-approval.

**Spec pass, round 2 (2026-12-09): ACCEPT, `Seat: consistent`.** The seven fixes verified; two **P3s** carried
(the "first slot of its kind" order is the schedule array order, stated by the contract; AC-94 does not yet exercise
the save-time `tag` refusal). The seat withdrew its earlier conflation flag — `reviewer-pro` is a class and
`ollama-cloud/deepseek-v4-pro:0813` its outside-window rung, so the Status line named one seat. It also corrected the
plan review: `0040_notification_templates_first` is the spec's name, already numbered in the 2026-12-08 changelog, so
the **build plan** is the stale one.

Seat: consistent

**PR1 (contract-only) built 2026-12-09.** Twelve route-method pairs, nineteen schemas, the canonical ETag
canonicaliser and the draft-check function; the snapshot gains 8 path keys / 12 verb pairs and loses nothing; the
divergence ledger lists the twelve as advertised-until-PR2; ests/unit/notification-template-schemas.test.ts has
16 cases including the named ETag one. erify:fast 4/4, full suite 1556.

**PR2 (handlers) built 2026-12-09.** `0040_notification_templates_first`: the plan-scoped table renamed aside with
every constraint and index, the library and its revisions, the `event_fliers` widening with the exactly-one-shape
check; the mirror; `src/repos/notification-templates.ts`; twelve handlers mounted; the ~19 plan-side references
renamed; 26 API cases and the migration test on both drivers; `verify:fast` 4/4, `smoke` PASS.

**The in-force gap.** `notification_plan_revisions` gains its template pointer in `0041`, so `GET /{id}/in-force`
serves an empty page and the list's two in-force counts read 0 until R2. The route and shape are wired; no template
can honestly report an event in force yet, and the round records it rather than faking a join.

**PR2 code review (REWORK, 2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): the review leg.** Four findings, all
fixed in the same PR2 branch:

- **P1 - save stored an empty body.** `assertNonEmptyBodies` ran only at publish, so a whitespace-only
  `bodyText`/`subject` was stored by `PUT /{id}`. The save path now runs `assertNonEmptyContent`, naming the slot
  and channel, and an API case saves `sms.bodyText: "   "` and asserts `422 template_empty` with nothing stored.
  The publish-time case stays.
- **P2 - the FR-64 record codes.** `templateNameSchema`/`templateDescriptionSchema` are plain Zod bounds, so an
  over-120 name or a blank/over-60 description answered `validation_error`. The route now maps
  `422 template_name_too_long`, `422 template_description_empty` and `422 template_description_too_long` on both
  `POST /` and `PUT /:id`, with three API cases that exercise create and edit.
- **P2 - the `slotId` form.** `withSlotIds` suffixed every slot. It now emits `slot_<kind>` for a kind with one slot
  and `slot_<kind>_<n>` for a repeated kind, numbered in schedule order; the format is still derived, so a
  content-only save keeps the same ids. The API format pin and the override fixture moved to `slot_announce`, and a
  new case pins `slot_announce` / `slot_reminder_1` / `slot_reminder_2`.
- **P3 - the flier delete cloned a ready head.** `DELETE /{id}/flier` now checks the head for a flier before choosing
  a writable revision: a missing flier is a no-op (204) and never a clone, so a ready head with no flier keeps its
  revision. A case asserts the revision count stays at 1.
- **P3 - the preview placeholder.** The implementation keeps `Sample recipient`; the reviewer agreed the
  contract's example is the drifter, so the example is left alone.

`body_not_allowed` remains advertised by the route text but has no reachable path, because the content-kind set
excludes `change`; it is recorded in `documents/backlog.md` for the contract round or R2 rather than invented here.

## Verification

| Gate      | Command          | Result |
| --------- | ---------------- | ------ |
| Spec pass | manual           |        |
| Full gate | `npm run verify` |        |
| Smoke     | `npm run smoke`  |        |

gate-run 2026-12-09T02:46:26.227Z profile=fast steps=4/4 lines=4 bytes=702
PR2 review leg (2026-12-09): `npx vitest run tests/api/notification-templates.test.ts tests/unit/notification-template-schemas.test.ts` PASS (48 cases); `npm run verify:fast` PASS.

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                    |
| --- | --------------------- | ------ | ------- | ------------------------------------------------------------------------------------------ |
| 1   | `parent`              | branch | open    | cut `feat/notifications-template-library` from `main` (`e2cfb37`) — the owner's "R1 after" |
| 2   | `parent`              | commit | open    | this round doc                                                                             |
| 3   | `git-executor rung 2` | commit | close   | PR1's contract                                                                             |
| 4   | `git-executor rung 2` | commit | close   | PR2's handlers, migration and tests                                                        |
| 5   | `git-executor rung 2` | push   | close   | on the owner's word                                                                        |
| 6   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                        |
| 7   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                             |

`git-seat-budget: 7` = 1 branch + 3 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a — R1 builds no screen; the library states 45-48 are signed 2026-12-07.

## Mock parity

n/a — no drawing is drawn or re-cut; the `Revisions 4 · r8` header defect is UI1's §14 re-cut.

## Deviations

- **The spec precondition.** R1's own clauses are pending the reviewer seat and the owner's re-approval; the round
  does not pass PR2 until both are recorded.
- **`publish` is parked, not part of this round.** The images build; `docker compose up` needs the `minio` images
  this daemon refuses to pull.
- **The grill corrected the drawings' path**: `mockups/notifications/45`-`48`, not `mockups/v2-events`.
- **FR-88's `body_not_allowed` is unreachable.** The content-kind set excludes `change`, so the route descriptions
  advertise a code no request can reach (Zod answers `validation_error` first). Per the PR2 review, no rule was
  invented; the gap is recorded in `documents/backlog.md` for the contract round or R2.
- **The preview placeholder's contract example drifts.** The implementation keeps `Sample recipient`; the PR2
  review agreed the contract example is the drifter, and the example is left alone.
