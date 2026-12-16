# Round — publish-opening-ui (wire FR-98 into the event form and detail doors)

|                        |                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — Tier 2 round 2 ACCEPT on `dd05921`; merge with main/U4b done; awaiting the owner's push/PR/merge word (attended round)                                                                                                                                                           |
| Base                   | `d44db9b`                                                                                                                                                                                                                                                                                   |
| Tier                   | 2 — multi-file UI behaviour + mock re-cuts + protected-catalogue pass; no migration, no wire change                                                                                                                                                                                         |
| Mode                   | `attended` (16-question grill accepted in full, owner "all yes" 2026-12-15; UI spec approved at `ad10ae2a…` landed #355, then renamed Publish + arbitrary-token framing approved at `35dd7344…`/`129dbceb…` in `cb67744`)                                                                   |
| Worktree               | `publish-opening-ui` (this session) — sole checkout of `feat/publish-opening-ui` at open                                                                                                                                                                                                    |
| Review rounds          | 2 build reviews — round 1 REWORK (P1 carriers, P2 AC-62 records, P3s), round 2 ACCEPT (fallback 1214); grill (16 questions) + UI-spec reviews precede                                                                                                                                       |
| Gate runs in parent    | 1 (baseline)                                                                                                                                                                                                                                                                                |
| Spec                   | UI spec publish door APPROVED at `ad10ae2a…` (FR-42b, AC-56, AC-62, FR-42e coverage line; landed `d44db9b` #355); owner rename Activate→Publish + arbitrary-token framing approved at `35dd7344…` (UI) / `129dbceb…` (notifications), committed `cb67744`; notifications FR-98/99 unchanged |
| Workers                | `single`                                                                                                                                                                                                                                                                                    |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (build, peak lead); parent opencode/muse-ember-1.1-free (integration)                                                                                                                                                                 |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                                                                                                                      |

## Seats

| Seat         | Picked (local) | Period   | Class          | Candidate probed                                 | Basis                                                                                                                                                                                                                                          |
| ------------ | -------------- | -------- | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | peak     | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Peak lead (12:00–18:00 Mon–Fri); free rung exhausted today (three failures, disabled per seat-health rule)                                                                                                                                     |
| reviewer     | 2026-12-16     | off-peak | `reviewer-pro` | `ollama-cloud/deepseek-v4.1-flash:1214`          | Tier 2 code-review rule: free lead `opencode/deepseek-v4.1-flash-free` failed with usage limit earlier on 2026-12-16 and was disabled for the day; fallback `ollama-cloud/deepseek-v4.1-flash:1214` delivered both rounds (REWORK then ACCEPT) |
| mock-builder | `2026-12-16`   | peak     | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | Pinned rung; peak leads the paid providers anyway                                                                                                                                                                                              |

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

## Mock sign-off

Folder: `C:\Users\skwar\source\repos\memberregistrations\mockups\v2-events\` (44c is in `mockups\notifications\`). Signed 2026-12-16 (owner "sign"), after the sitting's two follow-ups (Publish rename, arbitrary-token framing on 29).

| State                                                    | Version | Signed | sha256 (full)                                                      | Changed                                                                                           |
| -------------------------------------------------------- | ------- | ------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `mockups/v2-events/13-event-detail-draft.png`            | v11     | signed | `56b4aea47b9d6bed582fefcbdce74ea617bc9dfcac7b66e08d83780ebdd583c4` | false activation sentence corrected; caption line added; Activate→Publish                         |
| `mockups/v2-events/13b-event-detail-offerings-empty.png` | v3      | signed | `afe34a81d29957b34f21bef8bf452cb3024ce4cde7b2be0606e2eb3115fd586a` | same card correction + rename                                                                     |
| `mockups/v2-events/13c-attach-offering-picker.png`       | v3      | signed | `ceb0330563d2f99a836d3176a84157e92dfca68389d9c51021c3e137438678d8` | same card correction + rename                                                                     |
| `mockups/v2-events/28-publish-pick-dialog.png`           | v5      | signed | `e16bc4019209c1e226cbf94de11756264cae324bae07f81f2b376f409d8b64e1` | new: 422 template_ambiguous pick, no default, Publish unavailable                                 |
| `mockups/v2-events/29-publish-acknowledgement.png`       | v5      | signed | `d26b5851382c95678f26b59ce09ca4e5f668b3922bb6adec831e988ab7e02c07` | new: typed count framed as arbitrary token ("Type 128 to confirm" + hint)                         |
| `mockups/v2-events/30-publish-held.png`                  | v2      | signed | `8cb43f4ad90463d8bd99a21a33482a8971c209dbda6a0e8c008ae1ff390376e1` | new: held warning + Held card                                                                     |
| `mockups/v2-events/31-publish-opened.png`                | v2      | signed | `e4aee22a4e1f0138ef052274da21b4b807eba002e7a0e74263dcc1070e54c1b0` | new: openedPlan banner + Covered card                                                             |
| `mockups/v2-events/32-publish-refused.png`               | v4      | signed | `dfccbcadddeb545e8836d55b7142ea77bf87e274844df9430e2d5db1d9b70af7` | new: refusal banner under its own title + repair pointer                                          |
| `mockups/notifications/44c-plan-not-revised-several.png` | v2      | signed | `a4796430bfeac61c45d3e58a4a525cffe01d156e2448b9f3b152039be7053edd` | false activation sentence replaced (publish opened no plan; Revise makes first revision in force) |

Mock coverage: claimed 37 · e2e-only 2 · deferred 2 · prose 2.

Catalogue pass (§10a, 0813) ACCEPT on `fc63e34c…`: new `event-detail` surface, 8 pinned states, 6 claims (5 spec-required AC-56, caption mock-only), `EVE-PUBLISH` story; inventory AC-56 claimed, AC-62 **deferred** → backlog row `AC-62 publish door unwitnessed`. One P3 noted: 30/31 note omits the `v2` marker (left as reviewed so the hash holds). Parity ledger gained the five rows (test `-`); the round-1 rework closed them to `implemented` with their DOM witnesses (see Review). Guards 88/88 green with the record re-pin.

## Deviations

- **Series unarchive (AC-110) out of scope** with a backlog line (Q1): no UI series writes exist today, and no drawing/spec clause covers the surface; the API door stays API-only.
- **Pre-act reach read backlogged** (Q6/Q16): the typed count is learnable only from the refusal today; trigger = the first officer who asks for the number before publishing.
- **Plan-page guard mismatch backlogged** (Q7): `EventPlanPage`'s Revise guard compares preview `counts.sms` against the threshold while the server compares `smsReach`; untouched here so the mismatch stays visible to the reviewer rather than silently inherited.
- **Seat health (2026-12-16)**: the free rung answered a morning probe, then failed three times with `Free usage limit reached` (two grill dispatches, one re-probe), and answered `PROBE_OK` again at the 12:13 peak flip — disabled mid-day, re-enabled at peak. The worker seat therefore runs its paid peak lead; the reviewer lead stands.
- **New drawings live in `mockups/v2-events/` (28–32), not `mockups/notifications/`** (builder's call, accepted): the door is the event-detail page, which only the v2-events set draws; one source per page. Catalogue surface `event-detail` follows the set.
- **Form doors not drawn**: the sitting drew the event-detail surface only (Q11's list). The pick/ack dialogs are surface-independent; their form-door backdrops are evidenced by build captures, not a separate drawing.
- **44-family hit list from the grep**: the only `44*` state carrying the false sentence is `44c` (v2); the card note also appeared in `13`, `13b`, `13c` — all re-cut. `44`, `44b`, `44d` untouched.
- **Typed count framed as an arbitrary confirmation token** (owner 2026-12-16): AC-56 clause + drawing 29 copy now state the number is a check the officer has read the reach, not a figure to verify. The server's check (non-blank typed value) is unchanged.
- **Activate→Publish rename** (owner 2026-12-16): UI spec FR-42b/FR-42e/AC-56/AC-62 and notifications spec current-tense mentions renamed; backend `status: active` unchanged; historical changelog/quotations untouched.
- **AC-62 deferred** in the catalogue (not claimed): its occurrence-Cancel clause ends with that control `disabled` with the reason shown, and the word trips the catalogue's image-assert absence guard for any image entry citing it — that wording, not a missing witness, is the surviving reason. The detail Publish primary, the door's pick/typed-check follow-through (including one retry carrying both carriers), the held/opened/refused banners and the held read's Retry are now witnessed by DOM tests, the e2e events spec and captures 28–32; backlog row `AC-62 publish door unwitnessed` anchors the wording. The next catalogue pass may claim AC-62 against these witnesses once the guard and the spec wording reconcile.
- **P3 items deferred** (round-1 review): `EventPlanPage.tsx`'s Revise non-in-force sentence over-claims on cancelled and held plans (it keys on `!inForce` alone); UI spec FR-42b/AC-56 still say "saved but not activated" after the Publish rename (a spec amendment, needing the 0813 review and owner approval, §1); `src/repos/events.ts`'s 409 `event_draft` detail still says "activate it before cancelling an occurrence", and the DOM test mocks "A draft event cannot be cancelled", which the server never sends; the detail's arrival-state drop has no direct test. Backlog row `Publish door deferred P3s (Tier 2 round 1)` carries the list.
- **P3 not fixed in the catalogue text** (0813 finding): 30/31 notes omit the `v2` marker; changing notes would move the reviewed hash, so left as reviewed and noted here.
- **Build drifts recorded this round** (also in the baseline README): the pick dialog's facts line is omitted (the plan read carries no per-channel counts and the door issues no preview read); the 44c Revise copy names the fact without the published date (the plan read carries no published instant); the 30/31 card keeps the AC-52 note rather than the drawings' own note; the refusal is code title + API detail + composed repair sentence where 32 draws one paragraph; the acknowledgement label falls back to "Type the count to confirm" when the refusal names no reach (FR-46 starts deferral); the form's pick/ack backdrops are not separately captured (detail drawings only); the server `event_draft` message is unchanged (no wire change).

## Review

Round 1 review returned **REWORK**; the fix batch below answered it and round 2 returned **ACCEPT**. Reviewer at close: `ollama-cloud/deepseek-v4.1-flash:1214` (fallback — the free lead `opencode/deepseek-v4.1-flash-free` hit its usage limit earlier on 2026-12-16 and was disabled for the day per the reviewer-pro rule).

### Tier 2 round 1 — REWORK

Verdict: REWORK. The blocking finding was the door's carrier handling: an event with two
offerable matches **and** a reach over the threshold refused twice, and each retry dropped the
other answer, so pick → `acknowledgement_required` → acknowledge (no `templateId`) →
`template_ambiguous` looped forever.

- **P1 (blocking) fixed** — `PublishDoor.tsx` accumulates the chosen `templateId` and the typed
  note; every retry sends the merged body — `status: 'active'` plus whichever carriers it holds,
  shaped `{ ...(templateId ? { templateId } : {}), ...(note ? { acknowledgement: { note } } : {}) }`.
  A fresh publish, a settled publish or a cancelled dialog clears the accumulated carriers.
  Witnessed by new DOM tests on the detail
  (`carries the pick and the typed note together when the refusals answer in sequence`) and on the
  create surface (`carries the pick and the typed note together from the create surface`), and by
  the e2e test `the pick and the typed acknowledgement travel together when both are required`,
  whose last recorded PATCH carries both carriers. The e2e fixture gained the
  `ambiguous-acknowledgement` scenario (two matches plus the typed guard; its refusal sentence's
  reach follows the resolved template, so the pick's 96 is what the typed check asks for).
- **P2 fixed** — parity ledger rows `28`–`32` now read `implemented` with their DOM gating tests;
  backlog `AC-62 publish door unwitnessed` and this doc's AC-62 bullet now state the surviving
  reason (the catalogue's image-assert absence guard on the word "disabled"), not a missing witness.
- **P3 fixed** — a held publish whose post-publish plan read fails now renders `Retry` in the
  warning and refetches; a DOM test proves the control and the sentence that lands after it.
- **Deferred** — the P3 list in the Deviations bullet above (Revise copy, spec wording, the 409
  detail string, the arrival-state test) to backlog row `Publish door deferred P3s (Tier 2 round 1)`.

### Tier 2 round 2 — ACCEPT

Verdict: ACCEPT, no findings (`dd05921`). The P1 carrier merge is clean and covers both refusal
sequences; the DOM detail and create-surface tests plus the e2e `lastEventPatch` pin all three wire
bodies and the settling banner; the `ambiguous-acknowledgement` fixture is coherent with the existing
128 acknowledgement capture (no baseline moved); parity rows 28–32 read `implemented` with exact DOM
titles, the AC-62 backlog/round-doc reason is the surviving catalogue absence guard, the deferred P3s
are in the backlog row, and the `held.retry` Retry button is wired and tested. Diff confined to eight
files, no protected-doc edits, no regressions.

Seat: consistent — round 1 and round 2 by `ollama-cloud/deepseek-v4.1-flash:1214` (fallback: free
lead usage-limited), independent of the worker `ollama-cloud/deepseek-v4.1-flash:1017`.

## Verification

- Baseline on `d44db9b`: parent `verify:fast` **4/4 PASS**.
- Deps installed via the guard stamp in this worktree before the baseline.

- **Slice 1** (client API types, FR-98 per-code copy, shared `PublishDoor` component, both doors renamed to Publish / Save and publish, Q14 tests): worker DOM `EventDetailPage` 71, `EventFormPage` 50, api+format 37; parent `verify:fast` **4/4 PASS** (gate-run 2026-12-16T19:56:43.431Z).
  - Recorded drift: drawing 28's pick facts line (counts) is omitted — the plan read carries no per-channel counts (the preview read is not issued by the door).
  - Create-path held lands on the detail with `{ held: true }` (drawing 30 is the detail surface); the form does not paint the held warning.
  - Ack label `Type N to confirm` is derived from the sentence's reach number; the FR-46 starts-deferral trigger carries no number and falls back to `Type the count to confirm`.
  - Refusal copy for `template_not_ready`, `template_archived`, `event_has_no_future_occurrence` and the non-cadence held clause is composed (only `no_matching_template` is drawn in 32).
  - Server `event_draft` message string remains unchanged (no wire change); client `DRAFT_CANCEL_REASON` reads "Publish the event before cancelling a date".
  - Form refusal keeps the form mounted on the created draft with fields disabled and controls `Open event` / `Publish` (no duplicate create).

- **Slice 2** (e2e fixtures `publishDoor` scenario knobs, events/capture/verify specs, README rows/drifts, captures): worker full e2e 148/148, `events.spec.ts` + `notifications-plans.spec.ts` 30/30, affected capture run 14/14, new publish-door capture-verify cases at `maxDiffPixels: 0`, UI node 670, UI DOM 574; parent `verify:fast` 4/4.
  - Re-shot baselines (9): `event-detail-draft.png` (Publish primary + Sunday announcement caption), `notifications-plan-not-revised-several.png` (44c v2 sentence), `events-new*.png` (7, Save and publish rename).
  - Added baselines (5): `event-publish-pick-dialog.png`, `event-publish-acknowledgement.png`, `event-publish-held.png`, `event-publish-opened.png`, `event-publish-refused.png`.
  - Slice-2 production fixes carried in the round: `EventPlanPage.tsx` Revise dialog copy (Q10 — the slice-1 code missed the activation-sent-nothing sentence; now names the publish that opened no plan and the announce the revise sends), and `PublishDoor.tsx` outcome `MessageBar`s use `layout="multiline"` so the long held reason is not clipped.
  - Capture-verify local state: the five new cases and 13/44c pass at zero tolerance; three pre-existing screens outside this diff fail by tiny diffs (`notifications-plans` 24 px, `notification-plan-not-revised` 11 px, `notification-plan-cancel` 672 px one-word re-wrap) — not re-shot (README keep-only-intentional rule); recorded for the next touch of those screens.

- **Merge with main/U4b (`3294b73`)**: conflicts resolved by union in the protected catalogue (3-way per key: 85 states, 211 entries, 9 surfaces, 13 stories, 9 inventory blocks) and baseline README (95 rows, both prose blocks), plus `EventDetailPage.tsx`/tests, `write-errors.ts`, `fixtures.ts`, `capture.spec.ts`, `backlog.md`, `protected-doc-reviews.json`. §10a merge-union ACCEPTs on catalogue `50f46adf…` and README `96e7ecb9…`, records re-pinned; merge commit `b6477ac`. Parent gates at merge: meta 88/88, targeted DOM 205/205, full e2e 148/148, pre-commit 4/4.

- **Round-1 fix batch (Tier 2 REWORK)**: worker DOM `EventDetailPage` + `EventFormPage` **126/126**; UI typecheck clean; UI prettier clean on the touched files; root meta `events-implementation` **4/4** and `mock-claims` **77/77** (81/81); e2e `events.spec.ts` + `notifications-plans.spec.ts` **31/31** (30 before, plus the new combined-refusal case); publish-door capture-verify **5/5** at `maxDiffPixels: 0` — no baseline moved, because the P1 fix changes no rendered output for the five captures.
  - One transient DOM failure on the first run of the new form test (the typed-check field was not found although the dialog was); the test passed on every re-run (two pair runs and two form-only runs at 126/126 and 51/51), so it is recorded as a first-run flake rather than a real failure.
  - The combined-refusal body is asserted at all three steps: `{ status: 'active' }`, then `{ status: 'active', templateId }`, then `{ status: 'active', templateId, acknowledgement: { note } }` — in the detail DOM test, the form DOM test and `gateway.lastEventPatch` in e2e.

- **Post-review CI stabilization (ui job):** the new combined-refusal DOM tests flaked under the full DOM lane: when the pick hands straight to the typed check, both Fluent `DialogShell`s stayed mounted for one commit and Fluent's modalizer could mark the incoming surface `aria-hidden`, so the dialog was in the DOM but unreachable by role. `PublishDoorDialogs` now mounts only the active dialog (pick or acknowledgement), which removes the swap race for assistive tech too; the two combined tests also carry a 5s load budget and wait for the pick's Publish to enable before clicking. Three consecutive DOM pair runs 126/126 after the fix. Parent `verify:fast` 4/4; CI re-run green.

gate-run 2026-12-16T14:20:15.277Z profile=fast steps=4/4 lines=4 bytes=953

## Acceptance

**ACCEPTED** — Tier 2 round 2 ACCEPT (fallback 1214) on `dd05921`, after one REWORK round whose P1
(combined pick + typed acknowledgement carriers), P2 (parity rows 28–32 implemented with witnessing
tests; AC-62 backlog/round-doc reason reworded to the catalogue disabled-word guard) and P3
(`held.retry` Retry button) are fixed with tests; remaining P3s deferred to backlog row `Publish door
deferred P3s (Tier 2 round 1)`. Parent `verify:fast` 4/4 at `dd05921`; merge-union §10a ACCEPTs on
the protected catalogue and README. This round is attended: push, PR and merge wait on the owner's
separate word.
