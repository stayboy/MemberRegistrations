# Spec - Event-occurrence triggers and instance media

**Status:** **APPROVED 2026-12-23 by the owner** — §2 review ACCEPT on `mistral-large-4` with
four fixes confirmed (DRAFT 2026-12-23 captured by the `interview` verb with the `to-spec` skill;
grill round `event-occurrence-media-grill` answered by the owner 2026-12-23 — Q1–Q26 all yes, Q4
with the scheduled-trigger delta). **Amended 2026-12-25** (shortened first-party link — owner answers
Q1–Q8 to `occurrence-media-tinyurl-grill`; **reopened short-code amendment 2026-12-25** — owner answers
Q1–Q12 to `occurrence-media-shortcode-grill`: 12-hex code (48 bits), lowercase hex, `/m` + short-host
per-IP rate limiter, mint-time prefix uniqueness, legacy routes live, `bit.ly/<12-hex>` mock placeholder;
owner named the wire-contract and security/abuse review gates; **alphanumeric amendment 2026-12-25** —
owner answers Q1–Q10 to `occurrence-media-alphanumeric-code-grill` (Q1–Q10 yes; Q3 agreed): 10-character
Crockford base32 code (50 bits, alphanumeric 0–9 + letters excluding I/L/O/U; lowercase canonical,
case-insensitive input with I/L→1, O→0 and hyphens ignored; `bit.ly/9c1e4a7b2d` mock placeholder);
awaiting §2 review and explicit owner re-approval). **Amended 2026-12-25 (verified anonymous access,
owner answers Q1–Q23 to `verified-anonymous-access-grill`)**: a per-item `allowVerifiedAnonymous`
flag and occurrence access-code panel join the event detail Media tab; the ordinary anonymous
Activities path stays without a Media action, while a separate code-gated anonymous path is owned by
`member-registrations-verified-anonymous-access.md`; `/m/{token}`, legacy `/m/<16-hex>` and the
short-host capability routes, their headers/statuses/limiter and OpenAPI contract stay unchanged and
possession-based. This verified-anonymous-access amendment was **approved by the owner on
2026-12-25** after §2 review ACCEPT (`ollama-cloud/mimo-v2.6-pro`) and diff-glance CONFIRMED. Build
follows in three chained rounds plus the verified-anonymous-access rounds; each opens under its own
named §17 gates.

**Source:** Owner brief (2026-12-23), captured by the `interview` verb with the `to-spec` skill in round
`event-occurrence-media`:

> Let's work on event occurence events and attachments that could trigger notifications. eg. when events
> are explicitly marked opened at a set time, a sub activity in the event takes place. eg. in a church
> bible study starts in a session, sermon starts, a media or document is posted, etc. allow member to
> have access to event instance media that could be attached. eg. streaming link, brochure, etc.
> interview conversation. note interview keyword used here

**Related:** `member-registrations-events-offerings.md` (events, occurrences, offerings),
`member-registrations-event-notifications.md` (templates, plans, slots, instances, deliveries, fliers),
`member-registrations-member-notifications.md` (member-added reminders, notification kinds, member
notifications and plan extension), `member-registrations-event-audience.md` (audience visibility),
`member-registrations-event-headcount.md` (explicit session close), `member-registrations-api.md` (wire
contract, schema and error conventions), `member-registrations-ussd.md` (member surfaces),
`member-registrations-member-record.md` (guardians, contacts, purge), `member-registrations-service-plans.md`
(SP-FR-4 admission and metering), `member-registrations-verified-anonymous-access.md` (the
2026-12-25 verified-anonymous-access amendment), `documents/rounds/event-occurrence-media-grill.md` (the answered
2026-12-23 frontier), and `documents/rounds/occurrence-media-tinyurl-grill.md` (the answered 2026-12-25
shortened-link frontier), and `documents/rounds/occurrence-media-shortcode-grill.md` (the answered
2026-12-25 short-code-length frontier), and
`documents/rounds/occurrence-media-alphanumeric-code-grill.md` (the answered 2026-12-25 alphanumeric
encoding frontier).

## Vocabulary

- **Event-occurrence trigger** — a condition or act at an event occurrence that causes a notification
  to members. V1 trigger kinds, closed and additive: `occurrence_opened`, `activity_start`,
  `media_posted`. Existing plan slots (`announce`, `reminder`, `starts`, `last`) remain the only
  time-offset scheduled notices; `change` stays the officer-authored per-date notice.
- **Occurrence opened / explicitly marked opened** — an append-only officer fact (`opened_at` server
  instant, `opened_by`) recorded by an explicit **Mark opened** action, separate from clock-derived
  live state and from End of session. A scheduled open may also be set explicitly by the officer to go
  off at a set time (owner delta 2026-12-23): the officer is in charge and aware; there is no default
  or automatic schedule.
- **Sub-activity** — a first-class child of one occurrence (`occurrence_sub_activities`): name,
  required start time, optional end time, status `scheduled | cancelled`, actor/timestamps, venue
  inherited.
- **Media or document posted** — an occurrence media attachment prepared in draft and published by an
  explicit **Post** act, setting `posted_at`/`posted_by`, visible and firing `media_posted` once;
  edits/replacements do not retrigger.
- **Event instance / occurrence** — "event instance media" maps to the existing **occurrence**
  (`event_occurrences`); there is no `event_instances` table. **Notification slot instance** names the
  notification-engine row only.
- **Occurrence media attachment** — a link or PDF belonging to exactly one occurrence or one of its
  sub-activities; distinct from the plan-owned public **flier** poster and from event **offerings**.
- **Streaming link** — an external HTTPS link attachment (max 2048 chars, validated, never fetched by
  the server). **Brochure** — an uploaded PDF attachment (`application/pdf`, magic-byte sniffed, max
  10 MiB).
- **Member access** — an identified member (or, for an under-18 member, a direct guardian per A-4)
  reaching occurrence media through USSD, the member-scoped API or a notification link; the public
  `/m/{token}` capability URL (with its legacy `/m/<16-hex>` prefix path) and the configured first-party
  short link are the only public surfaces.
- **Interview conversation** — process-only: the owner's `interview` verb (`to-spec` then `grill-me`),
  not a product feature, schema, route, attachment kind or mock.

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

Let things that happen at an occurrence trigger notifications, and let members reach media/documents
attached to that occurrence:

1. **Three triggers only.** `occurrence_opened` (explicit officer Mark opened, or an officer-set
   scheduled open instant), `activity_start` (a sub-activity's start time reached, tick-driven), and
   `media_posted` (an attachment explicitly posted). No rule builder, no extra triggers in v1.
2. **Explicit occurrences and sub-activities.** Officer `Mark opened` records an append-only fact
   (live stays clock-derived; End session unchanged); an officer may also set a scheduled open
   instant explicitly for the occurrence, handled by the tick. Sub-activities are occurrence-owned
   children with a start time; their start fires on the tick.
3. **Occurrence media.** HTTPS links and PDFs attached to one occurrence or sub-activity, prepared in
   draft, published by **Post**, served via the canonical capability URL `/m/{token}` and a shortened
   first-party link on the configured short host (`<short-host>/<10-char Crockford base32>`), listed in USSD from the
   occurrence detail (Media action), carried in inbox/text-channel messages via `{{mediaUrl}}`.
4. **One notification engine.** Trigger notices are slot-less instances of the existing plan engine
   (template revision defines trigger content, fan-out/gates/inbox/deliveries/retry/digest/metering as
   today), with the SP-FR-4 admission applied once in shared fan-out for slots and triggers alike.

## User Stories

1. As a member, I want to be notified when an event occurrence I am in the audience for is explicitly
   opened, so that I know the session has started without watching the clock.
2. As a member, I want the opening notice to carry the right event and date, so that I do not act on a
   different occurrence's opening.
3. As an events officer, I want to mark an occurrence opened now, or set a scheduled open instant
   explicitly, so that the opening notice fires when the session opens — with me in charge and aware.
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
9. As an events officer, I want to cancel a moved sub-activity and use the change notice when members
   must be told, so that the schedule stays truthful without a new trigger kind in v1.
10. As a member, I want to be notified when a media item or document is posted for an occurrence, so
    that I know the stream, notes or brochure are available.
11. As a member, I want to open the streaming link attached to an occurrence, so that I can join the
    service remotely.
12. As a member, I want to open or download a brochure or document attached to an occurrence, so that
    I can read the material on my phone or later.
13. As a member, I want to reach occurrence media from the notification or inbox item that announced
    it, so that the message and the material are one path.
14. As a member, I want to find occurrence media from the event occurrence in USSD (Media), so that I
    can reach it again when I no longer have the message.
15. As a member, I want to see only the media and occurrences meant for my audience, so that material
    for another group is not exposed to me.
16. As a member, I want occurrence media to remain distinguishable from offerings and the public
    poster, so that I know what I am opening.
17. As a member, I want my event mute, channel block, quiet hours, cadence and other preferences to
    govern trigger notices consistently with the rest of the notification system.
18. As a member, I want every trigger notice I receive recorded in my inbox like other church messages.
19. As a guardian-linked member, I want trigger notices and media access to follow the same routing
    and access rules as my other event notifications (a direct guardian of a minor sees the child's
    occurrence media per A-4).
20. As a member using a basic phone, I want a reachable way to get the streaming link or document from
    USSD or an SMS, so that I am not excluded because USSD cannot render a file.
21. As a future mobile-app client, I want the same occurrence media and trigger notices the member
    surfaces use, so that the app is not a second system.
22. As an events officer, I want to attach a streaming link to one occurrence, so that the link is not
    shown against another date of the same event.
23. As an events officer, I want to attach a brochure or document to an occurrence, so that members
    have the right file for that date.
24. As an events officer, I want a Copy to future occurrences action on save, so that a recurring event
    does not require a manual copy every week.
25. As an events officer, I want to prepare material in draft and Post it when ready, so that
    attachment visibility and notification are one explicit act.
26. As an events officer, I want to replace a wrong attachment without breaking a link or notice that
    already went out, so that corrections are safe.
27. As an events officer, I want to withdraw or expire an attachment, so that a stale stream link or
    document stops being offered.
28. As an events officer, I want to preview projected recipients and channels, and to be warned (typed
    acknowledgement above the SMS threshold) before a trigger blast, so that I do not send a costly
    notice by accident.
29. As an events officer, I want trigger notifications to avoid duplicate sends when an action is
    repeated or retried, so that a moment does not notify twice.
30. As an events officer, I want trigger sends and attachment changes recorded with actor and time, so
    that I can answer who opened the occurrence or posted the document.
31. As an events officer, I want occurrence media to respect cancelled occurrences and archived events,
    so that material is not surfaced for something that is no longer happening.
32. As a church administrator, I want new trigger notices metered and gated like other church sends,
    so that they sit inside the plan allowance and delivery records.
33. As an auditor, I want to see the trigger source, the notification instance and the media
    attachment that caused a member to be contacted, so that a question is traceable end to end.
34. As a member, I want links and documents to be safe to open and not expose other members' personal
    data, so that a forwarded link cannot leak register data.
35. As a purged member, I want my personal data erased without deleting a shared church event or
    another member's access to its media, so that erasure remains limited to my record.

## Implementation Decisions

- **Trigger set and vocabulary (Q1–Q3).** V1 has exactly `occurrence_opened`, `activity_start` and
  `media_posted` in a closed additive enum, action/state-driven. Existing slots stay the only
  time-offset notices; `change` stays the officer-authored per-date notice; no rule builder, no extra
  v1 triggers. "Interview conversation" is process-only (no product feature/schema/route/mock).
  "Event instance" maps to the existing occurrence (`event_occurrences`); slot instance stays the
  notification-engine row; occurrence media stays separate from the plan flier and offerings; no
  renames or backfills of existing tables/routes.
- **Opened: explicit act plus officer-set scheduled trigger (Q4–Q5; owner delta 2026-12-23).** An
  authenticated officer presses **Mark opened** on an occurrence, recording an append-only
  `occurrence_opened` fact (`opened_at` server instant, `opened_by`). Live stays clock-derived; **End
  of session** stays the only close; event detail may show "Opened · time" separately without
  changing FR-4b's live rule (events FR-4b and headcount HC-6 explicitly amended for this marker).
  **Scheduled open:** the officer may explicitly set a scheduled open instant for an occurrence, and
  the trigger goes off at that set time through the tick/materialiser path; the schedule must be set
  explicitly by the user — no default or automatic schedule (the user is in charge and aware), and a
  scheduled open instant must be in the future; it is never back-dated. Manual Mark opened is allowed
  once on an active event's non-cancelled occurrence dated today in the event timezone; no
  back-dated opening. **Correction:** an appended `opening_voided` row
  (actor/at/reason) voids the open fact and suppresses the pending trigger if it has not fanned out;
  once a notice has sent it cannot be unsent — both facts remain and no second automatic notice is
  sent (an officer may send a change notice). A repeated Mark opened returns the existing fact and
  sends nothing; re-opening after a void does not notify again in v1.
- **Sub-activities (Q6–Q7).** `occurrence_sub_activities` rows owned by one `event_occurrences` row:
  name, required `start_time`, optional `end_time`, status `scheduled | cancelled`, actor/timestamps,
  venue inherited; no own venue/description/recurrence template in v1. Officers create/edit/cancel
  per occurrence in the portal; no automatic copy from a recurrence or sibling occurrence.
  `activity_start` fires automatically when the sub-activity's `start_time` is reached in the event
  timezone through the existing notification tick (like `starts`); creating or moving a sub-activity
  after its start instant records no trigger; moving or cancelling before the start retimes/cancels
  the pending due row. No automatic sub-activity cancelled/moved notice in v1 — the officer cancels
  the pending trigger and uses the existing per-date change notice if members must be told.
- **Posting and lifecycle (Q8, Q18).** An attachment is prepared in draft and separately **Post**ed:
  `posted_at`/`posted_by` set, visible, firing `media_posted` once; editing metadata of an already
  posted item does not retrigger; replacing publishes a new immutable revision re-pointing the same
  item/token without retriggering. Posting is allowed on an active event's non-cancelled occurrence
  before or after the occurrence ends (late brochures/recordings are still posts); archived events
  and cancelled occurrences are read-only and cannot post; no silent-publish verb in v1. States:
  draft/published/withdrawn plus optional `visibleUntil`; withdrawal stops the token and listing
  immediately (410/404); expiry is checked at read time; occurrence cancellation/event archive hides
  all its media without rewriting history; no bytes are hard-deleted; no automatic correction notice
  in v1.
- **Engine (Q9).** Trigger notices extend the existing plan/template/instance machinery. A template
  revision may define content for the three trigger kinds alongside its 1–20 time-offset slots; a
  plan in force freezes that revision; at the trigger instant the source fact creates a slot-less
  `notification_slot_instances` row (kind = trigger kind, no slot, occurrence id/date, frozen
  revision, trigger source link) that runs through existing fan-out, gates, inbox, deliveries, retry,
  digest and metering. A trigger requires an active event, a plan in force and content for that
  trigger kind in the frozen revision; with no plan/content the source fact is recorded but no
  notice sends and the UI says so (no error). Templates still need at least one scheduled slot in v1
  (a trigger-only plan is a later change); no trigger is pre-materialised before its instant; a later
  plan revision never sends retroactively. Every trigger instance carries occurrence id/date so
  FR-96's occurrence-cancel sweep and archive sweep include it.
- **Timing and quiet hours (Q10).** `occurrence_opened` and `media_posted` enqueue immediately on the
  officer's commit, while an officer-set scheduled open fires from the notification tick at its set
  instant; `activity_start` is emitted by the tick with the same <=15-minute cadence floor as
  `starts` (a coarser deployed trigger refuses/holds the plan opening like `starts`). Opened (manual
  or scheduled) and activity-start are time-critical and bypass quiet hours and the church send
  window like `starts`; `media_posted` is held to the first opening outside quiet hours and the
  church window like `announce`/`reminder`.
- **Recipients (Q11).** Every trigger notice resolves recipients from the event-audience intersection
  predicate used by plans and member visibility at that occurrence's date (deduplicated, excluding
  archived/purged/not-yet-joined; registered visitors only when the audience names visitors;
  `tracksMembers = false` still uses visibility) — not attendees, clocked-in members or only members
  who opened. Guardian routing keeps N-4.
- **Eligible events and occurrences (Q12).** Triggers, sub-activities and occurrence media are
  available only on shared occurrences of `attended` and `series`/`manual` `non_attended` events;
  `member_date` events are excluded (plan-only personal notices) and an occurrence-less non-attended
  event has nowhere to attach or trigger. Authoring may happen on draft or active events; archived
  events and cancelled occurrences are read-only; triggers fire only on an active event's
  non-cancelled occurrence.
- **Gates, mutes and cadence (Q13).** The three trigger kinds are first-class `SkipKind`/instance/
  content kinds, added to `notification_mutes.kinds` and the event send-controls kind axis; channel
  blocks, whole-event mutes, period mutes, event/kind/slot/channel suppressions and plan cancellation
  apply as for slots. `occurrence_opened` and `activity_start` behave like starts-like essential
  notices (delivered on `all`, `essential` and `minimal`), while `media_posted` behaves like
  `announce` (delivered on `all`/`essential`, skipped `cadence_filtered` on `minimal`). The inbox row
  is written whenever the SMS body exists; `life_event_opt_out` never applies (member-date excluded).
- **Template content and channels (Q14; owner delta).** Templates for triggers define the message
  content per channel (email subject/body, SMS, inbox/USSD, WhatsApp approved template) in the frozen
  revision with closed variables `{{subActivityName}}`, `{{mediaTitle}}` and `{{mediaUrl}}`.
  `mediaUrl` renders the canonical shortened first-party link `https://<short-host>/<10-char Crockford base32>`
  (the configured short host; USSD/inbox display `<short-host>/<10-char code>` without the scheme) and is allowed
  in email body/text, SMS, derived inbox and authored USSD body; refused in WhatsApp parameters
  (WhatsApp carries title/sub-activity name only — no URL-button template in v1).
  `flierUrl`/`flierImage` stay slot-only; no file is attached to any channel in v1. Preview renders
  trigger kinds per channel with sample sub-activity/media values.
- **Attachment ownership and copy (Q15).** An attachment belongs to exactly one occurrence or
  optionally one of its sub-activities, never to the parent event with inheritance. A **Copy to
  future occurrences** authoring action on save creates separate occurrence-owned rows (each with its
  own token and trigger history) for the future scheduled non-cancelled occurrences currently stored;
  occurrences generated later by the 90-day horizon start empty. Venue-keyed/manual occurrences are
  addressed by occurrence id; member-date occurrences get none.
- **Attachment kinds (Q16).** Either an external `https://` link (max 2048 chars, validated
  scheme/host, never fetched by the server) or an uploaded PDF (`application/pdf`, magic-byte sniffed,
  max 10 MiB; no HTML, SVG, images, office files, video or audio). Short required title, optional
  description (<=280 chars), `subActivityId` when sub-activity-scoped. Streaming links are links,
  brochures are PDFs; poster images stay on the existing flier path.
- **Storage and serving (Q17).** Leave `event_fliers` untouched; add occurrence-media/revision tables
  plus a shared asset-store port and adapters (extracting `FlierStore`'s s3/db adapters with a
  `media/` key namespace). The 10-char base32 code is served only at the short-host root
  (`/:code` on the configured short host, never under `/m`), and alphabet-invalid input answers the
  existing `404 media_not_found`. Both PDF and link items get one unguessable first-party canonical URL
  `/m/{token}` outside `/v1` and a **canonical shortened first-party link** on the configured short host
  (`<short-host>/<10-char Crockford base32>`, derived deterministically from the existing stable token's
  first 50 bits (the top 48 bits are the token's first 12 hex characters), alphanumeric alphabet
  0-9 + letters excluding I/L/O/U, canonical display lowercase; input is case-insensitive with I/L→1,
  O→0 and hyphens ignored, while B/8, S/5, Z/2 and G/6 stay distinct; the resolver decodes to the 50-bit
  value, looks up the 12-hex token prefix and verifies the full re-encoded code, keeping the
  `rows.length !== 1` not-found guard; a mint-time prefix-uniqueness check regenerates the token on a
  collision; no alias table, no backfill, code format frozen once links are sent): PDFs stream with
  `Content-Type: application/pdf`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`
  and `Cache-Control: private, no-store`; links answer `302` to the stored HTTPS target (no
  user-supplied redirect; token row checked live) with `Cache-Control: no-store`; withdrawn/expired/
  cancelled tokens answer 404/410. The shortened host serves the same live resolver directly (same
  statuses, headers and `no-store`); no external shortener or alias cache sits in front, and the short
  host, `/m/{token}` and the legacy `/m/<16-hex>` prefix path on `PUBLIC_BASE_URL` remain live
  permanently through the same resolver for already-sent links. Both `/m/*` and the short-host route sit
  behind one per-client-IP fixed-window rate limiter (60 requests/min/IP, Postgres-backed through the
  shared `auth_rate_limits` table with key `m:<ip>`, counting 200/302/404/410 equally, `429
rate_limited` with `Cache-Control: no-store`, never echoing the token). The short host is configured by a validated `MEDIA_SHORT_BASE_URL` setting (default
  `PUBLIC_BASE_URL` in development/tests; required explicitly in production, where it may equal
  `PUBLIC_BASE_URL`; maximum host length 19
  characters with the 10-char code so USSD `10c` keeps two items inside 182), with owner-side
  DNS/custom-domain/TLS routed to the same deployment; rollback changes only which base new links mint
  from, never removes the old host or route. The public route exposes only the capability token,
  never member data; member listing stays authenticated/member-scoped and `no-store`; the upload dialog
  warns documents are shareable by link and must not contain member personal data.
  **2026-12-25 verified-anonymous-access amendment (Q11):** these `/m/{token}`, legacy `/m/<16-hex>`
  and short-host routes, their headers/statuses, the 60/min/IP limiter and their OpenAPI contract stay
  unchanged and possession-based. An occurrence access code gates only the anonymous USSD
  discovery/listing and display of the shortened link in
  `member-registrations-verified-anonymous-access.md`, never the bytes or redirect; a forwarded link
  still opens by possession and the portal warning states that residual shareability.
- **Member access (Q19).** Media listing and reads evaluate the occurrence audience at its date for
  an identified member (owned phone/WhatsApp in USSD; member-number-scoped API for a future app),
  returning 404 for hidden occurrences, with no public listing or directory. A direct guardian of an
  under-18 member sees the child's occurrence media under A-4 (only a direct `guardian` edge; chained
  guardians out of scope), while guardian-routed trigger deliveries follow N-4. Anonymous USSD
  callers get no media list or read through the ordinary Activities flow; the separate
  verification-code-gated anonymous path is owned by
  `member-registrations-verified-anonymous-access.md` and does not change member or A-4
  direct-guardian visibility (2026-12-25 Q10/Q19 amendment). The existing USSD guardian visibility
  gap is reconciled in build round 1 under the auth/visibility gate.
- **Discovery surfaces (Q20; shortened-link amendment 2026-12-25).** USSD `Activities -> event` gains a
  **Media** action only when that occurrence has at least one published non-expired item, opening a
  new `activities.media` screen listing titles/types and the shortened first-party link
  (`<short-host>/<10-char Crockford base32>` without the scheme, e.g. the mock's `bit.ly/9c1e4a7b2d`
  placeholder for the configured short host; `bit.ly` is a synthetic placeholder, never called) or
  "link sent by SMS" as an edge fallback where a URL genuinely cannot be shown; `activities.media` has
  its own `pageSize` (two items at 182, one item at Nalo 120, `0 More` when more remain) and is
  read-only. The ordinary anonymous Activities detail still carries no Media action; the anonymous
  `Event access` flow, its sub-activity and media screens and its truthful fallback are owned by
  `member-registrations-verified-anonymous-access.md` (Q2/Q12/Q20, 2026-12-25). Inbox body, SMS and email carry the rendered title plus the canonical shortened link
  (absolute `https://<short-host>/<10-char code>`; USSD/inbox show host/path without the scheme);
  WhatsApp carries title only. A member-scoped
  `GET /v1/members/{memberNo}/occurrences/{occurrenceId}/media` (no-store) serves a future app the same
  metadata, keeping `url` as the full `/m/{token}` path and `shortUrl` as the absolute shortened link
  `https://<short-host>/<10-char code>` (and `shortToken` the 10-char code); hidden
  occurrence gives 404. `/m/{token}`, legacy `/m/<16-hex>`, and the first-party short host are the only
  public surfaces, all backed by the same live resolver and rate limiter; literal external shorteners
  (`tinyurl.com`/`bit.ly`) are not adopted (data-processor boundary). A basic-phone member reads the
  shortened link from USSD or SMS and opens it in a browser, or asks the office. OpenAPI
  descriptions/snapshot, renderer/preview/delivery tests, UI copy/fixtures and the affected USSD and
  portal mocks are re-cut to the `bit.ly/<10-char code>` placeholder and owner-signed (protected-writer
  - §10a review) before worker dispatch.
- **Authoring surface and permissions (Q21).** Sub-activities and occurrence media are authored in
  the portal event detail (occurrence-row actions/panels); trigger content is authored in the existing
  template editor; nothing is authored in USSD. Any authenticated officer may write (V2 has no
  per-officer authorization; UI must not imply it), `X-Actor-Id` is required and every write appends
  actor/time/reason audit rows; draft events allow preparation, active events allow occurrence-level
  sub-activity/media/open writes as an explicit exception to events FR-39's active-event edit lock,
  and archived events/cancelled occurrences are read-only. Confirmation copy states the
  occurrence/date and whether a trigger will notify. The 2026-12-25 verified-anonymous-access
  amendment adds the per-item `allowVerifiedAnonymous` flag and the occurrence `Event access code`
  issue/list/void panel to this same event detail Media tab; any authenticated officer may write,
  `X-Actor-Id` is required and flag/issue/void changes are audited
  (`member-registrations-verified-anonymous-access.md` Q15/Q19).
- **Preview and acknowledgement (Q22).** Before **Mark opened** or **Post**, the dialog shows
  server-computed projected recipient and channel counts at the occurrence date (and the
  template/plan preview shows each trigger kind per channel with sample values), and requires the
  existing typed `acknowledgement` when projected SMS reach exceeds `sms_confirm_threshold`, unless
  the trigger kind or SMS channel is suppressed or has no SMS body. If the plan has no in-force
  revision or the frozen template lacks that trigger kind, the action still records the fact but the
  dialog reads "no trigger notice will send". No per-member recipient list is shown (counts only).
- **Trigger records and idempotency (Q23).** Each trigger source is an append-only row (occurrence
  open/void fact, sub-activity start state, media published revision) and each trigger instance links
  to its source (and media item where relevant) with a unique key per source, plan and trigger kind,
  so repeats, worker retries and late jobs cannot duplicate an instance or message. Trigger deliveries
  appear in the existing Deliveries grid (new kind filter values), failure digest, retry and replay
  paths; replay of a sent trigger delivery is allowed only under the existing
  occurrence-still-ahead/source-not-withdrawn-or-cancelled check (or explicitly refused). Audit shows
  trigger -> instance -> deliveries -> media.
- **Metering (Q24).** SP-FR-4 admission is implemented once in shared fan-out for every instance —
  existing plan slots and triggers alike: reserve one `channel_out` unit per projected delivery
  channel at admission, finalise to the actual `sent` count (failed/skipped/cancelled -> 0), and
  refuse an instance atomically with `plan_allowance` when any channel's allowance is short. For a
  trigger, the open/post/sub-activity fact still commits, but no inbox or delivery rows are written
  for the refused notice, the trigger instance records `plan_allowance`, and the response/officer
  surface names the shortfall; existing plan slots follow the same refusal from now on. This amends
  the event-notifications fan-out and service-plans SP-FR-4 texts (plan slots now refuse
  `plan_allowance` on shortfall, alongside FR-4b/HC-6); those cross-spec amendment lines land with
  build round 1.
- **Privacy, purge and retention (Q25).** Occurrence-media rows and stored bytes are church-owned
  shared assets, not member-owned: purging a member leaves the event, its sub-activities and its
  attachments intact for other members while purge continues to erase the member's own notification
  inbox, deliveries' destination snapshots, settings, guardian links and member-date occurrences as
  N-10/FR-36 and the member-record spec require. Officer actor identifiers on audit rows remain audit
  history (not erased as member PII); the upload dialog warns against personal data in shareable
  PDFs; withdrawn/expired/cancelled bytes are retained (not deleted) for history with no automatic
  retention or purge job in v1. Occurrence access codes and their append-only audit rows are
  church-owned audit history, not member-owned; member purge leaves them and the occurrence media
  intact while erasing the member's own data (2026-12-25 verified-anonymous-access Q17 amendment).
- **Delivery rounds and gates (Q26).** Three chained build rounds after §2 review and owner approval:
  (1) data, API, shared fan-out/metering, member-scoped read and public `/m` capability route (trigger/
  media/sub-activity engine); (2) portal event detail and template editor/plan preview (Fluent UI,
  re-cut mocks and baselines); (3) USSD media screen and inbox/activity-detail re-cut (mock, baseline
  and glossary). The owner names each §17 hard gate per build round: migration, wire-contract change,
  auth/visibility (public media route and member-scoped audience/guardian access) and security review
  of PDF serving/redirect. No new direct dependency is planned; any UI mock or baseline is committed
  in the round that builds that surface. The 2026-12-25 verified-anonymous-access feature follows its
  own two build rounds and owner-named gates in `member-registrations-verified-anonymous-access.md`
  and changes none of this spec's delivered behaviour except the amendments above.

## Testing Decisions

- **Trigger seam.** Exercise the public route or worker path that records a trigger condition
  (Mark opened / scheduled open, sub-activity start via tick, Post), then assert instances, inbox
  rows, deliveries, skip/hold reasons, and idempotency on repeated action or retry.
- **Opened facts and corrections.** Assert append-only open/void rows with actor/time, today-only
  manual Mark opened on active non-cancelled occurrence, scheduled open firing at its explicit
  officer-set instant, void suppressing a pending trigger, no second automatic notice after send,
  repeated open idempotent, no re-notify after void.
- **Sub-activities.** Assert occurrence-owned child CRUD, per-occurrence authoring and inherited
  venue, tick-fired start at start time in event timezone, no trigger on past start, retime/cancel
  before start, no automatic change notice.
- **Occurrence media.** Assert draft→Post one-shot `media_posted`, no retrigger on edit/replace,
  post allowed before/after occurrence end on active non-cancelled occurrence, read-only archived/
  cancelled; HTTPS-link and PDF validation (size, sniff, scheme, never fetched); stable-token
  replacement; withdraw/expiry 404/410; capability URL headers (`nosniff`, disposition, no-store, 302) on the canonical `/m/{token}` route, the legacy `/m/<16-hex>` path and the shortened first-party `<short-host>/<10-char Crockford base32>` route
  (same live resolver and per-IP rate limiter, 10-char code derived from the first 50 token bits and
  resolved via the 12-hex prefix lookup + full-code verification, case-insensitive input with I/L→1,
  O→0 and hyphens ignored, all routes resolving the same item, 429 `rate_limited` no-store on abuse,
  mint-time prefix-uniqueness retry); list/read 404 for hidden occurrences; `url` full `/m/{token}` and
  `shortUrl` absolute `https://<short-host>/<10-char code>` + `shortToken` in the member-scoped read;
  guardian media access for a minor per A-4; purge leaves shared media while erasing member data.
- **Engine and gates.** Assert slot-less trigger instances with frozen template content and variables
  (`subActivityName`, `mediaTitle`, `mediaUrl`; WhatsApp refuses URL), plan-in-force requirement,
  immediate vs tick timing, quiet-hours bypass for opened/activity-start and hold for media-posted,
  audience-at-occurrence-date recipients (not attendees/opened), trigger kinds in mutes/suppressions/
  cadence (essential-like opened/activity-start; media-posted skipped on minimal), cancel/archive
  sweeps, Deliveries grid/digest/retry/replay rules.
- **Metering.** Assert shared SP-FR-4 admission for existing plan slots and triggers alike: reserve
  per projected channel, finalise actual sent count (0 on failed/skipped/cancelled), atomic
  `plan_allowance` refusal with fact still committed, no inbox/delivery, instance records
  `plan_allowance`, existing slots follow the same refusal.
- **Preview/acknowledgement.** Assert server-computed projected counts, typed acknowledgement above
  `sms_confirm_threshold` for projected SMS unless suppressed/no SMS body, "no trigger notice will
  send" state when no plan/content, no per-member list.
- **USSD and UI.** Assert `activities.media` Media action only with published non-expired items,
  listing titles/types + the shortened link (`<short-host>/<10-char code>`) at 182 and Nalo 120 with the
  media pageSize (one item at 120, two at 182, `0 More` when more remain), "link sent by SMS"
  edge fallback, inbox/SMS/email link rendering (absolute shortened link; WhatsApp title only),
  inert/read-only boundaries; portal landing/dialog/editor surfaces per signed mocks (preview/Post
  copy updated to the shortened link).
- **Short-link config and code.** Assert `MEDIA_SHORT_BASE_URL` validation, default `PUBLIC_BASE_URL`
  in development/tests, the production-required-explicitly rule (may equal `PUBLIC_BASE_URL`), the 19-character short-host cap,
  and the short-host route serving the same live resolver (statuses, headers, `no-store`); assert the
  10-char Crockford base32 code encodes the first 50 token bits (50 bits) and resolves through the
  12-hex prefix lookup + full-code verification, case-insensitive input with I/L→1/O→0 and hyphens
  ignored while B/8, S/5, Z/2, G/6 stay distinct, invalid alphabets answer 404 `media_not_found`, the
  `/m/*` pattern keeps legacy 16–64 hex live, the per-IP rate limiter answers `429 rate_limited`
  no-store without echoing the token, a mint-time prefix collision regenerates the token (both
  drivers), and `10c` with two items at the 19-character maximum host fits 182 (and the Nalo-120 cut
  fits 120).
- **Schema tests on both drivers.** Any migration or repository change is tested against both PGlite
  and pg, per AGENTS §12; tests assert persisted rows and API responses, not private helpers.
- **Verified anonymous access (2026-12-25).** The new flag, occurrence access-code routes, USSD
  `Event access` flow and restricted-occurrence visibility exception are tested at their own seams in
  `member-registrations-verified-anonymous-access.md`; assert the public `/m/{token}`, legacy
  `/m/<16-hex>` and short-host routes, headers, statuses, limiter and OpenAPI are unchanged (Q11) and
  the ordinary anonymous Activities detail still has no Media action.

## Out of Scope

- Implementation, migrations, wire changes, UI/USSD mocks or package introductions in this spec
  round. Build follows §2 review, owner approval and named gates per round (Q26).
- `interview` as a product feature; it is only the owner's process verb for this capture and the
  `grill-me` round.
- `interview conversation` as an attachment/content kind (process-only, Q1).
- A live-streaming platform, video transcoding/hosting, DRM, CDN or document authoring/office suite;
  other attachment types (HTML, SVG, images, office files, video, audio) and file attachments on
  messages.
- Trigger-only plans without a scheduled slot (later change); a generic condition/rule builder;
  extra v1 triggers (attendance start, offering count, occurrence end); automatic sub-activity
  cancelled/moved notices; a fourth trigger kind; automatic correction notices.
- Replacing the existing event notification plan engine, headcount model, offerings model or flier
  poster path; renaming/backfilling `event_occurrences`, `event_fliers` or
  `notification_slot_instances`.
- Per-officer authorization, USSD authoring, member-created events, non-member recipients, public
  media directories or anonymous media listing outside the officer-flagged verification-code-gated
  path in `member-registrations-verified-anonymous-access.md`, automatic asset deletion/retention
  jobs.

## Further Notes

### Provenance and grill answers

The draft was captured by the `interview`/`to-spec` seat on 2026-12-23 from the owner's verbatim
brief; the `grill-me` seat wrote `documents/rounds/event-occurrence-media-grill.md` (26 questions,
recommendations and costs). **Owner answers 2026-12-23:** Q1–Q26 all accepted as recommended, with
**Q4 delta**: "Allow scheduled trigger to go off at set time. This schedule must be set explicitly by
user. Intent is to ensure user is in charge and aware. Templates to set message content for triggers
must be defined to use variables for forming notification message." (The trigger-template variables
are recorded in Q14's `{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}`.) Rejected alternatives
recorded: process-only "interview conversation" as content kind (Q1 — rejected; no product feature);
renaming `event_occurrences` (Q2); a rule builder or extra triggers (Q3); future auto-open without
explicit officer schedule (Q4 — the owner allowed an explicit officer-set schedule, not default
auto-open); mutable `opened_at` (Q5); recurring sub-activity templates (Q6); auto sub-activity change
trigger (Q7); `notify:false` publish path (Q8); a separate notifier (Q9); holding or bypassing all
triggers (Q10); attendee/opened targeting (Q11); member-date media (Q12); reusing `starts`/`announce`
kinds (Q13); WhatsApp URL buttons/email attachments (Q14); parent-inherited media (Q15); other file
types/virus scanning (Q16); putting media in `event_fliers` or authenticated-only file route (Q17);
mutable bytes in place (Q18); public directory/anonymous media (Q19); USSD-native file download
(Q20); USSD authoring/per-officer roles (Q21); per-member recipient list (Q22); blind trigger replay
(Q23); triggers-only metering or grandfathering slots (Q24); member-owned/auto-purged media (Q25);
single-round delivery without gates (Q26).
**2026-12-25 tinyurl-style shortened-link grill** (`occurrence-media-tinyurl-grill`, Q1–Q8; owner answers
Q1 first-party short host agreed, with `bit.ly` noted as a much shorter USSD example than tinyurl;
Q2–Q8 yes). Rejected alternatives recorded: literal external `tinyurl.com`/`bit.ly` shortener (data
processor, credentials, alias lifecycle and revocation outside our boundary); an 8-hex/32-bit code for
the unauthenticated capability (brute-force/collision privacy risk); a dedicated short-code/alias
table and backfill migration (deterministic 16-hex token prefix suffices); keeping only `/m/<16-hex>`
without a configured short host; leaving inbox/SMS/email on different URL forms; and relying on
external alias deletion for withdrawal (the live resolver stays authoritative).
**2026-12-25 short-code-length grill** (`occurrence-media-shortcode-grill`, Q1–Q12; owner answers **all
yes** as recommended): shorten the code after the short host to **12 hex characters (48 bits)** on
lowercase hex — no base32/base62 and no 7-char/8-hex code; add one per-client-IP fixed-window rate
limiter (60/min/IP, Postgres-backed, 200/302/404/410 counted, `429 rate_limited` no-store) in front of
`/m/*` and the short host; add a mint-time prefix-uniqueness check with token regeneration and keep the
resolver's not-found guard; keep deterministic derivation from the token prefix (no alias table, no
migration); keep `/m/{token}`, legacy `/m/<16-hex>` and the short host on one resolver; cap the
configured short host at 17 characters so `10c` keeps two items inside 182; `shortUrl` absolute
`https://<short-host>/<12-hex>` and `shortToken` the 12-hex code; owner named the wire-contract and
security/abuse review gates (no migration, no external data processor); settle the spec before worker
dispatch and re-cut/re-sign mocks to `bit.ly/<12-hex>` placeholder. Rejected alternatives: 16-hex kept
(owner's length concern), 10-hex/40-bit (borderline), 8-hex/32-bit (weak without limiter), 7-char
base62 / 8-char base32 (below 48/64-bit baseline; case-sensitive/extra codec), persisted code/alias
table and backfill (migration, rotation), external shortener (data processor), and declining the
limiter (would force keeping 16 hex).
**2026-12-25 alphanumeric-code grill** (`occurrence-media-alphanumeric-code-grill`, Q1–Q10; owner
answers **all yes**, Q3 agreed; owner asked whether only alphabets were allowed and no digits/hyphens —
clarified: Crockford base32 is alphanumeric, digits 0–9 plus letters excluding I/L/O/U, and hyphens are
accepted/ignored on input but not displayed, with other special symbols excluded for URL/typing):
5-char codes rejected (25–30 bits: not sufficient even with the limiter); adopt **10-character Crockford
base32 (50 bits)** with canonical lowercase display and case-insensitive input (I/L→1, O→0, hyphens
ignored; B/8, S/5, Z/2, G/6 distinct), derived from the first 50 token bits with 12-hex prefix lookup +
full-code verification and no alias/migration; `/m/*` keeps legacy 16–64 hex and the short code lives on
a separate strict short-host matcher (never under `/m`); host cap 19; `shortUrl`/`shortToken` the
10-char code; `bit.ly/9c1e4a7b2d` placeholder; owner's wire-contract and security/abuse review gates
reconfirmed as covering this alphabet/length change. Rejected alternatives: 5-char codes in any alphabet
(base62 29.8 bits, base36 25.8, base32 25), 8-char base62/base36/base32 and 7-char base62 (below or only
matching the 48-bit baseline with case-sensitivity/ambiguity costs), 9-char base62 (case-sensitive),
12-hex kept (length concern), persisted code/alias table (migration), and special symbols/hyphen
grouping displayed (URL/typing cost, no entropy gain; hyphens ignored on input only).

### Where the brief rubs against today's specs — resolved

1. **"explicitly marked opened" vs derived live:** settled as an explicit officer Mark opened fact
   plus an officer-set scheduled open instant (tick), with live still clock-derived and End of
   session unchanged; FR-4b/HC-6 amended explicitly for the marker (Q4–Q5).
2. **"event instance media" vs occurrence vocabulary:** mapped to occurrence media on
   `event_occurrences` children; no `event_instances` table, no renames (Q2).
3. **"posted" vs fliers:** settled as a separate occurrence-media model with a shared asset-store
   port and `/m/{token}` capability URL; `event_fliers` untouched (Q8, Q17).

### Open questions for the grill seat

None: the 2026-12-23 frontier is empty (Q1–Q26 answered), the 2026-12-25 shortened-link frontier is
empty (tinyurl grill Q1–Q8 answered), the reopened short-code frontier is empty (shortcode grill
Q1–Q12 answered), the alphanumeric frontier is empty (alphanumeric-code grill Q1–Q10 answered), and
the verified-anonymous-access frontier is empty (Q1–Q23 answered 2026-12-25); this amended text
awaits §2 confirmation and explicit owner re-approval.

## Change log

- **2026-12-25 (verified-anonymous-access amendment; grill `verified-anonymous-access-grill`, owner
  answers Q1–Q23: Q1 sub-activities scope, Q4 six-digit code, Q6 agreed + future presentation canvas
  backlogged, all other yes).** Adds the per-item `allowVerifiedAnonymous` flag and occurrence
  `Event access code` issue/list/void panel to the event detail Media tab; the ordinary anonymous
  activities/USSD path keeps no Media action and no anonymous listing except through the separate
  officer-flagged verification-code-gated path owned by
  `member-registrations-verified-anonymous-access.md`; `/m/{token}`, legacy `/m/<16-hex>` and the
  short-host capability routes/headers/limiter/OpenAPI stay unchanged and possession-based; access
  codes/audit rows are church-owned and survive member purge. Status: approved 2026-12-25 after §2
  ACCEPT and diff-glance CONFIRMED.
- **2026-12-25 (Tier 2 round-3 reconciliation).** `MEDIA_SHORT_BASE_URL` production rule clarified:
  required explicitly in production, where it may equal `PUBLIC_BASE_URL` (development/tests default
  `PUBLIC_BASE_URL`); matches the implemented config and the P2 reconciliation. Awaits §2 review and
  owner re-approval.
- **2026-12-25 (alphanumeric-code amendment; grill `occurrence-media-alphanumeric-code-grill`, owner
  answers Q1–Q10 all yes, Q3 agreed).** Replaces the 12-hex code with a **10-character Crockford base32
  code (50 bits)** on the first-party short host: alphanumeric 0–9 + letters excluding I/L/O/U,
  canonical lowercase display, case-insensitive input with I/L→1, O→0 and hyphens ignored (B/8, S/5,
  Z/2, G/6 distinct; other special symbols excluded); derived from the first 50 token bits via 12-hex
  prefix lookup + full-code verification with mint-time uniqueness, no alias table/migration; `/m/*`
  keeps legacy 16–64 hex, the short code has its own strict short-host matcher (never under `/m`);
  host cap 19; `shortUrl` absolute `https://<short-host>/<10-char code>` and `shortToken` the 10-char
  code; mock placeholder `bit.ly/9c1e4a7b2d`; wire-contract + security/abuse review gates reconfirmed.
  5-char and sub-48-bit options rejected. Status: amended — awaiting §2 review and owner re-approval.
- **2026-12-25 (short-code-length reopening; grill `occurrence-media-shortcode-grill`, owner answers
  Q1–Q12 all yes as recommended).** Shortens the `<short-host>/<code>` path from 16 hex to **12 hex
  (48 bits)**, lowercase hex; adds one per-client-IP fixed-window rate limiter (60/min/IP,
  Postgres-backed, `429 rate_limited` no-store, never echoing the token) on both `/m/*` and the short
  host; adds a mint-time prefix-uniqueness check with token regeneration and keeps the resolver's
  not-found guard; keeps deterministic derivation (no alias table/migration), all legacy routes
  (`/m/{token}`, `/m/<16-hex>`) live on one resolver, short host capped at 17 characters for the 182
  `10c` two-item screen, `shortUrl` absolute `https://<short-host>/<12-hex>` and `shortToken` the
  12-hex code; mock placeholder `bit.ly/<12-hex>`; owner named the wire-contract and security/abuse
  review gates. Status: amended — awaiting §2 review and owner re-approval.
- **2026-12-25 (shortened-link amendment; grill `occurrence-media-tinyurl-grill`, owner answers Q1-Q8).**
  Owner answers: Q1 first-party short host adopted (tinyurl-style; literal `tinyurl.com`/`bit.ly` not
  adopted — data-processor boundary; the mock shows `bit.ly/<16-hex>` as a short-host placeholder);
  Q2–Q8 yes. Amendment settles: canonical shortened first-party link `<short-host>/<16-hex>` derived
  deterministically from the existing token prefix (64 bits; no alias table/migration), served by the
  same live resolver and headers/statuses as `/m/{token}`, both routes permanent; `MEDIA_SHORT_BASE_URL`
  config with production requirement; `{{mediaUrl}}` renders the absolute shortened link
  (`https://<short-host>/<16-hex>`; USSD/inbox host/path without scheme), WhatsApp title only; member
  read keeps `url` full `/m/{token}` and `shortUrl` shortened; USSD `activities.media` lists shortened
  links at 182 and Nalo 120 with its own pageSize and "link sent by SMS" edge fallback; USSD display
  glossary/screen record amended; portal preview/Post copy and mocks re-cut to match. Status: amended
  — awaiting §2 review and explicit owner re-approval; wire-contract gate to be named by the owner.
- **2026-12-23 (interview capture + grill).** Draft spec captured from the owner's brief through the
  `interview` verb (`to-spec`, round `event-occurrence-media`); `grill-me` round
  `event-occurrence-media-grill` answered Q1–Q26 (all yes; Q4 delta: officer-set scheduled trigger
  allowed, explicit schedule, trigger templates use variables). Amendment settles: three trigger
  kinds (occurrence_opened, activity_start, media_posted); explicit Mark opened + scheduled open
  with append-only void; occurrence-owned sub-activities; draft/Post media with occurrence or
  sub-activity ownership, HTTPS link or PDF (10 MiB), shared asset store, `/m/{token}` capability URL,
  stable-token revisions; slot-less trigger instances in the existing plan engine; audience-at-
  occurrence-date recipients; trigger kinds in gates/mutes/cadence; frozen template variables
  (`{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}`); USSD Media action + member read API;
  portal-only authoring; preview/typed-acknowledgement; append-only trigger source + idempotency;
  SP-FR-4 shared admission for slots and triggers; church-owned media with member purge unchanged;
  three chained build rounds with per-round §17 gates. Status: amended — awaiting §2 review and owner
  re-approval.
