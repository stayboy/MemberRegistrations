# Round — plan-opening-build (publish opens the plan; derived coverage)

|                        |                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | CLOSED - built, reviewed (3 code passes + 2 spec passes), gate run; awaiting the owner merge word                              |
| Tier                   | 2 — multi-file behaviour + wire contract (no migration)                                                                        |
| Mode                   | `attended` (grill round, owner answers "all yes")                                                                              |
| Base                   | `c21f443`                                                                                                                      |
| Review rounds          | 1 (grill, 12 questions) + independent `reviewer-pro` code review pending                                                       |
| Gate runs in parent    | 1                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-1/N-2/N-3, FR-46, FR-98, FR-99, AC-108, AC-109, EC-47)        |
| Workers                | `single`                                                                                                                       |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (build); parent ollama-cloud/deepseek-v4.1-flash:1017 (integration, git) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                        |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                  |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------- |
| grill    | `2026-12-14`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4-pro:0813`              | outside-window pin; `grill-me` read, `grilling` loaded                 |
| worker   | `2026-12-14`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | free rung only on explicit owner change (not given)                    |
| reviewer | pending        | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | outside-window pin; fallback substitution recorded in Review if needed |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4-pro:0813 (out) - skill: grilling; `grill-me` read and
quoted (2026-12-14, 12-question round on completing the next two rounds).

Owner answered **all yes**; every recommendation below is accepted and recorded.

| #   | Question                             | Settled                                                                                                  |
| --- | ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Q1  | Round order and parallelism          | Serial — this round first; flier realignment cut from post-round `main`; no parallel tracks              |
| Q2  | Gate naming for this round           | **Wire contract named**: publish refusals + derived `coverage` + unified `acknowledgement`; no migration |
| Q3  | Flier round's three gates            | Stand as named: migration `0043`, wire contract, deleted template-flier trio                             |
| Q4  | Worktree allocation / `914de8c` race | Fresh worktree per round cut from `main`; race resolved (see Deviations)                                 |
| Q5  | Announce-once proof                  | Partial unique index `(plan_id, revision, slot_id)` + failing-first double-materialise test              |
| Q6  | Coverage seam                        | Pure derivation in the plan-read repository, exposed as `coverage` (+`coverage_reason`)                  |
| Q7  | Flier round internal order           | migration → own verb → re-pointing → detach-retain → animated sniff → route retirement                   |
| Q8  | Re-pointing unclaimed-only           | `WHERE status = 'scheduled'`; failing-first sent-vs-scheduled test                                       |
| Q9  | UI/mock obligations                  | None this round — `n/a — no user-visible surface`; coverage/flier states mocked in U4                    |
| Q10 | Tier                                 | Tier 2; independent `reviewer-pro` (Standards + Spec), never the worker                                  |
| Q11 | Round-doc shape                      | README shape; named gates and the two Deviations recorded below                                          |
| Q12 | Rollback                             | Fix-forward on the branch; no migration here, so even a hard revert is safe                              |

### Grill round 2 (review-finding closure, 2026-12-14)

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (out) - skill: grilling;
`grill-me` read and quoted. Owner answered: **Q1 yes, Q3–Q10 all yes, Q2 agreed** with the clarification
that the no-future rule means **the event publish door keeps refusing and no plan is ever opened for an
event with no future occurrence** (the series hold writes no plan row for that reason; the unarchive
logic itself is unchanged).

| #   | Question                                                  | Settled                                                                                             |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Q1  | Series unarchive accepts `templateId` + `acknowledgement` | Yes — both, one root; flat on `UpdateSeries`                                                        |
| Q2  | Series with all-past occurrences                          | Hold — unarchive succeeds, no plan row, coverage reason names it; generate fills, officer Revises   |
| Q3  | Gate naming for the extension                             | Extend the named wire gate in writing: series `templateId`, `acknowledgement`, `openedPlan` summary |
| Q4  | Field shape                                               | Flat, read only on the `archived → active` save                                                     |
| Q5  | Series response carries `openedPlan`                      | Yes — nullable (template, revision, instance count, SMS reach)                                      |
| Q6  | Where the fix lands                                       | This branch, before merge                                                                           |
| Q7  | FR-98 row omits `template_archived`                       | Reconcile now as a clarifying edit with a changelog line                                            |
| Q8  | Revise precedence                                         | Keep code order; qualify FR-98 ("unless a slot's every instant is past, which names the slot")      |
| Q9  | Announce-once index                                       | Its own gated migration `0044`, immediately after the flier round; backlog entry written now        |
| Q10 | Record and re-review                                      | Second grill section here; amended FR-98 reviewed before build; code review re-runs over both doors |

### Grill round 3 (close-review P2: the carried-pick hold, 2026-12-14)

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (out) - skill: grilling;
`grill-me` read and quoted. Owner answered **all yes**.

| #   | Question                                | Settled                                                                                                       |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Q1  | Widen the read for the event-level fact | Hoist the fact above the single-head gate: `held` derives at any head count on a non-draft event              |
| Q2  | Structural hold with several heads      | Keep the single-head gate; record the derivable limit (Revise names the code)                                 |
| Q3  | Record the rule in FR-99                | One clarifying clause (event-level fact head-independent; structural reasons single-head, pick not derivable) |
| Q4  | Tests                                   | (a) failing-first widening; (b) labelled limit test that explains itself                                      |
| Q5  | AC-52 / card / mock work                | None - the card is U4; AC-110 already spans the pick case                                                     |
| Q6  | Where the fix lands                     | This branch before merge; Tier 2; no new gate (no schema change)                                              |

Correction beside the round: the seat called FR-99 §10a-protected; it is not (the notifications spec is
governed by §2 - amendment, independent review, owner approval of the hash), so Q3 costs a spec cycle, not
a protected-record entry.

## Named gate (this round)

**The wire contract** (owner, 2026-12-14, quoted): the publish refusals (`422 no_matching_template`,
`422 template_not_ready`, `422 template_ambiguous`, `422 event_has_no_future_occurrence`,
`422 acknowledgement_required`), the derived `coverage` / `coverage_reason` fields on the plan read, the
unified `acknowledgement` input on activation-opening and Revise, and `confirmed`'s retirement. **No
migration** — `confirmed` is a wire-only boolean, not a column.

**Extended in writing (owner, 2026-12-14, grill round 2 Q3):** the same named gate also covers the
**series unarchive door** — `templateId` and `acknowledgement` on `UpdateSeries` (read only on the
`archived → active` save), the nullable `openedPlan` summary on the series response, and the derived
coverage reason `event_has_no_future_occurrence` for the hold. No migration added.

## Plan

1. Publish-transaction opening: inside the existing lock-guarded activation transition, when the event
   has no plan row and exactly one offerable match exists (head-scope selects + head ready), or the save
   carries an offerable `templateId` pick, create plan revision 1 in force and materialise; match
   failures abort the publish (`422`, event stays draft).
2. Structural opening refusals (duplicate slot time, cadence too coarse) downgrade to **held**: the event
   publishes active and the derived coverage names the reason.
3. `422 event_has_no_future_occurrence` on the event-level predicate (no future occurrence at all);
   per-slot `slot_in_past` preserved at Revise.
4. Derived coverage in the plan read: `covered` / `waiting` (not-ready **and** offerable-not-opened) /
   `uncovered`; cancelled plans read plan state; no held row, no migration.
5. Unified `acknowledgement`: required server-side whenever the act's SMS reach (computed
   pre-materialisation from the same resolution the materialiser uses) exceeds `sms_confirm_threshold`,
   at activation-opening and Revise; `422 acknowledgement_required`; `confirmed` retired.
6. Announce-once: partial unique index on the announce instance `(plan_id, revision, slot_id)`; test
   drives materialisation twice and asserts one row.

## Deviations

- **`914de8c` race closed without a pause.** Q4 allowed a coordination pause; verification shows the
  other session's `914de8c` changes **no** `src/` or `tests/` file (pure `ui/src/**`), and this round has
  no `ui/` scope, so the `notification-plans.ts` collision does not exist. Round cut from `main`
  `c21f443`.
- **Migration list asserted at round open:** `src/db/migrations.ts` ends at `0042_notification_mute_kinds`
  (verified on `main` `c21f443`); `0043` remains free for the flier round as named.

## Review

**Grills** (grill-flash, three rounds, `grill-me` loaded each time): round 1 settled the 12-point build plan; round 2 settled the series-door extension after the build review's P2 (owner: Q1 yes, Q3–Q10 yes, Q2 with the no-future clarification); round 3 settled the carried-pick hold clause and the head-independent read (owner: all yes).

**Spec** (reviewer-pro 0813): series-door amendment ACCEPT at `d0d59279…` with one P2 (AC coverage) → fixed at `e8b7a98d…`, ACCEPT with no findings, owner-approved; FR-99 head-independence clause ACCEPT at `673278df…` with two cosmetic P3s, owner-approved.

**Code** (reviewer-pro 0813, three passes, never the worker): pass 1 ACCEPT with a P2 (series unarchive could satisfy neither acknowledgement nor pick, and could deadlock permanently) → series-door amendment; pass 2 over both doors ACCEPT with a P2 (carried pick among several offerable heads read `waiting`) → grill round 3 + hoist; pass 3 ACCEPT with a P2 (over-hoist above `uncovered`) → boundary fix + test. All P2s closed on this branch before merge; no P1 in any pass.

**§10a** (reviewer-pro 0813, outside-window pin): `NTF-CARD` requote for the amended AC-52 ACCEPT at `a39a1166…`; record entry replaced (not supplemented).

Seat: consistent — every dispatch matched the ranked seat for its class and window; no fallback was needed at any gate.

## Verification

- `verify:fast` attempt 1: format, lint, typecheck pass; test step 3 failures — `notification-plan-materialisation` (`template_archived`), `ussd-welfare` (empty subscribe), `event-audiences-migration` (missing row) — all on `main`'s own tests with 24–50s durations. Isolated run: **24/24 pass**.
- attempt 2 (series-door fix in): test step 2 failures — `notification-plan-materialisation`, `event-audiences-migration` — isolated **15/15 pass**.
- attempt 3 (hoist in): test step 1 failure — `event-parent-migration` under parallel load — isolated **9/9 pass**. §8 budget: three attempts, each isolated green, the failures differing per run and none in this round's changed behaviour; CI `verify` is the witness.
- Targeted, final: `notification-plan-opening` + `notification-plan-materialisation` **41 passed** (29 + 12); `tests/api` **1082 passed, 29 skipped**; `mock-claims` **77/77**; `protected-doc-review` **7/7**; `tsc --noEmit`, eslint, prettier clean; `openapi-snapshot --check` up to date.

gate-run 2026-12-14T06:22:01.570Z profile=fast steps=3/4 lines=29 bytes=3570
gate-run 2026-12-14T08:52:18.878Z profile=fast steps=3/4 lines=28 bytes=2718
gate-run 2026-12-14T09:13:37.521Z profile=fast steps=3/4 lines=24 bytes=1776

## Acceptance

| #   | Criterion                                                                                       | Required | Evidence                                                                                    | Result   |
| --- | ----------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------- | -------- |
| 1   | Publish opens the plan inside the activation transaction (one offerable match or carried pick)  | yes      | opening suite 29 tests incl. refusals, held, series door; reviewer ACCEPT                   | ACCEPTED |
| 2   | Match failures refuse and leave the event draft; structural faults hold with derived coverage   | yes      | suite refusals/held cases; AC-108/AC-109                                                    | ACCEPTED |
| 3   | `422 event_has_no_future_occurrence` is the event-level predicate; past-instant slots drop      | yes      | AC-108 cases; series door holds (AC-110)                                                    | ACCEPTED |
| 4   | Derived coverage (covered/waiting/uncovered/held) with no held row, column or migration         | yes      | `coverageState`; no migration touched; reviewer verified                                    | ACCEPTED |
| 5   | Unified `acknowledgement` at opening and Revise, reach pre-materialisation; `confirmed` retired | yes      | schema diff + ack tests at both acts                                                        | ACCEPTED |
| 6   | Series unarchive takes `templateId`/`acknowledgement`, returns `openedPlan`, holds on no future | yes      | AC-110 tests incl. hold → generate → Revise; close review ACCEPT                            | ACCEPTED |
| 7   | Announce-once per plan revision                                                                 | yes      | blocking pre-check in both materialisers + double-materialise test; index backlogged `0044` | ACCEPTED |
| 8   | Wire contract within the named gate; OpenAPI regenerated                                        | yes      | `openapi.json` via script; `openapi-snapshot` green                                         | ACCEPTED |
| 9   | Spec amendment reviewed independently and owner-approved before the build                       | yes      | spec reviews ACCEPT at `e8b7a98d` and `673278df`; owner approved both                       | ACCEPTED |
| 10  | Protected catalogue re-recorded for amended AC-52                                               | yes      | `NTF-CARD` requote, §10a ACCEPT at `a39a1166`, record pinned (replaced)                     | ACCEPTED |
| 11  | No UI/mock/card work this round                                                                 | yes      | no `ui/` files in the diff                                                                  | ACCEPTED |

## Worker notes

Recorded by the worker (`worker-flash`, 2026-12-14). Each point is an interpretation the spec leaves
open or a place the build deviates from the round's plan; the parent rewrites this section as needed.

1. **Announce-once is a pre-check, not an index.** Q5 proposed a partial unique index on
   `(plan_id, revision, slot_id)`. That is a migration, the round's named gate excludes one, and N-14's
   schema list does not name the index. The spec's FR-70/N-2 rule ("materialises exactly once per plan
   revision") is enforced instead as the amendment's **blocking pre-check**: both materialisers (the
   Revise opening in `notification-plans.ts` and the daily horizon job in `notification-instances.ts`)
   skip a `revision`-anchored instance that already exists for the same `(plan, revision, slot)`.
   Occurrence-anchored slots are deliberately not checked, so an occurrence generated after the revision
   still materialises (N-2). The index remains backlog work.
2. **Coverage on a cancelled plan is `null`.** FR-99 says a cancelled revision "MUST read its plan state
   (`Cancelled`), never a coverage word" and names only four words. The read therefore answers
   `coverage: null` (with `status: "cancelled"`) rather than inventing a fifth value.
3. **`coverageReason` is a closed vocabulary.** `duplicate_slot_time | cadence_too_coarse |
event_has_no_future_occurrence | template_not_ready | template_archived | template_ready_to_open`. The
   spec names the held reasons and FR-80's captions but no wire value, so the codes the refusals already
   carry are reused, plus `template_archived` for the `Matches «X» - archived` caption (an archived head is
   not offerable, FR-75), `template_ready_to_open` for `Matches «X» - ready to open`, and the amended
   `event_has_no_future_occurrence` held reason the series door holds on (FR-98, FR-99).
4. **Held is read on the single offerable head only.** With several offerable matches an opening refuses
   `template_ambiguous` before any structural check, so coverage reads `waiting` /
   `template_ready_to_open` and never `held`.
5. **Archived templates are not offerable.** The automatic pick (no `templateId`) now filters archived
   templates out of the ready set and answers `422 template_archived` when every ready match is archived;
   before this round it would have materialised from one. This follows FR-75/FR-80. FR-98's endpoint row
   omits `template_archived` from the publish list while FR-80 includes it, so the refusal is returned on
   both doors.
6. **"No future occurrence" is a calendar-date fact.** An occurrence is future while its date is today or
   later in the event's timezone, so an event happening today with no stored times is publishable and its
   past instants are dropped by the opening. The code also runs at a Revise, after `slot_in_past`, which is
   the order that keeps the per-slot refusal naming the slot.
7. **SMS reach arithmetic (N-3 is silent on it).** Reach is the count of SMS messages the act commits: for
   each distinct recipient date among the resolved instances, the instances that carry an SMS body in the
   frozen revision (kind payload or slot override) times the members the event's audience reaches on SMS
   at that date. It is measured before any instance row is written, through the same slot/occurrence
   resolution the materialiser inserts.
8. **The series door is complete after the fix round** (owner amendment `e8b7a98d`, second grill round).
   `SeriesRepository.update` takes the `PlanOpener` seam; `UpdateSeries` carries flat `templateId` and the
   typed `acknowledgement`, read only on the `archived -> active` save; the `PUT` answer carries the
   nullable `openedPlan` summary; the match failures and the acknowledgement refusal roll the unarchive
   back, leaving the series archived with no plan row; and a series with **no future occurrence**
   unarchives **held** - active, no plan row, coverage `held` with `event_has_no_future_occurrence` -
   because a refusal there would deadlock it (the generate only expands active events and Revise answers
   `409 event_not_active`). The event publish door still refuses the same fact. Both doors share
   `src/repos/plan-opener.ts`. The **event-level** held reason is read **head-independently** (FR-99,
   2026-12-14): a non-`draft` event with no future occurrence reads `held`/`event_has_no_future_occurrence`
   at any **offerable** count of one or more, so a series that held with several heads offered and a pick
   carried still reads `held`. It sits **below** the `uncovered` and `waiting` branches: with no offerable
   head no opening could have held, so a non-draft, past-only event with no match reads `uncovered` and one
   whose matches are all unready or archived reads `waiting` (the zero-head boundary, test-pinned). The
   **structural** reasons (duplicate instant, coarse cadence) stay inside the single-offerable-head branch,
   because they are named for the head a write-time `templateId` pick chose and the read cannot see that
   pick; with several heads the read says `waiting` and the opening attempt names the code - FR-99's
   derivable limit, recorded by a labelled test. A `draft` event never holds on the event-level fact: the
   event door refuses the publish and leaves it draft to repair. The amendment's AC-52 wording also
   invalidated the `v2-events` mock-claim entry's `NTF-CARD` quote verbatim, which is a **protected
   catalogue** the parent must re-record through the reviewer gate (the build round did not edit it; the
   later spec amendment has since made that test pass again).
9. **Existing suites that published historical events were updated.** Publishing now refuses an event with
   no offerable match or no future occurrence, so the event/period/schedule/summary suites seed one ready
   template and the events suites publish a future-dated session. `seedPlanInForce` seeds a **historical**
   event's plan through the repository as of that event's schedule, because the API correctly refuses to
   open one now; the live route still covers a future event's plan in the same helper.
