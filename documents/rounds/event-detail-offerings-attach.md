# Round - event-detail-offerings-attach

|                        |                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                          |
| Tier                   | 2 - Reviewed (spec reversal + UI + protected catalogue)                                                                       |
| Mode                   | `attended` (grill round; the owner answered "all yes")                                                                        |
| Base                   | `6562dd0`                                                                                                                     |
| Review rounds          | 0                                                                                                                             |
| Gate runs in parent    | 0                                                                                                                             |
| Spec                   | `documents/specs/member-registrations-events-offerings.md` (FR-4, FR-6, FR-6e, FR-9, FR-36, FR-39, AC-3, AC-5, AC-12, EC-5/6) |
| Workers                | `single`                                                                                                                      |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017                                                                         |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                       |
| Grill seat             | `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (in-window, 13:39 Tuesday 2026-12-08) — skill: `grilling`      |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                                            | Basis                                                    |
| ------------ | -------------- | ------ | -------------- | -------------------------------------------------------------------- | -------------------------------------------------------- |
| worker       | `2026-12-08`   | in     | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — probe at open     | inside 12:00-18:00, cline-pass first                     |
| spec review  | `2026-12-08`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — probe at dispatch | the amended §10a names the window seat inside the window |
| code review  | `2026-12-08`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — probe at dispatch | Tier 2's independent review                              |
| git-executor | `2026-12-08`   | any    | `git-executor` | rung 1 out of credits; rung 2 `ollama-cloud/mimo-v2.6-flash`         | the previous rounds' observed failure                    |

## Grill

The seat (`grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, in-window) invoked `grilling`, read the tree,
and returned the frontier twice: the first round was re-posed after the owner ruled the **one-grid recurrence is the
target**, not a drawing to correct. The owner answered **"all yes"** (2026-12-08) to the re-posed frontier.

**The reversal.** The 2026-11-30 ruling retired the read-only _Active offerings_ panel (seven columns, per-occurrence
rows, **View terms**) in favour of a count with names, no money, no links; the full offering detail stayed post-MVP.
This round reverses the panel clause only: the panel returns as a **list, never a table**, with `Attach offering` and
per-row `Detach`, and still no money, no **View terms**, no per-occurrence rows. The count and the rail number stay,
fed by the same array.

**Owner's words for the record:** "i want the offering in now" and "all yes" (2026-12-08).

**Q1 - the record.** One dated block quoting the owner, amending FR-4, FR-6, FR-6e, FR-9, FR-36, FR-39, AC-3, AC-5,
AC-12, EC-5/6 and the changelog; the 2026-11-30 entry stands as history.

**Q2 - count and panel.** Additive: identity row `2 (Sunday offering · Building fund)`, rail `Offerings 2`, panel
rows; one array feeds all three.

**Q3 - panel contents.** Non-detached attachments only; expired listed and badged; Offering · Kind · Currency ·
Available until · Terms (the cell is `terms.version`); no money, no View terms, no links in rows; archived keeps the
identity line only. **Deviation after the spec review:** the cancelled case is not a disabled verb — no field on the
event read says "attachment is allowed", and FR-3 forbids deriving it from a local date — so the verb renders and the
server's `409 event_not_active` carries the reason; only an archived event suppresses the list and the verb.

**Q4 - draft versus active.** Correct FR-36 and EC-5 to the shipped predicate: archived, ended or wholly cancelled
refuse `409 event_not_active`; **draft or active** attaches; an API case pins it.

**Q5 - the picker.** `GET /v1/offerings`, attached filtered client-side, a past-terms definition disabled with its
date, no `availableUntil` field, two empty states, no create verb.

**Q6 - failure paths.** `409 offering_already_attached`, `409 event_not_active`, `422` on a stale offering, `404` on a
stale detach; each with its recovery, no optimistic row.

**Q7 - detach.** Confirmation naming the history consequence, no reason field, not blocked by gifts or counts.

**Q8 - the round.** One Tier 2 round carrying the spec reversal, the merged grid and the offerings panel; MVP;
`npm run verify` the gate; two reviews (spec, protected catalogue); NFR-12 left unamended.

**Q9 - the one grid.** Settled: the mock's one-grid recurrence is the target; the build's two tables merge. The
eight gaps are G1-G8 in the seat's re-posed round: the FR-6 sentence, the e2e/DOM assertions, the exception's reason
in place of "this date is skipped", the resolved rule, the trailing Remove, the `Date` header, the fixture/mock
re-cut, and the collapsed section heads.

**Q10 - mock states and sequencing.** Three states: `13-event-detail-draft` re-cut (reason, Remove, two offering rows,
one expired), `13b-…-offerings-empty`, `13c-attach-offering-picker`; all three land as `target` and the owner signs them
at the sitting. The
round runs now, before the Deliveries UI round touches `EventDetailPage`.

## Plan

### Why this round

The owner wants the offerings panel back **now**, and it reverses a recorded ruling, so the spec must say so before a
worker builds it. The same drawing carries the one-grid recurrence the owner has now ruled the target, so the build
merges the two tables in the same round.

### Scope

- **Stage 1 - spec** (first commit, after review): one dated reversal block - the Active offerings list (FR-4,
  FR-9, FR-39, AC-3, AC-12, EC-5/6), the one-grid recurrence (FR-6, AC-5, FR-6e), the draft predicate (FR-36, AC-22
  and the API contract's Attachment paragraph at ~166-172, which both restate it), the header (flipped from
  "pending" to the approved record) and the changelog. The drafted amendment already on this branch rides it.
- **Stage 2 - UI**: the merged recurrence grid (one `Table aria-label="Recurrence"`, columns Date · Rule · Ends on ·
  Kind · action; the rule is the stored version with the latest `effectiveFrom <= date` - a label selection, never
  client-side RRULE expansion, which FR-5 forbids; the reason in the sub-line; Remove in the trailing cell; the two
  verbs in the panel head), and the **e2e and DOM assertions rewritten** from `Schedule versions` / `Exceptions` to
  `Recurrence` (`ui/e2e/events.spec.ts:59-60,395-397,428-430,440-448`; `EventDetailPage.dom.test.tsx:647,661`), plus
  the new order assertion (the schedule row precedes the exception row). The offerings list, picker and detach on the
  same page: non-detached rows only, expired listed and badged, Offering · Kind · Currency · Available until ·
  Terms, no money, no View terms, no links; an archived event shows no list and no verb, and every other refusal is the
  server's `409 event_not_active` in the panel's MessageBar; the picker reads `GET /v1/offerings`, filters attached
  client-side, disables past terms with their date,
  has no `availableUntil` field and no create verb; four failure paths with no optimistic row. Fixtures: the e2e
  series fixture gains the exception reason and the API `insertEvent` cast widens to `draft`. Fluent only; a
  semantic `<ul>` for offerings; archived read-only.
- **Stage 3 - mock**: the three states above, shell-checked, each compared 1:1 against its archived previous
  version, the existing AC-52 Notifications claims preserved on state 13, hashes and `target` in the
  protected catalogue, and `documents/agents/protected-doc-reviews.json` re-recorded in the same commit (§10a).
  The owner's signature is a **separate** edit to the catalogue — it moves the hash, so it gets its own §10a review
  and re-record.
- **Stage 4 - gates**: `npm run verify`; `tests/meta/mock-claims.test.ts`; no `smoke` (no migration, auth or wire
  change).

### Gates

- **The spec review** (behavioural, §2) on separate bytes; then the owner's approval of the amended spec.
- **The catalogue** (`documents/mock-claims/v2-events.json`) is §10a-protected: the signature edit goes through
  `protected-writer` and is reviewed and re-recorded.
- No migration, no wire, no auth: no §17 hard gate.

### Risk and rollback

- The reversal is recorded and attributed; a reader cannot mistake it for drift.
- Expired attachments are listed and cannot collect; a detach after gifts leaves an occurrence total this screen
  cannot decompose - the dialog says so, and a real block needs `stats.paid`, zeroed today (backlog row 72).
- The one grid removes a table the e2e asserted; the merged assertions are the control.
- Rollback is a revert of UI + spec + catalogue together.

### Acceptance

1. The spec states the reversal, the one-grid recurrence and the shipped attachment predicate; the changelog quotes
   the owner.
2. One `Recurrence` grid, ordered by date, with a pilled exception row, its resolved rule, its reason (or "No reason
   recorded") and a trailing Remove; the two Add verbs sit in the panel head.
3. The offerings panel is a list (never a table), no money, no View terms, no links; `Attach offering` and per-row
   `Detach`; the count and the rail agree with it.
4. A draft event attaches (`201`); an archived, ended or wholly cancelled event refuses `409 event_not_active`
   ("when it has any" occurrences); a zero-occurrence event is not refused.
5. The picker excludes attached definitions and disables past terms with the date; both empty states written.
6. `npm run verify` green; the mock catalogue records the three states as `target` with their hashes, and this
   change's §10a record entry is written for the exact catalogue bytes.

## Review

**Plan review, round 1 (2026-12-08, the in-window `reviewer-pro` seat): REWORK, one P1 and nine P2s.** The **P1** -
Stage 1 omitted **FR-9**, which this doc's own Spec row and Grill Q1 named, so the spec could still read as
count-only while the code rendered the list. The **P2s**: the G2 assertions and the G7 fixture half were not Scope;
the accepted frontier's Q3/Q5/Q6 details were dropped; AC-22 and the API Attachment paragraph also assert the
predicate but went unamended; the rule resolution was undefined against FR-5; the close commit omitted the §10a
record entry; the mock stage lacked the 1:1 comparison and the AC-52 preservation; no DOM/e2e test was named for the
panel; plus two **P3s** (the draft-201 is a characterisation pin, not a fail-before test; the header flip). **All
fixed in the plan above**; the design is unchanged.

Seat: consistent - the seat's earlier finding on FR-9 is closed by Stage 1's amended clause list.

**Code review, round 1 (2026-12-08, the in-window seat): REWORK.** Three **P1s** - FR-39 contradicted itself on a
cancelled event (the clause said "allows only Detach" while the next sentence said the server refuses), the mock and
catalogue stage was not yet in the tree (it is Stage 3, cut after this pass), and the Playwright baseline was absent -
plus eight **P2s**: the spec's header still "pending"; a comment that now lied; the list's column labels hidden from a
screen reader; the kind label reading "Building fund"; the picker's null-name fallback; four untested behaviours
(the 409 on an ended event, a stale 404, a 201 attach, an archived event); and the layout drift between the drawing and
the build. **Fixed:** the spec's clause and header, the labels, the vocabulary, the fallback, the note rule, the shared
failure map, five new DOM tests, the API draft case, and - on the owner's instruction - **the drawing's layout adopted
in the build**: a 320 px rail carrying the four facts, occurrences first, Recurrence beside Active offerings, a
1100 px breakpoint.

**Layout pass (2026-12-08):** the event detail now renders the mock's skeleton; the summary tiles are restyled as the
rail card (their only caller); the recurrence table's floor is 480 px; the occurrence table keeps its 1180 px floor.
`verify:fast` 4/4; the DOM lane 308/308.

**CI close (2026-12-09):** the first `ui-e2e` run was red on `responsive.spec.ts` — the detail overflowed at
360 px (673 > 361). The cause was the offerings list's visually-hidden labels: absolutely positioned, they
escaped the scroll wrapper because it was not their containing block. The wrapper gained `position: relative`
and `max-width: 100%`, and the panel `min-width: 0`, so all three tables' floors now scroll inside their panel.
`responsive.spec.ts` 21/21, DOM 308/308, `verify:fast` 4/4.

**Mock cuts (Stage 3):** `13-event-detail-draft` v9 (`c87ee6c4...`, the reason, the Remove, two attached rows, one
expired), `13b-event-detail-offerings-empty` (`bfa119c4...`), `13c-attach-offering-picker` (`2b592950...`); all
shell-checked at 29/29. The drawing keeps the Notifications card, which the build does not yet have - AC-52, the
Deliveries round's deliverable.

## Verification

| Gate           | Command                                         | Result |
| -------------- | ----------------------------------------------- | ------ |
| Spec review    | manual                                          |        |
| Full gate      | `npm run verify`                                |        |
| Mock catalogue | `npx vitest run tests/meta/mock-claims.test.ts` |        |
| Smoke          | `n/a`                                           |        |

gate-run 2026-12-08T13:59:10.873Z profile=fast steps=4/4 lines=4 bytes=903

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                          |
| --- | --------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------ |
| 1   | `parent`              | branch | open    | cut `feat/event-detail-offerings-attach` from `main` (`6562dd0`), carrying the drafted spec edit |
| 2   | `parent`              | commit | open    | this round doc                                                                                   |
| 3   | `git-executor rung 2` | commit | close   | the spec, the UI, the tests, the catalogue and its §10a record entry                             |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                                              |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                              |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                                   |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

| State                              | Drawing                                                  | sha256      | Status                          |
| ---------------------------------- | -------------------------------------------------------- | ----------- | ------------------------------- |
| `13-event-detail-draft` (v9)       | `mockups/v2-events/13-event-detail-draft.png`            | `c87ee6c4…` | `signed` by `owner`, 2026-12-08 |
| `13b-event-detail-offerings-empty` | `mockups/v2-events/13b-event-detail-offerings-empty.png` | `bfa119c4…` | `signed` by `owner`, 2026-12-08 |
| `13c-attach-offering-picker`       | `mockups/v2-events/13c-attach-offering-picker.png`       | `2b592950…` | `signed` by `owner`, 2026-12-08 |

Mock coverage: claimed 3 · e2e-only 0 · deferred 0 · prose 0.

**Baseline.** `npm run ui:capture` re-ran the full suite; the five event-detail-surface captures are committed as
this round's build record — `ui/e2e/baseline/event-detail.png`, `event-detail-period.png`,
`event-attendance-dialog.png`, `event-headcount-dialog.png`, `event-import-panel.png`. The six the capture also
rewrote for surfaces this round did not change were restored from `HEAD` (the parent ran the restore after the git
seat's shell was denied; the reason is recorded here).

## Mock parity

The parity row for this screen (`documents/parity/events-parity-audit.md:43`) is re-audited after the build, not before.

## Deviations

- **The first frontier's Q9 was withdrawn** after the owner ruled the one grid the target; the re-posed frontier is
  the record above.
- **The drafted spec amendment was made on `main` before the branch existed**; it rides this branch's first commit.
- **The mock's layout was adopted in the build on the owner's instruction ("adopt it now")** - the 320 px rail and the
  Recurrence-beside-offerings pair - so the drawing and the page agree. The drawing's **Notifications card is not
  built**: it is AC-52, the Deliveries round's deliverable, and the DOM test asserts its absence so it cannot appear by
  accident.
- **The offerings grid is narrower in the drawing than in the build.** At 1440 the pair column is ~384 px; the drawing
  compresses the six columns to fit, the build keeps a 720 px floor and scrolls. One of the two must move; the round
  records it rather than deciding silently.
- **The page is 1078 px, not 900.** The rail governs it; fitting would need the Notifications card shortened or a block
  removed, not padding.
- **Q3's cancelled verb is the server's refusal, not a disabled control** (review round 2, P2b). Q3 said a
  cancelled event's **Attach offering** is disabled with its reason; the spec now renders the verb on every
  non-archived event and shows the server's `409 event_not_active` reason in the panel's MessageBar. No field on
  `GET /v1/events/{id}` carries attachability and FR-3 forbids the client deriving an event's status from dates,
  so a truthful client-side disable does not exist; an archived event shows neither list nor verb, and its
  status is already on the read.
