# Round: the template-first reshape - fold, record and review

| Field                  | Value                                                                                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | `OPEN`                                                                                                                                 |
| Tier                   | 2 - the reshape changes a behaviour, a landed wire contract and the notification schema                                                |
| Base                   | `a9edc6b`                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (the fold target)                                                        |
| Workers                | `single`                                                                                                                               |
| Implementer            | parent cline-pass/deepseek-v4.1-flash-1017 (spec fold, records and the fold script)                                                    |
| Verbs this round needs | `commit` (granted 2026-12-02, "all yes" to Q4); `push`, `pr`, `merge` not granted                                                      |
| git-seat-budget        | `6` - two commit briefs (A, B) plus up to two gate-driven retries each; a gate failure is not the one permitted shell-permission retry |
| Review rounds          | 1 - the confirmation pass on the folded text (owner override to `0813`)                                                                |
| Gate runs in parent    | `format:check`, `lint`, `typecheck`, `test` (`verify:fast`); no code this round, so no `smoke`                                         |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                                |
| -------- | -------------- | ------ | -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| grill    | `2026-12-02`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` - answered | in-window first candidate; loaded `grill-me`                                         |
| reviewer | `2026-12-02`   | in     | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` - pending               | **owner override**: "do reviewer pass with '0813' model" beats the in-window ranking |

## Writes

| #   | Actor                 | Verb     | Outcome and basis                                                                                                                    |
| --- | --------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `git-executor` rung 2 | `commit` | A, first attempt: format gate refused it (an untracked commit-B file was unformatted)                                                |
| 2   | `git-executor` rung 2 | `commit` | A: landed `4886b37` on the retry                                                                                                     |
| 3   | `git-executor` rung 2 | `commit` | B, first attempt: `check-round` refused the round doc's shape                                                                        |
| 4   | `git-executor` rung 2 | `commit` | B, second attempt: shell-permission-denied twice; the verb returns to the parent                                                     |
| 5   | parent                | `commit` | B: both rungs unavailable (rung 1 `model-unavailable`, rung 2 `shell-permission-denied`); §9 allows a parent row carrying its reason |

Rung 1 is `opencode/beam-free`; every switch to rung 2 records `model-unavailable` as its `fallbackReason`.

## Grill

Grill seat: `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (in-window) - skill: grill-me

The owner asked "`grill-me` on next step" after four reviewer REWORK passes. All eight recommendations were accepted
("all yes") on 2026-12-02.

1. **Is the delta the right shape to approve?** - **No: fold it into the source spec** first (renumber the delta's
   `FR-R`/`AC-R`/`EC-R` into the source's numbering, keep `Q1-Q14 / R1-R5` as a decisions section and the three-way
   table as an appendix). Cost: one ~85k diff into 230k and a review of ~250k instead of 82k; benefit: one contract,
   one numbering, and the identifier-collision finding class disappears.
2. **One more reviewer pass?** - **Yes, one**, on the folded text, briefed as a confirmation over the fold diff, the
   appendix and the renumbering map; record the verdict, the reviewer and the reviewed revision in the merged spec's
   status line **and** in this round doc. Cost: it can still return REWORK and slip a day.
3. **A stop rule?** - **Yes, for this round**: one pass after the fold; a REWORK parks for the owner with the findings
   tabled, P2s to the backlog, no sixth self-repair; the durable version is offered as a `lessons.md` entry, not an
   `AGENTS.md` edit inside this round. Cost: no durable rule yet.
4. **What is this round, on which branch, with which verbs?** - **Two commits on `feat/notifications-mocks`** (A: the
   mocks corrections, the two §10a governance edits and the nav amendment; B: the draft as an unapproved input so the
   fold has an ancestor), then land and cut `feat/notifications-templates-reshape`. Cost: the mocks branch lands
   carrying an unapproved draft. **Deviation:** `push`/`pr`/`merge` are not granted, so the fold runs on
   `feat/notifications-mocks` and the branch split waits for those verbs.
5. **Stale build plan?** - **A two-line banner now**, full rewrite when R1/R2 is planned against `0037`/`0038`.
6. **Mocks before or after approval?** - **After approval**; **R3b in parallel** (it touches none of the reshape's
   routes and needs no mock); the catalogue stays untouched because the nine stale states are `target`, not `signed`.
7. **Which hard gates?** - **R3b on its migration gate now**; the reshape's first round names **G1 and G2** by round
   and by name; **G3** with the flier round; **G4** is spent.
8. **Two loose ends?** - **Yes**: withdraw the queued template-model correction in writing, and state once that the
   `default`/`body_key` rows live only inside the dropped plan-scoped table.

## Deviations

- Tier 2 parent-authored: the round writes only specs, records and one fold script; no worker is dispatched
  and no code is written.
- The fold runs on `feat/notifications-mocks` rather than a fresh branch, because `push`, `pr` and `merge` are
  not granted in this round; the branch split in Q4 waits for those verbs.

## Review

Seat: pending - the owner-overridden `0813` confirmation pass on the folded text has not run yet; this line
records that no implementer claim has been verified, not a verdict.

## Plan

1. **Fold** the reshape into `member-registrations-event-notifications.md`: the template-first model replaces the
   affected N-sections; the superseded FRs and ACs are amended in place; the new rules take the next free numbers
   (`FR-64…`, `AC-79…`, `EC-27…`); `Q1-Q14 / R1-R5` becomes `## Decisions (2026-12-02)`; the three-way table becomes
   an appendix; the status line and changelog record every review pass.
2. **Withdraw** the queued template-model correction (FR-54 MUST->MAY, FR-13's null `kind_bodies`, N-12's `default`
   sentence) in the source's own record, and state the `default`/`body_key` data position in the migration section.
3. **Banner** the build plan as superseded on approval.
4. **One confirmation pass** with the owner's `0813` override, on the folded text.
5. **No code.** The implementation rounds follow approval, and each names its own gates.

## Verification

The round's parent gate run, recorded by `scripts/verify.mjs`:

gate-run 2026-12-02T13:20:49.073Z profile=fast steps=4/4 lines=4 bytes=703

- [ ] the fold leaves no `FR-R`/`AC-R`/`EC-R` identifier
- [ ] every source item is dispositioned exactly once in the appendix
- [ ] the merged spec passes `prettier --check`
- [ ] the reviewer pass returns ACCEPT (or the round parks with the findings tabled)
- [ ] the source spec's status line names every pass, its reviewer and the reviewed revision

## Acceptance

Pending.
