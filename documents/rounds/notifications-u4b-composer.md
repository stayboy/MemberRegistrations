# Round — notifications-u4b-composer (U4b: the change-notice composer and its doors)

|                        |                                                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "all yes" to the U4b grill (2026-12-16) and "keep running that" (U4 task); spec clarifications pending approval                              |
| Base                   | `bf02f57`                                                                                                                                                 |
| Tier                   | 2 — new dialog surface with two wire writes, five mount points, session-storage draft module, mock refresh + catalogue pass; no migration, no wire change |
| Mode                   | `attended` (U4b grill accepted in full; revisions-tab redesign parked to backlog, not this round)                                                         |
| Worktree               | `notifications-u4b-composer` (this session) — sole checkout of `feat/notifications-u4b-composer` at open                                                  |
| Review rounds          | 0 build reviews yet; U4 grill (composer settlements) + U4b residual grill (8 questions, accepted) precede                                                 |
| Gate runs in parent    | 1 (baseline)                                                                                                                                              |
| Spec                   | FR-83 + AC-92 as amended through `ba356484…`; two clarifying sentences pending approval at `4c2fc48f…` (scratch entry, scratch inbox title)               |
| Workers                | `single`                                                                                                                                                  |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration)                                                   |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                    |

## Seats

| Seat         | Picked (local) | Period          | Class          | Candidate probed                        | Basis                                                                                                                                  |
| ------------ | -------------- | --------------- | -------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | off-peak        | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | Ranked off-peak lead; probed at build dispatch                                                                                         |
| reviewer     | pending        | peak + off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`     | Tier 2 code-review rule (free 1214 leads both periods; rung-disable on failure — free hit its limit once today, ollama 1214 behind it) |
| mock-builder | pending        | off-peak        | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` | Off-peak provider by the window rule (class ranking still names clinepass; deviation recorded, as in U4a)                              |

## Grill

| #   | Question           | Settled                                                                                                                                                                                                                                                          |
| --- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Mock refresh scope | Re-cut 31/32/56–60 backdrops to current page; re-cut 65 with door (list + empty); new 70 door-menu, 71 AC-104 expanded, 72 reasons-empty Why, 73 compose_stale re-review; no restored-draft state                                                                |
| Q2  | Send step          | Counts from page-held reads (Inbox = `counts.ussd`); `now` preselected, `with_plan` shows plan-level next send, disabled-with-reason at/after start; warning above counts, untouched line below; stale re-PUTs same draftId + second press, 422s mapped per page |
| Q3  | Content step       | Takeover takes the shared body (SMS ⇒ Inbox too); no takeover on `off` pages; scratch subject required, no Title field (inbox title = event name); WhatsApp via allowlist + ordered parameter names, no preselection; counters = sample counts                   |
| Q4  | Why step           | Reasons client-filtered non-retired, FR-83 comparator on stopped kinds; scratch entry always in dropdown, switching over typed text asks first; door = existing CancelOccurrenceDialog prefilled, reopens composer cancelled; Next gated on asserted fact        |
| Q5  | Doors              | General door from event-read occurrences (today-or-later, cancelled marked); AC-104 verb on disclosure + cancelled rows only; cancel-success handoff via `?compose=` consumed on mount                                                                           |
| Q6  | Draft persistence  | `sessionStorage` key `notification-compose:{eventId}:{date}`; entries only (draftId from open); restore re-composes; clear only on successful send; sweep past dates                                                                                             |
| Q7  | Wire check         | No migration, no wire gate: draft PUT, send POST, reasons, preview counts, suppressions, plan/event reads all exist; C1/C4/C6 covered by Q2/Q3 recommendations                                                                                                   |
| Q8  | Tier + sequencing  | Tier 2, serial single worker; slices shell+Why → Content → Review/send → doors → captures; sitting first                                                                                                                                                         |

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
- **Mock-builder off-ranking (window rule)**: sitting dispatches on the off-peak Ollama serving while `mock-builder`'s ranking still names ClinePass first in both periods — deviation recorded, as in U4a.

## Review

Pending build. Reviewer at close: `reviewer-pro` on free flash:1214 per the Tier 2 rule (rung-disable to ollama 1214 on free failure).

Seat: consistent — pending the close review; the reviewer seat stays independent of the worker.

## Verification

- Baseline on `bf02f57` (+ spec clarifications uncommitted): parent `verify:fast` **4/4 PASS**.
- Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-16T07:41:24.925Z profile=fast steps=4/4 lines=4 bytes=960

## Acceptance

Pending.
