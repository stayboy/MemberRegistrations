# Round — publish-opening-ui (wire FR-98 into the event form and detail doors)

|                        |                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "go on to next" (2026-12-16); UI-spec amendment merged (#355); mock sitting first                                                     |
| Base                   | `d44db9b`                                                                                                                                          |
| Tier                   | 2 — multi-file UI behaviour + mock re-cuts + protected-catalogue pass; no migration, no wire change                                                |
| Mode                   | `attended` (16-question grill accepted in full, owner "all yes" 2026-12-15; UI spec approved at `ad10ae2a…`, landed #355)                          |
| Worktree               | `publish-opening-ui` (this session) — sole checkout of `feat/publish-opening-ui` at open                                                           |
| Review rounds          | 0 build reviews yet; publish-opening grill (16 questions, accepted) + UI-spec reviews (ACCEPT ×2) precede                                          |
| Gate runs in parent    | 1 (baseline)                                                                                                                                       |
| Spec                   | UI spec publish door APPROVED at `ad10ae2a…` (FR-42b, AC-56, AC-62, FR-42e coverage line; landed `d44db9b` #355); notifications FR-98/99 unchanged |
| Workers                | `single`                                                                                                                                           |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (build, peak lead); parent opencode/muse-ember-1.1-free (integration)                        |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                             |

## Seats

| Seat         | Picked (local) | Period          | Class          | Candidate probed                                 | Basis                                                                                                                            |
| ------------ | -------------- | --------------- | -------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | peak            | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Peak lead (12:00–18:00 Mon–Fri); free rung exhausted today (three failures, disabled per seat-health rule)                       |
| reviewer     | pending        | peak + off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`              | Tier 2 code-review rule (free 1214 leads both periods; probed PROBE_OK at the peak flip, rung-disable on failure to ollama 1214) |
| mock-builder | `2026-12-16`   | peak            | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Pinned rung; peak leads the paid providers anyway                                                                                |

## Grill

| #   | Question                           | Settled                                                                                                                                                                           |
| --- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Scope of doors                     | All three event paths (detail Activate, form Save-and-activate, form re-offered Activate); series unarchive out (backlog, AC-110 API-only)                                        |
| Q2  | Card/plan page                     | Landed inputs, read-only; this round touches only the stale `NTF-REV-NO-SEND` sentence (Q10)                                                                                      |
| Q3  | Confirmation shape                 | **Act immediately; dialog only on refusal** (`template_ambiguous` / `acknowledgement_required`) — happy path stays one click                                                      |
| Q4  | Pick dialog                        | Fluent `Dropdown` from the plan read's offerable matches, **no default selection**, primary unavailable until a pick; description second line; refusal codes in the hint          |
| Q5  | Refusal copy                       | Six `CODE_TITLES` entries + repair pointers where the repair lives elsewhere                                                                                                      |
| Q6  | Typed acknowledgement              | Refusal-led: show the API's own sentence (reach + threshold), type that count, retry `{ acknowledgement: { note } }`; pre-act reach read backlogged                               |
| Q7  | Plan-page guard mismatch           | Backlog it (`counts.sms` vs `smsReach` is a Revise-surface defect, not this round's)                                                                                              |
| Q8  | Held publish                       | Refetch plan on null `openedPlan`; warning MessageBar with the shared `COVERAGE_REASON_SENTENCES` wording                                                                         |
| Q9  | Success presentation               | Success MessageBar with the four `openedPlan` facts + plan link; card invalidated; create path hands the summary via router state                                                 |
| Q10 | Stale sentence (`NTF-REV-NO-SEND`) | Fix code copy + re-cut `44`/`44c` this round through the §10a gate; grep all `44*` first                                                                                          |
| Q11 | Mock states                        | Re-cut `13` + `44c`; new pick / acknowledgement / held / opened / refused states (numbers at the sitting); new `event-detail` catalogue surface (§10a)                            |
| Q12 | Wire gate?                         | None — client-only fields already on main's wire; recorded in the round doc                                                                                                       |
| Q13 | Spec amendments                    | UI spec (FR-42b, AC-56, AC-62, FR-42e) before code — **done** (`ad10ae2a…` → #355)                                                                                                |
| Q14 | Tests and captures                 | Per-code refusal titles, pick-until-pick disabled, ack retry `{note}`, held warning, banner facts, create handover; rewrite the two status-alone tests; captures per signed state |
| Q15 | Tier / parallelism                 | Tier 2, serial single track (spec + catalogue shared)                                                                                                                             |
| Q16 | Ship without a pre-act reach read? | **Yes** — ship refusal-led; backlog the pre-act read with its trigger                                                                                                             |

## Why

FR-98 landed the backend opening semantics (#332) but the doors never wired them: both publish paths still send `status: active` alone, so an event with two offerable templates **cannot be published from the UI at all**, and every refusal lands as the same generic sentence. This round wires the pick, the typed count, the per-code copy, the held warning and the `openedPlan` banner into both doors.

## Plan

1. **Mock sitting first** (Q11): re-cut `13-event-detail-draft` and `44c` (the false `NTF-REV-NO-SEND` sentence, pending a grep of all `44*`), and draw the new publish states (pick dialog, typed acknowledgement, held warning, opened banner, refused banner — next free numbers in the set) plus the new `event-detail` catalogue surface with its inventory block; §10a pass over the claim changes.
2. **Client wiring**: `UpdateEventParentInput` gains `templateId?` + `acknowledgement?`; the PATCH answer types as `EventParentItem & { openedPlan }`; per-code titles in `format/write-errors.ts`; the pick is sourced from the plan read's `matchingTemplates` filtered to offerable; the held branch refetches and reuses `COVERAGE_REASON_SENTENCES`; the create path hands `openedPlan` to the detail in router state.
3. **Doors**: detail `Activate` and form `Save and activate` + re-offered `Activate` all run the immediate-attempt flow above; dialogs open only on `template_ambiguous` / `acknowledgement_required`.
4. **Tests/captures**: dom tests per grill Q14 (including rewriting the two status-alone tests); captures for every signed state this round draws.
5. **Gates**: parent `verify:fast` + `verify`, Tier 2 review on free flash:1214 (rung-disable to ollama 1214 on failure); commit/PR on the owner's words.

## Deviations

- **Series unarchive (AC-110) out of scope** with a backlog line (Q1): no UI series writes exist today, and no drawing/spec clause covers the surface; the API door stays API-only.
- **Pre-act reach read backlogged** (Q6/Q16): the typed count is learnable only from the refusal today; trigger = the first officer who asks for the number before publishing.
- **Plan-page guard mismatch backlogged** (Q7): `EventPlanPage`'s Revise guard compares preview `counts.sms` against the threshold while the server compares `smsReach`; untouched here so the mismatch stays visible to the reviewer rather than silently inherited.
- **Seat health (2026-12-16)**: the free rung answered a morning probe, then failed three times with `Free usage limit reached` (two grill dispatches, one re-probe), and answered `PROBE_OK` again at the 12:13 peak flip — disabled mid-day, re-enabled at peak. The worker seat therefore runs its paid peak lead; the reviewer lead stands.

## Review

Pending build. Reviewer at close: `reviewer-pro` on free flash:1214 per the Tier 2 rule (rung-disable to ollama 1214 on failure).

Seat: consistent — pending the close review; the reviewer seat stays independent of the worker.

## Verification

- Baseline on `d44db9b`: parent `verify:fast` **4/4 PASS**.
- Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-16T14:20:15.277Z profile=fast steps=4/4 lines=4 bytes=953

## Acceptance

Pending.
