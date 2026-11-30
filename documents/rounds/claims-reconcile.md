# Round — claims-reconcile

|                        |                                                                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED (2026-11-30 — the work landed as `d5f2864`; the deferred items are the backlog rows this doc names)                                                                                     |
| Tier                   | 2 - Reviewed (raised for the branch floor, see Deviations)                                                                                                                                     |
| Mode                   | `attended` (owner: "go ahead with round as suggested", 2026-11-29)                                                                                                                             |
| Base                   | `8f4b0d3`                                                                                                                                                                                      |
| Review rounds          | 1                                                                                                                                                                                              |
| Gate runs in parent    | 4                                                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-ui.md` (AC-55 citation clause)                                                                                                                           |
| Workers                | `single`                                                                                                                                                                                       |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration, gates, release corrections); worker ollama-cloud/deepseek-v4.1-flash:1017 (six-document correction, auto-signed sheet)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                                              |

## Seats

| Seat                     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                                             |
| ------------------------ | -------------- | ------ | -------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| worker                   | `2026-11-29`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | Sunday is off-peak all day, so the outside-window ranking applies |
| worker (second dispatch) | `2026-11-29`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | the day's probe holds: the auto-signed sheet regeneration         |
| reviewer                 | `2026-11-29`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — answered     | Sunday, so `0813` is the first choice all day (AGENTS.md §10a)    |

## Grill

**No new frontier was opened.** This round implements decisions the 2026-11-27 parity grill already
settled, and every item below is forced by one of them rather than chosen here:

| #   | Item                                                       | Settled by                                                                                                  | Why no choice remains                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `EVA-ACTIONS` withdrawn; `01-events-list` stays `target`   | parity grill Q8 ("withdraw `EVA-ACTIONS` and drop the state to `target`; its drawing still shows the menu") | The claim asserts "no Actions menu"; the build has none and `ui/e2e/events.spec.ts::the events list offers New event as its single visible verb` asserts it, while the drawing shows the menu. An image claim cannot stand on an image that denies it.                          |
| 2   | AC-50 and AC-55 stay cited, re-dispositioned `e2e-only`    | consequence of 1, under the schema in `scripts/round/mock-claims.mjs`                                       | `validateCatalogues` fails an AC in the declared slice with no row, so withdrawing the entry alone is not valid. Of the three dispositions, `claimed` is false (no entry), `deferred` is false (the behaviour ships and a test asserts it), so `e2e-only` is the only true row. |
| 3   | Release document counts derived, measurements date-stamped | parity grill Q13 ("the release's numbers are false in both directions and get their own docs round")        | A draft claim may not carry a number that is false now, and may not invent one either. The catalogue counts are derivable from committed JSON; a runtime measurement is recorded with the date it was taken and the trigger to re-take it.                                      |

## Plan

The events feature's code is merged and accepted (`#250`, `#253`), but the documents around it no longer
describe it: the 2026-11-27 re-cut voided every events signature (`f476fee`, 18 approvals to `target`),
and three parity documents still say the events set is signed. This round makes the claims true. It
changes no code, no drawing and no capture.

**Expected files**

1. `documents/mock-claims/v2-events.json` (protected) — delete the `EVA-ACTIONS` entry; re-disposition
   the `AC-50` and `AC-55` inventory rows of surface `events-list` to `e2e-only` naming
   `ui/e2e/events.spec.ts::the events list offers New event as its single visible verb`.
2. `documents/parity/comparison-pack.md` — rows 2/2a say the events drawing was "re-cut and signed after
   this read"; it was re-cut and **not** signed. Rows 18/19/21 claim member detail, add-member and the
   contacts dialog have "no signed mock state"; signed states exist and none was compared. The header
   sentence "Every row with a baseline and a signed mock has now been read" follows them.
3. `documents/parity/unclaimables.md` — rows 4, 5 and 6 repeat the same false premise. Each becomes what
   is actually unproven: a signed drawing exists, no capture has been read against it.
4. `documents/backlog.md` — row 86 says `10-event-create` is `auto-signed`; it is `target`. Row 117 says
   the detail renders neither the period provenance nor the audience; the provenance line and block ship
   (`#250`) and the audience is a server summary, not chips. Rows 136 and 137 miscount and misplace the
   notification states. A new row carries the events-list drawing's action-menu contradiction.
5. `documents/releases/v0.1.0-mvp.md` — catalogue counts (102 states: 52 signed, 25 auto-signed, 7
   reference, 18 target, not "54: 15/32/7"), the surface split, and the date each runtime measurement
   was taken.
6. `documents/specs/member-registrations-ui.md` — AC-55 gains the file-scoped citation clause and a
   changelog line.

**Acceptance criteria**

1. `documents/mock-claims/v2-events.json` validates under `tests/meta/mock-claims.test.ts`: no
   `EVA-ACTIONS` entry, both rows `e2e-only` against the e2e test that exists, `01-events-list` still
   `target`.
2. No parity document calls a surface "no signed mock" while a catalogue state for it is `signed`.
3. No document calls an events state signed, auto-signed or approved; every events state is `target`.
4. The release document's catalogue counts equal the eight catalogues' contents, and every runtime figure
   carries the date it was measured and the trigger to re-measure it.
5. AC-55 states that a prose citation of an AC id names its file when more than one spec uses that id.
6. `npm run verify:fast` green, `parity-claim` and `mock-claims` included.

## Review

Seat: consistent — `reviewer-pro` (`ollama-cloud/deepseek-v4-pro` `0813`): Status, the commit bullet, the sign-off row and the findings below were re-read and closed; the Implementer row's parent and worker are the valid `worker-flash` Sunday rungs, and `0813` is a different model from both.

`reviewer-pro` (`ollama-cloud/deepseek-v4-pro` `0813`), a different model from both recorded authors, read this
record against the commits and artefacts it cites on 2026-11-30: the `0813` catalogue review recorded in
`protected-doc-reviews.json` (v2-events `c90f6765…`, accepted 2026-11-29), the correction's files in `d5f2864`,
the auto-signed sheet's 25 states, and the Implementer row against `seats.json` and the diff.

- **P2 (fixed here)** — Status said `OPEN` and the Deviations said the round had not committed, while `d5f2864`
  contains the work and this doc. Both corrected.
- **Nit (fixed here)** — the file ended with an empty duplicate `## Deviations` heading; removed.

## Verification

| Gate                          | Command                                                                         | Result                                           |
| ----------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------ |
| format, lint, typecheck, test | `npm run verify:fast`                                                           | pass 4/4 (1396 passed, 46 skipped, in 111 files) |
| claim schema and parity claim | `npx vitest run tests/meta/mock-claims.test.ts tests/meta/parity-claim.test.ts` | 86 passed (77 + 9)                               |
| protected catalogue           | `npx vitest run tests/meta/protected-doc-review.test.ts`                        | 7 passed, the new hash attested                  |
| catalogue review              | `reviewer` seat, `deepseek-v4-pro` build `0813`                                 | `Verdict: accepted`, no findings                 |
| round-doc shape               | `npm run check-round -- --files ...`                                            | pass                                             |

gate-run 2026-11-29T15:40:47.878Z profile=fast steps=4/4 lines=4 bytes=921

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                                 |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | -       | the seat was not dispatched: the branch is a round mechanic cut before any edit (AGENTS.md §9, "branch before you edit"), and it was renamed `chore/claims-reconcile` to sit in the `chore/` namespace |

## Mock sign-off

This round ships no surface: its only catalogue change withdraws a claim and adds, retires or re-cuts no state.
The branch it landed on does change one, and that surface is the state the owner signed in `event-period-repair`.

| Surface                                       | Mock                                        | Signed            | Basis                                                                 |
| --------------------------------------------- | ------------------------------------------- | ----------------- | --------------------------------------------------------------------- |
| n/a — this round (branch surface: event edit) | `mockups/v2-events/16-event-edit-cycle.png` | owner, 2026-11-30 | signed as v3 at `141572c2`; the repair round carries the sign-off row |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0 (the branch's surface state, scored in `event-period-repair`).

## Mock parity

n/a — no mock. The only catalogue change withdraws a claim; it adds, retires and re-cuts no state.

## Parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

No state is touched. `01-events-list` stays `never compared` — its drawing shows an action menu AC-50
forbids, which is the finding this round records rather than resolves.

## Acceptance

| Criterion                                                                                        | Met | Evidence                                                                                                                                                                                         | Verdict  |
| ------------------------------------------------------------------------------------------------ | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| The catalogue validates: no `EVA-ACTIONS`, both rows `e2e-only`, `01-events-list` still `target` | yes | `tests/meta/mock-claims.test.ts` 77 passed; `documents/mock-claims/v2-events.json:400,418`; state count unchanged at 18 `target` / 13 `signed`                                                   | ACCEPTED |
| No parity document calls a surface "no signed mock" while a catalogue state for it is signed     | yes | `comparison-pack.md` rows 18/19/20 and `unclaimables.md` rows 4-6 now name the signed states and say `unread`; `tests/meta/parity-claim.test.ts` 9 passed, including the hash-to-catalogue check | ACCEPTED |
| No document calls an events state signed, auto-signed or approved                                | yes | the release's §2 events paragraph; `backlog.md` row 86; `auto-signed-review.md` now carries no `v2-events` section                                                                               | ACCEPTED |
| The release's catalogue counts equal the catalogues, and every runtime figure is dated           | yes | §5 `102 states: 52 / 25 / 7 / 18 target`, derived from the eight files; §1 rows carry `(measured …)`                                                                                             | ACCEPTED |
| AC-55 states the file-scoped citation rule                                                       | yes | `member-registrations-ui.md` AC-55 `**Citation:**` clause and its changelog line                                                                                                                 | ACCEPTED |
| `verify:fast` green, `parity-claim` and `mock-claims` included                                   | yes | gate-run below, 1396 passed / 46 skipped                                                                                                                                                         | ACCEPTED |

## Deviations

- **The parent added two corrections the brief did not carry**, both found while reading the worker's diff: the
  release's "Read, with one exclusion parked" paragraph still claimed a _series_ detail the series screens
  retired, and the claimed list of twelve did not say that ten of them rest on `auto-signed` states. Both are
  corrected; the first is folded into the events paragraph, the second stated beside the list.
- **The auto-signed sheet was regenerated, not edited** (a second worker dispatch). It was a 2026-11-15
  snapshot that listed nine `v2-events` states which no longer exist, `16-contacts` (now owner-signed) and
  `11-add-member` (not in the catalogue). It is now generated from the catalogues: 25 states across 3 sets.
  The release names that sheet as the sitting's gate, so it had to be true before the sitting can run.
- **A product consequence, not a choice**: the events list leaves the release claim. Its signature was voided
  by the 2026-11-27 re-cut, so `v0.1.0-mvp` no longer says the events list was read against a drawing. The
  code is unaffected; the claim is.
- **The parent and the worker share the `worker-flash` model** in this session. The reviewer is a different
  model (`deepseek-v4-pro` `0813`) and its verdict is the independent one.
- **The commit came after the round closed, not during it.** This doc recorded no commit when it was written; the
  work landed as `d5f2864` when the owner gave the merge verb on 2026-11-30, and Status is corrected from OPEN to
  CLOSED to match. R1 `parity-capture`, R2's re-cut and the `RowActionsMenu` defect stay with the next round; the
  `01-events-list` drawing still shows the menu the spec forbids, which is a backlog row rather than a silent
  contradiction.
- **The Tier was raised to 2 on 2026-11-30, and not during the round.** The branch that carries this record also changes
  `src/schemas/events.ts` and `ui/src/`, so the round-doc gate (`scripts/check-round.mjs`, R4) holds every round doc in the
  change set to the floor the code sets. The round itself shipped no code. The tier states the level the change set is reviewed at; the seat verdict
  it needs is in `## Review`.
