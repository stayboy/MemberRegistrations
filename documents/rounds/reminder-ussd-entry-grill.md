# Round - reminder-ussd-entry-grill (where reminders are found and set in USSD, and where the life-event opt-out lives)

|                        |                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner answered 2026-12-22; spec amendment + re-approval next                                             |
| Tier                   | 2                                                                                                                   |
| Mode                   | `attended`                                                                                                          |
| Base                   | `19c1cb2`                                                                                                           |
| Review rounds          | 0                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED 2026-12-21; this round's answers amend it) |
| Workers                | `single`                                                                                                            |
| Implementer            | parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, via the `grill-flash` seat)                                |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                   |

## Context

The owner's direction of 2026-12-21 rejects the spec's placement of reminders under Settings - "notion of
settings for users not best; finding events and setting or disabling reminders best works" - and signed the
event-first mock flow. This round maps the design tree that redirect leaves open, before the worker's USSD half
is re-pointed.

What the tree stands on, as the frontier needs it (read, not assumed):

- **The reminder settings screen the spec names is the pre-existing one.** `src/ussd/machine.ts:1723-1738`
  renders `1 Muted items / 2 Blocked / 3 Reminders / 4 Quiet hours / 5 Life events`, reached from the inbox's
  `8 Alert settings` (`machine.ts:1622-1623`; label at `src/ussd/glossary.ts:197`). The **signed** drawing
  `mockups/ussd/55-settings.png` (2026-12-13) shows only `1 Muted items / 2 Blocked channels` - it never had a
  reminder, quiet-hours or life-event line. Lines 3-5 are the round-2 slice's addition, not a signed state.
- **The event-first drawings are signed (2026-12-21).** `10-activity-detail` gains `3 Reminders`
  (detail currently offers only Give and Attendance, `machine.ts:2581-2594`);
  `20-my-pledges` becomes "Pick one to open"; `20b-pledge-detail` adds `1 Pay now / 2 Reminders` (today a pick
  goes straight to `pledges.confirm`, `machine.ts:3526-3535`); `reminders/63` is the single-event reminder
  screen with `4 Add a reminder / 5 Quiet hours / 6 Mute this event`; `reminders/69` is one pledge's rows with
  `4 Add a reminder`; `reminders/70` is quiet hours.
- **The signed quiet-hours drawing has a different shape from the slice.** `70` is one screen -
  `1 From 21:00 / 2 For 3 hours (1-4) / 3 Turn on`; the slice has `notifications.quiet` (Set/Stop) ->
  `quiet_start` (HHMM) -> `quiet_hours` (1-4) (`machine.ts:2013-2053`).
- **The add flow the slice built is context-free.** `8 Add reminder` on the list opens a kind chooser
  (`notifications.reminder_kind`: pledge or event), then a pledge picker or an event picker
  (`machine.ts:1890`, `4528-4531`, `4643-4860`); the signed `65` is one screen - a typed date, a channel list,
  `0 Save` - with the context already known.
- **Non-attended events are in the Activities query unfiltered.** `activitiesBetween` joins
  `event_occurrences` with no `event_type` or `member_id` predicate (`src/ussd/services.ts:212-223`) and filters
  only by the event's audience (`231-250`), so a member-date event's per-member occurrences would be listed to
  every member who matches that event's audience, each opening a detail whose `1 Attendance summary` a
  non-attended event refuses. The member-added reminder picker already excludes member-date events
  (`services.ts:907`), matching Q17.
- **The persistent `life_event_opt_out` and quiet hours have no member or officer surface left** once the
  settings lines go: the officer panel shows mutes and blocks only (`ui/src/pages/MemberNotificationsPanel.tsx`),
  and both fields are settable over `PATCH` (`src/schemas/notifications.ts:872`).
- **The spec text that says otherwise** - "Alert settings gains `3 Reminders` ... across their pledges"
  (`documents/specs/member-registrations-member-notifications.md:193-207`), quiet hours and
  `life_event_opt_out` "settable in USSD Alert settings" (`220-236`), User Story 28's "one USSD list" (`89`) -
  is what these answers amend.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                        | Basis                                                                                                                                                                                        |
| ----------- | -------------- | -------- | ------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-21`   | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | parent dispatch at 20:00 local (out of peak since 18:00); off-peak grill ranking leads the 1017 rung (owner, 2026-12-21); `grill-me` resolved and wrapped `grilling`, which this seat loaded |

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1017 (off-peak) - skill: grilling

❓ **Q1** - **Event-first is the only entry**: the spec's calendar is one list under Alert settings, "their upcoming pending pledge reminders across their pledges" plus member-added rows. The signed flow instead enters from the context: `04 Offerings -> 3 My pledges -> 20b -> 2 Reminders` for a pledge, and `Activities -> 10 -> 3 Reminders` for an event. Should the settings entry and the context-free choosers disappear entirely?

➡️ Yes: reminders are only reached from the thing they belong to - `69` for a pledge's rows, `63` for an event's member-added rows - and the aggregate list, its `3 Reminders` settings line and the `reminder_kind`/`reminder_event` choosers are deleted. The spec's USSD bullet, User Story 28's "one USSD list", and Q17's "inbox is the open/mute path" wording are amended to say so.

Cost: three spec passages amended and re-approved, five USSD states re-pointed or deleted and two test blocks rewritten (about 1-1.5 days with the review), and a member loses any "show me everything you will send me" view until round 3's read-only Coming up list - the very thing the aggregate list half-provided.

❓ **Q2** - **What is left in Alert settings**: the signed `55-settings.png` has only `1 Muted items / 2 Blocked channels`, entered from the inbox's `8 Alert settings`. If reminders, quiet hours and life-event notices all leave it, does the screen survive unchanged as the mute/block recovery surface?

➡️ Yes: `55` stays exactly as signed - muted items and blocked channels only - and the inbox keeps `8` as its entry. It is still needed: `6 Mute this event` on `63` and `2 Mute this event` on an inbox row write mutes, and someone must be able to see and lift them. The title stays "Alert settings" this round.

Cost: nothing to build beyond deleting the three added lines; a member who wants quiet hours has to find an event first (Q3), and retitling the screen to something honest like "Mutes and blocks" voids `55`'s signature, so it waits for a round that is re-cutting the drawing anyway.

❓ **Q3** - **Quiet hours' home**: the signed `63` offers `5 Quiet hours`, and `70` draws the window - but quiet hours is one global window that also governs pledge reminders, and a member who only has a pledge may never open an event's reminder screen.

➡️ Yes: `63`'s `5 Quiet hours` is the primary path (as drawn), and `69` gains the same `5 Quiet hours` line so a pledge-only member reaches it; both open the same `70`. The settings screen does not regain it.

Cost: `69` is re-cut with a fifth line, which voids the owner's 2026-12-21 signature on `69` through `target` until it is re-signed (half a mock cycle), plus one parent edge and one test. The alternative - `63` only, as drawn - costs nothing now and leaves a member with a pledge but no findable event unable to set the window at all.

❓ **Q4** - **Where the persistent life-event opt-out lives, and how it is reached**: `life_event_opt_out` is the one persistent stop in v1 and it gates member-date sends only. With Settings out, it has no home. The candidates are: **(a)** the member's own member-date event - the birthday appears in Activities as their occurrence and its reminder screen carries `1 Stop birthday notices` (read-only plan rows beside it); **(b)** the birthday notice's own item screen, which gains `3 Birthday notices: off`; **(c)** one line kept on the notifications settings screen; **(d)** a switch on Profile.

➡️ (a): the member finds their birthday event like any other event and disables its notices there, which is exactly the owner's rule - find the event, set or disable its reminders - and it is the only option that also gives the member the date of their own occurrence. It does not reintroduce a settings notion.

Cost: the Activities filter and a non-attended detail variant are needed anyway (Q5), and this adds a member-date variant of `63` with the toggle and a read-only notice list - two drawings and their catalogue entries through the protected-writer seat plus a §10a review (about 2-3 days, mostly mock and review). Option **(b)** is the cheap fallback: one drawing, no path work, but the opt-out is discoverable only after a notice has already arrived, and a first-year member cannot pre-empt it. **(c)** voids `55` and reintroduces the surface the owner rejected; **(d)** voids `06`/`07`.

❓ **Q5** - **What Activities shows now that events are the entry**: as written, every active event's occurrences are listed to its audience, so a member-date event's per-member occurrences would be shown to everyone in the audience (each member's birthday date, one row per member), and opening one offers an attendance summary that a non-attended event refuses.

➡️ Yes: `series`/`manual` non-attended events keep listing their occurrences (an Early Bird Sunday belongs in "what is on"), a `member_date` event lists **only the caller's own** occurrence, and the detail for a non-attended event drops `1 Attendance summary` and keeps `2 Give to an offering` / `3 Reminders`.

Cost: a `member_id` predicate on the Activities query and a non-attended detail state with its drawing (about 1 day plus the mock). Leaving it as written is not an option to weigh: it publishes one member's birthday date to the whole audience, which AGENTS section 6 treats as a disclosure, not a bug to backlog.

❓ **Q6** - **Does the opt-out need its own signed mock state before the worker builds?**: every new screen or variant here would be built without a drawing, and `63`/`69` re-cuts void signatures already given.

➡️ Yes: each new or changed screen gets a drawing the owner signs before the worker's USSD slice lands, and a re-cut of a signed state goes through `target` and is re-signed; this is an attended round, so §17's auto-sign is not available.

Cost: one mock-builder dispatch (about half a day) and the owner's signature time; a state built without a drawing is a P1 at review under the mock parity rule, and the baseline capture for it does not exist until its entry is added.

❓ **Q7** - **`6 Mute this event` on the event reminder screen**: the signed `63` offers it, the slice does not implement it, and the mute vocabulary (30/90/365 days) lives on an inbox row today.

➡️ Yes: `6` opens the existing duration screen and returns to `63`, whose line then reads `6 Notices off until <date>` (the lift stays on the existing `notifications.muted` screen, reachable the same way as any mute); muting stays timed, and the persistent stop for a member-date event is Q4's opt-out, not a 365-day mute.

Cost: one parent edge, a muted rendering of `63` that needs its own drawing or is deferred with a note, and one test. Dropping `6` from the build until a later round is cheaper but contradicts the drawing the owner signed.

❓ **Q8** - **The add flow's shape**: the slice asks kind -> pledge-or-event -> date -> channel; the signed `65` is one screen - date typed above, channel list below, `0 Save` - with the context already known from the entry.

➡️ Yes: adopt `65` as drawn, with the event or pledge preselected by the screen the member came from; delete `notifications.reminder_kind` and `notifications.reminder_event`.

Cost: the add branch is rewritten and its tests with it (about 1 day), and a member can no longer add a reminder to an event they cannot reach - which is the intended consequence of Q1, not a regression to fix.

❓ **Q9** - **Two lists, two caps, and the copy between them**: pledge rows are capped five per pledge and member-added rows five per member per event, and each now has its own screen. Does either list show the other's rows, and what does the refusal say?

➡️ Yes: each screen shows only its own rows - `69` the pledge's, `63` the event's - the refusal names the scope ("at most 5 live reminders for this pledge" / "for this event"), and the ledger keeps both kinds in one table as the spec already says.

Cost: two glossary strings and two refusal tests; the cost of not doing it is a member reading "at most 5 reminders" on a screen that already shows three of another kind.

❓ **Q10** - **The officer half of "settable by officers at the member's request"**: the spec says officers may set both quiet hours and the opt-out; the officer member panel shows mutes and blocks only and both fields are `PATCH`-only.

➡️ Yes, API-only this round: no officer control ships, the operational route stays `PATCH` at the member's request, and a backlog line names the panel control. The member self-serves in USSD, which is where v1 puts self-service.

Cost: the officer cannot see or set the flag in the UI, so a phone request depends on someone with API access; adding the control is 1-2 days plus a mock and a UI review, and it belongs to the officer-surface round rather than this slice.

❓ **Q11** - **A pledge detail screen**: `20b` inserts a screen between the pledge list and "Pay now", so a pick no longer pays directly.

➡️ Yes: add `pledges.detail` (`1 Pay now / 2 Reminders`), with `1` opening today's confirm screen unchanged; `2` opens `69`. The list's pick opens the detail.

Cost: one new state and its parent edges, the pledge flow's tests re-pointed, and one extra keystroke on every payment - the price of giving reminders a place that is not Settings.

❓ **Q12** - **Sequencing against the approved spec and the paused slice**: these answers change behaviour the approved spec states, and the worker's slice is uncommitted in this worktree with its migration and tick half built.

➡️ Yes: the answers amend the spec (USSD bullet, the two "settable in USSD Alert settings" clauses, User Story 28, Q17's note, Testing Decisions) and take the re-approval §2 requires, then the worker re-points the USSD states on this same branch. The migration, tick and quiet-hours hold logic are unaffected and stay.

Cost: a spec review and re-approval (about half a day, `reviewer-pro` off-peak leading `0813`), and the slice idles meanwhile; the alternative is a worker building a flow the owner has already replaced.

**Not in this round's frontier** (they hang off answers above, so they wait): the round-3 "Coming up" list's content and placement, the officer celebrations digest, an explicit officer-triggered broadcast, and per-ministry member-date events. The birthday-vs-anniversary field split is settled (Q1-Q2 of `life-events-occurrence-grill`).

## Answers

Answered by the owner, 2026-12-22. The owner's exact words: "Q2: honest opinion, event notifications are muted
by the user. profile of user, should contain all muted notifications. restructure to fit user behaviour / all
other yes".

| Question   | Answer                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------- |
| Q1, Q3-Q12 | Yes - accepted as recommended                                                                |
| Q2         | No - **not** as recommended. Muted notifications belong to the member's Profile (see below). |

**Q2, the owner's decision:** the profile of the user should contain all muted notifications, restructured to fit
user behaviour - so Profile is the home for muted items and blocked channels, and the Alert settings home as drawn
does not stand.

Settled decisions carried into the spec amendment:

- **Q1:** reminders are entered from the thing they belong to - `69` for a pledge's rows, `63` for an event's
  member-added rows; the aggregate list, the settings `3 Reminders` line and the `reminder_kind`/`reminder_event`
  choosers go.
- **Q2 (owner's direction):** Profile is the home for all muted notifications - muted items and blocked channels -
  and the inbox's Alert settings home does not stand.
- **Q3:** quiet hours is reached from `63` as drawn and from `69` (a fifth line); both open `70`; settings does not
  regain it.
- **Q4:** the persistent `life_event_opt_out` lives on the member's own member-date event and its reminders screen;
  option (a) as recommended.
- **Q5:** `series`/`manual` non-attended occurrences stay in Activities; a `member_date` event lists only the
  caller's own occurrence; a non-attended detail drops the attendance summary and keeps Give and Reminders.
- **Q6:** every new or changed screen gets a signed drawing before the worker's USSD slice; a re-cut goes through
  `target` and is re-signed (attended round, no §17 auto-sign).
- **Q7:** `6 Mute this event` on `63` opens the existing duration screen and returns to a muted `63`; the lift stays
  on the existing muted screen.
- **Q8:** the add flow adopts `65` as drawn - one screen, typed date, channel list, `0 Save` - with the context
  preselected; the kind and event choosers go.
- **Q9:** each screen lists only its own rows; the cap refusal names its scope (per pledge / per event); one ledger
  table keeps both kinds.
- **Q10:** officer surface stays `PATCH`-only this round, with a backlog line for the panel control.
- **Q11:** a `pledges.detail` screen (`1 Pay now / 2 Reminders`) sits between the list and the confirm.
- **Q12:** the answers amend the spec and take the §2 re-approval, then the worker re-points the USSD states on this
  branch; the migration, tick and quiet-hours hold logic stay.

**Q2's settled direction, with the consequences this round already mapped** (notes for the spec amendment, not new
questions): `mockups/ussd/55-settings.png` no longer describes a live home - the catalogue entry is retired or
retargeted by the mock round rather than silently dropped, and its 2026-12-13 signature does not carry over. The
signed Profile states `06-my-profile-regular.png` and `07-my-profile-non-regular.png` (2026-12-13) are re-cut to
carry the muted-notifications entry and are re-signed by the owner. The parent edges move from
`notifications.settings` to `profile`, and `notifications.muted_items`, `notifications.blocked`, `notifications.mute`
and the block screens keep their drawings and re-parent there; mutes written inline (`6 Mute this event` on `63`,
`2 Mute this event` on an inbox row) are seen and lifted in Profile. The spec's N-11 wording that names Alert
settings, and the inbox's `8` entry, are amended with the reminder bullet Q1 and the quiet-hours clauses Q3 already
change. Q3's quiet-hours home and Q4's opt-out home are unaffected by Q2.

The spec amendment and its re-approval are the next step; no code is authorised by this section.

## Plan

Goal: map the design tree around USSD reminder entry and the persistent life-event opt-out now that Settings is out, and put the whole frontier to the owner in one numbered round.

Scope: documents only - this round writes this file and nothing else. No spec edit, no code, no migration, no mock cut, no catalogue entry, no commit by the seat.

Expected files: `documents/rounds/reminder-ussd-entry-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round; every question carries a recommendation and its cost.
2. Every branch that blocks re-pointing the USSD slice is asked now: entry, settings residue, quiet hours, life-event opt-out and its path, the Activities leak, mock states, mute, the add flow, the two caps, the officer surface, the pledge detail, and sequencing.
3. The doc grounds each question in a file, a signed drawing or a spec line, and names the seat that wrote it.
4. No spec, source, mock or catalogue file is touched by the seat; the parent presents the round and records the answers.

## Verification

`npm run verify:fast` once in this worktree (branch `feat/member-reminder-calendar`, cut from `19c1cb2`, carrying the worker's uncommitted round-2 slice):

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| format    | `npm run verify:fast` | PASS   |
| lint      | `npm run verify:fast` | PASS   |
| typecheck | `npm run verify:fast` | PASS   |
| test      | `npm run verify:fast` | FAIL   |

The failing test is `tests/meta/events-implementation.test.ts > the events implementation ledger > carries one row for every in-scope state`: the ledger has no rows for the three signed `v2-events` states `33-event-create-non-attended`, `34-event-detail-member-date`, `35-open-ended-events` that the mock round added (`1 failed | 159 passed | 1 skipped` files; `1 failed | 1993 passed | 82 skipped` tests). It is the mock round's ledger gap, not this document: no source, catalogue or ledger file is touched by this round. Recorded as the tree's state at the gate, not as a result this round claims.

gate-run 2026-12-21T20:08:40.361Z profile=fast steps=3/4 lines=28 bytes=2258

## Acceptance

| Criterion | Met | Evidence                            | Verdict                      |
| --------- | --- | ----------------------------------- | ---------------------------- |
| AC1       | yes | `## Grill`, Q1-Q12                  | ACCEPTED (owner, 2026-12-22) |
| AC2       | yes | Q1-Q12 name the blocking branches   | ACCEPTED (owner, 2026-12-22) |
| AC3       | yes | `## Seats`, `## Context` citations  | ACCEPTED (owner, 2026-12-22) |
| AC4       | yes | this file is the round's only write | ACCEPTED (owner, 2026-12-22) |

The round is accepted: the owner's answers are recorded under `## Answers`. The remaining step is theirs to
sequence - the answers amend the spec and take the §2 re-approval before any code moves.

## Review

Seat: consistent - this doc is a grill round, not an implementation: its Implementer row (`parent ollama-cloud/deepseek-v4.1-flash:1017`, the round doc via the `grill-flash` seat) records the dispatch as it ran. The Tier 2 review this doc rides with is recorded in `documents/rounds/member-reminder-calendar.md` (`## Review`): **ACCEPT** by `ollama-cloud/mistral-large-4` (off-peak `reviewer-pro` first rank after build `0813`'s 2026-12-22 retirement), independent of the worker `ollama-cloud/deepseek-v4.1-flash:1214`; it contradicts neither this doc's Implementer row nor its recorded answers.

## Mock sign-off

This round writes no drawing itself; the signed mock its frontier (Q1-Q2, the event-first entry) rests on is named here so R6 resolves in the build's diff:

| Mock                                            | State           | Coverage          | Basis                                    |
| ----------------------------------------------- | --------------- | ----------------- | ---------------------------------------- |
| `mockups/ussd/reminders/63-event-reminders.png` | event-reminders | signed 2026-12-21 | event-first entry the round maps (Q1-Q2) |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 1

## Mock parity

n/a - no mock compared; this round changes no surface.

## Deviations

- The owner's direct direction of 2026-12-21 ("notion of settings for users not best; finding events and setting or disabling reminders best works", then "take it to the grill" on the opt-out's home) is the instruction for this round and is recorded as the owner answering under AGENTS section 2; the frontier below is the seat's own.
- The round-2 doc records that an earlier `grill-flash` dispatch of that round was cut at the 18:00 window boundary on the cline-pass 1017 rung; this is a fresh dispatch at 20:00 local on the off-peak leading rung `ollama-cloud/deepseek-v4.1-flash:1017`, not a continuation of it.
- The slice under test is the worker's uncommitted round-2 half; the gate run above therefore reports on that tree, not on `19c1cb2` alone.
- Tier 2 parent-authored: the round doc is the parent's committed record of the `grill-flash` seat's round; the Tier row is 2 because R4's floor reads the Tier 2 `src/db/migrations.ts` build in the same diff, whose code is `member-reminder-calendar`'s worker slice, not this round's.
