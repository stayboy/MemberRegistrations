# Round - coming-up-placement-grill (where the read-only USSD Coming up list lives and what it lists)

|                        |                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - grill round for round 3 (`ussd-feature-blocks`); awaits the owner's answers                                  |
| Tier                   | 2 - feeds the Tier 2 build diff                                                                                     |
| Mode                   | `attended`                                                                                                          |
| Base                   | `2bd1178`                                                                                                           |
| Review rounds          | 0                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-member-notifications.md` (APPROVED 2026-12-22; this round's answers amend it) |
| Workers                | `single`                                                                                                            |
| Implementer            | parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (round doc, via the `grill-flash` seat)                       |
| Verbs this round needs | `n/a - no git writes` (the seat writes only this document; the parent commits it)                                   |

## Context

Round 3 (`documents/rounds/ussd-feature-blocks.md`) builds admin USSD feature blocks and the
read-only **Coming up** list promised in round 2's Q17. The spec says event-plan reminders are not
listed or editable on `63`/`69`, that mutes/blocks govern them, and that the read-only Coming up
list arrives in round 3 (`documents/specs/member-registrations-member-notifications.md:254-255`).
Q17 promised a read-only list covering plan sends and kept the inbox row as the open/mute path
meanwhile (`documents/rounds/life-events-occurrence-grill.md:154-156`). The round-3 doc names
placement and content as its one open item (`documents/rounds/ussd-feature-blocks.md:38-40`,
`61-65`). The following facts are the tree's ground:

- **The member menu is seven top-level domains**: `1 Offerings / 2 Activities / 3 Attendance /
4 Welfare / 5 Notifications / 6 Profile / 7 Exit` (`src/ussd/machine.ts:2698-2706`), and the
  blockable set is those seven domains (`.../member-registrations-member-notifications.md:342-352`).
- **The signed event-first flow is single-context**: `10`/`10b` event detail opens `3 Reminders`
  (or `1 Reminders` on an announcement-only non-attended event; `src/ussd/machine.ts:1333-1369`),
  `20b` pledge detail opens `2 Reminders`, `63b` already renders that member-date event's own
  read-only notices (`src/ussd/machine.ts:2056-2078`; query `src/ussd/services.ts:1034-1084`).
  Reminder editing stays on `63`/`69`.
- **Profile owns muted notifications**: `06`/`07` carry `2 Muted notifications`
  (`src/ussd/machine.ts:2491-2494`; catalogue `documents/mock-claims/ussd.json`, owner-signed
  2026-12-22). The inbox carries message rows, `0 More`, `8 Profile`, `9 Back`, `00 Main`
  (`src/ussd/machine.ts:1728-1754`).
- **Frame pressure is measurable today**: with the fixture's maximum-width names, the inbox renders
  145/182 and 111/120 characters at the two declared budgets; Profile renders 170/182 and 96/120.
  Adding a `7 Coming up` line (~13 characters with its newline) to the inbox at 120 overflows
  unless the row-name width (18 at 120) or another line moves; adding `3 Coming up` to Profile
  overflows 182 and drops a data line from the end.
- **Plan sends are materialised instances**: a revision in force materialises one
  `notification_slot_instances` row per slot and occurrence over the 90-day horizon
  (`src/repos/notification-instances.ts:22-24`); the daily `materialisePublished` sweep fills the
  horizon (`:549-586`), and the tick dispatches only `scheduled` instances (`dueInstances`,
  `:530-541`). Kinds are `announce`, `reminder`, `starts`, `last` and `change`
  (`src/schemas/notifications.ts:773-776`); a `change` instance comes from a queued change notice
  (`src/repos/notification-change-notices.ts:960-977`).
- **Dispatch gates are fixed**: channel block -> `life_event_opt_out` (member-date only) -> event
  mute (including narrowing) -> period mute -> cadence -> destination (`src/domain/notifications/skip.ts:39-96`);
  quiet hours hold `announce`/`reminder`/`last` to an opening rather than skip them
  (`src/repos/notification-deliveries.ts:560-614`), and deliveries evaluate the gates at send time
  (`:890-925`). Fan-out resolves member-date occurrences to that occurrence's member alone and
  ordinary event instances to the event audience at the occurrence date
  (`src/repos/notification-deliveries.ts:543-577`).
- **Signed drawings the frontier reads against**: `mockups/ussd/48-inbox.png` (signed 2026-12-13),
  `mockups/ussd/10-activity-detail.png` (signed 2026-12-21), `mockups/ussd/06-my-profile-regular.png`
  and `07-my-profile-non-regular.png` (signed 2026-12-22), and
  `mockups/ussd/reminders/63b-member-date-reminders.png` (signed 2026-12-22); all are recorded in
  `documents/mock-claims/ussd.json`.

## Seats

| Seat        | Picked (local) | Window | Class         | Candidate probed                                 | Basis                                                                                                                                                                                                                         |
| ----------- | -------------- | ------ | ------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | `2026-12-22`   | peak   | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | peak dispatch at 13:0x local; free OpenCode 1214 rung disabled for the day at the round-2 merge; peak grill ranking puts the cline-pass 1214 serving next; `grill-me` resolved and wrapped `grilling`, which this seat loaded |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grilling

1. **Home and entry key** - Where does Coming up live, and what key opens it? The signed event-first flow puts editing on the event (`10`/`10b` -> `63`/`63b`) and on the pledge (`20b` -> `69`); Profile is the muted-notifications home (`06`/`07` carry `2 Muted notifications`), and the member menu is the seven blockable domains. The current inbox carries rows, `0 More`, `8 Profile` and the footer; at 120 it is 111/120 with two maximum-width rows, so a fixed `7 Coming up` needs a frame trade (for example narrowing the 120 inbox row-name width from 18), while adding `3 Coming up` to Profile overflows 182 and drops a data line. Should Notifications own Coming up as a fixed `7 Coming up` action on the inbox, rather than Profile `3`, an event-screen action, or an eighth main-menu entry?

   Recommendation: Yes: Notifications owns it as a fixed `7 Coming up` action on the inbox; the mock cut records the 120 frame trade (keep two rows, `0 More` when needed, and `8 Profile`), and Profile, event screens and the main menu stay unchanged.

   Cost: re-cut `48-inbox` and `49-inbox-empty` (and the 120 inbox layout if the row-name width moves), add one state and its tests, and spend about two characters of event name per row at 120. Profile `3` fits 120 (about 108/120) but forces a data-line drop at 182, re-cuts signed `06`/`07`/`42`, and puts a schedule under a muted-notifications home. Event-screen placement cannot be the cross-event list and re-cuts `10`/`10b`/`63b`; an eighth main-menu entry breaks the seven-domain frame and every main-menu mock.

2. **Feature-block relationship** - Should Coming up follow the feature-block state of the domain that hosts it, with no new blockable key, or be its own blockable feature or eighth top-level domain? The approved set is the seven top-level domains; a blocked domain is omitted from the menu, a stale session inside it returns `error.feature_blocked` ("Not available. Ask the office.") and returns to main, and the budget reason never reaches members.

   Recommendation: Yes: hosted-domain governance; no new blockable key and seven domains stand. With Q1's home, blocking Notifications hides both the inbox and Coming up, and a stale session submitting inside Coming up receives `error.feature_blocked` and returns to main.

   Cost: officers cannot turn off the inbox while keeping the schedule visible without blocking both. Splitting Coming up into its own blockable feature would add an eighth key to the feature-block contract, menu, fixtures, mocks and tests; keeping it under the host leaves the contract and budget story unchanged.

3. **Source and horizon** - Should Coming up read the materialised `notification_slot_instances` rows that are `scheduled` and future, or recompute sends from the in-force plan at read time? Materialisation creates one instance per slot and occurrence over the 90-day horizon, the daily maintenance sweep fills the horizon, and dispatch consumes only `scheduled` instances. Should the list read those materialised rows, active events only, and show no separate horizon caption?

   Recommendation: Yes: read materialised `scheduled` instances with `send_at >= now()` on active events, within the existing 90-day materialisation horizon, with no extra caption; the screen title alone carries the view.

   Cost: a plan send beyond 90 days (for example a birthday notice ten months out) does not appear until daily materialisation brings it inside the horizon; a member checking far ahead sees only what is queued. Recomputing from the plan would show farther ahead but duplicate slot resolution and audience logic and could list sends that are not actually queued; naming "Next 90 days" adds a line that costs rows at 120.

4. **Whose sends only** - Should the list contain only the caller's own targeted sends: ordinary event instances where the caller matches the event audience at the occurrence date (or event start), and member-date occurrences whose `member_id` is the caller, never another member's occurrence and never a guardian-linked dependent's own notices; active events only? Guardian routing is a delivery detail, not an invitation to show another person's notices.

   Recommendation: Yes: caller-only and own-targeted exactly as fan-out resolves them; ordinary audience-matched instances plus the caller's own member-date occurrences, no dependents and no cancelled or archived events.

   Cost: the read query resolves the audience for candidate events and checks `event_occurrences.member_id` for member-date events, reusing the audience and occurrence helpers and adding tests for a second member's birthday and a guardian link. Listing all active event instances would be cheaper but publishes another member's member-date date and sends for events the caller is outside, which section 6 treats as a disclosure; including dependents widens scope and confuses whose preferences apply.

5. **Which sends appear** - Should Coming up list every scheduled plan kind: `announce`, `reminder`, `starts` and `last`, with member-date `announce`/`reminder` notices included, plus any future scheduled `change` notice; leave pledge reminders and member-added event reminders to their editable `69`/`63` screens, and show no past or sent history?

   Recommendation: Yes: all scheduled plan instances addressed to the caller, including member-date notices and queued change notices, and no pledge or member-added rows.

   Cost: change notices need one more label and test; merging pledge or member-added reminders would duplicate rows that already have write flows on `69`/`63` and mix editability into a read-only list. Excluding change notices would hide a queued cancellation or update from the same upcoming view.

6. **Row content and date basis** - What does one row show? Channels vary by slot content, the caller's reachable destinations and channel blocks, and one plan slot can target several channels; adding channels or a clock time would not fit three rows at 182 or two at 120 beside the event name and kind. Should each row show only the event name (truncated to a per-budget width), the kind label and the scheduled date, with the date being `send_at`'s UTC calendar date (the same date the later inbox row carries via `messageDate`) and no channels or time?

   Recommendation: Yes: event, kind and scheduled date only, using `send_at`'s UTC calendar date; the mock cut fixes the per-budget event width so the longest kind label (`Last call`) and a cross-year compact date still fit three rows at 182 and two rows at 120.

   Cost: the member cannot tell from Coming up whether the church will send by SMS, email, WhatsApp or inbox only, and will learn that when the message arrives or from an event's plan; showing channels would force one or two rows per screen and long channel labels. Showing time or `delivery_at` adds width and still cannot predict send-policy or quiet-hour shifts at display time.

7. **Preference filtering** - Should Coming up show what would actually reach the caller under their preferences at each send's own instant, or the raw plan? Dispatch checks channel block, member-date `life_event_opt_out`, event mute (including narrowing), period mute, cadence and destination in fixed order, and quiet hours hold `announce`/`reminder`/`last` to an opening rather than skipping them. Should the list apply those skip gates at each scheduled send's instant, drop a row whose event is muted then, whose member-date stream is opted out then, whose cadence filters it for that occurrence/event frame, or that has no reachable unblocked destination; omit blocked channels; and keep a quiet-hour-held row on its slot date?

   Recommendation: Yes: evaluate the existing skip gates at each scheduled send's instant using shared helpers, drop rows that would be skipped, omit blocked channels, and keep quiet-hour-held rows on their slot date with no muted or held marker.

   Cost: the read query must reuse destination resolution, cadence context and skip evaluation with tests for a mute or block expiring before versus after the send, period mutes, cadence frames and no destination; raw plan rows are cheaper but promise sends dispatch will skip. A "muted" marker would cost row width and page size, and predicting a quiet-hour date shift is volatile because preferences can change before the send.

8. **Ordering and paging** - Should rows list soonest first by `send_at` (deterministic tie-break by event name, kind and instance id), paged with `0 More` at the existing notification page sizes (three rows at 182, two at 120), with no total count in the heading?

   Recommendation: Yes: chronological ascending by scheduled instant, deterministic ties, `0 More` paging at the existing notification page sizes, and a plain `Coming up` heading without a total.

   Cost: a busy calendar yields several pages within the 90-day horizon and needs the `0 More` page state; capping at one screen would hide scheduled sends and break the "coming up" promise; a total count spends heading characters at 120 and must be recomputed after filtering.

9. **Interaction** - Should Coming up be strictly read-only: rows as plain non-selectable display lines with no numeric row keys or row actions, accepting only `0 More`, `9 Back` and `00 Main`; or should selecting a row open that event's detail or reminder screen or an inbox row? An unsent plan instance has no `notification_messages` row to open (one is written at fan-out), so "open the inbox row" cannot be the row action.

   Recommendation: Yes: pure read-only display rows with no row selection and no write; only paging and navigation accept input. Muting or lifting stays on the event/pledge screens and Profile, and the inbox keeps open/read/mute for delivered messages.

   Cost: a member who sees an unwanted send must leave Coming up and find the event or Profile to mute it. Opening the event from a row would add event resolution, a back stack and more mock states; opening an inbox row is unavailable before fan-out, so leaving the rows inert keeps the list literally read-only.

10. **Naming and copy** - Should the screen title be `Coming up` (the Q17 phrase), with row labels `Notice` for `announce` (matching `63b`'s `Notice`), `Reminder`, `Starts`, `Last call` and `Change` for a scheduled change notice, and no counts or status words beyond the row itself?

    Recommendation: Yes: title `Coming up`; row labels `Notice`, `Reminder`, `Starts`, `Last call` and `Change`; glossary entries carry both full and short forms.

    Cost: new glossary keys and mock copy plus the copy checks; reusing the existing narrowing labels yields lowercase `announcements`/`last call` and conflicts with `63b`'s `Notice`. Renaming later is spec-first and re-cuts the drawing.

11. **Empty state** - Should an empty list render `Coming up` followed by `Nothing coming up`, with only the standard `9 Back` and `00 Main` footer and no shortcut or explanation?

    Recommendation: Yes: `Coming up` + `Nothing coming up`, standard footer only, no link to Activities or Profile.

    Cost: one glossary key and one empty mock state; reusing `notifications.empty` ("No messages") blurs inbox messages with scheduled sends, and an extra shortcut costs an action line at 120.

12. **Drawings before build** - Should the attended round cut and get owner signatures on the touched and new drawings before the worker dispatches: re-cut `48-inbox` and `49-inbox-empty` with the Coming up action (and the 120 frame if the row width moves), a populated Coming up screen, and its empty state, with no section 17 auto-sign?

    Recommendation: Yes: cut and sign those drawings before the worker builds; the mock set is the same one the round-3 plan already names, now with the Coming up states added.

    Cost: one mock-builder pass plus owner signature time before the slice dispatch; building without the signed states is a P1 mock-parity finding at review, and a later re-cut of the inbox would reopen the placement.

## Plan

Goal: map the placement and content design tree for the read-only USSD Coming up list, and put the whole frontier to the owner in one numbered round with a recommendation and cost per question.

Scope: documents only - this round writes this file and nothing else. No spec edit, no source or test edit, no mock cut, no catalogue entry, no commit by the seat.

Expected files: `documents/rounds/coming-up-placement-grill.md`.

Acceptance criteria:

1. The frontier is one numbered round covering placement/home, feature-block relation, source and horizon, targeting, included sends, row content, preference filtering, ordering and paging, interaction, copy, empty state and drawings.
2. Every question carries a recommendation and a cost, and rests on a file, a signed drawing or a spec line.
3. The seat writes only this document; the parent presents the round and records the answers.
4. The verification section carries a real gate-run signature line.

## Verification

`npm run verify:fast` once in this worktree (`feat/ussd-feature-blocks`, at `0c91f3f` = the brief's `2bd1178` plus the parent's gates-named round-doc commit; this document is written after the run and is markdown only):

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| format    | `npm run verify:fast` | PASS   |
| lint      | `npm run verify:fast` | PASS   |
| typecheck | `npm run verify:fast` | PASS   |
| test      | `npm run verify:fast` | PASS   |

gate-run 2026-12-22T13:08:06.411Z profile=fast steps=4/4 lines=4 bytes=911

## Acceptance

| Criterion | Met | Evidence                            | Verdict                     |
| --------- | --- | ----------------------------------- | --------------------------- |
| AC1       | yes | `## Grill`, Q1-Q12                  | OPEN - awaits owner answers |
| AC2       | yes | every Q has Recommendation and Cost | OPEN - awaits owner answers |
| AC3       | yes | `## Context`, `## Seats`            | OPEN - awaits owner answers |
| AC4       | yes | this file is the round's only write | OPEN - awaits owner answers |

The round is the seat's; the owner's answers settle the frontier, then the spec is amended and
re-approved before any code, mock or catalogue work depends on them.

## Review

Seat: consistent - this doc is a grill round, not an implementation: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change or code change is claimed until the owner answers. The Tier 2 review of the build follows the slice.

## Mock sign-off

This round writes no drawing itself; the signed mocks its frontier rests on are named here so R6
resolves when the build's diff touches them:

| Mock                                                   | State                 | Coverage          | Basis                                                               |
| ------------------------------------------------------ | --------------------- | ----------------- | ------------------------------------------------------------------- |
| `mockups/ussd/48-inbox.png`                            | inbox                 | signed 2026-12-13 | Notifications inbox placement Q1 proposes extending with the action |
| `mockups/ussd/10-activity-detail.png`                  | activity-detail       | signed 2026-12-21 | event-first editing home the list leaves unchanged                  |
| `mockups/ussd/06-my-profile-regular.png`               | my-profile-regular    | signed 2026-12-22 | Profile muted-notifications home Q1 keeps separate                  |
| `mockups/ussd/reminders/63b-member-date-reminders.png` | member-date-reminders | signed 2026-12-22 | read-only member-date notices already shown on the event screen     |

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 1

## Mock parity

n/a - no mock compared; this round changes no surface.

## Deviations

- Tier 2 parent-authored: the `grill-flash` seat wrote the round doc; no worker slice is authorised by this grill and no spec, source, mock or catalogue file is touched.
- Base row names the brief's `2bd1178`; the worktree HEAD also carries the parent's gates-named commit `0c91f3f` (which touched only `documents/rounds/ussd-feature-blocks.md`).
- The mock drawings are git-ignored and not present in this worktree; the sign-off rows resolve against `documents/mock-claims/ussd.json` as the R6 rule requires.
