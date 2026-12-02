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

Seat: REWORK - `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813`, the owner's named override inside the window,
on the folded text (sha256 `caf087e3…`, 237,778 bytes). It confirmed the additive fold (N-15, the decisions, the new
requirements, the numbering, the gates and the record) and rejected the document as coherent, because the pre-reshape
prose was never updated.

The findings, tabled for the owner (not repaired - the stop rule below):

| #   | Where                      | What it still asserts                                                                                                                                                  |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Solution                   | one-channel records, four templates per plan, a body per kind plus `default`, slot patterns, an assigned template per channel                                          |
| 2   | Vocabulary                 | `Template` as one channel's media, `Slot pattern`, `Assignment` per channel, `Slot` resolved from a pattern                                                            |
| 3   | N-14 body                  | the backfill and its invented name; the `kind_bodies`/`default`/`body_key` chain; the slot-pattern CRUD; the authoring `PUT` and preview; the standard-pattern pointer |
| 4   | FR-3, FR-4                 | slot-pattern provenance and resolve-into-the-draft                                                                                                                     |
| 5   | FR-7, FR-9                 | the inbox-less rule keyed to a `ussd` assignment; "the one-assignment rule"                                                                                            |
| 6   | FR-16, FR-17               | preview per slot with `body_key`; publish freezing a content token and a pattern revision with the moved-instant acknowledgement                                       |
| 7   | FR-19, FR-22               | one authored body per channel; the flier per **plan** revision                                                                                                         |
| 8   | FR-31                      | still names the standard-pattern **pointer** in its first sentence                                                                                                     |
| 9   | FR-54, FR-55, FR-60, FR-62 | the full retired models, unmarked                                                                                                                                      |
| 10  | FR-58, FR-63               | "no template required"; "every other assignment unchanged"                                                                                                             |
| 11  | Appendix                   | claims FR-22 and FR-58 amended when the text was not, and omits FR-3/4/7/9/16/17/19/62/63 and the Solution/Vocabulary                                                  |
| 12  | P2                         | FR-13's render paragraph duplicated; `no_template` vs `inbox_skipped` in FR-7                                                                                          |

**Stop rule (Q3, accepted 2026-12-02).** One pass after the fold. It returned REWORK, so the round **parks here**: no
fifth self-repair, the findings above are the owner's to dispatch, and the P2s go to the backlog.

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

## Fold

The reshape is **folded into the source spec** `member-registrations-event-notifications.md` (policy-normalised
sha256 `caf087e31…`, 237,778 bytes). The standalone draft is deleted; its history is `dd1af34`.

- `### N-15` carries the model: one record, content by kind and content channel, scope selects and the window makes
  current, the audience intersects, the schedule, materialisation on an explicit publish, the named pick, the status
  page, archiving, the inbox rule, the data and the API.
- `## Decisions (2026-12-02)` records Q1-Q14 and R1-R5 with their consequences.
- `FR-64`-`FR-85`, `AC-79`-`AC-91` and `EC-27`-`EC-36` are the new requirements; no `FR-R`/`AC-R`/`EC-R`
  identifier survives.
- The affected N-sections, FR-12/13/22/31/33/39/49/54/55/56/57/58/60 and the superseded criteria are **amended or
  marked in place**, and `## Appendix: what the reshape changed` is the disposition proof.
- The old schema fence is replaced by the shape the text now requires (the migration round owns exact DDL).
- The queued 2026-12-02 correction is **withdrawn** in the changelog, the build plan carries its supersession banner,
  and the landed plan-scoped table's drop is stated as an AGENTS §5 exception.

## Verification

The round's parent gate run, recorded by `scripts/verify.mjs`:

gate-run 2026-12-02T13:20:49.073Z profile=fast steps=4/4 lines=4 bytes=703

- [ ] the fold leaves no `FR-R`/`AC-R`/`EC-R` identifier
- [ ] every source item is dispositioned exactly once in the appendix
- [ ] the merged spec passes `prettier --check`
- [ ] the reviewer pass returns ACCEPT (or the round parks with the findings tabled)
- [ ] the source spec's status line names every pass, its reviewer and the reviewed revision

## Acceptance

**PARKED.** The fold is complete in shape but not coherent, and the `0813` pass returned REWORK. The spec carries a
"NOT APPROVED - fold in progress" banner and a corrected status line; its Solution, Vocabulary, N-14 body and thirteen
FRs still assert the retired model. The round does not accept, and no code may build against the text.

What the next round inherits: the twelve findings above, the fold's committed ancestry (`dd1af34`), and a working
tree that must be finished or reverted before the spec is treated as a source of truth.
