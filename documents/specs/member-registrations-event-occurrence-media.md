# Spec - Event-occurrence triggers and instance media

**Status:** **DRAFT 2026-12-23 — pending the grill round**

**Source:** Owner brief (2026-12-23), captured by the `interview` verb with the `to-spec` skill in round
`event-occurrence-media`:

> Let's work on event occurence events and attachments that could trigger notifications. eg. when events
> are explicitly marked opened at a set time, a sub activity in the event takes place. eg. in a church
> bible study starts in a session, sermon starts, a media or document is posted, etc. allow member to
> have access to event instance media that could be attached. eg. streaming link, brochure, etc.
> interview conversation. note interview keyword used here

**Author:** Synthesised from the owner's brief (the `interview`/`to-spec` seat).

**Related:** `member-registrations-events-offerings.md` (events, occurrences, offerings),
`member-registrations-event-notifications.md` (templates, plans, slots, instances, deliveries, fliers),
`member-registrations-member-notifications.md` (member-added reminders, notification kinds, member
notifications and plan extension), `member-registrations-event-audience.md` (audience visibility),
`member-registrations-headcount.md` (explicit session close), `member-registrations-api.md` (wire
contract, schema and error conventions), `member-registrations-ussd.md` (member surfaces),
`member-registrations-member-record.md` (guardians, contacts, purge),
`documents/backlog.md` ("Event-occurrence triggers and instance attachments (media)").

## Vocabulary

These are the owner's nouns and the repository words they must be reconciled with. Several are
deliberately left undefined in detail because the grill must settle their meaning; where a term already
exists in the repository, the existing meaning is noted and the collision is recorded in **Further
Notes**.

- **Event-occurrence trigger** — a condition or act at an event occurrence that causes a notification
  to members. The brief's examples are an occurrence being explicitly marked opened at a set time, a
  sub-activity starting, and a media or document being posted. The final trigger vocabulary is open.
- **Occurrence opened / explicitly marked opened at a set time** — the brief's first trigger example:
  an event occurrence is opened explicitly at a time set for it. This is not yet a repository concept.
  Today occurrence "live" is derived from the clock against the occurrence date and start/end window,
  the UI must not read a stored live flag or ask the operator to declare "live" (events FR-4b), and the
  only explicit session lifecycle act is **End of session / End session** (headcount HC-6). Whether
  "opened" is a new stored act, a scheduled instant, or a change to the existing live rule is open.
- **Sub-activity** — an activity inside an event (for example a Bible study session or a sermon) whose
  start is a trigger example. There is no sub-activity model today: events are parents and their dated
  children are `event_occurrences`. Whether a sub-activity is a nested occurrence item, an event of its
  own, or another shape is open.
- **Media or document posted** — the brief's third trigger example: a media item or document is
  attached/published and that act (or a set time) notifies members. "Posted", its author, its timing
  and whether edits/replacements trigger again are open.
- **Event instance / event occurrence** — the brief says "event instance media"; the repository's
  target model calls a dated child of an event an **occurrence** (`event_occurrences`). "Instance" also
  names a notification **slot instance** in the event-notifications spec, so this draft uses
  **occurrence** for the event date and **notification slot instance** only for the notification
  engine. The mapping from the brief's "instance media" to occurrence-level, event-level or
  sub-activity-level is open.
- **Occurrence / instance media attachment** — a media item or document made available to members for
  an event occurrence (or whatever level the grill chooses), such as a streaming link or a brochure.
  It is distinct from the existing **flier**, which is a public immutable poster image owned by a
  notification plan revision, and from event **offerings** attached to the parent event.
- **Streaming link** — an external URL to a stream associated with an occurrence (the brief's first
  media example). Whether it is a link-only attachment or also a file, and how its visibility and
  lifetime work, is open.
- **Brochure** — a document or file attached to an occurrence (the brief's second media example).
  Accepted formats, storage, security and delivery are open.
- **Member access** — how an active member (and, where the existing rules require it, a guardian or a
  linked member) can reach occurrence media that the member is entitled to see: through USSD, the
  member-scoped API, a notification/inbox link, or another member surface. The surface list, access
  control and lifetime are open.
- **Interview conversation** — the owner's instruction to capture the brief through the `interview`
  verb (`to-spec`) and then put the frontier to a `grill-me` round. It names the process, not a product
  feature. No implementation, migration or wire change is authorised by this draft.

## Problem Statement

The register can schedule an event and its occurrences and can send time-offset notifications about
them, but it cannot react to **what happens at an occurrence** and has nowhere for a member to find
material attached to that occurrence.

Today:

- Notification plans materialise fixed slots (`announce`, `reminder`, `starts`, `last`) anchored to a
  revision, event start/end or occurrence start/end, plus an authored change notice for one date. A
  slot fires because its resolved time is due, not because an occurrence was opened, a sub-activity
  started, or a media item or document was posted. Those events have no trigger.
- A flier is the only image media in the notification model: a public, immutable poster image owned
  by a plan revision and delivered as a poster, not a member's link or document for an occurrence.
- There is no first-class sub-activity inside an occurrence, and no occurrence media or document
  attachment. A streaming link or brochure must be sent by hand or not at all, and a member who
  receives a message has no durable member-facing place to open or revisit it from the event date.
- Members therefore miss time-sensitive moments ("we are open", "the Bible study has started", "the
  sermon has started") and cannot reliably reach the stream or document that belongs with the
  occurrence they are attending or following.

## Solution

As the brief requests, the feature is to let **things that happen at an event occurrence trigger
notifications**, and to let **members access media and documents attached to an event occurrence**
(for example a streaming link or a brochure). The owner's examples are an occurrence explicitly
marked opened at a set time, a sub-activity starting (a Bible study session, a sermon), and a media
or document being posted.

This is a draft solution shape, not a settled design. The grill round must settle:

1. **What a trigger is and where it lives.** Whether trigger-anchored notifications extend the
   existing notification plan/template/instance machinery, form a new trigger kind, or are a separate
   event-driven path; and how template wording, variables, channels, gates, deduplication and history
   work for them.
2. **What triggers exist in v1.** How the owner's three examples are modelled: explicit opening
   (including its relationship to the existing clock-derived live state and End of session), a
   sub-activity model and its start, and the posting/publishing act for a media or document
   attachment.
3. **What media is attached to.** Event occurrence, parent event, sub-activity, or an inheritance
   between those levels; what attachment kinds are in scope (external links, uploaded documents,
   maybe images/audio/video); and what lifecycle (draft, visible, replaced, expired, removed) applies.
4. **How members reach it.** The member surfaces and access control for occurrence media, including
   USSD, the member-scoped API, notification/inbox content, guardian routing and the existing audience
   visibility rule.
5. **How delivery behaves under existing rules.** Audience selection, mutes, channel blocks, quiet
   hours, cadence, service-plan metering, retry and audit for any new notifications.

The open frontier is listed in **Further Notes**. Nothing in this section settles a question.

## User Stories

1. As a member, I want to be notified when an event occurrence I am in the audience for is explicitly
   opened, so that I know the session has started without watching the clock.
2. As a member, I want the opening notice to carry the right event and date, so that I do not act on a
   different occurrence's opening.
3. As an events officer, I want to mark an occurrence opened at a set time, so that the opening notice
   fires when the session actually opens rather than at a fixed offset.
4. As an events officer, I want to correct an accidental opening without sending a second contradictory
   notice, so that the record and the members' messages agree.
5. As a member, I want to be notified when a sub-activity in an occurrence starts (for example a Bible
   study session), so that I can join it when it begins.
6. As a member, I want to be notified when the sermon starts in a service, so that I can follow the
   part of the service I care about.
7. As an events officer, I want to define the sub-activities of an occurrence and when each starts,
   so that the register can trigger notices for them.
8. As an events officer, I want a sub-activity to carry its own name and time, so that the notice says
   "Bible study" or "Sermon" rather than using an unclear event label.
9. As a member, I want to be told when a sub-activity is cancelled or moved, so that I do not wait for
   something that is not starting.
10. As a member, I want to be notified when a media item or document is posted for an occurrence, so
    that I know the stream, notes or brochure are available.
11. As a member, I want to open the streaming link attached to an occurrence, so that I can join the
    service remotely.
12. As a member, I want to open or download a brochure or document attached to an occurrence, so that
    I can read the material on my phone or later.
13. As a member, I want to reach occurrence media from the notification or inbox item that announced
    it, so that the message and the material are one path.
14. As a member, I want to find occurrence media from the event or occurrence in USSD, so that I can
    reach it again when I no longer have the message.
15. As a member, I want to see only the media and occurrences meant for my audience, so that material
    for another group is not exposed to me.
16. As a member, I want the occurrence media I am entitled to see to remain distinguishable from the
    event's offerings and from a public poster, so that I know what I am opening.
17. As a member, I want my event mute, channel block, quiet hours and other notification preferences
    to govern any new trigger notices consistently with the rest of the notification system, so that
    a new notice type is not a back door around my choices.
18. As a member, I want every trigger notice I receive recorded in my inbox like other church messages,
    so that I can re-read it and see what I was told.
19. As a guardian-linked member, I want trigger notices and media access to follow the same routing
    and access rules as my other event notifications, so that nothing leaks by a different path.
20. As a member using a basic phone, I want a reachable way to get the streaming link or document from
    USSD or an SMS, so that I am not excluded because USSD cannot render a poster or file.
21. As a future mobile-app client, I want the same occurrence media and trigger notices the member
    surfaces use, so that the app is not a second system.
22. As an events officer, I want to attach a streaming link to one occurrence, so that the link is not
    shown against another date of the same event.
23. As an events officer, I want to attach a brochure or document to an occurrence, so that members
    have the right file for that date.
24. As an events officer, I want to attach material once and have it available for the right future
    dates where that is the chosen behaviour, so that a recurring event does not require a manual copy
    every week.
25. As an events officer, I want to control when an attachment becomes visible to members, so that I
    can prepare material before posting it.
26. As an events officer, I want to replace a wrong attachment without breaking a link or notice that
    already went out where that is required, so that corrections are safe.
27. As an events officer, I want to withdraw or expire an attachment, so that a stale stream link or
    document stops being offered.
28. As an events officer, I want to preview which members will receive a trigger notice and on which
    channels, so that I do not send a costly blast by accident.
29. As an events officer, I want trigger notifications to avoid duplicate sends when an action is
    repeated or retried, so that a moment does not notify twice.
30. As an events officer, I want trigger sends and attachment changes recorded with actor and time, so
    that I can answer who opened the occurrence or posted the document.
31. As an events officer, I want occurrence media to respect cancelled occurrences and archived
    events, so that material is not surfaced for something that is no longer happening.
32. As a church administrator, I want new trigger notices metered and gated like other church sends,
    so that they sit inside the plan allowance and delivery records.
33. As an auditor, I want to see the trigger, the notification instance and the media attachment that
    caused a member to be contacted, so that a member's question can be traced end to end.
34. As a member, I want links and documents to be safe to open and not expose other members' personal
    data, so that a public or forwarded link cannot leak register data.
35. As a purged member, I want my personal data erased without deleting a shared church event or
    another member's access to its media, so that erasure remains limited to my record.

## Implementation Decisions

**None are settled by this interview capture.** The following are existing seams and constraints that
the grill must reuse, extend or deliberately amend; selecting a shape is the grill round's job.

- **Events and occurrences are the parent and dated-child model.** `events` is the parent and
  `event_occurrences` holds dated rows (`date`, `start_time`, `end_time`, `status`
  `scheduled | held | cancelled`, `note`, venue override). Member-notifications amendments add
  occurrence sources (`series`, `manual`, `member_date`), a member-scoped member-date occurrence, a
  venue text column and partial uniques keyed by `(event_id, date, venue)` / `(event_id, date,
member_id)`. Any trigger or attachment that targets an occurrence must state what it means for
  recurring, manual, venue-keyed, member-date and non-attended events, and for a cancelled occurrence.
- **Occurrence liveness is currently derived, not stored.** Events FR-4b computes live/past/not-started
  from the occurrence's date and start/end window against the clock in the event timezone, and
  explicitly says the UI MUST NOT read a stored live flag or ask the operator to declare "live".
  Headcount HC-6 makes **End of session** the only explicit session-level close, with no enforcement
  of close. The brief's "explicitly marked opened at a set time" therefore needs an explicit decision:
  is it a new open act/instant, a scheduled instant, or a change to the live rule? Any change to those
  clauses is a spec amendment, not an implementation detail.
- **There is no sub-activity seam today.** Events carry parent-level fields and dated occurrences; no
  table or route models an activity inside an occurrence. The grill must choose the model (nested
  occurrence item vs separate event/occurrence vs another shape), its fields, who writes it, how it
  relates to the occurrence's times and venue, and how cancellation/reconciliation affects it.
- **Notification plans are time-offset and frozen.** The existing engine materialises slots
  (`announce`, `reminder`, `starts`, `last`) from a frozen template revision into plan rows and
  notification slot instances, using one resolver for preview and materialisation and the tick sweep
  plus pg-boss for dispatch. A condition/state-change trigger (opened now, posted now) does not fit
  an offset slot without a new kind or a separate path. Reuse candidates include a new trigger kind on
  the plan/template, an event-driven instance creation path feeding the same fan-out/gates/inbox/
  deliveries, or a separate trigger notifier. The grill must settle template wording and variables,
  channel content, recipient selection at trigger time, deduplication/idempotency, cancellation,
  retry, change/replacement notices, and how the plan page and deliveries surfaces show them.
- **Existing gates and member preferences are the notification baseline.** Channel block, event/period
  mutes (including narrowed kinds), cadence, quiet hours, destination/guardian routing, inbox
  records, `reminder_events` ledger and the service-plan `channel_out` metering are existing
  constraints. New trigger notices must be classified against them (which slot/kind vocabulary,
  which mutes cover them, whether they are time-critical, whether they meter, and what happens when a
  member has no contact).
- **The flier path is a poster store, not a general document service.** `FlierStore` is a port with
  `s3` and `db` adapters; `event_fliers` is plan-scoped, accepts WebP/JPEG/PNG up to 2 MiB, refuses
  animated media, serves public immutable tokens at `/fliers/{token}` and `/f/{token}`, and forbids
  member data. Occurrence media (a streaming URL, a brochure or another document) likely needs a
  different model or a widening of this one: authenticated vs public access, content types, size
  limits, link validation, download/disposition, revocation/expiry, versioning, audit, and storage
  cost. Whether to reuse the store port, add a new asset store, or store only external links is open.
- **Member visibility rides the audience predicate and member-record rules.** Event audience
  visibility, guardian routing, purge erasure and no-store caching are settled in neighbouring specs.
  New media reads must decide their route surface (bearer `/v1` member-scoped route vs public token
  route vs USSD gateway), cache headers, how a low-end USSD screen carries a link or document, and
  whether a media link is ever public like a flier. AGENTS §6 forbids personal data in public
  responses and requires `Cache-Control: no-store` for personal-data responses.
- **History is append-only.** Attachments, triggers and notices should fit the repository's
  append-only history conventions: who attached/opened/posted, when, what replaced or withdrew it, and
  what was sent to whom. Purge must erase a member's personal data without deleting a shared event or
  another member's access; the exact media ownership and purge interaction is open.
- **Wire and schema discipline.** Any new model lands through Zod contracts and generated OpenAPI,
  embedded SQL migrations, and both database drivers (PGlite + pg), per AGENTS §11–§12. A migration,
  a wire-contract change, auth/visibility or a deleted public route is a §17 hard gate if it reaches a
  build round; this draft authorises none of them.
- **No package or UI commitment is made here.** The grill must decide whether this feature needs
  portal authoring surfaces, USSD screens, notification-plan editor changes and mocks; §16's Fluent
  UI-first and dependency-gate rules apply to any later UI round.

## Testing Decisions

No testing seam is finally selected until the grill settles the model. The draft records the
highest-level seams to test through once decisions exist:

- **Occurrence trigger seam.** Exercise the public route or worker path that records/publishes a
  trigger condition (opening, sub-activity start, media/document post), then assert the external
  outcome: notification slot instances/messages/deliveries (or the chosen equivalent), inbox rows,
  skip/hold reasons, and idempotency on repeated action or retry. Prefer the existing notification
  tick/worker seam and route seam over unit-testing internal helpers.
- **Media attachment and member-access seam.** Through the API (and USSD flow where applicable),
  attach a link/document to the chosen level, publish/schedule/replace/withdraw it, and assert what a
  member in the audience sees, what a member outside the audience cannot see, what a guardian sees,
  content headers/cache behaviour, and what remains after occurrence cancellation, event archive or
  member purge.
- **Notification-rule integration.** Assert trigger notices pass through the settled gates in the
  existing precedence (mute/block/quiet hours/cadence/destination, as amended), carry the correct
  event/occurrence context and template variables, appear in the inbox, and respect the plan's
  metering and retry semantics.
- **Schema tests on both drivers.** Any migration or repository change is tested against both PGlite
  and pg, per AGENTS §12; tests assert persisted rows and API responses, not private helpers.
- **Prior art.** Existing event-parent/occurrence suites, notification tick/fan-out/delivery suites,
  notification-plan and template suites, flier upload/serve suites, USSD flow suites, and member
  audience/guardian/purge tests are the patterns to follow. No test may pass by running zero cases.

## Out of Scope

- Implementation, migrations, wire changes, UI/USSD mocks or package introductions in this interview
  capture round. The next step is the grill round, then spec review and owner approval before any
  build round.
- `interview` as a product feature; it is only the owner's process verb for this capture.
- A live-streaming platform, video transcoding/hosting, DRM, CDN or document authoring/office suite.
  The brief's examples are a streaming **link** and a **brochure/document**, not building a media
  service.
- Replacing the existing event notification plan engine, headcount model, offerings model or flier
  poster path. They are reuse candidates and constraints; any change to their settled clauses is a
  separate explicit amendment.
- Anything the grill decides belongs to a later phase (for example a native member app, public
  marketing pages, payment flows or broad new channels).

## Further Notes

### Provenance and process

This draft was written by the `interview`/`to-spec` seat on 2026-12-23 from the owner's verbatim brief
and the existing specs above. The owner's word "interview" is the session trigger for this capture and
the following `grill-me` round; it is not a settled product noun. The draft deliberately leaves the
model open. The round doc is `documents/rounds/event-occurrence-media.md`; the backlog row is in
`documents/backlog.md`.

### Where the brief rubs against today's specs

1. **"explicitly marked opened" vs derived live.** Events FR-4b says the UI must not read a stored live
   flag or ask the operator to declare "live"; headcount HC-6 has only explicit **End of session**.
   The grill must decide whether the brief adds a new explicit **Open** act (with its own stored
   instant and audit), whether "opened" is simply the occurrence's scheduled start, or whether the
   existing live definition changes. Whichever is chosen must amend FR-4b/HC-6 explicitly.
2. **"event instance media" vs occurrence/notification vocabulary.** The repository retired the
   `event_instances` table in the event-parent migration and calls a dated child an **occurrence**;
   **slot instance** is a notification-engine row. The grill should fix the product vocabulary and
   the attachment level (occurrence, parent event, sub-activity, or inherited).
3. **"media or document posted" vs fliers.** The only existing member-facing media is the plan's
   flier, a public immutable image tied to a plan revision. Streaming links and brochures need a
   visibility/access model that may not be public. The grill must decide whether this is a new
   occurrence-media asset model, an extension of `FlierStore`/`event_fliers`, or link-only metadata,
   and how it relates to the existing flier design set.

### Open questions for the grill seat

The following frontier is proposed for the numbered grill round (each question needs a recommendation
and cost before answers are recorded in this spec). None is answered by this draft.

**Triggers and semantics**

1. **Trigger set.** Is the v1 trigger set exactly the brief's examples (occurrence explicitly opened,
   sub-activity start, media/document posted), or is it a closed extensible vocabulary? Should
   existing plan slots (`starts`, `reminder`, `last`, `change`) remain the only scheduled notices, with
   these new triggers strictly state-change driven?
2. **Meaning of "explicitly marked opened at a set time".** Who performs the opening (officer,
   scheduled job, automatic at a set instant, someone at the event)? Is there a distinct "opened at"
   instant separate from occurrence start? What happens on re-open, early/late opening, or correction?
   Does it amend FR-4b/HC-6?
3. **Sub-activity model.** Are sub-activities first-class children of an occurrence (name, start/end,
   venue, optional description), separate events/occurrences, or another shape? Who creates them, can
   they be ad hoc, how do they reconcile with recurrence/cancelled occurrences, and can they carry
   their own media?
4. **"Posted" semantics.** Is a media/document attachment created in draft and made visible in a
   separate publish/post act? Does posting trigger once, retrigger on replacement/edit, or allow a
   deliberate notify verb? What if an attachment is posted before the occurrence, after it ends, or
   during a quiet period?
5. **Trigger timing and suppression.** Do triggers fire immediately on the action, or are they
   deferred by quiet hours/church send window/batching? Do they have a plan or template, a default
   template, or free officer text? How are duplicate actions, retries, late triggers and
   cancelled/archived occurrences handled?

**Notification engine integration**

6. **Engine shape.** Do trigger notices extend notification plans/templates with a new slot/trigger
   kind, create ordinary slot instances from a trigger path, or use a separate event-driven notifier?
   Does a trigger require a plan in force (coverage), or work independently of the plan page?
7. **Recipients.** Who receives a trigger notice: the event audience at the occurrence date, members
   who attended/clocked in, members who opened the occurrence, officers, or a subset? How are
   guardian-routed members and members with no contact handled?
8. **Member gates and vocabulary.** Which existing gates apply (channel block, event/period mute and
   narrowed kinds, cadence, quiet hours, destination)? Is there a new muteable kind for trigger
   notices, or do they fall under `starts`/another kind? Are they time-critical like `starts`?
9. **Content and channels.** What wording can a trigger notice carry (template variables for
   occurrence/sub-activity/media, link rendering), which channels carry rich links or files in v1,
   and how does a USSD inbox render a link/document reference?
10. **Records, audit and metering.** What table/kind records the trigger, its instance, target
    members and send outcome? Does it appear in the existing Deliveries grid, digest, failure retry
    and replay? Does it reserve against the service-plan `channel_out` allowance?

**Media / attachment model**

11. **Attachment level and inheritance.** Is media attached to a single occurrence, the parent event
    (default for all its occurrences), a sub-activity, or several levels with inheritance/override?
    How does this work for recurring, manual, venue-keyed, member-date and non-attended occurrences?
12. **Kinds of attachment.** Are links only (streaming URL, external document URL), uploaded files
    (brochure/PDF), or both? What other media (images, audio, video) are allowed, what limits and
    MIME/type rules apply, and is external link validation/scheme restriction required?
13. **Storage and serving.** Reuse `FlierStore` (`s3`/`db`) or a new asset port? Are attachments
    public-token addresses like `/fliers/{token}` or member-authenticated routes? How are access
    control, short SMS/USSD links, no-store/personal-data rules, download disposition, revocation and
    retention handled?
14. **Lifecycle and corrections.** What states exist (draft, scheduled/visible, expired, withdrawn)?
    Does replacing a brochure or stream link change what an already-sent notice points to, or freeze
    a version/token? What happens on occurrence cancellation, event archive, member purge, and
    cancellation of a sub-activity?
15. **Member discovery and access surfaces.** Where in USSD can a member see occurrence media (the
    event/occurrence detail, the notification inbox, a new screen)? Which member-scoped API read
    serves a future app? How do audience visibility, guardian access and a basic phone's inability to
    render media interact?
16. **Authoring surface and permissions.** Which officer roles/surfaces create sub-activities and
    attachments (portal event/occurrence detail, plan editor, USSD)? V2 has no per-officer
    authorization; any future role restriction must be stated. What audit rows and confirmation copy
    are needed?
17. **Naming and compatibility.** Confirm the product terms (occurrence vs instance, sub-activity,
    trigger, media attachment, streaming link, brochure) and whether existing specs' vocabulary
    (`event_occurrences`, `event_fliers`, `notification_slot_instances`) is amended or only mapped in
    the UI.
18. **Delivery scope and gates.** Confirm whether this feature needs a new migration, new wire
    routes, any auth/visibility change, public routes, and whether it also covers the portal UI,
    USSD screens and notification-plan editor changes in a phased build. Any §17 hard gate must be
    named for its build round; this draft names none.
