# Round — event-form-days-toggle

|                        |                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                             |
| Tier                   | 2 - Reviewed (form control, shared formatter, two specs, protected claim catalogue)                                                                              |
| Mode                   | `attended` — the six-question frontier answered 2026-11-30; the amended spec is the next gate                                                                    |
| Base                   | `e08bb71`                                                                                                                                                        |
| Review rounds          | 0                                                                                                                                                                |
| Gate runs in parent    | 0                                                                                                                                                                |
| Spec                   | `documents/specs/member-registrations-ui.md` (FR-42f), `member-registrations-event-periods.md` (the day-control sentence)                                        |
| Workers                | `single` — the control, the day line and their tests share `periodProvenanceLine`                                                                                |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (records, catalogue, gates); worker ollama-cloud/deepseek-v4.1-flash:1017 (the control, the formatter, the tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                                                                      |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| grill    | `2026-11-30`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | 18:40 Monday, outside 12:00-18:00, so ollama-cloud ranks first; it wrote the six questions |
| worker   | `2026-11-30`   | out    | `worker-flash` | pending                                            | the same outside-window ranking                                                            |
| reviewer | `2026-11-30`   | out    | `reviewer-pro` | pending                                            | the spec review (step 1b), the Tier 2 pass and the protected catalogue                     |

## Grill

The seat posed six questions; the owner answered **"all other as recommended"** and added one instruction
of their own (2026-11-30). The answers, as recorded:

1. **Which arrangement is the design of record?** The owner's row, corrected the same day: the **named period** with the
   **frequency directly beneath it** (radios inline), and **the field the frequency decides in the row's second column** -
   the day toggles on monthly, the cycle month on the one-cycle create arm. This item first recorded the frequency
   beside the period; the owner re-drew it after seeing the cuts, and the spec, the drawings and the code follow the
   re-draw. The drift is `e595409` (#245, 2026-11-25), whose message claimed it matched the two signed drawings and did
   not; R2 then shipped the capture that made it visible.
2. **Where the day field lives at four to seven days, and how wide?** (a) keep the drawn width and make the text
   fit — superseded by the owner's instruction below, which removes the field text entirely.
3. **The 3+ rendering.** Two renderings, one rule: order and cut are shared. The **line** (form and detail) reads
   `Tuesdays`, `Tuesdays & Thursdays`, `Tuesdays, Thursdays & Fridays`, never a count; seven days is listed, not
   collapsed to "whole week" (the stored value differs: `NULL` vs seven).
4. **Which states move, and whose signature?** Three: `10` and `21` re-cut to the owner's row and the new four-day state
   `24`; all rest at `target` and only the owner signs them. The edit route's locked monthly arm follows the same row in
   code and has no drawing.
5. **What the records must say.** The `ScheduleBuilder` comment states the rule and drops the false
   "the owner's drawing" attribution; the protected catalogue note records the arrangement and names #245 as the
   drift's origin. R2's round doc is not rewritten.
6. **Tier, seats, gates, verbs.** Tier 2, attended. No §17 hard gate.

**The owner's instruction, and its resolution.** They said **"replicate day selection on '16-event-edit'"**. Asked
which target that named, they chose _copy its toggle row to the period arm_ (2026-11-30): the period's days use the
same control the weekly rule uses — **one group of seven Fluent `ToggleButton`s**, the period's own `MON`–`SUN`
labels, `aria-label` the full day name, the group labelled **Days inside the period** — in place of the multiselect.
That is why the front of this round is a spec amendment: FR-42f and the periods spec both _require_ a multiselect
today, and a toggle row is illegal until they move.

**Approved 2026-11-30** ("approve"), after the `0813` review returned `consistent` on the third pass. The worker is
dispatched against the amended text; the approval commit is the pin.

## Plan

**Goal.** One day-selection idiom on the event form, in the order an officer reads it: the named period with the
frequency directly beneath it, and the field the frequency decides in the row's second column - the day toggles on a
monthly arm, the cycle month on a one-cycle one.

**Scope.** Three spec edits and their changelog lines, one component change (`PeriodControls` plus the day
control), one shared formatter (`pluralDayLabels`), the three re-cut/added drawings, three captures, the protected
catalogue and its review. No migration, no wire change, no API change.

**Expected files.**

- `documents/specs/member-registrations-ui.md` (FR-42f and the changelog), `member-registrations-event-periods.md`
  (the day-control sentence and the changelog).
- `ui/src/components/ScheduleBuilder.tsx` (the period arm's order and the toggle row; the comment corrected).
- `ui/src/format/period.ts` (`pluralDayLabels` gains the comma list) and its tests.
- Tests: `EventFormPage.dom.test.tsx`, `format/period.test.ts`, `ui/e2e/fixtures.ts` (the monthly period resolution),
  `ui/e2e/capture.spec.ts` (the settled wait and the four-day case), `ui/e2e/baseline/README.md`.
- `documents/mock-claims/v2-events.json`, `documents/agents/protected-doc-reviews.json`, `documents/backlog.md`.
- Mocks: `mockups/v2-events/21-event-create-period-recurring` (re-cut), a new four-day state, and the capture lane.

**Acceptance criteria.**

1. FR-42f and the periods spec require the toggle group in `MON`–`SUN` order, the arm's field in the period row's
   second column, the frequency directly beneath the named period with inline radios, and the day line rule; each
   carries a changelog line; the amendment is reviewed by a higher-model session before the worker builds, and the
   owner approves the amended spec.
2. The period row puts `Named period` in the first column with `Frequency` directly beneath it, and the arm's field in
   the second column, level with the period select: the day toggle row on the monthly create arm, the cycle month on
   the one-cycle create arm. The edit route keeps the row and names the stored arm instead of the radios, its one-cycle
   repair keeps FR-42h's arrangement, and its `days` stay editable.
3. The day control is one group of seven Fluent toggle buttons, `MON`–`SUN` order, full-name accessible labels,
   the group labelled `Days inside the period`; empty means the whole period; all seven is stored as seven.
4. The period line reads `Tuesdays`, `Tuesdays & Thursdays`, `Tuesdays, Thursdays & Fridays`; the one-day rendering
   is unchanged and `format/period.test.ts`'s pinned single-day line still passes.
5. `10`, `21` and `24` are cut to the re-drawn order and rest at `target` until the owner signs them; `24` is the new
   four-day state. No other events drawing moves.
6. The preview stub resolves a monthly period with `days`, and each period capture waits for the settled body, so
   no period capture can land on the previous empty preview.
7. The `ScheduleBuilder` comment and the catalogue note state the arrangement and name #245; the catalogue's §10a
   review is recorded against the exact bytes.
8. `verify`, the capture lane, `ui:e2e` and the meta suite pass; no migration, no wire change, no API change.
9. The backlog records the edit route's locked monthly arm and any residue this round does not close.

## Verification

| Gate                                            | Command                                                                   | Result                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| base gate (round doc only, no spec or code yet) | `npm run verify:fast`                                                     | pass 4/4                                                |
| the form change, unit and DOM lanes             | `npm --prefix ui run test` / `npm --prefix ui run test:dom`               | 573 passed / 279 passed                                 |
| the code change on the branch                   | `npm run verify:fast`                                                     | pass 4/4                                                |
| the two drawings and their captures             | `node mockups/v2-events/build-event-form.mjs`, `capture-event-create.mjs` | 21 v8 `fe9a0aad`, 24 v1 `f477e37e`; 10 unchanged at v12 |
| the rework, its own lanes                       | `npm --prefix ui run typecheck` / `lint` / `test` / `test:dom`            | pass / pass / 573 / 279                                 |
| the rework on the branch                        | `npm run verify:fast`                                                     | pass 4/4                                                |
| the protected catalogue after the signature     | `npx vitest run tests/meta`                                               | 213 passed                                              |
| the capture lane                                | `npm run ui:capture`                                                      | 37 passed (36 + the four-day case)                      |
| the app suite after the fixture change          | `npm --prefix ui run e2e`                                                 | 93 passed                                               |
| the claim catalogue                             | `npx vitest run tests/meta/mock-claims.test.ts`                           | 77 passed                                               |

gate-run 2026-11-30T20:09:36.094Z profile=fast steps=4/4 lines=4 bytes=922

## Review

Seat: `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`), outside-window. Step-1b spec review, four passes on the
amended text before any worker was dispatched (the last after the owner re-drew the order).

| Pass | Verdict                 | Findings it raised                                                                                                                                                                                                                                                                                                                                                                      | Disposition                                                                                                                                              |
| ---- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | rework                  | P1: a second normative "multiselect" sentence survived in the periods spec's shipped-rules section; P2s: "the same control the weekly rule uses" licensed reusing `WEEKDAYS`, the cycle-month clause was unscoped to the create form, the head paragraph claimed to be "the whole of the amendment"; nits: no zero-day rendering in FR-42f, the order rule absent from the periods body | all six fixed                                                                                                                                            |
| 2    | rework                  | P1: the new "frequency read-only on a monthly one" over-claimed — the spec's own comparison keeps `frequency` and `days` editable, and the build only removes the **arm selector** (`frequencyLocked = fixedArm === 'period'`)                                                                                                                                                          | clause rewritten to "does not offer the arm selector, naming the stored arm in its place, and its `days` stay editable"                                  |
| 3    | consistent              | none                                                                                                                                                                                                                                                                                                                                                                                    | the amended text is the text the owner is asked to approve                                                                                               |
| 4    | rework, then consistent | P2: the create one-cycle cycle month was placed in the column FR-42h already gives the edit repair; nits: the periods body lost its create-form scope, and the head amendment mis-listed the edited sentences                                                                                                                                                                           | scoped by surface - the create arms take the row, the edit names its arm, the one-cycle repair keeps FR-42h - and the round doc's ACs rewritten to match |

The seat's one remaining note is out of scope and already planned: `ScheduleBuilder.tsx` still carries "one multiselect"
comments at `:188-189` and `:458`, and "the frequency cannot change (FR-42h)" at `:411` — AC-7 covers those.

**The protected catalogue** was reviewed by the same seat at pin `2912e627…` (the third pass on it, the fifth in the
round): one P2 - `24`'s note still ended "At `target`: the owner signs it" after the signature - was fixed and
confirmed; the verdict is `accepted`, and the record is pinned to the text that ships.

## Mock sign-off

| State                              | Mock                                                     | Capture                                         | sha256     | Signer | Date       | Verdict    |
| ---------------------------------- | -------------------------------------------------------- | ----------------------------------------------- | ---------- | ------ | ---------- | ---------- |
| `10-event-create-period`           | `mockups/v2-events/10-event-create-period.png`           | ui/e2e/baseline/events-new-period.png           | `d2fe5e9d` | owner  | 2026-11-30 | **signed** |
| `21-event-create-period-recurring` | `mockups/v2-events/21-event-create-period-recurring.png` | ui/e2e/baseline/events-new-period-monthly.png   | `b2d21526` | owner  | 2026-11-30 | **signed** |
| `24-event-create-period-four-days` | `mockups/v2-events/24-event-create-period-four-days.png` | ui/e2e/baseline/events-new-period-four-days.png | `76a675d3` | owner  | 2026-11-30 | **signed** |

All three are `target`: the round is attended, so a re-cut does not inherit the `auto-signed` value R2 gave `10` and
`21`, and `24` has never been signed. `10` moved because the re-drawn order puts its cycle month in the period row and
its frequency beneath the period, which the v12 did not draw.

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0. Neither re-cut state pairs: a `target` has no baseline.

## Acceptance

| Criterion                                                                                                                                              | Met | Evidence                                                                                           | Verdict  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | -------------------------------------------------------------------------------------------------- | -------- |
| 1. The spec requires the toggle group, the second-column arm field, the frequency beneath with inline radios, and the line rule; reviewed and approved | yes | FR-42f and the periods spec; four `0813` passes, the last `consistent`; owner approval 2026-11-30  | ACCEPTED |
| 2. The row renders as drawn on both create arms; the edit keeps it, names its arm, and its one-cycle repair keeps FR-42h                               | yes | `PeriodControls` and the DOM lane; the captures `events-new-period*`                               | ACCEPTED |
| 3. One group of seven Fluent toggle buttons, canonical order, full-name labels, empty = whole period, seven stored as seven                            | yes | the DOM lane (seven toggles, pressed states, canonical order, the payload) and the API tests       | ACCEPTED |
| 4. The line reads one, two and three-plus as specified; the single day unchanged                                                                       | yes | `format/period.test.ts`, 0/1/2/3/7                                                                 | ACCEPTED |
| 5. Three drawings cut to the row and signed by the owner                                                                                               | yes | `10` v14 `d2fe5e9d`, `21` v10 `b2d21526`, `24` v3 `76a675d3`; each `signed.sha256` equals the file | ACCEPTED |
| 6. The stub resolves a monthly period and each period capture waits for the settled body                                                               | yes | `monthlyCommunionWeekDates` and the response waits; `ui:capture` 37, `ui:e2e` 93                   | ACCEPTED |
| 7. The comment and notes name #245; the catalogue review is recorded                                                                                   | yes | `ScheduleBuilder` comments; catalogue pin `33d6019c` in `protected-doc-reviews.json`               | ACCEPTED |
| 8. `verify`, the capture lane, `ui:e2e` and the meta suite pass; no migration, no wire change                                                          | yes | `verify:fast` 4/4; 37; 93; 213                                                                     | ACCEPTED |
| 9. The backlog records the edit arm and any residue                                                                                                    | yes | two rows added; the frame row stays open                                                           | ACCEPTED |
