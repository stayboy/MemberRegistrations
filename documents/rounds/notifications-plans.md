# Round — notifications-plans

|                        |                                                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                                                |
| Tier                   | 2                                                                                                                                                                                                                   |
| Mode                   | `attended` (grills); build mode decided at the go sentence                                                                                                                                                          |
| Base                   | `e64c1b8`                                                                                                                                                                                                           |
| Review rounds          | 2                                                                                                                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-12, FR-18, FR-46, FR-49, FR-51, FR-97, AC-52, AC-92, AC-104, AC-106), `documents/specs/member-registrations-ui.md` (Relationships position, AC-12) |
| Workers                | `single`                                                                                                                                                                                                            |
| Implementer            | `worker opencode/deepseek-v4.1-flash-free (L1 contract leg, then landing + plan page + card legs, tests and captures)`                                                                                              |
| Verbs this round needs | `branch, commit, push, pr, merge` (confirm at go sentence, naming the wire gates)                                                                                                                                   |

Plans landing (`#/notifications/plans`, still a router placeholder) + the event plan page
(`#/events/:id/notifications`, no route or component yet) + the AC-52 event-detail card.
The prior `61`/`28` drawings are signed and this round re-cuts both; `55` plan-cancel is signed;
`44-plan-not-revised` and `49-suppression-dialog` are `target`. Building the plan page closes the
Deliveries grid's interim event-cell link (event detail until the plan page lands — recorded
deviation in `notifications-deliveries-drawer`).

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                                              | Basis                                                                                                           |
| ------------ | -------------- | ------ | -------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| grill-flash  | `2026-12-12`   | out    | `grill-flash`  | sequencing grill (Saturday)                                                   | single rung after #317 collapse; skill `grill-me` loaded by the seat first                                      |
| grill-flash  | `2026-12-12`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered Grill round 2     | outside-window rung; skill `grill-me` loaded by the seat first                                                  |
| reviewer-pro | `2026-12-12`   | out    | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — spec review + confirmation | fallback window seat (0813 weekly-limit exhausted; §10a basis recorded)                                         |
| worker-flash | 6-12-14        | out    | worker-flash   | ollama-cloud/minimax-m3.1-flash — dispatched (Leg 1)                          | owner override: ollama-cloud probed available today (minimax probe-ok) over the mapped opencode-free first rung |

Worker, reviewer and git-executor picks are recorded at dispatch (header Implementer row, Review, Git writes).

## Sequencing grill (owner: all yes, 2026-12-12)

1. Next build round = Plans (landing + plan page status), not Reasons/Message search/block-notice row.
2. Re-grill the two-screen scope (Grill round 2 below), not the parked 19-question draft or landing-only.
3. AC-52 card folds into this round; backlog row added today so it stays owned if the round slips.
4. Exactly one wire gate pre-authorised by name in the go sentence: Cancel reason (FR-18 conformance).
   Landing counts client-derived from one fetch; per-channel counts from the preview read.
5. Signature sitting batches USSD 19 + `61` re-cut + `44` + re-cut `28`; `49` and the 25 auto-signed wait.
6. Governance follows features: parity ledger after Plans + Reasons; package machinery demand-driven.
7. Small chores stay in their own PRs, not this round.
8. Milestone "done" = placeholders gone (Defaults stays a hand-off) + AC-52; composer/change-notices are
   the named follow-on and the build-plan sentence is amended accordingly.
9. Order after Plans: Reasons → parity ledger → Message search → block-notice row → composer +
   plan-scoped notice follow-on.
10. Explicit stays-deferred list recorded at close, each with its revisit trigger.
11. Attended grill; build mode decided at the go sentence.
12. Realistic declared budget; two legs (contract → UI), serial.

Verified corrections carried in: two different “44”s (USSD console vs plan-not-revised); block-notice
backlog row is 198 (the deliveries round doc's “197” is stale by one); AC-52 card unbuilt and was
unbacklogged; preview read already serves per-channel counts off `headRevision`; Cancel wire today
parses no body (FR-18 conformance is the gate, not new behaviour).

## Grill round 2 — two-screen scope (owner: all yes, 2026-12-12)

Seat: `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, skill `grill-me` loaded first.
Settled:

1. Landing row identity: Event cell links the plan page; menu carries Open event only (P-1); FR-97/AC-106
   amended; `61` re-cut.
2. Landing counts/meta: search-scoped client derivation over the fetched rows; distinct empty states;
   MessageBar + retry on failure.
3. No pagination this round; per-row audience N+1 accepted with a backlog ceiling row.
4. Per-channel counts via a new optional preview `revision` param — a second named gate for the go sentence.
5. Plan-page data: five client reads behind one hook (plan, event parent windowed ±90d around the next
   instance, suppressions, template detail, preview); no plan-read extension.
6. Cancelled plan: nothing-in-force layout on the same shell (Revise legal, cancelled chip/reason line,
   History carries the cancel); `44` re-cut into three not-revised sub-states (one ready / none ready /
   several ready→picker) + cancelled covered by the same shell.
7. Revise: one confirmation (picker only when several ready matches; counts restated; typed SMS count
   only above `sms_confirm_threshold`, `confirmed` sent only then).
8. FR-46 acknowledgement joins the named gates (refusal + stored + plan-read field + dialog step).
9. Instances: no pagination, in-force revision only, cancelled rows kept with reason, retry verb only
   where buildable this round (else not drawn), AC-34 deferred-start warning from the two instants.
10. Silent-date line from instances alone, no verb (composer deferred); AC-104 partial recorded.
11. No tab strip: Instances as a section; deferrals in catalogue note + this doc, never on the page.
    Sitting signs USSD 19 + re-cut `61` + re-cut `28` + re-cut `44` sub-states; `49` stays target.
12. No Deliveries filtered link this round (arrives with the deferred tab + `eventId` filter).
13. AC-92 intact (not amended down); Acceptance marks it not met — partial; deferrals in changelog note
    - backlog.
14. AC-52 card: presentational feature fed by plan + suppressions reads; suppression line by
    channel/kind (joined max two then `+N`, no line when none); `Plan unavailable` failure state.
15. Captures unconditional per built state (landing, plan page in-force, `44` sub-states, card states
    `02`/`13`, the `44d` cancelled state and the `55` dialog); parity verdicts carry signing state.
16. Tier 2, single worker, two legs, two reviewer passes, budget declared in Git writes.

## Plan

- **Leg 1 (contract):** Cancel conformance (required `{reason}` → `422 reason_required`, stored on the
  stamp, queued notices cancelled and named in the additive response); preview `revision` param;
  FR-46 (`422 acknowledgement_required` when a `starts` would defer, acknowledgement stored and returned
  on the plan read). Schema/OpenAPI regen; API tests. Committed before UI code.
- **Leg 2 (UI):** Plans landing (P-2 bar, client-derived counts/meta, Event identity link, Open event
  menu); plan page status shell (Not revised/In force/Cancelled-on-one-shell, rail, Instances section,
  History, Revise confirmation, in-force Revise on the newer-ready line (schedule-detected; exclusive with Re-freeze), Cancel confirmation, Re-freeze, silent-date line); AC-52 card on the
  event detail; Deliveries event-cell flip to the plan page; captures (`61`, `28`, `44` sub-states,
  `02`/`13` card states).
- **Go sentence (owner, 2026-12-14):** unattended build with three named wire gates — Cancel reason
  conformance (FR-18), preview `revision` param, FR-46 acknowledgement. Leg 1 dispatched on
  `ollama-cloud/minimax-m3.1-flash` (owner override after a successful availability probe; mapped
  first rung is `opencode/deepseek-v4.1-flash-free`).
- **Mocks before code:** `61` re-cut (row identity), `44` re-cut (three sub-states + cancelled coverage) and `28` re-cut (deferred
  surfaces removed), batched signature sitting with USSD 19; protected catalogue pass before Leg 1.

## Acceptance

(Met/Verdict are filled at close with `ACCEPTED`/`REWORK`/`PARKED` and evidence, per `documents/rounds/README.md`.)

| Criterion                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Met     | Evidence | Verdict |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------- | ------- |
| 1. The Plans landing lists one row per active event with search-scoped client-derived chip counts/meta, Event identity linking the plan page, Open event only in the menu, no New plan verb; empty states read **No event matches** / **No active events** and a failed read shows a MessageBar with retry and no counts (AC-106)                                                                                                                                 | pending | —        | pending |
| 2. The plan page renders Not revised (three captions, counts for the revision Revise would freeze, Revise confirmation incl. picker and typed SMS count), In force (plan line, Instances, History, Re-freeze, in-force Revise only when the newer ready revision changes the plan's schedule (confirmation restates template/counts and adds rematerialised future instances), Cancel with required reason naming queued notices) and Cancelled on the same shell | pending | —        | pending |
| 3. A `starts` that would defer cannot be frozen silently: the acknowledgement refusal fires and the stored acknowledgement reads back on the plan read                                                                                                                                                                                                                                                                                                            | pending | —        | pending |
| 4. The AC-52 card shows plan status/template/next send/suppression line and links only to the plan page; a failed plan **or suppressions** read reads `Plan unavailable`, never as no plan                                                                                                                                                                                                                                                                        | pending | —        | pending |
| 5. The Deliveries event cell links the plan page (interim closed)                                                                                                                                                                                                                                                                                                                                                                                                 | pending | —        | pending |
| 6. The silent-date line lists cancelled dates with reasons and no notice verb (AC-104 partial until the composer lands)                                                                                                                                                                                                                                                                                                                                           | pending | —        | pending |
| 7. AC-92 is recorded partial (Send controls, Deliveries tab, Change-notices tab/composer deferred in changelog + backlog); the spec text otherwise stands                                                                                                                                                                                                                                                                                                         | pending | —        | pending |
| 8. `61` re-cut, `28` re-cut, `44` three sub-states + cancelled signed before code; captures exist for every built state                                                                                                                                                                                                                                                                                                                                           | pending | —        | pending |
| 9. No migration; no Message search; no tab strip advertising deferred surfaces                                                                                                                                                                                                                                                                                                                                                                                    | pending | —        | pending |

**Expected files.** `src/routes/notification-plans.ts` (plan read, revisions, acknowledgement refusal), `src/routes/notification-publish.ts` (cancel), `src/repos/notification-instances.ts`
(cancel conformance), `src/routes/notification-templates.ts` + `src/repos/notification-templates.ts`
(preview `revision`), `src/repos/notification-plans.ts` (acknowledgement read-back, refusal),
`src/schemas/notifications.ts`, `src/openapi.ts`, `openapi.json`, `tests/api/` (cancel/preview/
acknowledgement suites), `ui/src/pages/notifications/PlansLandingPage.tsx`,
`ui/src/pages/notifications/EventPlanPage.tsx`, `ui/src/pages/EventDetailPage.tsx` + card component,
`ui/src/pages/notifications/DeliveriesPage.tsx` (event-cell flip), `ui/src/api/` (plans/plan reads),
`ui/src/app/router.tsx` (+ tests), `ui/e2e/notifications-plans.spec.ts`, captures
`ui/e2e/baseline/notifications-plans.png`, `…-plan-page.png`, `…-plan-not-revised*.png`, `…-plan-cancelled.png`, `…-plan-cancel.png` (55 dialog), `ui/e2e/baseline/event-detail.png` (refreshed with the card), `ui/e2e/baseline/event-detail-draft.png` (new), `documents/backlog.md` (AC-52 row closes), this round doc.

## Verification

| Gate        | Command                                                                                        | Result                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| verify:fast | `npm run verify:fast`                                                                          | pending                                                                                        |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`)                                                    | pending                                                                                        |
| check-round | `npm run check-round -- --files documents/rounds/notifications-plans.md`                       | pending                                                                                        |
| ui gates    | `ui:lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build`, `ui:e2e`, axe, responsive     | pending                                                                                        |
| smoke       | `npm run smoke` (incl. the wire gates)                                                         | pending                                                                                        |
| spec review | §2 behavioural spec review (`reviewer-pro`) + owner re-approval of the exact text, before code | PASS — REWORK then ACCEPT (confirmation) on the fallback window seat; owner all-yes 2026-12-12 |
| protected   | protected-text review of the exact signed catalogue bytes + record entries, before code        | pending                                                                                        |

gate-run 2026-12-11T06:15:56.834Z profile=precommit steps=4/4 lines=4 bytes=535

The precommit signature above is the open commit's gate, not the acceptance gate; the full `verify` signature replaces it at close.

## Mock sign-off

| Surface                    | Mock                                                     | Capture                                                      | sha256                                                             | Signer | Date       | Verdict                                                                                   |
| -------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------ | ------ | ---------- | ----------------------------------------------------------------------------------------- |
| notifications-plans        | `mockups/notifications/61-notification-plans.png`        | `ui/e2e/baseline/notifications-plans.png`                    | `a5e3a439af9bfe43c0f0e56399b98ff0ece1a61d606e879e186b0e6375742a9e` | owner  | 2026-12-13 | `signed` — v6 re-cut: row identity (Event → plan page, Open event only)                   |
| notification-plan-page     | `mockups/notifications/28-notification-plan-page.png`    | `ui/e2e/baseline/notifications-plan-page.png`                | `660fd3b177b87fbc9de82700b22ff583c5166f041ea0acaa3f84ca71859e4cf0` | owner  | 2026-12-13 | `signed` — v43: Instances                                                                 | Revisions tabs, deferred surfaces removed |
| plan-not-revised (one)     | `mockups/notifications/44-plan-not-revised.png`          | `ui/e2e/baseline/notifications-plan-not-revised.png`         | `81066351f605dae17cdf3d56b2946f42c5fb03df60a7168dac808f878c0969df` | owner  | 2026-12-13 | `signed` — v7 one-ready sub-state                                                         |
| plan-not-revised (none)    | `mockups/notifications/44b-plan-not-revised-none.png`    | `ui/e2e/baseline/notifications-plan-not-revised-none.png`    | `00686de3ecd6f901c58179441d6b1a2ca70746ca273f35cc366e161655d34f60` | owner  | 2026-12-13 | `signed` — v1 no-ready sub-state                                                          |
| plan-not-revised (several) | `mockups/notifications/44c-plan-not-revised-several.png` | `ui/e2e/baseline/notifications-plan-not-revised-several.png` | `8d26be1bce15cdce4646e48e59c454175a0e315a8cce15c2a75bcd0727c45b0f` | owner  | 2026-12-13 | `signed` — v1 several-ready sub-state (picker dialog)                                     |
| plan-cancelled             | `mockups/notifications/44d-plan-cancelled.png`           | `ui/e2e/baseline/notifications-plan-cancelled.png`           | `f8fc7b982a92e2f68838184a85c68c5b16ce1a1298eef2a98c0a611572c39215` | owner  | 2026-12-13 | `signed` — v1 cancelled shell variant                                                     |
| plan-cancel dialog         | `mockups/notifications/55-plan-cancel.png`               | `ui/e2e/baseline/notifications-plan-cancel.png`              | `defd1956be2075b094108bd5e517630eecc3aedfa383b37311d7545cc273d724` | owner  | 2026-12-05 | `signed` — stands; dialog builds against it (confirmation names queued notices per FR-18) |
| suppression dialog         | `mockups/notifications/49-suppression-dialog.png`        | none this round                                              | (target)                                                           | -      | -          | `target` — deferred with Send controls; signs only if in scope (Q9/Q11)                   |
| event-detail card          | `mockups/v2-events/02-event-detail.png`                  | `ui/e2e/baseline/event-detail.png`                           | `72810299b2f25367d209f8c6063b3add1ac7ed234b75049b32712c5b2419fea4` | owner  | 2026-12-03 | `signed` — stands; card builds against it (Q14)                                           |
| event-detail draft card    | `mockups/v2-events/13-event-detail-draft.png`            | `ui/e2e/baseline/event-detail-draft.png` (new)               | `c87ee6c40d0dfc0afcd659d701df925dee9a4047db785855be1852e3ad1c93c1` | owner  | 2026-12-08 | `signed` — stands (Q14)                                                                   |

## Mock parity

| State                              | mock.sha256                                                        | Capture (baseline path)                                      | Capture hash | Mechanism | Verdict                                               |
| ---------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------ | ------------ | --------- | ----------------------------------------------------- |
| 61-notifications-plans (re-cut)    | `a5e3a439af9bfe43c0f0e56399b98ff0ece1a61d606e879e186b0e6375742a9e` | `ui/e2e/baseline/notifications-plans.png`                    | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 28-notification-plan-page (re-cut) | `660fd3b177b87fbc9de82700b22ff583c5166f041ea0acaa3f84ca71859e4cf0` | `ui/e2e/baseline/notifications-plan-page.png`                | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 44-plan-not-revised (one ready)    | `81066351f605dae17cdf3d56b2946f42c5fb03df60a7168dac808f878c0969df` | `ui/e2e/baseline/notifications-plan-not-revised.png`         | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 44b-plan-not-revised-none          | `00686de3ecd6f901c58179441d6b1a2ca70746ca273f35cc366e161655d34f60` | `ui/e2e/baseline/notifications-plan-not-revised-none.png`    | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 44c-plan-not-revised-several       | `8d26be1bce15cdce4646e48e59c454175a0e315a8cce15c2a75bcd0727c45b0f` | `ui/e2e/baseline/notifications-plan-not-revised-several.png` | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 44d-plan-cancelled                 | `f8fc7b982a92e2f68838184a85c68c5b16ce1a1298eef2a98c0a611572c39215` | `ui/e2e/baseline/notifications-plan-cancelled.png`           | pending      | e2e       | never compared — capture at build (signed 2026-12-13) |
| 55-plan-cancel                     | `defd1956be2075b094108bd5e517630eecc3aedfa383b37311d7545cc273d724` | `ui/e2e/baseline/notifications-plan-cancel.png`              | pending      | e2e       | never compared — dialog capture at build              |
| 02-event-detail (card)             | `72810299b2f25367d209f8c6063b3add1ac7ed234b75049b32712c5b2419fea4` | `ui/e2e/baseline/event-detail.png`                           | pending      | e2e       | never compared — card lands on this capture           |
| 13-event-detail-draft (card)       | `c87ee6c40d0dfc0afcd659d701df925dee9a4047db785855be1852e3ad1c93c1` | `ui/e2e/baseline/event-detail-draft.png`                     | pending      | e2e       | never compared — card lands on this capture           |

## Review

**Spec review (2026-12-12, fallback window seat `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK.** P1: the
N-12 In-force sentence listed Re-freeze/Cancel among follow-on surfaces. P2s: gate count/dates, plan-read counts
claim, undefined preview `revision`, picker condition, FR-46 dialog step, N+1/Instances scope, AC-52 failure
wording. **Confirmation (same seat): ACCEPT** — all fixes verified in the exact text; banner/Status flipped to
APPROVED under the owner's all-yes (2026-12-12).

Seat: consistent — plan review REWORK (2026-12-12, fallback window seat): doc-completeness P1s (Mock parity section, AC-104 criterion, `61` scheduling, card capture names, expected-files routes, cancelled capture row) applied in this revision; spec Status flipped to APPROVED on the confirmation ACCEPT.

## Git writes

`git-seat-budget: 12` (this round `1 branch + 5 commits + 1 push + 1 pr + 1 merge = 9 of 12` at plan time;
the catalogue commit and the contract leg are separate briefs).

| Brief | Actor                                            | Verb   | Variant                                          | Reason                                                                                                                                                                                     |
| ----- | ------------------------------------------------ | ------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent`                                         | branch | n/a                                              | `feat/notifications-plans` from `main` (`e64c1b8`) — the owner's "go to next"                                                                                                              |
| 2     | `git-executor rung 1`                            | commit | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | this round doc (complete skeleton) — the branch rule's first commit, before anything else; rung 1 first, `fallbackReason` recorded on any switch                                           |
| 3     | `git-executor rung 1`                            | commit | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the approved spec amendment on its own (one commit alone, so its review and approval record stays separately revertible)                                                                   |
| 4     | `git-executor rung 1`                            | commit | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the signature-sitting catalogue edits (`v2-events` 61/28/44, `ussd` 19 states) + review records — written by `protected-writer`, reviewed `reviewer-pro`, after signatures and before code |
| 5     | `git-executor rung 1`                            | commit | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Leg 1: the contract (Cancel conformance, preview `revision`, FR-46) — lands before any UI code                                                                                             |
| 6     | `git-executor rung 1`                            | commit | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Leg 2: landing, plan page, card, captures, this doc's close                                                                                                                                |
| 7     | `git-executor rung 1`                            | push   | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the branch with upstream                                                                                                                                                                   |
| 8     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | pr     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | one PR against `main`                                                                                                                                                                      |
| 9     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | merge  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | squash merge after the three checks, catalogues still `signed`, then pull `main`                                                                                                           |

## Deviations

- **Plan revisability (owner, 2026-12-12):** Revise after Cancel is the template-swap path (unchanged,
  `409 plan_in_force` for a different template). While in force, Revise is offered **only when the newer ready revision changes the plan's schedule** — its confirmation restating template/counts and naming the future instances it rematerialises; identical-schedule adoption stays Re-freeze (no instance moves).
  Spec delta in FR-17/N-12/AC-92 + route row (confirmation on the fallback seat).
- **AC-92 partial by design (Grill 2 Q13):** Send controls, the Deliveries tab, the Change-notices tab
  and the composer are deferred to the follow-on round; the spec keeps describing the target page and
  Acceptance marks AC-92 not met — partial. The `28` re-cut removes the deferred surfaces from the
  drawing; the deferral lives in the catalogue note and this doc, never as dead UI.
- **AC-104 partial (Grill 2 Q10):** the silent-date line is read-only this round (cancelled dates + reasons,
  no notice verb, no notice-status claim beyond instances) until the composer follow-on lands the verb.
- **Event-cell interim closed by this round:** the Deliveries grid's Event cell linked the event detail
  (recorded deviation in `notifications-deliveries-drawer`); this round flips it to the plan page.
- **Two “44”s:** `ussd.json`'s `44-ussd-console` and `v2-events`' `44-plan-not-revised` are different
  states; the sitting batches both namesakes explicitly.
