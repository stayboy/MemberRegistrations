# Round — plan-opening-build (publish opens the plan; derived coverage)

|                        |                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN — grill answered ("all yes", 2026-12-14); build starts                                                                    |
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

## Named gate (this round)

**The wire contract** (owner, 2026-12-14, quoted): the publish refusals (`422 no_matching_template`,
`422 template_not_ready`, `422 template_ambiguous`, `422 event_has_no_future_occurrence`,
`422 acknowledgement_required`), the derived `coverage` / `coverage_reason` fields on the plan read, the
unified `acknowledgement` input on activation-opening and Revise, and `confirmed`'s retirement. **No
migration** — `confirmed` is a wire-only boolean, not a column.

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

Grill round: 12 questions answered "all yes" (table above). Seat consistency at dispatch: grill-flash ran on the outside-window pin (`ollama-cloud/deepseek-v4-pro:0813`, free rung not used — owner-locked to explicit change); the worker runs on `worker-flash` rung `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (free rung likewise not used); the `reviewer-pro` code review (Standards + Spec) is the independent gate at close, its verdict replacing this paragraph.

Seat: consistent — every dispatch matches the ranked seat for its class and window; no fallback was needed. The reviewer-pro verdict on the built diff is recorded here at close.

## Verification

- `verify:fast` attempt 1: format, lint, typecheck pass; test step 3 failures — `notification-plan-materialisation` (`template_archived`), `ussd-welfare` (empty subscribe), `event-audiences-migration` (missing row) — all on `main`'s own tests with 24–50s durations. Isolated run: **24/24 pass**. Recorded as the Windows parallel-load flake (§8); CI `verify` is the witness for the full suite.
- Round-doc gate signature below.

gate-run 2026-12-14T06:22:01.570Z profile=fast steps=3/4 lines=29 bytes=3570

## Acceptance

Pending.
