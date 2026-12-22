# Round - member-reminder-calendar (round 2: member calendar in USSD + non-attended events)

|                        |                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — slice implemented and Tier 2 ACCEPT (2026-12-22); awaiting owner push/pr/merge words             |
| Tier                   | 2 — migration + wire contract + USSD flow + independent review                                          |
| Mode                   | `attended` (gates named by the owner's word; verbs wait for separate words)                             |
| Base                   | `21736e6` (merged `main` after PRs #386/#387)                                                           |
| Review rounds          | 1 (spec review of `member-notifications-spec`, ACCEPT at `1d6ea49`; spec APPROVED 2026-12-21)           |
| Gate runs in parent    | 1                                                                                                       |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED 2026-12-21)                    |
| Workers                | `single`                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (slice); parent opencode/muse-ember-1.1-free (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                       |

Worktree `wt-notif-r2`, branch `feat/member-reminder-calendar`, cut from `21736e6` (round 1 and the
seat-policy round are merged and their worktrees removed).

## Context

Build round **2 of 3** of the approved member-notifications spec. This slice makes the member's own
calendar real:

- **Non-attended events:** `eventType: 'attended' | 'non_attended'` (default `attended`);
  non-attended events carry stored `startDate`/nullable `endDate`/optional times and occurrences as
  **anchors only** (weekly Early Bird; per-member birthday occurrences generated from dates of birth,
  occurrence-scoped audience of one) — no roster, attendance, clock-in, headcount or codes, no
  attendance rows. Offerings expiry chain honours the effective end (attachment `availableUntil`,
  else terms, else event end; open-ended with occurrences uses the last non-cancelled occurrence);
  open-ended events listable for the periodic admin audit (no auto-expiry).
- **Member calendar in USSD:** Alert settings gains `3 Reminders` — upcoming pending pledge
  reminders across pledges (paginated to the screen budget), add / move date / change channel /
  cancel, each editable until sent; **five live (`pending`/`failed`) per pledge**, one per
  `(pledge, date, channel)`; supersede-style edits (cancel old + insert new, ledger `moved` with the
  superseded row id in `reason`) under the round-1 partial unique index; channels offered only when
  own-or-guardian destination resolves; officer move/cancel carry the mutes' authorisation pair;
  actor `member:<memberNo>`, source `ussd`.
- **Member-added event reminders:** sibling table `member_event_reminders` with live-row unique
  `(member_id, event_id, scheduled_for, channel) where status in ('pending','failed')`, five live
  per member per event, church template text only (no free member text), private to the member,
  dispatched through the same tick/gates/metering (`instance_ref = member_reminder:<id>`), listed in
  the same USSD calendar. Ledger gains `reminder_kind` `pledge|member` and `member_reminder:<id>`
  refs; purge erases the member's member-added rows, their ledger entries and birthday occurrences
  (PII erasure) — never the shared event.
- **Quiet hours:** two nullable columns `member_notification_settings.quiet_from` (time) +
  `quiet_hours` (integer 1–4, max four hours), interpreted in `church_timezone` and intersected with
  the church window; a due reminder inside the window is **held** to the first opening (recorded
  `held`, re-checked at dispatch), `starts`/`change` bypass; settable in USSD and by officers at the
  member's request. Round 1's dispatch then applies the hold (its skip-and-note clause retires).

Out of scope (round 3): admin USSD feature blocks (`ussd_feature_block_events`, menu filtering,
stale-session notice).

## Gates  must name

1. **Migration:** `events.event_type` (+ stored dates/times handling), birthday-occurrence
   generation, `member_event_reminders` (+ live-row unique), `member_notification_settings.quiet_from`
   / `quiet_hours`, ledger `reminder_kind` / `member_reminder:<id>` adjustments — additive, both
   drivers.
2. **Wire contract:** event routes carry `eventType` (and non-attended date semantics), officer
   reminder verbs, USSD flow responses — regenerated `openapi.json` where the read/write shape moves.
3. **USSD review:** the spec opens each build round under it; the USSD calendar/settings flow goes
   through the named review alongside the Tier 2 code review.

**Neither the migration nor the wire half may be dispatched until the owner's word names them**
(17); the USSD review runs in the round either way once named.

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                                                                               |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| worker           | 2026-12-21     | peak   | `worker-flash`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | free opencode 1214 rung failed today (usage limit, disabled for the day) → peak paid 1214 rung; owner's worker ranking (2026-12-21) |
| reviewer         | 2026-12-21     | peak   | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro`                     | peak reviewer is mimo pro (owner, 2026-12-21); probed in the seat-policy round today                                                |
| protected-writer | 2026-12-21     | peak   | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | peak provider order; needed for mock-claim catalogue additions (§10a)                                                               |

**Window flip:** out of peak at 18:00 local (owner, 2026-12-21 18:17). Rows above were written in
window; every dispatch after 18:00 picks from the **off-peak** ranking: worker `opencode 1214`
(disabled for the day) → `ollama-cloud/deepseek-v4.1-flash:1214` → `ollama-cloud/minimax-m3.1-flash`;
code reviewer (worker runs 1214) → the next non-1214 off-peak rung `ollama-cloud/deepseek-v4-pro:0813`;
protected-writer `ollama-cloud/deepseek-v4.1-flash:1017` → cline-pass; grill `ollama-cloud/deepseek-v4.1-flash:1017`
→ cline-pass. The `grill-flash` dispatch of this round was cut at the boundary on the cline-pass 1017
rung — recorded as a deviation beside the seat's round when it returns.

## Mocks (signed 2026-12-21)

Owner-signed states cut by the mock-builder seat (folders: `mockups/ussd`, `mockups/ussd/reminders`,
`mockups/v2-events`), after the owner's UX iterations: compact `33`; reminders **out of Settings** and
found from events (`10-activity-detail` `3 Reminders` → `63-event-reminders` → 64–68, quiet hours 70);
`63` single-context only; pledge reminders via `04 Offerings → 3 My pledges → 20b-pledge-detail →
2 Reminders → 69`. Group-folder convention `mockups/<set>/<group>/` adopted (R6 guard adapted in
`61e5956`). Catalogue entries appended by the protected-writer seat to `documents/mock-claims/ussd.json`
(11 states) and `v2-events.json` (3 states); §10a review on `ollama-cloud/deepseek-v4.1-flash:1214`
**ACCEPT**; hashes re-pinned in `documents/agents/protected-doc-reviews.json` in the same commit.

## Mock sign-off

| Mock                                                   | State                        | Coverage          | Basis                   |
| ------------------------------------------------------ | ---------------------------- | ----------------- | ----------------------- |
| `mockups/ussd/10-activity-detail.png`                  | activity-detail              | signed 2026-12-21 | gains 3 Reminders       |
| `mockups/ussd/20-my-pledges.png`                       | my-pledges                   | signed 2026-12-21 | Pick one to open        |
| `mockups/ussd/20b-pledge-detail.png`                   | pledge-detail                | signed 2026-12-21 | 1 Pay now / 2 Reminders |
| `mockups/ussd/reminders/63-event-reminders.png`        | event-reminders              | signed 2026-12-21 | single-event reminders  |
| `mockups/ussd/reminders/64-event-reminder-detail.png`  | event-reminder-detail        | signed 2026-12-21 | move/channel/cancel     |
| `mockups/ussd/reminders/65-event-reminder-add.png`     | event-reminder-add           | signed 2026-12-21 | add reminder            |
| `mockups/ussd/reminders/66-event-reminder-move.png`    | event-reminder-move          | signed 2026-12-21 | typed date move         |
| `mockups/ussd/reminders/67-event-reminder-channel.png` | event-reminder-channel       | signed 2026-12-21 | channel change          |
| `mockups/ussd/reminders/68-event-reminder-cancel.png`  | event-reminder-cancel        | signed 2026-12-21 | cancel confirm          |
| `mockups/ussd/reminders/69-pledge-reminders.png`       | pledge-reminders             | signed 2026-12-21 | one pledge's rows       |
| `mockups/ussd/reminders/70-quiet-hours.png`            | quiet-hours                  | signed 2026-12-21 | bounded window          |
| `mockups/v2-events/33-event-create-non-attended.png`   | 33-event-create-non-attended | signed 2026-12-21 | compact create          |
| `mockups/v2-events/34-event-detail-member-date.png`    | 34-event-detail-member-date  | signed 2026-12-21 | member-date detail      |
| `mockups/v2-events/35-open-ended-events.png`           | 35-open-ended-events         | signed 2026-12-21 | audit list              |

| `mockups/v2-events/01-events-list.png` | 01-events-list | signed 2026-12-22 | landing search/filters v17 |
| `mockups/v2-events/26-events-list-filtered-period.png` | 26-events-list-filtered-period | signed 2026-12-22 | filtered landing |
| `mockups/v2-events/33-event-create-non-attended.png` | 33-event-create-non-attended | signed 2026-12-22 | v7 wedding_on + venue rows (supersedes held v5) |
| `mockups/v2-events/36-event-detail-standing-add-occurrence.png` | 36-event-detail-standing-add-occurrence | signed 2026-12-22 | standing detail + add occurrence |
| `mockups/v2-events/37-event-plan-preview-member-date.png` | 37-event-plan-preview-member-date | signed 2026-12-22 | projected sends preview |
| `mockups/v2-shell/21-add-church.png` | 21-add-church | signed 2026-12-22 | Wedding on church step |
| `mockups/v2-shell/19-member-overview-collapsed.png` | 19-member-overview-collapsed | signed 2026-12-22 | Settings read-only subhead |
| `mockups/v2-shell/29-member-profile-history.png` | 29-member-profile-history | signed 2026-12-22 | profile-history card |
| `mockups/ussd/10b-activity-detail-non-attended.png` | activity-detail-non-attended | signed 2026-12-22 | announcement-only, no offerings |
| `mockups/ussd/reminders/63b-member-date-reminders.png` | member-date-reminders | signed 2026-12-22 | Stop toggle + read-only notices |
| `mockups/ussd/reminders/63c-event-reminders-muted.png` | event-reminders-muted | signed 2026-12-22 | muted 63 |

Mock coverage: claimed 22 (round-2 states signed 2026-12-21/22) · e2e-only 0 · deferred 0 · prose 0

## Grill

No new grill was planned: the frontier was settled by the spec round (R1 22 + R2 19 questions, owner
answers, approval 2026-12-21, including the two parent decisions confirmed inside approval).

**Superseded 2026-12-21 (owner):** the owner asked for a thorough grill on the life-events use case
(birthday was the spec's example, not the feature) — occurrences as the notification-management driver
for the `non_attended` class. The `grill-flash` seat wrote its own round
`documents/rounds/life-events-occurrence-grill.md` (20 numbered questions, recommendations + costs);
round 2 pauses before the worker dispatch until its answers land, then the spec is amended and
re-approved (behavioural change, §1/§2).

## Plan

**Facelift scope (owner, 2026-12-22):** UI audit of officer surfaces done; this round carries rows 1-5, 7, 8 — events landing search/filters/badges, event form type/source/anchor/open-ended + venue-keyed occurrence rows, event detail (non-attended presentation, add-occurrence, member-date attach refusal), open-ended audit page, wedding_on end-to-end + profile-history display, preview projected sends + instances grouping, settings read-only display. Officer reminder-verbs UI and sessionless-pledge redesign trail. Mock re-cuts signed before the worker builds each surface (Q6).

**Combined amendment (2026-12-22):** reminder-entry grill (Q1, Q3–Q12 yes; Q2 Profile direction) + funeral/wedding/naming grill (Q2–Q15 yes incl. `wedding_on`; Q5 profile-history direction; Q1 standing-event direction) drafted into the spec; §2 review on `ollama-cloud/deepseek-v4-pro:0813` REWORK (7) -> **ACCEPT**. **Owner approved the combined amendment 2026-12-22** ('Approve (Recommended)'). Next: mock re-cuts for signature (Q6), then the worker re-points USSD (event-first + Profile) and adds `wedding_on`, standing life events (venue+date key) and profile-history mapping; `33` v5 left as-is unsigned at owner's direction.

**Spec amendment (life-events grill answers Q1–Q20):** drafted in documents/specs/member-registrations-member-notifications.md; §2 review on ollama-cloud/deepseek-v4.1-flash:1214 REWORK (7 findings) -> REWORK (1 ordering contradiction) -> **ACCEPT** on the current bytes (2026-12-21). **Owner re-approved the amended spec 2026-12-21** ('Approve amended spec'); worker and mock-builder dispatched.

Owner names the three gates → mocks cut and signed (catalogue entries through `protected-writer` +
§10a) → worker implements the slice red-first → parent `verify:fast` + `smoke` (migration) → Tier 2
code review + USSD review → owner words for push/pr/merge.

## Verification

Base (branch cut from merged `main` `21736e6`, 2026-12-21):

gate-run 2026-12-21T17:46:59.232Z profile=fast steps=4/4 lines=4 bytes=911

Worker full runs: gate-run 2026-12-22T10:58:21.660Z profile=fast steps=4/4 (UI facelift pass;
ui typecheck/lint/format PASS, ui test 63 files / 770 passed, targeted DOM 274 passed; 2 pre-existing
TemplatePreview DOM failures in untouched tests noted); P2-fix run gate-run
2026-12-22T11:19:33.007Z profile=fast steps=4/4 lines=4 bytes=912.

Parent run: gate-run 2026-12-22T11:10:54.578Z profile=fast steps=3/4 — two 15 s load timeouts
(`notification-plan-materialisation`, `announce-once-migration`; 1995 passed / 2 failed / 82 skipped);
isolated re-run of both files: 2 files, 16/16 passed (2026-12-22). Parent `npm run smoke`: **PASS**
(compiled server on PGlite). Meta guards: protected-doc/seat 20/20; mock-claims + events-implementation
88/88 (before the slice commit).

## Acceptance

**ACCEPTED** by the parent at Tier 2 (2026-12-22) after independent review ACCEPT + confirmation. Migration, wire and USSD gates were named by the owner; spec amendments re-approved (2026-12-21 and 2026-12-22). Slice commit is the parent integration step now; push, PR and merge await the owner's words. Deferred: officer reminder-verbs UI (PATCH-only), sessionless-pledge redesign (row 6), members birthday-month filter (backlog), inbox 48/49 label re-cut.

## Review

Seat: consistent — Tier 2 review by `ollama-cloud/mistral-large-4` (off-peak `reviewer-pro` first rank
after the 2026-12-22 retirement of build `0813`), independent of the worker
(`ollama-cloud/deepseek-v4.1-flash:1214`): **ACCEPT** with one P2 (`wedding_on` projection counted 0) and
two P3 notes (name-regex life-event fallback; past-due pending rows hidden in USSD list filter). P2 fixed
red-first and confirmed **ACCEPT** on the fixed bytes. The named USSD review is satisfied by the same
Tier 2 pass over the USSD flow + signed USSD mocks.

## Deviations

- Off-peak reviewer lead changed mid-round: build `0813` retired for `ollama-cloud/mistral-large-4` (owner, 2026-12-22, commits `9553aaf`/`bb9f69c`); the Tier 2 review ran on mistral-large-4.
- Announcement-only events carry no mark column (owner note on Early Bird, 2026-12-22): no-offerings presentation follows from nothing attached; worker recorded the deviation.

- Opened directly on the owner's "go to round 2" (2026-12-21); round 1 and the seat-policy round were
  merged (#387, #386) and their round worktrees cleaned up first.
