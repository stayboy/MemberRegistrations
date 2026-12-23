# Round - coming-up-placement-grill (where the read-only USSD Coming up list lives and what it lists)

|                        |                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED - owner answered 2026-12-22; spec amendment + re-approval next                                             |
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

| Criterion | Met | Evidence                            | Verdict                      |
| --------- | --- | ----------------------------------- | ---------------------------- |
| AC1       | yes | `## Grill`, Q1-Q24, `## Answers`    | ACCEPTED (owner, 2026-12-22) |
| AC2       | yes | every Q has Recommendation and Cost | ACCEPTED (owner, 2026-12-22) |
| AC3       | yes | `## Context`, `## Seats`            | ACCEPTED (owner, 2026-12-22) |
| AC4       | yes | this file is the round's only write | ACCEPTED (owner, 2026-12-22) |

The round is the seat's; the owner's answers settle the frontier, then the spec is amended and
re-approved before any code, mock or catalogue work depends on them.

## Review

Seat: consistent - this doc is a grill round, not an implementation: its Implementer row records the parent dispatch to the grill-flash seat, and no worker slice, spec change or code change is claimed; the owner answered 2026-12-22 and the spec amendment and re-approval follow. The Tier 2 review of the build follows the slice.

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

## Re-grill (silent bulk blocking, 2026-12-22)

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grilling

Skill discipline: this seat loaded `grill-me` (which wraps `grilling`) for this round and keeps the same loaded `grilling` method for this re-grill; no answers are recorded here - Q1-Q12 remain unanswered. The owner's 2026-12-22 direction (`documents/specs/member-registrations-member-notifications.md:340-353`, change log `:484-488`) changes feature blocks: blocked USSD menus go silent with no notice, `error.feature_blocked` is deleted, a stale session inside a blocked domain or any child returns silently to the main menu, blocking moves to the web portal, is bulk-capable (multiple domains, one required reason, one audit row per domain), and blocking a parent domain blocks all children. The original Q1-Q12 above are preserved byte-identical; this section re-maps the frontier.

### What stands and what changes

- **Stands unchanged:** Q3 (materialised 90-day instances), Q4 (caller-only targeting), Q5 (which plan sends appear), Q6 (row content and date basis), Q7 (preference filtering), Q8 (row ordering and paging), Q10 (naming and copy), and Q11 (empty state). None depends on the deleted notice screen, the web-portal UI or parent cascade.
- **Q12 (drawings before build) stands in substance:** the Coming-up drawings (inbox re-cut, populated list and empty state) still need owner signatures before worker dispatch, but the round-3 feature-block mock set drops the deleted `error.feature_blocked` notice and adds no Coming-up blocked state (Q16 below).
- **Q2 changes (re-posed as Q13):** the original recommendation assumed `error.feature_blocked`; under the owner direction the stale-session behaviour is silent return to main with no notice, no domain name and no reason, and blocking a parent domain cascades to all children. The host-domain principle (no new blockable key) is retained; the stale-session behaviour is re-posed.
- **Q1 changes in its entry-visibility consequence (re-posed as Q14):** the placement recommendation (Notifications inbox, `7 Coming up`) stands, but a blocked Notifications domain now removes the whole domain and all its children silently, and the main menu renumbers remaining keys; the inbox entry and Coming up are unreachable while blocked. Whether a fallback entry exists is new frontier.
- **Q9 changes in its interaction and paging consequence (re-posed as Q15):** pure read-only rows still stand, but with silent return a stale session inside Coming up - including a member pressing `0 More`, `9 Back`, `00 Main` or any row input - goes to the main menu with no notice and discards the page state; there is no `error.feature_blocked` copy or screen.
- **Bulk web-portal blocking** does not add a member-USSD surface or a new blockable key; its only Coming-up consequence is the parent-cascade and audit behaviour covered by Q13 and the mock set in Q16.

### Re-grill frontier

13. **Host-domain governance and silent stale sessions** (re-poses Q2) - Should Coming up stay a child of the Notifications domain, with no new blockable key, so a Notifications block cascades to it and a stale session submitting anywhere inside Coming up (including `0 More`, `9 Back`, `00 Main`) returns silently to the main menu with no notice, domain name or reason? Bulk blocking from the web portal selects top-level domains only (one required reason, one audit row per domain); keeping Coming up as a child means it rides Notifications' block without its own picker entry or audit row.

    Recommendation: Yes: hosted-domain governance; the seven top-level blockable keys stand; a Notifications block hides Coming up as a child and any stale input returns silently to main with no `error.feature_blocked` state, copy, field or mock.

    Cost: members and support cannot tell from USSD why Coming up vanished, and mid-session keypresses jump to main; splitting Coming up into its own blockable key or child domain would require an eighth picker entry, an audit row per Coming up block, a separate block-state check and spec/wire changes. Silent return also means no Coming-up copy can explain the block, by design.

14. **Entry visibility when Notifications is blocked** (re-poses Q1's host consequence) - With Q1's home and Q13's governance, blocking Notifications omits `5 Notifications` from the member menu and renumbers the remaining keys (`6 Profile` becomes `5 Profile`, `7 Exit` becomes `6 Exit`); the inbox's `7 Coming up` action disappears with the inbox, and no Profile or main entry offers Coming up while Notifications is blocked. Should Coming up have no fallback entry outside its host domain, and should the menu show only the renumbered remaining domains with no placeholder for the blocked one?

    Recommendation: Yes: one entry under Notifications; no fallback entry in Profile or main; blocking Notifications removes the entry and renumbers keys silently; a stale session in the inbox or Coming up returns to the renumbered main menu.

    Cost: a member who wants to see only the schedule while the inbox is blocked cannot reach it, and support cannot point to a visible path; adding a Profile or main fallback would need its own block check, a second entry and mock, and would weaken parent cascade. If Q1 is later answered as Profile, the same single-host rule applies to Profile's block instead.

15. **Interaction, copy and paging under silent return** (re-poses Q9) - Should Coming up stay pure read-only with only `0 More`, `9 Back` and `00 Main` accepting input, and leave block handling entirely to the global handler: any input on a stale Coming up frame while Notifications is blocked (including `0 More`, `9 Back`, `00 Main`) returns silently to the main menu, discards the page context, and shows no Coming-up-specific notice, error copy or "unavailable" screen; no `error.feature_blocked` glossary key or mock remains for Coming up?

    Recommendation: Yes: no local block guard, copy or screen; every input on a stale blocked Coming up frame goes silently to main and drops its page state; keep `error.feature_blocked` deleted from the glossary, state registry and round-3 mock set; the rows keep no row action.

    Cost: a member paging with `0 More` or pressing `9 Back` is dropped to main with no explanation and must reopen the menu; tests must cover paging plus every navigation key through the global block handler and assert no notice text; adding a notice or preserving the page contradicts the owner's silent direction and adds a mock.

16. **Bulk portal and drawing consequences** (re-poses Q12 and the round-3 mock set) - Should bulk blocking live only on the web portal (multi-select domains, one required reason, one audit row per domain; unblock per domain) with no USSD officer block screen, should the deleted `error.feature_blocked` notice be dropped from the round-3 mock set, and should Coming up have no blocked-state drawing of its own (only the member-menu drawing showing the blocked domain absent with keys renumbered, plus the Q12 Coming-up drawings)?

    Recommendation: Yes: web-portal-only bulk blocking, no USSD officer screen and no `error.feature_blocked` drawing; the round-3 member-menu mock shows the hidden domain with renumbered keys; Coming up keeps only the inbox re-cut, populated list and empty-state drawings from Q12; silent return is proved by API and route tests rather than a Coming-up mock.

    Cost: there is no visual Coming-up artefact for the silent stale-session jump; the meta and protected-catalogue updates for the changed round-3 state set still go through the protected-writer and §10a review; adding a blocked Coming-up screen or notice drawing contradicts the silent direction.

### Landing and multi-block frontier (owner scope, 2026-12-22)

Skill: `grill-me` (which wraps `grilling`) remains loaded for this extension; no answers are recorded here - Q1-Q16 remain as posed. The Admin section currently holds Ministries, API connection and Settings (`ui/src/shell/navigation.ts:251-273`), the USSD section is handset operator tooling (`:194-246`), and `/admin/*` paths resolve to Admin (`:296-300`). Existing officer pages build from `PageFrame`, Fluent `Table`, `MessageBar`, `Spinner` and dialog components (`ui/src/pages/OpenEndedEventsPage.tsx`, `ui/src/pages/notifications/PublishDialog.tsx`). The owner adds the portal landing page (`Admin / USSD menu`) and multiple block-with-reason to this round's frontier.

17. **Portal navigation home (`Admin / USSD menu`)** - Where does the blocking landing live in the portal: the Admin section, the USSD operator section, or Settings? The Admin section owns church-wide reference and policy pages (Ministries, notification defaults), the USSD section owns handset operator tools, and Settings owns personal appearance, navigation and session controls.

    Recommendation: Yes: Admin section at `#/admin/ussd-menu`, labelled `USSD menu` in the Admin submenu (after Ministries, before API connection/Settings), rendered with `PageFrame` for Admin and title/submenu `USSD menu`; no item in the USSD operator submenu and no Settings link.

    Cost: one new route, Admin nav item, route/shell test and sidebar mock re-cut. Putting it in the USSD section mixes church-wide policy with operator capture tools and gives the wrong breadcrumb; putting it in Settings hides a church-wide policy under personal preferences and breaks the `Admin / USSD menu` home the owner named.

18. **Landing information architecture, list and selection model** - What does the `Admin / USSD menu` landing show? Should it have one purpose caption (blocking hides the chosen domains and all their child screens from the member USSD menu silently, is church-wide and independent of plan caps), then one Fluent `Table` of all seven domains in member-menu order (`Offerings`, `Activities`, `Attendance`, `Welfare`, `Notifications`, `Profile`, `Register`), each row carrying a selection checkbox on open domains only, the domain name, a read-only derived child-screen count, a `Blocked` or `Open` state badge, and an `Unblock` row action on blocked rows; a header select-all for open domains; one visible primary `Block selected` button showing the selected count and opening the reason dialog; no per-child selection and no inline reason field; and the audit history as a second panel below the table?

    Recommendation: Yes: one page, seven fixed ordered rows, checkboxes only on open domains, read-only child-screen count derived from the USSD state tree, state badge, per-row `Unblock` on blocked rows, visible `Block selected (N)` primary verb, reason entered only in its confirmation dialog, and audit history below.

    Cost: one new Admin page with table, selection state, dialog and refresh wiring; the child-screen count must be derived from the state registry so it cannot drift when child screens change. A card grid or per-row block dialogs duplicate the selection and reason flow and lose the bulk action; showing per-child checkboxes would imply child-level blocks the spec does not allow.

19. **Audit history placement and page states** - Should the append-only audit history sit on the same landing page below the domain table, newest first, with columns `When`, `Domain`, `Action`, `Officer` and `Reason`, showing the latest 50 events with no pager in v1 (the existing change-notices pattern) and an empty caption `No menu changes yet`; should the domain table stay visible in every state (it always has seven rows), with a spinner while loading, an error `MessageBar` with `Retry` when either read fails, and a success `MessageBar` after a write?

    Recommendation: Yes: audit history as the lower panel on the same page, newest first, latest 50, with `No menu changes yet` when empty; the seven-domain table never has an empty state; loading uses `Spinner`, read failure uses an error `MessageBar` with `Retry`, and writes surface success or refusal without hiding the table.

    Cost: older than 50 audit rows are unreachable until a later pager or export; a separate History tab hides the audit trail from the landing and adds a tab/mock; loading the whole unbounded history on every visit slows the page as blocks accumulate.

20. **Shared reason, audit shape and reason rules** - Should a bulk block take one shared reason entered once in the confirmation dialog for all selected domains, with one append-only `ussd_feature_block_events` row written per affected domain sharing the same reason, actor and timestamp (no separate batch row); should the reason be trimmed, required and capped at 500 characters (`422 reason_required` / `reason_too_long`, matching the existing notification note/publish-reason limit), and remain officer-only - shown in the portal dialog and audit history, never in member USSD screens, member messages or inbox text?

    Recommendation: Yes: single shared reason per batch, one audit row per affected domain with the shared reason/actor/timestamp and no batch row; trimmed nonblank reason required, 1-500 characters, validation errors inline and as `422 reason_required` / `reason_too_long`; officer-only visibility, never rendered to members.

    Cost: an officer cannot give different reasons in one batch and must run separate batches for distinct reasons; a batch audit row would break per-domain history and current-state derivation, and per-domain reason inputs would multiply dialog state and contest the one-timestamp contract. The 500-character cap may limit detail, and longer free text would still never be member-visible.

21. **Confirmation step and what the officer sees before and after** - Should `Block selected` open a Fluent confirmation `Dialog` that names the selected domains and their child-screen counts, states that blocking hides each domain and all child screens from the member USSD menu silently with no member notice, and carries the required reason `Textarea` with an officer-only helper line and `Cancel` plus `Block N domains` (confirm disabled until the trimmed reason is nonblank); should the list not update optimistically, and on success close the dialog, clear selection, invalidate and refetch the domain list and audit history, mark the rows `Blocked`, prepend one audit row per domain, and show a success `MessageBar` naming the blocked domains; on failure keep the dialog, selection and typed reason for retry?

    Recommendation: Yes: explicit confirmation dialog with selected domains, cascade consequence, required reason and disabled confirm until valid; no optimistic blocked state; after success close, clear selection, refetch both reads and show a success `MessageBar` naming the blocked domains; on failure keep the dialog and edits and show the error there.

    Cost: one extra confirmation step before a church-wide write; without the preview naming domains and cascade an accidental bulk block is easy. Optimistic rows or closing on failure would misreport the state after a refusal or network error.

22. **Already-blocked selections, concurrency and partial failure** - Selection excludes currently blocked rows in the UI, but another officer can block a selected domain before submit. Should the server validate all selected top-level keys and current state in one transaction and refuse the whole batch atomically when any is already blocked or unknown (`409 stale_selection` or `422` before any write), write zero audit rows for the refused batch, return the changed domains so the portal refreshes the list and audit and asks the officer to reselect, with no skip-already-blocked path and no partial success; and if storage fails should the transaction roll back entirely so the dialog keeps selection and reason for retry?

    Recommendation: Yes: atomic all-or-nothing batch; UI selections are open domains only; a stale selection is refused with zero writes, the portal refreshes list and audit, reports which domains changed and clears the stale selection; unknown or child keys are rejected before write; storage failure rolls back every row and leaves the dialog intact.

    Cost: a concurrent block makes the officer reselect; an idempotent skip-and-block-the-rest path is friendlier but would silently omit the officer's shared reason for already-blocked domains and obscure why fewer audit rows appeared. Atomic refusal keeps one reason/one timestamp/one transaction integrity, while partial-failure support would add reconciliation state, per-domain outcome UI and more tests.

23. **Unblocking scope and audit record** - Should unblocking stay per-domain only (spec: unblocking is per-domain), triggered from the blocked row's `Unblock` action with a lightweight Fluent confirm dialog naming the domain and warning that it and all child screens return to the member USSD menu silently, with no reason field and no bulk unblock; and should the unblock's audit row record `blocked=false`, actor, timestamp and a null reason (shown as `-` in history), with success refreshing list and audit and showing `Unblocked <domain>.`?

    Recommendation: Yes: per-domain `Unblock` only, confirm before restore, no reason required, audit row with `blocked=false`, actor/timestamp and null reason; no bulk unblock in v1.

    Cost: restoring several blocked domains takes repeated confirmations, and unblock audit rows carry no why; bulk unblock would need multi-select over blocked rows, a new endpoint and mock states, and a reason policy the spec does not set. An optional unblock note can be added later without changing block semantics.

24. **Portal landing and dialog drawings before build** - Should the attended round cut and owner-sign the new Admin/USSD-menu drawings before the worker dispatches: a populated landing with mixed open and blocked domains, selection chips/checkbox state and populated audit history; the bulk confirmation dialog with selected domains, reason field and validation state; a post-bulk success landing with changed rows, prepended audit rows and success `MessageBar`; an audit-empty/landing empty-history state; and the Admin sidebar re-cut carrying `USSD menu`, in `mockups/v2-shell/` beside `25-admin-audiences.png`?

    Recommendation: Yes: cut and sign those Admin landing/dialog states and the Admin sidebar re-cut before the slice, under `mockups/v2-shell/` with catalogue entries through the protected-writer and section 10a review; no new USSD member drawing is added for blocking.

    Cost: one mock-builder pass plus owner signature time before the worker; building the new Admin page without signed drawings is a P1 mock-parity finding, and a later re-cut of the landing, dialog or sidebar reopens this frontier.

## Answers

Owner, 2026-12-22. Exact words: "Q17-Q24: all yes."

| Questions | Answer                                         |
| --------- | ---------------------------------------------- |
| Q17-Q24   | Accepted as recommended - all yes (2026-12-22) |

Q17-Q24 are settled as recommended in the landing and multi-block frontier above: Admin / USSD menu
nav home; the seven-domain landing with selection, open-only checkboxes, derived child-screen counts,
per-domain unblock and audit history below; shared required officer-only reason (1-500 characters)
with one audit row per affected domain; confirmation dialog and post-action refresh; atomic refusal
of stale selections and full rollback on failure; per-domain unblock with null-reason audit rows;
and signed Admin drawings plus Admin sidebar re-cut before the slice. This entry records no answer
for Q13-Q16; Q1-Q12 are dispositioned below.

Owner, 2026-12-22 (re-pose). Exact words: "all yes."

| Questions                                                                    | Answer                                         |
| ---------------------------------------------------------------------------- | ---------------------------------------------- |
| Re-posed 1-8 (from Q1, Q3, Q5-narrow, Q6+Q10-narrow, Q7, Q8, Q9-narrow, Q11) | Accepted as recommended - all yes (2026-12-22) |

Re-posed questions 1-8 are accepted as recommended; the settled open items from original Q1-Q12 are
closed, and the spec amendment and re-approval follow before any build.

## Re-pose (Q1-Q12 against settled decisions, 2026-12-22)

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1214 (peak) - skill: grilling

The owner asked whether Q1-Q12 still need a grill. Re-mapped against spec Q17, the silent-bulk
direction and the Q17-Q24 answers:

| Q   | Topic                      | Disposition             | Settling decision or why still open                                                                                                                                                                                                                                                             |
| --- | -------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Home and entry key         | **STILL OPEN**          | No owner answer; spec Q17 fixes read-only plan sends, not the member-USSD home; silent-bulk only makes a blocked host's cascade silent. Re-posed 1.                                                                                                                                             |
| Q2  | Feature-block relationship | **SETTLED**             | Silent-bulk direction (`member-registrations-member-notifications.md:340-353`, `:484-488`): seven top-level blockable domains, parent block cascades to children, stale sessions return silently to main, no `error.feature_blocked`. No new blockable key; Q2's notice sentence is superseded. |
| Q3  | Source and horizon         | **STILL OPEN**          | Spec Q17 names plan sends but not materialised instances versus read-time projection, the 90-day horizon or a caption. Re-posed 2.                                                                                                                                                              |
| Q4  | Whose sends only           | **SETTLED**             | Spec Q17 plus member-date targeting (`:176-182`): each occurrence targets that member alone, guardian routing is delivery-only, audience-only receipt, no broadcast; caller-only own-targeted list.                                                                                             |
| Q5  | Which sends appear         | **STILL OPEN (narrow)** | Spec Q17 settles plan sends and member-date notices included, no past; `63`/`69` own editable member rows (`:237-255`). Future scheduled `change` notices are not settled. Re-posed 3.                                                                                                          |
| Q6  | Row content and date basis | **STILL OPEN**          | Spec Q17 does not settle row fields, channels, clock time or the date basis. Re-posed 4.                                                                                                                                                                                                        |
| Q7  | Preference filtering       | **STILL OPEN**          | Spec `:252-253` says mutes/blocks govern the sends, but not whether the list evaluates send-time gates, hides skipped rows or shows markers. Re-posed 5.                                                                                                                                        |
| Q8  | Ordering and paging        | **STILL OPEN**          | Not settled by spec Q17, silent-bulk or Q17-Q24. Re-posed 6.                                                                                                                                                                                                                                    |
| Q9  | Interaction                | **STILL OPEN (narrow)** | Spec Q17 settles the list is read-only and the inbox row is the open/mute path; silent-bulk settles silent stale return. Row selectability and paging/navigation consequence remain open. Re-posed 7.                                                                                           |
| Q10 | Naming and copy            | **STILL OPEN (narrow)** | The name `Coming up` is settled by spec Q17; the row-kind labels are not. Folded into re-posed 4.                                                                                                                                                                                               |
| Q11 | Empty state                | **STILL OPEN**          | Not settled by spec Q17, silent-bulk or Q17-Q24. Re-posed 8.                                                                                                                                                                                                                                    |
| Q12 | Drawings before build      | **SETTLED**             | Q24 accepted (2026-12-22) requires owner-signed drawings before the build under the attended-round rule through protected-writer and section 10a; earlier reminder-entry Q6 applies the same rule to new/changed USSD states.                                                                   |

### Re-posed frontier

1. **(Q1) Home and entry key** - Should Notifications own Coming up as a fixed `7 Coming up` action on the inbox, rather than Profile `3`, an event-screen action or an eighth main-menu entry; with silent parent-cascade, blocking Notifications also removes that entry silently and no fallback entry appears in Profile or main?

   Recommendation: Yes: Notifications inbox `7 Coming up`; blocking Notifications hides inbox and Coming up silently with renumbered keys, no fallback; the mock cut records the 120 inbox frame trade (keep two rows, `0 More` when needed, `8 Profile`).

   Cost: re-cut `48-inbox` and `49-inbox-empty` (and the 120 inbox layout if row width moves), roughly two characters of event name per row at 120; Profile `3` forces a data-line drop at 182 and re-cuts `06`/`07`/`42`; event-screen placement cannot be the cross-event list; an eighth main entry breaks the seven-domain frame.

2. **(Q3) Source and horizon** - Should Coming up read materialised `notification_slot_instances` that are `scheduled` and future on active events within the 90-day horizon, with no horizon caption, rather than recompute from the in-force plan at read time?

   Recommendation: Yes: materialised `scheduled` instances with `send_at >= now()` on active events, no extra caption.

   Cost: sends beyond 90 days (for example a birthday notice ten months out) do not appear until daily materialisation; recomputing duplicates slot and audience resolution and can list unqueued sends; a caption costs a line at 120.

3. **(Q5 narrow) Scheduled change notices** - Besides the four authored slot kinds and member-date notices, should future scheduled `change` notices appear in Coming up as `Change` rows?

   Recommendation: Yes: include scheduled `change` instances as plan sends to the caller.

   Cost: one more row label, skip-gate exemption test and mock row; omitting them hides a queued cancellation or update from the upcoming view.

4. **(Q6 + Q10 narrow) Row content, date and labels** - Should each row show event name (truncated per budget), kind label and `send_at`'s UTC calendar date, with no channels and no clock time; and should the row labels be `Notice` (`announce`, matching `63b`), `Reminder`, `Starts`, `Last call` and `Change`, under the settled title `Coming up`?

   Recommendation: Yes: event, kind and scheduled date only; labels `Notice`, `Reminder`, `Starts`, `Last call`, `Change`; title stays `Coming up`.

   Cost: the member cannot see channel from USSD; channels would force one or two rows per screen; time/`delivery_at` adds width and cannot predict send-policy or quiet-hour shifts; new glossary keys replace the lowercase narrowing labels.

5. **(Q7) Preference filtering** - Should Coming up apply the dispatch skip gates at each scheduled send's instant (channel block, member-date `life_event_opt_out`, event/period mute, cadence, destination), drop skipped rows, omit blocked channels, and keep quiet-hour-held rows on their slot date with no muted or held marker?

   Recommendation: Yes: evaluate the existing skip gates at send time using shared helpers, drop skipped rows, keep held rows on their slot date with no marker.

   Cost: the read query must reuse destination, cadence and skip evaluation with expiry/cadence tests; raw plan rows are cheaper but promise sends dispatch will skip; a marker costs width and page size; quiet-hour shifts are volatile.

6. **(Q8) Ordering and paging** - Should rows list soonest first by `send_at` with deterministic ties, paged with `0 More` at the existing notification page sizes (three rows at 182, two at 120), with no total count in the heading?

   Recommendation: Yes: chronological ascending by scheduled instant, deterministic ties, `0 More` at 3/2 rows per page, plain `Coming up` heading.

   Cost: a busy calendar needs `0 More` state over several pages; a one-screen cap hides sends; a total count spends heading characters at 120 and must be recomputed after filtering.

7. **(Q9 narrow) Row interaction and silent return** - Should the rows be plain non-selectable display lines (no numeric row keys, no row opening an event or an inbox row), accepting only `0 More`, `9 Back` and `00 Main`; and should any input on a stale Coming up frame while Notifications is blocked return silently to main, discarding page state, with no Coming-up notice, copy or screen?

   Recommendation: Yes: pure read-only rows with no row action; only paging/navigation accept input; global handler silently returns a stale blocked frame to main and drops page state; no `error.feature_blocked` copy or mock.

   Cost: an unwanted send requires leaving the list for the event/pledge or Profile; opening an event adds resolution, back stack and mocks; an inbox row does not exist before fan-out; tests must cover every nav key and paging through silent return and assert no notice text.

8. **(Q11) Empty state** - Should an empty list render `Coming up` followed by `Nothing coming up` with only the standard `9 Back` and `00 Main` footer and no shortcut or explanation?

   Recommendation: Yes: `Coming up` + `Nothing coming up`, standard footer only, no link to Activities or Profile.

   Cost: one glossary key and empty mock; reusing `notifications.empty` ("No messages") blurs inbox with schedule; an extra shortcut costs an action line at 120.
