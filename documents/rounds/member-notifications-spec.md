# Round - member-notifications-spec (member-chosen reminder calendars)

|                        |                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner directed a `to-spec` + grill pass on member notification schedules (2026-12-20); grill next |
| Tier                   | 1 — design/spec round; no code until the spec is approved                                                |
| Mode                   | `attended` (owner\'s answers settle the grill; approval is a separate word)                              |
| Base                   | `a3279be`                                                                                                |
| Review rounds          | 0                                                                                                        |
| Gate runs in parent    | 1                                                                                                        |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (DRAFT, this round)                       |
| Workers                | `single`                                                                                                 |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (spec synthesis, integration)`                             |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                        |

## Context

The owner asked (2026-12-20): a member who finds the notification schedule unsuitable — or who
needs more, at a paid request — should be able to define their own calendar for an event; a pledge
against an event offering or a standalone offering is the typical case where a member has a
preferred schedule. Direction: take this and the related earlier findings through `to-spec` and a
grill to identify missed features.

Findings the draft rests on (verified 2026-12-20 in the worker-crash round context):

- Pledge reminders are **inserted but never sent**: creation writes three SMS rows (−7d, due, +7d;
  past ones cancelled), officers can add deduped rows, the worklist reads `nextReminder` — and no
  dispatch path exists. `runNotificationTick` sweeps only slot instances and pending deliveries.
- The events-offerings spec already decides the shape: reminders at −7/0/+7, **opt-out and quiet
  hours** (Q6, NFR-8), delivery deferred to "the delivery integration" — this spec is that
  integration.
- Member-side controls partly exist: cadence (`all`/`essential`/`minimal`, officer-set in the
  drawer; the spec marks the member surface historical/superseded 2026-12-10), event/period mutes
  (30/90/365d, inbox still written), channel blocks self-service via USSD (N-10).
- **Personal notifications do not exist**: no per-member one-off reminder concept; per-member
  personalisation beyond the closed variable set is excluded; user-defined variables are a backlog
  row.
- The notifications spec explicitly excludes "Unifying the pledge `reminders` table or birthday
  wishes with this pipeline" — this spec keeps reminders their own rows and shares only the
  dispatcher seam, so it does not reverse that exclusion.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed | Basis                                 |
| ----------- | -------------- | -------- | ------------- | ---------------- | ------------------------------------- |
| grill-flash | pending        | off-peak | `grill-flash` | —                | Free rung first per class at dispatch |

## Grill

Seat: `grill-flash`, skill `grilling` loaded via `grill-me`. Owner answers; **yes** accepts the
recommendation and a **no** names the replacement. Nothing below is settled, and nothing in the
draft spec is approved by this round.

### Facts checked before the round (my job)

- **There is no event-less pledge.** `pledges.event_id` is `NOT NULL` (migration `set not null` at
  `src/db/migrations.ts:1838`), `PLEDGE_FROM` inner-joins `events` (`src/repos/pledges.ts:140-144`),
  and creation refuses an archived/purged member or a non-active/archived event
  (`src/repos/pledges.ts:288`, `768-770`). "Standalone" here means a **standalone event** (one-off,
  no recurrence), which still has an `event_id`. The draft's "standalone offering (no event session)"
  is a record the schema cannot hold.
- **`reminders` is narrower than the draft assumes.** `unique (pledge_id, scheduled_for, channel)`
  is a **full** unique constraint, so a cancelled or sent row blocks re-adding that date and channel
  (`src/db/migrations.ts:669`); channel check and `reminderChannelSchema` allow **`ussd`**
  (`migrations.ts:665`, `src/schemas/pledges.ts:7`) which the notifications spec says is not a
  delivery channel (N-5); there is no `created_by` column, and `addReminder` ignores the actor
  (`pledges.ts:608`). The routes are only `GET` and `POST /v1/pledges/{id}/reminders`
  (`src/routes/pledges.ts:83-95`) — no move, no cancel.
- **Pledges have no `cancelled` status.** Stored statuses are `pending|honored|dishonored`
  (`src/schemas/pledges.ts:5-6`); `honor` and `dishonor` never touch pending reminders, and
  `pledge_events.kind` allows only `created|honored|dishonored|reassigned` (`migrations.ts:650`). A
  reminder row has no reason column for its `cancelled`/`failed` state.
- **The tick does not know about reminders.** `runNotificationTick` sweeps due slot instances and
  pending deliveries only (`src/queue/handlers.ts:67-97`), fired every `NOTIFICATION_TRIGGER_MINUTES`
  (hosted default 15 min, `src/worker.ts:74-75`).
- **Quiet hours exist nowhere.** No column, field, glossary key or check in `src/` or any spec
  beyond events-offerings NFR-8/Q6 ("Reminders respect opt-out and quiet hours"). What does exist
  is a **church-wide send window** on `notification_defaults` (`send_mode always|window|daily`,
  default `window`; `send_from 08:00`, `send_to 20:00`, `send_hour 14:00`,
  `church_timezone Africa/Lagos` — `src/db/schema.ts:1146-1150`) applied at enqueue by
  `applySendPolicy` in church time (`src/domain/notifications/send-policy.ts:75-101`). Members have
  no timezone column; `member_notification_settings` carries only `cadence` (`schema.ts:1583-1606`).
- **Skip precedence and cadence are fixed.** `channel_blocked → event_muted → (narrowed) →
period_muted → cadence_filtered → no_contact` (`src/domain/notifications/skip.ts:68-85`);
  `essential` filters every `kind === 'reminder'`; there is no quiet-hours reason; mutes are scoped
  to an event or a period only.
- **No member-facing write surface is live.** Every notification-preference route is
  officer-addressed `/v1/members/{memberNo}/...`; no member bearer or web portal exists (the
  notifications spec lists a public member web portal and native app as out of scope). USSD is the
  only member self-service channel, it is disabled in production (service-plans SP-FR-4, SP-AC-6),
  and its alert settings carry mutes and blocked channels only (cadence retired 2026-12-10). USSD
  does create pledges and collects an expected date (`member-registrations-ussd.md:158, 418-426`).
- **The plan seam is cited wrongly and has no reminder admission point.** The allowance is SP-FR-3
  and its enforcement points in SP-FR-4 are exhaustively members, fan-out admission, AI and USSD
  session start; `SP-FR-8` is the `sms_max_segments` content seam, not the monthly allowance.
  `service_usage` rows are keyed on an `instance_ref` and reserved at fan-out; a reminder send has
  no reservation path, and `notification_messages.kind` is only `event|system`.

---

❓ **1.** - **Is the standalone-offering case dropped, with story 7 retargeted to a standalone event?**
Every pledge today belongs to an event, so there is no "no event session" pledge to give the same
calendar to. I recommend rewriting story 7 as "a member pledging against a standalone (one-off)
event gets the same reminder calendar as a recurring event's pledge", with one code path and no new
offering-without-event concept. A genuinely event-less donation is a different record shape and a
different spec.

➡️ Yes. Retarget story 7 to a standalone event; no event-less pledge case.

Cost: an owner who meant an offering that exists outside any event will not get it from this spec; that would need a pledge-shape change (nullable `event_id`, recipient resolution without an event, mutes with no scope) far larger than reminder dispatch.

---

❓ **2.** - **Is the officer portal the only v1 surface for member-chosen schedules, with member-facing
USSD/portal entries deferred?** The draft says members manage their calendar "where members already
manage themselves: the USSD settings flow ... and the member web surface when it lands", but USSD
alert settings only carry mutes and blocks, USSD is disabled in production, and there is no member
portal. I recommend: v1 edits go through the officer portal at the member's request (today the
pledge's reminder list is officer-only anyway), and any future USSD menu or member portal reuses the
same service and rules rather than inventing them here.

➡️ Yes. Officer portal edits at member request in v1; member-facing surfaces later against the same service.

Cost: the stories' first-person "I see / I change" verbs are mediated by an officer until a member surface exists; members cannot self-edit while USSD is off; a later USSD entry must fit the 182-byte screen budget and a future portal route will follow its own wire gate.

---

❓ **3.** - **Does a date-only reminder become due in church time and pass through the existing send
window?** `scheduled_for` is a date, the tick fires on `NOTIFICATION_TRIGGER_MINUTES` (15 min hosted),
and `applySendPolicy` already defers `reminder` sends to the church's `08:00-20:00` window (or
`send_hour` in `daily` mode) in `church_timezone`. I recommend: a reminder is due when
`scheduled_for` equals today in `church_timezone`; the tick enqueues it at the next tick and the job's
delivery time is the existing `applySendPolicy` result for kind `reminder`; no per-reminder time of
day is added.

➡️ Yes. Due on the church-time date, sent at the next church-window opening, no time field.

Cost: a member wanting a 06:00 alert cannot have one; a hosted deployment's 15-minute tick gives up to 15 minutes' latency; a member in another timezone gets the church's morning, not their own; a later per-reminder time needs a new column and a policy change.

---

❓ **4.** - **Are quiet hours a per-member nullable window on `member_notification_settings`, read in
church time?** There is nowhere to store them today and no member timezone. I recommend two nullable
`time` columns `quiet_from`/`quiet_to` on `member_notification_settings` (null or equal = off,
default off), interpreted in `church_timezone` and intersected with the church send window, settable
by an officer at the member's request now and by the member on a future surface. I would not invent a
member timezone or a per-member IANA zone.

➡️ Yes. Optional `quiet_from`/`quiet_to` on the settings row, church time, default off, intersecting the church window.

Cost: quiet hours mean the church's clock, so a member abroad cannot silence their own local night; a migration touches the settings table and both drivers; any later member-timezone feature has to reinterpret stored times.

---

❓ **5.** - **Do reminders hold through quiet hours rather than skip, and do change notices bypass
them?** The draft leaves hold-vs-skip open. I recommend **hold**: a reminder due inside the member's
quiet hours (or outside the church window) is enqueued with the next opening as its `startAfter` and
its row stays `pending`; nothing is silently dropped. It is skipped with a recorded reason only if
the pledge/member is no longer eligible at the opening (Q8, Q21). A change notice (`kind: 'change'`)
bypasses quiet hours exactly as it bypasses the church window.

➡️ Yes. Hold to the next opening, never skip in quiet hours, and change notices bypass both.

Cost: a reminder due at 23:30 arrives at 08:00 the next day and may land after the due date; if the member moves their quiet hours or a block before the opening the job must re-check at dispatch, not trust what was true at enqueue; the queue job must carry a recomputed `startAfter`, not just a date.

---

❓ **6.** - **Are existing member reminder rows exempt from cadence filtering, so `essential` and
`minimal` never suppress them?** Today `essential` filters every `kind === 'reminder'`, and
`minimal` keeps only `starts`/`last`. A reminder row exists only because the member (or an officer at
their request) asked for that reminder; filtering it would silently cancel the member's own request
with `cadence_filtered`. I recommend: cadence continues to filter church-generated event slot sends
(`reminder` slots in a plan) exactly as today, but a `reminder` row in the pledge/personal calendar
is never cadence-filtered; the member's own stop is cancelling the row.

➡️ Yes. Cadence filters platform event slots only; member-row reminders ignore cadence.

Cost: this reverses the draft's "cadence is unchanged and applies" sentence and story 11's "exactly as event notifications"; a member on `minimal` who set reminders receives them (which is the point), so the spec's description of what `minimal` means must be narrowed for reminders.

---

❓ **7.** - **Is the "stop for 30/90/365 days" promise replaced by cancelling rows, with no new mute
kind?** Stories 8 and 9 promise timed stops, while the draft's own decision says "a reminder-only
stop is a cancelled row, not a new mute kind". Both cannot hold. I recommend: no new mute kind and no
pause state — stopping reminders means cancelling the pending rows for that pledge (logged, permanent
for those rows), and the existing event/period mutes (with kind `reminder`) remain the only timed
silence for event-attached reminders. Stories 8-9 are reworded to that shape, or dropped.

➡️ Yes. Stop = cancel pending rows; no timed reminder pause kind in v1.

Cost: a member who wants silence for 30 days and then wants the reminders back must re-add them; the draft loses two promised durations; a later timed per-pledge pause would be a new mute scope with its own resolution rules.

---

❓ **8.** - **Do `honored`, `dishonored`, event cancellation/archive and pledge settlement cancel all
pending reminders of a pledge?** Today honour and dishonour leave pending reminders untouched, and
nothing else closes them. I recommend: every terminal pledge transition (including USSD redemption
and `settle`) and an event's cancellation/archive cancels every pending reminder row in the same
transaction, and the dispatcher re-checks pledge status and event status before sending, recording a
skip if it races. There is no "cancelled pledge" status to handle; the terminal states are the list.

➡️ Yes. Terminal pledge or closed event cancels pending rows in-transaction, and the dispatcher re-checks before sending.

Cost: `reminders` needs a reason for why a row is `cancelled` (a column or the Q12 event table), a migration must backfill the pending rows sitting on already-terminal pledges today, and an officer who dishonours a pledge can no longer rely on the reminder rows staying as they were.

---

❓ **9.** - **Is the edit model "supersede" and should the unique constraint become partial?** A date
change that cancels the old row cannot re-add the same date/channel later under today's full
`unique (pledge_id, scheduled_for, channel)`. I recommend: edits never rewrite history in place —
moving a date or channel cancels the old row and inserts a new `pending` row; cancelling leaves the
row `cancelled`; and the table constraint is replaced by a partial unique index on
`(pledge_id, scheduled_for, channel) where status in ('pending','failed')`, so history rows never
block a new row while a live duplicate still answers `409` as today.

➡️ Yes. Supersede-style edits and a partial unique index over live rows.

Cost: a migration drops the table unique and adds a partial index on both drivers; each change creates a row, so the list grows; a failed row still holds its date until retried or cancelled; the "duplicates stay refused" test now pins the partial index, not the old constraint.

---

❓ **10.** - **Is `ussd` removed from the reminder channel vocabulary?** The `reminders` check and
`reminderChannelSchema` admit `ussd`, which is an inbox body, not a delivery channel (N-5/SkipReason
`no_contact`). I recommend restricting reminder channels to `email|sms|whatsapp` in the schema, Zod
and a migration, refusing `ussd` at write.

➡️ Yes. Reminder channels are `email`, `sms`, `whatsapp` only; `ussd` is refused.

Cost: a migration alters a check constraint and any existing `ussd` reminder row (if one exists in a fixture or database) must be cancelled or mapped; a `reminderChannelSchema` narrowing is a wire-visible change that the OpenAPI snapshot will show.

---

❓ **11.** - **May officers move, add and cancel any member's pending reminders, and must officer
edits carry the authorisation pair?** Today officers can only add, and `addReminder` ignores the
actor; mutes and blocks already record `authorisedVia` (`in_person`/`phone`) and `reference` for
officer-made rows. I recommend: officers get move, add and cancel on any pending row; an
officer-made edit carries the pair (required on the new move/cancel routes and, where supplied, on
add); sent and cancelled rows are immutable; the actor for a future member USSD edit is
`member:<memberNo>` with source `ussd`.

➡️ Yes. Officers can move/add/cancel pending rows, with the same authorisation pair as mutes.

Cost: the existing `POST /v1/pledges/{id}/reminders` wire gains optional pair fields and the new move/cancel routes widen the OpenAPI snapshot; requiring the pair adds friction for an officer fixing a typo; officer reshapes of a member's schedule become an explicit audited act, not a silent one.

---

❓ **12.** - **Do all reminder actions live in a new append-only `reminder_events` table, not in
`pledge_events`?** Story 18 wants member edits in the pledge history and story 24 wants every send,
skip and failure recorded with its reason. `reminders` has no actor, no reason and no timestamps
beyond `sent_at`; `pledge_events.kind` is a closed check and is pledge-level. I recommend one
append-only `reminder_events` table (`reminder_id`, `pledge_id` nullable, `member_id`, `kind` in
`created|moved|cancelled|held|sent|failed|skipped|retried`, `scheduled_for`/`channel` snapshot,
`actor`, `source`, `reason`, `at`), with the `reminders` row holding current state; the pledge
history view joins it rather than `pledge_events` gaining reminder kinds.

➡️ Yes. One append-only `reminder_events` table; the reminders row keeps current state only.

Cost: a new table and migration (both drivers), a join in the officer history view, and a second event vocabulary beside `pledge_events`; default rows created at pledge creation need a `system` actor; tests must assert both the row state and the event.

---

❓ **13.** - **Do personal reminders live in a sibling table rather than nullable-pledge `reminders`
rows?** The draft leaves the choice to the grill. I recommend a separate `member_reminders` table
(`member_id`, `scheduled_for`, `channel`, `template_id`, `status`, `sent_at`, ...) with its own
append-only events, sharing the tick handler, send adapters and skip evaluation through one common
function. A nullable `pledge_id` would weaken the unique constraint, mix financial history with
private self-notes, and force every pledge read to filter nulls.

➡️ Yes. Sibling `member_reminders` table sharing one dispatcher seam and gates.

Cost: two repositories and two sources in the tick, one shared send function to test across both; a reviewer will ask why one pipeline is not unified (the notifications spec's exclusion still governs, so the share is the tick handler and gates only); officer list views must not silently include personal rows.

---

❓ **14.** - **Is personal-reminder text a closed set of church-authored templates in v1, with no free
member text?** Free member-authored text makes the church's sender emit arbitrary text, is a
moderation/compliance surface, and interacts badly with guardian routing. I recommend a closed list
of neutral church-authored texts (stored as defaults or a code constant set, e.g. "Tithe reminder",
"Offering pledge reminder", "Prepare your contribution", "Pray and prepare"), chosen by the member
or an officer at their request; free text is deferred behind a moderation design.

➡️ Yes. Closed church-authored template list in v1; member free text deferred.

Cost: story 13's "with my own words" is descoped and the owner may want it; a defaults editor or a migration seeds the list; the list itself is copy the owner should pick; when free text is added later it needs its own approval and moderation story.

---

❓ **15.** - **Is there a cap of five live personal reminders per member, with one pending per
date and channel?** Without a cap a member can mint unlimited outbound messages at the church's
cost. I recommend at most five personal reminders in `pending`/`failed` per member at once and one
per `(member, scheduled_for, channel)` (409 on duplicate, `422` naming the cap when full), enforced
under a member-row lock in one transaction on both drivers; sent and cancelled rows do not count.

➡️ Yes. Five live personal reminders per member; one pending per date and channel; refused over the cap with copy.

Cost: an arbitrary number that will be wrong for someone and needs owner tuning; a concurrency path needs a lock and a two-driver test; the cap copy has no home yet if no member surface exists (Q2), so it appears in the officer error and later USSD/portal text.

---

❓ **16.** - **Do personal reminders route through the existing own-then-guardian destination
resolution, with the closed template making that safe?** Story 14 wants personal reminders "mine
alone" and story 23 wants guardian routing; under V2 every authenticated officer can read every
member's record, so "no officer can read my list" cannot be true as written. I recommend routing
personal reminders like any other send (own contact first, guardian chain up to three links) and
withholding nothing from a guardian beyond the closed template (Q14), wording story 14 as "not
broadcast, not shown on another member's record; officers see it as they see any member field".

➡️ Yes. Same own-then-guardian routing; closed template; story 14 reworded to V2's open register.

Cost: a guardian sees that a personal reminder exists and its template text; the "mine alone" privacy promise is reduced to closed wording; refusing guardian routing would leave a minor member unreached and contradict story 23 and MR-40.

---

❓ **17.** - **Do event/period mutes apply to pledge reminders but not to personal reminders?**
Pledge reminders belong to an event (`pledge.event_id`), so an event mute or a period mute covering
that date can be evaluated with kind `reminder`. Personal reminders have no event or period, so
there is nothing to scope a mute to. I recommend: pledge rows evaluate `channel_blocked`,
`event_muted`, `period_muted`, quiet hours and `no_contact` (not cadence, Q6); personal rows
evaluate `channel_blocked`, quiet hours and `no_contact` only; no new "all reminders" mute kind.

➡️ Yes. Event/period mutes gate pledge rows only; personal rows gate on channel block, quiet hours and destination.

Cost: the draft's "pledge/personal reminders honour them" sentence is corrected, and a member who muted an event expecting silence still receives personal reminders unless they block the channel, set quiet hours or cancel the row; silencing personal reminders by time-of-day needs quiet hours.

---

❓ **18.** - **Does a dispatched reminder also write a `notification_messages` inbox row?** The inbox is
the only durable member-visible message record; event sends write it even when muted or blocked, and
`notification_messages.kind` is only `event|system`. I recommend: a reminder that reaches the inbox
step writes one inbox row (new `kind = 'reminder'`, extending the check constraint; title the church
label, body the template text), skipped-by-mute/blocked sends still write it per the existing rule,
and a reminder refused by `no_contact` or a terminal pledge does not.

➡️ Yes. Sent and gated reminders write an inbox row under a new `reminder` kind; no-contact/terminal ones do not.

Cost: a migration extends the kind check and the USSD inbox renderer needs a `reminder` item; inbox volume grows with reminders; the calendar and what the member reads in USSD are now two views of the same fact and can disagree if either write fails.

---

❓ **19.** - **Is a reminder send a new metered admission point against the plan allowance, with no
paid member request?** The draft cites SP-FR-8 (the `sms_max_segments` seam) and promises a shortfall
message, but SP-FR-4's enforcement points do not include reminders and no reservation path exists.
I recommend: remind dispatch becomes a fifth SP-FR-4 admission point — before enqueue, reserve one
`channel_out` unit on the reminder's channel with `instance_ref = reminder:<id>` (or
`member_reminder:<id>`) against the current UTC month; if the channel's allowance is exhausted,
do not enqueue, record a `plan_allowance` skip with the shortfall on the officer surface and the
member's calendar, and never bill the member. "Paid request" wording is removed (plan billing is
parked in service-plans).

➡️ Yes. Metered reservation before enqueue, refusal with a visible `plan_allowance` skip, no member charge, no "paid" promise.

Cost: SP-FR-4 is owner-approved, so this is an amendment with its own re-approval; a church at its monthly cap stops sending member reminders, which needs copy on two surfaces and a support story; reservation finalisation for reminder rows must count only `sent`; the `instance_ref` scheme is a new ledger shape.

---

❓ **20.** - **Is a failed reminder recorded and retried only by an officer's explicit `Retry` verb,
not silently re-sent?** A timeout from a provider is ambiguous (it may already have delivered), so
automatic retry can double-send. I recommend: a failed send writes `failed` with its reason to
`reminder_events`; the tick does not auto-retry; an officer `Retry` on a failed row resets it to
`pending` and re-enqueues once (recorded), with no member retry.

➡️ Yes. Failed rows wait for an explicit officer retry; no automatic re-send beyond the queue's own policy.

Cost: a provider outage leaves failed rows until someone clicks, so story 17's "retryable" needs a visible list and verb; the queue's built-in attempts must be capped or disabled for this job kind so it does not contradict the rule; a retry after an ambiguous timeout can still double-send.

---

❓ **21.** - **Do archive and purge close a member's reminders, with dispatch re-checking member
status?** Nothing today touches reminder rows on archive or purge. I recommend: archiving a member
cancels their pending pledge and personal reminders (reason `member_archived`); purging erases
personal reminders and their events (PII erasure, added to the member-record purge set); pledge
reminder rows stay with the pledge history but are cancelled and never dispatched; the dispatcher
re-checks archived/purged/member status at send; unarchiving does not restore cancelled rows.

➡️ Yes. Archive cancels pending reminders; purge erases personal rows and never sends pledge rows; unarchive does not restore.

Cost: the member-record spec's purge set (MR-53) gains a table and needs its own amendment; a purged member still has pledge reminder history rows, which must be clearly non-dispatching; an unarchived member has to re-add their reminders; two-driver tests for purge are required.

---

❓ **22.** - **Are "read/done" states and stored reminder previews dropped, leaving one reminder
status lifecycle?** Story 22 asks to mark a "reminder preview" read or done, but no decision defines
that state, and `reminders.status` is `pending|sent|failed|cancelled`. I recommend no read/done
status: a reminder is cancelled if the member has acted, and the preview is the rendered template
shown before saving (as the change composer previews), never stored. A member calendar read (when a
surface exists) assembles upcoming rows with their status.

➡️ Yes. Drop read/done states and stored previews; one `pending|sent|failed|cancelled` lifecycle, preview is a render only.

Cost: story 22 is removed; a member who has acted early still receives the reminder unless they cancel that row; the officer UI gets no "acted on" flag and must rely on the pledge status instead.

### Owner directions (2026-12-21) — amendments before regrill

- **Pledge stays against an event (Q1 confirmed and extended).** Offerings are only relevant in an
  event. The "standalone" case is a **non-attended event**: an admin-created event type for things
  like a long-running building project (funds/offerings attached over its life) or an Early Bird
  Sunday (members in by 07:00; reminder the day before). Every notification belongs to an event —
  attended or non-attended; there is **no notification without an event**.
- **Announcement shape for non-attended events:** announced to first receivers, then reminded
  subsequently (announce → reminder sequence), admin-created custom events included.
- **Quiet hours shorter, never perpetual (Q4/Q5 amended):** the quiet window must be bounded and
  short — no open-ended/perpetual quiet-hours window.
- **Member self-service lives in the USSD application (Q2 reversed).** Member calendar edits are
  self-service USSD actions, not officer-mediated. **Admins may block certain USSD features for
  budget reasons** — a new feature that itself needs interview and grilling.
- **Q10 clarified by the owner:** reminders are still seen in the inbox (the Q18 inbox row).
  Removing `ussd` from the reminder _delivery-channel_ vocabulary does not remove inbox visibility.

Regrill round 2 settles: the non-attended event type, the USSD self-service surface, admin USSD
feature blocking, bounded quiet hours, and what remains of "personal reminders" when every
notification needs an event.

## Plan

Grill → amend spec → reviewer pass → owner approval → build rounds (dispatch first, then member
schedule editing, then personal notifications) each behind their own gates.

## Verification

Round open: the branch passes the docs gate before the grill dispatches.

gate-run 2026-12-20T05:21:52.968Z profile=docs steps=4/4 lines=4 bytes=733

## Acceptance

Pending.

## Review

Seat: pending — the spec review follows the grill answers.

## Deviations

- Opened on the owner\'s 2026-12-20 direction. Code work elsewhere (worker-crash round) continues
  independently; this round is design-only until approval.
