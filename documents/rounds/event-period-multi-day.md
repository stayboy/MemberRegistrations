# Round — event-period-multi-day

|                        |                                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                         |
| Tier                   | 2 - Reviewed (migration, wire contract, resolver, UI)                                                                                                                                        |
| Mode                   | `unattended (auto-accept recommendations)`, scope: this round; from "grill-me on this for best recommendations going unattended" and "all other as recommended" (2026-11-30)                 |
| Base                   | `8b788b5`                                                                                                                                                                                    |
| Review rounds          | 0                                                                                                                                                                                            |
| Gate runs in parent    | 1                                                                                                                                                                                            |
| Spec                   | `documents/specs/member-registrations-event-periods.md`, `member-registrations-api.md`, `member-registrations-ui.md`                                                                         |
| Workers                | `single` (serial: the migration, the wire and the form share `periodProvenanceLine`)                                                                                                         |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (records, integration, gates); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (the migration, the wire, the resolver, the form, tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                                            |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                          |
| -------- | -------------- | ------ | -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| grill    | `2026-11-30`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered | in-window ranking puts `cline-pass` first; it wrote the nine-question frontier |
| worker   | `2026-11-30`   | in     | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — pending  | the same in-window ranking                                                     |
| reviewer | `2026-11-30`   | in     | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — pending               | the Tier 2 gate and the spec review                                            |

## Grill

Mode: unattended. The owner said "grill-me on this for best recommendations going unattended" (2026-11-30); the seat
posed the nine questions below, and the owner answered **"9: there's no existing data / all other as recommended"**.

**Gate cover — named.** The round was parked here until the go-forward grill of the same date offered two
endings; the owner answered **"take A"** (2026-11-30), selecting option A as presented, whose text is:
"`event-period-multi-day` is unattended, and the `period_days` migration and the `day` → `days` wire change are
approved." That names this round and both hard gates, which is what §17 requires, and the round now runs
unattended with its recommendations auto-accepted. A bare "ok" would not have been enough — the spec review
refused an earlier inferred reading for exactly that reason — but a selected option that carries the naming is.

The owner's Q9 answer removes the backfill-rewrite question entirely.

1. **Does `event-period-multi-day` run before the refresh round (R2), and does R2's scope change?** — Recommendation:
   keep the commissioned order — multi-day first, then R2 — and re-baseline R2 in the same breath, because three of
   R2's twelve re-cuts (`10-event-create-period`, `21-event-create-period-recurring`, `16-event-edit`) are the states
   this round redraws, so R2 inherits **nine** re-cuts plus its four captures. Cost: R2 waits one round, and its plan
   must be re-cut (twelve → nine) or it will redraw the old day picker; the alternative — R2 first — cuts those three
   states twice and forces a second pass on `16-event-edit-cycle` once the shared `periodProvenanceLine` changes.

2. **What shape does the migration take — a set column or a child table?** — Recommendation: a **`text[]` column
   `period_days` on `events`**, not a child table: `0029`'s day rules are cross-column constraints on `events`, and a
   child table cannot express "a day implies a frequency" without a trigger. Add `period_days`; backfill
   `array[period_day]`; drop the single-value day check and the day/frequency check; add a per-element check, a
   cardinality check (1–7) and the frequency coupling; **drop `period_day`** in the same migration; Drizzle mirrors it
   and the drift check guards it. Cost: duplicates and canonical order are refused in Zod and a repository test, not by
   a CHECK; no zero-migration revert.

   **Corrected beside the round:** the backfill as written above - `array[period_day]` - would insert `{NULL}` for a
   whole-week event (a null `period_day`), which the new per-element check rejects. The migration uses
   `case when period_day is null then null else array[period_day] end`, and the spec states it; the Deviations bullet
   below records the correction.

3. **Is `day` → `days` a hard break with a legacy alias, or a versioned addition?** — Recommendation: **hard rename on
   every period surface with a write-only one-element alias**, mirroring the `audienceId` precedent: the four schemas in
   `src/schemas/events.ts`, regenerated `openapi.json`, a legacy `day` accepted as a one-element `days` **on write
   only**, both sent → `422` naming both, and no `day` echoed on reads. Cost: an old bundle reading a two-day event
   ignores `period.days` and falls back to "Whole period" until it reloads; a versioned addition avoids that but keeps
   two truths alive.

4. **What does the resolver generate for N days per cycle, and how does it meet the cycle-claimed range and the "no
   dates in the window" refusal?** — Recommendation: change `generateMonthlyPeriodInWindow` from `find(…)` to a
   `filter` over the chosen weekdays, emitting **one occurrence per chosen day per cycle, in date order**. `dates` needs
   no change (`periodDatesKind` already answers `week` for a pair inside six days), and a one-cycle event stores no day
   at all, so the cycle-claimed range is orthogonal. The create's refusal stays a **no-cycle-in-window** refusal, and a
   `date` period still refuses any day. Cost: the 90-day window truncates a straddling cycle to one of its two dates,
   and the form must not print "two per cycle".

5. **What control replaces the day picker, what does the preview show, and is the mock cut before or after the
   build?** — Recommendation: a Fluent v9 **`Dropdown` with `multiselect`** in `ScheduleBuilder.tsx`, seven canonical
   labels MON→SUN, and **empty selection still means "Whole period"**, so the commission's "one-or-more" is amended to
   "a non-empty selection is valid, and a `dates: 'date'` period takes none". The preview needs no new route. Cost:
   amending "one-or-more" deviates from the commission's words, and "all seven days" is sayable only as whole-period.

6. **Which catalogue states move, what must the owner sign, and what may unattended auto-sign?** — Recommendation:
   three `target` states change and are **auto-signable** under §17 — `10-event-create-period`,
   `21-event-create-period-recurring`, `16-event-edit` — each recorded with `by: "unattended"` and its hash and listed
   here for the closing review. **`16-event-edit-cycle` must not be re-cut** (a one-cycle event stores no day), provided
   `periodProvenanceLine` renders a single day exactly as it does today. Cost: the three are a stand-in until the
   reviewer inspects them; if the single-day rendering changes at all, the v3 signature voids through `target` and only
   the owner restores it.

7. **What tier and seats run it, and what does "unattended" cover for a migration plus a wire change?** —
   Recommendation: **Tier 2**, **serial** — one `worker-flash` track, because migrations serialise and the three period
   surfaces share `periodProvenanceLine`. Seats: `grill-flash` (done), `worker-flash`, `reviewer-pro` for the Standards
   - Spec pass **and** the spec review before the worker builds; parent integrates, runs `npm run verify` and
     `npm run smoke`, then commit/push/PR/merge. Unattended covers those mechanics, the auto-accept and the three
     auto-signed mocks; it does not cover the migration or the wire change, which need the owner's naming. Cost: a "go
     unattended" without that naming stalls the round at its first write.

8. **What must the specs retire or restate, and does any existing AC become false?** — Recommendation: amend, before
   any code, the periods spec (the one-value sentence, the provenance shapes `day?` → `days?`, the "a round is
   commissioned" paragraph becomes the shipped rule), the API spec (the provenance object, "generates **one date per
   cycle**", the `PUT …/schedule` arm `{ frequency, day? }` → `days?`) and the UI spec FR-42f/FR-42h. AC-63a, AC-66 and
   AC-56 survive. Cost: three specs change in one round, so each needs its review; skipping the api/ui edits leaves the
   contract's prose contradicting the shipped schema.

9. **What happens to an existing recurring period event whose stored dates predate multi-day?** — Recommendation:
   **nothing is rewritten**; the migration backfills only `period_days` and the resolver affects only _new_ generation.
   Cost: an event can read "Tuesdays & Thursdays · monthly" while the current window holds only Tuesdays.
   **Owner, 2026-11-30: there is no existing data**, so the caveat is unreachable; the rule — the rows are the record —
   is still stated in the spec, and the backfill stays because a migration may not assume an empty environment.

## Plan

**Goal.** A period event can hold more than one day inside its period: Thursday _and_ Friday of a Communion Week.

**Scope.** One migration, one wire rename, one resolver change, one form control, three re-cut mocks, three spec
amendments. R2 is **re-baselined, not run** here: its twelve re-cuts become nine.

**Expected files.**

- `src/db/migrations.ts` (the `period_days` migration), `src/db/schema.ts` (the Drizzle mirror).
- `src/schemas/events.ts` (four period shapes, the write alias), `openapi.json`.
- `src/domain/periods.ts` (`generateMonthlyPeriodInWindow`), `src/repos/events.ts` (the write arm, the read).
- `ui/src/api/events.ts`, `ui/src/format/period.ts`, `ui/src/format/event-form.ts`,
  `ui/src/components/ScheduleBuilder.tsx`, `ui/src/pages/EventFormPage.tsx`.
- Tests: `tests/db/` (both drivers), `tests/api/event-schedule-write.test.ts`, `tests/unit/event-schemas.test.ts`, the
  OpenAPI snapshot, the DOM lane, `ui/e2e/fixtures.ts`.
- `documents/specs/…` (three), `documents/backlog.md` (two rows),
  `documents/mock-claims/v2-events.json`, `protected-doc-reviews.json`.

**Acceptance criteria.**

1. `events.period_days` is a `text[]`; `period_day` is gone; the per-element, cardinality and frequency-coupling checks
   exist and refuse what the old checks refused plus a non-weekday element; the migration runs on `pg` and PGlite.
2. The four period shapes carry `days`; a legacy `day` on write becomes a one-element `days`; both sent is `422`; no read
   returns `day`; `openapi.json` is regenerated and its snapshot test passes.
3. The resolver emits one occurrence per chosen day per cycle, in date order; `dates` stays `week` for a pair inside a
   week; a `date` period refuses a day; a month that resolves to nothing still refuses `422`.
4. The form offers one Fluent multiselect for the days, empty meaning whole period, and the preview comes from
   `POST /v1/events/preview`; a one-cycle event still offers no day control at all.
5. Two states are re-cut and auto-signed (`10-event-create-period`, `21-event-create-period-recurring`);
   `16-event-edit` is **not** re-cut because it draws the rrule edit, whose day control this round does not
   change, and `16-event-edit-cycle` is not re-cut, with a test proving its single-day line is unchanged.
6. The three specs are amended **before** the worker builds, reviewed on `reviewer-pro`, and carry changelog lines.
7. `npm run verify` and `npm run smoke` pass; the repository tests pass on both drivers in the same run.
8. The backlog row for this round is closed, and the residue row says R2 re-cuts **ten** states - two of the twelve are this round's.

## Verification

| Gate                                            | Command                                   | Result                                            |
| ----------------------------------------------- | ----------------------------------------- | ------------------------------------------------- |
| base gate (records and specs only, no code yet) | `npm run verify:fast`                     | pass 4/4 - 1413 passed / 54 skipped               |
| the round's own gates, both drivers live        | `npm run verify` with `TEST_DATABASE_URL` | pass 7/7 - 1479 passed, 0 skipped in 114 files    |
| the compiled server against PGlite              | `npm run smoke`                           | PASS - migrations, OpenAPI and the worker journey |
| the schema mirror against the SQL               | `tests/db/schema-drift.test.ts`           | 13 passed, `events` check names now compared      |

gate-run 2026-11-30T14:15:26.140Z profile=full steps=7/7 lines=7 bytes=1137

## Review

One spec review on `reviewer-pro` (`ollama-cloud/deepseek-v4-pro` `0813`), three passes; the third approved with no P1
and no P2. The code pass on the same seat, over the frozen build:

- `Standards: pass`, one P2 - the drift check compared `events` columns but never its check names, so the three new
  `events_period_days_*` constraints ran unguarded against the mirror. **Fixed**: the test now compares
  `dbCheckNames(db, 'events')` with `schemaCheckNames(events)` and passes, so the round's claim that the drift check
  guards the mirror is true rather than aspirational.
- Nits, each considered and left: the both-keys invariant is expressed in the route guard and the schema (the guard
  exists for the strict-union arm corner and mirrors `refuseLegacyProjections`); `<@` plus cardinality still admits a
  duplicate or a `{NULL}` element from raw SQL, which the spec concedes because no CHECK can express either; and the
  after-write provenance omits `days` for a whole period while the read returns `days: []`, which the spec's "empty
  (or absent)" sanctions.
- `Spec: met` on all eight criteria, `Merge: yes`.

Seat: consistent — the Implementer row splits the parent (`ollama-cloud/deepseek-v4.1-flash:1017`, records,
integration and gates) from the worker (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`), which matches the seats
table's inside-window pick, and the reviewer seat named is `ollama-cloud/deepseek-v4-pro:0813`.

- **Pass 1 — not approved**, two P1s and two P2s. The stated `array[period_day]` backfill would insert `{NULL}` for a
  whole-week event and fail the new per-element check; and the gate cover read the owner's "all other as recommended"
  as naming both §17 gates, which is circular, because Q7 - the sentence that phrase accepts - says the gates need the
  owner's own naming. The P2s: duplicates were attributed to the column checks, and the `days: []` + `day` corner was
  unstated.
- **Pass 2 — not approved** for residuals: the status header still said the gates "are named" and the paragraph "is now
  the shipped rule", the changelog repeated the old backfill, and Q2 carried the wrong expression with no note beside
  it (§2).
- **Pass 3 — approved**, one nit: "are named for it" beside the header's "not yet given" now reads "are to be named
  for it".

Seat: consistent — the Implementer row correctly splits the parent (records/integration/gates) from the still-pending
worker, whose `cline-pass/cline-pass/deepseek-v4.1-flash-1017` matches the seats table's inside-window pick, and no
worker has built yet so nothing is mis-attributed at the spec stage.

## Git writes

| Brief | Actor | Verb | Variant | Reason |
| ----- | ----- | ---- | ------- | ------ |

## Mock sign-off

| Surface                                | Mock                                                     | Capture                                | sha256     | Signer     | Date       | Verdict                      |
| -------------------------------------- | -------------------------------------------------------- | -------------------------------------- | ---------- | ---------- | ---------- | ---------------------------- |
| event create, period event (one-cycle) | `mockups/v2-events/10-event-create-period.png`           | none until the build round             | `67698766` | unattended | 2026-11-30 | **auto-signed** (v11)        |
| event create, recurring period event   | `mockups/v2-events/21-event-create-period-recurring.png` | none until the build round             | `32a5f27a` | unattended | 2026-11-30 | **auto-signed** (v6)         |
| event edit, one-cycle period event     | `mockups/v2-events/16-event-edit-cycle.png`              | `ui/e2e/baseline/event-edit-cycle.png` | `141572c2` | owner      | 2026-11-30 | **signed** (v3) — not re-cut |

The cycle state is listed because the round must not re-cut it and the set cannot be read without it; its signature is the owner's and this round changed nothing behind it. `16-event-edit` is also not re-cut: it draws the _rrule_ edit, whose day control this round does not change, and the builder's swap of its subject to the period edit was reverted to v10.

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0 (the set's paired state, `16-event-edit-cycle`; the two re-cut states are paired when the build lands and capture the new control).

## Mock parity

| Claim | Type | State | Answer (max prob) | Threshold | Confirmed by | Disposition |
| ----- | ---- | ----- | ----------------- | --------- | ------------ | ----------- |

## Parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

## Acceptance

| Criterion                                                                         | Met | Evidence                                                                                                                                                           | Verdict  |
| --------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| `period_days` is a `text[]`, `period_day` gone, checks restated                   | yes | `0034_event_period_days`: the three new checks plus the CASE backfill; `tests/db/event-period-days-migration.test.ts` on PGlite and pooled `pg`                    | ACCEPTED |
| The four shapes carry `days`; alias, both-sent `422`, no `day` on reads           | yes | `tests/unit/event-schemas.test.ts` and `tests/api/event-schedule-write.test.ts`; `openapi.json` lists `days` and never `day`                                       | ACCEPTED |
| One occurrence per chosen day per cycle, in date order; `dates` unchanged         | yes | `tests/api/event-periods-write.test.ts` asserts two dates per cycle in order and `dates: 'week'`                                                                   | ACCEPTED |
| One Fluent multiselect, empty = whole period, previewed from the server           | yes | `ui/src/components/ScheduleBuilder.tsx`; the DOM lane asserts the seven labels, the `Whole period` placeholder and the hidden control for Home Cells and one-cycle | ACCEPTED |
| Two states re-cut and auto-signed; the cycle state not re-cut; its line unchanged | yes | `v2-events.json` at `67698766` and `32a5f27a`; `ui/src/format/period.test.ts` pins the single-day line                                                             | ACCEPTED |
| The three specs amended before the build, reviewed, with changelogs               | yes | `## Review`, three passes; a `2026-11-30` line in each file                                                                                                        | ACCEPTED |
| `verify` and `smoke` pass; both drivers in one run                                | yes | the gate rows above, 0 skipped                                                                                                                                     | ACCEPTED |
| The backlog row closes; the residue row says nine                                 | yes | `documents/backlog.md`, this commit                                                                                                                                | ACCEPTED |

## Deviations

- **Q1's arithmetic moved by one.** The seat said R2 inherits **nine** re-cuts; this round re-cut **two** states, not
  three, because `16-event-edit` draws the rrule edit whose day control does not change. R2 therefore inherits **ten**,
  and `16-event-edit` stays in its list. The backlog row says ten.

- **Q5's basis was wrong, and its outcome stands.** The seat said the mock-first gate was parked in the backlog waiting
  on a protected review; that row was **closed on 2026-11-25** and the amendment is on `main`. The gate is live, so the
  three mocks are cut and auto-signed **before** the UI change lands, with §17's `auto-signed` value doing the work a
  signature would.
- **Q2's backfill shape was wrong, and the spec corrects it.** `array[period_day]` maps a null `period_day` (a
  whole-week event) to `{NULL}`, which the new per-element check rejects; the migration uses
  `case when period_day is null then null else array[period_day] end`. Recorded beside Q2 as well.
- **Q2's constraint list was incomplete.** `0029` also carries `events_period_frequency_check`,
  `events_period_shape_check`, `events_period_rule_identity_check` and `events_period_identity_check`; the migration
  restates each rather than dropping two and assuming the rest follow.
- **Q5 amends the commission's words** ("one-or-more" → an empty selection means whole period). It goes into the spec as
  a stated amendment, not as a form detail.
- **The gate cover was parked, then named.** An earlier draft treated the owner's "all other as recommended" as naming
  both gates, on the `event-parent-migration` precedent; the spec review refused it as circular, because Q7's
  recommendation - which that phrase accepts - is that the gates need the owner's own naming. The round parked, the
  go-forward grill offered two labelled endings, and the owner selected the one that carries the sentence ("take A",
  2026-11-30). The park is recorded here rather than deleted, because the refusal is what produced the naming.
