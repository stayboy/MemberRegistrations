# Round - life-events-occurrence-grill (non-attended events as the life-event class, and what their occurrences notify)

|                        |                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner answered 2026-12-21; spec amendment + re-approval next                                               |
| Tier                   | 2 - grill round feeding the Tier 2 member-reminder-calendar build                                                     |
| Mode                   | `attended`                                                                                                            |
| Base                   | `774fb5f`                                                                                                             |
| Review rounds          | 0                                                                                                                     |
| Gate runs in parent    | 0                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED 2026-12-21; amendments depend on this round) |
| Workers                | `single`                                                                                                              |
| Implementer            | parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (round doc)                                                     |
| Verbs this round needs | `commit` (this document only)                                                                                         |

## Context

The approved spec treats `non_attended` as the general class (building project, Early Bird Sunday, birthday
announcements) and birthday as its example. The owner's direction of 2026-12-21 rejects reading that as a
birthday feature: birthday is an **instance of a life event**, and the design question is how an event type and
its occurrences drive **notification management** - reminders, mutes, inbox, plan metering - for members and
officers. This round maps that tree before round 2's worker dispatch.

What the current machinery assumes, as far as the frontier needs it:

- **Occurrences come from a recurrence calendar.** `event_occurrences` is keyed `(event_id, date)` with a
  status and optional times; dates resolve from `event_recurrence_versions` (rrule) plus exceptions
  (`src/repos/occurrences.ts`, `src/domain/series.ts`). There is no member-scoped occurrence and no generator
  that reads a member field. The spec's birthday generation has **no marker on the event** that says "read
  dates of birth" - `eventType: 'non_attended'` alone cannot select it.
- **Receivers are the event audience.** `recipientsAt` evaluates the one audience predicate per member at the
  instance date (`src/repos/notification-recipients.ts`, `src/domain/audience-evaluator.ts`). There is no
  per-occurrence recipient set today; the spec introduces one ("occurrence-scoped audience of one").
- **Plans are slot kinds over anchors.** `announce` (revision/event_start), `reminder` (event_start /
  occurrence_start / event_end), `starts` (occurrence_start), `last` (occurrence_end/event_end)
  (`src/domain/notifications/plan.ts`); 90-day horizon and one instance per slot×occurrence
  (`src/domain/notifications/instances.ts`). The spec adds `announce` on `occurrence_start` and a
  per-occurrence rule that announce strictly precedes reminders.
- **Gates are fixed precedence** channel block → event mute → period mute → cadence → destination
  (`src/domain/notifications/skip.ts`), with cadence evaluated per occurrence. Mutes and blocks are timed
  only (30/90/365) - there is no persistent opt-out verb, and the spec says so explicitly.
- **Inbox** rows are `kind = 'event'` (plan slots) or `'system'`, with the reminder kind added in round 1
  (`notification_messages`, `src/repos/reminders.ts`); quiet hours hold rather than skip. **USSD** Alert
  settings lists mutes/blocks and, from round 2, pledge and member-added reminders - event-plan sends are
  deliberately not listed.
- **Member dates that exist today:** `dob` and `joined_on`. No wedding, baptism or bereavement date.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                 | Basis                                                                                                                                                               |
| ----------- | -------------- | -------- | ------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-21`   | off-peak | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | parent dispatch; free OpenCode 1214 rung reported disabled for the day in the round-2 Seats row; `grill-me` resolved and wrapped `grilling`, which this seat loaded |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (off-peak) - skill: grilling

❓ **Q1** - **Birthday is an occurrence source, not an event type**: the spec makes `non_attended` the type but leaves no field that tells a generator to read dates of birth, so "birthday" today would have to be a special case keyed on something. Should the type stay one value and the generator be selected by a stored source?

➡️ Yes: keep `eventType: 'attended' | 'non_attended'`, add `occurrenceSource: 'series' | 'manual' | 'member_date'` and a nullable `memberDateField: 'dob' | 'joined_on'`, with `member_date` requiring the field. Birthday becomes `non_attended` + `member_date` + `dob`; the next life event is another row, not another event type.

Cost: one column pair, wire shape and a dispatch in the materialiser instead of a birthday branch (about 0.5-1 day over a bare flag), and every date read branches on the source. The alternative - a `birthday` boolean - is cheaper this round and is rewritten at the second life event.

❓ **Q2** - **Anchor fields in v1**: which member dates can anchor occurrences? `dob` exists; `joined_on` exists and officers already ask "how many years in church"; wedding, baptism and bereavement dates do not exist.

➡️ Yes: `dob` (birthday) and `joined_on` (membership anniversary) only. Wedding and bereavement anniversaries are backlog until a member field exists.

Cost: the joined_on path repeats the dob generator with an extra "years served" label and an active-membership condition; adding a wedding date later is a member-record migration plus form, import and purge-set work.

❓ **Q3** - **One live member-date event per anchor field**: two officers can create "Birthdays" and "Our Birthdays", and a member then gets two notices a year with no way to tell which is the church's.

➡️ Yes: at most one live member-date event per `memberDateField` church-wide (partial unique over non-archived member-date events), refusing a second with "a birthday event already exists; edit or archive it first".

Cost: a partial unique index and a 409 with copy; ministry- or youth-scoped birthday lists wait for a later decision. The alternative - allow several, separated by audience - risks double sends and needs its own suppression rule.

❓ **Q4** - **Who a member-date occurrence targets**: the spec says an occurrence-scoped audience of one. Confirm that the birthday member is the only receiver, even when the event audience is wider, and that membership of the event audience still gates generation (so a "Youth birthdays" event generates only for youth)?

➡️ Yes: the occurrence targets exactly the member whose date generated it, and generation requires that member to match the event audience on the occurrence date.

Cost: the generator joins the one audience predicate per member/date; no roster appears (there is none). An officer expecting a congregational birthday announcement does not get one - that is Q5.

❓ **Q5** - **Congregational celebration announcements**: a birthday notice to the whole congregation ("Happy birthday, Sister Ama") is a name-and-date disclosure, not just a reminder. Should v1 broadcast birthdays at all, or keep every member-date notice personal?

➡️ No broadcast in v1: the member receives their own notice (routed to a guardian for a minor). A congregational celebration needs a consent record, a name-display rule and officer moderation; it goes to the backlog as "milestone announcements".

Cost: 2-3 days plus a privacy review (AGENTS section 6) when it lands; the alternative now forces two recipient shapes inside one event and a consent model before round 2 can ship.

❓ **Q6** - **Persistent opt-out versus the timed mute**: the only stops today are 30/90/365-day mutes and channel blocks, and the spec explicitly refuses a stop-all verb. For an annual personal notice, a 365-day mute is a strange way to say "never".

➡️ Yes: add a persistent per-member `life_event_opt_out` (default false) on notification settings, gating member-date sends only, checked after channel block and before mute/cadence; timed mutes stay as they are.

Cost: one column, a USSD toggle and a precedence test; the spec's "no reminder-pause kind" sentence must be amended to allow this one opt-out, scoped to member-date sends.

❓ **Q7** - **Date-of-birth edit reconciliation**: the spec says generation reruns for the member whose date is edited, but does not say what happens to an occurrence already generated for the old date, or to one already announced.

➡️ Yes: on a date edit or clear, future occurrences are recomputed - not-yet-announced ones are deleted and regenerated under the new date, an occurrence whose announce has fired stays as history, and a cleared date cancels future occurrences with a recorded reason.

Cost: the generator must read instance state (or a notified fact) and three tests; the alternative - always delete and regenerate - can produce two "happy birthday" notices in one year.

❓ **Q8** - **Rollover job**: if occurrences are generated only at event creation or on a member edit, a birthday fires once and never again.

➡️ Yes: the daily maintenance sweep generates member-date occurrences across the same 90-day horizon as plan materialisation, idempotently, on top of the member-edit trigger.

Cost: a step in the existing maintenance handler and both-driver tests; without it the feature is a one-year demo.

❓ **Q9** - **Late occurrences and the announce-before-reminder rule**: the spec requires, per occurrence, that the announce instant strictly precede the reminders'. A member added - or a birthday generated - after the plan opened can have its announce instant already in the past. What happens?

➡️ Yes: announce-before-reminder stays a plan-authoring rule at opening; a late occurrence materialises only slots whose instant is still future, and a missing announce does not block a reminder (the reminder is then the valid first contact). Record the late materialisation on the instance.

Cost: a materialiser carve-out and tests. Holding the occurrence to next year silently drops a birthday; blocking the reminder sends nothing.

❓ **Q10** - **The day-of wish**: an actual birthday greeting is the occurrence's `announce` anchored at `occurrence_start + 0`, but then the -1 day reminder precedes the announce, which the spec's ordering refuses.

➡️ Yes: for member-date events replace the ordering rule with "exactly one announce per occurrence and at most one reminder before it; the day-of announce may follow the reminder", refusing a second announce or a second reminder.

Cost: a second ordering rule and its refusal tests. The alternative - announce at -7 days and no day-of wish - is simpler but turns a birthday into two nudges with no greeting.

❓ **Q11** - **Which slot kinds a member-date event may carry**: `starts` and `last` exist for gatherings and endings, but a birthday starts nothing and has no end.

➡️ Yes: allow `announce` and `reminder` only on member-date events, refusing `starts` and `last`; default the plan to announce at `occurrence_start + 0` and reminder at `occurrence_start - 1440`.

Cost: one validation branch and clearer copy; the alternative lets an officer author a midnight `starts` alert that means nothing.

❓ **Q12** - **Offerings on a member-date event**: the spec lets non-attended events carry offerings, but a birthday is not a fund, and a rolling occurrence set makes the "effective end" for attach meaningless.

➡️ Yes: refuse event-level offerings on member-date events at attach time (409), and keep offerings on series/manual non-attended events exactly as the spec says.

Cost: one validation; the alternative enables a "birthday fund" with an unbounded attach window and an odd ask to give for one's own birthday.

❓ **Q13** - **Member-added reminders on a member-date event**: the member-added reminder rule is "any scheduled event you belong to", which would include the birthday event.

➡️ Yes: exclude member-date events from that list; the plan already owns the two notices.

Cost: one filter and copy. Allowing it lets a member stack five extra nudges on their own birthday, and the USSD calendar then shows reminders the plan also sends.

❓ **Q14** - **A member who leaves the event audience**: a youth birthday event should stop generating for someone who is no longer youth, but the occurrence rows do not know that yet.

➡️ Yes: generation is audience-gated at the occurrence date, and the rollover cancels future occurrences for members who no longer match (reason `audience_left`); rejoining regenerates them.

Cost: a cancellation pass in the rollover and a test; the alternative keeps sending after the member left the ministry the event was scoped to.

❓ **Q15** - **Leap day and the clock**: 29 February birthdays, and the default send time that quiet hours will interact with.

➡️ Yes: a 29 February date generates 28 February in non-leap years; the occurrence is a calendar date in the church timezone; default slots are 09:00 local for the day-of announce and 09:00 the day before for the reminder, so quiet hours rarely bite.

Cost: two tests. A 00:00 default would hold every birthday to the church window opening and make the notice late by hours.

❓ **Q16** - **Officer audit of open-ended events**: the spec lists open-ended events for a periodic human audit, but member-date events are perpetual by design - listing every birthday event forever buries the stale building project.

➡️ Yes: the audit list shows open-ended `series`/`manual` non-attended events only, with name, created date, age, next occurrence, live offering count and pending pledge count, and an Archive verb that cancels future instances; member-date events are excluded; no automatic alert.

Cost: one read query and a page section; the alternative makes the audit unusable within a year.

❓ **Q17** - **Member visibility of life-event sends in USSD**: the spec keeps event-plan reminders out of the USSD calendar; a birthday notice is a plan send, so the member sees it only in the inbox.

➡️ Yes: keep the spec's exclusion for round 2 and add a read-only "Coming up" list covering plan sends in round 3; the inbox row stays the open/mute path meanwhile.

Cost: the member cannot see the notice date from USSD until round 3; adding it now expands round 2's USSD review scope and its mock set.

❓ **Q18** - **Metering and volume**: a birthday event sends one announce and one reminder per member per year, all metered against the church's channel allowance.

➡️ Yes: member-date sends are metered like every other send; the publish preview shows projected sends (audience count × slots per year) with a warning above a threshold, and there is no hard cap - an exhausted allowance records a visible skip, never a silent silence.

Cost: a count query in the preview and its read surface; a hard cap would need a policy for whose birthdays are dropped.

❓ **Q19** - **Officer "celebrations" digest**: should officers get a daily/weekly list of upcoming birthdays so the pastoral team can call?

➡️ Yes: not in v1 - no officer notification or worklist entry; the members list can gain a birthday-month filter later. A digest is a new notification source with its own cadence, mute and metering story.

Cost: about 2 days when built, and it must then obey the same gates as any church send; deferred to the backlog.

❓ **Q20** - **Round 2 impact and sequencing**: the round-2 doc says "no new grill" and its slice assumes a birthday special case. Should the round pause for these answers?

➡️ Yes: round 2 pauses before the worker dispatch; the answers amend the spec (occurrence source/anchor field, ordering carve-out, opt-out, audit exclusion), and the slice then carries `event_type` + occurrence source + birthday generation + quiet hours + the USSD calendar. Membership-anniversary generation can be a follow-up slice in the same round or round 3, at the owner's call.

Cost: one to two days' delay and a spec re-approval (a behavioural change); the alternative builds the birthday flag now and rewrites at the second life event.

## Answers

Answered by the owner, 2026-12-21. The owner's exact words: "Q5: agreed. except explicitly done
triggered for broadcast / all other yes".

| Question | Answer                                                                                                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1-Q4    | Yes - accepted as recommended                                                                                                                                                                                      |
| Q5       | Yes, no **automatic** broadcast in v1 - except a broadcast may be **explicitly triggered** (done deliberately, not automatic); the consent, name-display and moderation controls stay as the recommendation states |
| Q6-Q20   | Yes - accepted as recommended                                                                                                                                                                                      |

Settled decisions carried into the spec amendment:

- **Q1:** `eventType: 'attended' | 'non_attended'` stays one value; `occurrenceSource: 'series' | 'manual' | 'member_date'` plus `memberDateField: 'dob' | 'joined_on'` select the generator. Birthday is `non_attended` + `member_date` + `dob`.
- **Q2:** v1 anchors on `dob` and `joined_on`; wedding and bereavement anniversaries wait for a member field.
- **Q3:** at most one live member-date event per anchor field church-wide.
- **Q4:** a member-date occurrence targets exactly the member whose date generated it, and generation requires that member to match the event audience on that date.
- **Q5:** no automatic congregational broadcast; a broadcast is an explicit officer action, still behind the consent, name-display and moderation controls.
- **Q6:** persistent per-member `life_event_opt_out`, default false, gating member-date sends only.
- **Q7:** date edits recompute not-yet-announced future occurrences; announced ones stay as history; a cleared date cancels future occurrences with a reason.
- **Q8:** the daily maintenance sweep rolls member-date occurrences over the 90-day horizon, idempotently.
- **Q9:** announce-before-reminder stays a plan-authoring rule; a late occurrence materialises its future slots only.
- **Q10:** member-date events allow exactly one announce per occurrence and at most one reminder before it; the day-of announce may follow the reminder.
- **Q11:** member-date events allow `announce` and `reminder` only; defaults are announce at `occurrence_start + 0` and reminder at `occurrence_start - 1440`.
- **Q12:** offerings are refused on member-date events.
- **Q13:** member-date events are excluded from the member-added reminder list.
- **Q14:** generation is audience-gated; the rollover cancels future occurrences for members who left the audience and regenerates on rejoin.
- **Q15:** 29 February generates 28 February in non-leap years; defaults are 09:00 local for the day-of announce and 09:00 the day before for the reminder.
- **Q16:** the open-ended audit lists `series`/`manual` non-attended events only, with the Archive verb.
- **Q17:** round 2 keeps plan sends out of the USSD calendar; a read-only "Coming up" list is round 3.
- **Q18:** member-date sends are metered normally, with projected volume at publish and no hard cap.
- **Q19:** no officer celebrations digest in v1; backlog.
- **Q20:** round 2 pauses before the worker dispatch; the answers amend the spec and need its re-approval first.

The spec amendment and its re-approval are the next step; no code is authorised by this section.

## Plan

Goal: map the design tree for non-attended events as the life-event class and their occurrences as the anchor for
notification management, and put the whole frontier to the owner in one numbered round.

Scope: documents only - this round writes this file and nothing else. No spec edit, no code, no migration, no
mock, no commit by the seat.

Expected files: `documents/rounds/life-events-occurrence-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round, each question carrying a recommendation and its cost.
2. Every branch the tree needs before round 2's worker starts is asked now; dependent questions are deferred, not guessed.
3. The doc names the seat that wrote the round and records the owner's direct direction.
4. No spec or source file is touched; the parent presents the round and records the answers.

## Verification

`npm run verify:fast` on 2026-12-21:

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| format    | `npm run verify:fast` | pass   |
| lint      | `npm run verify:fast` | pass   |
| typecheck | `npm run verify:fast` | pass   |
| test      | `npm run verify:fast` | pass   |

gate-run 2026-12-21T18:21:50.865Z profile=fast steps=4/4 lines=4 bytes=1071

## Mock sign-off

| Surface                                   | Mock                                                | Capture                          | sha256                                                             | Signer | Date         | Verdict |
| ----------------------------------------- | --------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------ | ------ | ------------ | ------- |
| Event detail - member-date (non-attended) | `mockups/v2-events/34-event-detail-member-date.png` | n/a - mock folder is git-ignored | `3311dcc2739daaf41d50b1ceebf1ee7fa9583ae23146ced28a3bb417b214b171` | owner  | `2026-12-21` | signed  |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 1

The catalogue state `34-event-detail-member-date` in `documents/mock-claims/v2-events.json` carries
`coverage: signed`; this grill's member-date occurrences shipped in that signed state.

## Acceptance

Accepted by the owner's answers of 2026-12-21 (recorded in `## Answers`). The next step is the spec
amendment and its re-approval; no code is authorised until then.

## Review

Seat: pending - the Tier 2 reviewer verdict follows the spec amendment and the build slice; this grill
round carries no code for a reviewer to read.

## Deviations

- The owner's direction of 2026-12-21 ("why stick to birthday as a feature ... grill thoroughly on use case with
  birthday eventtype and occurrences for notification management") is the instruction for this round and is
  recorded here as the owner answering directly under AGENTS section 2, not as a seat-run substitute.
- This round supersedes the round-2 doc's `## Grill` line "No new grill" for the non-attended half. The
  answered frontier is a behavioural spec amendment and needs the spec's re-approval before the worker
  dispatch, per AGENTS section 2.
- The spec currently names "birthday occurrences" without a stored marker that selects the generator; Q1 is
  that gap, not a preference.
- Tier 2 parent-authored: the grill seat authored this document and no worker code exists in this round; the
  parent integrates the text, and the round sits at the floor the `ui/src/` and migration diff sets.
