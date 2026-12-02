# Spec: Event notifications — the template-first reshape

**Status:** **Draft.** Repaired after two in-window `reviewer-pro` (`mimo-v2.6-pro`) REWORK passes on 2026-12-02;
both verdicts are **superseded** and no ACCEPT stands yet. Awaiting a confirmation pass over the exact text and the
owner's approval (§2).
On approval this supersedes the template, scope, audience, schedule and plan-authoring model of
`member-registrations-event-notifications.md`, exactly as the two tables below say. The deliveries, inbox, mutes,
blocks, lift, fliers, variables, send policy, digest and USSD sections carry over.

**Author:** the owner and the agent, 2026-12-02.
**Related:** `member-registrations-event-notifications.md` (the approved source), `documents/rounds/notifications-mocks.md`
(the mock pass), `documents/rounds/notifications-build-plan.md` (R3b/R1/R2).
**Supersedes on approval:** the four-templates-per-channel model (N-7, FR-54), the plan authored per event (N-1, N-12),
the per-channel assignment table (N-3), the `default` fallback (N-7, FR-13), the slot-pattern record (FR-56), the
republish diff (FR-60), the plan-authoring wire contract (`PUT /v1/events/{id}/notification-plan`), and the 16
notification mocks as a set (nine voided, seven carried).

**Not approved.** The source spec remains the source of truth until this is reviewed and approved (§2).

## Problem Statement

An officer who wants one event (or one period) to be announced, reminded, started and closed must today visit three
places to say it. They pick a **template per channel** in the library - four independent records, each with its own
scope - then they author a **plan** on the event page, assigning one of those templates per channel, and finally they
choose the audience at publish. The kinds the officer thinks in - announcement, reminder, start, last - are buried
inside a per-channel template as optional body variants, so "kind" and "channel" live on different screens and in
different orders.

The mock review showed the cost: there is **no create state at all** (the landing offers "New template", then the set
jumps to an editor for an existing revision), and the officer cannot see how a kind, a channel, a scope, a plan and
the matching events connect. The model is simpler in the officer's head than in the spec: one notification, with its
kinds and channels, applied to the events it matches.

## Solution

Make the **template** the single authoring point. One template:

- has a **name and description**;
- defines its **scope** (include/exclude period or event; none = global) and shows the **matching events** it selects;
- defines **who it applies to** (the audience), which narrows the event's own audience and never widens it;
- defines its **schedule** - the plan: each slot's kind, anchor and offset, offered from a preset;
- holds its **content by kind, with the channel inside the kind**: for `announcement`, the email, SMS, WhatsApp and
  USSD bodies; then the same for `reminder`, `start` and `last`.

A plan is no longer authored. Each event the scope matches is **eligible**; publishing that event's plan
**materialises** it from the template's revision, frozen. The event shows its plan status and its instances and
deliveries, not authoring controls. A template edit writes a new revision and never moves a frozen plan. Activation
still sends nothing (N-1). The change notice stays a per-event one-off.

## Vocabulary

- **Template** - one library record: name, description, scope, audience, schedule and kind→channel content. It is the
  single authoring point and has no parent.
- **Kind** - the content unit, wire values `announce | reminder | starts | last`, UI labels **Announcement, Reminder,
  Start, Last**. The label is not the wire value: `starts` stays `starts` (`NOTIFICATION_SLOT_KINDS` and the `0030`
  check). A template may carry more than one slot of a kind; the slots of one kind share that kind's content.
- **Content channel** - `email | sms | whatsapp | ussd`: a dimension of a kind, never a separate template record. The
  USSD body is the inbox body.
- **Delivery channel** - `email | sms | whatsapp`: the three a delivery row may carry. `ussd` is never a delivery
  channel (N-5, unchanged).
- **Scope** - include/exclude targets of type `period` or `event`; no include means global. It **selects** the
  matching events; it is not the audience and not a permission.
- **Validity window** - `effective_from` / `effective_to` on the template revision; the ad-hoc "1-26 December" case.
  It composes with the scope and decides whether the template is current for an event's dates.
- **Matching events** - the events the scope selects and the window makes current, derived at read time.
- **Audience** - who the template applies to. Materialisation intersects it with the event's own audience.
- **Schedule** - the template's slots: kind, anchor and offset, 1-20 rows; the plan that is materialised.
- **Materialised plan** - the per-event instances and deliveries derived from a frozen template revision; read-only to
  the officer.
- **Revision** - an immutable template version holding scope, window, audience, schedule and content; an edit writes
  `revision + 1`; a materialised plan keeps its frozen revision.

## User Stories

1. As an officer, I want one template to name and describe itself, so that I can find it in the library without
   guessing from a channel.
2. As an officer, I want to set the template's scope once, so that I do not repeat the same scope on four channel
   records.
3. As an officer, I want to see the events my template matches, so that I know who will receive it before I save.
4. As an officer, I want to author an announcement once, so that I do not retype the same wording per channel.
5. As an officer, I want the channel inside the kind, so that "announcement" holds its email, SMS, WhatsApp and USSD
   bodies in one place.
6. As an officer, I want the same for reminder, start and last, so that the four kinds read as one notification.
7. As an officer, I want to set the schedule on the template, so that the plan is defined with the content rather than
   on a separate page.
8. As an officer, I want to choose who the template applies to, so that a ministry or group can be reached without
   messaging a member who cannot see the event.
9. As an officer, I want a preview of every kind and channel, so that I can see the whole notification before any
   event materialises it.
10. As an officer, I want to save a new template as revision 1, so that the first version is a real record.
11. As an officer, I want an edit to write revision + 1, so that a materialised plan keeps the text it froze.
12. As an officer, I want to publish one event's plan explicitly, so that a template save never sends and I decide
    when an event is announced.
13. As an officer, I want to see an event's plan status and instances without authoring it, so that I can answer
    "what will be sent, and when".
14. As an officer, I want to cancel one event's plan without touching the template, so that a single cancelled service
    does not stop the others.
15. As an officer, I want to archive a template, so that it leaves new materialisations while existing plans keep
    rendering.
16. As an officer, I want to send a change notice for one event, so that a cancellation or move reaches the people
    already told.
17. As an officer, I want the library to show each template's scope, matching-event count, kinds, channels and
    revision, so that I can compare them at a glance.
18. As an officer, I want the create and edit journey to be one editor, so that I never leave the template to set its
    scope or schedule.
19. As a member, I want the right kind on the right channel, so that an SMS reminder is not an email announcement.
20. As an administrator, I want the church defaults and the send policy where they are, so that the reshape does not
    move them.
21. As a developer, I want one template API seam, so that the kind→channel shape is tested once rather than four
    times.

## Decisions (2026-12-02 grill, all accepted as recommended)

| #   | Decision                                                                                                                                                                                                                                  | Consequence                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | Keep N-1: a template marks an event **eligible**; an officer **publishes** that event's plan explicitly.                                                                                                                                  | Activation sends nothing; the plan page keeps one **Publish** verb; the event lock and AC-26/AC-32 survive.                                                  |
| Q2  | The template's audience **narrows** the event's audience (intersection), never widens it.                                                                                                                                                 | N-4's visibility predicate is not bypassed; the preview shows both counts.                                                                                   |
| Q3  | The scope **selects** the matching events; the list is **derived** at read time, not stored.                                                                                                                                              | `notification_template_events` is not built; FR-55/AC-61/EC-21's "filters, never refuses" is superseded.                                                     |
| Q4  | `default` and the cross-kind fallback **retire**; a channel body exists only under a kind.                                                                                                                                                | N-7/FR-13/FR-54/EC-24/AC-16 superseded (the rows below say so); the 2026-12-02 correction amendment is **withdrawn, not applied**.                           |
| Q5  | Keep the wire kinds `announce`/`starts`; change only the **labels**.                                                                                                                                                                      | No kind rename, no data move; the landed plan contract, cadence table and AC-10/AC-11 stand.                                                                 |
| Q6  | A template defines one or more kinds; each kind **MAY** carry any non-empty subset of the four content channels; a scheduled kind with no body at all is `422 no_content`.                                                                | FR-R5 becomes MAY; `no_content` gets its own FR and AC.                                                                                                      |
| Q7  | The flier moves to the **template revision**; materialisation copies the pointer.                                                                                                                                                         | N-9/FR-22 amended; `event_fliers` re-keyed; no per-event poster in v1 (OS).                                                                                  |
| Q8  | The slot-pattern **record** retires; the standard pattern becomes a **preset** the editor offers.                                                                                                                                         | FR-56/AC-60/AC-73/AC-74 superseded; `notification_defaults.slots` is the preset and already exists.                                                          |
| Q9  | The plan page keeps **Re-freeze, Cancel and Change**; the republish diff and its acknowledgement retire.                                                                                                                                  | FR-63/AC-78 carry; FR-60/AC-70/AC-77 superseded; each plan revision records one `(template_id, template_revision)`.                                          |
| Q10 | Nine mocks are **voided** (`28`, `29`, `30`, `31`, `38`, `39`, `40`, `41`, `42`), seven are **carried** (`27`, `32`, `33`, `34`, `35`, `36`, `43`), the sitting is **on hold** and the pending signature request is **withdrawn**.        | One re-cut set plus a new **create** state; one catalogue edit and one §10a review.                                                                          |
| Q11 | **Drop** the landed plan-scoped `notification_templates` and the backfill; a locally authored plan is discarded.                                                                                                                          | No data migration; AC-59/AC-76's backfill case retired and recorded in the round doc.                                                                        |
| Q12 | Keep `GET /v1/events/{id}/notification-plan`; **retire** the authoring `PUT` and the plan-authoring preview; add the template routes.                                                                                                     | A **landed wire-contract change** — a §17 gate that parks unless the owner names it.                                                                         |
| Q13 | The template preview takes a **`sampleEventId`**, defaulting to the first matching event.                                                                                                                                                 | FR-R15/AC-R7 gain the parameter and its default; mocks 29/39/40 change.                                                                                      |
| Q14 | Keep `effective_from` / `effective_to` on the template revision; they compose with the scope.                                                                                                                                             | The window **fields** carry and the editor gains them; `current` is amended to at least one occurrence date (FR-R11), so AC-62's warn-and-republish retires. |
| R1  | A publish **names its template**: `{ templateId }`, optional when exactly one matches; several without it is `422 template_ambiguous`; none is `422 no_matching_template`. Only matching templates are offered.                           | The pick is the plan revision's `(template_id, template_revision)`; the plan read carries the other matches; the source's warn-and-assign path retires.      |
| R2  | A kind with no `ussd` body writes **no inbox message**; `inbox_skipped` on the instance, its own line on the status page and in a digest already being sent for a failure; deliveries continue on the delivery channels the kind carries. | N-4/N-6 amend to "every instance whose kind carries a USSD body"; the landed always-require-`ussd` publish check retires.                                    |
| R3  | Zero recipients does **not** excuse a missing template; FR-R17 stays unconditional and FR-58/EC-25's "no template required" becomes vacuous.                                                                                              | The detail distinguishes "No template matches this event" from "Matches X - not published".                                                                  |
| R4  | A wrong pick is corrected by **Cancel then Publish**; no fifth verb; re-publishing a published revision with a differing pick is `409 plan_published`.                                                                                    | The three verbs stand; publish writes the pick onto the revision it creates.                                                                                 |
| R5  | An **archived** template is still re-freezable onto a live plan and **may still be edited**; re-freeze refuses `409 no_newer_revision` when the plan holds the latest.                                                                    | Archive blocks new materialisations only; the edit rule the source never wrote is stated here.                                                               |

**One repair the audit surfaced, decided by least loss.** The landed `notification_plan_slots` check is
`offset_minutes between -10080 and 10080` (a week either way). The approved source (N-2, FR-3, AC-67) promises a
fortnight either way so a "daily run-up for a fortnight" is expressible. This spec keeps the source's
`[-20160, 20160]`; `0038` must widen the landed check. Narrowing the promise to a week instead would supersede N-2,
FR-3 and AC-67 - say so if that is what you want.

**One inference the request did not state, put here rather than buried.** The source made a template's name unique
**per channel** (FR-54, AC-76); with one record per template, this spec makes it unique **across the library**. The
owner asked for "a name and description" and did not address collisions, so this is recorded as a consequence of the
one-record model, not as a request: it is the only reading in which a name identifies a template. A shared name
across two templates would make the library's most common reference ambiguous.

**The second round (R1-R5) was run by the `grill-flash` seat after the review found three unsettled behaviours.** All
five recommendations were accepted on 2026-12-02. R5 states a rule the source never wrote - that an archived template
still accepts edits - because otherwise "archive it, fix the typo, re-freeze the live plan" is incoherent.

## Implementation Decisions

### The model

- **One template record, not four.** The channel is a dimension of the kind. The landed plan-scoped
  `notification_templates` and the planned `notification_plan_templates` both retire; the library record is the one
  content record.
- **Kind first, channel second.** The revision's content is a map `kind -> content channel -> payload`. There is no
  `default` kind, no cross-kind fallback and no `body_key`: **every slot of a kind renders that kind's body**, and
  `reminderNumber`/`reminderCount` distinguish a run-up inside the text. A kind with no payload for a **delivery**
  channel simply sends nothing there and reports `no_template`; a kind with no `ussd` body writes no inbox message
  (FR-R21), because `ussd` is a content channel, not a delivery channel.
- **Kinds.** Wire `announce`, `reminder`, `starts`, `last`; UI labels **Announcement, Reminder, Start, Last**. A
  template may carry more than one slot of a kind.
- **Name and description.** `name` is unique **across the library** (`409 template_name_in_use`), 1-120 characters;
  `description` is free text, 0-500. Both are new template fields, on the record.
- **Scope selects.** Include/exclude targets of type `period` or `event`; no include means global. The matching list
  is a **query**, the same one materialisation uses. An event outside the scope is not eligible and gets no plan; the
  separate **Discontinue** verb retires, because excluding an event is an edit of the scope.
- **Validity window.** `effective_from` / `effective_to` are nullable dates on the revision. A template is current for
  an event when **at least one** of the event's occurrence dates falls inside the window, so a series straddling the
  boundary is current rather than half-current; scope decides which events it is offered for. The window is a time
  filter, not a second selection.
- **Audience narrows.** The revision names an `audienceId`; recipients are the **intersection** of that audience and
  the event's own audience at the instance's date (N-4, FR-6, unchanged in substance). The event's audience also
  decides member-facing visibility, so a template can never message a member who cannot see the event.
- **Schedule is the plan.** The template's slots carry a kind, an allowed anchor and an offset in
  `[-20160, 20160]` minutes, 1-20 rows. The church's standard pattern is a **preset** - `notification_defaults.slots`
  - that the editor copies into the schedule at create; it is not a record and has no revision.

### The materialisation

- An event the scope selects and the window makes current is **eligible**. Its detail reads "Matches <template>" (or "Matches N templates"), and when none matches it reads "No template
  matches this event" (FR-R17); the N-1 "Not announced" mark stays for an eligible event with no published plan. Its
  plan page offers **Publish**.
- **Publish materialises and publishes in one act** from the **named** template's current revision (the only match by
  default; with several the officer picks, and the pick is recorded on the plan revision): slots against the event's
  occurrences, the intersected audience, inbox messages, the per-channel deliveries, the flier pointer and the frozen
  `(template_id, template_revision)`. It requires an `active` event, is idempotent per revision and creates no
  duplicate instance.
- A new occurrence inside the horizon materialises inside the existing N-2 rules. The horizon, the 366-instance cap,
  the slot cap and the cadence floor are unchanged.
- The plan page is a **status** page: status, frozen template and revision, next send, instances, deliveries, retry,
  replay, **Re-freeze**, **Cancel**, the change notice and a back link to its event. No slot, template or audience
  authoring.
- **Re-freeze** adopts the template's newer revision on a published plan: `revision + 1`, identical slots, every
  assignment unchanged, no instance moved.
- **Cancel** stops that event's future instances; the template and the other events are untouched. A cancelled or
  archived event's future instances stop the same way.
- The change notice remains a per-event, one-off authored body (`notification_change_notices`), not a kind and not a
  slot.
- A template save, edit or archive **never sends** and never moves a frozen plan (N-1, N-3).

### The data

- `notification_templates` (new library): `id`, `name` (unique), `description`, `archived_at`, timestamps.
- `notification_template_revisions`: `template_id`, `revision`, `scope` (jsonb include/exclude targets),
  `effective_from`, `effective_to`, `audience_id`, `schedule` (jsonb slot rows), `kinds` (jsonb kind→content channel→
  payload), `frozen_at`; immutable. **Every authored field except name, description and archived state lives on the
  revision**, so a frozen plan's matching set, audience and content are reproducible from it.
- The landed `event_fliers` is **re-keyed in place**: `plan_id`/`revision` become `template_id`/`template_revision`,
  the unique key becomes `(template_id, template_revision)`, and the table keeps its id, token, storage locators and
  metadata. It is not replaced: `notification_messages.flier_id` references it, so re-keying is what keeps "the message table keeps its shape" true; the delivery table has no `flier_id`.
- `notification_plan_revisions` gains `template_id` and `template_revision`. `notification_slot_instances` gains an
  `inbox_skipped` column (a boolean, FR-R21), and `notification_deliveries.skip_reason` widens to admit
  `no_template` - the landed check omits it, and the source spec already required that reason. Both are `0038`
  changes, named here because an implementer following the migration plan cannot otherwise pass AC-R2/AC-R12.
  `notification_plan_slots` is written by materialisation, never by an officer.
- **Nothing is stored for matching events.** `notification_template_events` is not built.
- The landed plan-scoped `notification_templates` is **dropped** (Q11): no backfill, no rename-and-preserve. Its rows
  are local authoring, and the round doc records that they are discarded.

### The API

The one new seam is the template write/read; materialisation reuses the landed publish route.

```ts
type Kind = 'announce' | 'reminder' | 'starts' | 'last'; // labels Announcement | Reminder | Start | Last
type ContentChannel = 'email' | 'sms' | 'whatsapp' | 'ussd'; // ussd is the inbox body
type DeliveryChannel = 'email' | 'sms' | 'whatsapp'; // never 'ussd'
type Target = { type: 'period'; periodId: string } | { type: 'event'; eventId: string };

interface TemplateWrite {
  name: string; // unique across the library, 1-120 chars
  description: string; // 0-500 chars
  scope: { include: Target[]; exclude: Target[] };
  effective: { from: string | null; to: string | null }; // ISO dates
  audienceId: string;
  schedule: {
    kind: Kind;
    anchor: 'publish' | 'event_start' | 'event_end' | 'occurrence_start' | 'occurrence_end';
    offsetMinutes: number;
    sortOrder: number;
  }[]; // 1-20
  kinds: Partial<Record<Kind, Partial<Record<ContentChannel, ChannelBody>>>>;
}

type ChannelBody =
  | { channel: 'email'; subject: string; bodyJson: unknown; bodyText?: string }
  | { channel: 'sms' | 'ussd'; bodyText: string }
  | { channel: 'whatsapp'; name: string; parameters: string[]; header?: 'flier' };
```

Routes:

- `GET/POST /v1/notification-templates`; `GET/PUT /v1/notification-templates/{id}`;
  `POST /v1/notification-templates/{id}/archive`.
- `GET /v1/notification-templates/{id}/events` - the derived matching list.
- `GET /v1/notification-templates/{id}/preview?sampleEventId=` - one block per kind per content channel.
- `PUT/GET/DELETE /v1/notification-templates/{id}/flier` - the flier verbs, moved from the event to the template
  revision (Q7). `PUT` writes the revision the editor is producing; a frozen revision is never replaced, so an
  edit writes a new revision and its own token, and every sent message keeps resolving to the image it sent. The landed `PUT/GET/DELETE /v1/events/{id}/flier` trio **retires**; `GET /fliers/{token}` is
  unchanged and still public.
- Kept as landed: `GET /v1/events/{id}/notification-plan` (status read), `POST .../notification-plan/publish`,
  `POST .../notification-plan/cancel`, `POST .../notification-plan/change`,
  `GET .../notification-plan/instances`.
- New: `POST /v1/events/{id}/notification-plan/re-freeze`.
- **Retired:** `PUT /v1/events/{id}/notification-plan` (authoring), `POST /v1/events/{id}/notification-plan/preview`
  (the plan-authoring preview) and the three event-scoped flier verbs. The plan read's payload changes (the per-channel
  assignments and their provenance are gone; it carries the one frozen `(template_id, template_revision)`), and
  publish's `If-Match` content-token contract retires with the draft authoring it protected. All of this is a
  **wire-contract change to landed routes**.

Refusals: `409 template_name_in_use`, `422 template_archived`, `422 no_content`, `422 template_empty`,
`422 slot_in_past`, `422 duplicate_slot_time`, `409 event_not_active`, `422 no_matching_template`,
`422 template_ambiguous`, `409 no_newer_revision`, `409 cadence_too_coarse`, `409 event_locked`,
`409 plan_published`, and the codes that carry with their rules - `422 acknowledgement_required` (FR-46),
`422 body_not_allowed` and `422 unknown_variable` (FR-14/FR-15), `422 unsupported_flier` and `413 flier_too_large`
(FR-22).

### The migration and the mocks

- The runner ends at `0034_event_period_days`. R3b takes `0035` (replay) and `0036` (lift authorisation); the library
  reshape is `0037_notification_templates_first`; the plan rewiring is `0038_notification_plan_materialised`.
  `0037` renames the landed plan-scoped `notification_templates` aside before creating the library of that name, so a
  rollback keeps both; `0038` adds the plan-revision pointer, re-keys the flier, widens the slot offset check to
  `±20160`, and drops the legacy table and the local plan rows.
- **Nine mocks are voided** (`28`, `29`, `30`, `31`, `38`, `39`, `40`, `41`, `42`) and **seven carried** (`27`, `32`,
  `33`, `34`, `35`, `36`, `43`) at their current `target` with a no-model-change note. The template editor is
  re-cut, and the missing **create** state is added as a **new** state (Q10).
- The sitting is **on hold** and the pending signature request is **withdrawn** until the re-cut set is ready.
- The nav reading is **untouched**: Notifications after Events, the four-item sidebar, the plan page with no active
  sub-nav item (F11). Only the library and plan content states move.
- The deliveries, inbox, mutes, blocks, lift, flier store, variables, send policy, digest and USSD screens keep their
  approved behaviour.

## Functional Requirements

**Numbering.** This spec's own requirements are **FR-R1…FR-R22** and its acceptance criteria **AC-R1…AC-R13**,
mirroring the `EC-R` convention. A **bare** `FR-n`, `AC-n`, `N-n` or `EC-n` in this document is the **source** spec's
`member-registrations-event-notifications.md`; those are the numbers the supersession table dispositions. Without the
prefix, "FR-14" would be the Templates landing here and the variable rule there.

- **FR-R1:** A template MUST have a `name` and a `description`. The name MUST be unique **across the library** and a
  duplicate MUST answer `409 template_name_in_use`.
- **FR-R2:** A template revision MUST carry include and exclude targets of type `period` or `event`; no include rows
  MUST mean global. Scope MUST select the matching events and MUST NOT be the audience.
- **FR-R3:** A template MUST list the events its scope selects and its window makes current, derived at read time
  from the same query materialisation uses; the list MUST follow the scope and the register without a refresh job.
- **FR-R4:** A template MUST define one or more kinds from `announce`, `reminder`, `starts`, `last`.
- **FR-R5:** For each kind, a template MAY carry content on any subset of `email`, `sms`, `whatsapp` and `ussd`, and
  MUST NOT create a separate template record per channel. A kind that appears in the schedule with no body on any of
  the four MUST be refused `422 no_content` (FR-R8).
- **FR-R6:** A kind with no content for a **delivery** channel MUST NOT render another kind's content or a `default`
  body; that channel sends nothing for that kind and is reported as `no_template`. The USSD case is FR-R21's: it is a
  content channel and writes the inbox body, never a delivery row.
- **FR-R7:** A template MUST define 1-20 slots, each with an allowed anchor and an offset in `[-20160, 20160]`
  minutes; more than one slot of a kind MAY exist, and the slots of one kind MUST share that kind's content.
- **FR-R8:** A scheduled kind with no body on any content channel MUST be refused `422 no_content`; an empty or
  whitespace-only body MUST be refused `422 template_empty`.
- **FR-R9:** A template revision MUST be immutable; an edit MUST write `revision + 1` and MUST NOT change a frozen
  revision. Scope, window, audience, schedule and content MUST live on the revision; name, description and archived
  state MUST live on the record.
- **FR-R10:** A template MUST name an audience, and materialisation MUST resolve recipients as the intersection of that
  audience and the event's own audience at the instance's date; it MUST NOT widen the event's audience.
- **FR-R11:** A template MAY carry a validity window; it MUST compose with the scope, and a template MUST be current
  for an event when **at least one** of the event's occurrence dates falls inside the window.
- **FR-R12:** A template MAY be archived. An archived template MUST stop being used for new materialisations, MUST keep
  rendering frozen plans, and MUST answer `422 template_archived` when a new materialisation selects it, named or defaulted. It MUST still
  accept edits (each writing a new revision) and MUST still be re-freezable onto a live plan (FR-R19).
- **FR-R13:** Creating or editing a template MUST be one editor: details, scope and matching events, window, schedule
  and audience, then content by kind and content channel; create MUST save revision 1. The schedule MAY be seeded
  from the standard pattern preset.
- **FR-R14:** The Templates landing MUST list one row per template with its name, description, scope, matching-event
  count, kinds, content channels, revision count and last edit, and one **New template** verb.
- **FR-R15:** The preview MUST take a `sampleEventId`, **defaulting to the first matching event when it is omitted**,
  and render one block per kind per content channel the template carries, with that event's real values and a fixed
  placeholder name, the per-channel recipient count for that event (the intersected audience), and the SMS **segment
  range** over the audience's shortest and longest names; it MUST write nothing and call no provider.
- **FR-R16:** Publishing an event's plan MUST name the template: the request carries an optional `templateId`, which
  MAY be omitted only when exactly one template's scope selects the event and its window is current. Several matches
  without a `templateId` MUST answer `422 template_ambiguous`; the plan page offers only matching templates. **A named
  `templateId` that does not select the event, or whose window is not current, MUST answer
  `422 no_matching_template`** - a non-matching template is never materialised. Publish MUST require an `active`
  event, MUST be idempotent per revision, and MUST record the frozen `(template_id, template_revision)` of the named
  template's current revision. The officer MUST NOT author the plan's slots, templates or audience.
- **FR-R17:** An event with no matching template MUST NOT publish, whatever its recipient count; it MUST answer
  `422 no_matching_template`, and its detail MUST distinguish "No template matches this event" from
  "Matches X - not published".
- **FR-R18:** Cancelling one event's plan MUST stop that event's future instances and MUST NOT touch the template or
  another event.
- **FR-R19:** Re-freezing a published plan MUST write `revision + 1` with identical slots, adopt a newer revision of
  **the template the plan froze**, move no instance and require no acknowledgement. It MUST be allowed when that
  template is archived, and MUST answer `409 no_newer_revision` when the plan already holds the latest.
- **FR-R20:** A change notice MUST remain a per-event, one-off authored body, not a kind and not a slot.
- **FR-R21:** An instance of a kind with no `ussd` body MUST NOT write an inbox message. It MUST record `inbox_skipped`
  on the instance, show "inbox not written" as its own line on the plan status page and in the failure digest, and
  still deliver on the **delivery** channels the kind carries. The editor MUST warn that the kind is inbox-silent.
- **FR-R22:** Re-publishing a revision that is already published with a **differing** `templateId` MUST answer
  `409 plan_published` rather than swap content under sent messages. A wrong pick is corrected by **Cancel**, then
  **Publish** with the new template; there is no change-template verb.

## Acceptance Criteria

### AC-R1: Create a template (FR-R1, FR-R2, FR-R4, FR-R13, FR-R14)

**Given** the Templates landing, **When** the officer chooses **New template**, **Then** the editor opens with name,
description, scope, schedule and one empty kind, **And** saving with a name, one slot and one body writes revision 1,
**And** the template appears on the landing and lists its matching events.

### AC-R2: Content by kind, channel inside the kind (FR-R5, FR-R6, FR-R8)

**Given** a template with an `announce` and a `reminder`, **When** the officer opens the content, **Then** each kind is
authored separately, **And** within a kind each content channel it uses has its own body, **And** a kind with no SMS
body sends no SMS for that kind and reports `no_template`, never another kind's text, **And** a scheduled kind with no
body at all is refused `422 no_content`, **And** a whitespace-only body is refused `422 template_empty`.

### AC-R3: Scope, window and matching events (FR-R2, FR-R3, FR-R11)

**Given** a template scoped to Communion Week, **When** it is saved, **Then** the template lists every event carrying
that period, **And** an event outside it is not matched and gets no plan, **And** a template whose window ends on
1 December is not current for an event in January, **And** an explicit include adds an event.

### AC-R4: Publish materialises one event (FR-R10, FR-R16, FR-R17)

**Given** a template with `announce` at publish, `reminder` at -1440, `starts` at -30 and `last` at +30, **When** an
event it matches is active and the officer publishes that event's plan, **Then** the plan materialises those four slots
against its occurrences with the intersected audience and the frozen `(template_id, template_revision)`, **And** a
second publish returns the same instances and duplicates nothing, **And** saving the template sends nothing, **And**
when two templates match, a publish that names neither is refused `422 template_ambiguous` and one that names a
template freezes that one, **And** naming a template that does not select the event is refused
`422 no_matching_template`.

### AC-R5: Revision freeze (FR-R9)

**Given** a materialised plan, **When** the template is edited, **Then** revision + 1 is written, the plan keeps the
revision it froze, and no sent message changes.

### AC-R6: Cancel, archive and re-freeze are per event (FR-R12, FR-R18, FR-R19)

**Given** a template matching three events, **When** one event's plan is cancelled, **Then** only that event's future
instances stop and the other two keep sending, **And** archiving the template stops new materialisations while the
three keep rendering, **And** re-freezing one plan writes `revision + 1` and moves no instance, **And** re-freezing a
plan whose frozen template is archived succeeds, but answers `409 no_newer_revision` when the plan holds the latest.

### AC-R7: Preview (FR-R15)

**Given** a template with three kinds and three content channels, **When** the preview renders, **Then** it shows one
block per kind per content channel the template carries, with that event's real values and a fixed placeholder name,
**And** omitting `sampleEventId` renders the first matching event, **And** it carries the per-channel recipient count
and the SMS segment range, **And** it writes nothing.

### AC-R8: Audience narrows, never widens (FR-R10)

**Given** a template audience of one ministry and an event whose audience includes members outside it, **When** the
plan materialises, **Then** only the intersection is messaged, **And** no member who cannot see the event is messaged.

### AC-R9: Name collision across the library (FR-R1, FR-R9)

**Given** an existing template named "Sunday reminder", **When** another template is created with that name, **Then**
the API answers `409 template_name_in_use` and stores nothing, **And** the same name in a different channel is no
longer a separate record.

### AC-R10: Change notice stays per event (FR-R20)

**Given** a materialised plan, **When** the officer authors a change notice, **Then** it is a one-off row for that
event, the template and the other events are untouched, and no kind changes.

### AC-R11: A recipient gained after publish (FR-R6, FR-R10)

**Given** a plan published when no member was reachable on WhatsApp, **When** a member becomes reachable there before
the instance, **Then** that member's WhatsApp delivery carries the kind's WhatsApp body, because the frozen revision
carries every content channel the kind has, **And** `no_template` fires only when the kind has no body for that
channel.

### AC-R12: A kind with no USSD body (FR-R21)

**Given** a kind carrying email and SMS but no USSD body, **When** its instance is created, **Then** no inbox message
is written, `inbox_skipped` is recorded on the instance, the plan status page shows "inbox not written" as its own
line, **And** a failure digest sent that day carries the same line - an `inbox_skipped`-only day sends nothing
(FR-33) - **And** the email and SMS deliveries are created normally.

### AC-R13: A wrong template pick (FR-R22)

**Given** a published plan, **When** a publish names a different template, **Then** it is refused `409 plan_published`;
**And** after the plan is cancelled, a publish naming the new template succeeds, writes `revision + 1` and freezes the
new `(template_id, template_revision)`.

## Edge Cases

The reshape's own edge cases are numbered **EC-R1…EC-R10** so they cannot collide with the source's EC-1…EC-26, which
carry unless a row says otherwise (EC-3 carries with FR-R17's qualifier; EC-21 is superseded by Q3, EC-22 by Q8,
EC-24 by Q4, EC-25 by R3, and EC-23 is amended to the eligibility check).

- **EC-R1:** A scope matching zero events → the template saves and lists zero; no event is eligible.
- **EC-R2:** A kind with no body for a **delivery** channel → that channel is `no_template`; a kind with no `ussd` body
  → no inbox message and `inbox_skipped` (FR-R21). The kind is never silently dropped from the preview.
- **EC-R3:** A channel gains a recipient after materialisation → the member receives the kind's body on that channel
  (AC-R11); `no_template` only when the kind has no body for it. This is **not** the retired AC-75 outcome.
- **EC-R4:** Every channel blocked or muted → the inbox message still exists per the source spec; deliveries skip with
  its precedence.
- **EC-R5:** An event is archived or cancelled after materialisation → its future instances stop; the template and the
  other events are untouched.
- **EC-R6:** A duplicate name → `409 template_name_in_use`; nothing is stored.
- **EC-R7:** An edit while a materialisation runs → the run keeps the revision it started with.
- **EC-R8:** A slot resolving into the past at publish → `422 slot_in_past`, naming the kind; `announce` at offset 0 is
  the stated exception it already is.
- **EC-R9:** An event whose scope matches a template that the window excludes → not matched, so no plan; its detail
  reads "No template matches this event" (not the "Not announced" mark, which is for an eligible, unpublished plan);
  publishing answers `422 no_matching_template`.
- **EC-R10:** A template archived between eligibility and publish → `422 template_archived`, and the event stays
  eligible for another template.

## Testing Decisions

The reshape is tested at **one new high seam**, plus the landed publish seam:

- **The template seam.** `POST/PUT /v1/notification-templates` proves create, name/description, scope, window,
  schedule, the kind→channel content, the revision write and its refusals (`409 template_name_in_use`,
  `422 no_content`, `422 template_empty`); `422 template_archived` is the materialisation seam's, because an archived
  template stays editable. Prior art: the API route tests (e.g.
  `tests/api/attendance.test.ts`) and the repository tests that run on both PGlite and `pg`.
- **The materialisation seam.** The landed `POST /v1/events/{id}/notification-plan/publish` plus
  `GET /v1/events/{id}/notification-plan` prove one plan per eligible event, the frozen `(template_id,
template_revision)`, the named pick and `422 template_ambiguous`, idempotence, the intersected audience,
  `inbox_skipped`, `422 no_matching_template`, `422 template_archived`, the per-event cancel, and re-freeze with
  `409 no_newer_revision`.
  No new route: the reshape re-points the existing seam.
- **The preview seam.** `GET /v1/notification-templates/{id}/preview` proves one block per kind per content channel,
  the `sampleEventId` default (including omission), the `no_template` skip; it writes nothing.
- **The UI seam.** One Playwright flow proves create → library → event plan status → publish read-only, and the
  mock-parity gate pairs the re-cut states. No new e2e harness.
- **What a good test asserts here:** external behaviour - the saved revision, the derived matching list, the
  materialised instances, the frozen revision, the intersected recipients, the refusals - not the jsonb shape or the
  component tree.

## Supersession of the source

Every source item is in one of these rows. The decisions this reshape settled are **Q1-Q14** and **R1-R5** in the
table above; nothing in the spec is left open.

| Source item                                                                                                                                                                | Disposition                                                 | What changes                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **N-1** publication is a plan, activation never sends                                                                                                                      | **Amended**                                                 | The plan is materialised from a template, not authored per event. Publish is still the only send act; the event lock, the "Not announced" mark and `return-to-draft` carry.                                                                                                                                                                                                                                                                          |
| **N-2** slots, patterns and resolution                                                                                                                                     | **Amended**                                                 | The anchors, the offset range, the 20-slot cap, the 90-day horizon, the 366-instance cap and the change notice carry. The pattern record and the pattern provenance/retake retire (preset only).                                                                                                                                                                                                                                                     |
| **N-3** revisions, assignments and frozen revisions                                                                                                                        | **Amended**                                                 | Plan revisions and freeze semantics carry. The per-channel assignment table retires in favour of one `(template_id, template_revision)` per plan revision; the draft ETag/`If-Match` authoring token retires with the `PUT`.                                                                                                                                                                                                                         |
| **N-4** recipients                                                                                                                                                         | **Amended**                                                 | Recipients are the template audience intersected with the event audience (FR-R10); guardian routing and the visibility predicate carry. The guardian-routed inbox-less member (N-4, AC-9/AC-44) still carries; the no-USSD-body case is a second one, FR-R21.                                                                                                                                                                                        |
| **N-5** channel resolution and skip precedence                                                                                                                             | **Carries**                                                 | Unchanged, including "USSD is the inbox body, not a delivery channel" and the skip order.                                                                                                                                                                                                                                                                                                                                                            |
| **N-6** cadence                                                                                                                                                            | **Amended**                                                 | The cadence rules carry. "The inbox receives every instance whatever the cadence" narrows to every instance whose kind carries a USSD body (R2, FR-R21).                                                                                                                                                                                                                                                                                             |
| **N-7** templates, the library, formats, editors                                                                                                                           | **Superseded**                                              | One record per template with kind→channel content; `default`, the per-kind variants, `body_key`, the four-per-plan rule, the per-channel name uniqueness and the Discontinue verb retire. The formats, variables, validator, budgets and TipTap engine carry into the kind→channel shape.                                                                                                                                                            |
| **N-8** the queue                                                                                                                                                          | **Carries**                                                 | Unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **N-9** the flier                                                                                                                                                          | **Amended**                                                 | The flier hangs off the template revision, not the plan revision; the store port, the types, the 2 MB limit, the animation refusal and the serving rules carry.                                                                                                                                                                                                                                                                                      |
| **N-10** preferences, mutes, blocks, inbox                                                                                                                                 | **Carries**                                                 | Unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **N-11** USSD surfaces                                                                                                                                                     | **Carries**                                                 | Unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **N-12** the section, sub-nav and pages                                                                                                                                    | **Amended**                                                 | The nav reading is untouched: Notifications after Events, the four-item sidebar, the plan page with no active sub-nav item. The library landing lists templates only (no pattern chips or pattern rows), and the plan page is a status page, not an authoring page.                                                                                                                                                                                  |
| **N-13** the failure digest                                                                                                                                                | **Amended**                                                 | The digest carries and keeps its failed-deliveries-only definition; it gains the "inbox not written" line FR-R21 requires.                                                                                                                                                                                                                                                                                                                           |
| **N-14** data model                                                                                                                                                        | **Superseded**                                              | The rename-and-backfill is dropped for a schema rewrite with no data move; the migration numbers become `0037`/`0038`.                                                                                                                                                                                                                                                                                                                               |
| **FR-1, FR-5, FR-8, FR-11, FR-14, FR-15, FR-18, FR-19, FR-20, FR-21, FR-23-FR-30, FR-32, FR-34-FR-38, FR-40-FR-45, FR-46, FR-47, FR-48, FR-50-FR-53, FR-59, FR-61, FR-62** | **Carry**                                                   | Unchanged in substance. FR-46's deferral acknowledgement carries, its republish-diff sibling retires.                                                                                                                                                                                                                                                                                                                                                |
| **FR-2, FR-3**                                                                                                                                                             | **Amended**                                                 | Revisions carry the materialised plan; slots are `1-20` with the offset range and no pattern provenance; no two slots may resolve to one instant.                                                                                                                                                                                                                                                                                                    |
| **FR-4**                                                                                                                                                                   | **Amended**                                                 | Resolution in `events.timezone`, storage as `timestamptz` and `422 slot_in_past` with the `announce`-at-zero exception carry; "resolving a pattern into a draft's rows" retires with the pattern record (Q8).                                                                                                                                                                                                                                        |
| **FR-10**                                                                                                                                                                  | **Amended**                                                 | The cadence delivery rules carry; "the inbox MUST receive every instance" narrows per R2 (FR-R21).                                                                                                                                                                                                                                                                                                                                                   |
| **FR-6, FR-7, FR-9**                                                                                                                                                       | **Amended**                                                 | Recipients are the template audience intersected with the event's (FR-6). The inbox-less rule is re-triggered: FR-7's "no `ussd` assignment" does not exist, so a kind with no USSD body is the second inbox-less case beside the guardian-routed member (N-4, AC-9/AC-44), recorded as `inbox_skipped` and shown on its own line (R2, FR-R21). The source FR-9's `no_template` now means only "the kind has no body for that **delivery** channel". |
| **FR-17, FR-58**                                                                                                                                                           | **Amended**                                                 | Publish is the materialisation act: it freezes the template revision, not a content token or a pattern revision. Zero recipients still needs no per-channel assignment, because there are none; it does not excuse a missing template: FR-58's "no template required" is vacuous, because it meant the per-channel assignments (R3, FR-R17).                                                                                                         |
| **FR-12, FR-13**                                                                                                                                                           | **Superseded**                                              | Four per-channel template assignments and the `default` fallback retire; the renderer reads the slot kind's body on that content channel and never falls back across kinds.                                                                                                                                                                                                                                                                          |
| **FR-16**                                                                                                                                                                  | **Amended**                                                 | One block per **kind per content channel** for a `sampleEventId`; per-slot blocks, `body_key` variants and the instance diff retire. The recipient counts, segment range and "writes nothing" carry.                                                                                                                                                                                                                                                 |
| **FR-22**                                                                                                                                                                  | **Amended**                                                 | The flier is per template revision; every other clause carries.                                                                                                                                                                                                                                                                                                                                                                                      |
| **FR-31**                                                                                                                                                                  | **Amended**                                                 | The standard slot pattern is a preset in `notification_defaults.slots`, not a pointer to a record; the church name, signature, reply-to, thresholds, digest, WhatsApp allowlist and send policy carry, and there is still one editor.                                                                                                                                                                                                                |
| **FR-39**                                                                                                                                                                  | **Amended**                                                 | The event lock carries; the plan's publish/cancel becomes the materialisation act.                                                                                                                                                                                                                                                                                                                                                                   |
| **FR-49**                                                                                                                                                                  | **Amended**                                                 | The landing, the sub-nav, the Deliveries page, Mutes & blocks, Defaults and the event summary card carry; the library no longer lists patterns and the plan page is read-only.                                                                                                                                                                                                                                                                       |
| **FR-54**                                                                                                                                                                  | **Superseded**                                              | One record per template, name unique across the library; the channel is a dimension of the kind.                                                                                                                                                                                                                                                                                                                                                     |
| **FR-55**                                                                                                                                                                  | **Superseded** (scope clause) / **Amended** (window clause) | Scope selects instead of filtering and pre-selecting, so the "most recently revised current template" **pre-select** heuristic dies; the officer's per-event pick at publish is R1/FR-R16. The window semantics carry **with one amendment**: `current` means at least one occurrence date inside the window, not every one (FR-R11), so a boundary-straddling series is current.                                                                    |
| **FR-56**                                                                                                                                                                  | **Superseded**                                              | The slot-pattern record, its revisions, provenance and re-take retire; the preset carries the standard shape.                                                                                                                                                                                                                                                                                                                                        |
| **FR-57**                                                                                                                                                                  | **Amended**                                                 | Every kind→channel body is held to its own channel's budget instead of `default`'s; the empty-body rule carries.                                                                                                                                                                                                                                                                                                                                     |
| **FR-60**                                                                                                                                                                  | **Superseded**                                              | The republish diff and the moved-instant acknowledgement retire with per-event plan authoring.                                                                                                                                                                                                                                                                                                                                                       |
| **FR-63**                                                                                                                                                                  | **Carries**                                                 | Re-freeze keeps its route and its "identical slots, no instance moved" rule; it now adopts the template revision the plan points at.                                                                                                                                                                                                                                                                                                                 |
| **AC-16, AC-40, AC-43, AC-58, AC-59, AC-60, AC-61, AC-66, AC-70, AC-73, AC-74, AC-75, AC-76, AC-77**                                                                       | **Superseded**                                              | The assertions that name four per-channel templates, the `default` variant, the pattern record, the exclude pre-select, `template_required`, `body_key` previews, the republish diff, plan authoring/pattern pre-select (AC-40), the shared name per channel or the backfill; AC-75's `no_template` trigger cannot occur. Each is replaced by an AC above, including AC-R11.                                                                         |
| **AC-1-AC-15, AC-17-AC-39, AC-41, AC-42, AC-44-AC-51, AC-53-AC-57, AC-63, AC-64, AC-67-AC-69, AC-71, AC-72**                                                               | **Carry**                                                   | Unchanged; AC-71's nav reading is untouched.                                                                                                                                                                                                                                                                                                                                                                                                         |
| **AC-62**                                                                                                                                                                  | **Amended**                                                 | The window fields and their composition with the scope carry; the warn-and-republish flow retires - a boundary-straddling plan is **current** (FR-R11), it renders its frozen revision, and a correction is Cancel then Publish or Re-freeze (FR-60 retired).                                                                                                                                                                                        |
| **AC-78**                                                                                                                                                                  | **Amended**                                                 | The re-freeze verb carries; its instance diff retires with FR-60's only carrier (the preview's `instanceDiff`), and "every other assignment unchanged" is vacuous under Q9's single `(template_id, template_revision)`.                                                                                                                                                                                                                              |
| **AC-52**                                                                                                                                                                  | **Amended**                                                 | The summary card, the link and the no-authoring rule carry; "authoring lives on the event's notifications page" becomes the status page.                                                                                                                                                                                                                                                                                                             |
| **FR-33**                                                                                                                                                                  | **Amended**                                                 | The digest keeps its failed-deliveries-only trigger and its composition; an `inbox_skipped`-only day sends **nothing**, and the "inbox not written" line appears when the digest is sent for a failure (N-13, FR-R21).                                                                                                                                                                                                                               |
| **AC-65**                                                                                                                                                                  | **Amended**                                                 | "A zero-recipient publish succeeds with zero counts" carries; "no template is required" retires with R3 - a matching template is always required (FR-R17).                                                                                                                                                                                                                                                                                           |
| **EC-1-EC-26**                                                                                                                                                             | **Carry**, except the five exceptions                       | EC-3 carries with FR-R17's qualifier; EC-21 is superseded by Q3, EC-22 by Q8, EC-24 by Q4, EC-25 **amended** by R3 (a zero-recipient publish still needs a matching template; "no template is asked for"                                                                                                                                                                                                                                             |
| retires, `422 no_matching_template`); EC-23 is amended to the eligibility check. The reshape's own edge cases are EC-R1-EC-R10 and never reuse a source number.            |

## Gates

Three hard gates under AGENTS §17. None is pre-authorised by this spec, and "go unattended" would not cover them:

- **G1 - the migration.** `0037` and `0038` create the library, re-key `event_fliers` in place, add the plan pointer,
  widen the offset check, add `inbox_skipped` and the `no_template` skip reason, and **drop** the landed plan-scoped
  `notification_templates`. The drop is destructive and is the part the owner must name. It is **not** one cascade:
  only `notification_messages` and `notification_deliveries` cascade from an instance; the rest of the chain
  (`plan_revisions`, `plan_slots`, `templates`, `event_fliers`, `change_notices`, `slot_instances` -> plans) is
  `restrict`, so `0038` must delete in dependency order - deliveries, messages, **`event_fliers` rows** (messages
  restrict-reference them), instances, notices, slots, `notification_plan_revisions`, plans - or it fails on the first
  restriction. The legacy `notification_templates` drop is separate: that table is a leaf and nothing references it. The discards are every locally authored plan row and every
  **`notification_change_notices`** row (officer-authored notices, the most history-shaped rows in the set), plus the
  flier rows those revisions held and the objects behind them. AGENTS §5 forbids a hard delete where history exists; this is a documented
  exception - local authoring for a model that never shipped, not member history - and the round doc records the
  discard.
- **G2 - the wire contract.** Retiring `PUT /v1/events/{id}/notification-plan`,
  `POST /v1/events/{id}/notification-plan/preview` and the three `PUT/GET/DELETE /v1/events/{id}/flier` verbs changes
  landed routes; the plan read's payload loses the per-channel assignments and their provenance; publish loses its
  `If-Match` content token; the template routes and the template flier trio are new. The `openapi.json` snapshot
  changes in all of it.
- **G3 - the flier's public surface.** Unchanged from the source (FR-48): `GET /fliers/{token}` and its headers.
- **G4 - the queue schema.** FR-48 names four gates; the fourth is **spent**: `0031_pgboss_schema` is landed and the
  reshape does not touch it. Recorded rather than silently dropped.

## Out of Scope

- **OS-1:** Delivery, inbox, retry, replay, mute, block, lift, variable, send-window, digest and USSD behaviour -
  unchanged from the source spec, except the digest's "inbox not written" line (FR-R21) and the inbox's no-USSD-body
  case.
- **OS-2:** A per-event override of the template's content, schedule, audience or flier - a later decision; v1 derives
  the plan.
- **OS-3:** Per-member template variants beyond the audience.
- **OS-4:** Per-slot content: every slot of a kind renders that kind's body. Differing text per reminder is a later
  decision.
- **OS-5:** A single "publish to all matching events" action - each event publishes on its own; a bulk action needs
  its own acknowledgement.
- **OS-6:** Push notifications, user-defined variables, a public preferences page - unchanged deferrals.

## Further Notes

- **The source spec's sections that stay:** deliveries, inbox, mutes/blocks/lift, the flier store, variables, send
  policy, digest, USSD and the event lock. This spec replaces the template, scope, audience, schedule and plan
  authoring model.
- **The plan side is landed, the library is not.** `0030_event_notifications` carries the plan tables, the plan-scoped
  `notification_templates` and the plan routes; `src/routes/notification-templates.ts` does not exist. The reshape is
  therefore a change to a landed contract and landed tables, not a greenfield schema.
- **The pending correction is withdrawn, not applied.** The 2026-12-02 template-model round queued FR-54 MUST→MAY,
  FR-13's null-`kind_bodies` resolution, N-12's `default` sentence and the `0035`-`0038` numbers. Q4 retires
  `default`, so the first three are moot; the numbering correction lands here instead.
- **The build plan's numbering and R1/R2 shape are superseded on approval.**
  `documents/rounds/notifications-build-plan.md` still names `0034_notification_replay` for R3b, which now collides
  with the landed `0034_event_period_days`, and describes `0036`/`0037` as an expand-and-contract backfill, which Q11
  drops. R3b renumbers to `0035`/`0036`; the next implementation round re-plans R1/R2 against `0037`/`0038` rather
  than editing the old plan silently.
- **The 16 mocks:** nine voided, seven carried, the editor re-cut, the **create** state new. The sitting is on hold and
  the pending signature request is withdrawn until the re-cut set is ready.
- **The issue tracker:** `to-spec` publishes to the project tracker with `ready-for-agent`. This repo has no tracker
  and AGENTS §13 deliberately does not adopt GitHub issues, so this spec is published to `documents/specs/` instead.

## Change log

- **2026-12-02:** Draft written from the owner's reshape request through the `to-spec` skill.
- **2026-12-02:** Amended after the `grill-flash` audit and the owner's "all as recommended" answer to Q1-Q14: the
  plan side is landed (F1-F3); FR-R5 is MAY and `no_content` has its own FR (F6); content channels versus delivery
  channels are distinguished (F7); scope, window, audience, schedule and content sit on the revision (F8); a
  three-way supersession table replaces the flat supersedes list (F9); the mock disposition and the held sitting are
  recorded (F10); the nav reading is untouched (F11); the name is globally unique (F12).
- **2026-12-02:** Reworked after the in-window `reviewer-pro` review (`mimo-v2.6-pro`). Repaired clause-level:
  content and delivery channels separated throughout; `event_fliers` **re-keyed in place** so
  `notification_messages.flier_id` keeps its shape; the template flier route added and the event flier trio retired;
  the plan read's payload change and publish's `If-Match` retirement named; the three §17 gates restated with the
  destructive drop and the full wire delta; the EC list renumbered to `EC-R1…EC-R10` so it cannot collide with the
  source's EC-1…EC-26; FR-R5/FR-R8, FR-R11's window quantifier ("at least one occurrence date"), FR-R15's recipient counts
  and segment range, AC-R2's `template_empty`, AC-R9's title and the carried refusal codes corrected; AC-40 and AC-75
  moved out of "carry". Three behavioural questions the review raised are recorded as **R1-R3** above and block
  approval until answered.
- **2026-12-02:** The **R1-R5** round (`grill-flash` seat, second round, `grill-me` loaded) settled the three open
  questions and added two the seat surfaced: publish names its template (`422 template_ambiguous` when several match,
  only matching templates offered); a kind with no USSD body writes no inbox message and records `inbox_skipped`;
  zero recipients does not excuse a missing template; a wrong pick is corrected by Cancel → Publish with no fifth verb;
  an archived template is still editable and still re-freezable onto a live plan (`409 no_newer_revision` when already
  latest). FR-R12/16/17/19 restated, FR-R21/FR-R22 added, AC-R4/AC-R6 extended, AC-R12/AC-R13 added.
- **2026-12-02:** Repair pass before the confirmation review, with a change-log line because the reviewed text is the
  landing text. The USSD channel's reporting was split from the delivery channels': a delivery channel with no body is
  `no_template` (FR-R6, the model bullet, EC-R2), while a kind with no `ussd` body writes no inbox message and records
  `inbox_skipped` (FR-R21). FR-R21 now says **delivery** channels. The stale "R1-R3 are the only unsettled rules"
  sentence and the pre-review status line ("awaiting the `0813` review") were replaced. Rejected: a scoped
  confirmation pass, because the first verdict was REWORK and the repairs were not small.
- **2026-12-02:** Second repair pass after the confirmation review returned **REWORK** with five P1s and seven P2s.
  **The identifiers no longer collide**: this spec's own requirements are `FR-R1…FR-R22` and `AC-R1…AC-R13`, mirroring
  `EC-R`, so a bare `FR-n`/`AC-n` is the source's - "FR-14" had meant the Templates landing here and the variable rule
  there, in the same document. The supersession rows were re-audited after R1-R5: N-4, N-6, N-13, FR-4, FR-10 and
  AC-65 move from "carry" to "amended" (the inbox no longer receives every instance; the digest gains a line; the
  pattern-resolution clause dies; "no template required" at zero recipients retires). EC-R3 no longer reinstates the
  retired AC-75 outcome. FR-R16 now refuses a named template that does not select the event
  (`422 no_matching_template`). G1 is rewritten: the drop is **not** one cascade - most of the chain is `restrict`, so
  `0038` deletes in dependency order - and it now names the `notification_change_notices` rows it discards. The data
  section gives `inbox_skipped` and the widened `skip_reason` their homes, drops the non-existent delivery `flier_id`,
  and states what the flier `PUT` writes. The fourth gate (the queue schema) is recorded as spent by the landed
  `0031`. Rejected: leaving the FR/AC numbering as it was, on the theory that a reader would know which was meant.
