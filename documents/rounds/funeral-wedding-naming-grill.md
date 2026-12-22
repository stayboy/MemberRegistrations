# Round - funeral-wedding-naming-grill (funeral, wedding and naming-ceremony events: attended or not, member-date or not, and who the subject is)

|                        |                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner answered 2026-12-22; spec amendment + re-approval next                                             |
| Tier                   | 2 - Reviewed                                                                                                        |
| Mode                   | `attended`                                                                                                          |
| Base                   | `6e0913b`                                                                                                           |
| Review rounds          | 0                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED 2026-12-21; this round's answers amend it) |
| Workers                | `single`                                                                                                            |
| Implementer            | parent opencode/deepseek-v4.1-flash-free (round doc, via the `grill-flash` seat)                                    |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                   |

## Context

The owner's direct question (2026-12-21/22): "how do you add funeral events, wedding events, naming ceremonies. these could
use memberdate or not. funeral for instance, could be a relative as well. it could be attended or not attended".

The approved spec and the settled `life-events-occurrence-grill` answers give one general event machinery; this round maps
whether and how those three occasions fit it. The design tree has five roots: (1) **event shape**: type and occurrence
source; (2) **member date anchors**: which of these, if any, get a member-owned date and yearly generation; (3) **subject**:
the member, relative, couple, child or non-member an event is about; (4) **money, notices and privacy**: offerings,
audience, creation rights, opt-out, USSD; and (5) **lifecycle and defaults**. What the tree stands on (read in this
worktree at `6e0913b`, which carries round 2's uncommitted slice):

- **Types and sources are closed and orthogonal.** `eventType` is `attended | non_attended`; `occurrenceSource` is only
  `series | manual | member_date`; `memberDateField` is only `dob | joined_on` (`src/schemas/events.ts:14-16`,
  `src/db/schema.ts:218-280`). `non_attended` is the general class, not a birthday type; the settled answer is "the next
  life event is another row, not another event type" (spec lines 119-124), with wedding, baptism and bereavement anchors
  backlog until a member field exists. `events_live_member_date_field` allows one live member-date event per field.
- **No existing wedding, naming or death dates.** Member dates today are `dob` and `joined_on`, plus the administrative
  `assemblyJoinedOn`, `titledOn` and `movedOutOn` (`src/schemas/members.ts:52-105`). A member record carries no marriage
  date, child's naming date or date of death.
- **Relationships are member-to-member only.** `member_relationships` joins two `members` rows with types
  `spouse | parent | child | guardian | other` (`src/domain/member-types.ts:6`; `src/db/migrations.ts:121-134`). A relative
  who is not a registered member has no record, no contact and no row to hang a relationship or bereavement date on.
- **Member-date generation is member-scoped and reads active members.** The generator reads `dob` or `joined_on` from
  members who are not archived or purged, generates one occurrence per eligible member per year over the 90-day horizon,
  audience-gated at the occurrence date, and targets that member alone (`src/repos/member-date-occurrences.ts:72-191`;
  spec lines 167-187). Purge erases that member's member-date occurrences (`dob`/`joined_on`) and never the shared event
  (`spec` lines 251-257). A deceased member normally archived or purged would generate nothing; a non-member relative has
  no member row to read.
- **Annual recurrence exists only through `member_date`.** The closed rrule vocabulary accepts `FREQ=DAILY`,
  `FREQ=WEEKLY` or `FREQ=MONTHLY` with the bounded intervals; `FREQ=YEARLY`, `COUNT` and `UNTIL` are refused
  (`src/domain/series.ts:94-105,235-260`). A yearly public event is therefore not expressible as a `series` rrule
  today; a yearly per-member occasion is what member-date generation provides.
- **Events are officer-created and audience-driven.** `POST /v1/events` takes the eventType/source fields and either
  manual occurrences, a recurrence or a period; the audience defaults to the seeded Everyone audience
  (`src/schemas/events.ts:772-920`; `src/repos/events.ts:1914-2060`). V2 has no per-officer authorization: every
  authenticated officer can write the whole register. Audiences are attribute rules (ministry, presbyter, age band,
  gender, membership status); there is no named-member-list audience (`src/domain/audience-evaluator.ts:36-54`).
- **Notice rules are general.** Non-attended `series`/`manual` plans need at least one announce and announce before
  reminders per occurrence, with occurrence anchors where occurrences exist; member-date events allow one announce and
  at most one reminder, reminder before announce, refuse `starts`/`last`, default to a 09:00 local day-of announce and a
  -1440 minute reminder (`src/domain/notifications/plan.ts:253-371`; spec lines 139-166). `life_event_opt_out` gates
  member-date sends only (`src/repos/notification-deliveries.ts:905-908`, `src/domain/notifications/skip.ts:78-95`);
  quiet hours hold `announce`/`reminder` to the first opening (bounded at four hours) while `starts` and `change` bypass
  (`spec` lines 220-236). Event offerings attach on attended and `series`/`manual` non-attended events and are refused
  409 on member-date events (`src/repos/offerings.ts:1072-1100`); member-added reminders are excluded on member-date
  events (`src/repos/member-reminders.ts:541-552`).
- **USSD surface is in the middle of the entry re-point.** `activitiesBetween` lists active occurrences to the matching
  audience (`src/ussd/services.ts:201-281`); the parent brief reports the owner answered `reminder-ussd-entry-grill`
  Q1-Q12 all yes except Q2 -> Profile. That round's answers are not recorded in its file here, and this round does not
  reopen its entry questions - Q13 below defers to them.
- **Gate snapshot.** The tree carries the round-2 worker slice; `verify:fast` fails only the events implementation meta
  ledger, which has no rows for the three signed `v2-events` states (below). That is the tree's known gap, not this
  document; no source, catalogue or ledger file is touched by this round.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                    | Basis                                                                                                                                   |
| ----------- | -------------- | -------- | ------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-22`   | off-peak | `grill-flash` | `opencode/deepseek-v4.1-flash-free` | parent dispatch; free OpenCode 1214 serving; off-peak local morning; `grill-me` resolved and wrapped `grilling`, which this seat loaded |

## Grill

Grill seat: grill-flash opencode/deepseek-v4.1-flash-free (off-peak) - skill: grilling

❓ **Q1** - **No new event type or category: funeral, wedding and naming are ordinary events**: `eventType` stays
`attended | non_attended` and `occurrenceSource` stays `series | manual | member_date`. Should a funeral, funeral
announcement, wedding ceremony or naming ceremony be created on the existing event routes with the occasion carried in
`name`/`description`, and no new `eventType` value and no new category column?

➡️ Yes (recommended): they are ordinary events filtered by naming, date and audience, not a second type ladder. Any rule
that truly differs by occasion can be asked for later as one category column.

Cost: zero schema, wire, form or mock change beyond what the answers below require. If any class-specific rule lands
(offering ban, forced audience, category defaults), it needs an `eventCategory` column, migration, wire and form fields,
tests, and re-cutting the signed round-2 event mock states (`33-event-create-non-attended`, `34-event-detail-member-date`
in `documents/rounds/member-reminder-calendar.md`), about 1-2 days plus the mock cycle and the re-approval.

❓ **Q2** - **Attended or non-attended is chosen per event, for all three**: a funeral service can be attended with
attendance tracking, or a non-attended notice with no roster, clock-in or codes; a wedding or naming ceremony can equally
be either. Should the officer pick `attended` (including the existing headcount-only `tracksMembers: false` variant) or
`non_attended` per event, with no class-level default or restriction?

➡️ Yes (recommended): every one of the three may be a gathering with a roster or a non-attended event/announcement; the
existing type rules already say what each may carry.

Cost: zero schema change; the existing create validation and the non-attended detail change (no attendance summary)
cover it. Forcing a class to one type would need the category column from Q1 plus validation and tests (about half a
day).

❓ **Q3** - **Ceremony dates are manual occurrences; yearly stays out of rrule**: a funeral, wedding ceremony or naming
ceremony happens on a chosen date. Should each be created with a `manual` occurrence for that date (and `series` only when
the same occasion genuinely repeats inside the daily/weekly/monthly vocabulary), and should the closed rrule vocabulary
stay closed - no `FREQ=YEARLY` - while annual per-member notices come only from `member_date`?

➡️ Yes (recommended): one manual occurrence makes the date list in Activities and anchors slots; an annual public event
is created again each year or uses member-date generation when a member-owned date exists (Q4-Q5). A non-attended event
may be created occurrence-less, but it then has no Activities row, so these ceremonies should carry their date as an
occurrence.

Cost: zero; adding a yearly rrule would touch the validator, expander, schema and UI and still not target individual
members (about 1-2 days plus tests). The cost of re-entering an annual public event is a minute of officer time a year.

❓ **Q4** - **Wedding anniversaries use `member_date` through a new `wedding_on` member date**: a wedding ceremony is
one-off, but a yearly per-member wedding-anniversary notice is the same shape as a birthday. Should v1 add a nullable
`wedding_on` date to the member record and let `memberDateField` accept it (`dob | joined_on | wedding_on`), inheriting
every settled member-date rule: one live member-date event per field, occurrence targeting that member alone, no
automatic congregational broadcast, announce plus at most one reminder, no `starts`/`last`, offerings refused 409,
member-added reminders excluded, `life_event_opt_out` gate, date-edit and audience reconciliation, and purge erasure? The
wedding ceremony itself remains an ordinary manual/attended event, and if both spouses are members with the same
`wedding_on` each receives their own personal notice.

➡️ Yes (recommended): wedding anniversaries are the one annual per-member stream among the three, and the generator is
already field-driven; it avoids extending rrule with a yearly frequency.

Cost: a member-date migration and wire change across member create/update/detail and import, the member form, purge-set
extension, `MEMBER_DATE_FIELDS`/check/index and 409 copy, generator field branch and tests on both drivers, plus the
Tier 2 migration/wire/USSD review gates - about 2-4 engineer-days and the usual migration and wire approval (§17). The
alternative - no new member date, every wedding event manual - costs nothing now and loses the yearly personal
anniversary stream; adding `FREQ=YEARLY` instead would still not target members individually.

❓ **Q5** - **Funerals and naming ceremonies do not use `member_date`**: a funeral may be for a relative who is not a
member (or for a member who is archived or purged, and so skipped by the member-date generator), and a naming ceremony
belongs to a child who may not be registered; neither is a yearly per-member occasion by nature. Should v1 add no
`deceased_on`/`bereavement_on`/`naming_on` date field to the member or relationship record, and keep funerals and naming
ceremonies as attended/non-attended manual or series events?

➡️ Yes (recommended): funerals and naming ceremonies are dated one-off events; the member-date source stays for
member-owned recurring dates (birthday, membership anniversary, and `wedding_on` if Q4 is accepted).

Cost: zero now. A later death-anniversary or naming-date stream needs a member or relationship date migration, forms,
import and purge changes, a generator branch and for relatives a relationship-scoped or non-member-person record - about
2-4 engineer-days per date plus a privacy review; a member's death anniversary would also have to decide how an archived
departed member is represented at all.

❓ **Q6** - **The subject is free text in the event name/description**: the deceased in a funeral (member, relative or
non-member), the couple in a wedding (two members, or a member and a non-member) and the child in a naming (member or not
yet registered). Should the person(s) be named only in the event's `name`/`description` - no `subjectMemberId`,
`subjectName` or `relationship` columns and no non-member person/relative record in v1?

➡️ Yes (recommended): the existing event name carries the person or couple and the description carries the relationship
or family detail, so a relative who is not a member needs no new entity.

Cost: zero migration or wire change. The trade-off is no query/filter by subject or relationship, no extra
personalisation beyond the event name in templates, and a non-member's name in event text is not reached by member purge
(it is edited on request only). Structured subject fields would cost a migration, wire, form, mock, tests and a
third-party PII retention rule - about 1-2 days plus review.

❓ **Q7** - **Only members in the event audience receive notices; no non-member recipients or single-member private
target**: recipients are resolved from the event's ordered audience rules (attribute rules only) to members with own or
guardian destinations. Should a non-member relative be a subject only - no non-member contact record and no message sent
to them - and should an ordinary event have no way to target one named family member privately, leaving one-to-one
family contact outside the system?

➡️ Yes (recommended): the event goes to its officer-chosen audience (e.g. a home-cell ministry, or Everyone); a relative
outside the register is reached outside the system; member-date notices stay limited to the member.

Cost: zero. Adding non-member recipients needs a new contact store, consent and erasure duties and likely USSD/member
surface changes (about 3-5 days plus privacy review); adding a named-member audience clause is an audience-schema and
evaluator change plus tests and forms (about 2-3 days).

❓ **Q8** - **Disclosure control is the existing audience choice; no new consent, approval or hidden-event flag**: these
events can disclose a death, a marriage or a minor's name. Should the officer-chosen audience set be the only disclosure
control in v1 (with the officer form requiring an explicit audience choice, anonymous USSD still limited to exact
Everyone, member-date notices remaining personal with no automatic broadcast, and any congregation-wide wedding, naming
or funeral announcement simply a separate shared event), with no consent, approval or hide flag added?

➡️ Yes (recommended): audience restriction is the church's existing control and needs no role model V2 does not have;
member-date notices never become congregational broadcasts without the backlog's explicit officer-triggered broadcast
with consent and name-display rules.

Cost: no backend change; the officer form validates audience selection (no API default change, so existing clients keep
working). Requiring an explicit audience at the API for these events would need category detection plus validation and
tests (about 0.5-1 day); a consent/approval/hidden flag needs schema, wire, UI, mocks, tests and review (about 2-3 days)
and a moderation role the V2 register does not have.

❓ **Q9** - **Offerings and pledges keep today's rules; member-date wedding anniversaries take no offerings**: a funeral,
wedding ceremony or naming ceremony created as an attended or series/manual non-attended event may have an event offering
attached if the church collects one (e.g. a welfare or thanksgiving offering), with pledges, deadlines, reminders and
terminal-state cancellation unchanged; a `member_date` wedding-anniversary event refuses event-level offerings 409 as
every member-date event does. Should there be no class-specific offering ban or allow list in v1?

➡️ Yes (recommended): whether a funeral, wedding or naming takes an offering is a church decision made by attaching or
not attaching one, not by the occasion type.

Cost: zero. A class-specific ban (for example no offerings on funerals) needs the category column plus attach-time 409
checks and tests (about 0.5-1 day); keeping the rule means a fund cannot be attached to the member-date anniversary
stream, which is intended.

❓ **Q10** - **Officers create and edit these events; no member request flow**: funeral, wedding and naming events are
created, edited and archived by authenticated officers through the existing event routes (V2 has no per-officer
authorization, so any officer can write them). Members cannot create or request one; they can only add personal
reminders to events they belong to, as today, and cannot add them to a member-date event. Is officer-only creation the
v1 boundary?

➡️ Yes (recommended): no new permission or request model is opened here; a member's phone request is handled by an
officer creating the event.

Cost: zero. A member-submitted announcement request needs a request table, moderation, member route or USSD flow, mocks
and tests - about 3-5 days plus review; per-officer authorization is a wider access-control round.

❓ **Q11** - **Notifications reuse the existing plans and slots; no urgent bypass for funerals**: short-notice funerals
can use the existing `announce` anchored to `revision` (activation) and a `reminder` at `event_start`; attended events
keep all slot kinds, series/manual non-attended plans keep announce-before-reminders per occurrence, and member-date
wedding anniversaries keep announce plus at most one reminder. Quiet hours hold announcements and reminders to the next
opening (at most four hours) while `starts` and `change` keep their existing bypass. Should there be no new urgent kind
and no funeral-specific bypass of quiet hours or cadence?

➡️ Yes (recommended): the bounded quiet-hours hold and existing plan kinds already cover a death notice without a
second precedence path; `revision` lets an officer announce immediately when outside quiet hours.

Cost: zero new logic. An urgent bypass or a special funeral slot kind adds a precedence exception, plan tests and likely
a schema/wire value (about 1-2 days) and would send inside a member's chosen quiet window; seeded funeral copy is Q15.

❓ **Q12** - **One persistent `life_event_opt_out` covers every member-date stream; shared events use mutes and
cadence only**: if Q4 adds `wedding_on`, should the single `life_event_opt_out` toggle continue to gate every member-date
send (birthday, membership anniversary, wedding anniversary) after the channel block and before mutes/cadence, while
funeral, wedding-ceremony and naming-ceremony notices on ordinary events are governed only by event/period mutes, channel
blocks and cadence?

➡️ Yes (recommended): one life-event switch for all personal member-date notices, one ordinary mute/cadence model for
shared events; no per-occasion opt-out columns.

Cost: zero if the gate stays keyed on `non_attended` + `occurrence_source = 'member_date'` as today
(`src/repos/notification-deliveries.ts:905-908`), plus one test for the new field. Separate funeral/wedding opt-outs
would add settings columns, USSD states, mocks and tests (about 2-3 days).

❓ **Q13** - **USSD shows these through the existing event-first Activities and reminder surfaces**: active events with
stored occurrences show to the matching audience; the pending USSD re-point gives non-attended detail without an
attendance summary and makes a member-date event show only the caller's own occurrence; a member can open a
funeral/wedding/naming event and add a personal reminder where the member-added picker offers it, while member-date
wedding anniversaries stay plan-driven and excluded from member-added reminders. Should there be no special
funeral/wedding/naming menu, notice board or USSD entry flow?

➡️ Yes (recommended): reuse the event-first surfaces settled in `reminder-ussd-entry-grill`; no new USSD state or mock
is opened by this round.

Cost: zero beyond the pending USSD re-point and its mock/baseline cycle. A dedicated life-events notice board or
member-submission screen is a new USSD surface with mocks, glossary and tests (about 2 days plus the mock cycle).

❓ **Q14** - **Lifecycle is the existing one: dated ceremonies archive when over; open-ended non-attended events stay on
the audit list**: a funeral, wedding or naming event is archived through the existing archive route once past (which
cancels future instances and pending reminders), with no automatic expiry; a non-attended series/manual event left
open-ended (`endDate` null) appears on the periodic admin audit list with its Archive verb, while member-date events are
excluded from that list. Is no special lifecycle or expiry rule needed for these classes?

➡️ Yes (recommended): the existing archive and audit duties cover one-off ceremonies and any long-running non-attended
event without a new status machine.

Cost: zero. Forcing an end date or hiding open-ended funerals from the audit list needs the category column and
validation plus tests (about half a day).

❓ **Q15** - **No seeded funeral, wedding or naming templates or hard-coded plan defaults**: officers author or choose
the church's notification template and plan slots through the existing template/plan screens, then activate the event
(the template pick and typed acknowledgement work as for any event). Should v1 ship no category-specific seeded
template, default slot set or automatic template pick for these three occasions?

➡️ Yes (recommended): copy is church-specific and the template library is already the place for it; hard-coded defaults
would need a category to select them and would create copy the church did not approve.

Cost: zero. Seeding templates/default slot sets for three occasions means likely a template migration, copy, tests and
possibly new template mock states - about 1-2 days plus review - and is cleaner as a follow-up once real copy exists.

**Not in this round's frontier** (they hang off answers above, so they wait): where `wedding_on` sits on the member form,
import and member read; relationship-scoped bereavement dates for relatives; any named-member audience or non-member
contact record; a member request/moderation flow; category-specific seeded templates; a yearly rrule; and the explicit
officer-triggered congregational broadcast. `reminder-ussd-entry-grill`'s entry answers and `life-events-occurrence-grill`
Q1-Q20 remain settled; this round asks only how these three occasions sit inside them.

## Plan

Goal: map the design tree for funeral, wedding and naming-ceremony events across attended/non-attended, member-date or
manual sources, subject (including a relative), offerings, creation rights, notifications, USSD and privacy, and put the
whole frontier to the owner in one numbered round.

Scope: documents only - this round writes this file and nothing else. No spec edit, no code, no migration, no mock cut,
no catalogue entry, no commit by the seat.

Expected files: `documents/rounds/funeral-wedding-naming-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round; every question carries a recommendation and its cost.
2. Every branch that blocks building any funeral, wedding or naming support is asked now: event shape and source,
   member-date fields, subject/relative handling, attended/non-attended choice, audience and recipients, privacy,
   offerings and pledges, creation rights, quiet hours and opt-out, lifecycle, USSD and defaults; dependent questions are
   deferred, not guessed.
3. The doc grounds each question in a file, a spec line or the current schema and names the seat that wrote it.
4. No spec, source, mock or catalogue file is touched by the seat; the parent presents the round and records the
   answers.

## Verification

`npm run verify:fast` once in this worktree (branch `feat/member-reminder-calendar` at `6e0913b`, carrying the worker's
uncommitted round-2 slice and the owner-answer work on the other round doc):

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| format    | `npm run verify:fast` | PASS   |
| lint      | `npm run verify:fast` | PASS   |
| typecheck | `npm run verify:fast` | PASS   |
| test      | `npm run verify:fast` | FAIL   |

The failing test is `tests/meta/events-implementation.test.ts > the events implementation ledger > carries one row for
every in-scope state, and none for anything else`: the expected state list has 31 entries and the ledger has no rows for
the three signed `v2-events` states `33-event-create-non-attended`, `34-event-detail-member-date` and
`35-open-ended-events` (`1 failed | 159 passed | 1 skipped` files; `1 failed | 1993 passed | 82 skipped` tests). It is
the round-2 mock/ledger gap, not this document; this round touches no source, mock, catalogue or ledger file. Recorded
as the tree's state at the gate, not as a result this round claims.

gate-run 2026-12-22T04:08:26.432Z profile=fast steps=3/4 lines=28 bytes=2108

## Acceptance

| Criterion | Met | Evidence                                                                                             | Verdict                 |
| --------- | --- | ---------------------------------------------------------------------------------------------------- | ----------------------- |
| AC1       | yes | `## Grill`, Q1-Q15 (recommendation + cost each)                                                      | pending owner's answers |
| AC2       | yes | Q1-Q15 cover event shape, member dates, subjects, money, notices, USSD, privacy, lifecycle, defaults | pending owner's answers |
| AC3       | yes | `## Seats`, `## Context` citations, `## Grill` seat line                                             | pending owner's answers |
| AC4       | yes | this file is the round's only write                                                                  | pending owner's answers |

The round is accepted when the owner's answers are recorded here and in the spec, and the parent has presented the
seat's round rather than a paraphrase.

## Review

Seat: consistent - the `Implementer` row names `parent opencode/deepseek-v4.1-flash-free` (the `grill-flash` seat that wrote this grill round); this document carries no implementation diff, and the owner's answers are recorded in `## Answers`.

## Mock sign-off

| Surface                                               | Mock                                                            | State                                   | Coverage          | Basis                                         |
| ----------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------- | ----------------- | --------------------------------------------- |
| Event detail - standing Funeral event, Add occurrence | `mockups/v2-events/36-event-detail-standing-add-occurrence.png` | 36-event-detail-standing-add-occurrence | signed 2026-12-22 | owner-signed standing detail + add occurrence |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 1

## Mock parity

n/a - no surface changed; this round is documents only.

## Deviations

- Tier 2 parent-authored: this is a grill round document only (no source or UI code); the `grill-flash` seat wrote the frontier and answers, feeding the Tier 2 member-reminder-calendar build whose diff sets the R4 floor.

- The owner's direct question (2026-12-21/22: "how do you add funeral events, wedding events, naming ceremonies. these
  could use memberdate or not. funeral for instance, could be a relative as well. it could be attended or not attended")
  is the instruction for this round and is recorded as the owner answering directly under AGENTS section 2; the frontier
  below is the seat's own.
- The parent brief records that the owner answered `reminder-ussd-entry-grill` Q1-Q12 all yes except Q2 -> Profile; that
  file is still OPEN in this tree and this round does not reopen its entry questions - Q13 defers to those answers.
- The worktree carries the round-2 worker slice and a modified `reminder-ussd-entry-grill.md`; the gate run above
  therefore reports on that tree, not on `6e0913b` alone. The seat edits no spec, source, mock or catalogue file and
  makes no commit.

## Answers

Answered by the owner, 2026-12-22. The owner's exact words:

> "Q5: events that correspond to memberdate, must be mapped to member profile history. eg. naming gives birth, funeral corresponds to death of individual, though actual event date not really member date. / Q1: how do we separate out these life events and others, from actual events for headcounts and offering without categorisation. could one event 'Funeral' be used to carry all event occurrences, same with birth, to avoid repetition. however note, venue and date are key for these events / all other yes"

| Question           | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q2, Q3, Q4, Q6-Q15 | Yes - accepted as recommended. Q4 yes includes the new nullable `wedding_on` member date and the yearly member-date wedding-anniversary stream.                                                                                                                                                                                                                                                                                                                                             |
| Q1                 | Recorded verbatim above as the owner's direction and open question for the spec amendment, not answered by the seat: how life events are separated from actual (headcount/offering) events without categorisation, and the standing-event direction that one event (`Funeral`, likewise `birth`) could carry all occurrences to avoid repetition, with venue and date key per occurrence.                                                                                                   |
| Q5                 | Accepted with the owner's direction, not as recommended: life events that correspond to a member date must be mapped to **member profile history** - e.g. a naming ceremony records a birth in the mother's profile history; a funeral corresponds to an individual's death in profile history, though the actual event (ceremony) date is not itself the member date. The amendment must carry the distinction between the life-event date (birth/death) and the ceremony occurrence date. |

Directions carried into the spec amendment:

- **Q2, Q3, Q4, Q6-Q15:** accepted as recommended (yes); Q4 includes the `wedding_on` member date.
- **Q5:** accepted with the owner's direction (not as recommended): life events that correspond to a member date are
  mapped to member profile history (naming records a birth in the mother's profile history; funeral corresponds to an
  individual's death in profile history), while the actual event (ceremony) date is not the member date; the amendment
  must distinguish life-event date (birth/death) from ceremony occurrence date.
- **Q1:** the owner's separation question and standing-event direction are recorded verbatim above for the spec
  amendment; the seat does not resolve them here.
