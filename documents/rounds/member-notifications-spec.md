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

### Round 2 (regrill)

Seat: `grill-flash`, skill `grilling` loaded via `grill-me`. This round builds on the owner
directions of 2026-12-21 above. **Yes** accepts the recommendation; **no** names the replacement.
Nothing below is settled.

#### Facts checked before round 2 (my job)

- **Events cannot exist without occurrences today.** `POST /v1/events` requires at least one
  `occurrences`, `recurrence` or `period` entry (`src/schemas/events.ts`, `src/repos/events.ts`);
  `startDate`/`endDate` are derived from `event_occurrences`, not stored on `events`. The only
  non-attendance flag is `tracksMembers: false`, which is a **headcount-only attended event** and
  still has occurrences. There is no `eventType` field and no admin role: any bearer-authenticated
  officer can create an event.
- **Offerings attach at event level and require an event end date.** `attachToEvent` refuses an
  archived event, an all-cancelled event and an event whose derived end date is in the past;
  `availableUntil` on the attachment must be on or after that event end. Effective expiry is
  `attachment.availableUntil ?? terms.availableUntil ?? event end`. Gifts require a
  `sessionDate` that is a non-cancelled occurrence; pledges may omit `sessionDate`, but when it is
  supplied it must be an occurrence. Offering exceptions and per-session offering counts are keyed
  to occurrence dates.
- **Plan slots already have occurrence-free anchors.** `announce` allows `revision`/`event_start`,
  `reminder` allows `event_start`/`occurrence_start`/`event_end`, `starts` allows
  `occurrence_start`, and `last` allows `occurrence_end`/`event_end`. `revision` resolves to "now";
  `event_start`/`event_end` resolve from the event's dates/times. Publish and plan opening still
  refuse an event with no future **occurrence** (`event_has_no_future_occurrence`), and there is no
  rule that an announce must precede a reminder. Cadence is evaluated per occurrence, with
  first/last instances standing in when the plan has no `starts`/`last`.
- **USSD has one menu tree and tight budgets.** Screens are capped at 182 characters (Nalo 120),
  digit keys only, sessions idle-expire after 3 minutes, and `ussd_sessions` stores no completion
  state. Notifications opens the inbox; `8 Alert settings` offers only `1 Muted items` and
  `2 Blocked channels`. There is no reminder calendar and no quiet-hours screen. Feature-level
  blocks do not exist: `USSD_ENABLED` is a whole-app switch, and the service-plans spec's USSD
  meter is a monthly session-start cap (`channel_in`) whose writer is not built.
- **Inbox kinds are closed.** `notification_messages.kind` is `event|system`; `event` requires
  both `instance_id` and `event_id`, `system` requires both null. USSD renders an `event` row with
  `2 Mute event` and, when the event has a live period, `3 Mute period`; a `system` row has no mute
  action. Existing event-plan reminder sends are `kind = 'event'` with `slotKind = 'reminder'`.
  There is no reminder kind for row-based pledge reminders.
- **Personal reminders still do not exist.** There is no personal-reminder table; round 1 proposed
  a sibling table. `pledges.event_id` is `NOT NULL`; `reminders` has no dispatch path, allows the
  `ussd` channel, has a full unique constraint, and has no actor or reason column (round 1 facts).
- **The service-plan gate is not a feature gate.** SP-FR-4 enforcement points are members, channel
  fan-out, AI and USSD session start; there is no feature-level entitlement. USSD is billed per
  session by carriers, so hiding one menu feature does not by itself reduce a member's session
  charge; only the whole-app off switch or the session cap does.

---

❓ **R2-1.** - **Is the non-attended event a distinct event type with explicit dates and no
occurrences?** A non-attended event needs a shape that the current occurrence-backed event cannot
hold. I recommend adding `eventType: 'attended' | 'non_attended'` (default `attended`) to events.
A non-attended event carries required `startDate`/`endDate`, optional `startTime`/`endTime`, the
usual name/description/audience, and **no `event_occurrences`**; it has no roster, attendance,
clock-in, headcount, codes or venue roster. Its lifecycle is the same draft → active → archived,
and any authenticated officer creates one through the existing event create route (V2 has no admin
role). `tracksMembers: false` stays the attended headcount-only type, not a synonym.

➡️ Yes. Distinct `eventType`; non-attended events carry explicit dates and no occurrences; any
authenticated officer can create one.

Cost: a migration, schema, wire and UI branch; every range read that derives start/end from
occurrences must use the stored dates; event cards, calendar and Activities need a non-attended
presentation; if the owner wants admin-only event creation, that needs a new role/RBAC design.

---

❓ **R2-2.** - **Must a non-attended event have a finite date range, with no open-ended event?** A
long-running building project could otherwise be unbounded, which leaves offering expiry and the
plan future gate undefined. I recommend `startDate` and `endDate` are both required (the end may
be far in the future and extended by editing), with optional `startTime`/`endTime` for deadline
events such as Early Bird Sunday. No null/endless event.

➡️ Yes. Finite required start/end dates; optional times; no open-ended non-attended event.

Cost: an open-ended project needs an end date and an extension edit; if the owner later wants an
open-ended event, the offering expiry chain and plan future gate need explicit null-end rules.

---

❓ **R2-3.** - **Do non-attended events reuse event-level offerings and allow gifts/pledges
without an occurrence date?** I recommend reusing `event_offerings` at the event level with the
same attach/detach verbs and effective expiry chain (attachment `availableUntil`, else terms
`availableUntil`, else event end), with attachment `availableUntil` on or after the event end. For
gifts and pledges on a non-attended event: no occurrence check; a contribution's `sessionDate` is
the gift date (today UTC when omitted) and stays `NOT NULL`; a pledge's `sessionDate` may be null.
Detach and offering expiry block only new gifts/pledges; existing pending pledges survive. There
are no per-session offering counts or date exceptions on a non-attended event because it has no
occurrences.

➡️ Yes. Reuse event-level offerings; no occurrence check for non-attended gifts/pledges; gift
date for contributions, optional `sessionDate` for pledges; expiry/detach block new gifts only.

Cost: contribution and pledge repositories gain an event-type branch; wire semantics for
`sessionDate` differ by event type; offering counts and exceptions are unavailable on non-attended
events; stats and landing queries aggregate by event; both drivers need tests.

---

❓ **R2-4.** - **Do non-attended plans use only revision/event-start/event-end anchors, with no
occurrence anchors or `starts`?** Existing slots can already resolve without occurrences. I
recommend non-attended plans allow `announce` on `revision`/`event_start`, `reminder` on
`event_start`/`event_end`, and `last` on `event_end`; refuse `starts` and all
`occurrence_start`/`occurrence_end` anchors. Replace the publish/opening future check with "the
event's end date is today or later" for non-attended events; `revision` still resolves to "now",
and `event_start`/`event_end` use the stored dates/times. Offsets remain minutes, including
negative days (for example `event_start -1440` is the day before).

➡️ Yes. Only revision/event-start/event-end anchors for non-attended events; no `starts` or
occurrence anchors; future check uses the event end date.

Cost: the plan validator, repository, preview, UI and `materialisePublished` branch by event type;
templates mixing occurrence anchors and event anchors cannot open on non-attended events; there is
no per-occurrence repetition or `starts` kind; an `event_start` slot already in the past is refused
or dropped as today.

---

❓ **R2-5.** - **Is a "first receiver" every member eligible for the event's first announce slot,
and must the first announce precede every reminder on a non-attended event?** I recommend "first
receiver" means every member resolved from the event audience at the first announce slot's send
time — no RSVP, response or attendance filter exists. For non-attended events require at least one
`announce` slot and require the first announce's resolved send instant to be strictly earlier than
every reminder's resolved send instant; refuse opening/publishing with a new code if a reminder
precedes the first announce. Reminders go to the same resolved audience. Attended events keep their
existing plan rules.

➡️ Yes. First receiver = first-announce audience; require an announce and first-announce-before-
first-reminder for non-attended events.

Cost: reminder-only templates cannot be used on non-attended events; a new refusal code, copy and
tests are needed; there is no "only members who have not responded" targeting; members who already
gave still receive pledge reminders unless they cancel them; the church send window can defer both
announce and reminder to the same opening, so a later check may need to compare delivery times if
strict delivery order is required.

---

❓ **R2-6.** - **Does cadence evaluate per event frame for non-attended events, with mutes and
blocks unchanged?** I recommend cadence use the event as the frame when there is no occurrence:
`essential` filters `reminder`; `minimal` keeps `starts`/`last`, or the first and last
event-anchored instances when those kinds are absent. Event and period mutes and channel blocks
apply exactly as today; change notices bypass them.

➡️ Yes. Cadence per event frame for non-attended events; mutes and blocks unchanged.

Cost: the cadence helper is occurrence-oriented and fan-out must compute event-frame first/last;
`minimal` may receive only the first and last sends; a member who muted the event gets no reminder
unless they unmute; with `starts` unavailable the `minimal` fallback depends on first/last
instances.

---

❓ **R2-7.** - **Is Early Bird Sunday a non-attended single-moment event, not an attended
occurrence, unless the church needs attendance or clock-in?** I recommend Early Bird Sunday be a
non-attended event with a start date and `startTime` 07:00 (end time optional), no roster or
attendance, an announce at `revision` or `event_start`, and a reminder at `event_start -1440`
(the day before). If the church wants to track who clocked in or was present by 07:00, it should
instead create an attended event with a 07:00 occurrence. No conversion between types.

➡️ Yes. Early Bird Sunday is non-attended unless attendance/clock-in is required; a 07:00 start
time anchors the day-before reminder.

Cost: "members in by 07:00" is not tracked as attendance; the reminder is delivered at the next
church window or after quiet hours, not guaranteed at 07:00; switching to an attended event later
means creating a new event.

---

❓ **R2-8.** - **Are standalone personal reminders dropped, with every reminder event-backed?** Under
"no notification without an event", a private reminder unrelated to any event cannot exist. I
recommend dropping `member_reminders` and the personal-reminder stories (13 and 14) from v1: all
reminders attach to an event — pledge reminders through `pledge.event_id`, event reminders through
the event's plan. An admin can create a non-attended custom event when the church wants a nudge
about something; there are no member-created events or private member reminders in v1.

➡️ Yes. Drop standalone personal reminders; every reminder is event-backed; admins may create a
non-attended event for a church-wide nudge.

Cost: a member cannot set a private one-off nudge; the personal-reminder cap, closed template list
and personal guardian-routing work disappear; the "whole calendar" story covers only event and
pledge reminders; if a private reminder is wanted later, it needs an event-backed design; the
member's alternative today is their phone or the office.

---

❓ **R2-9.** - **Does the USSD reminder calendar live at Notifications > Alert settings > 3
Reminders and list only member-editable pledge reminders?** I recommend adding `3 Reminders` to
Alert settings beside `1 Muted items` and `2 Blocked channels`. It lists the member's upcoming
pending pledge reminders across their pledges, paginated at three rows on 182 and two on 120,
showing offering/pledge, date and channel; selecting one opens its detail and actions. Event-plan
reminders stay plan-owned and are not listed or edited here; members control them through the
existing event/period mutes and channel blocks.

➡️ Yes. Alert settings gains `3 Reminders`; it lists and edits only pending pledge reminders;
event-plan reminders stay plan-owned and mute-controlled.

Cost: new USSD states, glossary keys and services; a member cannot edit an event-plan reminder
schedule; event reminders are managed only through the inbox, mutes and blocks; the 182/120 budget
limits rows per screen.

---

❓ **R2-10.** - **Can a member add, move, change channel and cancel pending pledge reminders in
USSD, under a five-live-reminder cap per pledge?** I recommend the member can add a reminder,
move its date (`DDMMYYYY`), change its channel and cancel it while it is pending. The channel menu
offers only channels with a resolvable own-or-guardian destination, with SMS as the default when
available. Cap live (`pending`/`failed`) reminders at five per pledge across member and officer
edits, one per `(pledge, date, channel)`; sent and cancelled rows are immutable; an add over the
cap is refused with a glossary notice. No free text and no template choice.

➡️ Yes. Add/move/change-channel/cancel pending pledge reminders in USSD; five live reminders per
pledge; destination-aware channel menu; immutable sent/cancelled rows.

Cost: several new states, screens and services; the cap is an arbitrary number the owner may tune;
available channels depend on the member's contacts; the three-minute idle expiry may force a
member to re-enter a long edit; no editing after send.

---

❓ **R2-11.** - **Are quiet hours one daily window of at most four hours, off by default, in church
time, set by start time and length?** The owner's direction rules out an open-ended or perpetual
window. I recommend one daily quiet window per member, maximum four hours, default off, interpreted
in `church_timezone` (default `Africa/Lagos`), set as a start time plus a length of one to four
hours. No member timezone, no all-day window, and no window that repeats without a bound; the
setting persists until changed and is settable from USSD Alert settings and the officer surface.

➡️ Yes. One daily window, max four hours, default off, church time, start time + 1–4 hour length;
no member timezone or all-day window.

Cost: a member abroad uses the church's clock; four hours may not cover a full night; a migration
touches the settings table on both drivers; a later member-timezone feature reinterprets stored
times; four hours is an arbitrary cap.

---

❓ **R2-12.** - **Do quiet hours hold to the next opening rather than skip, and do `starts` and
`change` bypass them?** I recommend **hold**: a reminder due inside quiet hours or outside the
church send window is enqueued for the first instant outside both, recorded as `held`, and
re-checked at dispatch for blocks, mutes, terminal state and current quiet hours. If the pledge or
event is terminal or archived before the opening, skip with the recorded reason. `change` notices
and `starts` alerts bypass quiet hours as time-critical sends; `announce`, `reminder` and `last`
are held.

➡️ Yes. Hold to the next opening outside both windows, re-check at dispatch, and let `change` and
`starts` bypass quiet hours.

Cost: a `starts` alert can arrive during quiet hours; holding can push a reminder past its due
date or the event start; the queue job must carry a recomputed `startAfter` and re-check state at
dispatch; a new `held` event/reason and send-policy branch are needed.

---

❓ **R2-13.** - **Do existing opt-outs remain the only timed stops, with USSD row-cancel for a
specific reminder?** I recommend no new reminder-pause kind: stopping a specific reminder means
cancelling its pending row, while the existing event/period mutes (30/90/365 days) and channel
blocks remain the timed opt-outs, managed from the inbox and Alert settings. Alert settings gains
Reminders and Quiet hours beside Muted items and Blocked channels. There is no one-key "stop all
reminders" in v1.

➡️ Yes. Cancel a row to stop that reminder; existing mutes and blocks remain the timed opt-outs;
Alert settings gains Reminders and Quiet hours.

Cost: a member wanting a 30-day pause must cancel and re-add; there is no one-key stop-all; mutes
still let change notices through; cancelling a row is permanent for that row; an event mute also
stops that event's plan sends.

---

❓ **R2-14.** - **Is any authenticated officer the "admin" for USSD feature blocks, with a required
reason and append-only audit?** V2 has no per-officer authorization and no admin role. I recommend
keeping it that way: any bearer-authenticated officer can set a church-wide USSD feature block,
with a required reason; a current-state table plus an append-only `ussd_feature_block_events`
table records feature, blocked/unblocked, actor, reason and timestamp, readable on the officer
settings surface. Member routes stay unchanged.

➡️ Yes. Any authenticated officer may block features; church-wide setting; required reason;
append-only audit; no new role.

Cost: any officer can block features, with no separation of duties; two tables and a migration;
if true admin-only control is wanted, a separate role/RBAC design is needed.

---

❓ **R2-15.** - **Are the blockable USSD features only the seven top-level domains, hidden from
the menu with a stale-session notice?** I recommend the blockable set be the seven top-level
domains: Offerings, Activities, Attendance, Welfare, Notifications, Profile and Register. No
per-action granularity in v1. A blocked domain is omitted from the main menu (the remaining keys
renumber); a stale session that submits an action inside a now-blocked domain returns a glossary
notice, `error.feature_blocked` ("Not available. Ask the office."), and returns to the main menu.
The budget reason is not shown to the member.

➡️ Yes. Seven top-level blockable domains; hidden from the menu; stale actions get the
"Not available. Ask the office." notice; no budget detail shown.

Cost: the church cannot block only Give/Pledge/Welfare Subscribe while keeping read-only views;
blocking Notifications removes the inbox and reminder calendar; the menu layout varies by
configuration; stale-session guards and every-config screen tests are needed; members may not know
why a feature disappeared.

---

❓ **R2-16.** - **Is a USSD feature block a manual policy switch independent of service-plan
limits?** The service-plans spec has only per-channel monthly caps, and its USSD meter is a
session-start gate that is not built; carriers bill USSD per session, not per feature. I
recommend feature blocks be a manual church-wide policy switch, independent of plan caps. The
USSD monthly session cap remains a separate SP-FR-4 gate at session start when its writer is
built; no automatic block at 80% or 100%; a feature block creates no allowance or refund; the
whole-app `USSD_ENABLED` switch remains the only global off switch.

➡️ Yes. Manual church-wide feature blocks, independent of plan caps; no automatic blocking;
session cap remains a separate gate.

Cost: budget control is manual and coarse; a church at its session cap still refuses all USSD
sessions; automatic plan-driven feature degradation is deferred; the plan page does not show
feature blocks.

---

❓ **R2-17.** - **Does a pledge reminder get a new inbox kind `reminder`, rendered in USSD like an
event row?** Existing event-plan reminder sends are `kind = 'event'` with `slotKind = 'reminder'`.
I recommend extending `notification_messages.kind` with `reminder` for row-based pledge reminders,
with `event_id` required (the pledge's event) and `instance_id` null; existing event-plan reminder
rows stay as they are. The title is the event/offering label and the body the reminder text. USSD
renders the new kind like an event row: title/event name and date, open and mark-read, `2 Mute
event`, and `3 Mute period` when the event has a live period; no reminder-specific action. An
inbox row is written for sent and muted/blocked reminders, not for `no_contact` or terminal ones.

➡️ Yes. New `reminder` inbox kind for pledge reminders, event-scoped and rendered like an event
row in USSD; existing event-plan reminder rows unchanged.

Cost: a migration extends the kind check and the wire schema; the USSD renderer and inbox tests
need the new branch; two representations of "reminder" (event slot vs pledge row) must be
documented; inbox volume grows.

---

❓ **R2-18.** - **Does a plan-allowance refusal still write a free inbox row for the reminder?**
Under round 1's Q19 a reminder whose channel allowance is exhausted is not enqueued. I recommend
it still writes its `reminder` inbox row (inbox costs no outbound unit), records a
`plan_allowance` skip, and creates no delivery row; the member sees the reminder in USSD. The
calendar shows it as not sent on the chosen channel.

➡️ Yes. A plan-allowance refusal writes the inbox row and the skip, with no delivery.

Cost: this diverges from SP-FR-4's fan-out rule that a refusal creates neither inbox nor delivery
rows; a member may think the channel reminder was sent; copy and audit must distinguish inbox-only
from sent; plan allowance still stops outbound sends.

---

❓ **R2-19.** - **Do offering expiry and event end stop only new gifts/pledges, leaving pending
pledge reminders alive until a terminal state or archive?** I recommend offering expiry and the
event end date block only new gifts and pledges. Existing pending pledges and their reminders
continue until the pledge is honored, dishonored or otherwise terminal, the event is archived, or
the member is archived; `expectedOn` may be after the event end as today; detach blocks only new
gifts/pledges; archiving the event cancels pending reminders (round 1 Q8). There is no automatic
reminder cancellation at offering expiry or event end.

➡️ Yes. Expiry and event end block new gifts/pledges only; pending pledges and their reminders
continue until terminal or archive; no automatic cancellation at expiry.

Cost: a reminder can arrive after the project or offering has expired; the church must archive the
event or cancel the pledge to stop it; event end and offering expiry are not reminder expiry; the
officer worklist may show overdue pledges after expiry.

### Owner answers (2026-12-21)

**Round 1 (Q1-Q22):** accepted as recommended **except** where round 2 or the 2026-12-21 directions
override: Q2 (officer portal → USSD self-service, see R2-9/R2-10), Q4 (quiet hours → bounded short
window, R2-11/R2-12), Q13-Q17 personal-reminder shape (superseded by R2-8: event-backed member-added
reminders). Everything else stands: dispatch through the tick, supersede edits + partial unique,
ussd channel removed, reminder_events ledger, freeze/cancel semantics, officer retry only,
archive/purge handling, no read/done states.

**Round 2 (R2-1..R2-19): all yes, with three amendments:**

- **R2-1 amended:** `endDate` may be **null** (open-ended non-attended events allowed); admins audit
  and clean up stale events periodically — an operational duty recorded in the spec, not an expiry rule.
- **R2-3 amended:** a non-attended event **may carry occurrences** (Early Bird Sunday recurs weekly):
  occurrences exist as dates/times for anchoring but there is no headcount/attendance/clock-in — that
  absence is what makes it non-attended. Reminders anchor to the day (occurrence/event anchors).
  R2-4 follows: occurrence anchors are allowed where occurrences exist; `starts` remains refused only
  where it would imply attendance tracking (grill settled in spec: starts allowed on occurrence-anchored
  non-attended events as a time-critical alert).
- **R2-7 agreed, extended:** birthday announcements are the same shape — a non-attended event whose
  occurrences are members' birthdays (per-member occurrence targeting), announced then reminded.
- **R2-8 amended:** personal reminders are **not dropped** — they are the member's own **paid, added
  reminder on a scheduled event**, beyond the system/officer set. Event-backed always; metered by the
  plan allowance like every channel send.
- **R2-2 (finite dates) is superseded by the R2-1 amendment** (null end allowed); `startDate` still
  required so anchors resolve.

### Spec review (2026-12-21)

The rewritten draft went through six passes on the free 1214 seat (independent of the parent
author): REWORK (storage shapes, purge scope, birthday targeting, metering finalisation, quiet
scope), REWORK (per-member announce anchoring, occurrence uniques, held-slot record), REWORK
(R2-6 cadence rule missing, inbox idempotency, per-occurrence ordering), REWORK (occurrence-less
announce ordering vacuous, conflict predicate), then **ACCEPT** on `1d6ea49`. Two parent decisions
remain flagged in the spec for the owner's confirmation at approval: the attached-event mute shape
for member-added reminders, and the five-live-per-member-per-event cap. Pending owner approval; no
build round opens before it.

## Plan

Grill → amend spec → reviewer pass → owner approval → build rounds (dispatch first, then member
schedule editing, then personal notifications) each behind their own gates.

## Verification

Round open: the branch passes the docs gate before the grill dispatches.

gate-run 2026-12-20T05:21:52.968Z profile=docs steps=4/4 lines=4 bytes=733

## Acceptance

**ACCEPTED / CLOSED.** Two grill rounds (22 + 19 questions), a six-pass spec review, and the
owner's approval with the flagged parent decisions confirmed. The spec covers non-attended events,
tick dispatch of pledge reminders, the USSD member calendar, member-added paid event reminders,
bounded quiet hours, inbox reminder kind, plan metering as the fifth SP-FR-4 point, and admin
USSD feature blocks. Build rounds (dispatch, calendar, feature blocks) open separately under
their own gates.

## Review

Seat: pending — the spec review follows the grill answers.

## Deviations

- Opened on the owner\'s 2026-12-20 direction. Code work elsewhere (worker-crash round) continues
  independently; this round is design-only until approval.
