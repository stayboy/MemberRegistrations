# Round — notifications-u4b-composer (U4b: the change-notice composer and its doors)

|                        |                                                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — Tier 2 round 2 ACCEPT (fallback `ollama-cloud/deepseek-v4.1-flash:1214`); PR chain under unattended authorisation                              |
| Base                   | `bf02f57`                                                                                                                                                 |
| Tier                   | 2 — new dialog surface with two wire writes, five mount points, session-storage draft module, mock refresh + catalogue pass; no migration, no wire change |
| Mode                   | `unattended (auto-accept recommendations)` — owner "go unattended" 2026-12-16; gates unchanged                                                            |
| Worktree               | `notifications-u4b-composer` (this session) — sole checkout of `feat/notifications-u4b-composer` at open                                                  |
| Review rounds          | 2 — round 1 REWORK (free lead, 1 P1 + 3 P2s + P3s), round 2 ACCEPT (1214 fallback after free usage limit); U4 and U4b grills precede                      |
| Gate runs in parent    | 1 (baseline)                                                                                                                                              |
| Spec                   | FR-83 + AC-92 as amended through `ba356484…`; two clarifying sentences pending approval at `4c2fc48f…` (scratch entry, scratch inbox title)               |
| Workers                | `single`                                                                                                                                                  |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration)                                                   |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge` (pre-authorised by unattended, 2026-12-16)                                                                      |

## Seats

| Seat         | Picked (local) | Period          | Class          | Candidate probed                                                                             | Basis                                                                                                                                                                                                                                       |
| ------------ | -------------- | --------------- | -------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | off-peak        | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017`                                                      | Ranked off-peak lead; probed at build dispatch                                                                                                                                                                                              |
| reviewer     | 2026-12-16     | peak + off-peak | `reviewer-pro` | round 1 `opencode/deepseek-v4.1-flash-free`; round 2 `ollama-cloud/deepseek-v4.1-flash:1214` | Tier 2 rule: free 1214 leads both periods; free returned round-1 REWORK, then hit its usage limit on the re-review dispatch and was disabled for the day — ranked fallback `ollama-cloud/deepseek-v4.1-flash:1214` delivered round 2 ACCEPT |
| mock-builder | pending        | off-peak        | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017`                                                      | Off-peak provider by the window rule (class ranking still names clinepass; deviation recorded, as in U4a)                                                                                                                                   |

## Grill

U4b residual grill (`grill-me` seat, paid fallback rung; owner "all yes" 2026-12-16). The composer
contract itself was settled by the U4 grill; this round asked only what that contract left open.

1. **Mock refresh scope.** Recommendation: re-cut 31/32/56–60 onto the current page base and re-cut 65 with the door, then add 70 (door menu), 71 (cancelled-dates disclosure), 72 (reasons-empty Why), 73 (stale review) and 74 (empty tab); no restored-draft state. Cost: eleven drawings, seven signatures voided to `target`, one §10a pass, one owner re-sign sitting. Chosen.
2. **Send step mechanics.** Recommendation: counts from what the page already holds (audience, Inbox from `counts.ussd`, others their own), `now` preselected and `with_plan` showing the plan-level next send disabled with its reason at/after the occurrence start, warning above the counts and the untouched line below, refusals mapped per page with `compose_stale` re-PUTting the same draft and requiring a second press. Cost: the shown instant can differ from the server-served one (C1) — an honest `nextSendAt` read would be a named wire gate. Chosen.
3. **Content step mechanics.** Recommendation: a takeover takes the **shared body** (SMS ⇒ Inbox too), no takeover on an `off` page, the scratch email subject required with no Title field, WhatsApp by allowlist + ordered parameter names with no preselection, counters read from the draft sample with the caps as ceilings. Cost: the takeover claim narrows to the shared body, FR-83 prefill stays unmet (backlogged), and the "live range" is drawn as the sample count (C4). Chosen.
4. **Why step mechanics.** Recommendation: reasons filtered client-side to non-retired and ordered by FR-83 comparing the date's stopped kinds; a leading `Write it from scratch` entry in all states with a confirm when switching over typed text; the door opens the existing cancel dialog prefilled and reopens the composer cancelled; Next gated on the asserted fact. Cost: the scratch entry needed a spec clause (landed at `4c2fc48f…`), the cancel dialog needed an additive prop, and the gate is client-side where C2/C3 leave the server unable to enforce it. Chosen.
5. **Doors.** Recommendation: the general door is a menu in the Change notices panel head built from the event read's occurrences (today or later, cancelled dates included and marked); AC-104's verb sits on the date's own row only (`AC-92` forbids it on a kind instance); the cancel handoff builds the success state and carries `?compose=` consumed on mount. Cost: the menu inherits the ±90-day read window, the client is the only guard on an ended date, and the handoff needs a router test. Chosen — the per-date verb was re-affirmed against AC-92 after a §10a REWORK of the first per-row reading.
6. **Draft persistence.** Recommendation: `sessionStorage` keyed by event and date carrying entries only (draftId minted at open), restore re-composing under the same id, clear only on a successful send, and a mount-time sweep of past dates. Cost: the restore is silent, which can surprise; the alternative is one quiet line and a claim. Chosen.
7. **Wire check.** Recommendation: no migration and no wire gate — the draft PUT, send POST, reasons list, preview counts, suppressions and plan/event reads all exist; the three gaps (C1, C4, C6) are covered by the Q2/Q3 choices. Cost: those gaps stay recorded as divergences this round does not repair. Chosen.
8. **Tier and sequencing.** Recommendation: Tier 2, serial single worker, slices shell+Why → Content → Review/send → doors → captures, sitting first. Cost: serial is slower but the slices share `EventPlanPage`/`ChangeNoticesTab`/the compose module, so a parallel split is not eligible. Chosen.

## Why

U4a left the plan page without a notice verb by design. U4b builds the composer dialog (FR-83) and wires its three doors — Change notices general door, AC-104 per-date verbs, and the cancel-success handoff — so an officer can actually send a change notice.

## Plan

1. **Spec clarifications first** (this branch, before code): FR-83 scratch-entry + scratch-title sentences (pending 0813 review + owner approval at time of writing).
2. **Mock sitting**: re-cut 31/32/56–60 to the current page base, re-cut 65 (door in list + empty), new states 70 (door menu), 71 (AC-104 expanded), 72 (reasons-empty Why), 73 (compose_stale re-review); catalogue pass (§10a: `NTF-NOTICE-NO-VERB` reworded to the instance-row fact, door/verb/empty/stale claims) before first code commit.
3. **Slice 1 — shell + Why**: dialog shell (stepper rail, band, pane, foot), draft PUT/send/reasons/preview clients, FR-83 comparator, scratch entry + subject, door wiring, Next gate, sessionStorage module.
4. **Slice 2 — Content**: channel pager with markers, four panes, takeover (shared body), WhatsApp pane (allowlist + parameterMap), sample counters.
5. **Slice 3 — Review + send**: counts/`off` grammar, timing control, warning + untouched lines, send with refusal mapping, clear-on-send.
6. **Slice 4 — doors**: general-door menu, AC-104 verbs, cancel-success state + `?compose=` handoff.
7. **Slice 5 — captures** for every signed state + gate runs; Tier 2 review; commit/PR on the owner's words.

## Deviations

- **Recorded divergences U4b does not repair** (grill C1–C7, accepted as-is): `with_plan` instant is plan-level (server) vs per-date (FR-19) — UI shows plan-level, refusal can contradict; `occurrence_ended` unimplemented server-side (client menu is the only guard; deep-link past date refused client-side); `composeEtag` narrower than FR-83 (cancel-after-compose not refused at send); SMS "live range" drawn as sample count; `change_whatsapp` has no reader (no preselection); one-body rendered equal, not server-enforced (takeover shape mitigates).
- **Drawing 59 self-contradiction** (band "still scheduled" beside Cancelled group) fixed in the re-cut.
- **Revisions-tab redesign parked**: its grill frontier (Q1–Q13, with owner amendments: heading relabel taken, Q4 = publish fields with hover-not-tooltip, no expanded rows) is recorded in backlog; this round does not touch the template editor rail.
- **Composer departs from P-3 `DialogShell` (owner foot ruling, 2026-12-16).** The owner required mock
  46's two-group foot — the dialog's own verb pinned left, a spacer, then `Previous`/`Next` at the right edge.
  `DialogShell` renders one right-flushed run and always draws its own actions, so the composer composes
  Fluent `Dialog`/`DialogSurface`/`DialogBody`/`DialogTitle`/`DialogContent`/`DialogActions` directly, keeping
  Fluent's focus management, Escape and ARIA wiring and the close-refused-while-busy behaviour. Recorded in the
  component doc as the departure P-3 expects a round to justify.
- **`CancelOccurrenceDialog` gained `initialNote?: string`** (default `""`) so the Why step's door can prefill
  the officer's sentence — one additive prop; its existing call site and 62 DOM tests are unchanged.
- **Next is gated on the date carrying an `occurrence_cancelled` instance.** A date whose every kind already
  sent has no stamped instance, so the gate stays closed there; the Slice 4 door path needs an
  occurrence-status read (or a plan-read field) to cover it — named, not silently accepted.
- **Scratch email subject is client-blocked** (field marked, no write issued) rather than left to the server's
  derived title; the wire falls back when absent, so this is a UI rule, not a contract.
- **Unattended close-out (owner, 2026-12-16):** the round runs to its PR on auto-accepted recommendations;
  commit → push → PR → CI → squash merge are pre-authorised, and the completion report replaces the
  owner seeing the change set. The 71 per-date/per-row question was settled by AC-92 before this mode
  began (drawing v4, one verb on the date row).
- **Mock-builder off-ranking (window rule)**: sitting dispatches on the off-peak Ollama serving while `mock-builder`'s ranking still names ClinePass first in both periods — deviation recorded, as in U4a.

## Review

**Tier 2 round 1 — REWORK** (free lead `opencode/deepseek-v4.1-flash-free`, 2026-12-16). One P1, three P2s, twelve P3s.

- **P1 (blocking) — takeover copied the interpolated sample.** `takeover()` in `ComposeNoticeDialog.tsx` copied `composed.sample.sms.body` / `composed.sample.email.*`, which the server interpolates with the first audience member's real `firstName`/`fullName`/`memberNo`, baking one member's personal values into everyone's notice and into `sessionStorage` (FR-83/FR-16). The gate could not see it because both DOM mock `draftResult` and e2e fixture `composeDraftAnswer` made `sample` equal `document`. **Fixed:** copies `composed.document.*`; both fixtures now split `document` (atoms intact, only `{{reason}}` substituted) from `sample` (fully interpolated); tests assert the authored text carries the atoms and stored draft holds no sample values.
- **P2 — confirm-on-switch ignored taken-over text.** `selectOption` only counted typed reason sentences; a reason switch or switch to scratch silently replaced taken-over text. **Fixed:** any authored override asks before a switch; test keeps/replaces through the dialog.
- **P2 — `stale`/`sendFailure` survived leaving Review.** Back-then-forward from a stale review kept the banner and could send the older etag. **Fixed:** `applyComposed` clears `stale` and `sendFailure`; test proves the newer etag/document is sent.
- **P2 — Why-door reopen contract untested at page level.** **Fixed:** page-level DOM test proves cancel via the Why door → plan re-read once → composer remounts for the same date → Next enabled (proved by restore replay; the closed intermediate frame is not snapshotted).
- **Four P3s fixed:** `noReasonNotice` align to signed drawing 72 copy (non-retired; single sentence as drawn); `ChangeNoticesTab` empty-state copy only names Add notice when `canCompose`; `ComposeReviewStep` draws the `own` marker; `withPlanAvailability` boundary aligned to the server's strict `>`.
- **Remaining P3s (backlog):** `unknown_variable` field routing / malformed `?compose=` message; empty email body snaps to shared body; WhatsApp picker offers reminder-only names; render-phase `setTiming('now')`; Label vs Field spacing on Why; CancelOccurrenceDialog split wording.
- **Capture impact:** `notifications-compose-reasons-empty.png` re-shot to the drawing-72 copy (the previous baseline showed the drifted "live reason" wording). No other baseline moves (sample equals document for the current fixture stories).

**Tier 2 round 2 — ACCEPT** (fallback seat `ollama-cloud/deepseek-v4.1-flash:1214`, 2026-12-16; the free lead `opencode/deepseek-v4.1-flash-free` hit its usage limit on the re-review dispatch and was disabled for the day per the reviewer-pro rule). All round-1 P1/P2 findings are closed with honest external-behaviour tests: takeover copies the document (verified against `src/repos/notification-change-notices.ts` `document()` vs `sample()` — the document keeps atoms, the sample interpolates the first member); switch confirm covers authored overrides; stale clears on re-compose; Why-door page contract proven at page level. Four P3s match the signed drawing/spec. Three process P3s: backlog row owed for the deferred P3s (added here), ConfirmDialog's switch-to-scratch wording for a taken-over body ("sentence you typed" — added to the same backlog row), and this Review/Seat update.

Seat: consistent — round 1 by `opencode/deepseek-v4.1-flash-free`, round 2 fallback `ollama-cloud/deepseek-v4.1-flash:1214`; independent of the worker `ollama-cloud/deepseek-v4.1-flash:1017`.

## Mock sign-off

| Surface                             | Mock                                                                        | Capture                                                       | sha256              | Signer | Date       | Verdict |
| ----------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Composer — Why step (from a reason) | `mockups/notifications/31-notification-change-notice.png`                   | `ui/e2e/baseline/notifications-compose-why.png`               | `8e43ee8187d197db.` | owner  | 2026-12-16 | signed  |
| Composer — Why step (from scratch)  | `mockups/notifications/32-notification-change-notice-scratch.png`           | `ui/e2e/baseline/notifications-compose-scratch.png`           | `72f2a04fdf495bad.` | owner  | 2026-12-16 | signed  |
| Composer — Content step             | `mockups/notifications/56-notification-change-notice-content.png`           | `ui/e2e/baseline/notifications-compose-content.png`           | `08586b8167744c9b.` | owner  | 2026-12-16 | signed  |
| Composer — Review and send          | `mockups/notifications/57-notification-change-notice-send.png`              | `ui/e2e/baseline/notifications-compose-review.png`            | `4d4def12abd0762e.` | owner  | 2026-12-16 | signed  |
| Composer — WhatsApp pane            | `mockups/notifications/58-notification-change-notice-whatsapp.png`          | `ui/e2e/baseline/notifications-compose-whatsapp.png`          | `c51065ff6b11f64d.` | owner  | 2026-12-16 | signed  |
| Composer — Why before cancel        | `mockups/notifications/59-notification-change-notice-why-before-cancel.png` | `ui/e2e/baseline/notifications-compose-why-cancel.png`        | `1cd29ede13b502d1.` | owner  | 2026-12-16 | signed  |
| Composer — Review (kind warning)    | `mockups/notifications/60-notification-change-notice-review-kind.png`       | `ui/e2e/baseline/notifications-compose-review-kind.png`       | `bbb2f022e48cfcad.` | owner  | 2026-12-16 | signed  |
| Change notices tab — door           | `mockups/notifications/65-plan-change-notices.png`                          | `ui/e2e/baseline/notifications-plan-change-notices.png`       | `97a883ab4cfa1a98.` | owner  | 2026-12-16 | signed  |
| Door — dates menu                   | `mockups/notifications/70-plan-notice-door.png`                             | `ui/e2e/baseline/notifications-plan-notice-door.png`          | `006037a1caceb3ed.` | owner  | 2026-12-16 | signed  |
| Rail — cancelled-date disclosure    | `mockups/notifications/71-plan-cancelled-dates.png`                         | `ui/e2e/baseline/notifications-plan-cancelled-dates.png`      | `246c5ea05eb7e38c.` | owner  | 2026-12-16 | signed  |
| Composer — reasons empty            | `mockups/notifications/72-plan-notice-reasons-empty.png`                    | `ui/e2e/baseline/notifications-compose-reasons-empty.png`     | `05e7de1df903ca9d.` | owner  | 2026-12-16 | signed  |
| Composer — stale review             | `mockups/notifications/73-plan-notice-stale-review.png`                     | `ui/e2e/baseline/notifications-compose-stale.png`             | `0f2fb856eaa944b9.` | owner  | 2026-12-16 | signed  |
| Change notices tab — empty          | `mockups/notifications/74-plan-change-notices-empty.png`                    | `ui/e2e/baseline/notifications-plan-change-notices-empty.png` | `0109603d5d730a49.` | owner  | 2026-12-16 | signed  |

Mock coverage: claimed 13 · e2e-only 0 · deferred 0 · prose 0.

Captures are produced in Slice 5 against the built page; 31/57/58/60 moved only because the restored pager/combobox CSS reached their head.

## Verification

- Baseline on `bf02f57` (+ spec clarifications uncommitted): parent `verify:fast` **4/4 PASS**.
- Deps installed via the guard stamp in this worktree before the baseline.

- Slice 1 (dialog shell + Why step) parent gate: composer + EventDetailPage dom **78/78** (worker node lane 686).
- Slice 4 (doors: Add notice menu, AC-104 rail disclosure, cancel-success handoff via ?compose=) parent gate: composer + plan page + tab + event detail dom **148/148 passed** (worker full DOM 593, node 701).
- Slice 3 (Review and send: four renders, counts/off grammar, reach warning, timing control, send with refusal routing and the stale second-press) parent gate: composer + preview + wizard + event detail dom **134/134**.
- Slice 2 (Content step: named pager, four channel pages, takeover, WhatsApp pane, counters) parent gate:
  composer + preview dialog + slot wizard dom **58/58** in the parent run (worker reports composer 24/24 and the
  three suites 120/120 together); `ChannelRender` extracted at the preview renderers' second call site.

- Slice 5 (captures for the thirteen signed states + stale-banner shrink fix): parent `verify:fast` **4/4 PASS** (gate-run 2026-12-16T13:23:56.013Z); captures driven through the real UI, one writer per baseline, README rows/drifts reviewed §10a ACCEPT (fallback) and re-pinned.

- **Tier 2 fix batch** (after round-1 REWORK): worker node lane 701, full DOM lane 598, `notifications-plans.spec.ts` 9/9, and parent `verify:fast` **4/4 PASS** (gate-run 2026-12-16T19:51:29.317Z). `notifications-compose-reasons-empty.png` re-shot alone (capture suite, own build/preview, `-g` filter) to the signed drawing-72 copy; no other baseline moved.

- **Post-merge CI catch (ui-e2e):** `events.spec.ts` "Cancel on an occurrence row collects a reason and shows it in the row" still expected the dialog gone immediately after Cancel date; U4b's AC-62 cancel-success state holds it open with `Date cancelled`, the no-plan sentence and Close. Updated to assert the success state then Close; full `events.spec.ts` 19/19 locally.

gate-run 2026-12-16T07:41:24.925Z profile=fast steps=4/4 lines=4 bytes=960

## Acceptance

**ACCEPTED** — Tier 2 round 2 ACCEPT on the fallback seat `ollama-cloud/deepseek-v4.1-flash:1214` (free lead usage-limited), after one REWORK round whose P1 takeover privacy defect, three P2s and four P3s are fixed with tests (commit `015e715`). Backlog row added for the deferred P3s. Parent `verify:fast` 4/4 at `015e715`; full DOM lane 598; `notifications-plans.spec.ts` 9/9. Under the unattended authorisation the parent proceeds to push, PR and squash-merge once CI is green.
