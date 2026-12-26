# Spec - Member notifications (event-backed reminders members can shape)

**Status:** **APPROVED 2026-12-22 (selection-granularity delta) by the owner — §2 review ACCEPT** (approved as
amended earlier on 2026-12-22 after §2 review ACCEPT; silent-bulk + Coming-up/landing amendments
§2-ACCEPTED and owner-approved; this delta: parent+child selection granularity, per-screen audit,
in-dialog deselect/growth, Upcoming rename — owner mock corrections 2026-12-22; §2 review on
`mistral-large-4` ACCEPT with quoted-byte confirmation). No code is authorised by this text
beyond the build rounds named in its delivery order; each opens under its own gates
(migration §17, wire, USSD review).

## Problem Statement

A member who pledges against an event offering gets reminders on a fixed schedule they did not
choose — three SMS rows at −7 days, the due date and +7 days — and, worse, **nothing sends them**:
the rows are inserted and read by the worklist, but no dispatch path exists, so they sit `pending`
forever. The same gap surrounds every member-side schedule control the specs promise: pledge
reminders were to respect opt-out and quiet hours (events-offerings Q6/NFR-8), members may opt out
of an event's or period's notifications in self-service (notifications N-10), and a member's cadence
(`all`/`essential`/`minimal`) exists in the send skip logic — but a member who finds the schedule
unsuitable, or who wants **more** reminders for their own pledge (an extra nudge, an earlier
warning, another channel — an extra reminder counted against the church's plan allowance (never billed to the member)), has no surface to define
that calendar. Officers can add reminder rows by hand; members cannot. And whole classes of
recurring nudges have no home at all: a building-project fund with pledges over months, an
Early Bird Sunday (in by 07:00, reminded the day before), or birthday announcements — none of
these is an attended event with occurrences to materialise, so today they cannot be events, and
without an event there is nowhere for their notifications to attach.

## Solution

Every notification belongs to an event — attended or **non-attended** — and members shape their
own reminder calendar inside it:

1. **Non-attended events.** A distinct event type (admin/officer-created like any event) for
   things that are not gatherings to track: a long-running building project collecting offerings,
   an Early Bird Sunday recurring weekly, birthday announcements. A non-attended event may carry
   occurrences as **dates/times for anchoring** (every Sunday 07:00; each member's birthday) but
   has no roster, attendance, clock-in, headcount or codes. It may be open-ended
   (`endDate` null); admins audit open-ended events periodically and clean up stale ones.
2. **Pledge reminders dispatch.** The notification tick — the existing crash-repair sweep —
   also finds due `pending` pledge reminders and sends them through the existing senders and
   skip gates, recording the outcome on the row and in a reminder ledger.
3. **The member owns their pledge reminder schedule, in USSD.** From the non-attended event detail
   (`3 Reminders`) a member sees and can add that event's member-added reminders, and from the
   pledge detail (`My pledges → 2 Reminders`) that pledge's pending reminders — add, move, change
   channel or cancel within the live caps. An attended event detail carries no Reminders entry in
   v1: its actions are `1 Attendance summary`, `2 Give to an offering`, conditional `3 Media` and
   `9 Back` (occurrence-media Q20; USSD spec Occurrence media paragraph). Removing the
   attended-detail Reminders entry was decided on the owner-signed 10/10b drawings for v1;
   member-added reminders remain reachable via the non-attended detail and pledge detail.
   The three default rows are the starting point, not a fixed fate. Officers keep the same verbs,
   with the authorisation pair mutes carry.
4. **Member-added reminders on scheduled events.** Beyond the system/officer set, a member can
   add their own reminder to an event they belong to through the non-attended event detail's
   `3 Reminders` (ceremony dates) or through the pledge detail's `2 Reminders` (their pledge's
   event; an attended event detail carries no Reminders entry in v1, Q20 occurrence-media) — an
   extra nudge, metered against the plan's per-channel
   allowance like every other send (never billed to the member). Always event-backed; there is no notification without an
   event.
5. **Bounded quiet hours.** A member may set one short daily quiet window (at most four hours,
   church time, off by default). Reminders due inside it are **held** to the next opening, never
   silently dropped; `starts` alerts and change notices bypass quiet hours as time-critical.
6. **Admin USSD feature blocks.** An officer may block whole USSD domains church-wide for budget
   reasons (required reason, append-only audit); blocked domains disappear from the member menu,
   and a stale session inside one goes silent back to the main menu — no notice at all. Blocks are manual policy, independent of
   plan caps.

## User Stories

1. As a member, I want my pledge reminders to actually arrive, so that the schedule proposed at pledge creation happens.
2. As a member, I want the three default pledge reminders (−7 days, due date, +7 days) proposed to me, so that I can adjust them before my first warning.
3. As a member, I want to move a pledge reminder to a different date in USSD, so that it lands when I am paid or when I will act on it.
4. As a member, I want to add an extra reminder to my pledge in USSD, so that I can get a nudge on the day I plan to give.
5. As a member, I want to remove a pledge reminder I do not want, so that I am not chased on a date that suits nobody.
6. As a member, I want a pledge reminder on a channel I actually read (email or WhatsApp instead of SMS), chosen from the channels that can reach me, so that the reminder reaches me.
7. As a member pledging against a standalone (one-off) event, I want the same reminder calendar as a recurring event's pledge, so that my reminders do not depend on there being a series.
8. As a member, I want to stop my pledge reminders without cancelling the pledge itself, so that I can quiet the chasing while keeping the promise.
9. As a member, I want a short daily quiet window I set myself respected by every reminder, so that no church message lands in the small hours — and I want that window bounded, never a permanent silence by accident.
10. As a member, I want my existing event and period opt-outs (30/90/365 days) to remain the timed stops, so that silencing everything for a season still works exactly as before.
11. As a member, I want my cadence (`all`/`essential`/`minimal`) to keep governing church-generated event sends, while reminders I asked for myself are never silently filtered by it, so that my own requests are not cancelled by my own setting.
12. As a member, I want a change of plan (cancellation, venue change) to still reach me even on `minimal` and inside quiet hours, so that essential news is never filtered by my own setting.
13. As a member, I want to add my own reminder to a scheduled event I belong to — an extra nudge on a date and channel I choose, counted against the church's message allowance — so that the church calendar holds my intentions too.
14. As a member, I want my added reminder to be mine alone: not broadcast, not shown on another member's record, so that asking for a nudge is not a public act.
15. As an officer, I want due pledge reminders to send without anyone pressing anything, so that the worklist stops being a promise the system does not keep.
16. As an officer, I want a sent pledge reminder to show as sent (time, channel, inbox row), so that follow-up conversations start from the record, not from memory.
17. As an officer, I want a failed reminder dispatch to be visible and retryable by an explicit Retry, so that a provider outage does not silently swallow a member's reminder or double-send it.
18. As an officer, I want the member's own schedule edits in USSD to appear in the pledge history with actor and source, so that who moved a date is never a mystery.
19. As an officer, I want reminders to honour mutes, channel blocks and quiet hours exactly like event sends, so that a member who opted out is never reminded by the back door.
20. As an officer, I want a member asking for more reminders than the church's plan allowance to hit a clear shortfall message, so that generosity is never an unbounded bill.
21. As an officer administering a long-running building project, I want it as a non-attended event with offerings attached, so that pledges and gifts accumulate against the project without fake occurrences or attendance.
22. As an officer, I want an Early Bird Sunday as a non-attended weekly event (07:00 start, reminder the day before), so that members are nudged to be early without tracking who was.
23. As an officer, I want member-date events (birthdays and membership anniversaries) whose occurrences come from each member's date, announced to that member and reminded beforehand, so that no attendance fiction is needed.
24. As an officer, I want open-ended non-attended events listed for my periodic audit, so that stale projects are archived by a human decision, not by silent expiry.
25. As an administrator for budget, I want to block whole USSD domains (e.g. Offerings) church-wide with a reason, so that a costly surface can be switched off without disabling USSD entirely — and members simply never see it (no notice, never our budget reasoning).
26. As a member, I want blocked USSD features hidden from my menu rather than erroring, so that my phone only offers what the church currently affords.
27. As a member, I want every dispatched reminder in my inbox like any other church message, so that I can re-read it, mute its event from it, and see one history in one place.
28. As a member, I want to find my reminders where they belong — my pledge's reminders from the pledge, and my added event reminders from the event (event-plan reminders are not listed there; they arrive as inbox messages), so that I can judge whether the church is nagging or helping from the thing itself.
29. As a guardian-linked member, I want my reminders routed the way my other notifications are routed, so that a reminder never leaks by a different path than the messages beside it.
30. As an auditor, I want every reminder send, skip, hold and failure recorded with its reason, so that "did we remind them?" is answerable months later.

## Implementation Decisions

- **One dispatcher seam (the tick).** Due-reminder dispatch joins the existing notification tick
  sweep: it already enqueues due slot instances and pending deliveries (the crash repair). It
  gains due pledge reminders and due member-added event reminders in the same pass — same senders,
  same skip precedence, no second scheduler or worker. Member-added reminders reserve against the
  plan allowance before enqueue (SP-FR-4 fifth admission point, below); pledge reminders ride the
  same admission.
- **Non-attended events (new event type).** `eventType: 'attended' | 'non_attended'` (default
  `attended`). A non-attended event has **no roster, attendance, clock-in, headcount or codes**;
  `tracksMembers: false` remains the separate attended headcount-only type. It carries required
  `startDate`, **nullable `endDate`** (open-ended allowed), optional `startTime`/`endTime`, and
  the usual name/description/audience. It **may carry occurrences** as dates/times used purely
  for anchoring (weekly Early Bird; per-member member-date occurrences carry their member) — the
  absence of attendance tracking, not of dates, is what makes it non-attended. Date ranges that
  could not resolve are refused; date reads that today derive start/end from occurrences use the
  stored dates/times for this type. Officer-created through the existing event routes (V2 has no
  admin role); the periodic stale-event cleanup is an admin duty recorded operationally, with
  open-ended events listable for audit — no automatic expiry is introduced. The audit list shows
  open-ended `series`/`manual` non-attended events only (name, created date, age, next occurrence,
  live offering count, pending pledge count) with an Archive verb that cancels future instances;
  member-date events are excluded and there is no automatic alert.
- **Occurrence source (2026-12-21).** `eventType` stays `attended | non_attended`; a non-attended
  event also carries `occurrenceSource: 'series' | 'manual' | 'member_date'` and nullable
  `memberDateField: 'dob' | 'joined_on' | 'wedding_on'`, required when the source is `member_date`. A birthday
  event is `non_attended` + `member_date` + `dob`; a membership anniversary is `member_date` +
  `joined_on`; a wedding anniversary is `member_date` + `wedding_on`; the next life event is another row, not another event type. v1 anchors are `dob`
  and `joined_on` and `wedding_on` only; baptism and bereavement anchors are backlog until a member field
  exists. At most one live member-date event per `memberDateField` church-wide (partial unique
  index over non-archived member-date events); a second create is refused with "a birthday event
  already exists; edit or archive it first" (copy adapted to the field). Ministry-scoped
  birthday lists wait for a later decision.
- **Offerings on non-attended events.** Event-level offerings attach/detach exactly as today on
  `series`/`manual` non-attended events; on a **member-date event** event-level offerings are
  refused at attach time (409) — a rolling member anniversary set has no meaningful effective end.
  Effective expiry is attachment `availableUntil`, else terms `availableUntil`, else event end
  (null end ⇒ no event-end fallback; for an open-ended event **with** occurrences the effective end
  for attach validation is its last non-cancelled occurrence date). Attach validates `availableUntil` against the effective
  end only when one exists: an open-ended event with no occurrence end imposes no attach bound,
  and plan opening's future check for an occurrence-bearing open-ended event is "last
  non-cancelled occurrence is today or later" — a dead open-ended event whose occurrences have
  all passed does not publish. Gifts/pledges need no occurrence check (gift date = today
  UTC when omitted; pledge `sessionDate` optional but, when supplied on an occurrence-bearing
  non-attended event, must be one of its occurrence dates). Detach/expiry blocks only **new**
  gifts and pledges; pending pledges and their reminders live on until terminal or archive.
  Per-session counts and date exceptions do not exist on non-attended events.
- **Non-attended plans.** Anchors: `announce` on `revision`/`event_start` and, where occurrences exist, `occurrence_start`
  (a per-member member-date occurrence announces to that member alone), `reminder` on
  `event_start`/`event_end` **and on occurrence anchors where occurrences exist**
  (`occurrence_start` offsets, e.g. Early Bird `occurrence_start −1440`), `last` on `event_end`,
  `starts` allowed only on occurrence-anchored `series`/`manual` non-attended events (it is a
  time-critical alert, not attendance). The future check is one occurrence-aware rule: an occurrence-bearing event (either end state)
  passes while its last non-cancelled occurrence is today or later; an occurrence-less event
  passes while `endDate` is null or today or later.
  Cadence evaluates per **event frame** when there is no occurrence (R2-6): `essential` filters
  `reminder`; `minimal` keeps `starts`/`last`, or the first and last event-anchored instances when
  those kinds are absent; mutes and blocks apply exactly as today, and change notices bypass
  cadence. A `series`/`manual` non-attended plan **must** have at least one `announce` slot, and
  **per occurrence** the announce's resolved instant must strictly precede that occurrence's
  reminders' resolved instants — announce to first receivers, then remind — refused at opening
  otherwise (new code); for an occurrence-less plan the announce's resolved instant precedes every
  reminder's. Member-date events use their own ordering rule below (the reminder precedes the
  day-of announce). "First receiver" is every member resolved from the audience at the first announce (for a
  per-member occurrence, that occurrence's member);
  there is no RSVP/response targeting.
  **Member-date events (2026-12-21)** allow `announce` and `reminder` slots only (`starts` and
  `last` are refused); the default plan is `announce` at the occurrence's 09:00 local time and
  `reminder` at occurrence −1440 min (09:00 the day before). Per occurrence a member-date event
  carries **exactly one** `announce` and at most one `reminder`, and that reminder must precede
  the announce; the day-of announce may follow the reminder (a second announce or second reminder
  is refused). A late occurrence (generated after the plan opened)
  materialises only slots whose instant is still future; a missing announce does not block a
  reminder, which is then the valid first contact, and late materialisation is recorded on the
  instance.
- **Member-date occurrences (birthday and membership anniversary; 2026-12-21).** A `member_date`
  event's occurrences are generated from the anchor member date (`dob`, `joined_on` or `wedding_on`), one per
  eligible member per year: `event_occurrences` gains a nullable `member_id` and a `venue` text
  column (`NOT NULL DEFAULT ''`, the occurrence key with the date); the existing `(event_id, date)`
  unique is **dropped** and replaced by two partial uniques — `(event_id, date, venue) where
member_id is null` and `(event_id, date, member_id) where member_id is not null` — so attended
  occurrences stay unique exactly as today (venue ''), two same-day manual occurrences at
  different venues coexist, shared dates never collide, and no NULL-distinct loophole opens. A daily maintenance-sweep step generates member-date occurrences
  across the same 90-day horizon as plan materialisation, idempotently, plus on the member edit
  that changes the anchor date; archived/purged members, members with no date and members outside
  the event audience on the occurrence date generate no occurrence. Each occurrence targets
  **that member alone** (occurrence-scoped audience of one; guardian routing applies at delivery).
  No attendance record is created. Leap-day dates (29 February) generate 28 February in non-leap
  years; occurrences are calendar dates in `church_timezone`. **Date-edit reconciliation:** on a
  date edit future occurrences are recomputed — not-yet-announced ones are deleted and regenerated
  under the new date, an occurrence whose announce has fired stays as history, and a cleared date
  cancels future occurrences with a recorded reason. The rollover cancels future occurrences for
  members who no longer match the audience (reason `audience_left`); rejoining regenerates them.
  **Broadcast:** no automatic congregational broadcast in v1, and no broadcast send path ships in
  v1 — the member (guardian for a minor) receives their own notice. An officer **explicitly
  triggered** broadcast (done deliberately, never automatic), with its consent, name-display and
  moderation rules, is backlog. Member-date events are excluded from member-added event reminders.
- **Life-event standing events — funerals, weddings, naming ceremonies (2026-12-22).**
  Funeral, wedding and naming-ceremony events are ordinary events (Q1–Q3 accepted): no new
  eventType value and no category column. Separation from headcount/offering events rides the two
  existing axes — `eventType` (attended carries roster/headcount/codes; non-attended is notice
  only) and `occurrenceSource` (`member_date` is personal and refuses offerings; `manual`/
  `series` are dated ceremonies that may carry offerings) — with the officer picking the type
  per standing event. One standing event per life-event kind carries all its occurrences to avoid
  repetition (one `Funeral` event, likewise births/naming and wedding ceremonies): the officer
  adds a dated occurrence per ceremony instead of a new event, and **venue and date are key per
  occurrence** — an occurrence is identified by its `(event_id, date, venue)` key (the
  venue-bearing partial unique above), so two funerals on one day at different venues coexist. Ceremony dates are `manual`
  occurrences (named in Activities); the rrule vocabulary stays closed (no yearly frequency) —
  yearly personal notices come only from `member_date` (birthday `dob`, membership anniversary
  `joined_on`, wedding anniversary `wedding_on` per Q4). The subject (deceased, couple, child —
  member, relative or non-member) is free text in the event name/description for display.
  **Q5 direction supersedes Q6 here:** profile-history mapping needs a structured link, carried in
  a small `occurrence_subjects` join (`occurrence_id`, `member_id`, PK pair) holding zero or more
  linked members — one for a birth (mother) or death (deceased or linked relative), two for a
  wedding (both spouses) — used only for profile-history mapping and purge erasure, never for
  targeting, offerings or addressing; the free text remains the display subject. Only audience members receive notices (own-or-guardian destination); there are no
  non-member recipients and no single-member private target on ordinary events. Disclosure is the
  officer-chosen audience (explicitly chosen on the form; anonymous USSD stays Everyone-only);
  no consent/approval/hidden flag in v1, and member-date notices never broadcast automatically
  (explicit officer-triggered broadcast stays backlog). Offerings/pledges follow today's rules
  (ceremonies may attach one; `member_date` anniversaries refuse 409). Officers create/edit/
  archive only; members cannot request an event. Plans reuse existing slots (short-notice funeral
  via `revision` announce + `event_start` reminder; quiet hours hold, no urgent bypass);
  lifecycle is the existing archive + open-ended audit (member-date excluded). No seeded
  funeral/wedding/naming templates or default slot sets in v1.
- **Profile-history mapping (2026-12-22, Q5 direction).** Life events that correspond to a member
  date are mapped to **member profile history**, distinct from the ceremony date: a naming
  occurrence records a **birth** in the mother's profile history (life-event date = birth date;
  ceremony date may differ — both dates are recorded, the occurrence carries the ceremony date
  and venue, the history entry carries the life-event date); a funeral occurrence records the
  **death** in the deceased individual's profile history when the subject is a member
  (life-event date = death date, ceremony date = funeral date); when the subject is a non-member
  relative, the entry is recorded against the linked member (the family member the officer links)
  if one is linked, else no profile entry is written. A wedding ceremony writes the wedding date
  into each spouse's history when they are members (`wedding_on` is their member date). History
  entries are part of the member record: purge erases a purged member's mapped entries with the
  member-date occurrences, never the ceremony occurrence itself. The `life_event_opt_out` gates
  every member-date stream (birthday, anniversary, wedding anniversary) alike.
- **Pledge reminders dispatch.** Tick finds `pending` reminders whose `scheduled_for` is today
  (church time) or past and not yet sent, evaluates gates, and sends each through the existing
  adapters. Delivery rows do not exist for reminders; outcomes land on the reminder row
  (`sent`+`sent_at`, `failed`, `cancelled`) and in the ledger (below). A failed send waits for an
  officer's explicit Retry verb — the tick never auto-resends.
- **The member owns the rows (USSD, event-first; 2026-12-22; reminders placement reconciled 2026-12-25).** Reminders are found from the
  thing they belong to, never from a settings home: a non-attended event's reminders open from the non-attended event
  detail (`Activities → event → 3 Reminders`, screen `63` single-context: that event's own
  member-added rows, `4 Add a reminder`, `5 Quiet hours`, `6 Mute this event`; an attended event
  detail carries no Reminders entry in v1, occurrence-media Q20), each row
  opening its detail (`64`: move date, change channel, cancel); pledge reminders open from the
  pledge (`04 Offerings → 3 My pledges → pledge detail (20b) → 2 Reminders → 69`), the detail
  keeping `1 Pay now` into today's confirm unchanged. One screen each: `69` shows only that
  pledge's rows, `63` only that event's member-added rows; there is no aggregate cross-pledge
  list and no `3 Reminders` line on Alert settings. Add adopts `65` as drawn — one screen,
  typed date above, channel list below, `0 Save reminder` — with the event or pledge preselected
  by the entry screen; the kind/pledge/event choosers are deleted. Caps stay five live
  (`pending`/`failed`) per pledge and five live per member per event, one per `(date, channel)`,
  with refusal copy naming the scope ("at most 5 live reminders for this pledge" / "for this
  event"); channels offered only with resolvable own-or-guardian destination; edits
  supersede-style as above (ledger `moved` + superseded id, actor `member:<memberNo>`, source
  `ussd`); officer move/cancel carry the authorisation pair. `6 Mute this event` opens the
  existing duration screen and returns to a muted `63` reading `6 Notices off until <date>`.
  Event-plan reminders (including member-date notices) are not listed or editable here —
  mutes/blocks govern them; the read-only Upcoming list arrives in round 3.
- **Profile owns muted notifications (2026-12-22).** All muted notifications live under the
  member's **Profile**: muted items and blocked channels are entered from Profile, and mutes
  written inline (`6 Mute this event`, inbox `2 Mute this event`) are seen and lifted there.
  The Alert settings home as drawn does not stand: the inbox `8` entry and the
  `notifications.settings` parent are re-pointed to Profile, and the muted/blocked/mute/block
  screens keep their drawings re-parented there. Quiet hours and the life-event opt-out are not
  kept there either (quiet hours from `63`/`69`, opt-out on the member-date event screen).
- **Member-added event reminders (personal reminders, event-backed).** Stored in a sibling table
  `member_event_reminders` (`member_id`, `event_id`, `scheduled_for`, `channel`, `template_id`,
  `status`, `sent_at`) under a live-row unique on `(member_id, event_id, scheduled_for, channel)
where status in ('pending','failed')`; the reminder ledger references it by id. A member may add a reminder
  to a scheduled (attended or non-attended) event they belong to: own date and channel, church
  reminder template text (no free member text in v1), capped at five live per member per event,
  one per `(member, event, date, channel)`. They dispatch through the same tick/gates/metering
  as pledge reminders, appear on the same `63` event-reminder screen, and are private to the member's
  record (officers see them as any member field — V2's open register; nothing is broadcast).
  There is no reminder without an event. **Member-date events are excluded** from member-added
  reminders (their plan owns the notices) — a member cannot stack extra nudges on their own
  member-date notifications.
- **Quiet hours.** Two nullable columns on `member_notification_settings`: `quiet_from` (time)
  and `quiet_hours` (integer 1–4); absent = off. One daily window, at most four
  hours, interpreted in `church_timezone`, intersected with the church send window. Settable in
  the event reminder screen and the pledge reminder screen (USSD) and by officers at the member's request; it is not kept on the Alert settings screen. A reminder due inside quiet hours (or outside the church window) is **held** to the first opening
  outside both, re-checked at dispatch (blocks, mutes, terminal state, current quiet hours), and
  recorded `held`; it is skipped with a reason only if ineligible at the opening. The hold applies
  at fan-out admission (the job carries a recomputed `startAfter`) and to plan slot kinds
  `announce`/`reminder`/`last` the same way — recorded only as the recomputed `delivery_at` and the instance's
  existing status (the reminder ledger holds reminder rows only, never plan slots);
  `starts` alerts and `change` notices bypass quiet
  hours. A held reminder whose event has ended or been archived by the opening skips with its
  recorded reason; one still eligible sends late and records `held`. No perpetual or all-day window exists; the member's own timezone is not
  introduced. A persistent per-member `life_event_opt_out` (default false) on
  `member_notification_settings` gates member-date sends only: checked after the channel block and before mutes/cadence;
  settable on the member's own member-date event reminder screen (a Stop toggle, e.g. `1 Stop birthday notices`) and by officers at the member's request; timed mutes stay as they
  are. This is the one persistent stop (2026-12-21): no general reminder-pause kind and no
  stop-all-reminders verb exist in v1.
- **Gates, in existing precedence.** Channel block → `life_event_opt_out` (member-date sends
  only) → event mute → period mute → destination,
  with quiet hours as a hold (not a skip reason) and cadence **not** applied to member-row
  reminders (pledge rows and member-added rows): cadence filters church-generated event slots
  only. Event/period mutes apply to pledge reminders (event-scoped); member-added reminders
  evaluate channel block, quiet hours and destination (they have no event mute of their own
  beyond the event they attach to, whose mute does apply: pledge rows take
  event/period mutes, member-added rows take the attached event's mute only). **Parent decisions recorded for owner confirmation at approval**
  (no grill round settled them): that attached-event mute shape and the five-per-member-per-event cap
  for member-added reminders above. (The five-per-pledge live cap was settled by R2-10.) Existing timed
  opt-outs (event/period mutes 30/90/365 days, channel blocks) remain the timed stops; the
  persistent `life_event_opt_out` gates member-date sends only (after the channel block and
  before mutes/cadence); there is no general reminder-pause kind and no stop-all-reminders verb in
  v1.
- **Terminal states close reminders.** Honor, dishonor, USSD redemption, settlement, event cancellation/archive
  and member archive cancel every pending reminder row for the pledge in the same transaction;
  purge erases the member's member-added rows, their ledger entries and their member-date
  occurrences (`dob`, `joined_on` and `wedding_on`) and their profile-history life-event entries only (PII erasure, added to the member-record purge set) — **never the event itself**, which is
  a shared church event other members' reminders may attach to. Pledge reminder rows stay with the
  pledge history but are cancelled and never dispatched. Dispatch re-checks status at send time. Unarchive
  never restores cancelled rows.
- **Ledger.** One append-only `reminder_events` table (`reminder_id` text — `reminder:<id>` for pledge rows,
  `member_reminder:<id>` for member-added rows, matching the metering `instance_ref` scheme —
  plus a `reminder_kind` discriminator (`pledge` | `member`), `pledge_id` nullable,
  `member_id`, `kind` in `created|moved|cancelled|held|sent|failed|skipped|retried`,
  `scheduled_for`/`channel` snapshot, `actor`, `source`, `reason`, `at`); rows hold current
  state only. Default rows at pledge creation carry actor `system`. Pledge history joins this
  ledger rather than growing `pledge_events` kinds.
- **Inbox visibility.** A dispatched reminder writes one `notification_messages` row under a new
  `kind = 'reminder'` (`event_id` required — the pledge's or attached event — `instance_id`
  null, plus a new nullable text `reminder_id` carrying `reminder:<id>` or `member_reminder:<id>` under
  a partial unique index `where reminder_id is not null`, so a tick retry can never duplicate
  the inbox row — the write itself is `on conflict (reminder_id) where reminder_id is not null do nothing`, so an officer Retry
  after an adapter failure never fails on the inbox insert), title the event/offering label, body the reminder text. Sent and gated (muted/blocked)
  reminders write it; `no_contact` and terminal-pledge refusals do not. USSD renders the kind
  like an event row (open, mark-read, `2 Mute event`, `3 Mute period` when live). A plan-allowance
  refusal also writes the inbox row (free) with a `plan_allowance` skip and no delivery.
  Existing event-plan reminder rows (`kind = 'event'`, slotKind `reminder`) are unchanged.
- **Plan metering (SP-FR-4 fifth point).** Before enqueue, each reminder send reserves one
  `channel_out` unit on its channel (`instance_ref = reminder:<id>` / `member_reminder:<id>`)
  against the current UTC month. The reservation finalises to quantity 1 on `sent` and **0 on
  failed/cancelled/skipped** — a failed send never leaks allowance. The send job runs with
  `attempts: 1` (no queue retry; officer Retry only, per Q20). Exhausted allowance ⇒ no
  enqueue, `plan_allowance` skip recorded on the row, ledger and both surfaces. This spec's
  approval amends SP-FR-4's "a refusal creates neither inbox nor delivery rows" to except the
  reminder inbox row (SP-FR-5/AC-6 of service-plans unchanged otherwise). Members are never billed; "paid" describes the church's
  plan units, counted like every other outbound message. `sms_max_segments` stays a separate
  content rule (SP-FR-8): this spec counts messages, never segments, for metering. The publish
  preview shows projected member-date sends (eligible audience count × slots per year) with a
  warning above a threshold; there is no hard cap.
- **Admin USSD feature blocks (new feature; silent + bulk, 2026-12-22; menu-label amendment
  2026-12-25).** Blockable set = the seven top-level USSD domains (Offerings, Events, Attendance,
  Welfare, Notifications, Profile, Register); the `Activities` domain label renders `Events` in both
  menus while block/screen keys stay `activities.*` (USSD menu-label amendment 2026-12-25). Any
  authenticated officer (V2 has no admin role) may block/unblock domains
  church-wide from the **web portal** (USSD sessions are charged per session by the provider, so a
  domain the church no longer uses still costs money while reachable — the rationale is
  officer-side only and is never shown to members). Blocking is **bulk-capable**: the officer
  selects parent domains and/or individual child screens and blocks those units with a **single
  required reason** (a parent checkbox selects/deselects all its children, with tri-state derived
  state — Open / Partial (some children hidden) / Blocked (every child hidden); child checkboxes
  act individually; unblocking stays per-unit from its row); the action writes one append-only
  `ussd_feature_block_events` audit row **per blocked screen** sharing the reason, actor and
  timestamp (feature/screen, blocked flag, actor, reason, timestamp), readable on the officer surface, with current state derived alongside. Blocking a
  whole domain (the parent menu) **blocks all its child screens**. Blocked domains are omitted
  from the member menu silently (remaining keys renumber) with **no notice anywhere**: a stale
  session inside a blocked domain (or any child of it) returns silently to the main menu — no
  error copy, no domain name, no reason. Blocks are **manual policy, independent of
  service-plan caps** (carriers bill per session, not per feature; hiding a feature does not
  reduce a session charge already open) — the monthly USSD session cap remains the separate
  SP-FR-4 gate when its writer is built, and `USSD_ENABLED` remains the only global off switch.
  The officer home is the portal **Admin / USSD menu** landing (`#/admin/ussd-menu`, `PageFrame` +
  Fluent `Table`): one caption, then the seven domains in member-menu order (checkbox on open
  domains and their child screens (parent checkbox tri-state selects/deselects all children, child checkboxes act individually, header select-all for open units, disabled when a parent is fully blocked), derived read-only child-screen count, Open/Partial/Blocked badge (derived from children hidden), per-row `Unblock` on blocked rows), one visible `Block selected (N)` primary verb, and
  the audit history as the lower panel (When/Domain/Action/Officer/Reason, newest first, latest 50,
  `No menu changes yet` when empty; spinner while loading, error `MessageBar` with Retry, success
  `MessageBar` after writes; the table is always visible). `Block selected` opens a confirmation
  `Dialog` enumerating **every selected menu grouped by domain** (each child screen listed, each
  deselectable in-dialog with the count/confirm following the in-dialog selection), stating the
  silent-hide cascade (a whole domain hides all its child screens; a single screen hides only
  itself), with a trimmed required reason `Textarea` (1–500 chars; `422 reason_required` /
  `422 reason_too_long`; confirm disabled until valid; no optimistic update). The dialog grows
  vertically with the enumerated list over a tinted backdrop scrim; past its viewport cap the list
  scrolls internally while title, consequence, reason and actions stay put. The batch is **atomic**: the server validates
  all selected screen keys and current state in one transaction and refuses the whole batch
  (`409 stale_selection` or `422`, zero audit rows) when any is already blocked or unknown; storage
  failure rolls back entirely and the dialog keeps selection and reason. Unblocking stays
  **per-domain only** via the row's lightweight confirm (names the domain, warns children return
  silently, no reason field; audit row `blocked=false` with null reason shown `-`; no bulk
  unblock in v1). This supersedes any earlier block-and-unblock required-reason wording: a reason
  is required for blocking only.
- **Upcoming list (USSD, read-only; 2026-12-22).** The Notifications inbox carries a
  fixed `7 Upcoming` action opening a read-only list of upcoming plan sends addressed to the
  caller (blocking Notifications hides inbox and Upcoming silently together, keys renumbered, no
  fallback entry in Profile or the main menu, and no eighth blockable key). The list reads
  materialised `scheduled` `notification_slot_instances` with `send_at >= now()` on active events
  within the existing 90-day materialisation horizon (no horizon caption). Caller-only: ordinary
  instances where the caller matches the event audience at the occurrence date (or event start),
  plus member-date occurrences whose `member_id` is the caller — never another member's occurrence
  and never a guardian-linked dependent's notices. Kinds: every scheduled plan kind (`announce`,
  `reminder`, `starts`, `last`, including member-date notices) plus future scheduled `change`
  notices; pledge reminders and member-added rows stay on their editable `69`/`63` screens, and no
  past or sent history appears. Each row shows the event name (truncated to the frame budget), the
  kind label (`Notice` for announce, `Reminder`, `Starts`, `Last call`, `Change`) and the
  scheduled date (`send_at`'s UTC calendar date) — no channels and no clock time. Dispatch skip
  gates are evaluated at each send's instant (channel block, member-date `life_event_opt_out`,
  event mute incl. narrowing, period mute, cadence, destination): rows that would be skipped are
  dropped, blocked channels omitted, and quiet-held rows stay on their slot date with no marker.
  Ordering is soonest-first by `send_at` with deterministic ties (event name, kind, instance id),
  paged with `0 More` at the existing notification page sizes (three rows at 182, two at 120 — the
  inbox itself trims to the 120 page size) under a plain `Upcoming` heading with no total count.
  Rows are inert display lines (no row selection; only `0 More`, `9 Back`, `00 Main` accept
  input), and any input on a stale Upcoming frame while Notifications is blocked returns silently
  to the main menu discarding page state. Empty state: `Upcoming` + `Nothing upcoming` with the
  standard footer only.
- **Channels.** Reminder delivery channels are `email|sms|whatsapp` only; `ussd` leaves the
  reminder channel vocabulary (it is an inbox body, not a delivery channel). Destination
  resolution is the existing own-then-guardian chain for every send.

## Testing Decisions

- Test at the tick seam: seed due/pending reminders (pledge and member-added), run one tick,
  assert sends, holds, skips with reasons, and row + ledger transitions. Prior art: the existing
  tick crash-repair suites for instances and deliveries.
- Test member calendar edits through the USSD flow seam: add/move/change-channel/cancel before
  due changes what the tick sends; edits after send/cancel are refused; the five-live cap and
  one-per-date/channel rules refuse with copy; duplicates under the partial index behave.
- Test non-attended events end-to-end: create (incl. open-ended), offering attach, gift/pledge
  without occurrence dates, plan opening refuses reminder-before-announce on `series`/`manual`
  non-attended events and occurrence anchors on occurrence-less events, Early Bird weekly occurrence
  - day-before reminder, member-date occurrence targeting exactly one member, expiry blocking only
    new gifts.
- Test cadence on an occurrence-less non-attended plan: `minimal` receives only the first and last
  event-anchored sends; `essential` filters reminders.
- Test quiet hours at dispatch: held, not sent and not lost; released at the first opening;
  `starts`/`change` bypass; a >4-hour window is refused at write.
- Test member-date occurrences: `dob`, `joined_on` and `wedding_on` generation over the 90-day horizon
  (idempotent daily sweep + member-edit trigger), audience gating on the occurrence date,
  `audience_left` cancellation and regeneration on rejoin, leap day (29 Feb → 28 Feb), date-edit
  reconciliation (unannounced regenerated, announced stays history, cleared date cancels with
  reason), exactly-one announce / at-most-one reminder and the late-occurrence future-slots rule,
  one live member-date event per anchor field (409), member-date events refuse `starts`/`last`
  slots and event-level offerings (409), member-added reminders excluded, `life_event_opt_out`
  precedence (after channel block, before mutes/cadence), audit list exclusion, no broadcast send
  path in v1, preview projected sends with threshold.
- Test the event-first USSD entry: `63` single-context (own rows only), `69` only that pledge's
  rows via pledge detail, add-flow `65` preselected by entry (no kind/event choosers), scoped cap
  refusals, `6 Mute this event` duration round-trip, quiet hours from `63` and `69`, muted
  notifications entered and lifted from Profile (no Alert settings home), Activities lists only
  the caller's own member-date occurrence and non-attended detail has no attendance summary.
- Test standing life events: one standing Funeral/Birth/Wedding event carrying many manual
  occurrences distinguished by venue+date key, separation by type/source axes (attended headcount
  vs non-attended notice-only; member-date offerings 409), profile-history mapping (birth into
  mother's history, death into the deceased's, ceremony date distinct from life-event date,
  relative linked-member case, subject-link shapes 0/1/2 (wedding two spouses) and purge erases mapped entries and subject links only), `wedding_on` anniversary
  generation, audience-only receipt and disclosure.
- Test feature blocks in USSD: blocked domain absent from menu silently (keys renumbered, no
  notice screen); stale session inside a blocked domain — and inside any child of a blocked parent
  domain — returns silently to the main menu with no error copy and no reason; bulk block of
  multiple parents/screens with one required reason writes one audit row per blocked screen sharing
  reason/actor/time (parent tri-state + child selection + in-dialog deselect covered); unblock restores; a block with no reason is refused. Portal landing: table
  selection (open domains only), confirmation dialog (domains + child counts named, confirm
  disabled until trimmed reason 1–500, `422` codes), atomic stale-selection refusal with zero
  writes and refresh, per-domain unblock confirm with null-reason audit row, audit panel latest 50
  with empty caption, loading/error/success states.
- Test Upcoming: inbox `7 Upcoming` entry (120 frame trade; inbox trims to two rows at 120), materialised scheduled-only rows
  within 90 days, caller-only audience/member-date targeting (second member's birthday and
  guardian dependent absent), `change` rows included, event+kind+date rows with no channels/time,
  skip-gate filtering at send instant (mute/block expiring before vs after, cadence, no
  destination, quiet-held on slot date), soonest-first `0 More` paging 3/2 with deterministic ties,
  inert rows with silent stale return under blocked Notifications, empty `Nothing upcoming`.
- Test both drivers (PGlite + pg) for every schema change (event type, quiet columns, kind
  extension, partial index, ledger tables), per AGENTS §12.

## Out of Scope

- Unifying pledge reminders into the event notification **plan** machinery (the notifications
  spec's exclusion stands; dispatch and gates are shared, plans are not).
- Automatic congregational broadcasts and any explicit-trigger broadcast path (a member-date
  notice is personal in v1; the officer-triggered broadcast surface and its consent, name-display
  and moderation controls are backlog), an officer celebrations digest, ministry-scoped
  member-date events, and baptism/bereavement anchors until member fields exist.
- Dedicated funeral/wedding/naming templates, notice boards or member-submission flows, and
  non-member recipients (ordinary events on existing surfaces in v1).
- Free member-authored reminder text (closed church templates in v1; moderation design deferred).
- A member web portal or native app surface (USSD is the v1 self-service channel).
- Per-member timezones, all-day/perpetual quiet hours, and a stop-all-reminders verb.
- Automatic plan-driven USSD feature degradation (blocks are manual policy).
- Member-to-member or ministry-leader messaging; a public email-preferences page.
- Payment/top-up purchase flows (plan billing stays parked in the service-plans spec).

## Further Notes

- **What changed from the first draft, per the owner's directions:** personal reminders are not
  standalone — they are member-added, metered reminders **on a scheduled event**, and the system
  has no notification without an event; quiet hours are a bounded ≤4-hour daily window, never
  perpetual; member self-service is USSD-first (officer portal is the back-office twin, not the
  member surface); admin USSD feature blocking is a new feature built here, not a flag rename.
- The open-ended event (`endDate` null) is deliberate for long-running projects: the offering
  expiry chain then falls back to attachment/terms dates only, and the cleanup duty is human
  (periodic admin audit of open-ended events), recorded here rather than automated.
- Member-date occurrences make the occurrence table member-scoped for this event type; the
  generation rule (from the anchored member date, `dob`, `joined_on` or `wedding_on`, yearly), its daily
  rollover over the 90-day horizon and its refresh on member edits belong to the build round and
  must not create attendance rows.
- **Life-events occurrence grill (2026-12-21):** the owner confirmed birthday is the example, not
  the feature — `non_attended` + `occurrenceSource`/`memberDateField` is the general class.
  Answers Q1–Q20 (all yes, Q5 with an explicit officer-triggered broadcast exception) are in
  `documents/rounds/life-events-occurrence-grill.md`; the settled decisions are written into the
  Implementation Decisions above (occurrence source, member-date occurrences, ordering carve-out,
  `life_event_opt_out`, audit exclusion, metering preview, USSD round-3 list).
- **USSD-entry + life-events grills (2026-12-22):** the owner redirected reminders out of
  Alert settings to event-first discovery (`63`/`69`), moved muted notifications to Profile,
  and directed standing life-event events (one Funeral/Birth event carrying all occurrences,
  venue+date key) with profile-history mapping for births/deaths. Answers are recorded in
  `documents/rounds/reminder-ussd-entry-grill.md` (Q1, Q3–Q12 yes; Q2 Profile direction) and
  `documents/rounds/funeral-wedding-naming-grill.md` (Q2–Q15 yes incl. `wedding_on`; Q5
  profile-history direction; Q1 standing-event direction).
- Reminder dispatch inherits the worker-survival fix (pg-boss error handling, this programme's
  companion round): the tick is the only dispatcher, so its crash-safety is the reminders'
  delivery guarantee.

## Change log

- **2026-12-25 (reminders entry placement reconciled with occurrence-media Q20).** Tier 2 round-3
  P1 fix. The USSD event detail follows the owner-signed round-3 mocks: attended event detail
  carries `1 Attendance summary`, `2 Give to an offering`, conditional `3 Media`, `9 Back` and no
  Reminders key; reminders open from the non-attended event detail (`3 Reminders`, screen 63) and
  from pledge detail (`2 Reminders`, screen 69). Member-added reminders therefore attach through
  those two entries in v1. Status: amendment applied — awaits §2 review and owner re-approval.

- **2026-12-21 (life-events occurrence grill).** Owner-answered grill round
  `life-events-occurrence-grill` (20 questions, all yes; Q5: no automatic broadcast, an explicit
  officer-triggered broadcast is allowed). Amends the Implementation Decisions: occurrence source
  `series|manual|member_date` + `memberDateField: dob|joined_on` (Q1–Q2), one live member-date
  event per anchor field (Q3), occurrence targets that member and is audience-gated (Q4), no
  automatic congregational broadcast; explicit officer trigger only (Q5), persistent
  `life_event_opt_out` (Q6), date-edit reconciliation (Q7), daily rollover sweep (Q8),
  late-occurrence future slots only (Q9), member-date ordering carve-out exactly one announce and
  at most one reminder (Q10), member-date slot kinds and defaults (Q11), offerings refused on
  member-date events (Q12), member-added reminders excluded (Q13), `audience_left` cancellation
  (Q14), leap day and 09:00 defaults (Q15), audit list excludes member-date events (Q16), USSD
  calendar round-2 exclusion + round-3 "Coming up" (Q17), preview projected sends and no hard cap
  (Q18), no officer celebrations digest in v1 (Q19), round 2 paused for this amendment and its
  re-approval (Q20). Status: approved by the owner 2026-12-21 after §2 review ACCEPT (two REWORK rounds closed on the current bytes).

- **2026-12-22 (USSD entry + life-events grills).** Owner-answered grill rounds
  `reminder-ussd-entry-grill` and `funeral-wedding-naming-grill`. USSD entry becomes event-first
  (`63` single-context, `69` via pledge detail `20b`, add `65` preselected, scoped cap copy,
  mute round-trip, quiet hours from `63`/`69`, Activities own-occurrence rule, officer PATCH-only
  this round, `pledges.detail` screen); muted notifications move to **Profile** (Alert settings
  home does not stand); `life_event_opt_out` lives on the member-date event screen. Funeral/
  wedding/naming are ordinary events separated by the type/source axes with no category: one
  standing event per kind carries all manual occurrences keyed by venue+date; anniversaries ride
  `member_date` incl. new `wedding_on`. Life events map to member profile history (birth into
  mother's, death into the deceased's; ceremony date distinct from life-event date; linked-member
  case for relatives; purge scope extended). Status: amended — awaiting §2 review and owner
  re-approval.

- **2026-12-22 (silent bulk blocking).** Owner direction superseding the notice wording:
  blocked USSD menus go silent with no notice (the `error.feature_blocked` screen is deleted;
  stale sessions return silently to the main menu), blocking is managed from the web portal and
  is bulk-capable (multiple domains, one required reason, one audit row per domain), and blocking
  a parent domain blocks all its children. Status: amended — awaiting §2 review and owner
  re-approval.

- **2026-12-22 (Coming-up placement + portal landing).** Owner-answered grill
  `coming-up-placement-grill` (Q17–Q24 landing/multi-block all yes; original Q1–Q12 re-posed —
  Q2/Q4/Q12 settled by earlier decisions, re-posed 1–8 all yes). Coming up lives as fixed
  `7 Coming up` on the Notifications inbox over materialised scheduled instances (caller-only,
  skip-gated at send instant, soonest-first paging, inert rows, silent stale return, `Nothing
coming up` empty state). Blocking manages from the portal Admin/USSD-menu landing (Fluent Table,
  multi-select, confirmation dialog with shared required reason 1–500, atomic batch refusal,
  per-domain unblock confirm, audit panel latest 50). Status: amended — awaiting §2 review and
  owner re-approval.

- **2026-12-22 (selection granularity + Upcoming rename).** Owner mock corrections: the portal
  landing allows **parent-domain and child-screen selection** (not child-only strictly), the
  confirmation dialog enumerates every selected menu with in-dialog deselect and grows vertically
  over a tinted backdrop, audit rows are per blocked screen sharing the batch reason/actor/time,
  and the list is renamed Coming up -> **Upcoming** (`7 Upcoming`, `Nothing upcoming`); the inbox
  trims to the 120 page size. Status: amended — awaiting §2 review and owner re-approval.
