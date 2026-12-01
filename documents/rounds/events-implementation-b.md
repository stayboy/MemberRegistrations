# Round — events-implementation-b

|                        |                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                  |
| Tier                   | 2 - Reviewed (UI behaviour, a behavioural spec amendment, the ledger's guard, two e2e cases)          |
| Mode                   | `attended` — the owner's "yes" to the 2026-12-01 frontier                                             |
| Base                   | `8866898`                                                                                             |
| Review rounds          | 3 (the amendment's first pass, its confirmation, and the two-sentence confirm)                        |
| Gate runs in parent    | 1                                                                                                     |
| Spec                   | `documents/specs/member-registrations-events-offerings.md` (FR-6d, FR-6e, AC-5, the change log)       |
| Workers                | `single`                                                                                              |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (the amendment, the tile variant, the ledger, the e2e)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                     |

## Seats

| Seat        | Picked (local) | Window | Class             | Candidate probed                               | Basis                                |
| ----------- | -------------- | ------ | ----------------- | ---------------------------------------------- | ------------------------------------ |
| spec review | `2026-12-01`   | out    | `reviewer` (0813) | `ollama-cloud/deepseek-v4-pro:0813` — answered | after 18:00, the outside-window seat |

## Grill

The 2026-12-01 frontier after round A, answered "yes":

1. **Fold both route e2e gaps into B.** **Cost:** ~60 e2e lines B would not otherwise own.
2. **B is one Tier 2 round; the drawing fixes composition; amend FR-6e and AC-5 before code, and correct
   the stale Offerings caption in the same amendment.** **Cost:** a spec review and a Tier 2 review.
3. **The Dates tile is the window count**, captioned with the stored range - no wire change. **Cost:**
   an event running past 90 days shows the window count, not a lifetime total.
4. **Do not run round C now.** **Cost:** the PNGs keep printing what the build does not.
5. **Tighten the ledger guard once `22` is built.** **Cost:** an unbuilt state fails `verify`.
6. **The completion claim is the twenty-one in-scope states built, each with a CI-gating test, and the two
   route gaps closed.** **Cost:** narrower than "the events set is done".
7. **No `ahead` value.** **Cost:** the catalogue alone still shows ten `signed` states with no build.

## Plan

Goal: the last unbuilt element of the events set, and the two route-level proofs, with the records that
say so.

- **The amendment, first.** FR-6e gains the period clause: on a period parent the first two tiles are
  **Dates** (the same window count, never a lifetime total, captioned with the stored range) and
  **Roster** (the register the window list carries for its first date, captioned "{audience name}, at
  every date" only when every date carries the same register and "{audience name}, on {first date}" when
  they do not, because A-3 evaluates the roster per date with `joined_on <= date`). FR-6e's Offerings
  caption is corrected to the shipped count-only sentence, FR-6d says the money is carried and never
  rendered by the tiles, and AC-5 gains the period sentence. The first review returned **rework** on
  exactly the false premise - "the dates share one register" - which is why the caption is conditional.
- **The build.** `SeriesSummaryTiles` takes the period's range, audience, first date and registers, and
  renders the variant; `EventDetailPage` passes them from the occurrence list. No wire change: the roster
  is the list's own `expected`, which FR-6c defines.
- **The proofs.** `EventDetailPage.dom.test.tsx` asserts the period pair, the constant-register caption
  and the differing-register caption; `events.spec.ts` gains the period-detail route case and the
  edit-save case (which also proves round A's read-only rows at route level).
- **The guard.** `tests/meta/events-implementation.test.ts` now refuses a row whose verdict does not begin
  `implemented`, refuses a `-` gating cell unless the verdict begins `not implemented`, and refuses an
  `## Open work` section. `22`'s row is `implemented`.

Acceptance criteria:

1. A period event's detail renders Dates and Roster; a non-period one still renders Next occurrence and
   Occurrences.
2. The Roster caption says "at every date" only when the registers agree, and names the first date when
   they do not; the empty caption covers an empty list and an all-zero register.
3. The Offerings tile reads "attached to this event" or "None attached", never money.
4. The two e2e cases pass: the period detail's four tiles, and the edit route saving an identity change
   with the date rows read-only.
5. The ledger is green with 21 rows reading `implemented` and no gating `-`.

## Verification

| Gate                    | Command                                                                               | Result     |
| ----------------------- | ------------------------------------------------------------------------------------- | ---------- |
| root gates              | `npm run verify:fast`                                                                 | pass (4/4) |
| the ledger guard        | `npx vitest run tests/meta/events-implementation.test.ts`                             | pass (4)   |
| UI DOM, the detail page | `npx vitest run --config vitest.dom.config.ts src/pages/EventDetailPage.dom.test.tsx` | pass (34)  |
| e2e, the events spec    | `npm --prefix ui run e2e -- events.spec.ts`                                           | pass (19)  |
| UI lint and typecheck   | `npm --prefix ui run lint`, `typecheck`                                               | pass       |

gate-run 2026-12-01T23:40:40.622Z profile=fast steps=4/4 lines=4 bytes=921

## Review

Seat: consistent

The spec reviewer read the amendment three times: the first pass returned **rework** on the false premise
that a period's dates share one register (A-3 evaluates the roster per date with `joined_on <= date`),
the second accepted the conditional caption, and the third accepted the DTO-note and all-zero fixes.

## Mock sign-off

| Surface              | Mock                                           | Capture                                   | sha256        | Signer | Date       | Verdict                                                                            |
| -------------------- | ---------------------------------------------- | ----------------------------------------- | ------------- | ------ | ---------- | ---------------------------------------------------------------------------------- |
| event detail, period | `mockups/v2-events/22-event-detail-period.png` | `ui/e2e/baseline/event-detail-period.png` | `cbd22414...` | owner  | 2026-12-01 | signed - the state this round implements; the build now draws its Dates/Roster row |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0

## Mock parity

The build moved to the signed drawing (`22`), not the drawing to the build. Two residues are drawing
corrections and stay in round C: `22`'s offerings panel (the identity card's line is shipped) and the
caption wording where registers agree.

## Deviations

- Tier 2 parent-authored: the amendment and its review ran before the code, the change is one component
  prop, one call site and two test files, and the parent read the diff rather than dispatching a worker.

## Git writes

| Brief | Actor    | Verb   | Variant             | Reason                                                        |
| ----- | -------- | ------ | ------------------- | ------------------------------------------------------------- |
| 1     | `parent` | branch | `<class candidate>` | cut `feat/events-implementation-b` from `main` at `8866898`   |
| 2     | `parent` | commit | -                   | the amendment, the tile variant, the guard, the e2e, this doc |
| 3     | `parent` | push   | -                   | -                                                             |
| 4     | `parent` | pr     | -                   | -                                                             |
| 5     | `parent` | merge  | -                   | squash, after `verify`, `ui` and `ui-e2e`                     |

## Acceptance

Accepted by the parent, 2026-12-01, after the gates and the local e2e run: the period detail draws the
signed row, the two route proofs pass, and the ledger is green with every row reading `implemented`.
