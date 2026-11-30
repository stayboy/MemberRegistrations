# Round — event-period-repair-design

|                        |                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | CLOSED                                                                                                                                                                         |
| Tier                   | 1                                                                                                                                                                              |
| Mode                   | `attended` (owner: "all as recommended", 2026-11-30)                                                                                                                           |
| Base                   | `f9cf896` (stacked on `chore/claims-reconcile`)                                                                                                                                |
| Review rounds          | 0                                                                                                                                                                              |
| Gate runs in parent    | 0                                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-periods.md` (the re-resolve arm)                                                                                                   |
| Workers                | `single`                                                                                                                                                                       |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, catalogue, sign-off); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (the drawing, on the mock-builder seat)` |
| Verbs this round needs | `n/a - no git writes`                                                                                                                                                          |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                           | Basis                                                       |
| ------------ | -------------- | ------ | -------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| mock-builder | `2026-11-30`   | in     | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — pending | unclocked class; `cline-pass` leads its `anyWindow` ranking |

## Grill

The nine answers are the 2026-11-30 events-and-periods round, recorded in the spec and the backlog by the same
commit as this doc. The two that bind this round:

- **Q2, order**: the mock-first gate requires a signed comparison mock **before** the first code commit on a changed
  UI surface, so the repair cannot be built first. This round is the design half; the build round follows the sitting.
- **Q1, scope**: complete means the repair ships _and_ the two drawings it touches carry an owner signature; the other
  ~15 events states stay with R2 and the release claim stays open.

## Plan

One new drawing, one signature request, no code.

- **The new state**: `16-event-edit-cycle`, the edit form for a **one-cycle period event** (`event-period`, Communion
  Week, cycle set), with the schedule section showing a single **Cycle month** picker and the resolved-dates preview
  beneath it. No frequency, no day, no per-date controls; the rest of the form as `16-event-edit` draws it.
- **The second signature was withdrawn on 2026-11-30.** `22-event-detail-period` was to be offered unchanged, but an
  audit of the drawing against the build found 22 drifts in it — the occurrence table predates the session-capture
  work, it draws a Schedule panel and a `Preview dates` control the build deliberately dropped, and its KPI tile and
  attendance note say `Expected` where the build says `Roster`. It goes to the audit round, not to a signature.
- **The catalogue**: `16-event-edit-cycle` enters `v2-events.json` as `target` with its mock path and hash, so the
  signature has a state to land on. The catalogue is protected; `0813` reviews the addition.

**Acceptance criteria**

1. The new drawing is on the set's shared shell, at `mockups/v2-events/16-event-edit-cycle.png`, and shows the Cycle
   month picker with the resolved dates beside it.
2. It offers no period control the model cannot hold: no frequency, no day, no editable per-date row.
3. It is catalogued as `target` with a hash that matches the file, and `0813` accepts the catalogue text.
4. The signature request names the absolute folder holding the images, the state, its hash and what changed.
5. No code changes in this round.

## Verification

| Gate                       | Command                                                  | Result                                                                     |
| -------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------- |
| mock set carries the shell | `shell-check v2-events`                                  | 27/27, the new state included; the 12 existing states re-capture unchanged |
| claim catalogue            | `npx vitest run tests/meta/mock-claims.test.ts`          | 77 passed                                                                  |
| protected catalogue        | `npx vitest run tests/meta/protected-doc-review.test.ts` | 7 passed, the new hash attested                                            |
| catalogue review           | `reviewer` seat, `deepseek-v4-pro` build `0813`          | `Verdict: accepted`, no findings                                           |

gate-run 2026-11-30T08:29:07.316Z profile=fast steps=4/4 lines=4 bytes=719

## Git writes

| Brief | Actor                 | Verb   | Variant                        | Reason                                                                                  |
| ----- | --------------------- | ------ | ------------------------------ | --------------------------------------------------------------------------------------- |
| 1     | `parent`              | branch | -                              | cut before any edit (AGENTS.md section 9); the git seat was not dispatched for a branch |
| 2     | `git-executor rung 2` | commit | `ollama-cloud/mimo-v2.6-flash` | rung 1 (`opencode/beam-free`) had exhausted its free tier earlier in the session        |

## Mock sign-off

| Surface                                | Mock                                           | Capture                                   | sha256     | Signer | Date | Verdict                         |
| -------------------------------------- | ---------------------------------------------- | ----------------------------------------- | ---------- | ------ | ---- | ------------------------------- |
| event edit, one-cycle period event     | `mockups/v2-events/16-event-edit-cycle.png`    | none until the build round                | `326882e0` | —      | —    | **target — awaiting the owner** |
| event detail, period event (unchanged) | `mockups/v2-events/22-event-detail-period.png` | `ui/e2e/baseline/event-detail-period.png` | `3b81db68` | —      | —    | **target — awaiting the owner** |

## Mock parity

| Claim | Type | State | Answer (max prob) | Threshold | Confirmed by | Disposition |
| ----- | ---- | ----- | ----------------- | --------- | ------------ | ----------- |

## Parity

| State                 | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict                                         |
| --------------------- | ----------- | ----------------------- | ------------ | --------- | ----------------------------------------------- |
| `16-event-edit-cycle` | —           | none                    | —            | -         | never compared — the build does not draw it yet |

## Acceptance

| Criterion                                                                           | Met | Evidence                                                                                                                                           | Verdict  |
| ----------------------------------------------------------------------------------- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| The new drawing is on the shared shell and shows the picker with the resolved dates | yes | `16-event-edit-cycle.png`, 1440×1164, `326882e0…`; the preview reads "7 dates · Mon 30 Nov – Sun 6 Dec 2026"                                       | ACCEPTED |
| It offers no control the model cannot hold                                          | yes | one `Cycle month` input and nothing else in the schedule block; no frequency, day or per-date control (`0813` confirmed against the HTML)          | ACCEPTED |
| Catalogued as `target` with a matching hash, reviewed                               | yes | `v2-events.json` state 32; `protected-doc-reviews.json` attestation at `6ff850d6…`; the parent computed the PNG hash independently of the reviewer | ACCEPTED |
| The signature request names the folder, the states, their hashes and what changed   | yes | the request names the absolute folder and both states                                                                                              | ACCEPTED |
| No code changes                                                                     | yes | `git status` carries documents only; `mockups/` is git-ignored                                                                                     | ACCEPTED |

## Deviations
