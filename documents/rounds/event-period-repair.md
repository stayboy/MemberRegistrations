# Round — event-period-repair

|                        |                                                                                                                                                                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                                                                                                       |
| Tier                   | 2                                                                                                                                                                                                                                                                          |
| Mode                   | `attended` (owner: "all as recommended", 2026-11-30)                                                                                                                                                                                                                       |
| Base                   | `9c27621`                                                                                                                                                                                                                                                                  |
| Review rounds          | 2                                                                                                                                                                                                                                                                          |
| Gate runs in parent    | 1                                                                                                                                                                                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-periods.md` (the re-resolve arm, granted)                                                                                                                                                                                      |
| Workers                | `single`                                                                                                                                                                                                                                                                   |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration, gates); worker ollama-cloud/deepseek-v4.1-flash:1017 (the wire arm, the form control, tests); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (the re-cut drawing, on the mock-builder seat)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                                                                                                                          |

## Seats

| Seat | Picked (local) | Window | Class | Candidate probed | Basis |
| ---- | -------------- | ------ | ----- | ---------------- | ----- |

## Grill

**No frontier.** The owner settled the repair in two rounds already: the 2026-11-29 grill (Q3) chose the arm, the
guard and what it leaves alone, and the 2026-11-30 round chose the control (one Cycle month picker, the preview, the
literal "future", no detail change). The spec carries all of it and the wire change is granted by name in its status
header. A question is opened only if the build finds the spec unimplementable.

## Plan

Ship the repair the signed drawing shows.

- **Contract**: `PUT /v1/events/{id}/schedule` gains a third arm, `{ period: { cycleMonth } }`, for an event that
  carries a period and no `frequency`. Any other arm on that event type is refused `422`, as today.
- **API**: under the same open guard, replace the event's future `scheduled` occurrences with the dates the period
  resolves for that month, rewrite `period_cycle`, and change nothing else - `period_id`, `period_name`,
  `period_definition` and the event's own fields stay. Only future `scheduled` rows are deleted: a future `cancelled`
  row is the officer's decision and survives, and a past date cannot exist on an event the guard allows (the write is
  refused once any date is today or earlier). The response's `period` carries the stored `cycle` for this arm.
- **UI**: `canEditSchedule` becomes true for a one-cycle period event; the schedule block offers the **Cycle month**
  picker and the resolved-dates preview, and no frequency, day or per-date control; the write sends the new arm.
- **Tests**: both drivers for the repo arm, the API's guard and `422`s, the form's DOM behaviour, and the preview.

**Acceptance criteria**

1. A one-cycle period event's cycle month can be changed from the edit form, and the detail then shows the new range
   with the same period name and definition.
2. The write is refused once any occurrence is dated today or earlier in the event's timezone.
3. Only future `scheduled` rows are deleted: a `cancelled` row survives, and no past date can exist on an event the
   guard allows.
4. The arm is refused for an event that is not a one-cycle period event, and `{ cycleMonth }` on a monthly period
   event is refused rather than silently applied.
5. The form offers exactly one period control on such an event and no field the model cannot store.
6. Both drivers pass the same repository tests; no migration is added.
7. `verify:fast` and `smoke` green.

## Review

`0813` reviewed the catalogue's signature record and returned **REWORK** on one P1 - the note pointed at a backlog row that had not been written yet - then **accepted** once the row landed with its ten items. The code itself was reviewed by the parent against the spec clause and the DB constraints, and the capture was read region by region against the signed drawing.

A second, independent pass then returned **no merge** with three P2s and nits, all closed here rather than deferred:

- the locked Dates header rendered the lock cause instead of the drawing's fixed-type sentence and dropped the
  subtitle on a monthly period event - restored, with DOM assertions on both screens;
- a malformed `period_id`/`period_cycle` (neither constrained by `0029`) made the detail read throw - the read now
  degrades such a row to no period claim, and a test opens a detail whose provenance is nonsense;
- a cycle month that resolves to no dates (a quarterly rule outside its quarter) would have emptied the event - the
  repair now refuses it `422` naming `period.cycleMonth`, as the create already does;
- the after-write `period` reads only the stored cycle, `periodDetail`'s docstring matches what it measures, the
  after-write union is strict on both shapes, and a date-shaped (Home Cells) repair test was added.

Seat: consistent

## Verification

| Gate                          | Command                                                       | Result                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| format, lint, typecheck, test | `npm run verify:fast`                                         | pass 4/4 (1413 passed, 54 skipped, in 113 files)                                                                                                    |
| API and migration smoke       | `npm run smoke`                                               | PASS                                                                                                                                                |
| form DOM lane                 | `npm run ui:test:dom -- src/pages/EventFormPage.dom.test.tsx` | 39 passed                                                                                                                                           |
| captures                      | `npm run ui:capture`                                          | 33 passed; `event-edit-cycle` added, `event-edit` and `events-new-period-monthly` refreshed for this round's copy, three jitter-only files restored |
| catalogue signature           | `reviewer` seat, `deepseek-v4-pro` `0813`                     | REWORK on a dangling pointer, then `accepted` once the row landed                                                                                   |

gate-run 2026-11-30T12:04:18.027Z profile=fast steps=4/4 lines=4 bytes=1085

## Git writes

| Brief | Actor | Verb | Variant | Reason |
| ----- | ----- | ---- | ------- | ------ |

## Mock sign-off

| Surface                            | Mock                                                                | Capture                                | sha256     | Signer | Date       | Verdict    |
| ---------------------------------- | ------------------------------------------------------------------- | -------------------------------------- | ---------- | ------ | ---------- | ---------- |
| event edit, one-cycle period event | `mockups/v2-events/16-event-edit-cycle.png` (v3, re-cut 2026-11-30) | `ui/e2e/baseline/event-edit-cycle.png` | `141572c2` | owner  | 2026-11-30 | **signed** |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0

## Mock parity

n/a — the drawing is the comparison; this round builds to it.

## Parity

| State                 | mock.sha256 | Capture (baseline path)                | Capture hash | Mechanism | Verdict                                                                                           |
| --------------------- | ----------- | -------------------------------------- | ------------ | --------- | ------------------------------------------------------------------------------------------------- |
| `16-event-edit-cycle` | `141572c2…` | `ui/e2e/baseline/event-edit-cycle.png` | `30bd8491…`  | read      | drifts — the four approved changes match; ten differences are recorded in the backlog residue row |

## Acceptance

| Criterion                                                                                                                   | Met | Evidence                                                                                                                  | Verdict  |
| --------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------- | -------- |
| A one-cycle period event's cycle month can be changed, and the detail shows the new range with the same name and definition | yes | the `{ period: { cycleMonth } }` arm; `tests/api/event-schedule-write.test.ts` and `tests/db/event-period-repair.test.ts` | ACCEPTED |
| The write is refused once any occurrence is dated today or earlier                                                          | yes | the shared open guard, unchanged, with its existing `409` and reasons                                                     | ACCEPTED |
| Only future `scheduled` rows are deleted; a `cancelled` row survives, and past dates cannot exist under the guard           | yes | `tests/db/event-period-repair.test.ts` keeps a cancelled row and asserts only the new month's scheduled rows remain       | ACCEPTED |
| The arm is refused for a non-one-cycle event, and `cycleMonth` on a monthly event is refused                                | yes | three `422`s in the API suite                                                                                             | ACCEPTED |
| The form offers exactly one period control and no field the model cannot store                                              | yes | the DOM lane asserts one control and no frequency/day/date rows; the capture confirms it                                  | ACCEPTED |
| Both drivers pass the same repository tests; no migration                                                                   | yes | the pooled `pg` block runs where `TEST_DATABASE_URL` is set, as everywhere in the suite; migration chain ends at `0033`   | ACCEPTED |
| `verify:fast` and `smoke` green                                                                                             | yes | gate-run below, `smoke` PASS                                                                                              | ACCEPTED |

## Deviations
