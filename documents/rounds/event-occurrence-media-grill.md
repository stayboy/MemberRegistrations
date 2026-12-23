# Round - event-occurrence-media-grill (occurrence triggers and occurrence-instance media)

|                        |                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner answered 2026-12-23; spec amendment + re-approval next                                                                  |
| Tier                   | 2 - grill round feeding the future Tier 2 build                                                                                          |
| Mode                   | `attended`                                                                                                                               |
| Base                   | `39fc7a1`                                                                                                                                |
| Review rounds          | 0                                                                                                                                        |
| Gate runs in parent    | 0                                                                                                                                        |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (DRAFT 2026-12-23; answers amend it, then §2 review and owner approval) |
| Workers                | `single`                                                                                                                                 |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1214 (round doc via the grill-flash seat)                                                        |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                                        |

Worktree `wt-occ-interview`, branch `feat/event-occurrence-media`, base `39fc7a1` (the interview capture commit
`ffbce41`, adding the draft spec and closing the capture record, landed on this branch during the round). This
round writes only this file.

## Context

The owner's `interview` verb captured the parked brief with `to-spec` and the next step is this `grill-me`
round on the draft **before any implementation**. The brief asks for event-occurrence events and attachments
that can trigger notifications (an occurrence explicitly marked opened at a set time, a sub-activity starting
such as a Bible study or sermon, a media or document posted) and for member access to attached occurrence
media (a streaming link, a brochure), with the closing words `interview conversation. note interview keyword
used here`.

What the tree stands on in this worktree:

- **Events, occurrences and live/close.** `events` is the parent and `event_occurrences` its dated children,
  with event status `draft | active | archived`, occurrence status `scheduled | held | cancelled`, a venue key
  on `(event_id, date, venue)`, member-date occurrences keyed by member, and no sub-activity table
  (`src/db/schema.ts`, `src/schemas/events.ts`). Events FR-4b derives live/not-started/past from the clock
  against the occurrence window and forbids a stored live flag or asking the operator to declare "live".
  Headcount HC-6 makes **End of session** the only explicit session close, with no enforcement. Active events
  are locked from parent edits (FR-39). Occurrence cancellation writes the occurrence and sweeps the date's
  scheduled notification instances in one transaction (FR-96); archive cancels future plan instances and
  pending reminders and makes the event read-only (`src/repos/events.ts:2816-2843`,
  `src/repos/events.ts:2991-3075`).
- **Notification engine is time-offset and frozen.** Slot kinds are `announce | reminder | starts | last`;
  templates carry content by kind and channel and 1-20 slots; a plan in force freezes one template revision;
  materialisation creates one instance per slot and occurrence over a 90-day horizon, capped at 366; a
  slot-less instance kind `change` exists for officer-authored per-date notices (`src/domain/notifications/plan.ts`,
  `src/domain/notifications/instances.ts`, `src/schemas/notifications.ts`). Fan-out evaluates the fixed skip
  precedence in `src/domain/notifications/skip.ts` (including `life_event_opt_out`, narrowed event mutes and
  `event_suppressed`/`occurrence_cancelled`), writes the inbox first, then one delivery per recipient and
  channel; quiet hours hold `announce`/`reminder`/`last` while `starts` and `change` bypass
  (`src/domain/notifications/quiet-hours.ts`); the retry, digest, replay and Deliveries grid all key off
  `notification_slot_instances` and `notification_deliveries`.
- **Flier path is a plan-owned public poster, not a document service.** `FlierStore` is an s3/db byte port;
  `event_fliers` is keyed to a plan revision/design key, accepts WebP/JPEG/PNG up to 2 MiB, and serves public
  immutable tokens at `/fliers/{token}` and `/f/{prefix}` outside `/v1` with `Cache-Control: public,
immutable` (`src/storage/flier-store.ts`, `src/routes/notification-fliers.ts`,
  `src/repos/notification-plans.ts`). `flierUrl`/`flierImage` are slot-only variables: `flierUrl` is allowed
  in email body/text and SMS (short form in derived inbox) and refused in authored USSD; WhatsApp sends the
  poster as header media and carries no body URL (N-7, N-9; `src/domain/notifications/variables.ts`,
  `src/domain/notifications/render.ts`).
- **Member surfaces and access.** USSD identifies a member by an owned phone/WhatsApp contact via the USSD
  session (not a web login); `activitiesBetween` lists active, non-cancelled occurrences in a date window
  that match the event audience at the date and hides other members' member-date occurrences
  (`src/ussd/services.ts:210-311`). The occurrence detail screen currently offers only Give, Attendance and
  Reminders (`src/ussd/machine.ts:1398-1439`); an anonymous USSD caller sees only events whose audience set is
  exactly `Everyone`. `/v1` is bearer-guarded for officers; member-scoped reads such as
  `GET /v1/members/{memberNo}/notifications` are `no-store` but are not member-authenticated by themselves;
  there is no member web portal or native app. Event audience visibility and A-4's direct-guardian visibility
  for under-18 members are settled in `member-registrations-event-audience.md`, but the current USSD
  Activities query has no guardian clause, a gap the build must reconcile.
- **Gates, metering and purge.** The approved service-plans spec defines `service_usage` and SP-FR-4 admission
  inside fan-out for event plans, but in this tree only reminders reserve/finalise `channel_out`
  (`src/repos/reminders.ts`, `src/db/migrations.ts` `service_usage`); the existing plan-slot fan-out does not
  yet meter. Member purge erases the member's contacts, inbox, deliveries' destination snapshots, settings,
  mutes, blocks and member-date occurrences/reminder rows, never a shared event
  (`src/repos/members.ts:1456-1550`; N-10; FR-36).
- **Specs read for this tree:** the draft
  `member-registrations-event-occurrence-media.md`, `member-registrations-event-notifications.md`,
  `member-registrations-member-notifications.md` (approved 2026-12-22), `member-registrations-events-offerings.md`,
  `member-registrations-event-audience.md`, `member-registrations-api.md`, `member-registrations-ussd.md`,
  `member-registrations-headcount.md`, `member-registrations-member-record.md`,
  `member-registrations-service-plans.md`, and `documents/rounds/event-occurrence-media.md`.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                        | Basis                                                                                                                                                 |
| ----------- | -------------- | -------- | ------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-23`   | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1214` | parent dispatch; free OpenCode 1214 rung exhausted today; `grill-me` resolved and wrapped `grilling`, which this seat loaded before writing the round |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me (wrapper resolved; grilling loaded)

❓ **Q1** - **"Interview conversation" is process-only, not a fourth attachment kind, unless the owner meant otherwise**: the brief ends "interview conversation. note interview keyword used here". The draft reads that as the `interview` verb (`to-spec` then `grill-me`), not a member-facing interview recording, transcript or attachment type. Should we confirm that reading and add no interview feature, type or attachment kind? If an interview conversation is meant as content members can attach or open, it is a fourth attachment kind (recording/transcript/link) needing its own consent, privacy and retention rule.

➡️ Recommendation: yes - keep it process-only; no product feature, schema, route or mock is opened for "interview conversation"; record the owner's confirmation in the spec vocabulary.

Cost: zero if process-only. If it is a content kind, add an attachment kind, MIME/size rules, storage/access, consent/retention and a mock state - about 1-3 engineer-days plus privacy review; asking now avoids guessing from a keyword.

---

❓ **Q2** - **Vocabulary: occurrence, occurrence media, sub-activity and trigger are distinct from slot instance, flier and offerings**: should the brief's "event instance" map to the existing occurrence (`event_occurrences`) and never a new `event_instances` table; "slot instance" stay only the notification-engine row; "occurrence media" (links/PDFs) stay separate from the plan-owned public flier poster and from event offerings; and existing table/route names stay as they are (new occurrence-scoped tables only)?

➡️ Recommendation: yes - use occurrence, occurrence media/attachment, sub-activity and trigger in the spec/UI; map "event-instance media" to occurrence media; no rename or backfill of `event_occurrences`, `event_fliers`, `notification_slot_instances` or their routes.

Cost: zero schema; copy and spec cross-reference edits. Renaming `event_occurrences` or reusing `event_fliers` would touch existing events, notifications, USSD, API and UI paths and add migration and wire churn (multiple days).

---

❓ **Q3** - **V1 trigger set is the brief's three triggers, not an event bus**: should v1 have exactly `occurrence_opened`, `activity_start` and `media_posted` in a closed, additive enum, all action/state-driven, while existing plan slots (`announce`, `reminder`, `starts`, `last`) remain the only time-offset scheduled notices and `change` stays the officer-authored per-date notice? No generic rule builder and no extra v1 triggers (attendance start, offering count, occurrence end) in v1.

➡️ Recommendation: yes - the three named trigger kinds only; existing slots/templates remain the scheduled path; any extra trigger is a later additive migration.

Cost: trigger enum/checks, trigger content kinds and tests. A condition/rule builder or extra triggers expands schema, template editor, preview and test matrix (several days each); the three cover the brief's examples.

---

❓ **Q4** - **Explicit `Mark opened` act, separate from clock-derived live and from End session**: should an authenticated officer press **Mark opened** on an occurrence, recording an append-only `opened` fact with `opened_at` (server instant) and `opened_by`? The existing clock-derived live/not-started/past split and HC-6 **End session** stay unchanged; `opened_at` is a distinct marker, never the stored "live" flag or a request to declare "live". Should it be allowed once on an active event's non-cancelled occurrence dated today in the event timezone, with no future auto-open (scheduled-start notices remain the existing `starts` slot)? This requires explicit amendments to events FR-4b and headcount HC-6.

➡️ Recommendation: yes - explicit officer action at the actual opening instant, recorded once; live stays derived; End session stays the only close; event detail may show "Opened · time" separately, without changing FR-4b's live rule.

Cost: migration/source table, route, audit, event-detail action, FR-4b/HC-6/spec and UI mock amendments, tests (~2-3 days). A future scheduled `open_at` adds a tick/materialiser path (~1 day) and duplicates `starts`; allowing back-dated opening weakens the audit (today-only recommended).

---

❓ **Q5** - **Open correction is append-only and cannot unsend a notice**: how should an accidental opening be corrected? Should an appended `opening_voided` row (actor, at, reason) void the open fact, suppressing the pending trigger if it has not fanned out and repairing the record; once a notice has been sent it cannot be unsent, so the record keeps both facts and no second automatic notice is sent (an officer may send a change notice if members must be told)? A repeated `Mark opened` returns the existing fact and sends nothing; re-opening after a void does not notify again in v1.

➡️ Recommendation: yes - append-only open/void facts, at most one open notice per occurrence, idempotent repeat, no automatic contradictory second notice.

Cost: void route/audit, fan-out race handling and tests (~1-2 days). A mutable `opened_at` column is cheaper but loses history under AGENTS §5; an auto-correction notice would create the contradictory message user story 4 avoids.

---

❓ **Q6** - **Sub-activity is a first-class child of one occurrence**: should v1 model `occurrence_sub_activities` as rows owned by one `event_occurrence` - name, required `start_time`, optional `end_time`, status `scheduled | cancelled`, actor/timestamps, venue inherited - with no own venue, description or recurrence template in v1? An officer creates/edits/cancels them per occurrence in the portal; no automatic copy from a recurrence or sibling occurrence, so a recurring service gets its sub-activities added per occurrence (a copy/template convenience can come later).

➡️ Recommendation: yes - one occurrence-owned child table with per-occurrence authoring; media may target an occurrence or one of its sub-activities (Q15).

Cost: migration, schemas, routes, event-detail UI, tests and a mock re-cut (~2-3 days). Event-level recurring sub-activity templates add rule inheritance, generation and reconciliation (~2-3 days more) and are not needed to cover Bible study or sermon start.

---

❓ **Q7** - **Sub-activity starts on the clock; cancellation/move stays the change-notice path**: should `activity_start` fire automatically when the sub-activity's `start_time` is reached in the event timezone through the existing notification tick (like `starts`), not by an officer pressing start? Creating or moving a sub-activity after its start instant records no trigger (no notice); moving or cancelling before the start retimes/cancels the pending due row. Should v1 send no automatic "sub-activity cancelled/moved" notice - the officer cancels the pending start trigger and uses the existing per-date change notice if members must be told (an automatic sub-activity change trigger is deferred)?

➡️ Recommendation: yes - clock-driven start, no start-in-past notice, no automatic sub-activity change trigger in v1.

Cost: tick query/materialisation, timezone and late-creation tests (~1-2 days). Automatic cancel/move notices add a fourth trigger kind, template content and tests (~1-2 days) and belong in backlog; if accepted, user story 9 is met only through the officer's change notice.

---

❓ **Q8** - **Posting is an explicit draft-to-posted act, notified once**: should an attachment be prepared in draft and separately **Post**ed (published), which sets `posted_at`/`posted_by`, makes it visible and fires `media_posted` once? Editing metadata of an already posted item does not retrigger; replacing it publishes a new revision without retriggering. Posting is allowed on an active event's non-cancelled occurrence before or after the occurrence ends (a late brochure or recording is still a post), subject to member gates and quiet hours; archived events and cancelled occurrences are read-only and cannot post. No silent-publish verb in v1 - leave it in draft until ready.

➡️ Recommendation: yes - draft to posted, explicit one-shot trigger at the post instant, no retrigger on edit or replacement.

Cost: draft/posted states, publish route/action, idempotency and tests (~1-2 days) plus UI. A `notify: false` option adds a second publish path and a "why silent" audit question; post-after-end still sends may need copy caution (skipping triggers after the occurrence end is a small extra check if wanted).

---

❓ **Q9** - **Trigger notices are slot-less instances of the existing plan engine**: should trigger notices extend the existing plan/template/instance machinery rather than a separate notifier? A template revision may define content for the three trigger kinds alongside its 1-20 time-offset slots; a plan in force freezes that revision; at the trigger instant the source fact creates a slot-less `notification_slot_instances` row (kind = the trigger kind, no slot, occurrence id/date, frozen revision, trigger source link) that runs through existing fan-out, gates, inbox, deliveries, retry, digest and metering. A trigger requires an active event, a plan in force and content for that trigger kind in the frozen revision; with no plan/content the source fact is recorded but no notice sends and the UI says so (no error). Templates still need at least one scheduled slot in v1 (a trigger-only plan is later); no trigger is pre-materialised before its instant; a later plan revision never sends retroactively. Every trigger instance carries occurrence id/date so FR-96's occurrence-cancel sweep and archive sweep include it.

➡️ Recommendation: yes - one engine, trigger content kinds on templates, slot-less instances created at trigger time, plan-in-force requirement.

Cost: migration for instance kinds/slot constraint/trigger link, template schema/editor/preview/freeze, trigger fan-out path and tests (~4-6 days; Tier 2 migration + wire gates). A separate notifier duplicates gates, settings, inbox, deliveries, retry and metering and forks the member's controls; trigger-only plans add plan-opening validation changes (~1 day).

---

❓ **Q10** - **Trigger timing, quiet hours and tick cadence**: should `occurrence_opened` and `media_posted` enqueue immediately on the officer's commit, while `activity_start` is emitted by the existing notification tick with the same <=15-minute cadence floor as `starts` (so a coarser deployed trigger refuses/holds the plan opening like `starts`)? Should opened and activity-start be time-critical and bypass quiet hours and the church send window like `starts`, while `media_posted` is held to the first opening outside quiet hours and the church window like `announce`/`reminder`? No arbitrary delay or plan send-window queue for time-critical triggers.

➡️ Recommendation: yes - immediate for officer acts, tick-driven for activity start with the starts cadence floor; opened/activity-start bypass quiet hours, media-posted is held.

Cost: trigger enqueue path, `assertTriggerCanHonourStarts` generalisation, quiet-hour classification and tests (~1-2 days). Holding all triggers would make "we are open" arrive late; bypassing all would send late-night media posts; a per-trigger officer delay control is a larger scheduling feature.

---

❓ **Q11** - **Recipients are the event audience at the occurrence date, not attendees or engaged members**: should every trigger notice resolve recipients from the same event-audience intersection predicate used by plans and member visibility at that occurrence's date (deduplicated, excluding archived/purged/not-yet-joined; registered visitors only when the audience names visitors; `tracksMembers = false` still uses visibility)? Not attendees, clocked-in members, or only members who opened. Guardian routing keeps N-4: a member with an owned contact gets the inbox row and deliveries; a member reachable only through a guardian gets a guardian delivery with no inbox; a member with no destination is skipped `no_contact`.

➡️ Recommendation: yes - the event's own audience at the occurrence date for every trigger; no attendance-based targeting.

Cost: reuse `recipientsAt`/`resolveRecipients` (~0). Attendee/opened subsets would add queries, privacy edges (revealing who attended or opened) and tests (~1-2 days); guardian media access follows Q19.

---

❓ **Q12** - **Eligible events and occurrences: shared occurrences only, member-date excluded**: should triggers, sub-activities and occurrence media be available only on shared occurrences of `attended` and `series`/`manual` `non_attended` events, excluding `member_date` events (birthdays/anniversaries remain plan-only personal notices)? Venue-keyed/manual occurrences are targeted by occurrence id; recurring occurrences independently; an occurrence-less non-attended event has nowhere to attach or trigger. Authoring may happen on draft or active events (archived events and cancelled occurrences are read-only), but triggers fire only on an active event's non-cancelled occurrence.

➡️ Recommendation: yes - shared occurrences only; member-date and occurrence-less events stay trigger/media-free.

Cost: validation branches and tests (~0.5 day). Allowing member-date media would need personal targeting, visibility and purge handling (~1-2 days) with little use.

---

❓ **Q13** - **Trigger kinds enter gates, mutes, suppressions and cadence explicitly**: should the three trigger kinds become first-class `SkipKind`/instance/content kinds, added to the muteable kind set (`notification_mutes.kinds`) and the event send-controls kind axis, with channel blocks, whole-event mutes, period mutes, event/kind/slot/channel suppressions and plan cancellation applying exactly as for slots? Should `occurrence_opened` and `activity_start` behave like starts-like essential notices (delivered on `all`, `essential` and `minimal`), while `media_posted` behaves like `announce` (delivered on `all`/`essential`, skipped `cadence_filtered` on `minimal`)? The inbox row is still written whenever the SMS body exists, and `life_event_opt_out` never applies because member-date events are excluded.

➡️ Recommendation: yes - explicit trigger kinds in the existing gate/cadence/suppression vocabulary; members can mute whole event/period and block channels; officers can narrow or suppress by trigger kind.

Cost: enum/checks in four schemas/tables, skip/cadence/suppression tests, plan UI send-control rows (~2-3 days). Reusing `starts`/`announce` kinds is cheaper but hides trigger-specific controls and makes a `starts` suppression unexpectedly silence media posts; one coarse `trigger` mute kind is an alternative but less precise.

---

❓ **Q14** - **Trigger wording uses the frozen template and a short media link, not attachments**: should each trigger kind have the existing per-channel template payloads (email subject/body, SMS, USSD/inbox, WhatsApp approved template) in the frozen revision, with new closed variables `{{subActivityName}}`, `{{mediaTitle}}` and `{{mediaUrl}}`? `mediaUrl` renders the absolute first-party short media URL (`/m/<16-hex-prefix>` or full `/m/<token>`) and is allowed in email body/text, SMS, derived inbox and authored USSD body; it is refused in WhatsApp parameters (WhatsApp carries title/sub-activity name only, because v1 has no URL-button template), and `flierUrl`/`flierImage` stay slot-only; no file is attached to any channel in v1. Preview renders trigger kinds per channel with sample sub-activity/media values.

➡️ Recommendation: yes - trigger content kinds in the template editor, three new variables, media link in text channels, WhatsApp title-only.

Cost: template schema/editor/preview/variable registry/migration tests (~2-3 days). Adding WhatsApp URL buttons or email attachments needs provider API changes, consent/virus/retention work and a mock (~2-4 days); without a link in WhatsApp, a WhatsApp-only member must open USSD or receive SMS to reach the file.

---

❓ **Q15** - **Media attaches to one occurrence or one sub-activity; no event-wide inheritance**: should an attachment belong to exactly one occurrence or optionally one of its sub-activities, never to the parent event with inheritance? For a recurring event, add a **Copy to future occurrences** authoring action on save that creates separate occurrence-owned rows (each with its own token and trigger history) for the future scheduled non-cancelled occurrences currently stored; occurrences generated later by the 90-day horizon start empty and need their own copy/post. Venue-keyed/manual occurrences are addressed by occurrence id; member-date occurrences get none.

➡️ Recommendation: yes - occurrence/sub-activity ownership with an explicit copy-to-future convenience; no parent default or inheritance.

Cost: one polymorphic target link, copy endpoint/UI and tests (~1 day). Event-level inheritance adds a second resolution chain and trigger ambiguity when a parent item is edited or posted (~2-3 days) and is easier to add later than remove.

---

❓ **Q16** - **V1 attachment kinds are an HTTPS link or a PDF, nothing executable**: should an attachment be either an external `https://` link (max 2048 chars, validated scheme/host, never fetched by the server) or an uploaded PDF (`application/pdf`, magic-byte sniffed, max 10 MiB; no HTML, SVG, images, office files, video or audio)? Each item carries a short required title and optional description (<=280 chars), and `subActivityId` when sub-activity-scoped; streaming links are links, brochures are PDFs; poster images stay on the existing flier path.

➡️ Recommendation: yes - HTTPS links plus PDF uploads only; no media hosting, transcoding or preview in v1.

Cost: upload validation/size config and tests (~1 day); other document/image types or virus scanning need a scanner/provider, conversion/preview and a dependency/security decision (AGENTS §16/§17, 2-4+ days). 10 MiB versus 2 MiB raises storage/egress cost; no file is emailed.

---

❓ **Q17** - **Generalize the store port and serve every attachment through one stable capability URL**: should we leave `event_fliers` untouched and add occurrence-media/revision tables plus a shared asset-store port and adapters (extracting `FlierStore`'s s3/db adapters with a `media/` key namespace) rather than widening plan fliers? Both PDF and link items get one unguessable first-party URL `/m/{token}` (short `/m/{16-hex}` for SMS/USSD) outside `/v1`: PDFs stream with `Content-Type: application/pdf`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`; links answer a `302` to the stored HTTPS target (no user-supplied redirect; token row checked live) with `Cache-Control: no-store`; withdrawn/expired/cancelled tokens answer 404/410. The public route exposes only the capability token, never member data; member listing stays authenticated/member-scoped and `no-store`; the upload dialog warns documents are shareable by link and must not contain member personal data.

➡️ Recommendation: yes - separate occurrence-media tables and shared byte store, one token URL for both link and PDF, no-store capability serving.

Cost: store-port refactor, migration, public-route auth/visibility gate, upload/download/replacement tests on both drivers (~3-4 days; §17 auth/visibility + migration/wire gates). Putting media in `event_fliers` entangles plan revisions/tokens and broadens a public image store; an authenticated-only file route cannot serve SMS/email/basic-phone links without a member web session that does not exist.

---

❓ **Q18** - **Lifecycle is append-only: draft, published, withdrawn, optional visible-until; stable token re-points on replacement**: should an attachment have draft/published/withdrawn states (audited actor/time) and an optional `visibleUntil` instant? Publishing a revision makes it visible; replacing a published item appends a new immutable revision and re-points the same item/token to the corrected revision (so links already sent open the correction), without retriggering; withdrawal makes the token and listing stop serving immediately (410/404), expiry is checked at read time, and occurrence cancellation/event archive hides all its media without rewriting history. No bytes are hard-deleted; there is no automatic correction notice in v1 (the officer may use the existing change notice if members must be told).

➡️ Recommendation: yes - immutable revisions behind a stable token, append-only withdraw/expire, hide on cancellation/archive, no automatic correction notice.

Cost: revision/status schema, stable-token resolution, replace/withdraw/expiry tests (~2-3 days) plus UI. A new token per replacement breaks old notices or leaves wrong content; mutating bytes in place violates §5/audit; an automatic correction notice is a separate trigger/template decision (~1-2 days).

---

❓ **Q19** - **Member access rides the audience predicate and A-4 guardian rule; anonymous callers get no media listing**: should media listing and reads evaluate the occurrence audience at its date for an identified member (owned phone/WhatsApp in USSD; member-number-scoped API for a future app), returning 404 for hidden occurrences and never exposing a public listing or directory? Should an under-18 member's direct guardian see the child's occurrence media under the existing A-4 visibility rule (only a direct `guardian` edge; chained guardian out of scope), while guardian-routed trigger deliveries still follow N-4 (guardian gets the delivery, child has no inbox)? Anonymous USSD callers may keep seeing `Everyone` occurrences in Activities but get no media list or read; the current USSD Activities query has no guardian clause despite A-4 and must be reconciled or guardian media access explicitly deferred.

➡️ Recommendation: yes - identified-member audience predicate; direct guardian access for minors per A-4; no anonymous media listing; reconcile the existing guardian visibility gap in this build or explicitly defer guardian media access.

Cost: shared visibility query, guardian clause and tests (~0.5-1 day), plus member-scoped read route tests. A public media directory or anonymous media access would be a privacy regression; ignoring the A-4 gap would make the guardian promise hollow.

---

❓ **Q20** - **Member discovery: USSD occurrence detail and media screen, inbox text, SMS/email link, one member-scoped read API**: should USSD `Activities -> event` gain a **Media** action only when that occurrence has at least one published non-expired item, opening a new `activities.media` screen listing titles/types (and a short `/m/` URL or "link sent by SMS") within the screen budget? The inbox body and SMS/email carry the rendered title plus short media URL; WhatsApp carries title only (Q14); a member-scoped `GET /v1/members/{memberNo}/occurrences/{occurrenceId}/media` (no-store) serves a future app the same metadata and URLs, hidden occurrence gives 404; `/m/{token}` is the only public surface. A basic-phone member can read the short URL from USSD or SMS and open it in a browser, or ask the office; USSD cannot render a PDF or poster.

➡️ Recommendation: yes - Media action and screen on occurrence detail, link/title in inbox and text channels, one member-scoped no-store read, one public token surface.

Cost: USSD state/glossary/budget tests, new mock state and re-cut of signed `10-activity-detail`/`10b` plus baseline capture, API route/wire tests (~2-3 days plus mock cycle). A USSD-native file download is impossible on the basic channel; no member web portal or native app exists yet, so the capability link is the bridge.

---

❓ **Q21** - **Authoring is portal-only for any authenticated officer, with an active-event lock exception and audit**: should sub-activities and occurrence media be authored in the portal event detail (occurrence-row actions/panels), trigger content in the existing template editor, and nothing authored in USSD? Any authenticated officer may write (V2 has no per-officer authorization; UI must not imply it), `X-Actor-Id` is required and every write appends actor/time/reason audit rows; draft events allow preparation, active events allow occurrence-level sub-activity/media/open writes as an explicit exception to events FR-39's active-event edit lock, and archived events/cancelled occurrences are read-only. Confirmation copy states the occurrence/date and whether a trigger will notify.

➡️ Recommendation: yes - portal and template editor only, any officer, audited, with an explicit lock exception for occurrence-level acts on active events.

Cost: two event-detail panels/actions, template-editor trigger kinds, lock-exception spec amendment and tests (~3-4 days plus UI mocks/baselines). Per-officer roles would need the wider auth model the register does not have; a USSD authoring flow would add fragile text-entry screens and its own mocks (~2+ days).

---

❓ **Q22** - **Server preview and typed acknowledgement guard costly trigger blasts**: before **Mark opened** or **Post**, should the dialog show server-computed projected recipient and channel counts at the occurrence date (and the template/plan preview show each trigger kind per channel with sample values), and require the existing typed `acknowledgement` when projected SMS reach exceeds `sms_confirm_threshold`, unless the trigger kind or SMS channel is suppressed or has no SMS body? If the plan has no in-force revision or the frozen template lacks that trigger kind, the action still records the fact but the dialog reads "no trigger notice will send" (no silent surprise); no per-member recipient list is shown (only counts, preserving mute privacy).

➡️ Recommendation: yes - server preview counts, the existing typed SMS threshold guard, and an explicit "no notice" state; no per-member list.

Cost: preview read/endpoint and dialog/template-preview tests (~1-2 days). Typed acknowledgement on every large-service opening adds friction, so it reuses the existing threshold and applies only when SMS is on; showing names would expose who muted or blocked and is rejected.

---

❓ **Q23** - **Trigger records, idempotency and the Deliveries/digest/retry path**: should each trigger source be an append-only row (occurrence open/void fact, sub-activity start state, media published revision) and each trigger instance link to its source (and media item where relevant) with a unique key per source, plan and trigger kind, so repeats, worker retries and late jobs cannot duplicate an instance or message? Trigger deliveries should appear in the existing Deliveries grid (new kind filter values), failure digest, retry and replay paths with the same retry rules; replay of a sent trigger delivery should be allowed only under the existing occurrence-still-ahead/source-not-withdrawn-or-cancelled check (or explicitly refused); audit shows trigger -> instance -> deliveries -> media.

➡️ Recommendation: yes - append-only source plus linked slot-less instance with a unique idempotency key; ordinary delivery rows, grid, digest and retry; replay subject to the source and occurrence still being eligible.

Cost: source tables/foreign keys/idempotency tests, grid kind filter and digest/retry/replay integration (~2-3 days). A separate audit store duplicates existing tables; allowing blind replay of a trigger could send a duplicate "we are open" (explicit replay remains officer-only).

---

❓ **Q24** - **Metering gap: implement SP-FR-4 admission once in shared fan-out, including triggers**: the approved service-plans spec defines SP-FR-4 admission for event fan-out, but in this worktree only reminders reserve `channel_out` (`src/repos/reminders.ts`); plan-slot fan-out does not. Should this build add `service_usage` reservation and finalisation at the shared fan-out admission for every instance - existing plan slots and triggers alike - reserving one unit per projected delivery channel, finalising to the actual `sent` count (failed/skipped/cancelled -> 0), and refusing an instance atomically with `plan_allowance` when any channel's allowance is short? For a trigger, the open/post/sub-activity fact still commits, but no inbox or delivery rows are written for the refused notice, the trigger instance records `plan_allowance`, and the response/officer surface names the shortfall; existing plan slots would follow the same refusal from now on, closing the approved-spec gap rather than grandfathering slots.

➡️ Recommendation: yes - one shared SP-FR-4 admission covering existing slots and triggers; hard refusal with a visible `plan_allowance` outcome, no silent overage.

Cost: ~1-2 engineer-days for admission/finalisation and both-driver tests, plus existing-plan regression tests and likely a spec cross-reference note. Triggers-only metering is cheaper (~0.5 day) but lets plan slots keep bypassing the cap and contradicts "like other church sends" (user story 32); grandfathering slots leaves the gap.

---

❓ **Q25** - **Privacy, purge and retention: shared church media survives member purge; member records are erased as today**: should occurrence-media rows and stored bytes be church-owned shared assets, not member-owned, so purging a member leaves the event, its sub-activities and its attachments intact for other members while purge continues to erase the member's own notification inbox, deliveries' destination snapshots, settings, guardian links and member-date occurrences as N-10/FR-36 and the member-record spec require? Should officer actor identifiers on audit rows remain audit history (not erased as member PII), the upload dialog warn against personal data in shareable PDFs, and withdrawn/expired/cancelled bytes be retained (not deleted) for history with no automatic retention or purge job in v1?

➡️ Recommendation: yes - church-owned media retained with event history; member purge scope unchanged except it must delete any trigger inbox/delivery rows already covered by the purge set; no automatic asset deletion in v1.

Cost: purge regression tests confirming shared media survives while member inbox/deliveries are erased (~0.5 day). Making media member-owned needs per-member ACLs and purge cascades; auto-purging assets needs a retention policy and job (~1-2 days).

---

❓ **Q26** - **Delivery scope is three chained build rounds with named §17 gates; no package is added now**: should the spec amendment be split into three build rounds after §2 review and owner approval: (1) data, API, shared fan-out/metering, member-scoped read and public `/m` capability route (trigger/media/sub-activity engine); (2) portal event detail and template editor/plan preview (Fluent UI, re-cut mocks and baselines); (3) USSD media screen and inbox/activity-detail re-cut (mock, baseline and glossary)? The owner must name each §17 hard gate for its build round: migration, wire-contract change, auth/visibility (public media route and member-scoped audience/guardian access) and security review of PDF serving/redirect. No new direct dependency is planned; any UI mock or baseline is committed in the round that builds that surface.

➡️ Recommendation: yes - three chained rounds, gates named per round, no implementation authorised until the spec is amended, reviewed and approved.

Cost: three rounds plus mock/baseline cycles rather than one large diff (coordination overhead, but reviewable slices). A single round would carry migration, wire, public route, portal and USSD at once and still need all three §17 gates named; skipping any mock re-cut leaves the signed `10-activity-detail` stale (a P1 under AGENTS §14).

### Not in this round's frontier

These hang off answers above and are deferred, not guessed: exact wire route names/payload fields beyond Q20's read; the `activities.media` screen copy and pixel layout; PDF preview or virus scanning; WhatsApp URL buttons; scheduled future `open_at`; recurring sub-activity templates or automatic sub-activity change notices; event-level media inheritance; member web portal/native app; and per-officer authorization. The spec amendment records the owner's answers first; no code, migration, mock or catalogue change is authorised by this round.

## Plan

Goal: map the design tree for event-occurrence triggers and occurrence-instance media, and put the whole
frontier to the owner in one numbered round before any implementation.

Scope: documents only - this round writes `documents/rounds/event-occurrence-media-grill.md` and nothing else.
No spec edit, code, migration, wire change, mock cut, catalogue entry or commit by the seat.

Expected files: `documents/rounds/event-occurrence-media-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round, each question carrying a recommendation and its cost (Q1-Q26).
2. All 18 open items in the draft are resolved by a question, with the further consequences found in this tree
   (the metering gap, guardian visibility gap, active-event lock, preview/acknowledgement, purge, mock re-cut
   and the "interview conversation" reading) asked now; dependent details are deferred, not guessed.
3. Every question is grounded in a file, a spec line or the current schema, and the doc names the seat that
   wrote it.
4. No spec, source, mock, catalogue or catalogue ledger file is touched by the seat; the parent presents the
   round and records the answers.

## Verification

`npm run verify:fast` in this worktree (branch `feat/event-occurrence-media` at `ffbce41`, the interview capture
on top of base `39fc7a1`; this grill doc is the only new file):

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| format    | `npm run verify:fast` | PASS   |
| lint      | `npm run verify:fast` | PASS   |
| typecheck | `npm run verify:fast` | PASS   |
| test      | `npm run verify:fast` | FAIL   |

The test failure is unrelated to this document: `tests/db/pgboss-schema.test.ts > the pg-boss boot check >
names the expected version, the generator and the file to commit` timed out at 15000 ms while booting PGlite
(`1 failed | 2027 passed | 83 skipped (2111)`; 1 failed file of 166). One automatic re-run also failed in the
test step, with seven suites timing out or hitting `connect ENOBUFS 127.0.0.1` under parallel load
(`7 failed | 2004 passed | 100 skipped (2111)`; 158 passed files of 166); no third attempt is made (AGENTS §8).
This seat touches no source, test, spec, mock or catalogue file; the failures are environment/resource timeouts
on an otherwise green format, lint and typecheck. Recorded as the tree's state at the gate, not as a pass this
round claims.

gate-run 2026-12-23T08:34:37.841Z profile=fast steps=3/4 lines=24 bytes=1628

## Acceptance

| Criterion | Met | Evidence                                                                       | Verdict                 |
| --------- | --- | ------------------------------------------------------------------------------ | ----------------------- |
| AC1       | yes | `## Grill`, Q1-Q26; every question has a recommendation and a cost             | pending owner's answers |
| AC2       | yes | Q1-Q26 cover all 18 draft open items plus the consequences named in the brief  | pending owner's answers |
| AC3       | yes | `## Context` citations, `## Seats`, Grill seat line                            | pending owner's answers |
| AC4       | yes | this file is the round's only write; no spec, source, mock or catalogue change | pending owner's answers |

The round is accepted when the owner's answers are recorded here and in the spec, and the parent has presented
the seat's round rather than a paraphrase. The spec amendment then takes the normal §2 review and owner
re-approval before any build.

## Review

Seat: consistent - the Implementer row names parent ollama-cloud/deepseek-v4.1-flash:1214 (the grill-flash seat that wrote this grill round); this document carries no implementation diff to review, and the owner's answers are recorded in `## Answers` / `## Grill`.

## Mock sign-off

| Surface                                        | Mock                                  | Capture                          | sha256                                                             | Signer | Date         | Verdict |
| ---------------------------------------------- | ------------------------------------- | -------------------------------- | ------------------------------------------------------------------ | ------ | ------------ | ------- |
| Member USSD event detail (Activities -> event) | `mockups/ussd/10-activity-detail.png` | n/a - mock folder is git-ignored | `d150f432af915d26918183ac6df022b21f64778668ba6e66d5477e19b83597fb` | owner  | `2026-12-21` | signed  |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 1

The catalogue state `activity-detail` in `documents/mock-claims/ussd.json` carries `coverage: signed` and
this hash. The frontier rests on that signed occurrence detail as its USSD entry point; the new
`activities.media` screen and the `Media` action on the detail require a re-cut and fresh owner signature in
the build round (Q20, Q26). Companion signed state `activity-detail-non-attended` carries the non-attended
detail; both are the baseline this frontier reads.

## Mock parity

n/a - no surface changed; this is a documents-only grill round.

## Deviations

- Opened directly on the owner's `interview` verb and the parked brief (2026-12-23): `to-spec` capture, then
  this `grill-me` round. The frontier is this seat's own, produced after loading `grill-me`, which called
  `grilling`; the parent presents it unmodified.
- The worktree carries the interview capture commit `ffbce41` on top of base `39fc7a1`; this seat edits no
  spec, source, mock or catalogue file and makes no commit. The gate run above reports on that tree, not on
  `39fc7a1` alone.
- Tier 2 parent-authored: this is a grill-round document only (no source or UI code); the `grill-flash` seat
  wrote the frontier and the parent integrates it into the Tier 2 build round whose diff sets the R4 floor.
- The `mockups/` folder is git-ignored and absent from this worktree; the signed mock is recorded from the
  committed catalogue `documents/mock-claims/ussd.json`, as `documents/rounds/README.md` requires.

## Answers

Answered by the owner, 2026-12-23. The owner's exact words:

> "For grill results: / Q4: agreed. Allow scheduled trigger to go off at set time. This schedule must be set explicitly ny user. Intent is to ensure user is in charge and aware. Templates to set message content for triggers must be defined to use variables for forming notification message. If template already noted in grill, ignore. / All other yes"

| Question      | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1-Q3, Q5-Q26 | Yes - accepted as recommended. Q14 already defines the trigger template variables `{{subActivityName}}`, `{{mediaTitle}}` and `{{mediaUrl}}`; the owner's template note points at Q14.                                                                                                                                                                                                                                                                                                                     |
| Q4            | Accepted with the owner's addition (recorded verbatim above): the explicit officer `Mark opened` act stands as recommended, AND a scheduled trigger may go off at a set time, with that schedule set explicitly by the user/officer (intent: the user is in charge and aware). The earlier "no future auto-open" restriction is replaced by an explicit officer-set scheduled open/trigger instant handled by the tick/materialiser path; templates for triggers define the message content via variables. |

Settled decisions carried into the spec amendment:

- **Q1-Q3, Q5-Q26:** accepted as recommended (yes). Q14's trigger template variables
  `{{subActivityName}}`, `{{mediaTitle}}` and `{{mediaUrl}}` already satisfy the owner's template note; the
  owner asked to ignore the note if already covered in the grill.
- **Q4:** accepted with the owner's addition. The explicit officer `Mark opened` act stands (Q4 as
  recommended), AND a **scheduled trigger may go off at a set time**, with that schedule **set explicitly by
  the user/officer** - the intent is that the user is in charge and aware. The earlier "no future auto-open"
  restriction is replaced by an explicit officer-set scheduled open/trigger instant handled by the
  tick/materialiser path; templates for triggers define the message content via variables. The "scheduled
  future `open_at`" item deferred under "Not in this round's frontier" is therefore brought into scope by the
  owner's answer and must be carried into the spec amendment and build slice.

The spec amendment and its re-approval are the next step; no code is authorised by this section.
