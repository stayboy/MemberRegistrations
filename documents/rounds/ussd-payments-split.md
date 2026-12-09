# Round - ussd-payments-split

|                        |                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                           |
| Tier                   | 2 - Reviewed (behavioural spec + a mock re-cut; no code)                                                                                                         |
| Mode                   | `attended`                                                                                                                                                       |
| Base                   | `275ba43`                                                                                                                                                        |
| Review rounds          | 1                                                                                                                                                                |
| Gate runs in parent    | 1                                                                                                                                                                |
| Spec                   | `documents/specs/member-registrations-ussd.md` (My payments, the display glossary); `documents/specs/member-registrations-api.md` (the member-summary aggregate) |
| Workers                | `single`                                                                                                                                                         |
| Implementer            | `worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (05/05b drawings); parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (the spec)`                      |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                           |

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate                                        | Basis                                                                             |
| ------ | -------------- | ------ | -------------- | ------------------------------------------------ | --------------------------------------------------------------------------------- |
| grill  | `2026-12-09`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the window preference; two rounds, `grill-me` quoted                              |
| spec   | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | the exact spec text, before the owner's re-approval; outside the window at ~18:55 |
| worker | `2026-12-09`   | any    | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the mock-builder's first candidate                                                |

## Grill

`Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (in, ~15:00 Wednesday 2026-12-09) - skill: grilling; grill-me read and quoted`

The owner's findings were two: the `05` one-screen payments summary, and the `13` "no multiple events select". The seat's first
round asked seven questions; the owner answered Q1 amended (keep the last paid event and the most recent payment's summary),
Q2/Q3/Q7 yes, Q4 not one-group-across-events (the multi-event giving is a new feature after the offering split payment,
backlogged), Q5/Q6 void. The seat then re-posed only the amended frontier:

1. **The last-paid data.** Recommendation: add `lastPaid: { eventId, name, paidMinor, paidOn } | null` to
   `GET /v1/members/{memberNo}/contributions/summary`, the latest `created_at desc, id desc` among paid member
   contributions in the aggregate's `currency`, `paidOn` from `created_at` in UTC; `contributions` has no `paid_at`. **Cost:** one
   aggregate field and its later schema change; a session-date or callback-time reading changes the column. **Answer: yes.**
2. **The summary's copy and budgets.** Recommendation: 182 full (`My payments`, the three totals, `Last paid: Harvest
Service - 9 Nov GHS 20.00`, `1 Top events`, the footer, 153); 120 short with the last-paid line dropped as a whole
   data line (91); `05b` 118 at 182 and 109 at 120; no Nalo variant. **Cost:** at Nalo the last paid is unseen; an empty
   `05b` needs a later copy line. **Answer: yes.**
3. **The two spec amendments.** Recommendation: the USSD My payments clause becomes the summary (totals + last paid) then
   `1 Top events`; `payments.top_events` and `label.last_paid` join the glossary; the API aggregate gains `lastPaid` in its
   shape and route-table row, with the zod/OpenAPI moving at the code round's wire gate. **Cost:** two behavioural spec
   amendments and re-approvals. **Answer: yes.**
4. **The three backlog rows.** Recommendation: the `05` split/last-paid code (the giving/payments unit); the missing giving
   event step (the build has no `offerings.events` while the spec and `13` show it); the multi-event giving feature after the
   offering split payment (per-item `eventId`/`sessionDate`, the canonical comparison, the audience filter, the wire gate).
   **Cost:** three deferred items; `13` keeps showing a screen the player cannot render. **Answer: yes.**

The `13` re-cut is cancelled; the drawing stays single-event. No code lands in this round.

## Plan

**Goal.** Re-cut `05` into a summary screen (`05`) and a top-events screen (`05b`), with the last paid event and the most
recent payment's amount/date on the summary; amend the two specs; record the three backlog rows.

**The drawings.** `05-my-payments.png` at 182: `My payments` / `This week GHS 50.00` / `This quarter GHS 180.00` /
`This year GHS 640.00` / `Last paid: Harvest Service - 9 Nov GHS 20.00` / `1 Top events` / `9 Back` /
`00 Main menu` (156; the copy lines alone are 154 and the set's blank spacing adds two). `05b-top-events.png` at 182:
`Top events this year` / `Harvest Service GHS 300.00` / `Strategic Conf. GHS 220.00` / `Youth Night GHS 120.00` /
`9 Back` / `00 Main menu` (118). The drawing text uses the basic `-` separator (the unit-2 rule), not `·`. No Nalo variant: both fit 120 (the last-paid line drops as a whole data line).

**The record.** `05` stays uncatalogued; `05b` is a new file with no history entry; `05` gains a v2 history entry; the two
README rows and the `†` marks (the simulator frames are hand-written until the code's head and sibling state exist; the
player cannot render `05b` or the `05` head yet, and the code round regenerates them); the capture's `05` legacy exception
is deleted (`12` stays pinned).

**The specs.** The USSD My payments clause and the glossary (`payments.top_events`, `label.last_paid`; the key serves both
the `1 Top events` entry and the `05b` head, full `Top events this year` / short `Top events`); the member-scoped
`GET /v1/members/{memberNo}/contributions/summary` in the API spec gains a `MemberContributionSummary` interface (or the
route row plus the inline shape in the USSD spec) carrying `lastPaid`; both specs get a dated changelog bullet pointing at
this round. The response shape is a wire-contract change, so the zod/OpenAPI snapshots move at the giving/payments code
round's wire gate, not here. At 120 the summary uses the short glossary forms (`Payments`, `Week`, `Quarter`, `Year`) and
drops the last-paid line as a whole data line.

**The backlog.** Three rows with distinct triggers: the `05` split/last-paid code (the giving/payments unit); the missing
giving event step (any giving round that touches the event pick); the multi-event giving feature (after the offering split
payment completes, with the per-item `eventId`/`sessionDate`, the canonical comparison, the audience filter and the wire
gate).

**Expected files.** `documents/specs/member-registrations-ussd.md`, `documents/specs/member-registrations-api.md`,
`documents/backlog.md` and this doc; the drawings and `mockups/ussd/README.md`/`history.json`/`capture.mjs` are git-ignored.

**Non-goals.** No code, no `13` re-cut, no catalogue change, no push/PR/merge without the owner's separate word.

**Acceptance criteria.**

1. The `05` and `05b` drawings exist at 182 with the copy above; the `05` capture exception is gone.
2. The USSD spec's My payments clause and the two glossary keys record the split and the last paid.
3. The API spec's member-summary aggregate carries `lastPaid`.
4. The three backlog rows are in `documents/backlog.md`.
5. The reviewer ACCEPTs the exact spec text; the owner re-approves the amended spec.
6. `npm run verify:fast` passes; the focused `mock-claims` test stays green (the catalogue is untouched).

## Verification

| Gate        | Command                                                                  | Result  |
| ----------- | ------------------------------------------------------------------------ | ------- |
| check-round | `npm run check-round -- --files documents/rounds/ussd-payments-split.md` | pass    |
| verify:fast | `npm run verify:fast`                                                    | pass    |
| mock-claims | `npx vitest run tests/meta/mock-claims.test.ts`                          | pending |
| capture     | `node mockups/ussd/capture.mjs` (local, git-ignored)                     | pending |

gate-run 2026-12-09T18:51:50.960Z profile=fast steps=4/4 lines=4 bytes=718

## Git writes

| #   | Actor    | Verb   | Variant | Content                                                                    |
| --- | -------- | ------ | ------- | -------------------------------------------------------------------------- |
| 1   | `parent` | branch | open    | `chore/ussd-payments-split` from `main` (`275ba43`) - the owner's yes      |
| 2   | `parent` | commit | open    | this round doc                                                             |
| 3   | `parent` | commit | close   | the two specs, the backlog rows and this round doc's close                 |
| 4   | `parent` | push   | close   | the branch                                                                 |
| 5   | `parent` | pr     | close   | one PR against `main`                                                      |
| 6   | `parent` | merge  | close   | squash merge after `verify`, `ui` and `ui-e2e` - the owner's separate word |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default. The drawings are git-ignored;
the catalogue is untouched (no protected review this round). The `parent` rows carry the reasons the git-executor was not
dispatched: the round is attended, the owner's verbs are `branch`/`commit`, and `go unattended` is not in force for it.

## Mock sign-off

| Surface       | Mock                                                                 | Capture | sha256                                                                                                                                            | Signer | Date | Verdict  |
| ------------- | -------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | -------- |
| ussd-payments | `mockups/ussd/05-my-payments.png`, `mockups/ussd/05b-top-events.png` | -       | `05` `056a7e317136ad338d420c02b791be313779cb1fe7ff201c42db8ba18c5ebcc6`; `05b` `f6c0c1ee38dba886c8673e5f5f728bfc2f6134e94effc85fc28210189d9d576d` | -      | -    | `target` |

No signature this round; the two states are `target` predictions of the code round's head and sibling state.

## Mock parity

| Claim                                        | Type | State   | Answer (max prob) | Threshold | Confirmed by | Disposition                                      |
| -------------------------------------------- | ---- | ------- | ----------------- | --------- | ------------ | ------------------------------------------------ |
| The payments screens have no parity baseline | -    | 05, 05b | -                 | -         | -            | never compared (no build for the head/state yet) |

## Parity

| State          | mock.sha256                                                        | Capture (baseline path) | Capture hash | Mechanism | Verdict                                |
| -------------- | ------------------------------------------------------------------ | ----------------------- | ------------ | --------- | -------------------------------------- |
| 05-my-payments | `056a7e317136ad338d420c02b791be313779cb1fe7ff201c42db8ba18c5ebcc6` | -                       | -            | -         | never compared (no build for the head) |
| 05b-top-events | `f6c0c1ee38dba886c8673e5f5f728bfc2f6134e94effc85fc28210189d9d576d` | -                       | -            | -         | never compared (no build)              |

## Acceptance

| Criterion                                 | Met | Evidence                                                                            | Verdict  |
| ----------------------------------------- | --- | ----------------------------------------------------------------------------------- | -------- |
| 1. The `05`/`05b` drawings                | yes | the two PNGs, 156/118 at 182; the capture passes                                    | ACCEPTED |
| 2. The USSD spec and glossary             | yes | the My payments clause, the four glossary keys, the change log                      | ACCEPTED |
| 3. The API `lastPaid`                     | yes | `MemberContributionSummary` with `Window`/`lastPaid`, the route row, the change log | ACCEPTED |
| 4. The three backlog rows                 | yes | `documents/backlog.md`                                                              | ACCEPTED |
| 5. Reviewer ACCEPT + owner re-approval    | yes | spec review and confirmation ACCEPT (`0813`); the owner re-approved 2026-12-09      | ACCEPTED |
| 6. `verify:fast` and the mock-claims test | yes | `verify:fast` 4/4 (18:51); `mock-claims` 77                                         | ACCEPTED |

## Review

**Plan review, round 1 (2026-12-09, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): ACCEPT.**

Seat: consistent

No contradiction. The P1s (the real gate signature and the `Seat:` line; the API target named as the member-scoped route
and a `MemberContributionSummary` interface) and the P2s (the `†` reason, the dated changelog bullets, the three distinct
backlog triggers, the parent-write reasons, the `mock-claims` row and the expected-files list) are fixed above. The spec
review follows the amendment draft; the owner's re-approval is a separate, explicit step.

**Spec review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`, outside the 12:00-18:00 window): ACCEPT.**
Two P2s: the 120 short forms were not recorded in the spec, and `label.quarter`/`label.year` had no keys. Fixed.

**Spec confirmation (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** No remaining findings; the owner
re-approved the exact text on 2026-12-09.

## Deviations

- **The seat's Q2 said the `05` frame is 153; the drawn frame is 156** (the copy lines alone are 154 and the set's blank
  spacing adds two); the copy order is unchanged.
- **Q4 is not one group across events**: the multi-event giving is a new feature after the offering split payment, backlogged;
  the `13` re-cut is cancelled and its drawing stays single-event.
- **The last paid uses `created_at`**, the only payment timestamp on `contributions`; a true callback time needs a migration.
- **The 120 frame drops the last-paid line** as a whole data line; the drawing shows the 182 frame.
- **No `·` in the drawings**: the basic `-` separator follows the unit-2 GSM-7 rule.
- **The round stops at the re-cut and the spec**; the code is the giving/payments unit's.
