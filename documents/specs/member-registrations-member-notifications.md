# Spec - Member notifications (pledge reminders that send, member-chosen schedules)

**Status:** **DRAFT - synthesised 2026-12-20 from the owner's brief via `to-spec`; pending the
grill round's missed-feature pass and owner approval.** No implementation is authorised by this
text. It extends the notifications spec's seams (N-8 tick, N-10 preferences) and the pledges spec's
reminder records; where it touches behaviour those specs own, it amends them by name in its
decisions below.

## Problem Statement

A member who pledges against an event offering — or a standalone offering — gets reminders on a
schedule they did not choose and cannot change: three SMS rows are written at pledge creation for
seven days before the expected date, the due date, and seven days after. Worse, nothing sends them:
the `reminders` rows are inserted and read (the worklist shows the next one) but no code path
dispatches a due reminder, so the rows sit `pending` forever. The same gap surrounds every
member-side schedule control the specs promise: pledge reminders are to respect opt-out and quiet
hours (events-offerings NFR-8, decided Q6), a member may opt out of an event's or a period's
notifications in self-service (notifications spec N-10, owner's 2026-11-25 ruling), and a member's
cadence (`all`/`essential`/`minimal`) exists in the send skip logic — but a member who finds the
notification schedule unsuitable, or who wants **more** reminders for their own pledge (an extra
nudge, an earlier warning, a different channel), has no surface to define that calendar. Officers
can add reminder rows by hand; members cannot. And there is no personal-notification concept at
all: an officer-defined one-off reminder for an individual member can only be faked today by
abusing the pledge row it does not belong to.

## Solution

Make the member's own notification calendar real, in three parts:

1. **Pledge reminders dispatch.** The notification tick — the same crash-repair sweep that enqueues
   due slot instances and pending deliveries — also finds due `pending` reminders and sends them
   through the existing senders, recording `sent`/`sent_at` (or `failed`) on the row. A reminder
   the member has muted, blocked or cadence-filtered is skipped, never sent.
2. **The member owns the pledge reminder schedule.** At pledge creation (and until a reminder has
   sent) the member can see and change the reminder dates and channels for **their own** pledge:
   move a date, drop a reminder, add one, switch SMS to WhatsApp/email where the member is
   reachable. The three default rows remain the starting point, not a fixed fate. Officers keep
   their existing add-reminder verb on the same rows.
3. **Personal notifications.** A member can define a small number of their own one-off reminders —
   a date, a channel, a short text the church sends them — independent of any pledge or event
   (the "remind me to honour my tithe pledge on the 28th" case where the pledge itself is not the
   object). These ride the same due-reminder dispatch, the same mute/block/cadence gates, and the
   same sender adapters; they are entries in the same calendar a pledge's reminders live in.

Everything stays inside the existing preference model: cadence (`all`/`essential`/`minimal`),
event/period mutes with durations, and channel blocks still gate every send. Nothing here creates a
second preference system or a second dispatcher.

## User Stories

1. As a member, I want my pledge reminders to actually arrive, so that the schedule I was promised at pledge creation happens.
2. As a member, I want the three default pledge reminders (7 days before, due date, 7 days after) proposed to me, so that I can adjust them before my first warning.
3. As a member, I want to move a pledge reminder to a different date, so that it lands when I am paid or when I will act on it.
4. As a member, I want to add an extra reminder to my pledge, so that I can get a nudge on the day I plan to give.
5. As a member, I want to remove a reminder I do not want, so that I am not chased on a date that suits nobody.
6. As a member, I want a pledge reminder on a channel I actually read (email or WhatsApp instead of SMS), so that the reminder reaches me.
7. As a member pledging against a standalone offering (no event session), I want the same reminder calendar as an event pledge, so that my reminders do not depend on there being a service that week.
8. As a member, I want to stop my pledge reminders without cancelling the pledge itself, so that I can quiet the chasing while keeping the promise.
9. As a member, I want my reminder stops to respect the same durations as other opt-outs (30 days, 90 days, a year), so that silencing is predictable, not permanent by accident.
10. As a member, I want quiet hours I set myself respected by every reminder, so that no church message lands at 2 a.m.
11. As a member, I want my cadence (`all`, `essential`, `minimal`) to apply to pledge and personal reminders exactly as it applies to event notifications, so that one preference means one thing everywhere.
12. As a member, I want a change of plan (cancellation, venue change) to still reach me even on `minimal`, so that essential news is never filtered by my own setting.
13. As a member, I want to define a personal reminder unrelated to any pledge — "remind me on the 28th to prepare my tithe" — with a date, a channel and my own words, so that the church calendar holds my intentions too.
14. As a member, I want personal reminders to be mine alone — no officer can read my list beyond what operations need — so that asking for a nudge is not a public act.
15. As an officer, I want due pledge reminders to send without me pressing anything, so that the worklist stops being a promise the system does not keep.
16. As an officer, I want a sent pledge reminder to show as sent (with its time and channel), so that follow-up conversations start from the record, not from memory.
17. As an officer, I want a failed reminder dispatch to be visible and retryable, so that a provider outage does not silently swallow a member's reminder.
18. As an officer, I want the member's own schedule edits to appear in the pledge history, so that who moved a date is never a mystery.
19. As an officer, I want reminders to honour mutes, channel blocks and cadence exactly like event sends, so that a member who opted out is never reminded by the back door.
20. As an officer, I want a member who asks for more reminders than the church affords to hit the plan's channel allowance with a clear shortfall message, so that generosity is never an unbounded bill.
21. As a member, I want to see my whole notification calendar — pledge reminders, personal reminders, and what is coming from events — in one place, so that I can judge whether the church is nagging or helping.
22. As a member, I want to mark a reminder preview as read or done, so that my list shows what I have acted on.
23. As a guardian-linked member, I want my reminders routed the way my other notifications are routed, so that a reminder never leaks by a different path than the messages beside it.
24. As an auditor, I want every reminder send, skip and failure recorded with its reason, so that "did we remind them?" is answerable months later.

## Implementation Decisions

- **One dispatcher seam (the tick).** Due-reminder dispatch joins the existing notification tick
  sweep (`runNotificationTick`): it already runs crash-repair enqueueing for instances and
  deliveries; it gains due reminders in the same pass. No second scheduler, no second worker.
  (Highest existing seam; the only new seam is the reminder-send handler beside the existing
  fan-out/send handlers.)
- **One send path.** A due reminder renders through the same sender adapters and the same
  skip precedence (channel block → event/period mute → cadence → destination) as an event send.
  A skipped reminder records its skip reason; it is not retried into a send later.
- **The reminders table is the member's calendar for pledges.** Rows already carry
  `(pledge_id, scheduled_for, channel, status, sent_at)` with a uniqueness rule per
  pledge/date/channel. Member edits are row edits: move `scheduled_for`, change `channel`, or
  cancel the row — all before its send, all appended to pledge history. Cancelling a reminder
  never cancels the pledge.
- **Defaults stay, ownership moves.** Creation still proposes the three SMS rows at −7/0/+7 days
  (past ones cancelled at creation, as today), but they are the member's rows to edit from the
  first screen, not a fixed system schedule.
- **Personal notifications are reminders without a pledge.** The same due-dispatch and gates
  apply; the object differs (a member-authored date/channel/text). Whether they share the
  `reminders` table (nullable pledge) or a sibling table is the grill's call — the dispatcher and
  gates must not fork either way.
- **Quiet hours are a member preference**, stored with the existing notification settings, applied
  at dispatch time: a reminder due inside quiet hours sends at the first moment outside them (or
  is skipped if it has a hard expiry — grill decides), never silently dropped without a record.
- **Opt-out durations reuse the mute model.** Event and period mutes (30/90/365 days, inbox still
  written) already govern member-visible messages; pledge/personal reminders honour them. A
  reminder-only stop is a cancelled row, not a new mute kind.
- **Cadence is unchanged and applies.** `essential` filters reminder-kind sends; `minimal` keeps
  announce/starts/last semantics for events and the equivalent essential-only behaviour for
  reminders is a grill decision (see Further Notes). Change notices are never cadence-filtered
  (existing rule, kept).
- **Plan metering applies.** Reminder sends count against the service plan's per-channel monthly
  allowance like every other outbound message (SP-FR-8 seam): a member asking for "more" is
  admitted only while the church's allowance remains, and the shortfall message names it. This
  spec adds no new metering.
- **Self-service surfaces.** Members manage their calendar where members already manage
  themselves: the USSD settings flow (existing spec surface) and the acceptance-page/member web
  surface when it lands. Officers keep the existing worklist verbs; officer edits and member edits
  write the same rows and the same history.
- **Guardian routing follows the delivery destination rules** already used for event sends; a
  reminder never invents a new destination.

## Testing Decisions

- Test at the tick seam: seed due/pending reminders, run one tick, assert sends, skips with
  reasons, and row transitions (`pending → sent` with `sent_at`; muted/blocked/cadence-filtered
  rows record their skip). Prior art: the existing tick crash-repair suites for instances and
  deliveries.
- Test the member's calendar edits at the pledge API seam: move/add/cancel a reminder before its
  due moment changes what the tick sends; edits after send are refused; duplicates stay refused.
- Test quiet hours and opt-out durations at dispatch: a reminder due inside quiet hours is held,
  not sent and not lost; an expired mute admits sends again.
- Test personal notifications end-to-end at the same seam: create → due → sent; and that a
  personal reminder never appears in any other member's reads.
- Test both drivers (PGlite + pg) for any schema change, per AGENTS §12.

## Out of Scope

- Unifying pledge reminders into the event notification **plan** machinery (the notifications spec
  excludes it; this spec keeps reminders their own rows with their own dispatcher hook).
- Birthday wishes and any other scheduled-wish pipeline (named beside pledge reminders in the
  notifications spec's exclusions; can reuse this dispatcher later).
- Per-member personalisation of event template content beyond the closed variable set.
- User-defined named variables per event/church (separate backlog row).
- Member-to-member or ministry-leader messaging.
- A public email-preferences page (listed out of scope in the notifications spec).
- Paid member requests beyond the plan allowance (top-up purchase flows belong to plan billing,
  parked behind its own gate in the service-plans spec).

## Further Notes

- **Missed-feature candidates for the grill:** (a) quiet-hours storage shape and the hold-vs-skip
  rule; (b) whether `minimal` cadence filters pledge reminders at all — the member asked for those
  reminders, which argues they are essential-by-definition; (c) whether personal reminders need a
  short text template from the church or free member text (abuse/spam surface); (d) cap on personal
  reminders per member; (e) whether a cancelled pledge cancels its pending reminders (presumably
  yes — grill to confirm); (f) reminder previews in the member's calendar (the plan preview's
  sample-recipient pattern); (g) what happens to reminders when the member is archived or purged;
  (h) whether officers may edit a member's reminder rows beyond adding/cancelling (the row's
  history must say who moved what).
- The `windowed` skip reasons (`event_muted`, `period_muted`, `channel_blocked`,
  `cadence_filtered`, `no_contact`) already exist for event deliveries; reminder skips should reuse
  the same vocabulary so the audit story is one story.
- This spec amends, when approved: the events-offerings spec (reminder delivery + opt-out/quiet
  hours, today deferred to "the delivery integration" that this is) and the notifications spec's
  exclusion list (unification stays out; dispatch is shared).
