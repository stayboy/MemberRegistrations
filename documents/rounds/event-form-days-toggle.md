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

1. **Which arrangement is the design of record — A, the drawings?** Yes. The period select and the **frequency**
   share the first row; the field the frequency unlocks follows it. The build moves, not the drawings.
   The drift is `e595409` (#245, 2026-11-25), whose message claimed it matched the two signed drawings and did
   not; R2 then shipped the capture that made it visible.
2. **Where the day field lives at four to seven days, and how wide?** (a) keep the drawn width and make the text
   fit — superseded by the owner's instruction below, which removes the field text entirely.
3. **The 3+ rendering.** Two renderings, one rule: order and cut are shared. The **line** (form and detail) reads
   `Tuesdays`, `Tuesdays & Thursdays`, `Tuesdays, Thursdays & Fridays`, never a count; seven days is listed, not
   collapsed to "whole week" (the stored value differs: `NULL` vs seven).
4. **Which states move, and whose signature?** A new four-day state, drawn, catalogued and captured; `21` re-cut
   to the new control; the owner signs both. The edit route's locked monthly arm follows the same order in code.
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

**Goal.** One day-selection idiom on the event form, in the order an officer authors it: period, frequency, then the
field the frequency unlocks — the cycle month beside them on one cycle, the day row beneath on a monthly arm.

**Scope.** Two spec sentences and their changelog lines, one component change (`PeriodControls` plus the day
control), one shared formatter (`pluralDayLabels`), the two re-cut/added drawings, three captures, the protected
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

1. FR-42f and the periods spec require the toggle group in `MON`–`SUN` order, the frequency-first order and the
   day line rule; each carries a changelog line; the amendment is reviewed by a higher-model session before the
   worker builds, and the owner approves the amended spec.
2. The period arm renders `Named period` and `Frequency` on one row, then the unlocked field: the cycle month
   beside them on the one-cycle arm, the day row beneath, spanning the card, on the monthly arm. The edit route
   keeps the order with the frequency read-only.
3. The day control is one group of seven Fluent toggle buttons, `MON`–`SUN` order, full-name accessible labels,
   the group labelled `Days inside the period`; empty means the whole period; all seven is stored as seven.
4. The period line reads `Tuesdays`, `Tuesdays & Thursdays`, `Tuesdays, Thursdays & Fridays`; the one-day rendering
   is unchanged and `format/period.test.ts`'s pinned single-day line still passes.
5. `21` is re-cut to the toggle row; a new four-day state is drawn, catalogued and captured; both rest at `target`
   until the owner signs them. `10-event-create-period` does not move — it already draws the order.
6. The preview stub resolves a monthly period with `days`, and each period capture waits for the settled body, so
   no period capture can land on the previous empty preview.
7. The `ScheduleBuilder` comment and the catalogue note state the arrangement and name #245; the catalogue's §10a
   review is recorded against the exact bytes.
8. `verify`, the capture lane, `ui:e2e` and the meta suite pass; no migration, no wire change, no API change.
9. The backlog records the edit route's locked monthly arm and any residue this round does not close.

## Verification

| Gate                                            | Command               | Result   |
| ----------------------------------------------- | --------------------- | -------- |
| base gate (round doc only, no spec or code yet) | `npm run verify:fast` | pass 4/4 |

gate-run 2026-11-30T18:46:59.666Z profile=fast steps=4/4 lines=4 bytes=922

## Review

Seat: `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`), outside-window. Step-1b spec review, three passes on the
amended text before any worker was dispatched.

| Pass | Verdict    | Findings it raised                                                                                                                                                                                                                                                                                                                                                                      | Disposition                                                                                                             |
| ---- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1    | rework     | P1: a second normative "multiselect" sentence survived in the periods spec's shipped-rules section; P2s: "the same control the weekly rule uses" licensed reusing `WEEKDAYS`, the cycle-month clause was unscoped to the create form, the head paragraph claimed to be "the whole of the amendment"; nits: no zero-day rendering in FR-42f, the order rule absent from the periods body | all six fixed                                                                                                           |
| 2    | rework     | P1: the new "frequency read-only on a monthly one" over-claimed — the spec's own comparison keeps `frequency` and `days` editable, and the build only removes the **arm selector** (`frequencyLocked = fixedArm === 'period'`)                                                                                                                                                          | clause rewritten to "does not offer the arm selector, naming the stored arm in its place, and its `days` stay editable" |
| 3    | consistent | none                                                                                                                                                                                                                                                                                                                                                                                    | the amended text is the text the owner is asked to approve                                                              |

The seat's one remaining note is out of scope and already planned: `ScheduleBuilder.tsx` still carries "one multiselect"
comments at `:188-189` and `:458`, and "the frequency cannot change (FR-42h)" at `:411` — AC-7 covers those.

## Mock sign-off

| State | Mock | Capture | sha256 | Signer | Date | Verdict |
| ----- | ---- | ------- | ------ | ------ | ---- | ------- |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 0 — to be completed with the drawings.

## Acceptance

| Criterion | Met | Evidence | Verdict |
| --------- | --- | -------- | ------- |
