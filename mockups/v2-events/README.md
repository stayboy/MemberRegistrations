# V2 events, series and offerings mockup

**Status:** draft, 2026-11-03. **This is a throwaway prototype, not production code.** It lives in the
tracked `mockups/` folder; the durable record is the spec.

The reference event is **Strategic Conference**: a standalone three-day event, Tuesday 13 to Thursday
15 October 2026, starting at **17:30**, in the **Main Auditorium**. It has three dated sessions,
attendance per date, and three offerings attached. The same screen also shows a Hybrid event, a
Virtual event and series-generated events, so the venue field is visible in context.

## What it demonstrates

- **Events** as a first-class dated instance, separate from the recurring `EventSeries` template.
  One event can span several dates; each date has its own attendance.
- **Venue** per event: `Auditorium`, `Virtual` or `Hybrid`, plus a venue name.
- **Series** with schedule versions, exceptions, occurrences and a per-series attendance/offering
  summary. Schedule edits add a version; exceptions are cancelled/extra dates.
- **Event detail** with per-date attendance, source (`import`/`manual`), attached offerings and stats.
- **Offerings** with kinds, optional custom names, expiry with the event or a later date, and pending
  pledges that survive expiry.
- **Offerings landing** with church totals, member totals, pledges, follow-up officers, reminders,
  visitors and a compact USSD preview.
- **Terms of reference** with a gateway payload preview; the payment gateway is future work.

## Screenshots

| File                       | State                                                                                    |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `01-events-list.png`       | Events across standalone and series-generated dates, venue badges, attendance, offerings |
| `02-event-detail.png`      | Strategic Conference: three dates, attendance per date, three offerings, stats           |
| `03-series-list.png`       | Recurring series with schedule, next occurrence, exceptions, status                      |
| `04-series-detail.png`     | Schedule versions, exceptions, occurrences, attendance/offering summary                  |
| `05-offerings-landing.png` | Church totals by member, pledges, reminders, USSD, visitors                              |
| `06-attendance-rows.png`   | Attendance rows for one event date, import/manual source                                 |
| `07-offering-terms.png`    | Offering terms of reference and gateway payload preview                                  |

## The event form (round `event-periods`, 2026-11-24)

Eleven states of one screen, `#/events/new` and `#/events/:id/edit`, cut against
`documents/specs/member-registrations-event-periods.md` and `member-registrations-ui.md` FR-42b/FR-42f, plus
the preview dialog they open. They are generated from `build-event-form.mjs` (one shell for all of them,
now in `mock-shell.mjs`) and captured by `capture-event-create.mjs`, 1440 wide, `body` full page — except
`20`, which is captured as the dialog itself, the way the set's headcount and import dialog states are.

The resolved dates are a **preview, not an input** (FR-42b, AC-63a): no form carries an inline table.
Each dates section shows one line — the range, how many dates it resolves to and the first date's
intersection count, e.g. `9 dates · Mon 30 Nov – Fri 18 Dec 2026 · 7 members on 30 Nov` — beside a
**Preview dates** control, and the Date | Members table lives only in `20-event-preview-dialog`.

The form is **two columns** (FR-42b's layout clause, owner 2026-11-24), and every state draws it:

- the **main column**, wide: **Identity** first, with the event's **period provenance or repeating-cycle
  line** at its foot — `Communion Week · Sundays · monthly`, `Repeats every week on Monday, Thursday and
  Friday, from Mon 30 Nov 2026`, `Does not repeat · nine dates, Mon 30 Nov – Fri 18 Dec 2026` — then the
  schedule (the Repeats builder, or the standalone date rows) and Tracking;
- the **narrow right rail**, 320 px, the same width `.panels.wide-left` gives the read surfaces:
  **When and where** — the event's **start date** above the times, the venue type and the venue name.

The order is the contract, not taste: the cycle is what the officer is choosing and reads, so it sits
with identity; where and when are supporting facts. A single-column stack is a defect under the clause.

There is **one start field, not two**. Where the form owns a start anchor — a schedule version's
`effectiveFrom`, and for the period mode the Monthly arm's `effectiveFrom` — the rail carries it as
**Starts on**, and the schedule no longer repeats it; the edit states' guard reaches the same control, so
`17`'s is inert with the rest of the rule. Where the dates come from a cycle month (`10-event-create-period`)
or from the date rows (`18`, `19`) there is no anchor to collect, so the rail states the derived start
read-only, from the same `rows` the summary counts. That also keeps FR-42a honest: the form collects no
range, and the first generated date need not be the anchor — `21` is anchored on 30 Nov 2026 and its first
date is Sun 6 Dec 2026, which its rail caption says.

The **period mode has two arms** (owner, 2026-11-24: a named period can recur, not only resolve once),
and the two create states draw one each. A **Frequency** choice sits beside the period: **One cycle**
keeps the cycle month and resolves once at save, storing the dates and the period they came from;
**Monthly** drops the cycle month, takes the period rule instead, and — because a period can be a week —
offers an optional **day inside it** (a select, `Whole period` by default, so "Miracle Sunday" is
Communion Week + Sunday + monthly). The arm that is not chosen has no field at all, and the table stays
out of the form in both.

| File                              | State                                                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `10-event-create.png`             | Weekly on MO/TH/FR, two audiences (Choir · 12 primary, Youth 13-17 · 22), the nine-date summary and control     |
| `10-event-create-daily.png`       | Daily with an interval of 3: "Every 3 days", one audience, 9 dates and 12 members at the first                  |
| `10-event-create-monthly.png`     | Monthly on the day: day-of-month and positional beneath the cadence, the last Saturday drawn, 4 dates            |
| `10-event-create-period.png`      | The period mode's first arm: Communion Week, **One cycle**, cycle December 2026 (the next cycle, never a past one), seven dates from Mon 30 Nov to its Communion Sunday, 6 Dec; the provenance line under Identity reads `Communion Week · 30 Nov – 6 Dec 2026` |
| `10-event-create-no-match.png`    | An empty intersection (Visitors only ∩ Choir): the warning stays and the summary reads 0 members at the first    |
| `16-event-edit.png`               | Edit with no history and no Repeats switch: the section is this event's rule, and a changed rule replaces the dates from Mon 30 Nov 2026 |
| `17-event-edit-locked.png`        | The same edit form with the guard closed: an offering at Thu 3 Dec is the stated cause, the builder is inert, "Not saved", and the preview control stays available |
| `18-event-create-standalone.png`  | Repeats off on the **create**, where the switch lives: nine date rows (date + optional times), no range fields, the cycle line reading `Does not repeat` |
| `19-event-edit-standalone.png`    | The other half of the same ruling: the **edit** of those rows, no Repeats switch, no range or cadence, type stated as fixed at create |
| `20-event-preview-dialog.png`     | The preview dialog open over the create form: the Date and Members table for the rule as drawn, fetched from `POST /v1/events/preview` when it opens. Its image is unchanged by the layout re-cut — it is captured as the dialog itself, and the two-column form sits behind the scrim |
| `21-event-create-period-recurring.png` | The period mode's second arm: Communion Week, **Monthly**, **Sunday**, anchored at 30 Nov 2026 — the rail's **Starts on** is that anchor, the arm's `effectiveFrom`, because there is one start field — so the three cycles fall on 6 Dec 2026, 3 Jan and 7 Feb 2027; the cycle line under Identity reads `Communion Week · Sundays · monthly` and the rail's caption names the first generated Sunday, 6 Dec |

The **create** states all hang off `10-event-create`, the surface they are states of: the catalogue's
`12-`, `13-` and `14-` keys belong to the audience dialog and the two event-detail states, so a second
meaning for those numbers would make two states claim one key. Edit states keep their own numbers
(`16`, `17`, `19`), `20` is the dialog every create and edit state opens, and the period recurrence takes
`21`.

The states that carry the rehearsal (`10`, `16`, `17`, `18`, `19` and the dialog `20`) draw the same nine
dates and the same intersection counts — 7 at the first three, 6 from Mon 7 Dec, when a Youth member
turns 18 — because they are the same event authored three ways: a rule, an edited rule, and explicit
rows, which `19` then edits. `10-event-create-period` draws the same two audiences over Communion Week
and therefore 7 at all seven of its dates; `21` is a different event, the choir alone (12), so its three
dates all read 12. `16` and `17` are the same screen twice, so the second differs from the first only
where the guard closes.

## The period event's detail (round `event-periods`, 2026-11-24)

Two states of the detail of an event created from a period, generated from `build-event-detail-period.mjs`
and captured by `capture-event-detail-period.mjs`. They follow `02-event-detail`'s structure — title with
badges, the when-and-where meta line, four tiles, the dated-session table, the offerings section — in the
detail idiom `03-activity-detail` already uses, on the same shell as the form (`mock-shell.mjs`).

`22-event-detail-period` is "Miracle Sunday" as `21` would create it. Its **provenance line** sits
*directly under the title row*, above the when-and-where meta, and reads
**`Communion Week · Sundays · monthly`** — period, day, frequency — because a recurring period event
names no single cycle; the event's own name is not reused as its provenance. (A one-off period event
keeps the cycle instead: under the settled Monday-start rule, December 2026's reads
`Communion Week · 30 Nov – 6 Dec 2026`.) The schedule panel holds the **period
rule as three fields** (period, frequency, day inside the period) rather than an rrule or a
schedule-version table, names the cycles the window covered, and keeps the one-line resolved-dates
summary with its **Preview dates** control. `23` is that control's dialog: the three stored occurrences —
Sun 6 Dec 2026, Sun 3 Jan and Sun 7 Feb 2027 — with the footer saying they are a stored result rather
than a rule computed now. The detail keeps its own idiom — the two-column form layout is not forced
onto it.

### The four period states re-cut to the settled calendar (2026-11-24)

`10`, `21`, `22` and `23` were cut under the boundary rule's dates and carried them until this pass.
The settled calendar is the Monday start committed as `524a52c` and hand-computed in
`tests/domain/periods.test.ts`: a week is **Monday to Sunday**, and it belongs to the month of the
Sunday that closes it. So for cycle **December 2026** Communion Week is **Mon 30 Nov – Sun 6 Dec**,
Communion Sunday is the **6th**, and Home Cells is **Mon 30 Nov**; cycle **January 2027** is
28 Dec 2026 – 3 Jan 2027, Gospel Week 21–27 Dec 2026 and Home Cells 28 Dec 2026.

| State | Before | After |
| ----- | ------ | ----- |
| `10-event-create-period` | `Sun 29 Nov – Sat 5 Dec 2026`, first date Sun 29 Nov | `Mon 30 Nov – Sun 6 Dec 2026`, seven dates from Mon 30 Nov |
| `21-event-create-period-recurring` | 27 Dec 2026, 31 Jan, 28 Feb 2027 | 6 Dec 2026, 3 Jan, 7 Feb 2027 |
| `22-event-detail-period` | the same three 2027 dates in the meta line, tile, rule panel and summary | 6 Dec 2026, 3 Jan, 7 Feb 2027; "first cycle's week" is 30 Nov – 6 Dec 2026 |
| `23-event-detail-period-preview` | the same three dates in the context line and rows | 6 Dec 2026, 3 Jan, 7 Feb 2027 |

The 90-day window is unchanged — 30 Nov 2026 to 28 Feb 2027 — but the cycles inside it moved back by
one. The boundary rule's Sundays were the last Sundays of the preceding months (27 Dec, 31 Jan,
28 Feb); the settled rule's are the Communion Sundays of December 2026, January and February 2027
(6 Dec, 3 Jan, 7 Feb), because the week now closes on the Sunday that names it instead of ending the
day before. Nothing else moved: the two-column form, the rail, the frequency and day controls, the
provenance line (which names no date), the population and the session counts carry the previous cuts'
values.

**Both catalogue states were cut on the Sunday-start reading, and both are re-cut here.** `24-periods-list`
and `25-period-edit-dialog` were drawn before the calendar was settled: the list's rule column said
`Seven dates, Sunday to Saturday`, Home Cells' definition resolved to Mon 7 Dec, and the dialog's
**Resolves to** block drew `Sun 6 Dec – Sat 12 Dec 2026` for December 2026. Under `524a52c` they now read
Monday to Sunday — **Mon 30 Nov – Sun 6 Dec 2026** — Home Cells is **Mon 30 Nov**, the definitions say so,
and the Week tooltip names the Monday-start span. That closes the disagreement this section recorded.

| File                              | State                                                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `22-event-detail-period.png`      | A monthly period event: the provenance line under the title, the period rule panel, three dates at 12 expected  |
| `23-event-detail-period-preview.png` | Its Preview dates dialog: the three dates the period rule generated, each a stored occurrence                |

Every state carries the shell (`shell-check` passes 22/22 for the set). Font sizes, paddings and the form's
own classes (`ef-*`) are local to `build-event-form.mjs`, the detail's (`ed-*`/`mock-*`) to
`build-event-detail-period.mjs`, the catalogue's (`pl-*`/`pe-*`) to `build-periods.mjs`, and the filtered
list's (`act-*` and the chip) to `build-events-filtered.mjs`; nothing redefines a `mock.css` class.

## The named-period catalogue admin (re-cut 2026-11-25, draft spec)

Three states of a **new surface** — the catalogue the event form reads, and the events list its counts
open — cut against `documents/specs/member-registrations-event-periods.md`, the draft's "Managing the
period catalogue" section **and its "Named periods" rule**, `member-registrations-ui.md` FR-42e (where a
page's write verbs live), FR-42 and FR-9a. `24` and `25` are generated from `build-periods.mjs` and
captured by `capture-periods.mjs`; `26` is generated from `build-events-filtered.mjs` and captured by
`capture-events-filtered.mjs`. All three are 1440 wide, `body` full page.

`24` and `25` were cut once and re-cut several times on the owner's rulings (below); the superseded cuts
are archived under `mockups/_archive/v2-events/` (`…-v1.png` … `…-v5.png` for `24`, `…-v1.png` …
`…-v7.png` for `25`, and `…-v1.png` and `…-v2.png` for `26`). This pass is `24`'s sixth cut, `25`'s
eighth and `26`'s third: the ruling reaches the filtered list too, and the owner's correction on the
same day settles its row — the **name is the navigation**, there is **no `Open` verb at all**, and
because `01`'s signed claims name no non-navigation row action for an event, **the kebab column is
omitted** rather than shipped empty.

The ruling this cut carries is the owner's 2026-11-25 one:

> It follows the events landing page: the same grid, the same header and filter row, and the same
> **kebab row menu** for actions — so a period row and an event row read the same way and one learned
> menu serves both.

So `24` is no longer its own panel idiom. It is `26`'s frame and `01`'s grid with the period's columns,
and the `Actions` text trigger is gone. `26` takes the ruling's other half: its name becomes the row's
link, which is the affordance the row navigates with, and the verb it used to print is withdrawn. On an
event row the kebab has nothing to hold — every event verb is a navigation or a write, the name covers
the first and the detail owns the second — so `24` is the one list here that draws the menu, and `26`
stops at **Status**.

To regenerate: `node mockups/v2-events/build-periods.mjs` then either
`node mockups/v2-events/capture-periods.mjs` (both catalogue states) or
`node mockups/v2-events/capture-periods.mjs 24-periods-list` (one, so a neighbour is not re-captured and
archived for a half-pixel offset); and `node mockups/v2-events/build-events-filtered.mjs` then
`node mockups/v2-events/capture-events-filtered.mjs`. The 1:1 is
`node mockups/v2-events/compare-1to1.mjs <before.png> <after.png> <out.png>`, which stacks the two frames
and writes a third panel of every pixel that moved, plus the bbox and the largest channel delta.

The **catalogue** sits in the **Admin** section at `#/admin/periods`, beside Ministries and Audiences
(FR-42d), because the periods are reference data the event form reads rather than events themselves;
`26` sits where the count leads, in **Events** at `#/events?period=communion-week`. That is why
`mock-shell.mjs` takes an optional section: `shell(state)` draws Events, `shell(state, {
section: 'admin' })` draws Admin's submenu, and the top bar's active item follows the section. Every
existing Events state emits the same bytes after the change.

| File                        | State                                                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `24-periods-list.png`       | The catalogue in the events landing page's idiom: page head (crumb, title, `3 active`, one-line meta, `Refresh` then the one page verb **New period**), a 32 px filter row holding the **Show archived** chip, and the `act-table` grid — **Period** (name over its wire id), **Definition**, **Rule**, **Events** (the count, a link at 3, plain muted text at 0), **State**, and a trailing **kebab** whose menu is drawn open on the last row (`Create event`, divider, `Archive`). No panel head, no caption line, no text `Actions` trigger |
| `25-period-edit-dialog.png` | The add/edit dialog over that list, editing Communion Week, in the draft's order: **Name** → **Cadence** → **Month in quarter** (quarterly only, so not drawn here) → **Month** → **Week** → **Weekday** → **Resolves to** → **Definition (optional)**. Four selects in one 2 × 2 grid. Three info affordances open as tooltips; the Definition card is drawn open. No hint under any field and no archive toggle; the footer is `Cancel` / `Save changes`. The list behind the scrim is the re-cut grid with every kebab closed |
| `26-events-list-filtered-period.png` | The events list the count opens, at `#/events?period=communion-week`: the period as a **removable chip** (`Period: Communion Week ×`) ahead of the unset status filter, the result count in the page-head badge (`3 events` — the number `24` prints), and the three events the count counted. Same shell, page head and `act-table` idiom as `01-events-list`; the **event name is the row's link** (the set's `.link` style over the ink name) and the rows carry their provenance in the meta line, so the predicate that produced them is visible. **No trailing column**: the table ends on **Status**, because there is no `Open` verb and no non-navigation event action for a kebab to hold |

### A period row and an event row read the same (owner, 2026-11-25)

The frame is `26`'s, measured in the same browser and viewport. `01-events-list` renders the same frame
in its HTML, but its PNG is the older 1480 × 1000 cut, so the pixel diff against it proves nothing; the
three are compared here by geometry.

| Frame part            | `24` (this cut)              | `26`                          | `01` (rendered)               |
| --------------------- | ---------------------------- | ----------------------------- | ----------------------------- |
| Page head             | y 80, 80 px tall             | y 80, 80 px                   | y 80, 80 px                   |
| Title box             | y 100, 36 px                 | y 100, 36 px                  | y 100, 36 px                  |
| Filter / action row   | y 160, 32 px                 | y 160, 32 px                  | y 160, 32 px                  |
| Panel                 | y 208, 209 px tall           | y 208, 209 px                 | y 208, 323 px (5 rows)        |
| Header row            | y 209, 37 px                 | y 209, 37 px                  | y 209, 37 px                  |
| Body rows             | y 246 / 303 / 360, 57 px each | the same three rows          | y 246 / 303 / 360 / 417 / 474, 57 px each |
| Grid lines            | y 303, 360, 416 (foot 417)   | y 303, 360, 416 (foot 417)    | y 303, 360, 417, 474, 531     |

The columns are the period's own, in px so the row cannot reflow when the kebab gains a verb:
**Period 190** (x 293), **Definition 452** (x 483), **Rule 250** (x 935), **Events 76** (x 1185),
**State 90** (x 1261), **kebab 56** (x 1351). `26` has **seven** columns, no trailing one: Activity
272.3, Kind 108.5, When 283, Venue 143.9, Attendance 111.3, Offerings 88.7 and Status 106.3 (x 1300.7),
which fill the same 1114 px table. The two grids agree on the panel edges (x 292 → 1408), the page frame,
the header row and the 57 px rows — not on the column split, because a period has six facts where an
event has seven, and only the period has a control to carry.

**The trailing alignment resolves differently, and that is the one visible difference.** `24`'s kebab is
a control, so it is right-aligned in a 56 px column and its box ends at x 1395; `26` has no trailing
control, so its last column is a value (`Status`) and the pill sits left-aligned at x 1312.7 with the
panel's 12 px padding at 1395 as the row's empty right edge. The table does not reflow between the two
lists: both end at the same panel edge; only the last thing drawn on the row is a control in one and a
value in the other. When an event row gains a non-navigation action, the column arrives at `24`'s 56 px
and the two share the trailing control's alignment again.

Measured against the superseded `24` (v5), this is what moved:

| Part                | v5                                  | v6 (this cut)                        |
| ------------------- | ----------------------------------- | ------------------------------------ |
| Page head           | 98 px tall — the meta wrapped twice | 80 px — the meta is one line         |
| Toolbar             | y 192, 16 px (a switch and a label) | y 160, 32 px (a chip with a switch)  |
| Panel head          | `Periods` / `3`, 50 px              | **gone** — the grid starts at 209    |
| Panel               | y 218, 314 px                       | y 208, 209 px                        |
| Rows                | 78 / 81 / 63 px                     | 57 / 57 / 57 px                      |
| Columns             | 146 / 380 / 262 / 133 / 74 / 119    | 190 / 452 / 250 / 76 / 90 / 56       |

The 1:1 (`mockups/_archive/v2-events/1to1-24-v5-v6.png`) differs on 202,288 pixels in a
1118 × 469 box starting at 291, 144 — the list area from the meta's second line down, which is the
panel that shrank and the grid that moved up. Max channel delta 248.

**The kebab is the row's only action affordance.** It is the events list's row menu: a 26 px
borderless hit box with three filled dots, `aria-haspopup="menu"`, an `aria-label` naming the period,
and a bordered card on the page's shadow. On an active row the card holds **Create event**, a divider,
then **Archive**; an archived row's card holds **Restore** alone. The `Actions` text trigger is gone. The
card is 184 × 83 px, opens 28 px below its trigger, and is drawn **open on the last row** — its foot is
y 486, below the grid's foot at 416 — so it covers no other row and no other row's kebab; the other
cards are in the DOM with `hidden` and `aria-expanded="false"`. The panel's `overflow: hidden` is lifted
on this page for the same reason, and nothing else paints past the rounded corners. **`26` draws no
kebab**, and that is the correction below: an event row has no non-navigation action for it to hold, so
the column is absent rather than empty.

**The count is the way into the events list** (owner, 2026-11-24). The **Events** column prints the
count: a **link** to `#/events?period=<id>` at a non-zero number, and **plain muted text** at zero,
because a link that opens an empty list is a dead control. Communion Week reads **3**, which is what
`26`'s badge prints; Gospel Week and Home Cells read **0**. The old count's caption line (`30 Nov 2026
– 7 Feb 2027`) retired with the panel head: the landing grid's cells are single values, and the span is
one click away in `26`. The two read the same `period_id`, so the number and the list it opens cannot
disagree.

**The definitions are one sentence**, trimmed from the long preamble so each fits two lines at the
452 px column — two 20 px line boxes plus the cells' 8 px padding is the landing page's 57 px row:

| Period         | Definition as drawn                                                                                             | Rule in words                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Communion Week | The month's first week, Monday to Sunday, closing on the first Sunday — the day the service is held.            | every month, week 1, Sunday                    |
| Gospel Week    | The week before Communion Week — the month's last week, Monday to Sunday — when ministries hold their meetings. | every month, the month before, week last, Sunday |
| Home Cells     | The Monday of Communion Week — one date, not a week — when the small groups meet.                               | every month, week 1, Monday                    |

The Monday-start calendar is the settled one (`524a52c`, hand-computed in
`tests/domain/periods.test.ts`): a week is **Monday to Sunday** and belongs to the month of the Sunday
that closes it. The rule column is the spec's ordinal tuple, each clause a nowrap span so a narrower
column breaks at a comma, never inside a clause.

**Show archived** is the list's only filter and it sits in `26`'s filter row as a 32 px chip with the
switch inside it, so the row is a control rather than a caption. The page's one visible verb is **New
period**, a primary button; `Refresh` is the surface utility before it. No page-level menu is drawn.

`25` is captured as the **page**, not as the dialog alone the way `20` and `23` are. Those are preview
dialogs: a view of a rule that is drawn elsewhere on their page, so the dialog alone is the whole
state. An edit dialog is a state of the list — which row it came from and what the page's action row
offers are part of it — so the scrim and the page behind it stay in the cut. The dialog itself is
**unchanged** by this cut: 528 px tall (head 57, body 416, foot 55), with the four controls, the
Resolves-to block and the three tooltips. Its background is the re-cut grid with every kebab closed, and
its Definition field carries the trimmed sentence the list row shows. The 1:1
(`1to1-25-v7-v8.png`) differs on 99,419 pixels in a 1117 × 472 box, which is the dimmed list behind the
scrim plus the textarea's new text.

### The dialog carries labels, and the definition is its one note (owner, 2026-11-24)

Seven rulings, applied together:

1. **Archiving is a row action on the list, not part of the dialog.** The toggle left; each row's kebab
   carries the lifecycle verb — **Archive**, or **Restore** on an archived row once Show archived is on.
2. **The dialog carried too much explanatory text.** Every hint paragraph is gone (under the
   definition, the rule kind, the parameters), along with the "seven days ending the Saturday before
   that weekday / 7 makes Gospel Week" note, the "nothing here is retroactive" note and the
   "next cycle, never a past one" note. The list lost the same kind of prose: the **Show archived**
   caption, the panel foot (counts, archiving, row verbs) and the Definition header's
   "shown beside the choice" clause.
3. **`Definition` is optional, and it is the last field.** The draft makes the rule the authority
   (`definition` is a free-text note kept for comprehension and shown when present), so the field
   moved below the preview, reads **Definition (optional)** — the set's own label style, as in
   `Description (optional)` and `Ends on (optional)` — and carries no required marker and no
   "blank is refused" hint. It is the dialog's **only** textarea and its only free-text field:
   everything above it is a control with a label.
4. **Field explanations live in tooltips, not inline prose.** The sentences ruling 2 removed did not
   disappear; they moved into an info affordance (a circled `i`) beside the labels that need one, and
   the dialog keeps a short vertical rhythm. **`Resolves to` stays a block** — it is the dates the
   officer checks, not documentation, so the dates themselves are never behind an icon.
5. **The rule is a position, and the position is ordinal** — the ruling that replaced the boundary
   shape (a rule **kind** plus a **Which week** offset) with five controls that are the spec's own
   tuple, and moved the seeded dates. See below.
6. **The count is the way into the events list** (owner, 2026-11-24). The count is a **link** to
   `#/events?period=<id>`, where `26` is the destination: the same events, the period as a removable
   chip, and the same number in the page-head badge. A **zero count is plain text** — a link that opens
   an empty list is a dead control. The two read the same `period_id`, so the number and the list it
   opens cannot disagree.
7. **Two row verbs become one menu** (owner, 2026-11-24). Each row gains **Create event**, which opens
   the create form with that period preselected, beside the lifecycle verb. The menu is the events list's
   row kebab (2026-11-25), so an active row's kebab holds `Create event` + `Archive`; an archived row's
   holds **Restore** alone, because `Create event` is offered on active periods only. The kebab stays the
   affordance in both cases — the 2026-11-25 ruling makes the row menu the row's only one, so the
   one-verb branch no longer swaps in a bare button.

### The rule is a position, not a boundary (owner, 2026-11-24)

The pentecostal basis replaced the boundary definition: on that basis the communion service **is the
Sunday of the first week**, so a period is a position in the calendar and its tuple is the whole rule.

| Control               | Options                          | Drawn here |
| --------------------- | -------------------------------- | ---------- |
| **Cadence**           | Every month · Every quarter      | Every month |
| **Month in quarter**  | 1st · 2nd · 3rd                  | **not drawn** — quarterly only |
| **Month**             | This month · The month before    | This month |
| **Week**              | 1 · 2 · 3 · 4 · Last             | 1 |
| **Weekday**           | Sunday … Saturday                | Sunday |

**A week belongs to the month its Sunday falls in**, **Monday to Sunday**, so **week 1** is the week
containing the month's first Sunday and **Last** is the month's final such week — a month with five
Sundays makes no fifth week. A week period returns seven dates from its Monday; a single-date period
returns the named weekday inside that week. What that gives for **cycle December 2026**, the cycle the
dialog previews:

| Period              | Cycle December 2026         | Why |
| ------------------- | --------------------------- | --- |
| **Communion Week**  | Mon 30 Nov – Sun 6 Dec 2026 | December begins on a Tuesday, so its first Sunday is the 6th and week 1 opens on the Monday before it |
| **Gospel Week**     | Mon 23 – Sun 29 Nov 2026    | the last week of the month before — November's, whose Sunday is the 29th |
| **Home Cells**      | Mon 30 Nov 2026             | the Monday of week 1, which is the Monday inside Communion Week |

**A week is Monday to Sunday** — the settled calendar (`524a52c`, hand-computed in
`tests/domain/periods.test.ts`), which supersedes the Sunday-start reading this pair was first cut on.
The Communion Sunday is the same day under either reading; only the week's span moves. Under the
superseded reading the same cycle drew Communion Week as Sun 6 – Sat 12 Dec and Home Cells as Mon 7 Dec,
and Gospel Week as Sun 29 Nov – Sat 5 Dec; both states are re-cut, so the table above is what they
carry.

The date to look at is the one that moved furthest: **a month that begins on a Sunday** — its first
Sunday is the 1st, so week 1 opens on the Monday before it and closes on the 1st, and the period
straddles the month boundary (November 2026: Mon 26 Oct – Sun 1 Nov). The boundary shape put the same
period in the week ending the Saturday before (25–31 Oct).

The seeded trio, in the vocabulary, is the list's rule column verbatim: Communion Week **every month,
week 1, Sunday**; Gospel Week **every month, the month before, week last, Sunday**; Home Cells **every
month, week 1, Monday**.

**Rule kind and Which week retired with the offset they stored.** The old dialog asked a resolver
shape — "The week before the month's first weekday" / "One date per cycle" — and a `weeksBack` radio
group; the new one asks the position, because that is what the spec resolves. The four visible
controls sit in one **2 × 2 grid** (Cadence and Month, then Week and Weekday), which is as short as
five controls allow; the fifth appears only for a quarterly period.

### The three tooltips, and the one drawn open

`mock.css` has neither an info icon nor a popover, so both are the page's own: a 14 px circled `i`
drawn at the shell's `stroke-width="1.3"` (the top bar's and submenu's weight), and a `.pe-tip` card
— the dialog's surface, border, radius and shadow at 12 px, with a caret pointing at the icon. The
affordance is shorter than the label's 20 px line box, so **the label rows do not grow**.

| Beside                 | Tooltip copy (exactly as drawn) |
| ---------------------- | ------------------------------- |
| **Week**               | "A week belongs to the month its Sunday falls in, Monday to Sunday: week 1 is the week containing the month's first Sunday, and Last is the month's final such week, so a month with five Sundays does not make a fifth week." |
| **Resolves to — cycle December 2026** | "Nothing here is retroactive: an event already created from Communion Week keeps the dates it was saved with and its stored name." |
| **Definition (optional)** | "The rule is the authority: plain words for the officer, shown beside the choice. A blank one is accepted." |

The card that explained the rule kind retired with the control: its "a shape the resolver does not have
is a new kind in code" sentence was about the old kind vocabulary, and this dialog's options are two
words each. **Cadence**, **Month** and **Weekday** therefore carry no icon either — the weekday names
itself, and the other two are plain English. The Week card is the one that earns its place, because the
week numbering is the part of the rule a reader cannot infer.

The **Definition** card is drawn **open** — it is the field at the end of the form, so its card opens
over its own textarea and hides nothing else: the labels, the rule, the Resolves-to block and the
footer all stay readable, which is what makes the pattern visible in a still. The other two cards are
closed and in the DOM with `hidden`. The **Resolves to** card is the one card that opens **upwards**
(`.pe-tip.above`): it explains the resolved dates, so it must not cover them — it sits over the Week
and Weekday pair instead, which is where it was measured when opened.

Field list, in order, exactly as drawn:

| Order | Control                                              | Kind                  | Explained by |
| ----- | ---------------------------------------------------- | --------------------- | ------------ |
| —     | `communion-week · Active · 3 events scheduled ahead` | context line          | — |
| 1     | **Name**                                             | text input            | label alone  |
| 2     | **Cadence** · `Every month` / **Month** · `This month` | two selects, one grid row | labels alone |
| 3     | **Week** ⓘ · `1` / **Weekday** · `Sunday`            | two selects, one grid row | tooltip on Week |
| 4     | **Resolves to — cycle December 2026** ⓘ · `Mon 30 Nov – Sun 6 Dec 2026` | preview block, read-only | tooltip, opening upwards |
| 5     | **Definition (optional)** ⓘ                          | textarea, the dialog's only prose field | tooltip, drawn open |

**Month in quarter** has no row: it is the quarterly cadence's control and this state is monthly, so it
is absent from the markup rather than disabled — an inert control would say the rule has six parameters
when a monthly one has four.

What each ruling changed, measured in the same browser and viewport:

| State            | First cut                | After the archive ruling | After the text ruling    | After the tooltip ruling | After the sentences ruling | After the ordinal ruling        | After the landing-page ruling |
| ---------------- | ------------------------ | ------------------------ | ------------------------ | ------------------------ | -------------------------- | ------------------------------- | ----------------------------- |
| `25` edit dialog | 832 px tall, body 720 px | 755 px tall, body 643 px | 528 px tall, body 416 px | 528 px tall, body 416 px | 572 px tall, body 460 px   | 528 px tall, body 416 px        | **528 px, body 416 px**       |
| `24` list panel  | 348 px, rows 78 / 63 / 63 | 348 px, rows 78 / 63 / 63 | 295 px, rows 78 / 63 / 63 | 295 px, rows 78 / 63 / 63 | 295 px, rows 78 / 63 / 63 | 314 px, rows 78 / 81 / 63       | **209 px, rows 57 / 57 / 57** |

The dialog is back to 528 px — 59% of the 900 px viewport, with 186 px of page above and below it — and
the ordinal ruling takes back exactly the 44 px the sentences ruling spent: two 30 px rows of selects
instead of a three-row radio group. The list's last two cuts each took height out: the ordinal ruling
added 19 px to the rule column's wrap, and the landing-page ruling removes the panel head (50 px) and
the header row's extra 4 px, and sets every row to the grid's 57 px — 51 px in rows alone, against the
old 78 + 81 + 63 — so the panel is 209 px. Above it, the meta now fits one line, which lifts the whole
frame by 18 px.

The values are the set's own, not placeholders:

- **Communion Week reads 3 events.** The three are the events `26` lists, and the count is 3 because a
  count and the list it links to must agree:
  1. **Miracle Sunday choir ministration** — `22-event-detail-period`, Communion Week / Sundays /
     monthly, anchored at 30 Nov 2026. Its three dates are the Communion Sundays of the three cycles
     its 90-day window (30 Nov 2026 → 28 Feb 2027) covers: **6 Dec 2026, 3 Jan and 7 Feb 2027**.
  2. **Communion Week Evening Service** — one cycle, December 2026: **Mon 30 Nov – Sun 6 Dec 2026**,
     the seven dates `10-event-create-period` resolves.
  3. **Communion Week Teaching** — one cycle, January 2027: **Mon 28 Dec 2026 – Sun 3 Jan 2027**.

  `26`'s badge prints the same 3. Nothing in the list is a number the reader cannot check against a
  rule on this page.
- **Gospel Week and Home Cells read 0**, because no state in the set schedules into them. A non-zero
  count there would be a figure a reviewer could not check against anything — and their zero is **plain
  muted text**, not a link, since a link into an empty list is dead.
- The dialog edits **Communion Week**, so the definition it shows is the real one, and its preview says
  **Mon 30 Nov – Sun 6 Dec 2026** — the settled Monday-start reading, the same week `26`'s second row
  occupies.

The **Restore** branch is drawn in the builder (`rowMenu()` and the state pill both read `active`) but
**not visible in this cut**: the set seeds three active periods and Show archived is off, so there is no
archived row to restore. Turning the switch on, or archiving one of the three, would change the seeded
rows and counts this round was told to keep; the branch is verified by flipping a row locally, where it
renders `Archived` and a kebab whose menu holds `Restore` alone, in the same 57 px row.

The dialog is drawn **clean, with no `422` state**, and it now has none to draw: a blank definition is
accepted, and the draft's only refusal (`422` on a blank definition) retired with the text ruling.
Nothing in the cut sets a field-level error, so a second dialog state would show nothing the first does
not.

Things this cut leaves open, because the spec does not settle them:

- **"Week 4" in a five-Sunday month is undefined.** The tuple offers 1, 2, 3, 4 and Last, and the spec
  says a month with five Sundays "does not create a fifth week" — so January 2027 (Sundays 3, 10, 17,
  24, 31) is either week 4 = 24 Jan and Last = 31 Jan, or week 4 = Last = 31 Jan. The two readings
  differ for any period that names week 4. The resolver needs the answer before one does, and this cut
  draws week 1, so it is reported rather than drawn.
- **The quarterly cadence is not drawn anywhere.** Month in quarter has no state, and its interaction
  with **Month** is unstated: for a quarterly period that takes "the month before" of a first month of
  quarter, is the month before the quarter's first month or the quarter's previous third month? A
  second dialog state is the honest way to show the control; this pair draws the monthly one because
  Communion Week is monthly.
- **The open Definition card covers the note's own text.** A tooltip is transient in use, but a still
  has to choose one to show, and the Definition card sits over its textarea — so in `25` the seeded
  note is half hidden. Nothing else is covered, which is why it was chosen; it is one `hidden`
  attribute to move.
- **The page's own meta line still explains.** The sentence under the title ("The periods the event
  form offers by name: a rule the resolver evaluates, never a list of dates.") is the page's subtitle
  rather than a field hint, and `26` carries one too, so it stayed. Strip it too if "no inline prose"
  is meant to cover the whole surface.
- **The label word.** `Definition (optional)` was chosen over `Note (optional)` because the field is
  `definition` in the table, the route and the list's column header, and the set already labels
  optional fields `X (optional)`. The draft calls it "the note that explains the period", so `Note`
  would read more like free text and less like a catalogue term; the two are the same field and only
  one label can be drawn.
- **A longer definition pushes the row past the grid.** The spec allows free text, and this cut trims
  the three seeded notes to one sentence so each takes exactly two lines at 452 px. A period whose note
  runs longer makes its row taller than an event row. A build needs a decision — clamp with the full
  text available, move the note into the edit dialog only, or accept the taller row — and this cut
  takes the third by keeping the words short, which is not a rule the data can enforce.
- **The counts are "events that use it", and the header now says Events.** The draft's sentence is "how
  many events use it — the count is a link"; the retired header "Future events" narrowed it to future
  ones. Here the two coincide, because all three Communion Week events are ahead of today, but they
  diverge the moment a period holds a past event: this column counts it and `26` shows it, which is the
  spec's reading. The header now matches.
- **The kebab is icon-only, and FR-9a bans an icon-only page menu.** The ban is about the page-level
  trigger ("a bare kebab is not legible enough to find"); the row menu is the events landing page's
  adopted pattern (owner, 2026-11-22, `EVA-ROW-MENU`), and the spec's 2026-11-25 ruling names the
  kebab row menu outright. The trigger carries an `aria-label` naming the period, so it is legible to
  a screen reader and consistent with the list beside it.
- **Archiving has no confirmation step.** Archiving is reversible (`active = false`, and Restore is the
  row's other verb), so a confirm dialog would be a second state for one click; the not-retroactive
  sentence lives in the **Resolves to** card, which is the one place the officer is looking at dates a
  change cannot rewrite.

## `26`: the count's destination (new, 2026-11-24)

`#/events?period=communion-week` — the events list the count opens — drawn in `01-events-list`'s idiom
so the two read as the same list twice: the same shell, the same page head (crumb, title, badge, meta,
`Refresh` then the `Actions` menu holding `New event`), the same chip toolbar, the same panel and
`act-table` (the name as the row's link over its meta line, Kind, When, Venue, Attendance, Offerings,
Status), the same 57 px row. There is no trailing column: the row ends on its status pill.

What the filter changes:

| Part | Drawing | Why |
| ---- | ------- | --- |
| The chip | `Period: Communion Week ×` — the toolbar's first chip, filled (`--nav-active`), its value in ink and "Period:" muted, the cross in a 20 px hit box | The officer sees why the list is short and can clear it; an applied filter reads as filled before a word is |
| The count | `3 events` in the page-head badge | The same number `24` prints, in the position `24` uses for `3 active` — so the pair can be read against each other |
| The rows | Three, each carrying `Communion Week · EVT-2026-…` under its name | The predicate is visible in the row, not only in the chip: every row names the period the filter matched |
| The date chips | **not drawn** | `01`'s `From`/`To` chips are a past window. The period's events are all ahead (30 Nov 2026 – 7 Feb 2027), so a past window would hide exactly the rows the count counted — the disagreement the spec forbids — and narrowing the window in this state alone would say the filter moved the dates. The period is the list's only active filter and the toolbar says so: one applied chip, then the unset status select |

The three rows are the three events `24` counts, and the two that are not `22`'s are derived from the
same settled calendar:

| Row | Provenance | Kind | When | Venue | Attendance |
| --- | ---------- | ---- | ---- | ----- | ---------- |
| Miracle Sunday choir ministration | Communion Week · EVT-2026-042 | Recurring | Monthly on Sunday · next 6 Dec 2026 | Main Auditorium | 12 expected |
| Communion Week Evening Service | Communion Week · EVT-2026-045 | Standalone | Mon 30 Nov – Sun 6 Dec 2026 | Main Auditorium | — |
| Communion Week Teaching | Communion Week · EVT-2026-046 | Standalone | Mon 28 Dec 2026 – Sun 3 Jan 2027 | Upper Room | — |

- **Kind** uses the model's two types: a period event with a frequency is `Recurring`; a one-cycle one
  stores its dates and is `Standalone`. `01`'s `Series`/`Standalone` vocabulary is the retired one.
- **Attendance** shows `12 expected` on the first row because `22` reports 12 expected at every date
  (its Choir audience), and `—` on the other two, which is `01`'s mark for an event no date of which has
  started. Mixing the expected half into that column is the one place this table's cell vocabulary
  stretches: `01` writes `0/0` and percentages for events with a live count, and neither of these has
  one yet.
- **Status** is `Active` for the recurring event (the series is live) and `Upcoming` for the two
  standalone ones, which is `01`'s pill pair for the same distinction.

`01-events-list.png` is **1480 × 1000**, not the set's 1440 × 900: it predates the frame standard, as do
`03`, `04`, `05`, `08` and `09`. `26` is cut at 1440 × 900, so a pixel diff against `01` is all
difference and proves nothing; the two are compared by eye and by geometry (the panel starts at the same
y, 208, the rows are 57 px in both) rather than by the 1:1 tool, and re-cutting `01` to the frame is its
own job. `24` now sits on the same geometry — head 80, toolbar 160, panel 208, rows 57 — so the
catalogue and the list it opens are measured against each other as well as by eye.

### The name navigates, and the row has no verb (owner, 2026-11-25)

The first re-cut of `26` followed `24` literally and gave the row a kebab whose card held `Open`. The
owner's correction on the same day settles the event row's own shape:

> On the events grid the **event name is the navigation** — it opens the event detail. There is **no
> `Open` row verb at all**, in the row or in the kebab. This matches the signed landing-page claims
> (`EVA-ROW-MENU`, `EVA-NO-OPEN`).

So the row's name is an `<a class="link act-name" href="#/events/evt-2026-…">`, the set's `.link`
treatment carrying `.act-name`'s ink and weight exactly as `24` renders a period's name, and the text
`Open` is gone. The **kebab column is gone with it**: `EVA-ROW-MENU` names a trailing row menu but no
non-navigation event action, and `member-registrations-ui.md`'s 2026-11-23 ruling is that the events
list carries no per-row write verbs — so a card would hold nothing, and an empty menu is not shipped.
The grid ends on **Status**; when an event row gains a non-navigation action, it arrives as `24`'s
column, 56 px wide with a 26 px trigger.

Everything the row is *about* is unchanged: the `3 events` badge, the `Period: Communion Week ×` chip,
the three rows' provenance lines, their kind, when, venue, attendance and status cells, and the 57 px
row. Only the last cell's content and the column count moved.

The two superseded cuts are archived — `26-…-v1.png` (the `Open` link) and `26-…-v2.png` (the kebab
holding `Open`, superseded in this same round). The 1:1 against **v2** (`1to1-26-v2-v3.png`) differs on
32,496 pixels in a 1116 × 258 box at 293, 209 — the header row and the three body rows, where the kebab
column left and the seven data columns re-spread — max channel delta 248. The 1:1 against **v1**
(`1to1-26-v1-v3.png`, the net change) differs on 19,660 pixels in an 830 × 175 box at 559, 223: from the
Kind column rightward, because the Activity cell's left edge and its name never moved. Nothing above
the header row differs in either comparison — the page head, filter row and panel top are pixel-identical.

## The occurrence surfaces of the event detail (round `occurrence-media-portal`, 2026-12-23; row re-cut 2026-12-24)

Sixteen states of one screen, `#/events/:id`, cut against
`documents/specs/member-registrations-event-occurrence-media.md` (Q4-Q8, Q14-Q18, Q21-Q22, Q26) and its
user stories 3, 4, 7-9, 22-28, 30 and 31. They are generated from `build-occurrence-media.mjs`, which
lifts `02-event-detail`'s two style blocks and the set's `mock-shell.mjs`, and captured by
`capture-occurrence-media.mjs` at 1440 wide: page states as the whole `body` (as `02`, `13`, `14` and
`27` are), dialog states at the 1440 x 900 frame so the dialog over its occurrence is the drawing.

The fixture is **Sunday Evening Service** (EVT-2026-032, Sun 6 - Sun 20 Dec 2026, 17:30-19:30, Main
Auditorium, Everyone, Africa/Accra) - the event `13-event-detail-draft` draws as a draft and `28`-`32`
published. Its audience is the one those states published to: 150 active members, email 97, WhatsApp 54,
SMS 128, inbox 128, against a church `sms_confirm_threshold` of 100 - which is why the 128-SMS reach
asks for the typed acknowledgement. **Today is Sun 13 Dec 2026**, the middle occurrence, the one date
manual Mark opened is allowed on.

### The row carries no inline run; its menu does the work (owner, 2026-12-24)

One ruling shapes every detail state in the set, and it is the built `RowActionsMenu`
(`ui/src/components/RowActionsMenu.tsx`, P-1): **the occurrence date cell is the row's navigation** to
the attendance rows - so there is no `View rows` button and no inline verb run, and the row keeps its
compact height - and **every generic verb sits in the row's trailing menu**, an icon-only kebab named
`More actions for <date>`, with the destructive `Cancel` after a separator and last. A row whose menu
would hold nothing draws no kebab at all. The menu's items are drawn text-only: `RowAction.icon` is
optional in the build, and five new glyphs would be five new drawings.

The headcount cell keeps its own controls (`Record headcount`, `Import`, `End of session`): those are the
attendance feature's inline row verbs under FR-4b/AC-3 and are not menu items.

| State matrix (owner, 2026-12-24, Q2) | The row's menu |
| --- | --- |
| Draft event | `Sub-activities`, `Media` (preparation), separator, `Cancel` **disabled** - and because a closed menu cannot say why, the panel states that a draft has nothing cancellable yet (AC-62) |
| Active, past unopened occurrence | no opening verb; `Sub-activities`, `Media`, separator, `Cancel` |
| Active, today's unopened occurrence | `Mark opened` first, then the two panels and `Cancel` |
| Active, future unopened occurrence | `Scheduled open` first - offered whether or not an `Opening set · time` already exists - then the panels and `Cancel` |
| Active, unvoided opened occurrence | `Void opening` first (past or today), then the panels and `Cancel` |
| Archived event, cancelled occurrence | the two panels as **read-only** entries only; no opening verb, no `Cancel` |
| `member_date` event | no occurrence menu and no panels at all (Q12) |

`53-occurrence-row-menu` is the one state that draws a menu **open** - on today's row, flipped upward the
way Fluent flips a popover at the frame's edge - so the owner can read the card's contents: `Mark opened`,
`Sub-activities`, `Media`, the separator, `Cancel`. Every other state draws its menus closed.

| File | State |
| ---- | ----- |
| `38-occurrence-surfaces` | The active detail with the settled rows: the date as navigation, a trailing menu on each row (`Void opening` on the opened 6 Dec row, `Mark opened` on today's, `Scheduled open` on 20 Dec), and the separate **Opened · 17:31** / **Opening set · 17:30** markers beside the pills |
| `39-mark-opened` | The Mark opened confirmation: occurrence/date/venue, the server-computed reach (**128 of 150**, Email 97 · WhatsApp 54 · SMS 128 · Inbox 128, counts only and no member list), the frozen template that sends it, and the append-only fact the marker records |
| `40-mark-opened-acknowledgement` | The same dialog above the threshold: **Type 128 to confirm**, its hint, and Mark opened unavailable until a count is typed |
| `41-mark-opened-no-notice` | The **"no trigger notice will send"** state: no plan in force, every channel 0, the footer verb **Record the opening**, and the copy that a later plan never sends it retroactively |
| `42-scheduled-open` | Date and time **empty by rule** (there is no default and no automatic schedule) in the event's timezone, the tick copy, the officer in charge, and the existing 20 Dec 17:30 schedule with its **Clear schedule** verb |
| `43-void-opening` | Voiding the 6 Dec opening: the opened fact's actor and instant, the **required reason**, and the effect copy - a pending trigger is suppressed, a sent notice cannot be unsent, both facts remain, no second automatic notice |
| `44-sub-activities` | One occurrence's sub-activities: Bible study 18:00-19:00 `Scheduled`, Sermon 19:00 `Cancelled` with its reason, the venue shown as **inherited**, the **Add sub-activity** verb, and the note that no automatic notice tells members of a move or cancellation |
| `45-sub-activity-dialog` | The add/edit dialog: short required name, required start, optional end, the inherited venue read-only, and the tick copy (nothing after the start; a retime or cancel before it moves or stops the pending notice) |
| `46-sub-activity-cancel` | The cancel confirmation: cancelled and never deleted, the optional reason kept on the history, its pending `activity_start` stopped if it has not fired |
| `47-occurrence-media` | Four items across **draft / published / withdrawn** with title, link or PDF type, the sub-activity scope, posted and visible-until instants, the revision, **no inline verbs** (each row's verbs are in its trailing `More actions for <title>` menu), the read-only **Verified access** badge (Allowed / Off / read-only) with its shareable-by-link warning, and the occurrence's **Event access code** panel in its not-issued state |
| `48-media-add` | The add-item dialog: **HTTPS link or PDF upload**, the link and title fields, the description with its **280-character** count, the sub-activity scope, optional visible-until, **Copy to future occurrences**, **Allow verified anonymous access** (off by default), and the shareable-by-link / no-member-personal-data warning; the page behind is the menu-only table |
| `49-media-post` | Post: occurrence and date, the per-channel reach, the shortened `bit.ly/<10-char>` link the notice carries (absolute `https://` in email and SMS, host and path in inbox and the USSD body), the copy that WhatsApp carries the title alone and **no file is attached on any channel**, the typed acknowledgement 128 SMS requires, whose hint is the built dialog's — "…above the 100 this church confirms. Not a figure to work out." — and the item's verified-access state (off, so the code will not list it and its link is unchanged) |
| `50-media-post-no-notice` | Post with the frozen revision carrying no `media_posted` content: the fact is recorded, every channel 0, the item is still visible at its shortened `bit.ly/<10-char>` link, Post stays available, and the same verified-access line |
| `51-media-withdraw` | The optional reason, the optional visible-until (a date keeps it live until then), and the effect: the link answers **404**, the item leaves USSD and the member's list, the row and its revision are kept — over the menu-only table |
| `52-occurrence-readonly` | A **cancelled occurrence** (20 Dec, opening cleared) with the reason banner and both panels drawn without a write verb, no row menu, a read-only **Verified access** column and no access-code panel - nothing surfaced, nothing deleted |
| `53-occurrence-row-menu` | The row menu drawn **open** on today's occurrence: `Mark opened`, `Sub-activities`, `Media`, the separator and `Cancel`, with the panel's clip lifted so the card is whole. Re-cut in this round as a knock-on: the menu now draws the component's own surface (`OCC_ROW_CSS` reaches the page - pressed kebab, menu card, the row marked as its owner); the items are unchanged |
| `54-media-verified-allowed` | The allowed cut of `47`: the two live items carry an **Allowed** badge, the draft stays Off (its flag takes effect at Post) and the ended row reads `read-only`; verbs are in the row menus, and the **Event access code** panel shows the code's **hint** (`Code 48***1`), the active code's expiry, the redemption aggregate with the line that redemptions count entries not people, and the **View all codes** / **Void** verbs |
| `55-event-access-code-issued` | The **show-once** dialog: the six-digit code `482911` with **Copy**, the copy that closing it is the end (never listed, looked up or recovered; the record keeps its hint `48***1` and a hash), the venue-announcement line (no SMS, WhatsApp or email, no attendance or member row), and the default expiry at the occurrence's end with the superseded previous code named |
| `56-event-access-code-list` | The code history dialog: **Active / Expired / Voided** rows on one occurrence, each naming its code by its **hint** in an **Event code** column (`48***1`, `73***6`, `21***9`; a pre-hint row would read `******`), the hint explained as two digits, three masked, the last digit and the rest hash-only, **Redemptions** explained as successful entries rather than people, issuer and instant, expiry, last redeemed, the Active row's **Void**, and the voided row's reason |
| `57-media-edit` | The **Edit media** dialog (owner feedback 2026-12-25), reached from a row's `Edit media…`: the item's link, title, scope, description, visible-until, and its own **Verified access** group - the `Allow verified anonymous access` checkbox **on**, the line that the item is listed in the event access code, and the warning that it stays shareable by anyone holding its link and must not contain member personal data |
| `58-media-row-menu` | The media row's trailing menu drawn **open** on the allowed live item: `Edit media…`, `Replace…`, the separator and `Stop sharing` - the pattern every row follows, with the kebab's pressed state and the row marked as the menu's owner |

The **opened marker is a fact, not a state** (FR-4b, Q4): it sits under the status pill and never reads
as a close. `Live` stays clock-derived and **End of session** is still the only close.

### Verified anonymous access (spec `member-registrations-verified-anonymous-access.md`, 2026-12-25; row pattern re-cut on owner feedback)

Two controls on the Media tab, both occurrence-scoped and both drawn in `47`, `54`-`58`:

- **The per-item flag lives in the Edit dialog, not on the row** (owner, 2026-12-25: "row actions inline
  not recommended"). The table's **Verified access** column is a **read-only status**: an accent
  **Allowed** badge when the item is in, a muted **Off** when it is not, and `read-only` on an ended or
  withdrawn row. The control itself is the Fluent `Checkbox` in the item's own dialog - `Allow verified
  anonymous access`, with the warning that an allowed item is reachable from the occurrence's event
  access code and **stays shareable by anyone who holds its link**, so it must not contain member
  personal data. `48` draws it **off** in the add dialog (a draft's flag takes effect at Post); `57`
  draws it **on** in the Edit dialog for the live item, whose row behind carries the **Allowed** badge.
- **The row's verbs are its trailing menu** (the same `RowActionsMenu` the occurrence rows use):
  `Edit media…`, `Replace…`, the separator, `Stop sharing` on a live item; `Post live…`, `Edit media…`,
  `Replace…` on a draft; nothing on a withdrawn row, which is read-only. The menu is drawn open once
  (`58`) so its contents are reviewable, and the trigger is `More actions for <media title>`. Choosing
  `Edit media…` is how the flag is reached: the flag is a property of one item with an audit trail and a
  warning, and a second entry point in the menu would duplicate the rule rather than shorten the path.
  The menu control, its pressed state and the row's owner tint are `OCC_ROW_CSS` from `occ-row.mjs`,
  now injected into every state this builder writes.
- **The Event access code panel.** One shared six-digit code per occurrence, issued by any
  authenticated officer: `Issue code` in the panel head, the plaintext shown **once** in `55` with a
  Copy button (`482911` is the synthetic drawing; the build's code is a CSPRNG draw), and the derived
  statuses **Active / Expired / Voided** in the history dialog (`56`) with issuer, expiry, the
  aggregate `redemptions` and `last redeemed` - never the plaintext - and the Active row's **Void**.
  `54` is the running state: the panel carries the code's **hint** (`Code 48***1`), the active code's
  expiry, its aggregate and the two verbs. `47` is the state before anything is issued and shows no
  code value at all.

**The hint is the mask** (owner, 2026-12-25: "add last digit to hint as well. eg. 48***1"). Every code
row in `56`, and the active fact line in `54`, names its code by a stored hint: **two leading digits, three
`*`, the last digit** (`48***1`, `73***6`, `21***9`). The rest is kept only as an HMAC, so the full code
cannot be listed, looked up or recovered; it exists once, in the dialog that issues it (`55`, whose
`482911` is the one plaintext a screen carries, and whose hint `48***1` matches the list). A code issued
before hints were kept reads `******`. The build must therefore persist the three disclosed digits
(`code_hint`) beside the hash - a data-model addition for Round B, not a change to what is stored about a
caller.

**Redemptions are entries, not people** (owner, 2026-12-25: "explain meaning of redemptions"). Both `54`
and `56` say so in words: redemptions count successful code entries, the same person entering the code
again in a new session counts again, so 37 is not 37 people. That is the honest reading of the aggregate
the spec keeps (`redemption_count` / `last_redeemed_at`) with no per-attendee ledger.

`56`'s three rows are one occurrence's history and they add up: the active code was issued at 17:30
(today's occurrence, expiring at its 19:30 end, 37 redemptions), a deliberately short 12:00 expiry
expired earlier the same day (4), and the code issued the evening before was voided at 09:10 with the
reason "Shared in the wrong group chat" (12). Issuing the 17:30 code superseded nothing: the earlier
rows were already expired at that instant, which is why no row reads `superseded` here.

The page grew: `47` is **962** and `54`/`58` are **1013**/**990** px tall at 1440 wide, inside the set's
existing range for a page state (`02` is 944, `52` is 959), and `55`-`57` are the 1440 x 900 frame with
the dialog over it. `52` stays 959.

**A knock-on this round fixed:** `53-occurrence-row-menu` predated `OCC_ROW_CSS` reaching the page, so the
occurrence menu it draws open was unstyled - default button boxes, no menu surface - while `58` draws the
same component correctly. `53` is therefore re-cut in the same pass (its items and copy unchanged) so the
set draws one menu surface, not two. `52` moves with it for the same reason: its occurrence kebabs are now
the component's own.


### The six details re-cut to it (owner, 2026-12-24, Q4-Q6)

`02-event-detail`, `13-event-detail-draft`, `14-event-detail-archived`, `22-event-detail-period` and the
five publish states `28`-`32` all draw the same row now. `02` and `38`-`53` come from
`build-occurrence-media.mjs`; `13`, `14` and `22` are patched in place by
`build-legacy-occurrence-rows.mjs` (idempotent: a file already carrying `class="occ-menu"` is left
alone); the row markup itself lives once, in `occ-row.mjs`, and `build-publish-states.mjs` swaps `13`'s
draft matrix for the active one in the two active states.

- **`02`** - the active detail: the date becomes a link, the four rows lose their inline run for the
  menu (`Void opening` on the three opened dates, `Scheduled open` on 29 Nov), and the panel caption
  says where the verbs went. Its shell is the set's, and three mangled `·` separators are repaired.
- **`13`** - the draft: preparation rows, `Cancel` disabled, and the sentence under the panel that
  explains it. Its shell is the set's too, and with it `28`-`32` inherit both.
- **`28`-`32`** - the five publish states, regenerated from the re-cut `13`; `30` and `31` carry the
  **active** matrix on their rows.
- **`14`** - the archived detail: read-only entries only, and the frame moves from the legacy
  1480 x 1483 to the set's 1440 x 900.
- **`22`** - the period detail: the same affordance on its three date rows, its period provenance, rule
  panel and 12-expected counts unchanged.

`08` and `09` are **not** re-cut: they predate the 1440 x 900 frame and draw their own older table, and
`09` is a retire candidate in the backlog. `34-event-detail-member-date` keeps no occurrence controls
(Q12).

To regenerate: `node mockups/v2-events/build-occurrence-media.mjs` (all, plus `02`; one prefix, e.g.
`... 44-`, rewrites one state, and `... 02-event-detail` rebuilds the detail alone), then
`node mockups/v2-events/capture-occurrence-media.mjs 44-` for that state's image. `02`'s note can be
passed as a second argument. The legacy three: `build-legacy-occurrence-rows.mjs [13-|14-|22-]`; `14`'s
own recorder is `capture-archived-detail.mjs`, `13`'s is `capture-event-detail-draft.mjs`, `22`'s is
`capture-event-detail-period.mjs`, and `28`-`32` rebuild through `build-publish-states.mjs` from `13`.

## Run it

The prototype lives at `%TEMP%\opencode\v2-shell-mock`:

```powershell
cd $env:TEMP\opencode\v2-shell-mock
npm install
npm run dev
```

Useful review URLs:

- `http://localhost:5173/?section=events&sub=events`
- `http://localhost:5173/?section=events&sub=events&event=evt-2026-014`
- `http://localhost:5173/?section=events&sub=series`
- `http://localhost:5173/?section=events&sub=series&series=SER-1`
- `http://localhost:5173/?section=events&sub=offerings`
- `http://localhost:5173/?section=events&sub=events&event=evt-2026-014&dialog=attendance&date=2026-10-14`
- `http://localhost:5173/?section=events&sub=events&event=evt-2026-014&dialog=terms&offering=off-pledge`

## Decisions recorded

- Event = first-class dated instance with optional `seriesId`; `EventSeries` remains the recurring
  template. A standalone multi-day conference does not create a dummy series.
- Event fields include `eventNo`, name, `seriesId?`, ministry, timezone, start/end date, start/end
  time, **venue type (`auditorium`/`virtual`/`hybrid`)**, venue name, status and description.
- Storage is `event_instances` + `event_instance_dates`; the REST resource remains `/v1/events`.
  `event_instance_dates` carries each dated session; attendance is imported per event date.
- Attendance report is per event/date; the summary cannot be derived from the current per-member API
  alone.
- Visitors may give with name + phone and receive a receipt; no member record.
- Pledges require one active presbyter; USSD falls back to the member's shepherd, then the offering's
  default officer, and an admin can reassign.
- An offering can expire with the event or at a later date; expiry blocks new gifts, not honoring a
  pending pledge.
- USSD shows the current/next active event and a short offering list, not a long catalogue.
- Financial totals stay behind the connect gate; visitors are aggregated separately.

The spec is [`documents/specs/member-registrations-events-offerings.md`](../../documents/specs/member-registrations-events-offerings.md).
The existing series/occurrence/import endpoints are implemented; the event aggregate and the offerings
API are proposed.
