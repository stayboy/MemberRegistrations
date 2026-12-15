# Spec - Change notices and assisted composition

**Status:** **APPROVED 2026-12-03** (v5) and **folded** into `member-registrations-event-notifications.md`, with the
events and UI clauses it touches. This file remains the decision record and the synthesis `to-spec` produced;
where it and the folded clauses disagree, the folded clauses win. It was synthesised from the 2026-12-03 conversation
with `to-spec`, amended with the owner's answers to five seat-derived `grill-flash` rounds, and with the owner's
clarifications of the same date (one inherited body per slot, a dialog composer with a reason template and one reason
sentence, an audience that is everyone, and a drawing plan that cuts wave 0 before the fold). `to-spec` would publish this to a tracker; this repo has none (AGENTS 13), so
the spec lands in `documents/specs/`.

## Scope after the fold

**One body governs notices and reasons only.** The folded `member-registrations-event-notifications.md` keeps the
per-kind per-channel `content` map for **slots** (FR-54, FR-70), and the fold did not apply the one-body reshape to them.
The slot reshape - one body inherited by SMS and the inbox, email deviating, `ussd` retiring from the content enum -
is **backlogged** as its own template-content round with its own migration and wire gates, and Round 3 Q1 is withdrawn
until then. The clauses named in the folded spec win where this file and it disagree (AGENTS §1).

## Problem Statement

An officer cancels one date of an event - a service that is off, a rehearsal that cannot happen - and two things
go wrong. The members who were already told keep receiving the plan's scheduled reminders for a date that is not
happening, because cancelling an occurrence writes only the event and never touches the notification plan. And
telling everyone means writing the same paragraph four times, once per channel, under time pressure, in a register
that has to sound like the church.

## Solution

- **Two places to change an event, each owning what it can.** The **event detail** cancels a date. The
  **notification plan** stops what remains of a kind, and composes the notice that tells members the date is off.
- **A cancellation stops that date's notifications** in the same act, so nothing keeps sending about a date that
  is off.
- **One message, written once.** A slot or a reason authors **one body**; SMS and the inbox inherit it, and email
  inherits it while keeping its own subject. A channel deviates only when it must.
- **A notice is composed with assistance, or from scratch.** From a reason, the server resolves the reason
  template's placeholders from the event and the officer writes one **reason sentence**; from scratch, the officer
  writes the whole body. Either way the officer may take a single channel over before sending.
- **The notice goes to everyone** the plan's audience covers at the send instant, on every channel the recipient
  permits, from one authored act, either **now** or **with the plan's next send**.

## Answers recorded (owner, 2026-12-03)

| Gap                       | Answer                                                                                                                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1 move/postpone patterns | Cut from v1. Cancellation reasons only; the events model cannot move a date, so a moved notice would contradict the register.                                                                                                 |
| Q1 reason catalogue       | Reasons may be more numerous and **officer-defined**, each with a **content template** whose body every channel inherits.                                                                                                     |
| Q2 the two cancel doors   | One notification seam on the occurrence route. The recurrence-exception door is generation-only and not offered in the UI (UI FR-42e), and it refuses a `cancelled` exception.                                                |
| Q2 stop-the-kind          | The plan page's stop action **writes the live suppression and shares the instance-cancellation write**, with its own scope and reason.                                                                                        |
| Q3 the notice's date      | `occurrence_date` is required on every notice; `422 occurrence_not_found` when the event has no date on it.                                                                                                                   |
| Q4 send rules             | **Send now** is the default and behaves like retry; **Send with the plan** is the option. Cadence never filters a notice. A failed notice delivery may be retried; replay is refused.                                         |
| Q5 "sent"                 | `sent` remains the fanned-out state; every surface that shows it also shows the per-channel counts.                                                                                                                           |
| Q6 reason content         | Built with **template create's content definition pattern**, against the closed variable set.                                                                                                                                 |
| Q7 the fold               | FR-19/FR-83 are **written anew** (not restored); FR-95 is withdrawn; the notice migration **supersedes** the pending `notifications-change-kind` migration.                                                                   |
| Q8 double send            | The **draft id is the idempotency key**: a repeat send of one draft returns the existing notice and fans out nothing.                                                                                                         |
| Q9 document or string     | A notice stores the validated **document** per channel, rendered per member at fan-out, never one resolved string.                                                                                                            |
| Q9 sweep and the notice   | The sweep selects `change_notice_id is null`; the event-anchored extension is **cut**.                                                                                                                                        |
| Q9 cancelled instance     | The instance carries a closed **`cancellation_code`** and a free-text **`cancellation_reason`**; first writer wins.                                                                                                           |
| Q9 reason catalogue home  | Reasons get their own table and route and their own editor page under Notifications, not `notification_defaults`.                                                                                                             |
| Q9 recipients             | A notice resolves recipients at its **send instant**, not at the occurrence date.                                                                                                                                             |
| Inheritance               | **One body per slot and per reason**, inherited by SMS, inbox and email; email always has its own subject and may deviate its body; WhatsApp inherits the body's values into an approved template.                            |
| Audience                  | A cancelled date's notice goes to **everyone** the plan's audience covers — never only those already notified, because the register cannot know whether a member read the announcement elsewhere.                             |
| Starting states           | The composer opens **from a reason** or **from scratch**; the officer may switch to a reason and is asked before their typed text is replaced.                                                                                |
| Q3 the composer's surface | The composer is a **dialog** over the plan page, not a page of its own: it captures the reason, feeds that reason's content template with the frozen facts to produce the full message, and offers the from-scratch override. |
| Q3 composition mechanics  | A reason **template** dropdown, its placeholders resolved from the event's real values, and one **reason text** textarea whose contents fill the template's `reason` placeholder.                                             |
| Q1 editable draft         | The assisted path edits **only the reason sentence**; each rendered channel is read-only, with a per-channel **Write this channel myself** deviation.                                                                         |
| Q2 the placeholder        | A reason is refused at save unless each body it carries (and its email subject) has `{{reason}}`; an empty sentence is refused `422 reason_empty`.                                                                            |
| Q3 sentence contract      | The sentence is an **opaque value**, substituted last and never re-scanned; `{{` is refused `422 reason_not_plain`; length is capped against the **merged** body.                                                             |
| Q4 preview values         | The dialog renders **FR-16's synthetic sample recipient**, not member data, labelled "Sample recipient".                                                                                                                      |
| Q5 scratch and WhatsApp   | Scratch edits the same single body plus a subject, and picks the allowlisted change template, defaulted from `notification_defaults.change_whatsapp`.                                                                         |
| Q6 draft identity         | The draft read is a **write** returning a draft id and a `composeEtag`; the send names the draft and refuses `409 compose_stale`; the **draft id is the idempotency key**.                                                    |
| Q7 the note               | The occurrence note is shown read-only as "the register's note" and is **not** prefilled into member-facing text.                                                                                                             |
| Q8 queued notice          | **Send with the plan** is refused when the next send falls after the occurrence start; the plan-cancel confirmation names a queued notice.                                                                                    |

## User Stories

1. As an officer, I want cancelling a date to stop that date's notifications, so that members are not told to
   attend a date that is off.
2. As an officer, I want to see which notifications a cancellation stopped, so that I know the plan and the event
   agree.
3. As an officer, I want to cancel one date from the event detail, where I already am when I learn the date is off,
   so that I do not have to find another screen.
4. As an officer, I want the cancellation to ask for a reason, so that the record and the notice say why.
5. As an officer, I want the register's note beside the field while I write the member-facing sentence, so that I
   know what the office recorded without copying it.
6. As an officer, I want to compose a change notice from the plan page, so that I can see the audience, the
   channels and what has already been sent.
7. As an officer, I want a list of reasons, so that I do not have to invent wording under pressure.
8. As an officer, I want to write the message once and have every channel use it, so that a notice takes one
   paragraph, not four.
9. As an officer, I want email to keep its own subject and to be able to say slightly more, so that the letter
   reads properly without me rewriting the body.
10. As an officer, I want to add and edit a reason with a full message, so that the register keeps its voice and my
    next cancellation is one click.
11. As an officer, I want the reason to fill in the event's date, time and venue, so that the message is specific
    without my typing them.
12. As an officer, I want to write the reason sentence and take one channel over when it needs its own wording, so
    that the message fits this particular date.
13. As an officer, I want to start from scratch when no reason fits, so that the assisted text never traps me.
14. As an officer, I want the notice to reach every channel the plan permits, so that I do not send four notices.
15. As an officer, I want the notice to obey a channel I have switched off, so that a cost decision is not undone.
16. As an officer, I want the notice to send even to members on a minimal cadence, so that a cancellation is never
    filtered as a preference.
17. As an officer, I want the notice to go to everyone on the audience, not only the people who were reminded, so
    that nobody is left believing the service is on.
18. As an officer, I want to see exactly what each channel will send to a sample recipient, and who it will miss,
    before I confirm, so that a wording mistake is caught by me and not by 128 members.
19. As an officer, I want to send the notice now, or hold it to the plan's next send, so that I can choose between
    speed and a consistent send time.
20. As an officer, I want the plan page to show the dates whose notifications were stopped, so that I can see the
    plan's silence is deliberate.
21. As an officer, I want a quiet prompt when a cancelled date has no notice, so that forgetting is visible without
    being shouted at.
22. As an officer, I want the sent notice recorded append-only with its reason, actor, instant and per-channel
    counts, so that the church can answer "what did we tell them".
23. As an officer, I want a WhatsApp notice to use an approved template with every parameter filled, so that the
    send is not rejected.
24. As an officer, I want to stop the remaining reminders for one event from the plan page, so that I can cut noise
    without cancelling the date.
25. As an officer, I want that stop to be labelled "stop", not "cancel", so that I do not confuse it with
    cancelling the date.
26. As a member, I want one clear message about the change, so that I know what to do.
27. As a member reading USSD, I want the notice in my inbox with the same text, so that I am not excluded by my
    channel.

## Implementation Decisions

**One body per notice and per reason, inherited by every channel.**

- A **notice** and a **reason** share one shape: a **single authored body**, an optional **email
  deviation** (a subject, and optionally its own body), and a **WhatsApp** binding (an allowlisted template name
  with ordered parameter values).
- **SMS and the inbox render the body verbatim.** Email renders the body unless the slot or reason deviates, and
  always renders its own subject. A deviation is a per-channel override with a reset to the inherited body, shown
  as inherited until it is changed.
- **WhatsApp cannot inherit free text**, because the approved template fixes its wording. It inherits the body's
  **values** - the frozen facts and the officer's sentence - into the template's ordered parameters, authored once
  and validated for count and length.
- The body is authored against the closed variable set and the same validator the template editor already applies
  (FR-14, FR-16), so inheritance cannot produce a channel shape the editor would refuse.

**Authoring model.**

- A **change notice** is authored **per date of an event**, on its own append-only row: the reason used, and the
  document each channel sent.
- The notice is an instance of kind `change` **with no slot**, distinguished by its notice link. "Not a slot"
  replaces "not an instance" wherever the spec said the latter. It is never matched by a kind or slot suppression,
  and the date sweep selects `change_notice_id is null`, so a notice is never swept.
- Authoring requires a **revision in force**; without one the action is refused `409 plan_not_in_force`.
- The notice sends on every channel the recipient permits, and obeys a **channel** suppression. It is never
  filtered by cadence.
- **There is no template kind for it.** The template's kinds remain announce / reminder / starts / last; a
  published revision that carries a `change` body is refused `422 body_not_allowed`. The content-kind enum and the
  instance-kind enum are now different, and the fold says so.

**The reason catalogue.**

- Reasons live in their own table, `notification_change_reasons`: `{ id, label, content, retired_at, created_by,
created_at, updated_by, updated_at }`. `content` is the inherited shape above.
- Routes: `GET/POST /v1/notification-change-reasons`, `PUT /v1/notification-change-reasons/{id}`, and
  `POST /v1/notification-change-reasons/{id}/retire`. Retiring is not deleting; a sent notice stores the document
  that sent and a later edit never rewrites it (AGENTS 5).
- The editor is a page under Notifications, not the Admin defaults page, because FR-31 reserves the defaults for
  "policy and chrome, not content".
- **Why this is not the withdrawn `change` kind**: a reason is not revision-bound, is not a kind in the content
  map, never materialises as a slot or an instance of its own, and is not published with a plan. It is a drafting
  aid consumed once per notice, and the notice row is the record. If a future change makes a reason
  revision-bound or slot-bearing, it has become the withdrawn model and this clause must be reopened.

**Assisted composition.**

- The composer is a **dialog over the plan page**, not a page of its own. It holds a **reason template**
  dropdown, the selected template rendered per channel, and one **reason text** textarea.
- Selecting a reason template resolves every **event** placeholder to this event's real values and renders the
  channels with **FR-16's synthetic sample recipient** - a fixed placeholder name - labelled "Sample recipient".
  Member values exist only at fan-out.
- **The assisted path edits only the reason sentence.** Each rendered body is read-only; a **Write this channel
  myself** control takes one channel over as a scratch body, recorded on the notice as a deviation. The sentence is
  stored as `reason_sent`, and a deviation never silently replaces it.
- The **reason text** fills the template's `reason` placeholder. It is an **opaque value**: substituted last, never
  re-scanned, and refused `422 reason_not_plain` if it contains `{{`. It is **not** prefilled from the occurrence
  note, which is internal prose and may name a member; the note is shown beside the field, read-only, labelled
  "the register's note".
- The reason editor refuses to save a reason whose body, or whose email subject, lacks `{{reason}}`
  (`422 reason_placeholder_required`); a repeated placeholder is allowed, because it is one value rendered twice.
  The composer refuses an empty or whitespace-only sentence (`422 reason_empty`).
- The composer validates the **merged** body per channel at compose time, shows the live SMS segment range and
  USSD screen count, and caps the sentence at the smallest remaining budget across the channels the reason carries,
  computed against the audience's longest name (`422 reason_too_long`, naming the channel).
- The dialog shows **one channel at a time** in a switchable panel - SMS, Inbox, Email, WhatsApp - each with its own
  status line (segments, screens, subject, template and parameters), so the surface fits the viewport instead of
  stacking four renders. The confirmation still names every channel's count.
- The officer may switch templates; a switch replaces the reason text only after a confirmation.
- **From scratch** is the same dialog with no template: one body and an email subject, and, where the plan enables
  WhatsApp, the allowlisted change template with its parameters, defaulted from
  `notification_defaults.change_whatsapp`.
- The notice stores the **document that sent** per channel, built from the template, the reason text and the
  event's values; the reason text is stored as `reason_sent`.
- The notice carries a **title**, defaulting to the reason template's label, used by the inbox row.
- The `reason` placeholder belongs to the **closed variable set**, scoped to a reason template and a notice. It is
  refused on slot content, where a schedule has no change to explain.
- WhatsApp is not free text: the reason names an allowlisted template and **every** ordered parameter is prefilled
  and validated before the row is written. A reason whose WhatsApp content cannot fill its template is refused at
  authoring time. A notice never binds an image-header template it cannot fill; a plan's flier is reused where the
  render path already supports it.
- USSD gets no purpose-built screen: the inbox body is the notice's body.

**Audience.**

- A notice resolves recipients at its **send instant** - now, or the materialisation instant - not at the
  occurrence date, which is content.
- It goes to **everyone** the plan's audience covers, never only to members who were already notified, because the
  register cannot know whether they read the announcement elsewhere.
- Cadence never filters a notice. An explicit event or period mute and a channel block still suppress that
  channel's delivery, and the **inbox row is still written**, so every member receives a readable copy. The
  confirmation and the history name the exclusions by reason (`event_muted 3, channel_blocked 2, no_contact 1`).

**Send timing.**

- **Send now** (default): the notice fans out and dispatches immediately, like the audited retry action. It
  ignores the send window, the daily batch and cadence.
- **Send with the plan**: the notice is created as an instance and dispatches on the plan's normal tick and send
  hour. It obeys the window and the send hour, and is still exempt from cadence, because a change is not a
  preference. The composer refuses it when the plan's next **future** send falls after the occurrence's start
  (`422 plan_send_after_occurrence`), because telling members a service is off after it began is worse than not
  queueing at all.
- The **draft write** (`PUT .../change-notice-draft`) returns a draft id and a `composeEtag` over the event's
  rendered values, the reason's `updated_at` and the plan revision. The send names the draft and carries the
  etag; a fact that moved refuses `409 compose_stale` and re-renders for a fresh approval. The **draft id is the
  idempotency key**: a repeat returns the existing notice and fans out nothing.
- A plan cancel names any queued notice it will cancel, because FR-18's cancel sweeps future instances.
- Both timings write the same rows, the same audit and the same per-channel counts; the document is frozen at
  creation either way. A **failed** notice delivery may be retried; **replay** is refused for a notice.
- The confirmation shows the recipient count at the send instant. In "send with the plan" the count is recomputed
  at materialisation, and the history line reports the count that actually sent.

**Scheduled notifications change with the event.**

- The occurrence-cancel route writes the occurrence and calls the notification seam **in one transaction**, with
  the transaction client and the event id. If the sweep throws, the occurrence is not cancelled. The queue is not
  part of the transaction; the worker's claim re-reads the instance status, so a row cancelled after enqueue is a
  no-op.
- A repeat cancel with the **same trimmed note** returns the cancelled occurrence (`200`) and sweeps nothing
  again; a different note is `409` and never rewrites the frozen reason. The exception route refuses
  `kind: 'cancelled'` with `409 use_occurrence_cancel`, so there is one cancel door in practice.
- The sweep keys on the denormalised **`occurrence_date`, scoped through the event's plan**, and selects
  `change_notice_id is null`. `occurrence_id` is set where known and is never the key. Null-date instances are
  outside the sweep; the event-anchored extension is cut.
- A `scheduled` instance becomes `cancelled` with `cancellation_code` (`occurrence_cancelled`), the occurrence note
  in `cancellation_reason`, `cancelled_at` and `cancelled_by`. A `fanning_out` instance keeps its status and is
  **stamped** with the same code and instant; its deliveries not yet dispatched become
  `skipped/occurrence_cancelled`, and the send handler re-checks the stamp so a delivery created after the sweep is
  skipped too. `sending`, `sent` and `failed` deliveries stand. The sweep creates no delivery. **First writer
  wins**: a row already cancelled is not relabelled.
- **One instance-cancellation primitive, two callers.** The date sweep is one caller. The plan page's
  stop-this-kind and slot controls are the other: same write, `cancellation_code` `kind_suppressed` or
  `slot_suppressed`, scope by kind or by slot, and the control's note as the reason. The stop also writes the
  **live suppression**, one live row per `(event, axis, value)`; a repeat returns that row `200` and cancels
  nothing. Revoking the suppression stops future materialisation and does **not** restore cancelled rows, and the
  suppression dialog states the count and that the stop cannot be undone.
- Written inbox rows are kept and stay readable; the date's message still describes the session as it was. A
  cancelled instance creates no delivery, so it is never counted as a skipped delivery or listed as a failure.
- There is no un-cancel act. A restore would be a new act with its own audit and its own notice; it is backlogged.

**Record and read.**

- The notice stores `occurrence_date` (**required**), `occurrence_id` where known, its `draft_id` (the
  idempotency key), the reason id and `reason_sent`, its title, its actor and instant, and the document each
  channel sent.
- The occurrence note is **never** member-facing by default: the composer shows it read-only as "the register's
  note", and the notice stores it only as `cancellation_reason` on the swept instance, where it explains silence
  to officers.
- The plan page shows sent notices in its history with per-channel counts (`inbox 128, email 121/128, sms 0 -
off`), never a bare "everyone told".
- The prompt for a date with no notice is **one rail line**: `1 cancelled date - no notice sent`, listed on hover,
  scoped to dates that are cancelled, today or later, and whose notice has not reached `sent` - whether or not a
  `scheduled` instance remained at cancellation, so a date whose every kind already sent still has a door - with the
  line a disclosure and each hover date and cancelled row carrying **Send a change notice**. It clears when a notice
  for that date reaches `sent`, or when the date passes.
- The instance read exposes the occurrence, `cancellation_code`, `cancellation_reason` and `noticeId`, so the plan
  page explains silence without reading the events tables. A row with no reason reads
  `cancelled - occurrence cancelled` with **"No reason recorded"** beneath it.
- The four KPI counts and the "N cancelled" rail line count slot instances whose code is `occurrence_cancelled`
  only. A notice appears in the notice history, not the instances list.

**Seams.**

- **One instance-cancellation write**, shared by the date sweep and the suppression callers (above).
- **Composer**: a **draft write** (`PUT .../change-notice-draft`) returning a draft id and a `composeEtag`, and a
  send write that names the draft, carries the etag and the timing, and is idempotent on the draft id.
- **No new delivery path**: notices ride the existing instance and delivery rows.

## Proposals under the seat

The owner asked for speed and intuition. Each was disposed by a `grill-flash` round; the accepted ones are
settled and written above, and the rejected ones are recorded here.

- **Rejected by the owner:** an audience of "only those already notified". A cancelled date's notice goes to
  everyone (above).
- **Accepted:** one click from the cancel confirmation into the composer (navigation, not an inline composer);
  reusing the preview dialog's shell and the frozen revision's flier (the shell half superseded 2026-12-15: the composer takes its own shell per FR-83's stepper, sharing only the preview's render components - U4 grill Q11); a **Recent** group of three in the reason
  dropdown; a composer draft that survives a refresh, held client-side with the draft id. The reason dropdown is a
  **dropdown**, not a combobox with free text.
- **Rejected by the seat, and accepted:** starting from the last notice (it carries another date's prose); a
  prefill from the occurrence note (internal prose must not become member-facing by default).

## Testing Decisions

- Test **external behaviour only**: the response, the rows written, the deliveries created or skipped, the document
  stored and rendered.
- Cancelling a date cancels exactly that date's scheduled instances for that event, leaves another event's
  same-date instances alone, never selects a notice, and rolls the occurrence write back if the sweep throws.
- A second cancel with the same note returns the occurrence and sweeps nothing; a different note is `409`; the
  exception route refuses `cancelled` with `409 use_occurrence_cancel`.
- An already-`sent` announce stands; a `fanning_out` instance is stamped and its undispatched deliveries are
  skipped, including one created after the sweep; an already-cancelled row keeps its first code.
- The stop-this-kind control writes the suppression and the cancelled rows in one transaction, and a repeat
  cancels nothing.
- A notice survives a cancellation of its own date; a published revision carrying a `change` body is refused at
  save and at publish.
- Composition: one body renders identically on SMS and the inbox, and on email under its subject; an email
  deviation changes only email; a scratch message sends as written; switching to a reason asks first.
- Composition surface: the assisted path renders read-only bodies; **Write this channel myself** takes one channel
  over and records a deviation; the dialog shows the sample recipient, never a member's own values.
- The sentence is opaque: a reason whose body lacks `{{reason}}` is refused at save; an empty sentence is refused;
  a sentence containing `{{` is refused and never reaches a member; the merged body's cap names the channel that
  blew it, measured against the longest name in the audience.
- Staleness: a send whose `composeEtag` no longer matches is refused `409 compose_stale`; a repeat send of one
  draft id creates one notice and one fan-out.
- Per-member render: a body carrying `firstName` is different for two members, and the notice stores the document,
  not the rendered string.
- Audience: a member active at the send instant but not at the occurrence date is included; a member who joins
  after the send is not; a muted member receives the inbox row and no delivery, and the confirmation names the
  exclusion.
- Send timing: "send now" dispatches without the window, the daily batch or cadence; "send with the plan" obeys
  the window and hour but not cadence, and is refused when that instant falls after the occurrence's start; a
  failed notice delivery retries and a replay is refused.
- Channel rules: a suppressed channel is skipped; WhatsApp parameters are complete and valid before the row.
- Prior art: repository tests through the `Db` port, route tests through the app, and the mock-claims guard for the
  drawings.

## Out of Scope

- **Moving or postponing an occurrence's date or time in the events model.** Backlogged as its own events round;
  the notification consequences (a moved reason, the new date's materialisation, the new instant as a notice
  field) are named in that brief.
- The recurrence-exception door as a cancellation path; recorded, not built, until the events model makes the two
  writes agree.
- Un-cancelling a date.
- A bespoke USSD screen for a change notice; the inbox body is the notice.
- Notices that are edited or deleted after sending; append-only.
- One notice covering several dates; the prompt's key is one date, and a set would change it. Backlogged.

## Further Notes

- **Drawings today**: `31` draws the retired template-trigger form (bodies read-only, no per-channel authoring);
  `28` draws no cancelled row and no prompt; `39`/`40`/`46`-`48` draw per-channel authoring; `13` carries the event
  card. The composer, the reason editor, the inherited-body editor, the cancelled row and the rail prompt need
  re-cuts after this spec is approved, not before.
- **Specs today**: the notifications spec still carries the `change`-kind amendment (FR-95), and FR-19/FR-83 are
  marked superseded with their per-event text retired. The fold writes new clauses rather than restoring them, and
  it sweeps every site that still treats `change` as a content kind (FR-54's enum, FR-67, FR-68, FR-70, FR-88,
  FR-94, N-2, N-14, the Vocabulary, AC-5/AC-13/AC-88/AC-92).
- **Gates**: four.
  - **Migration** - **supersedes** the pending `notifications-change-kind` migration: the notice's
    `occurrence_date`, `occurrence_id`, `draft_id`, `reason_id`, `reason_sent`, `title` and per-channel documents;
    the instance's `cancellation_code`, `cancellation_reason`, `cancelled_at`, `cancelled_by`; the widened
    `skip_reason` for `occurrence_cancelled`; the `notification_change_reasons` table; and
    `notification_defaults.change_whatsapp`.
  - **Composer wire** - the draft write with its `composeEtag`, the send write with its timing and draft id, and
    the instance read.
  - **Events wire** - the idempotent occurrence cancel (`200` on the same note) and the exception route's
    `409 use_occurrence_cancel`.
  - **Reason editor** - a new UI surface with its own drawing and claim.
