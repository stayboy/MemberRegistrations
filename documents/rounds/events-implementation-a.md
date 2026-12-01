# Round — events-implementation-a

|                        |                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                    |
| Tier                   | 1 - Plan (one FR-42b defect, its test, two proof gaps and the implementation ledger)                    |
| Mode                   | `attended` — the owner's "yes. move round towards completing mocks (completed, tested and working)"     |
| Base                   | `019fee9`                                                                                               |
| Review rounds          | 0                                                                                                       |
| Gate runs in parent    | 1                                                                                                       |
| Spec                   | `documents/specs/member-registrations-ui.md` (FR-42b, FR-34/FR-36a) - no amendment owed                 |
| Workers                | `single`                                                                                                |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (the FR-42b fix, the three proofs, the ledger and guard)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                       |

## Seats

| Seat | Picked (local) | Window | Class | Candidate probed | Basis |
| ---- | -------------- | ------ | ----- | ---------------- | ----- |

No seat was dispatched. The round was authored by the parent: the defect was found while reading the
build against FR-42b, and the proofs are three test files. Recorded as a deviation rather than implied.

## Grill

The re-posed round of 2026-12-01 (Q1-Q7), answered "yes":

1. **The verdict 18 / 2 / 1** - eighteen implemented, `07` and `19` under-proven, `22` a signed element
   with no code. **Cost:** the audit's headline retired.
2. **A per-state ledger** at `documents/parity/events-implementation.md`, guarded by a meta test.
   **Cost:** an obligation to update the row when a surface changes.
3. **"Tested" = one CI-gating assertion at the drawn level.** **Cost:** `07` needs a parsed-file fixture.
4. **`22` is the one build item; `16`'s note is a drawing fix.** **Cost:** a small behaviour change and a
   spec sentence in round B.
5. **Three thin rounds, A then B then C.** **Cost:** three round docs.
6. **The drawing corrections are round C**, non-gating. **Cost:** ~18 re-cuts.
7. **Tiers: A and the proofs Tier 1; B Tier 2; C Tier 0/1.** **Cost:** one Tier 2 review.

## Plan

Round A: the ledger, the two proof gaps, and the one implementation defect the investigation found.

- **The defect.** FR-42b says "a standalone event's edit form shows its date rows **read-only** - the edit
  form carries no occurrence write". The build rendered **no date rows at all** on any edit: the `isEdit`
  branch drew only the schedule summary. `EventFormPage.tsx` now draws the stored occurrences read-only
  (date, start time, end time, a dash for a blank end) from `parent.occurrences`, because `fromEventParent`
  blanks the form's own times - they are not an occurrence write. Proven by a DOM test that fails before
  the fix.
- **`07`'s proofs.** `SessionImportPanel.dom.test.tsx` gains the contract test (the API's Expected-columns
  table, the template download and the 10,000-row/1 MB limits) and the commit test (a chosen CSV parses
  locally, nothing is sent, then the commit posts the rows for the fixed session). Before, the panel's
  attendance commit was only ever exercised as an end-only close.
- **The ledger.** `documents/parity/events-implementation.md` carries one row per in-scope state naming
  the surface, the CI-gating test and the verdict; `tests/meta/events-implementation.test.ts` requires a
  row for every in-scope catalogued state, refuses one for anything else, and checks every named file
  exists and still contains its title.

Acceptance criteria:

1. A standalone edit draws its date rows read-only, with no date or time input, no Add date and no Remove.
2. The recurring edit is unchanged: its schedule summary, and no date rows.
3. `07`'s contract, template and limits are asserted in the DOM lane; a real attendance commit posts the
   parsed rows for the fixed session and sends nothing before the confirm.
4. The ledger has a row for each in-scope state and the guard passes.
5. No wire, migration or spec change.

## Verification

| Gate                          | Command                                                   | Result                     |
| ----------------------------- | --------------------------------------------------------- | -------------------------- |
| root gates                    | `npm run verify:fast`                                     | pass (4/4)                 |
| UI unit                       | `npm --prefix ui run test`                                | pass (48 files, 574 tests) |
| UI DOM, the two changed files | `npx --config vitest.dom.config.ts ...`                   | pass (44 + 4)              |
| the ledger guard              | `npx vitest run tests/meta/events-implementation.test.ts` | pass (3)                   |
| UI lint and typecheck         | `npm --prefix ui run lint`, `typecheck`                   | pass                       |

gate-run 2026-12-01T22:55:04.475Z profile=fast steps=4/4 lines=4 bytes=921

## Mock sign-off

| Surface                     | Mock                                             | Capture                                 | sha256        | Signer | Date       | Verdict                                                            |
| --------------------------- | ------------------------------------------------ | --------------------------------------- | ------------- | ------ | ---------- | ------------------------------------------------------------------ |
| event form                  | `mockups/v2-events/10-event-create-period.png`   | `ui/e2e/baseline/events-new-period.png` | `d2fe5e9d...` | owner  | 2026-11-30 | signed - the form's paired drawing; this round changes no drawing  |
| event form, standalone edit | `mockups/v2-events/19-event-edit-standalone.png` | -                                       | `d2300254...` | owner  | 2026-12-01 | signed - the state this round implements; no capture exists for it |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0

## Mock parity

No drawing moved: the change makes the build match `19`'s signed drawing, which is the direction the
parity rule asks for. The ledger carries the state's verdict.

## Deviations

- **Tier 1 parent-authored.** The defect was found while reading FR-42b against the build and the proofs
  are three test files; no worker was dispatched. The parent read the diff and accepted it.

## Git writes

| Brief | Actor    | Verb   | Variant             | Reason                                                      |
| ----- | -------- | ------ | ------------------- | ----------------------------------------------------------- |
| 1     | `parent` | branch | `<class candidate>` | cut `feat/events-implementation-a` from `main` at `019fee9` |
| 2     | `parent` | commit | -                   | the fix, the proofs, the ledger and its guard, this doc     |
| 3     | `parent` | push   | -                   | -                                                           |
| 4     | `parent` | pr     | -                   | -                                                           |
| 5     | `parent` | merge  | -                   | squash, after `verify`, `ui` and `ui-e2e`                   |

## Acceptance

Accepted by the parent, 2026-12-01, after reading the diff and running the gates: the edit now draws
what `19` signed, `07`'s contract and commit are proven, and the ledger's guard refuses a missing or
stale row.
