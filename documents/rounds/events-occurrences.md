# Round — events-occurrences

|                        |                                                                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                          |
| Tier                   | 1 - Plan (list behaviour, two spec files, one drawing re-cut)                                                                                                                 |
| Mode                   | `attended` — the seven-question frontier answered 2026-12-01 ("yes"), plus the owner's Q2/Q6 answers of 2026-12-01                                                            |
| Base                   | `840f2cf`                                                                                                                                                                     |
| Review rounds          | 1                                                                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                                                                             |
| Spec                   | `documents/specs/member-registrations-ui.md`, `member-registrations-events-offerings.md` (FR-2, AC-2)                                                                         |
| Workers                | `single`                                                                                                                                                                      |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (spec, records, the cut); worker ollama-cloud/deepseek-v4.1-flash:1017 (the list column, the next date, the dashes, the tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                             |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                              |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | ---------------------------------- |
| grill    | `2026-12-01`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | 08:44 Tuesday, outside 12:00-18:00 |
| worker   | `2026-12-01`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — done     | the same ranking                   |
| reviewer | `2026-12-01`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — consistent   | the two spec amendments            |

## Grill

1. **Q1** — the fifth row is a cancelled occurrence on an active parent, not a draft; it is cut as Status **Active**, `0 of 1 held · 1 cancelled`, Attendance `—`, and the drawing gains **no** draft row. The draft `—` rule is recorded as spec-covered, undrawn.
2. **Q2** — the cut repairs all four drifts in one pass: the Status vocabulary, the invented `All statuses` filter, row 1's `3 sessions` sub-line, and the two new cells.
3. **Q3** — the window moves to a current one, every non-draft row gets `Next <date>`, and exactly one row reads `None in 90 days`.
4. **Q4** — the code commits **now**, on the branch, with no push; the push waits for the signed v15.
5. **Q5** — the `01` re-cut lives **inside R2**, one signature settles `01` for both rounds; R2 merges the catalogue first, R1 the code second.
6. **Q6** — inside R2: review the auto-signed population excluding `01`, retire, prune, re-cut `01` to v15, then the skill sentence; `01`'s verdict is on v15.
7. **Q7** — R2 Tier 1, single, one reviewer pass over the catalogue and the skill sentence, each re-recorded.

## Plan

**Goal.** The events list says how far an event has got and when it next meets - for every kind of event, from the server's own summary.

**Scope.** `EventsListPage.tsx` (the column, the next date, the dashes), its DOM test, the two spec paragraphs, and the `01` re-cut. No wire change, no migration.

**Expected files.** `ui/src/pages/EventsListPage.tsx`, `ui/src/pages/EventsListPage.dom.test.tsx`, the two specs,
`mockups/v2-events/01-events-list.*` (R2), `documents/mock-claims/v2-events.json` (R2).

**Acceptance criteria.**

1. An **Occurrences in window** column reads `3 of 5 held`, `· 1 cancelled` only when non-zero, from `summary` alone; `event.occurrences` is never counted in the browser.
2. The `When` cell shows `Next <date>` from `summary.nextOccurrence` for every kind of event, or `None in 90 days`.
3. A `draft` or `archived` parent shows `—` in both cells, deliberately overriding the summary's figures.
4. The badge keeps the parent lifecycle; the derived held/upcoming/cancelled set lives in the column only.
5. Both specs agree (FR-2, AC-2, the UI paragraph), reviewed by `0813`.
6. `verify:fast`, the unit lane and the DOM lane pass.
7. `01` is re-cut to v15 in R2 and signed by the owner before the push; the drawing shows the column, the `Next` line on every non-draft row, and one `None in 90 days`.

## Verification

| Gate                                     | Command                                 | Result    |
| ---------------------------------------- | --------------------------------------- | --------- |
| base gate (spec only, before the worker) | `npm run verify:fast`                   | pass 4/4  |
| the code, unit and DOM lanes             | `npm --prefix ui run test` / `test:dom` | 573 / 284 |
| the code on the branch                   | `npm run verify:fast`                   | pass 4/4  |

gate-run 2026-12-01T07:15:33.205Z profile=fast steps=4/4 lines=4 bytes=720

## Review

Seat: `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`), outside-window.

Verdict: `rework` on the first pass (the sibling spec still put the derived set in the badge), then `consistent` after FR-2/AC-2 moved it to the column and the derivation was stated.

## Mock sign-off

| State            | Mock                                   | Capture                           | sha256                                        | Signer     | Date       | Verdict                           |
| ---------------- | -------------------------------------- | --------------------------------- | --------------------------------------------- | ---------- | ---------- | --------------------------------- |
| `01-events-list` | `mockups/v2-events/01-events-list.png` | `ui/e2e/baseline/events-list.png` | `0315c99f` (v14, to be replaced by v15 in R2) | unattended | 2026-11-30 | auto-signed — the owner signs v15 |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0. The draft `—` rule is spec-covered and undrawn.

## Acceptance

| Criterion | Met | Evidence | Verdict |
| --------- | --- | -------- | ------- |
