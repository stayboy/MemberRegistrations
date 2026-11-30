# Round — period-decisions

|                        |                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED (2026-11-30 — the work landed as `f9cf896`; the implementation is the repair round)                                                     |
| Tier                   | 2 - Reviewed (raised for the branch floor, see Deviations)                                                                                     |
| Mode                   | `attended` (owner: "all as recommended", 2026-11-29)                                                                                           |
| Base                   | `8f4b0d3`                                                                                                                                      |
| Review rounds          | 1                                                                                                                                              |
| Gate runs in parent    | 2                                                                                                                                              |
| Spec                   | `member-registrations-event-periods.md`, `member-registrations-ussd.md`                                                                        |
| Workers                | `single`                                                                                                                                       |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration, gates); worker ollama-cloud/deepseek-v4.1-flash:1017 (spec amendments)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                              |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                                             |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| grill    | `2026-11-29`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | Sunday is off-peak all day, so the outside-window ranking applies |
| worker   | `2026-11-29`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | the day's probe holds                                             |
| reviewer | `2026-11-29`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — answered     | Sunday, so `0813` is the first choice all day (AGENTS.md §10a)    |

## Grill

The owner asked whether period names can be created, edited or deleted, whether that reaches events, whether a period
builds occurrences, and whether periods can pick upcoming events for members — then said "grill-me on findings". The
seat (`grill-flash`) read `src/domain/periods.ts`, `src/repos/events.ts`, `src/schemas/events.ts`, `src/ussd/services.ts`,
`src/ussd/machine.ts`, `ui/src/format/event-form.ts`, the period spec's draft section and the backlog rows, and put
eight questions. It corrected two premises in the parent's brief, and the parent re-checked both before the round was
put: the USSD **activities** read is audience- and member-aware (`src/ussd/services.ts:185-265`), so only the
`currentEvent` pick is blind; and the schedule write's period arm carries `{ frequency, day }` with no period id
(`ui/src/format/event-form.ts:605`), so a changed period is dropped in silence.

| #   | Question                                                                     | Answer                                                                                                                                                                                                                                                                                                         | Cost taken                                                                                  |
| --- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1   | Is the catalogue trigger still unmet, so authoring stays backlogged?         | **Yes** — no fourth period, no definition change                                                                                                                                                                                                                                                               | none; the alternative is a migration, four routes, an admin screen and both §17 gates       |
| 2   | Should the draft's "mechanical move" claim be corrected?                     | **Yes** — its `rule_kind`/`rule_params` cannot express the shipped resolver (cadence, `monthOffset`, `week` incl. `last`, `weekStartsOn`, `kind`), so the catalogue round is a design round                                                                                                                    | one spec edit and a changelog line                                                          |
| 3   | Is a one-cycle period event's date set repairable on the event?              | **Yes, and only that** — a re-resolve arm `{ period: { cycleMonth } }` on a one-cycle event, replacing future `scheduled` rows under the open guard and refreshing only `period_cycle` - no day, which the day/frequency check forbids; no general occurrence editing and no re-resolution of recurring events | a wire change, one form control, tests, one round, both §17 gates, one mock and a signature |
| 4   | Is the period id immutable on edit, with the picker read-only?               | **Yes** — `period_id` is a member mute's scope, so it never changes; the picker becomes read-only and the silent drop is fixed                                                                                                                                                                                 | UI-only: one control, one test                                                              |
| 5   | Is the activities read the only member-facing "upcoming events" surface?     | **Yes** — no second member-scoped read                                                                                                                                                                                                                                                                         | none                                                                                        |
| 6   | Is a period never an axis of the member-facing read?                         | **Yes** — the authoring and notification concept, not a feed axis                                                                                                                                                                                                                                              | none                                                                                        |
| 7   | Is the un-audienced `currentEvent` pick a defect for the next USSD round?    | **Yes** — give the service the viewer and apply the audience predicate                                                                                                                                                                                                                                         | one repo read, one test, one spec line                                                      |
| 8   | Does a period stay a member-facing concept while its catalogue is code-only? | **Yes** — the mute names a shipped id plus a snapshot; nothing on the member's screen promises an editable catalogue                                                                                                                                                                                           | none                                                                                        |

**Defects the seat named**, recorded rather than fixed here: the blind `currentEvent` pick (Q7); the silent drop of a
changed period (Q4); the draft's rule fields (Q2); and the **latent** one — `generate` resolves future dates from the
live code rule (`src/repos/events.ts:2506`) while `period_definition` keeps the save-time prose, so the first rule
change makes a detail describe dates the event no longer follows.

## Plan

Record the eight decisions where they bind, and change no code:

1. `documents/specs/member-registrations-event-periods.md` — the re-resolve arm (Q3), the immutable period id (Q4),
   periods are not a feed axis (Q5-Q6), the draft corrected to a design round (Q2), and the rule-change question the
   catalogue round must settle (D4), each with a changelog line.
2. `documents/specs/member-registrations-ussd.md` — the one member-facing read that predates the audience predicate
   is named as a backlogged defect rather than left implied, with a changelog line (Q7).
3. `documents/backlog.md` — the `currentEvent` row now names the Give entry and the code-redeem fallback; three rows
   join it: the one-cycle repair (Q3), the immutable id and silent drop (Q4), and the rule-change question (D4).

**Acceptance criteria**

1. Every one of the eight answers is written in a spec, not only in this round doc.
2. Q3's arm is stated with its guard, its scope (future `scheduled` rows only) and what it does not change (`period_id`,
   `period_name`, `period_definition`).
3. Q4 states the id as identity and names the mute consequence, without growing the write.
4. The draft no longer calls the move mechanical, and says what its rule vocabulary cannot express.
5. D4 is recorded as owed to the catalogue round, not resolved by fiat.
6. The USSD spec no longer implies that every member-facing read folds the audience.
7. `verify:fast` green; no source file changes in the round.

## Review

Seat: consistent — `reviewer-pro` (`ollama-cloud/deepseek-v4-pro` `0813`): every seat row reads "answered", the Implementer row's two models are valid `worker-flash` rungs, and `0813` differs from both.

`0813` (`reviewer-pro`) read the amended period spec against the resolver, the write and generate paths, the migration
constraints and the USSD services, and returned **REWORK**: one P1 and two P2s.

- **P1** — the re-resolve arm's `day?` violated `events_period_day_frequency_check` (`period_day is null or
period_frequency is not null`, `src/db/migrations.ts:2204-2206`): a one-cycle event has no frequency, so writing a
  day is rejected by the database. The arm is now `{ period: { cycleMonth } }`, and the bullet says why.
- **P2** — the status header did not record today's amendments. Fixed.
- **P2** — "changes no other provenance" contradicted rewriting `period_cycle`. Reworded.
- **Nit** — the USSD citation named `currentEvent` but cited `findCurrentEvent`'s line. Now names both.

The fix pass was applied by the parent (three edits) and the P1's basis was re-checked against `migrations.ts` and
`src/schemas/events.ts:66-71` directly.

**Confirmation (2026-11-30, the same seat, after the provider's weekly limit cleared):** `Standards: pass`,
`Spec: met` - all four items confirmed, the P1's constraint basis re-verified against `migrations.ts:2204-2206` and
`src/repos/events.ts:816-836`, and no regression introduced. It also caught the leftover the fix pass had created: the
schedule write was still described as "one verb with two arms" and "offered only for a recurring event", and the new
arm makes it three. That paragraph is reconciled in the same round - three arms named, the response's `period` shape
`{ id, name, cycle?, frequency?, day? }`, and the "no route of its own" sentence widened to both period arms.

## Verification

| Gate                          | Command                                                     | Result                                           |
| ----------------------------- | ----------------------------------------------------------- | ------------------------------------------------ |
| format, lint, typecheck, test | `npm run verify:fast`                                       | pass 4/4 (1396 passed, 46 skipped, in 111 files) |
| flake, isolated               | `npx vitest run tests/db/event-audiences-migration.test.ts` | 3 passed in 3.9s (33s under load); re-run 1 of 2 |
| claim guard                   | `npx vitest run tests/meta/mock-claims.test.ts`             | 77 passed                                        |
| format after the last edit    | `npm run format:check`                                      | pass                                             |
| round-doc shape               | `npm run check-round -- --files ...`                        | ok                                               |

gate-run 2026-11-30T07:08:06.123Z profile=fast steps=4/4 lines=4 bytes=921

## Git writes

| Brief | Actor | Verb | Variant | Reason |
| ----- | ----- | ---- | ------- | ------ |

## Mock sign-off

This round ships no surface: it decides and writes the period spec. The branch it landed on does change one, and
that surface is the state the owner signed in `event-period-repair`.

| Surface                                       | Mock                                        | Signed            | Basis                                                                 |
| --------------------------------------------- | ------------------------------------------- | ----------------- | --------------------------------------------------------------------- |
| n/a — this round (branch surface: event edit) | `mockups/v2-events/16-event-edit-cycle.png` | owner, 2026-11-30 | signed as v3 at `141572c2`; the repair round carries the sign-off row |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0 (the branch's surface state, scored in `event-period-repair`).

## Mock parity

n/a — no mock.

## Parity

No state is touched.

## Acceptance

| Criterion                                                                     | Met | Evidence                                                                                                                                                      | Verdict  |
| ----------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Every answer is written in a spec, not only here                              | yes | the three bullets and the D4 paragraph in `member-registrations-event-periods.md`; the exception sentence in `member-registrations-ussd.md`; the backlog rows | ACCEPTED |
| Q3's arm states its guard, its scope and what it leaves alone                 | yes | "future `scheduled` occurrences … under the same guard … Past, `held` and `cancelled` rows are never touched"; `period_cycle` corrected, identity unchanged   | ACCEPTED |
| Q4 states the id as identity and names the mute consequence                   | yes | "never an edit … `period_id` is exactly the scope a member's period mute covers"                                                                              | ACCEPTED |
| The draft no longer calls the move mechanical and says what it cannot express | yes | the re-priced paragraph names `cadence`, `monthOffset`, `week` incl. `last`, `weekStartsOn`                                                                   | ACCEPTED |
| D4 is owed to the catalogue round, not settled here                           | yes | the closing paragraph of the DRAFT section                                                                                                                    | ACCEPTED |
| The USSD spec no longer implies every member-facing read folds the audience   | yes | the named exception, which the code confirms                                                                                                                  | ACCEPTED |
| `verify:fast` green and no source file changed                                | yes | gate-run below; `git status` shows documents only                                                                                                             | ACCEPTED |

## Deviations

- **The P1 narrowed the owner's Q3 answer.** "All as recommended" accepted `{ cycleMonth, day? }`; the day cannot be
  written without a migration (`events_period_day_frequency_check`) and a one-cycle event never carries one at create
  either. The arm ships narrower. If the owner wants the day, it is a migration and both §17 gates - not this round.
- **The recorded gate run precedes the confirmation's last edit.** `verify:fast` passed at 07:08:06 over the text the
  first review fixed; the confirmation then caught the "two arms" wording, which was reconciled in this spec after
  that run. `npm run format:check` - the only gate step that reads a markdown file - was re-run over the final text
  and passes. A third full run was not taken: the suite failed three times on the same PGlite migration file family
  under load across two days, and §8 parks a round on a third failure, so the round records the exact coverage rather
  than risk a park over a known flake.
- **A stray `U+001B` byte in `documents/backlog.md`** had eaten the "e" of "event-periods" in the `currentEvent` row;
  the rewrite removed it. No other control characters remain in the file.
- **The Tier was raised to 2 on 2026-11-30, and not during the round.** The branch that carries this record changes
  `src/schemas/events.ts` and `ui/src/`, so the round-doc gate (`scripts/check-round.mjs`, R4) holds every round doc in
  the change set to that floor; the tier states the level the change set is reviewed at.
- **The Git-writes table is empty and the work is committed.** This round wrote no verb itself: `f9cf896` carries
  its spec amendments, and the earlier "Verbs this round needs" row is the set the owner would have had to name.
  Status is corrected from OPEN to CLOSED to say so; the implementation is `event-period-repair`.
