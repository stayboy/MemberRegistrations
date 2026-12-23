/*
 * Emits the named-period catalogue admin, two states:
 *
 *   24-periods-list         the catalogue in the **events landing page's** idiom (owner, 2026-11-25):
 *                           the same page head (crumb, title, count badge, one-line meta, Refresh then
 *                           the page's one verb), the same 32 px filter row, the same `act-table` grid
 *                           and the same 57 px row - name over its wire id, the definition in plain
 *                           words, the rule in words, the count of events as a link, the state, and a
 *                           trailing **kebab row menu** holding Create event / Archive. No panel head,
 *                           no caption line and no text `Actions` trigger.
 *   25-period-edit-dialog   the add/edit dialog over that list, editing Communion Week, in the
 *                           draft's order (owner, 2026-11-24): name, the ordinal rule (cadence, the
 *                           month it counts from, the week, the weekday), the cycle it resolves to,
 *                           then the optional definition last. No archive toggle, and no hint
 *                           paragraph under any field. Its background is the re-cut list, all menus
 *                           closed.
 *
 * Cut against `documents/specs/member-registrations-event-periods.md`, section "Managing the period
 * catalogue (draft, 2026-11-24)", and `member-registrations-ui.md` FR-42e (where a page's verbs live)
 * and FR-9a's one-verb rule. `26-events-list-filtered-period` is the structural reference: the same
 * frame, filter row, `mock-table act-table` grid and row rhythm as `01-events-list`.
 *
 * The owner's 2026-11-25 ruling is the one that shapes `24` now:
 *
 * > It follows the events landing page: the same grid, the same header and filter row, and the same
 * > kebab row menu for actions - so a period row and an event row read the same way and one learned
 * > menu serves both.
 *
 * So the bespoke list panel retired: its `Periods / 3` head, the `Future events` count with its
 * caption line, the `Actions` text trigger and the taller prose rows all went. What remains is `26`'s
 * frame and `01`'s grid, with the period's own columns.
 *
 * The rulings this cut carries, unchanged:
 *
 * 1. **The count is the way into the events list** (owner, 2026-11-24). The count is a **link** to
 *    `#/events?period=<id>`, where the events list shows the same events with the period as a
 *    removable chip; a **zero count is plain muted text**, because a link that lands on an empty list
 *    is a dead control. The two read the same `period_id`, so the number and the list it opens cannot
 *    disagree. Communion Week reads **3**, the rows `26` lists; Gospel Week and Home Cells read **0**.
 * 2. **Each row can start an event from its period** (owner, 2026-11-24): `Create event` opens
 *    `#/events/new?period=<id>`. It is offered on an active row only, because an archived period is no
 *    longer offered by the form.
 * 3. **Archiving is a row action, not part of the dialog** (owner, 2026-11-24): the kebab holds
 *    `Create event`, a divider, then `Archive`; an archived row's kebab holds `Restore` alone, and the
 *    State column reads `Archived`.
 * 4. **The calendar is the settled Monday-start one** (`524a52c`, hand-computed in
 *    `tests/domain/periods.test.ts`): a week is **Monday to Sunday** and belongs to the month of the
 *    Sunday that closes it. The definitions say so, and the rule column is the spec's ordinal tuple.
 *
 * The page lives in the Admin section (`#/admin/periods`), beside Ministries and Audiences (FR-42d),
 * which is why the shell is asked for `section: 'admin'`; the Events section's states are unchanged.
 *
 * Run: `node mockups/v2-events/build-periods.mjs`
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from './mock-shell.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/* ---------- the catalogue ---------- */

/*
 * The three periods the register starts with, seeded from the code constants the draft moves into a
 * table. The definitions are the parish's own words, kept to the one sentence that explains the rule:
 * the long preamble ("The week the parish prepares for its monthly communion service:") went when the
 * row became an event-shaped row, because a definition that runs to a fourth line would take the row
 * past the landing page's 57 px and the pair would stop reading as the same grid. The rule is the
 * authority; the definition is the note beside it.
 *
 * The event counts are the mock set's own population, not invented: three events are scheduled into
 * **Communion Week**, and `26-events-list-filtered-period` is the list they make when the count is
 * followed.
 *
 * 1. **Miracle Sunday choir ministration** (`22-event-detail-period`) - Communion Week, Sundays,
 *    monthly, anchored at 30 Nov 2026; its three dates are the Sundays of the three cycles its 90-day
 *    window covers: **6 Dec 2026, 3 Jan and 7 Feb 2027**.
 * 2. **Communion Week Evening Service** - one cycle, December 2026: the seven dates **Mon 30 Nov -
 *    Sun 6 Dec 2026**, which is the week `10-event-create-period` resolves.
 * 3. **Communion Week Teaching** - one cycle, January 2027: **Mon 28 Dec 2026 - Sun 3 Jan 2027**.
 *
 * Gospel Week and Home Cells read **0**, because no state in the set schedules into them; a count that
 * agreed with nothing else in the set would be a number a reviewer could not check. Their zero is
 * plain muted text - not a link - because there is nothing to open.
 */
const periods = [
  {
    id: 'communion-week',
    name: 'Communion Week',
    definition:
      'The month&rsquo;s first week, Monday to Sunday, closing on the first Sunday &mdash; the day the service is held.',
    rule: 'every month, week 1, Sunday',
    events: 3,
    active: true,
  },
  {
    id: 'gospel-week',
    name: 'Gospel Week',
    definition:
      'The week before Communion Week &mdash; the month&rsquo;s last week, Monday to Sunday &mdash; when ministries hold their meetings.',
    rule: 'every month, the month before, week last, Sunday',
    events: 0,
    active: true,
  },
  {
    id: 'home-cells',
    name: 'Home Cells',
    definition:
      'The Monday of Communion Week &mdash; one date, not a week &mdash; when the small groups meet.',
    rule: 'every month, week 1, Monday',
    events: 0,
    active: true,
  },
];

/* ---------- the page's own stylesheet ---------- */

const styles = `
      /* The events landing page's frame, carried page-locally the way 01-events-list and 26 carry it:
         mock.css owns the shell, the panel box, the buttons, the badges and the table's type, and these
         are the page's own. The strings are 26's, measured: head at y 80, toolbar at 160, panel at 208. */
      .mock-page {
        padding: 24px 32px 40px;
      }
      .mock-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 24px;
        flex-wrap: wrap;
      }
      .mock-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .mock-title {
        margin: 0;
        font-size: 28px;
        line-height: 36px;
        font-weight: 600;
      }
      .mock-meta {
        margin: 4px 0 0;
        color: var(--muted);
        font-size: 13px;
      }
      /* The filter row is 26's: one 32 px chip on the same 16 px foot, so the panel starts at the same
         y in both. Show archived is the list's only filter and it reads as a control, not a caption:
         the switch sits inside the chip rather than beside a loose label. */
      .mock-toolbar {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 0 0 16px;
      }
      .filter-chip {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        padding: 0 12px;
        border: 1px solid var(--control-line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink-2);
        font-size: 12.5px;
      }
      .filter-toggle {
        font: inherit;
        font-size: 12.5px;
        cursor: default;
      }
      .mock-panel {
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: 20px;
      }
      /* The open row menu is a child of the last row's cell, so the panel's overflow clip would cut it
         off at the panel's foot. Nothing paints past the rounded corners - the head and the cells share
         the panel's own surface - so the clip is safe to lift on this page. */
      .pl-panel {
        overflow: visible;
      }
      .mock-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .mock-table th,
      .mock-table td {
        text-align: left;
        padding: 8px 12px;
        border-bottom: 1px solid var(--hair);
      }
      .mock-table th {
        font-weight: 600;
        color: var(--ink-2);
        background: var(--surface);
      }
      /* Six columns in px, summing to the 1114 px table, so a row cannot reflow when the kebab gains a
         verb: identity (name over its wire id), the definition, the rule in words, the event count, the
         state, and the trailing menu. The definition and the rule each take exactly two lines at these
         widths - two 20 px line boxes plus the cell's 8 px padding is the landing page's 57 px row. */
      .pl-table {
        table-layout: fixed;
      }
      .pl-table th:nth-child(1) {
        width: 190px;
      }
      .pl-table th:nth-child(2) {
        width: 452px;
      }
      .pl-table th:nth-child(3) {
        width: 250px;
      }
      .pl-table th:nth-child(4) {
        width: 76px;
      }
      .pl-table th:nth-child(5) {
        width: 90px;
      }
      .pl-table th:nth-child(6) {
        width: 56px;
      }
      /* The row idiom is 01/26's: the name over its provenance, middle-aligned cells, one trailing
         control at the right edge. */
      .act-table td {
        vertical-align: middle;
      }
      .act-table td.row-actions {
        text-align: right;
        white-space: nowrap;
      }
      .act-name {
        font-size: 13px;
        font-weight: 600;
        color: var(--ink);
      }
      .act-meta {
        font-size: 11.5px;
        color: var(--muted);
      }
      /* The two prose cells keep the body's inherited 20 px leading, so their line pair is the same
         height as the identity block's and every row is the grid's 57 px. */
      .act-def {
        color: var(--ink-2);
        line-height: 20px;
      }
      /* The rule is a comma-separated tuple, so it breaks between its clauses and never inside one:
         each clause is atomic and the comma stays the break opportunity, so the words read in the order
         the resolver reads them. */
      .act-rule {
        color: var(--ink);
        line-height: 20px;
      }
      .rule-seg {
        white-space: nowrap;
      }
      /* The count is a link when there is something to open, and plain muted text when there is not. A
         zero link would be a dead control, so only a non-zero number is a link. */
      .ev-count {
        display: inline-block;
        font-size: 13px;
      }
      .ev-count.zero {
        color: var(--muted);
      }
      .status-pill {
        display: inline-flex;
        align-items: center;
        height: 18px;
        padding: 0 8px;
        border-radius: 9px;
        background: var(--ok-soft);
        color: var(--ok);
        font-size: 10.5px;
        font-weight: 500;
      }
      .status-archived {
        background: var(--field);
        color: var(--muted);
      }
      /* The row's only action affordance is the kebab (three dots), the events landing page's row
         menu: a 26 px borderless hit box and a bordered card on the page's shadow. It replaces the
         text Actions trigger this list used to draw, so a period row and an event row are learned once.
         One menu is drawn open on the last row, so the still shows its contents and the card falls into
         the whitespace below the grid rather than over another row's kebab. */
      .row-menu-wrap {
        position: relative;
        display: inline-block;
      }
      .row-menu-trigger {
        display: inline-grid;
        place-items: center;
        width: 26px;
        height: 26px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--ink-2);
        cursor: default;
      }
      .row-menu-trigger[aria-expanded='true'] {
        background: var(--field);
      }
      .row-menu {
        position: absolute;
        top: 28px;
        right: 0;
        z-index: 5;
        min-width: 184px;
        padding: 4px;
        border: 1px solid var(--control-line);
        border-radius: 6px;
        background: var(--surface);
        box-shadow:
          0 8px 16px rgba(0, 0, 0, 0.14),
          0 0 2px rgba(0, 0, 0, 0.12);
      }
      .row-menu[hidden] {
        display: none;
      }
      .menu-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 6px 8px;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--ink);
        font: inherit;
        font-size: 13px;
        text-align: left;
        cursor: default;
      }
      /* The first item carries the hover fill: a still has to show the menu in a state, and this is the
         item a pointer would be on as the card opens. */
      .menu-item:first-child {
        background: var(--field);
      }
      .menu-divider {
        height: 1px;
        margin: 4px 2px;
        background: var(--line);
      }
      /* The dialog is mock.css's .dialog (560 px, head, body, foot). These classes name only what the
         period form adds. */
      .scrim {
        position: fixed;
        inset: 0;
        display: grid;
        place-items: center;
        background: rgba(0, 0, 0, 0.32);
        z-index: 40;
      }
      textarea.input {
        height: auto;
        min-height: 62px;
        padding: 5px 7px;
        line-height: 1.45;
        resize: vertical;
      }
      /* The ordinal rule's four visible controls in one 2 x 2 grid - Cadence and Month, then Week and
         Weekday - because "as short as the control count allows" is half the ruling (owner,
         2026-11-24). The conditional Month in quarter is a fifth control when the cadence is
         quarterly; it is not drawn for Communion Week, which is monthly, so this state shows four. */
      .pe-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px 14px;
        align-items: start;
      }
      /* What the rule resolves to, so the officer trusts the rule rather than reading the position
         back: the draft's reason for keeping a period declarative is that a rule can be previewed. It
         stays in the dialog as a block, not a tooltip: it is the dates the officer checks, not prose. */
      .pe-resolve {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 9px 12px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--field);
      }
      .pe-resolve .k {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .pe-resolve .v {
        font-size: 13px;
        color: var(--ink);
      }
      /* Field explanations live in tooltips, not inline prose (owner, 2026-11-24): an info affordance
         beside the label, the sentence inside it. The label row keeps its height - the affordance is a
         14 px circle, shorter than the 15 px label line - so the dialog's vertical rhythm is the
         labels and the controls, nothing else. */
      .pe-label {
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 15px;
      }
      .pe-info-wrap {
        position: relative;
        display: inline-flex;
      }
      .pe-info {
        width: 14px;
        height: 14px;
        display: inline-grid;
        place-items: center;
        flex: none;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--muted);
      }
      /* mock.css has no popover, so this is the dialog's own surface idiom at 12 px: a bordered card
         with the dialog's shadow, anchored to the icon it belongs to and opening downwards. */
      .pe-tip {
        position: absolute;
        top: calc(100% + 5px);
        left: 50%;
        transform: translateX(-50%);
        z-index: 5;
        width: 268px;
        padding: 8px 10px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--surface);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
        color: var(--ink-2);
        font-size: 12px;
        line-height: 1.45;
      }
      .pe-tip::before {
        content: "";
        position: absolute;
        top: -5px;
        left: calc(50% - 4px);
        width: 8px;
        height: 8px;
        background: var(--surface);
        border-left: 1px solid var(--line);
        border-top: 1px solid var(--line);
        transform: rotate(45deg);
      }
      /* One card opens upwards: the note about the resolved dates explains the dates themselves, so
         it must not cover them. Only the caret moves; the card keeps the same surface. */
      .pe-tip.above {
        top: auto;
        bottom: calc(100% + 5px);
      }
      .pe-tip.above::before {
        top: auto;
        bottom: -5px;
        border-left: 0;
        border-top: 0;
        border-right: 1px solid var(--line);
        border-bottom: 1px solid var(--line);
      }
      .pe-tip[hidden] {
        display: none;
      }
      /* The definition is the dialog's last field and it is optional (owner, 2026-11-24): the rule is
         the authority and the preview already says what it resolves to, so a blank definition is
         accepted and nothing marks the field as required. The set's label style carries the word in
         the label - "Description (optional)", "Ends on (optional)" - so this reads "Definition
         (optional)" and needs no styling of its own; there is no muted half-label to add. */
`;

/* ---------- the list ---------- */

const refresh = `<button class="icon-btn" type="button" aria-label="Refresh">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg>
              </button>`;

const head = `<div class="mock-head">
          <div>
            <div class="crumb">Admin / Periods</div>
            <div class="mock-title-row">
              <h1 class="mock-title">Named periods</h1>
              <span class="badge">3 active</span>
            </div>
            <p class="mock-meta">The periods the event form offers by name: a rule the resolver evaluates, never a list of dates.</p>
          </div>
          <!-- FR-9a: exactly one page verb, so it renders as itself and no page-level menu is drawn.
               Refresh is the surface utility before it, never a menu item. -->
          <div class="actions">
            ${refresh}
            <button class="btn primary" type="button">New period</button>
          </div>
        </div>

        <!-- The filter row where 26 puts its chips. Show archived is a chip-shaped control so the row
             has the landing page's 32 px height, with the switch inside it. -->
        <div class="mock-toolbar">
          <button class="filter-chip filter-toggle" type="button" role="switch" aria-checked="false">
            <span class="switch" aria-hidden="true"></span>
            <span class="switch-label">Show archived</span>
          </button>
        </div>`;

/* The kebab's three dots, filled the way Fluent's MoreVertical is; the card is the page's own because
   mock.css has no overflow-menu class. */
const kebab = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="3.2" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="8" cy="12.8" r="1.3" /></svg>`;

/*
 * A row's only action affordance is the kebab. An active period's menu holds `Create event` - it opens
 * the create form with that period preselected - then a divider, then the lifecycle verb. An archived
 * period's menu holds `Restore` alone, because `Create event` is offered on active periods only.
 *
 * On `24` one menu is drawn **open** - the last row's - so the still shows what the menu holds; the
 * card falls into the page's whitespace below the grid, so it covers no other row's kebab. `25` draws
 * them all closed: its still is the dialog's, and a second transient state half-hidden behind the
 * scrim would be noise rather than information.
 */
const rowMenu = (period, open) => {
  const items = period.active
    ? `<button class="menu-item" role="menuitem">Create event</button>
                        <div class="menu-divider"></div>
                        <button class="menu-item" role="menuitem">Archive</button>`
    : `<button class="menu-item" role="menuitem">Restore</button>`;
  return `<div class="row-menu-wrap">
                      <button class="row-menu-trigger" type="button" aria-haspopup="menu" aria-expanded="${open ? 'true' : 'false'}" aria-label="Actions for ${period.name}">
                        ${kebab}
                      </button>
                      <div class="row-menu" role="menu" aria-label="Actions for ${period.name}"${open ? '' : ' hidden'}>
                        ${items}
                      </div>
                    </div>`;
};

/* The count is a link when there is something to open, and plain muted text when there is not. */
const countCell = (period) =>
  period.events > 0
    ? `<a class="link ev-count" href="#/events?period=${period.id}" aria-label="${period.events} events use ${period.name}">${period.events}</a>`
    : `<span class="ev-count zero">0</span>`;

const buildRows = (openIndex) =>
  periods
    .map(
      (period, index) => `<tr>
                  <td>
                    <a class="link act-name" href="#/admin/periods/${period.id}">${period.name}</a>
                    <div class="act-meta mono">${period.id}</div>
                  </td>
                  <td><div class="act-def">${period.definition}</div></td>
                  <td>
                    <div class="act-rule">${period.rule
                      .split(', ')
                      .map((clause) => `<span class="rule-seg">${clause}</span>`)
                      .join(', ')}</div>
                  </td>
                  <td>${countCell(period)}</td>
                  <td><span class="status-pill${period.active ? '' : ' status-archived'}">${period.active ? 'Active' : 'Archived'}</span></td>
                  <td class="row-actions">${rowMenu(period, index === openIndex)}</td>
                </tr>`,
    )
    .join('\n                ');

const listPanel = (rows) => `<section class="mock-panel pl-panel" aria-label="Named periods">
          <table class="mock-table act-table pl-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Definition</th>
                <th>Rule</th>
                <th>Events</th>
                <th>State</th>
                <th aria-label="Actions"></th>
              </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
          </table>
        </section>`;

const listBody = (openIndex) => `<main class="mock-page pl-page">
        ${head}

        ${listPanel(buildRows(openIndex))}
      </main>`;

/* ---------- the edit dialog ---------- */

/*
 * The dialog asks the rule's **position**, not a resolver shape (owner, 2026-11-24): cadence, the
 * month it counts from, the week, and the weekday. Communion Week is every month, this month, week 1,
 * Sunday - so **Month in quarter** (1st / 2nd / 3rd) is a control of the quarterly cadence only and is
 * **not drawn here**: the drawn cadence is monthly, and drawing a third-month selector for it would
 * show a control the rule does not have. The four visible controls therefore sit in one 2 x 2 grid.
 */
const cadences = ['Every month', 'Every quarter'];
const months = ['This month', 'The month before'];
/* The week is a value, not an offset: 1-4 count the month's Sundays, and Last is its final week, so a
   month with five Sundays adds no fifth week. */
const weeks = ['1', '2', '3', '4', 'Last'];
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/*
 * The information affordance, drawn in the shell's icon idiom: a 16 px viewBox stroke glyph at
 * `stroke-width="1.3"`, the weight the top bar and the sidebar submenu use, rendered at 14 px so it
 * sits inside the label's 15 px line box instead of setting a taller one. `mock.css` has neither an
 * info icon nor a popover, so both are the page's own - a circled `i` and the `.pe-tip` card above.
 */
const iconInfo = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2" /><path d="M8 7.3v4.1" /><circle cx="8" cy="4.8" r="0.5" fill="currentColor" stroke="none" /></svg>`;

const dialog = `<div class="scrim" id="period-dialog-scrim">
      <div class="dialog" id="period-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="period-edit-title">
        <div class="dialog-head">
          <h2 id="period-edit-title">Edit period</h2>
          <button class="dialog-close" aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
          </button>
        </div>
        <div class="dialog-body">
          <p class="dialog-context">
            <span class="mono">communion-week</span> &middot; Active &middot; 3 events scheduled ahead
          </p>

          <div class="field">
            <label for="period-name">Name</label>
            <input class="input" id="period-name" value="Communion Week" />
          </div>

          <div class="pe-grid">
            <div class="field">
              <label for="period-cadence">Cadence</label>
              <select id="period-cadence">
                ${cadences
                  .map(
                    (cadence, index) =>
                      `<option${index === 0 ? ' selected' : ''}>${cadence}</option>`,
                  )
                  .join('\n                ')}
              </select>
            </div>
            <!-- Month in quarter (1st / 2nd / 3rd) belongs to the quarterly cadence and is not drawn:
                 Communion Week is monthly. -->
            <div class="field">
              <label for="period-month">Month</label>
              <select id="period-month">
                ${months
                  .map(
                    (month, index) =>
                      `<option${index === 0 ? ' selected' : ''}>${month}</option>`,
                  )
                  .join('\n                ')}
              </select>
            </div>
            <div class="field">
              <div class="pe-label">
                <label for="period-week">Week</label>
                <span class="pe-info-wrap">
                  <button class="pe-info" type="button" aria-label="About the week" aria-describedby="tip-week">
                    ${iconInfo}
                  </button>
                  <span class="pe-tip" id="tip-week" role="tooltip" hidden>
                    A week belongs to the month its Sunday falls in, Monday to Sunday: week 1 is the
                    week containing the month&rsquo;s first Sunday, and Last is the month&rsquo;s
                    final such week, so a month with five Sundays does not make a fifth week.
                  </span>
                </span>
              </div>
              <select id="period-week">
                ${weeks
                  .map((week, index) => `<option${index === 0 ? ' selected' : ''}>${week}</option>`)
                  .join('\n                ')}
              </select>
            </div>
            <div class="field">
              <label for="period-weekday">Weekday</label>
              <select id="period-weekday">
                ${weekdays
                  .map(
                    (day) => `<option${day === 'Sunday' ? ' selected' : ''}>${day}</option>`,
                  )
                  .join('\n                ')}
              </select>
            </div>
          </div>

          <div class="pe-resolve">
            <span class="k">
              <span>Resolves to &mdash; cycle December 2026</span>
              <span class="pe-info-wrap">
                <button class="pe-info" type="button" aria-label="About the resolved dates" aria-describedby="tip-resolve">
                  ${iconInfo}
                </button>
                <span class="pe-tip above" id="tip-resolve" role="tooltip" hidden>
                  Nothing here is retroactive: an event already created from Communion Week keeps the
                  dates it was saved with and its stored name.
                </span>
              </span>
            </span>
            <span class="v">Mon 30 Nov &ndash; Sun 6 Dec 2026</span>
          </div>

          <div class="field">
            <div class="pe-label">
              <label for="period-definition">Definition (optional)</label>
              <span class="pe-info-wrap">
                <button class="pe-info" type="button" aria-label="About the definition" aria-describedby="tip-definition">
                  ${iconInfo}
                </button>
                <span class="pe-tip" id="tip-definition" role="tooltip">
                  The rule is the authority: plain words for the officer, shown beside the choice. A
                  blank one is accepted.
                </span>
              </span>
            </div>
            <textarea class="input" id="period-definition" rows="3">The month&rsquo;s first week, Monday to Sunday, closing on the first Sunday &mdash; the day the service is held.</textarea>
          </div>
        </div>
        <div class="dialog-foot">
          <button class="btn" type="button">Cancel</button>
          <button class="btn primary" type="button">Save changes</button>
        </div>
      </div>
    </div>`;

/* ---------- the pages ---------- */

const page = ({ state, title, openMenu = -1, dialog: overlay = '' }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${title}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>${styles}    </style>
  </head>
  ${shell(state, { section: 'admin' })}
      ${listBody(openMenu)}
    </div>
    ${overlay}
  </body>
</html>
`;

const states = {
  /* The last row's menu is drawn open, so the still shows the two verbs it holds. */
  '24-periods-list': page({ state: 'periods-list', title: 'Named periods', openMenu: periods.length - 1 }),
  '25-period-edit-dialog': page({
    state: 'period-edit-dialog',
    title: 'Edit period',
    dialog,
  }),
};

for (const [name, html] of Object.entries(states)) {
  writeFileSync(join(here, `${name}.html`), html);
  console.log(`wrote ${name}.html`);
}
