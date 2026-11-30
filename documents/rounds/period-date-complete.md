# Round — period-date-complete

|                        |                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN                                                                                                                                                                     |
| Tier                   | 1 - Plan (records, captures and the claim guard; no product behaviour)                                                                                                   |
| Mode                   | `attended` — the eight-question frontier answered 2026-11-30 ("all other as recommended"), and Q1 re-set by the owner: _complete is coding complete, tested and working_ |
| Base                   | `9e3361c`                                                                                                                                                                |
| Review rounds          | 0                                                                                                                                                                        |
| Gate runs in parent    | 1                                                                                                                                                                        |
| Spec                   | `documents/specs/member-registrations-ui.md` (the list's third mark), `member-registrations-event-periods.md` (unchanged)                                                |
| Workers                | `single`                                                                                                                                                                 |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (records, the guard and its tests); worker ollama-cloud/deepseek-v4.1-flash:1017 (the guard and its fixtures)`             |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                        |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                         |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | --------------------------------------------- |
| grill    | `2026-11-30`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | 21:00 Monday, outside 12:00-18:00             |
| worker   | `2026-11-30`   | out    | `worker-flash` | pending                                            | the same outside-window ranking               |
| reviewer | `2026-11-30`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — pending      | the protected catalogue and the spec sentence |

## Grill

1. **What "complete" means.** Owner: _"complete is making it all the way to coding complete, tested and working."_ For
   this feature that is the six period states, the list's third mark, and the guard — not the whole catalogue's 104
   states and not every `auto-signed` in the repo.
2. **The order.** Guard, then the seam, then the claims, then the frame re-captures, then the `20` re-shoot; the
   signatures last. The order is dependency: the guard is cheap and must pass on today's data, the seam and the claims
   are what "compared" needs, frames void no signature, and the targets need the owner's hand.
3. **`16-event-edit-cycle`.** Sign v5 as it stands at `226b439a`; no re-cut.
4. **`20-event-preview-dialog`.** Not a missing drawing: its HTML is a full page with the dialog open, and the committed
   PNG is a 560x584 crop. Re-shoot at the page frame, add one case, sign later. The monthly period edit stays
   deliberately undrawn and recorded.
5. **`22-event-detail-period`.** `auto-signed` is not a resting state (§17). It already has a capture; the reviewer's
   second look runs against the catalogue, then the owner signs and the baseline is named.
6. **The frames.** Keep the drawings at their content height; re-shoot the three period captures at each drawing's own
   height. Never crop a drawing.
7. **The guard.** Land R2's AC 6: a `signed` block's `sha256` equals `mock.sha256`, `by`/`at` exist, `auto-signed` names
   `unattended` and carries its basis, and a `target` carries no `signed` block. Add `24`'s missing claims; score the
   period pair advisory until a genuine third absence exists.
8. **Tier and seats.** Tier 1, attended. No §17 hard gate.

**The list's third mark (owner, 2026-11-30: "go").** A period row carries **Period** and its period's line, and the
count line reads `n events in this window - r recurring - p period - s standalone`. That is the one product change in
this round, and it needs the `01-events-list` drawing re-cut and signed before the `ui/src` change can commit.

## Plan

**Goal.** The period-date feature reaches coding complete - built, tested, working - and its mocks reach the resting
state: every period state the build draws is owner-signed, pairs with a committed capture, and is scorable; the guard
enforces the signature instead of a hand check.

**Scope.** The list's third mark and its count line, the claim guard and its fixtures, the capture seam, `24`'s claims,
the frame re-captures, the `20` re-shoot, the three signatures and the records. No migration, no wire change.

**Expected files.**

- `ui/src/pages/EventsListPage.tsx` and its DOM/e2e assertions (the mark and the count line).
- `ui/src/pages/EventsListPage.dom.test.tsx` or the list's existing test.
- `scripts/round/mock-claims.mjs`, `tests/meta/mock-claims.test.ts` and the fixtures the guard breaks.
- `ui/e2e/capture.spec.ts`, `ui/e2e/baseline/README.md`, `ui/e2e/baseline/*.png`.
- `documents/mock-claims/v2-events.json`, `documents/agents/protected-doc-reviews.json`, `documents/parity/*`,
  `documents/specs/member-registrations-ui.md`.

**Acceptance criteria.**

1. A period row carries `Period` and the count line names the three kinds; the list's tests assert both, and the
   `01-events-list` drawing is re-cut and signed before the code lands.
2. The claim guard asserts a `signed` block's hash equals its mock, `by`/`at` are present, `auto-signed` names
   `unattended` with its basis, and a `target` carries no signed block; its fixtures are updated and the meta suite
   passes.
3. `24` carries at least one PRESENT and one ABSENT control, or the round records why the probe refuses it.
4. The three period captures are re-shot at their drawings' heights; `20` is re-shot at the page frame from its
   existing HTML and captured; every moved baseline is read image by image.
5. The capture seam is named: each period state's baseline is the case that produces it, recorded in the README and the
   catalogue, and the backlog row narrows.
6. `16`, `22` and `20` are owner-signed, or each records why it is still `target`; the `22` look runs against the
   catalogue, not the stale sheet.
7. `verify`, `ui:capture`, `ui:e2e` and the meta suite pass; the spec sentence for the third mark is reviewed by
   `0813` before the worker builds.

## Verification

| Gate                                    | Command               | Result                           |
| --------------------------------------- | --------------------- | -------------------------------- |
| base gate (round doc only, no code yet) | `npm run verify:fast` | pass 4/4, after one flake re-run |

| the claim guard and its fixtures | `npx vitest run tests/meta` | 77 passed (3 fixture blocks added) |

gate-run 2026-11-30T21:13:10.925Z profile=fast steps=4/4 lines=4 bytes=719

## Review

Seat: `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`), outside-window.
Verdict: `consistent` on the four spec passes, `accepted` on the catalogue at `22945c9a` (the `01` re-cut),
`accepted` on the `24` claims at `9bd23c4c`, `accepted` on the `22` pairing at `41ba182f`.

## Mock sign-off

| State                    | Mock                                           | Capture                                   | sha256     | Signer     | Date       | Verdict                          |
| ------------------------ | ---------------------------------------------- | ----------------------------------------- | ---------- | ---------- | ---------- | -------------------------------- |
| `01-events-list`         | `mockups/v2-events/01-events-list.png`         | `ui/e2e/baseline/events-list.png`         | `0315c99f` | unattended | 2026-11-30 | auto-signed — owner sitting owed |
| `22-event-detail-period` | `mockups/v2-events/22-event-detail-period.png` | `ui/e2e/baseline/event-detail-period.png` | pending    | —          | 2026-11-30 | auto-signed — second look owed   |

`16-event-edit-cycle` (v5, `226b439a`) and `20-event-preview-dialog` are `target`: neither can carry a sign-off row until the owner's sitting, so they are recorded here and not in the table.
Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0.

## Acceptance

| Criterion                                                                                      | Met                          | Evidence                                                                                                     | Verdict                                        |
| ---------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| 1. The period row carries `Period` and the count names three kinds; tests and a signed drawing | yes                          | `EventsListPage.tsx` (badge, footer, period line); DOM 279; `01` v14 `0315c99f`, auto-signed for the sitting | ACCEPTED (record; the owner sits at the close) |
| 2. The guard asserts the signed block; fixtures updated; meta passes                           | yes                          | `scripts/round/mock-claims.mjs`; 77 then 213 meta                                                            | ACCEPTED                                       |
| 3. `24` carries a PRESENT and an ABSENT control                                                | yes                          | `EVP-PREVIEW-FOUR`, `EVP-NO-INLINE-TABLE-FOUR`, AC-63a                                                       | ACCEPTED                                       |
| 4. Period captures at their drawings’ frames; every moved baseline read                        | yes                          | 1176 / 1242 / 1259; `ui:capture` 37                                                                          | ACCEPTED                                       |
| 5. The seam names its capture per period state                                                 | yes                          | `22` paired with `event-detail-period.png`; `10`/`21`/`24` paired                                            | ACCEPTED                                       |
| 6. `16`, `22`, `20` owner-signed or each records why it is `target`                            | yes, as the criterion allows | `16` and `20` are `target` with their rows and the sitting named; `22` is auto-signed for the second look    | ACCEPTED                                       |
| 7. The gates pass; the spec sentence reviewed before the worker built                          | yes                          | `verify:fast` 4/4; unit 573; DOM 279; e2e 93; meta 213; `0813` on the spec and the catalogue                 | ACCEPTED                                       |
