# Spec - Verification-code-gated anonymous access to event media and sub-activities

**Status:** **APPROVED 2026-12-25 by the owner** after §2 review **ACCEPT** (`ollama-cloud/mimo-v2.6-pro`) and diff-glance CONFIRMED; frontier settled by owner answers Q1–Q23. **Amended 2026-12-25 (post-approval owner answers)**: `Event access` stays top-level on the anonymous main menu (menu Q1 A/Q2); the top-level `Activities` menu label is renamed `Events` in both anonymous and member menus (menu Q5; internal `activities.*` keys and the verified `1 Activities` sub-activity label stay); the officer code list/panel shows a masked code hint `NN***N` (for example `48***1`, owner 56 A) with the redemptions meaning explained. Amended text received §2 review **ACCEPT** (`ollama-cloud/mistral-large-4`) and was **approved by the owner on 2026-12-25**. This
standalone spec was captured by the `interview` verb with the `to-spec` skill from the owner's brief
of 2026-12-25, then put to the `grill-flash` seat's 23-question frontier
(`documents/rounds/verified-anonymous-access-grill.md`). The owner answered on 2026-12-25: **Q1**
(activities means event-occurrence sub-activities; scope to them; "post" as recommended), **Q4**
(six-digit code instead of eight digits), **Q6** (agreed; a future presentation-canvas / live
text-action streaming platform is backlogged), and **all other questions yes** as recommended. No
implementation, migration, wire change, UI/USSD change, mock or commit is authorised by this amended
text: the amended package (this spec plus the cross-spec amendments listed below) goes through §2
review by a separate reviewer seat and the owner's explicit approval, with the build rounds' §17 hard
gates named by the owner, before any build round starts.

**Source brief (owner, verbatim, 2026-12-25):**

> Add a verification code gated access to event media and activities, as anonymous user will be in
> attendance. Allow officer to indicate which post or media can be allowed verified anonymous access.
> Interview this

**Related:** `member-registrations-event-occurrence-media.md` (occurrence triggers, sub-activities,
draft → Post → withdraw/expire media, `/m/{token}` and the 10-character Crockford base32 shortened
first-party link, member access Q19, USSD Media Q20, authoring Q21, privacy/purge Q25),
`member-registrations-ussd.md` (anonymous menu, sessions, page sizes, budgets, glossary),
`member-registrations-event-audience.md` (audience predicate and A-4 visibility),
`member-registrations-events-offerings.md` (events, occurrences, sub-activities),
`member-registrations-api.md` (wire, schema, error, `no-store` and audit conventions),
`member-registrations-member-record.md` (guardians and purge),
`member-registrations-event-notifications.md` (trigger notices and `{{mediaUrl}}`), and
`documents/rounds/verified-anonymous-access-grill.md` (the answered Q1–Q23 frontier).

## Vocabulary

- **Anonymous caller** — a USSD session whose normalised phone number matches no owned `phone` or
  `whatsapp` contact of an active member (archived/purged members are treated as anonymous for this
  path). An anonymous caller has no member record in the session.
- **Identified member** — a caller identified by an owned contact, or a member reaching the
  member-scoped API; existing audience and A-4 guardian visibility rules govern them.
- **A-4 direct guardian** — the existing direct `guardian` relationship edge that lets a guardian see
  a minor's occurrence media; unchanged by this feature.
- **Non-shared (member-scoped) occurrence** — an occurrence whose `event_occurrences.member_id` is
  set (a personal/member-scoped occurrence); **shared (not member-scoped)** is `member_id` null.
- **Ineligible occurrence** — a non-shared (member-scoped) occurrence, a `member_date` occurrence
  (a `non_attended` event with `occurrence_source = 'member_date'`), a cancelled occurrence, or an
  occurrence of a `draft` or `archived` event. An occurrence whose audience set is restricted
  (ministry, `Presbyters`, age-band or custom) is **not** ineligible: a valid code opens it for
  that one occurrence (Q10).
- **Occurrence sub-activity (the brief's "activities")** — an `occurrence_sub_activities` row owned by
  one `event_occurrences` row: name, required `start_time`, optional `end_time`, status
  `scheduled | cancelled`, venue inherited from the occurrence. Owner answer Q1 (2026-12-25):
  "activities used here refers to event occurrence subactivities. scope to this."
- **Post / media item (the brief's "post or media")** — a published `occurrence_media_items` row:
  an external HTTPS link or an uploaded PDF owned by one occurrence or one of its sub-activities,
  prepared in draft and published by **Post**. Owner answer Q1: agreed with the recommendation that
  "post" is the publish verb on an occurrence media item, with no separate post object.
- **Event access code (user-facing term; brief provenance: "verification code")** — a six-digit
  numeric shared occurrence-scoped code issued by an authenticated officer, stored only as an
  HMAC-SHA-256 hash under `USSD_CODE_PEPPER` with a fixed `event-access:` domain prefix plus the
  masked display hint `code_hint` (`NN***N`, owner 56 A). It is not the existing six-digit
  `attendance_punch`/`registration` one-time code and not the member-contact verification flow (Q4,
  Q23).
- **Menu label `Events` vs verified sub-activities.** The top-level USSD domain labelled `Events`
  (glossary key `menu.activities`; internal state/screen keys `activities.*` stay unchanged) is the
  event/occurrence list in both the anonymous and member menus (owner menu Q5). Inside the verified
  flow, `1 Activities` and `access.activities` remain the occurrence **sub-activity** list (owner Q1).
  Spec references to the "Activities list" mean that top-level event list.
- **Verified anonymous access** — the state an anonymous USSD session holds after a valid event
  access code is accepted, kept in `ussd_sessions.context` only for that session. It proves
  possession of the shared code, not identity, membership or physical attendance.
- **Officer allow flag (`allowVerifiedAnonymous`)** — the explicit per-occurrence-media-item opt-in
  flag, default off, controlled by an authenticated officer in the portal event detail Media tab
  (Q9, Q15, Q18, Q19).
- **Public capability link** — the existing possession-based surfaces: `/m/{token}`, legacy
  `/m/<16-hex>` and the shortened first-party link `<short-host>/<10-char Crockford base32>`. They
  remain unchanged and possession-based (Q11).
- **Verified flow (USSD `access.*` states)** — the anonymous USSD states `access.code`,
  `access.event`, `access.activities` and `access.media`; a host sub-flow, not a new blockable member
  domain (Q2, Q12, Q20).

## Problem Statement

An anonymous attendee at an event is not in the register. Their phone number does not match an owned
member contact, so they cannot use member-scoped media access, and the ordinary anonymous USSD flow
gives them no Media action. Today:

- The anonymous USSD main menu is Register, Offerings, Events, Attendance, Exit (the event list's
  top-level label is `Events`, key `menu.activities`). Anonymous Events is limited to active
  non-cancelled occurrences whose audience set is exactly the seeded `Everyone` audience; restricted
  events (ministry, Presbyters, age band, custom audience) are absent. The anonymous occurrence
  detail carries no Media action and shows no sub-activity schedule.
- An occurrence's media/documents are reachable publicly only by possession of the capability link
  (`/m/{token}` or its first-party short link), which is not tied to attending the event or to an
  officer's decision.
- An officer has no control to say "these published media items (and this occurrence's
  sub-activities) may be reached by anonymous attendees who have the event's access code". There is
  no occurrence-scoped shared code, no officer allow flag and no verified anonymous USSD state for a
  basic-phone attendee.
- A public link shared beyond the venue keeps working for anyone who holds it. The owner chose (Q11)
  to leave those capability routes open by possession and to gate only the anonymous discovery,
  listing and display of the links.

## Solution

Add a **verification-code-gated access path for anonymous attendees** and an **officer control** over
which occurrence media items are available through it:

1. **Officer allow flag (Q9, Q19).** An authenticated officer marks individual published (or draft,
   effective at Post) occurrence media items with `allowVerifiedAnonymous`, default off, in the
   portal event detail Media tab. The flag is audited with actor/time and is preserved by a
   replacement revision.
2. **Occurrence access code (Q3–Q6, Q15).** An authenticated officer issues one active shared
   occurrence-scoped six-digit code from the same Media tab. The plaintext code is shown once with a
   copy affordance and never listed or recoverable again; only its domain-separated HMAC hash is
   stored. Issuing a new code voids the previous active code in the same transaction. The default
   expiry is the occurrence's end in the event timezone; an officer may override it up to seven days
   after the occurrence end, and a code issued after the occurrence end needs a future explicit
   expiry within that cap.
3. **Anonymous USSD entry (Q2, Q12, Q20, Q22, Q23).** The anonymous main menu gains a top-level
   `Event access` entry. The caller enters the six-digit code; on success the session is verified for
   that one occurrence and reaches a read-only occurrence hub with the occurrence context, its
   currently scheduled sub-activities and its currently allowed media items (title, type and the
   shortened first-party link). No browser code-entry page is added.
4. **Boundaries (Q7, Q10, Q11, Q13, Q14).** The code opens only that one occurrence's context,
   scheduled sub-activities and flagged live media, even when its audience is not `Everyone`; the
   anonymous Activities list stays seeded `Everyone` only and member/A-4 visibility is unchanged.
   Every verified read re-checks the code and item/occurrence lifecycle live. The path creates no
   member, registration, attendance, headcount, contribution, visitor or notification row, never
   stores raw phone or member PII, and never sends SMS/WhatsApp/email. Existing `/m` capability routes
   and their limiter are unchanged.

## User Stories

1. As an anonymous attendee at an event, I want to enter the event access code on my phone, so that
   I can reach the occurrence's allowed sub-activities and media without a member account.
2. As an anonymous attendee on a basic phone, I want the code prompt and screens to stay within my
   provider's 182/120 USSD budget and basic GSM 03.38 alphabet, so that I am not excluded by the
   screen.
3. As an anonymous attendee, I want a clear prompt and honest generic errors for a wrong, expired or
   voided code, so that I am not told whether a code exists or which occurrence it belonged to.
4. As an anonymous attendee, I want to see only the sub-activities and media items the officer
   allowed for verified anonymous access, so that member-only or restricted material is not exposed
   to me.
5. As an anonymous attendee, I want to see a media item's title and type and reach its streaming link
   or PDF from a browser, so that I can follow the service or read the brochure.
6. As an anonymous attendee, I want the shortened first-party link, or a truthful "ask the office"
   fallback if it cannot fit, so that I am never told an SMS was sent when it was not.
7. As an anonymous attendee, I want the verified state to last through my current USSD session only,
   so that a dropped call simply asks for the code again on the next call.
8. As an anonymous attendee who is not a member, I want using the code to create no member record,
   registration request, attendance row, headcount or contribution, so that my anonymous visit does
   not silently enrol or count me.
9. As an anonymous attendee using a borrowed or shared phone, I want the path to reveal no member
   identity or member data, so that I do not see or disturb anyone else's record.
10. As an anonymous attendee, I want the existing anonymous menu items (Register, Offerings,
    Events, Attendance, Exit) to keep working, with Exit moving to `6` after the new `Event
access` entry, so that the new path does not take away what I use today.
11. As an anonymous attendee, I want `Event access` at the top level of the anonymous menu, always
    shown, so that I do not have to guess where to enter the code.
12. As an anonymous attendee, I want to see the occurrence's scheduled sub-activities (name and start
    and optional end time) and its allowed media items, so that "activities" and "media" both mean
    what the officer expects.
13. As an anonymous attendee, I want a withdrawn, expired, cancelled, archived or unflagged item, a
    cancelled sub-activity or a voided/expired code to stop being reachable immediately, so that I do
    not act on stale material.
14. As a member or direct guardian, I want member and A-4 direct-guardian visibility to remain
    unchanged, so that the anonymous path does not alter what I see when I am identified.
15. As an officer, I want a per-item `Allow verified anonymous access` flag, default off and clearly
    badged, so that I choose exactly which published media guests may reach.
16. As an officer, I want to mark draft media and have the flag take effect only at Post, and have a
    replacement keep the item, token and flag, so that preparation and revisions are safe.
17. As an officer, I want to issue one occurrence-scoped event access code, see the six-digit plain
    code once, and list its status and redemption aggregate without seeing the plain code or hash
    again, so that a leaked database read cannot hand out working codes.
18. As an officer, I want issuing a new code to confirm that it supersedes the previous active code,
    and to void an active code with an optional reason, with actor/time recorded, so that I can
    revoke a leaked or finished code.
19. As an officer, I want the portal warning to state that allowed links/PDFs remain shareable by
    link and must not contain member personal data, so that the church does not leak PII by accident.
20. As a data-protection reviewer, I want no raw phone, no member PII, no per-attendee redemption
    ledger and no public directory, so that anonymous access cannot become a leak or member-discovery
    path.
21. As a security reviewer, I want six-digit codes rate-limited in Postgres, generic errors, bounded
    lifetime and no per-code global lockout, and the existing `/m` limiter untouched, so that brute
    force is bounded without letting an attacker deny the whole venue.
22. As an auditor, I want flag changes, code issue, supersede and void recorded with actor/time and
    expired/voided code rows retained as history, so that the record answers what happened without
    identifying an anonymous person.
23. As a purged member, I want my erasure to leave church-owned media and anonymous access-code/audit
    rows intact while removing my own data, so that purge stays limited to my record.
24. As an implementer, I want the frontier settled and the amended package approved before code is
    written, with owner-named gates and signed mocks, so that no option is built on a guess.

## Implementation Decisions

### Owner answers (2026-12-25)

| Q   | Owner answer                                                                                                      | Settled result                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | "activities used here refers to event occurrence subactivities. scope to this. agreed with 'post' as recommended" | `activities` = occurrence sub-activities; `post` = published occurrence media item; read-only occurrence context + scheduled sub-activities + flagged media; no new post object, no join-in-service surface in v1                |
| Q2  | yes                                                                                                               | USSD-only entry: top-level anonymous `Event access`; no browser code-entry page; direct to verified result; member menu untouched                                                                                                |
| Q3  | yes                                                                                                               | any authenticated officer; occurrence-scoped; separate per-item flag; one active code per occurrence; new issue supersedes/voids previous active                                                                                 |
| Q4  | **"make code 6-digit"** (delta from 8)                                                                            | **six-digit numeric CSPRNG** code, HMAC-SHA-256 under `USSD_CODE_PEPPER` with `event-access:` domain prefix; shown once; digits-only entry after trimming and ignoring ASCII whitespace/hyphens                                  |
| Q5  | yes                                                                                                               | shared multi-use; no phone/session binding; no redemption cap; aggregate `redemption_count`/`last_redeemed_at` only; repeated frames idempotent                                                                                  |
| Q6  | "agreed" + future presentation-canvas feature backlogged                                                          | active from issuance to expiry; default occurrence end in event timezone; override cap occurrence end + 7 days; future explicit expiry required if issued after occurrence end; live checks                                      |
| Q7  | yes (media grant; scheduled sub-activities added by Q1)                                                           | one occurrence's context + flagged live media (including sub-activity-owned); scheduled sub-activities included per Q1; unflagged absent; no other occurrence or member surface                                                  |
| Q8  | yes                                                                                                               | session-only in `ussd_sessions.context`; new call re-enters; live re-check on every read; no persistent grant/cookie                                                                                                             |
| Q9  | yes                                                                                                               | per-media-item opt-in flag, default off, draft or published editable (draft effective at Post), read-only withdrawn, replacement keeps flag/token, audited, immediate removal                                                    |
| Q10 | yes (option b)                                                                                                    | anonymous Activities list stays `Everyone`-only; valid code opens the one flagged occurrence even if its audience is restricted; A-4/member visibility unchanged; explicit event-audience amendment                              |
| Q11 | yes                                                                                                               | `/m/{token}`, legacy `/m/<16-hex>`, short host unchanged possession-based; code gates discovery/listing/link display only; residual link shareability warning                                                                    |
| Q12 | yes (media screen; sub-activity list added by Q1)                                                                 | read-only USSD occurrence context + media list (title/type/short link), plus the scheduled sub-activity list per Q1; pageSize two at 182, one at Nalo 120; no SMS/authoring/join; no false "Link sent by SMS"; truthful fallback |
| Q13 | yes                                                                                                               | anonymous-session-only; no member/registration/attendance/headcount/contribution/visitor/notification rows; member and A-4 rules unchanged; existing attendance/registration code semantics untouched                            |
| Q14 | yes                                                                                                               | every read re-runs live checks; existing 404/410 semantics; immediate loss on void/expiry/unflag/lifecycle change; replacement keeps flag/token; no cleanup job                                                                  |
| Q15 | yes                                                                                                               | event detail Media tab issue/show-once/list/void; statuses active/expired/voided; plaintext never recoverable; void actor/time/optional reason; issuing confirms superseding; no USSD authoring                                  |
| Q16 | yes                                                                                                               | five attempts per phone hash per 15 minutes in `auth_rate_limits` (new prefix) plus existing USSD frame limits; no per-code lockout; generic errors; `/m` limiter unchanged; verified session survives a later limit hit         |
| Q17 | yes                                                                                                               | hash/audit/aggregate only; no raw phone or per-person ledger; flag/issue/void audited with actor/time; retained history; no cleanup; purge leaves media/code rows; logs scrubbed                                                 |
| Q18 | yes                                                                                                               | new `occurrence_access_codes` table + per-item flag columns/audit events; new migration + Drizzle mirror + both-driver tests; standalone spec with exact cross-spec amendments; no `/m` change                                   |
| Q19 | yes                                                                                                               | per-item control and occurrence code panel in event detail Media tab; explicit warning copy; re-cut/new `v2-events` states signed via protected-writer/§10a; Fluent UI only                                                      |
| Q20 | yes                                                                                                               | minimal anonymous states/keys; 182/120 basic-GSM guard; host sub-flow not a new member block domain; §2 review + owner approval + owner-named gates; two build rounds (engine/API first, portal + USSD + mocks second)           |
| Q21 | yes                                                                                                               | officer generates and announces/display at venue; no SMS/WhatsApp/email delivery to anonymous callers; no attendance/headcount/identity record; code is not proof of attendance                                                  |
| Q22 | yes                                                                                                               | `Event access` always shown; no existence leak; generic invalid/expired errors; honest empty state after a valid code; anonymous Activities and no-directory rule unchanged                                                      |
| Q23 | yes                                                                                                               | user-facing `Event access code` / menu `Event access` / prompt `Enter event code`; "verification code" kept as brief provenance; minimal glossary keys; §2 review of spec package and owner-named gates                          |

### Scope and vocabulary (Q1)

- **Activities = occurrence sub-activities.** V1 covers the occurrence's own `occurrence_sub_activities`
  rows: read-only name, start time, optional end time in the event timezone sorted by
  `start_time, created_at, id`; venue is inherited from the occurrence and is not repeated per row.
  Only `scheduled` sub-activities are shown to a verified caller; a `cancelled` sub-activity is
  absent immediately. Sub-activities carry no separate anonymous media; a verified caller sees the
  occurrence's allowed media list including items owned by any of its sub-activities (Q7).
- **Post/media = published occurrence media items.** "Post" is the publish verb on an existing
  occurrence media item; there is no separate post object, feed or notification post. Only items
  with status `published`, not withdrawn, not past `visibleUntil` and carrying
  `allowVerifiedAnonymous = true` are in the allowed media list, including sub-activity-owned items.
- **No join-in-service surface in v1.** No live join action, streaming platform, video/audio host,
  chat, control room or presentation canvas is added; the owner's future presentation-canvas / live
  text-action streaming platform is recorded in `documents/backlog.md` (Q6 answer).

### Entry, channel and USSD flow (Q2, Q12, Q20, Q22, Q23)

- **Anonymous main menu.** `Event access` stays one top-level anonymous entry (`menu.event_access`,
  full/short `Event access`) after Attendance and before Exit: `1 Register`, `2 Offerings`,
  `3 Events`, `4 Attendance`, `5 Event access`, `6 Exit` (owner menu Q1 A/Q2; the top-level
  `Activities` label is renamed `Events` per menu Q5). The member menu keeps its shape with the same
  top-level label `Events` and has no `Event access` entry. There is no public browser code-entry
  page and no second entry inside the anonymous occurrence detail. `9 Back` on `access.code` and
  `access.event` returns to the anonymous main menu; `00 Main` returns to main everywhere.
- **State set.** Add four USSD states `access.code`, `access.event`, `access.activities` and
  `access.media`; they are a host sub-flow (`domainForState`/`screenForState` return null) and do not
  add a new blockable member domain or admin block UI (Q20). The anonymous `Event access` entry is
  always shown (Q22); no global existence lookup is done.
- **`access.code` prompt.** Entering `5 Event access` opens `access.code`. When the session is
  already verified for a live code, the entry opens `access.event` directly after the live re-check;
  otherwise it shows `Event access` and the prompt `Enter event code` (`prompt.event_code`). Input is
  trimmed, ASCII whitespace (including spaces) and hyphens are ignored, and the remainder must be
  exactly six ASCII digits; any other input is an invalid attempt. `9 Back` returns to the main menu
  and `00 Main` returns to main. A new call or expired session requires re-entry (Q8).
- **Redemption outcomes.** A valid live code for an eligible occurrence verifies the session for
  that occurrence, increments the code's aggregate `redemption_count` and sets `last_redeemed_at`
  once for the verification (repeated frames for the same successful verification are idempotent),
  stores the verified code/occurrence ids in `ussd_sessions.context`, and opens `access.event`. An
  unknown, expired, voided, superseded or occurrence-ineligible code all answer the same generic
  `error.code_invalid` (`Invalid code`) on `access.code`, revealing nothing about existence or which
  occurrence exists. Each redemption attempt consumes one attempt in the Q16 fixed window; over the
  limit answers `error.too_many_tries` (`Too many attempts`) without checking the code. There is no
  per-code global lockout.
- **`access.event` verified occurrence hub.** Read-only screen headed `Event access` with the
  occurrence context: event name (24-character dynamic width), date/time line in the event timezone,
  and venue when the budget permits (the Nalo-120 cut drops the venue line). Actions are fixed-key:
  `1 Activities` (`access.activities`) only when the occurrence has at least one currently scheduled
  sub-activity, and `2 Media` (`activities.media`) only when the occurrence has at least one
  currently allowed live media item. With neither, the screen shows the honest empty copy
  `access.empty` (`No media or activities` / `No items`) and no action. Navigation: `9 Back` to the
  anonymous main menu and `00 Main`. `access.event` does not display an occurrence detail Media
  action or any member/attendance/giving/reminder/notification action.
- **`access.activities` list.** Head `Activities` (`access.activities`) with the occurrence event name
  and date/time; rows are the occurrence's currently scheduled sub-activities, each showing its name
  (truncated to the 24-character event-name width with `...`) and its start time, plus optional end
  time, in the event timezone (for example `HH:MM` or `HH:MM-HH:MM`). It is read-only, paged with the
  adapter's existing `media` pageSize (two rows at 182, one at Nalo 120; `0 More` when more remain),
  `9 Back` to `access.event`, `00 Main`. Cancelled sub-activities are absent. No new `pageSize` key is
  added.
- **`access.media` list.** Mirror the existing `activities.media` layout: head `Media`
  (`activities.media`) with the event name, date/time line and venue at 182 (venue dropped at 120);
  each item shows its title, type (`activities.media_pdf` `PDF` or `activities.media_link` `Link`)
  and shortened first-party link `<short-host>/<10-character Crockford base32>` without the scheme
  (never cut mid-link). It is read-only, paged with the existing `media` pageSize (two items at 182,
  one item at Nalo 120; `0 More` when more remain), `9 Back` to `access.event`, `00 Main`. No
  authoring, attendance, offerings, reminders, notifications or join action exists.
- **Truthful fallback (Q12).** Anonymous callers receive no SMS, so `activities.media_link_sms`
  (`Link sent by SMS` / `Link by SMS`) is never shown on the verified path. If after title shrinkage
  a shortened link still cannot fit the budget, that item shows the new truthful key
  `access.link_fallback` (`Ask the office for the link` / `Ask office`) instead; a URL is never
  truncated. The existing SMS fallback remains only for member screens where SMS delivery is real.
- **Verified state loss (Q8, Q14).** On every `access.event`, `access.activities` and `access.media`
  render and list read, the server re-runs the live eligibility checks below. If the code is now
  expired, voided or superseded or the occurrence has become ineligible — non-shared
  (member-scoped), `member_date`, cancelled, or a draft/archived event — the verified context is
  cleared and the
  caller returns to `access.code` with the generic `error.code_invalid`, without naming removed
  items. Removing one item or flag simply
  removes it from the list at the next read; if no sub-activities or media remain, `access.event`
  shows `access.empty`.
- **Anonymous Activities unchanged (Q10, Q22).** The ordinary anonymous Activities list still shows
  only active non-cancelled occurrences whose audience set is exactly seeded `Everyone`, without
  audience rule evaluation; its detail shows event, date/time and venue and gains no Media action,
  sub-activity schedule or code entry. No public directory is added.

### Access code format, lifetime, redemption and abuse controls (Q3–Q6, Q16, Q17, Q21)

- **Issuer, scope and cardinality (Q3).** Any authenticated officer (V2 has no per-officer
  authorization; the UI must not imply one) may issue, list and void an event access code for one
  occurrence from the portal event detail Media tab. A code is occurrence-scoped, never item-,
  series- or church-wide. At most one active (unvoided and unexpired) code exists per occurrence at
  a time. Issuing a new code in the issue transaction voids every currently active code for that
  occurrence with `voided_by`, `voided_at` and `void_reason = 'superseded'`, appends the supersede
  audit events and inserts the new code; previous rows remain in history. A code is never hard
  deleted.
- **Format and storage (Q4; owner delta: six-digit; 2026-12-25 masked-hint amendment owner 56 A).**
  The plaintext code is exactly six ASCII digits from a CSPRNG (`000000`–`999999`, about 19.93 bits),
  leading zeros significant, generated with rejection-free cryptographic random range; minting retries
  if the deterministic hash already exists in `occurrence_access_codes.code_hash` (unique). Only
  `HMAC-SHA-256(key = USSD_CODE_PEPPER, message = 'event-access:' || sixDigits)` in lowercase hex is
  stored together with the masked display hint `code_hint` — the first two digits, three `*` mask
  characters and the last digit (`48***1`, matching `^[0-9]{2}\*{3}[0-9]$`) — which is shown only to
  authenticated officers in the code list/active panel; no new config secret is introduced. The full
  plaintext is shown only once at issue and never stored, logged, listed or recoverable; only the
  masked hint is listed. Pre-existing rows with no hint (migration `0052` is nullable) show the full
  mask `******`; new issuance always stores the hint. Input normalisation trims the value, removes
  ASCII whitespace (including spaces) and hyphens, and requires exactly six digits; other characters
  are rejected as invalid. The existing `USSD_CODE_PEPPER` domain separation keeps this hash distinct
  from attendance/registration code hashes. The lower entropy is accepted by the owner (Q4) on top of
  the attempt limit, expiry/void and shared-code design; the masked hint reveals 3 of 6 digits to
  authenticated officers only (online guessing without the hint is unchanged; offline brute force
  if both hash and pepper leaked would be reduced to 10^3 candidates), accepted by the owner with the
  security review gate; the spec records the residual risk rather than claiming the six-digit space
  is strong alone.
- **Shared multi-use (Q5).** The code is shared, not bound to a phone hash or USSD session and has no
  redemption cap; the same phone may redeem it more than once. The code row stores only aggregate
  `redemption_count` and `last_redeemed_at`, incremented/set once per successful session
  verification; repeated frames for the same verification are idempotent; there is no per-attendee
  redemption ledger and no per-phone record on the code row.
- **Validity window and expiry (Q6).** A code is active only from `issued_at` (server time, never
  back-dated) until `expires_at`, and only while `voided_at` is null. Default `expires_at` is the
  occurrence's effective end instant in the event's timezone (`events.timezone`): the occurrence date
  plus the occurrence's `end_time`, else the event's `end_time`, else the end of the occurrence date
  (23:59:59.999 local time). An officer may pass an explicit `expiresAt` override, which must be a
  future instant no later than the occurrence end + 7 days (or, when the occurrence has no end, the
  end of the occurrence date + 7 days). When issuing after the occurrence has ended, an explicit
  future `expiresAt` within that cap is required (for late recordings/brochures); if no future
  instant within the cap remains, issuance is refused. Expiry is evaluated at every redeem and every
  verified read. Expired rows remain in history with derived status `expired`.
- **Statuses (Q15).** Derived status is `voided` when `voided_at` is set, else `expired` when
  `expires_at <= now`, else `active`. There is no `used` status (the code is shared multi-use).
- **Rate limiting and errors (Q16).** Each redemption attempt consumes one slot in the existing
  Postgres `auth_rate_limits` fixed-window pattern under a new key prefix
  `event-access:<phoneHash>` (5 attempts per phone hash per 15 minutes), where `<phoneHash>` is the
  existing USSD session phone hash — HMAC-SHA-256 of the normalised phone under `USSD_PHONE_PEPPER`
  (the same hash stored on `ussd_sessions`); over the limit answers
  `error.too_many_tries` (`Too many attempts`) without revealing whether a code exists. The existing
  USSD pipeline per-phone and per-IP frame limits continue unchanged. There is no per-code or global
  lockout (an attacker could otherwise deny the whole venue). All code failures use the generic
  `error.code_invalid`; errors are `no-store`; no error or log echoes the plaintext code, raw phone,
  token or member data. The existing `/m` and short-host 60/min/IP limiter and all routes are
  unchanged. A later attempt-limit hit blocks new redemption attempts but does not prematurely end an
  already-verified session, which still live-checks the code on every read.
- **No delivery, no attendance semantics (Q21).** The officer generates the code in the portal and
  announces/displays it at the venue (screen, projector, notice or verbally). No SMS, WhatsApp or
  email delivery is sent to anonymous callers and no new provider/data processor is added. The code
  proves possession of the venue code only, not identity or physical presence; using it creates no
  attendance, headcount, geo, session or visitor record, and issuing it does not mark the occurrence
  opened, require a live window or tie to an attendance session (only Q6's active occurrence/expiry
  rules apply).

### Grant, visibility and lifecycle boundaries (Q7, Q10, Q11, Q13, Q14)

- **Eligibility.** A verified read is eligible only when: the occurrence is not an **ineligible
  occurrence** (that is, it is shared (not member-scoped), not a `member_date` occurrence, not
  cancelled, and its event is `active`, not `draft` or `archived`; an audience-restricted occurrence
  is eligible under Q10); the code row exists, belongs to that occurrence, is not voided and
  `expires_at > now`; and the caller's USSD session is anonymous. Ineligible occurrences are never
  reachable through `Event access`. Issuance and the flag PATCH both refuse a non-shared
  (member-scoped) or `member_date` occurrence with `422 occurrence_not_eligible`; the
  draft/archived/cancelled per-route rules are stated under Bearer API routes below.
- **What a valid code grants (Q7).** Read-only access to that one occurrence's context (event name,
  date/time, venue), its currently scheduled non-cancelled sub-activities, and all currently
  published, non-expired, non-withdrawn media items on that occurrence (or owned by any of its
  sub-activities) whose `allowVerifiedAnonymous` flag is true. Unflagged items are absent, never
  shown as locked. The code grants no other occurrence of the same event, no event's full Activities
  list, no member-scoped API route, no attendance/offerings/reminders/notifications, no authoring and
  no member PII.
- **Restricted occurrence override (Q10, owner answer option b).** The ordinary anonymous Activities
  list stays seeded `Everyone` only. A valid code explicitly opens the occurrence context,
  scheduled sub-activities and flagged media for that one occurrence even when its audience set is
  not `Everyone` (for example a ministry, Presbyters, age-band or custom audience), because the
  officer opted in with the flag and issued the code. This is an authorization by the officer flag
  plus the shared code, not a change to audience evaluation; it amends A-4 of
  `member-registrations-event-audience.md` explicitly. Ineligible occurrences — non-shared
  (member-scoped), `member_date`, cancelled, draft/archived events — member routes and A-4
  direct-guardian visibility stay unchanged. The shared code's
  blast radius is limited to the one occurrence's officer-flagged context/media; a forwarded code can
  open only that same flagged content until expiry/void.
- **Public capability routes unchanged (Q11).** `/m/{token}`, legacy `/m/<16-hex>` and the short
  host stay live, possession-based and permanent, with their existing headers, statuses, 60/min/IP
  Postgres limiter and OpenAPI contract unchanged. The code gates only verified anonymous
  discovery/listing and display of the shortened link; anyone given the link can open it without a
  code. Portal warning copy states that allowed links/PDFs remain shareable by link and must not
  contain member personal data. Gating link bytes/redirect is a separate future amendment needing
  wire/auth/security gates and is not in v1.
- **Anonymous-only and no side effects (Q13).** The verified flow is eligible only in an anonymous
  USSD session; an identified member or A-4 direct guardian keeps the existing member/guardian path
  and cannot use `Event access` to bypass audience rules. Redemption and verified reads create no
  member, registration request, attendance row, headcount, contribution, visitor identity or
  notification and store no raw phone or member PII; existing six-digit attendance/registration code
  semantics stay untouched. A caller identified in another session uses the normal member path.
- **Live checks and lifecycle (Q14).** Every verified list/read re-runs: occurrence not ineligible
  (shared (not member-scoped), not `member_date`, not cancelled, event `active`); sub-activity still
  `scheduled`; media item `published`, not withdrawn and within `visibleUntil`;
  `allowVerifiedAnonymous = true`; code unvoided and not expired. Withdrawn,
  expired, cancelled or archived media follow the existing public 404/410 resolver rules and
  disappear from the verified list. If the code is voided/expired/superseded or the occurrence
  becomes ineligible while a session is verified, the next read loses access immediately, clears the
  verified context and returns generic `error.code_invalid` without naming removed items. Unflagging
  or removing one item removes only that item at the next read (and an empty result shows
  `access.empty`). Replacement keeps the stable item, token and `allowVerifiedAnonymous` flag;
  cancelling a sub-activity removes it from `access.activities` immediately while flagged media
  remains listed if the item itself is still live. No new cleanup job exists.

### Officer authoring: flag and code management (Q9, Q15, Q19)

- **Per-item allow flag.** `occurrence_media_items.allow_verified_anonymous` is boolean, default
  false; `allow_verified_anonymous_by` and `allow_verified_anonymous_at` hold the last change actor
  and time (null before any change). The flag is editable on draft items (effective only once the
  item is posted and live) and on published items, read-only for withdrawn items, cancelled
  occurrences and archived events. A draft event may prepare the flag; exposure still requires an
  active event, posted/live item and active code. Replacement of a media item keeps the flag, actor
  fields and stable token. Copying to future occurrences creates separate new rows that start with
  the flag off (default safe; only the source item keeps its flag). Every flag change appends an
  actor/time audit event (see Q17/Q18). Unflagging, withdrawing, expiry, cancellation, archive or
  code void/expiry removes access at the next verified read. There is no occurrence-level or
  sub-activity-level toggle in v1; fliers, offerings and notification posts are out of scope.
  Reconciliation note: Q19's phrase "disabled/read-only for ended/cancelled/archived rows" is read
  with Q9 and Q6/Q8: a merely ended occurrence on an active non-cancelled event stays authorable
  (late Post and late code issuance are explicitly allowed), while archived events, cancelled
  occurrences and withdrawn items are read-only.
- **Portal surface (Q19).** The event detail Media tab (existing `OccurrenceMediaPanel` and
  occurrence selection) gains:
  1. a per-item Fluent `Checkbox`/`Switch` labelled `Allow verified anonymous access` (default
     off), a clear `Badge` on allowed items, disabled/read-only for withdrawn/cancelled/archived
     rows, and a warning line/MessageBar stating that allowed links/PDFs remain shareable by link
     and must not contain member personal data;
  2. an occurrence-level `Event access code` panel with an `Issue code` action (optional expiry
     override showing the occurrence-end default and the 7-day cap), a show-once `Dialog` with the
     six-digit plain code and a Copy button (full plain code never shown again or listed), a code
     table showing a masked **Event code** hint (`48***1`; pre-existing rows `******`), status
     (`Active`/`Expired`/`Voided`), issued by/at, expiry, redemption count, last redeemed and a
     `Void` action (optional reason, actor/time recorded), and supersede confirmation when an active
     code already exists. The active code panel also shows the masked hint (`Code 48***1`). The
     redemption copy explains the aggregate: for example `37 redemptions — successful code entries;
a person entering the code again in a new session counts again (not unique people)`. Any
     authenticated officer may use it; the UI never implies per-officer authorization. All controls
     compose Fluent UI v9 primitives (no bespoke menus/dialogs/tables, no raw controls). No
     authoring exists in USSD.
- **Mocks (Q19, Q20; 2026-12-25 feedback).** Portal `v2-events` states are re-cut/new as needed:
  media row actions live in a per-row overflow/kebab menu (not inline row links or inline checkbox),
  the `Verified access` column is a read-only `Allowed`/`Off`/`read-only` badge, the per-item
  `Allow verified anonymous access` Fluent checkbox lives in the Add/Edit media dialogs, the code
  list/panel shows the masked hint `48***1` (`******` for pre-existing rows) and the redemptions
  explanation, and show-once remains full plaintext `55`. USSD states are re-cut/new (`01-anonymous-main`
  with `1 Register / 2 Offerings / 3 Events / 4 Attendance / 5 Event access / 6 Exit` and any
  member-main or Activities-labelled state recut to `Events`; `access.code`, `access.event`,
  `access.activities`, `access.media` at 182 and Nalo 120, and an empty state). All go through
  mock-build, owner signature, protected-writer catalogue update and §10a review before the UI/USSD
  build round dispatches. Exact state filenames/hashes are fixed in the mock round.

### Data model, API and wire contract (Q18)

- **New migrations** with Drizzle schema mirror, drift check and repository tests on both PGlite and
  pg:
  - **`0051_verified_anonymous_access` (merged Round A):** `occurrence_access_codes`:
    `id uuid pk default gen_random_uuid()`, `occurrence_id uuid not null references
event_occurrences(id) on delete restrict`, `code_hash text not null unique` (`^[a-f0-9]{64}$`),
    `issued_by text not null`, `issued_at timestamptz not null default now()`, `expires_at timestamptz
not null`, `voided_at timestamptz`, `voided_by text`, `void_reason text`, `redemption_count
integer not null default 0 check (redemption_count >= 0)`, `last_redeemed_at timestamptz`,
    constraint `expires_at > issued_at`, void-pair check (`(voided_at is null) = (voided_by is null)`;
    `void_reason` non-null only when voided), and no raw phone, phone hash, member id or member PII
    columns. Index `(occurrence_id, issued_at desc, id)`. At most one active code per occurrence is
    enforced transactionally by the issue operation (lock the occurrence/active rows, void active
    rows, insert new). Expired rows are derived, never deleted; the `on delete restrict` foreign key
    keeps access-code history append-only, so an occurrence with access-code history cannot be
    hard-deleted.
  - **`0052_occurrence_access_code_hint` (masked-hint follow-up, owner 56 A):** adds nullable
    `code_hint text` to `occurrence_access_codes` (check `code_hint is null or code_hint ~
'^[0-9]{2}\*{3}[0-9]$'`); new issuance writes the masked `NN***N` hint derived from the plaintext
    at issue before discarding it; pre-existing rows stay null and display `******`; no full
    plaintext is stored, backfilled or recoverable. The 0051 table/checks are otherwise unchanged.
  - `occurrence_media_items` gains `allow_verified_anonymous boolean not null default false`,
    `allow_verified_anonymous_by text`, `allow_verified_anonymous_at timestamptz` (not on revisions)
    plus shape check that actor/time are set together with the flag change; existing items default
    off (no backfill exposure).
  - `occurrence_access_events` append-only audit: `id uuid pk`, `occurrence_id uuid not null`,
    `media_item_id uuid nullable`, `access_code_id uuid nullable`, `action text` checked in
    `media_flag_set | media_flag_cleared | code_issued | code_voided | code_superseded`, `actor text
not null`, `at timestamptz not null default now()`, `reason text nullable`; indexed by
    occurrence/at. No member/phone data.
  - No change to occurrence media tokens, revisions, alias tables, `/m` routes or the short-host
    resolver.
- **Bearer API routes (wire-contract gate):** every access-code route first resolves the occurrence
  by `(eventId, occurrenceId)`: unknown or mismatched ids answer `404 not_found`; an ineligible
  occurrence that is non-shared (member-scoped) or `member_date` answers `422 occurrence_not_eligible`
  on every access-code route and on the media flag PATCH. Archived event and cancelled occurrence
  answer `409 event_archived` / `409 occurrence_cancelled` on writes (PATCH and issue) while their
  access-code history stays readable on the list; a draft event answers `409 event_not_active` on
  issue and its access-code list is empty/readable while flag PATCH is allowed for draft media.
  - `PATCH /v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}` gains optional
    `allowVerifiedAnonymous: boolean` in `occurrenceMediaPatchSchema`; response item gains
    `allowVerifiedAnonymous: boolean` (same item shape everywhere, including list/create/replace/
    post/withdraw). Withdrawn item answers existing `409 media_withdrawn`; archived/cancelled answer
    existing `409 event_archived` / `409 occurrence_cancelled`; non-shared (member-scoped) or
    `member_date` occurrence answers `422 occurrence_not_eligible`; `X-Actor-Id` required; every
    change appends an audit event.
  - `GET /v1/events/{eventId}/occurrences/{occurrenceId}/access-codes` — bearer read, `no-store`,
    newest first `{ items: AccessCode[] }` with `{ id, occurrenceId, status, issuedBy, issuedAt,
expiresAt, voidedAt, voidedBy, voidReason, redemptionCount, lastRedeemedAt, codeHint }` where
    `codeHint` is the masked `NN***N` string (or null for pre-existing rows, displayed `******`);
    never returns the full plaintext code or hash; unknown/mismatched occurrence `404 not_found`;
    non-shared (member-scoped) or `member_date` occurrence `422 occurrence_not_eligible`;
    draft/active/archived/cancelled occurrences return their readable code history.
  - `POST /v1/events/{eventId}/occurrences/{occurrenceId}/access-codes` — bearer write, body
    `{ expiresAt?: ISO-8601 instant with offset }`; `X-Actor-Id` required; returns `201` with
    `{ code: "NNNNNN", item: AccessCode }` (`no-store`), full plaintext only in this response while
    `item.codeHint` carries the masked hint; occurrence must be shared (not member-scoped),
    non-member-date, non-cancelled and belong to an active event
    (`409 event_archived`, `409 occurrence_cancelled`, `409 event_not_active`,
    `422 occurrence_not_eligible`); expiry must be future and no later than occurrence end + 7 days
    (`422 validation_error`), explicit expiry required after occurrence end; active code on the
    occurrence is superseded atomically with `void_reason = 'superseded'`; plaintext code never
    logged.
  - `POST /v1/events/{eventId}/occurrences/{occurrenceId}/access-codes/{codeId}/void` — bearer
    write, body `{ reason?: string (1–500 trimmed) }`; `X-Actor-Id` required; sets `voided_at`,
    `voided_by`, `void_reason`, appends `code_voided`; returns the `AccessCode`; allowed on any
    existing code even when its occurrence is archived/cancelled (safe revocation); a code that is
    already voided or expired answers `409 code_not_active`; unknown/wrong-occurrence code
    `404 not_found`.
  - OpenAPI snapshot/descriptions regenerated for these routes and the extended media item/patch
    schema; `/m/{token}`, legacy `/m/<16-hex>` and short-host descriptions unchanged.
  - Error codes: existing `validation_error`, `not_found`, `event_archived`, `occurrence_cancelled`,
    `event_not_active`, `occurrence_not_eligible`, `media_withdrawn`; new stable `409`
    `code_not_active` (void of an expired or already-voided access code). USSD redemption failures
    keep the existing problem code mapping `code_invalid`/`too_many_tries` at the internal seam.
- **No public HTTP read route** for verified anonymous access in v1; the only anonymous surface is
  the USSD session. The existing member-scoped media API and `/m` routes are unchanged.

### Privacy, audit, retention and purge (Q17)

- Code rows store only the hash, the masked display hint `code_hint` (`NN***N`; nullable legacy
  rows), occurrence id, issuer/time, expiry, void fields (actor/time/optional reason) and aggregate
  redemption count/last timestamp. No full plaintext code, raw phone, member name/number, phone hash
  on the code row, or per-attendee redemption ledger exists; rate-limit counters live only in
  `auth_rate_limits` under the `event-access:<phoneHash>` key (the USSD session phone hash from
  `USSD_PHONE_PEPPER`). The masked hint is returned only to authenticated officers and reveals
  3 of 6 digits; the full code remains shown once at issue only and is never recoverable.
- Flag changes, code issue, supersede and void append actor/time audit rows in
  `occurrence_access_events`; code rows themselves retain issue/void history. Logs never contain
  the plaintext code, raw phone, capability token or member PII; API responses never expose the
  hash. Expired/voided code rows and audit rows remain as history with no automatic cleanup job in
  v1.
- Member purge leaves church-owned occurrence media, occurrence access codes and access audit rows
  intact while still erasing the member's own PII (occurrence-media Q25 / member-record rules);
  officer actor identifiers on audit rows remain audit history. No member, registration, attendance,
  headcount, contribution or notification row is created by redemption or verified reads.

## Testing Decisions

- **Test external behaviour only.** Tests assert API/USSD responses, persisted rows, status codes,
  headers, audit rows and computed visibility, not internal helper functions or SQL fragments.
- **USSD session seam.** Drive `POST /ussd/session` (and the Nalo wire path where budget matters)
  through the anonymous main menu: assert `1 Register`/`2 Offerings`/`3 Events`/`4 Attendance`/
  `5 Event access`/`6 Exit`, the member menu's `Events` label and no member `Event access` entry,
  prompt `Enter event code`,
  six-digit normalisation (ASCII whitespace/hyphens ignored, leading zeros, non-digits refused),
  generic invalid for unknown/expired/voided/superseded/occurrence-ineligible codes,
  five-attempts/15-minutes `Too many attempts` in `auth_rate_limits` keyed
  `event-access:<USSD phone hash>`, repeated-frame idempotency of `redemption_count`/
  `last_redeemed_at`, session-context-only verified state (new call re-prompts), `Event access`
  re-entry while verified, live loss on void/expiry/unflag/unpublish/withdraw/cancel/archive and
  generic copy without removed item names. Assert the verified hub/activities/media screens at 182
  and Nalo 120: basic GSM 03.38, glossary completeness, `1 Activities`/`2 Media` only when present,
  truthful `access.link_fallback` and never `activities.media_link_sms` on the anonymous path,
  scheduled sub-activities only, media title/type/short link, pageSize two/one, `0 More`, `9 Back`/
  `00 Main`, and no authoring/attendance/offering/reminder/notification/join keys. Assert the
  anonymous Activities list/detail still shows seeded `Everyone` only and no Media/sub-activity/
  code entry; assert an identified member session has no `Event access` entry and cannot reach the
  access states.
- **Bearer API/portal seam.** Route tests for the extended media PATCH flag (requires `X-Actor-Id`,
  audited, default off, draft effective at Post, replacement keeps flag, read-only withdrawn/
  cancelled/archived), issue/list/void routes (full plaintext shown once and never listed/logged;
  hash + masked `codeHint` `NN***N` in DB/list, pre-existing null fallback `******`; redemptions
  meaning copy; supersede audit/void reason, statuses active/expired/voided, void conflict
  `code_not_active`, unknown/mismatched occurrence `404 not_found`, non-shared (member-scoped) and
  member-date occurrence `422 occurrence_not_eligible` on every access-code route and the flag
  PATCH, draft/archived/cancelled
  issuance refusals `409 event_not_active`/`event_archived`/`occurrence_cancelled`, list history
  readable on draft/active/archived/cancelled, expiry default/override/cap/timezone boundaries on
  both drivers, list `no-store`), and OpenAPI snapshot coverage. Assert no per-officer authorization
  is implied; any authenticated officer can write.
- **Database seam on both drivers.** Migration/repository tests on PGlite and pg assert persisted
  rows, unique hash/code mint retry, the `0052` nullable `code_hint` (`NN***N` for new codes,
  null pre-existing/`******` display), transactionally single active code per occurrence, aggregate
  redemption increment, append-only access audit rows, schema-drift equality with the Drizzle mirror,
  and no member/phone columns on code rows.
- **Visibility/privacy seam.** Assert a valid code opens a restricted-audience occurrence's flagged
  context/media/scheduled sub-activities while the anonymous Activities list remains
  `Everyone`-only and member/A-4 direct-guardian visibility is unchanged; assert ineligible
  occurrences — non-shared (member-scoped), `member_date`, cancelled, draft/archived events — are
  excluded; assert no member/registration/attendance/headcount/contribution/notification row is
  created by redemption/read; assert no raw phone/member PII/plaintext code/token in responses or
  logs; assert member purge leaves church-owned media/code/audit rows intact.
- **Public media regression.** Assert `/m/{token}`, legacy `/m/<16-hex>` and short-host routes,
  headers (`nosniff`, disposition, `no-store`), statuses (`302`/`200`/`404`/`410`), 60/min/IP `429
rate_limited` no-store and OpenAPI descriptions are unchanged; the code is not consulted for those
  routes (Q11).
- **Mocks and protected docs.** Portal and USSD mock states are cut/re-cut, owner-signed and
  catalogued through protected-writer and §10a review before the UI/USSD worker dispatches; DOM/e2e
  tests cover the flag control, badge, warning copy, show-once code dialog, list/void and the
  anonymous USSD flow; baselines recapture only where the live surface has one.
- **No zero-test pass.** Every new screen/code path runs in the normal suite and CI's full `verify`
  profile; a command that runs zero tests is a failure.

## Cross-spec amendments (applied in this package)

The standalone spec is the source of truth for this feature; the following exact amendments are
applied to the owning specs in the same spec package and reviewed together under §2:

1. **`member-registrations-event-occurrence-media.md`** — status header amended; occurrence-media
   Q17 (storage and serving) with this spec's Q11: public capability routes/headers/limiter stay
   unchanged and possession-based, code gates only verified anonymous discovery/listing; Q19:
   ordinary anonymous USSD callers still get no media list/read,
   with the verification-code-gated path owned here and member/A-4 visibility unchanged; Q20:
   ordinary anonymous Activities detail still gets no Media action; Q21: per-item
   `allowVerifiedAnonymous` flag and occurrence access-code panel live in the event detail Media
   tab; Q25: access codes/audit rows are church-owned and survive member purge; Q26: this feature
   has its own two build rounds/gates; Out of Scope: no public directory or anonymous listing except
   this officer-flagged, code-gated path; Testing Decisions: assert `/m` regressions and cross-ref
   this spec.
2. **`member-registrations-ussd.md`** — status header amended; menu tree anonymous main is
   `1 Register / 2 Offerings / 3 Events / 4 Attendance / 5 Event access / 6 Exit` (top-level label
   `Activities` renamed `Events` in both anonymous and member menus; internal `activities.*` keys and
   verified `1 Activities` sub-activity label unchanged) and adds the host-sub-flow states
   `access.code`/`access.event`/`access.activities`/`access.media`; Display glossary sets
   `menu.activities` value to `Events` and adds `menu.event_access`, `prompt.event_code`,
   `access.activities` (sub-activity label `Activities`), `access.empty`, `access.link_fallback`
   (reusing `activities.media`, `activities.media_pdf`,
   `activities.media_link`, `error.code_invalid`, `error.too_many_tries`, `error.session_expired`);
   occurrence-media section notes ordinary anonymous no Media action and points to this spec;
   Testing Decisions/guard covers the new states and `Events` label at 182/120 and basic GSM; no new
   `pageSize` key (verified lists reuse `media`).
3. **`member-registrations-event-audience.md`** — status header amended; A-4 adds the verified
   anonymous access exception (anonymous Activities list stays seeded `Everyone`; a valid occurrence
   access code opens only that one occurrence's context/scheduled sub-activities/flagged media even
   when audience is restricted; ineligible occurrences — non-shared (member-scoped), `member_date`,
   cancelled, draft or archived events — excluded; member and A-4 direct-guardian visibility
   unchanged); Testing Decisions cross-ref.
4. **`member-registrations-api.md`** — status/change log entry and API Contracts subsection for
   the flag-patch extension and access-code issue/list/void routes, error `code_not_active`,
   `X-Actor-Id`, `no-store`, plaintext-once semantics, the `codeHint` masked-hint field (`NN***N` or
   null legacy; migration `0052`), OpenAPI snapshot note and no `/m` wire change.
5. **`documents/backlog.md`** — the owner's future presentation-canvas / live text-action streaming
   platform is backlogged (Q6 answer).
6. **`member-registrations-member-notifications.md`** — admin USSD feature-block domain list says
   the `Activities` domain renders `Events` (keys stay `activities.*`; USSD menu-label amendment).

## Build sequence and gates (Q20, Q23)

Build sequence after §2 review and explicit owner approval of this amended package (the original
two-round plan, with the owner 56 A masked-hint follow-up before Round B):

1. **Round A — migration and engine/API (merged `bdeefe47`).** Migration `0051`, Drizzle mirror,
   `occurrence_access_codes` / flag columns / `occurrence_access_events`, repositories/services,
   HMAC/format/normalisation, issue/list/void routes and media flag PATCH, supersede transaction,
   redemption and live eligibility checks, Postgres rate limiter, OpenAPI snapshot, both-driver tests,
   no UI/USSD yet.
2. **Round A2 — masked code hint (owner 56 A; before Round B).** Migration
   `0052_occurrence_access_code_hint` adds nullable `code_hint`; issue stores `NN***N`; list/void/issue
   item responses gain `codeHint`; Drizzle mirror/drift, OpenAPI, both-driver and API tests; no full
   plaintext ever stored; pre-existing rows null/`******`. Small backend-only round.
3. **Mock round before round B.** Cut/re-cut portal and USSD states (including `54`/`56` with the
   masked hint `48***1` and redemptions meaning, and `01`/member menu label `Events`), owner signs,
   protected-writer updates `documents/mock-claims/` and §10a review accepts the catalogues.
4. **Round B — portal UI and USSD.** Per-item flag control/badge/warning and occurrence code
   panel/dialogs (with masked hint and redemptions copy) in the event detail Media tab, USSD
   `Event access` host sub-flow, `Events` menu label and glossary/budget guard, DOM/e2e tests,
   baselines where applicable.

**Owner-named §17 hard gates (2026-12-25, owner instruction "name gate and commit"; the owner's
56 A masked-hint answer reconfirms the same gates for Round A2):**

- **Round A / Round A2 (migration + engine/API):** `migration`, `wire-contract`,
  `auth/security/visibility`.
- **Round B (portal UI + USSD, after owner-signed mocks/catalogues):** `auth/security/visibility`.

No new direct dependency or external data processor is expected; no `/m` change is part of any
round. The §2 reviewer reviewed this spec and all four amended specs together; the owner approved
the package 2026-12-25 and the post-approval amendments await re-review/re-approval.

## Out of Scope

- Any implementation, migration, schema change, route, UI control, USSD state, glossary key, mock,
  package or commit before §2 review, explicit owner approval and owner-named gates.
- A new post/feed object, sub-activity schedule authoring/rendering for members, join-in-service /
  live-service action, presentation canvas, live streaming platform, control room, video/audio
  hosting, transcoding, DRM, CDN or new media types. The owner's future presentation-canvas /
  live text-action streaming platform is backlogged, not built here.
- Per-item, series-wide or church-wide codes; multiple simultaneous active codes per occurrence;
  per-phone binding, redemption caps or per-attendee redemption ledgers; reusing `attendance_codes`
  or existing attendance/registration code semantics; creating member, registration, attendance,
  headcount, contribution, visitor or notification records from a code use.
- A public browser code-entry page, public directory, member-discovery path, or any link-byte/
  redirect gating change to `/m/{token}`, legacy `/m/<16-hex>` or the short host.
- SMS/WhatsApp/email delivery to anonymous callers or any new provider/data processor; per-officer
  authorization; USSD authoring; changing member or A-4 direct-guardian visibility; anonymous
  Activities audience change.
- Automatic cleanup/retention of expired/voided access codes or audit rows; automatic deletion of
  church-owned media; `interview` as a product feature.

## Further Notes

### Provenance and owner answers

Captured 2026-12-25 by the `interview` / `to-spec` seat (worktree `wt-occ-r3`) from the owner's
verbatim brief:

> "Add a verification code gated access to event media and activities, as anonymous user will be in
> attendance. Allow officer to indicate which post or media can be allowed verified anonymous access.
> Interview this"

The `grill-flash` seat wrote `documents/rounds/verified-anonymous-access-grill.md` with the Q1–Q23
frontier (recommendation and cost each). **Owner answers 2026-12-25:** Q1 "activities used here
refers to event occurrence subactivities. scope to this. agreed with 'post' as recommended"; Q4
"make code 6-digit"; Q6 "agreed. future feature will create a presentation canvas, a non-downloadable
content, that can expire, much like streaming live and end session. backlog this, for a platform for
streaming text, action coordinated by officer from control room."; **all other questions yes** as
recommended. **Q1 displacement recorded:** the grill seat's Q1 recommendation included "no
sub-activity schedule screen in v1"; the owner's answer "activities used here refers to event
occurrence subactivities. scope to this." displaced that clause, so v1 adds the read-only
`access.activities` sub-activity list (Q1's other recommendation points — no new post object and no
join-in-service surface — stand). **Q7/Q12 provenance:** those questions and recommendations were
media-only; the scheduled sub-activity grant/display recorded in their settled-result rows is
attributed to the Q1 owner answer (owner Q7/Q12 "yes" apply to the media scope). Rejected
alternatives recorded: mapping "activities" to the USSD event list or a join-in-service surface
(Q1 — rejected; sub-activities only); the seat's "no sub-activity schedule screen" deferral (Q1 —
displaced by owner "scope to this"); an 8-digit code (Q4 — owner chose six-digit); a 6-digit code
on a public browser entry, link-byte gating, per-code lockout, per-phone binding/redemption ledger,
SMS delivery, per-item/series/church-wide codes, an occurrence-level toggle, plaintext
recovery/listing, an automatic cleanup job, and reusing attendance codes (all rejected by the
Q1–Q23 recommendations the owner accepted). Six-digit entropy (~19.93 bits) is an explicit owner
trade-off, bounded by the 5-per-15-minute per-phone-hash attempt limit, expiry/void, existing USSD
frame limits and no per-code lockout; the residual distributed-guessing risk is recorded rather
than waived silently.

**2026-12-25 menu-grill and masked-hint answers:** the owner first asked whether `Activities` (the
event list) could contain `Event access`; the `grill-flash` frontier is recorded in
`documents/rounds/verified-anonymous-menu-grill.md`. Final owner answers: keep `Event access` on
the **main menu** (menu Q1 A/Q2; `5 Event access`, `6 Exit`, Back to main); rename the top-level
menu label `Activities` to `Events` in both menus (menu Q5; internal keys and verified sub-activity
label unchanged); Q3/Q4 yes. For mock state `56`, the owner chose partial visibility (`48***1`,
`*` mask) — implemented as the nullable `code_hint`/`codeHint` masked hint (owner 56 A), not a
readable full code — with the redemptions meaning explained. Rejected: moving `Event access` inside
Activities/Events (menu Q1 B — the owner kept it on the main menu), renaming the verified
sub-activity label, full-mask-only code list (owner asked for partial visibility), and any full
plaintext storage/recovery.

### Where the brief rubs against today's specs - resolved

1. **"Activities" vocabulary:** mapped to occurrence sub-activities per owner Q1; read-only display
   added to the verified flow; no member USSD sub-activity screen and no join-in-service surface.
2. **"Post or media":** mapped to published occurrence media items (including sub-activity-owned
   items); no separate post object.
3. **Anonymous media today is absent, while `/m` links are open by possession:** Q10/Q11 settle a
   code-gated anonymous USSD listing plus unchanged possession-based `/m` capability routes with a
   residual-shareability warning. "Ineligible occurrence" is the single exclusion vocabulary —
   non-shared (member-scoped), `member_date`, cancelled, draft/archived events; an
   audience-restricted occurrence is explicitly eligible under Q10.
4. **"Attendance" vs a shared event code:** Q5/Q13/Q21 settle a shared multi-use aggregate-only code
   that creates no attendance/headcount/identity record; existing attendance/registration codes stay
   untouched.
5. **Anonymous audience rule:** Q10 amends A-4 explicitly so a valid code opens one restricted
   occurrence's context/scheduled sub-activities/flagged media; the anonymous Activities list and
   member/A-4 visibility are unchanged.
6. **Q19's ended/cancelled/archived read-only phrase:** reconciled with Q9 and Q6/Q8 so a merely
   ended occurrence on an active non-cancelled event stays authorable for late Post and late code
   issuance; archived events, cancelled occurrences and withdrawn items remain read-only.

### Open questions

None: Q1-Q23 and the follow-up menu placement/masking questions are answered. The original package
received §2 review **ACCEPT** and was **approved by the owner on 2026-12-25**; the 2026-12-25
post-approval amendments (menu label `Events`, masked `codeHint` `NN***N`) received fresh §2 review
**ACCEPT** (`ollama-cloud/mistral-large-4`) and were **approved by the owner on 2026-12-25**. Build
rounds use the owner-named gates recorded above.

## Change log

- **2026-12-25 - post-approval amendment after menu grill and mock review.** Owner answers: menu
  grill **Q1 A/Q2** keep `Event access` top-level on the anonymous main menu (`5 Event access`,
  `6 Exit`; back targets main); **Q3/Q4 yes**; **Q5** rename top-level menu label `Activities` to
  `Events` in anonymous and member menus (internal `activities.*` keys and verified `1 Activities`
  sub-activity label unchanged; portal feature-block label `Events`); **56 A** store masked code
  hint `NN***N` (first two + last digit, e.g. `48***1`, `*` mask) with new migration
  `0052_occurrence_access_code_hint` and `codeHint` API field, plaintext full code still show-once
  only, pre-existing rows `******`, and explain redemptions as successful code entries (repeat
  sessions count again, not unique people); mocks 47/54/56 recut accordingly. Status: **approved by
  the owner 2026-12-25** after §2 ACCEPT (`ollama-cloud/mistral-large-4`).
- **2026-12-25 - AMENDED after owner answers to Q1-Q23.** Settled the full frontier: Q1
  sub-activities scope, Q2 USSD `Event access` entry, Q3 occurrence-scoped one-active code, Q4
  **six-digit** CSPRNG code with HMAC `event-access:` domain separation, Q5 shared multi-use
  aggregate-only redemption, Q6 validity/default expiry/7-day override cap and backlogged
  presentation-canvas future feature, Q7 grant scope, Q8 session-only verified state, Q9 per-item
  opt-in flag, Q10 restricted-occurrence override with A-4 amendment, Q11 unchanged `/m` capability
  routes, Q12 read-only USSD occurrence/sub-activity/media surface with truthful fallback, Q13
  anonymous-only/no side effects, Q14 live checks, Q15 portal code issue/list/void, Q16 Postgres
  attempt limit and generic errors, Q17 privacy/audit/retention/purge, Q18 new table/flag/audit
  migration and API routes, Q19 portal UI/mocks/warning, Q20 USSD states/glossary/guard and two
  build rounds, Q21 venue announcement/no attendance semantics, Q22 always-visible entry/honest
  empty state, Q23 `Event access code` naming and §2/owner review gates. Applied the exact
  cross-spec amendments to occurrence-media, USSD, event-audience and API specs and backlogged the
  future presentation canvas. Status: **approved 2026-12-25** after §2 ACCEPT and diff-glance
  CONFIRMED; owner-named build gates and implementation still pending.
- **2026-12-25 — DRAFT captured (`interview`/`to-spec`).** Captured the owner's verbatim brief into
  this standalone draft spec referencing `member-registrations-event-occurrence-media.md` and the
  USSD/event-audience/API conventions. Recorded only the four settled requirements from the brief,
  the current-system facts that bound the design, and the numbered frontier Q1–Q23 with draft
  recommendations and costs.
