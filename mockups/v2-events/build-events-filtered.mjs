/*
 * Emits `26-events-list-filtered-period` - the events list at `#/events?period=communion-week`, the
 * destination of the count link on `24-periods-list`.
 *
 * Cut against `documents/specs/member-registrations-event-periods.md`, section "Managing the period
 * catalogue (draft, 2026-11-24)":
 *
 *   "The events list gains the matching filter (owner, 2026-11-24): `#/events?period=<id>` shows the
 *    events created from that period, in the list's existing shape, with the period shown as a
 *    removable filter chip so the officer can see why the list is short and clear it. The count on the
 *    landing page and the filter's result must agree - both read the same `period_id` - so a click
 *    never lands on an empty list while the count says otherwise."
 *
 * So this state exists to answer one question: **does the list the count opens hold the count's
 * events?** It holds three, because `24` says three, and the three are the set's own population:
 *
 *   1. **Miracle Sunday choir ministration** - `22-event-detail-period`. Communion Week, Sundays,
 *      monthly, anchored at 30 Nov 2026: 6 Dec 2026, 3 Jan 2027 and 7 Feb 2027, 12 expected at every
 *      date (its Choir audience). Recurring.
 *   2. **Communion Week Evening Service** - one cycle, December 2026: the seven dates of the settled
 *      week, Mon 30 Nov - Sun 6 Dec 2026. Standalone (a one-cycle period event stores dates).
 *   3. **Communion Week Teaching** - one cycle, January 2027: Mon 28 Dec 2026 - Sun 3 Jan 2027.
 *      Standalone.
 *
 * **The shape is `01-events-list`'s signed members grid** (`dfadc7ed`, owner 2026-11-22): sentence-case
 * headers, the 34 px date tile and identity block, the audience pill, the two-line `When`, the
 * attendance ratio with its bar, the trailing row menu, and the split panel footer. `01` is the list
 * this filter narrows, so the pair has to read as one screen twice - which is why the styles below are
 * carried from `01-events-list.html` rather than re-derived. This worktree's copy of `01` was the
 * pre-re-cut 2026-11-15 file until 2026-11-25; this state had been cut against that older shape
 * (Activity/Kind/When/Venue, no audience column, no footer), and the re-cut moves it onto the signed
 * grid.
 *
 * Only what the filter changes is different:
 *
 *   - the **period chip** is the toolbar's first control and it is **removable** (`×`), which is how
 *     the officer sees why the list is short and how they clear it;
 *   - the title's badge is the **result count** - `3 events` - the same number `24` prints, so the pair
 *     can be read against each other;
 *   - the rows carry the **provenance** in the identity block's sub-line (`EVT-... · Communion Week`),
 *     which is what the filter matched on, so a reader can see the predicate in the rows themselves;
 *   - the **date-window controls are not drawn**: `01` carries `From`/`To` because its rows are past and
 *     near events, while a period's count spans future dates (6 Dec 2026 to 7 Feb 2027 here). A past
 *     window would hide every row the count counted - the disagreement the spec forbids - and narrowing
 *     the window in this state alone would say the filter had moved the dates, which it has not.
 *
 * **The event name is the row's navigation, and there is no `Open` verb** (owner, 2026-11-25: "on the
 * events grid the event name is the navigation - it opens the event detail. There is no `Open` row
 * verb at all, in the row or in the kebab"), so the name renders as the grid's own link
 * (`EVA-NO-OPEN` retired the text verb).
 *
 * **The trailing menu column is kept, because the signed `01` draws it** (`EVA-ROW-MENU` PRESENT): one
 * 26 px `grid-open` trigger per row carrying the accessible name "More actions for <event>". The menu
 * is not drawn open here, exactly as `01` leaves it closed, so this state names no item it cannot
 * source; the open question - which non-navigation verbs an event row holds, now that `Open` is gone -
 * is recorded in the round doc, not answered by a mock.
 *
 * Run: `node mockups/v2-events/build-events-filtered.mjs`
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chevron, shell } from './mock-shell.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/* ---------- the page's own stylesheet ---------- */

/*
 * Carried from `01-events-list.html`'s page block (the signed `dfadc7ed` cut): the frame, the page
 * head, the dropdowns, the members grid and its footer. 01 is a hand-cut artefact with no builder of
 * its own, so this block is the current source of the grid's values; a later shared module would let
 * both read it once.
 */
const styles = `
      .mock-page { padding: 20px 26px 28px; }
      .mock-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .mock-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .mock-title { margin: 3px 0 0; font-size: 28px; line-height: 36px; font-weight: 600; }
      .mock-meta { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
      .head-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .actions-wrap { position: relative; flex: none; }
      .btn.menu-trigger { display: inline-flex; align-items: center; gap: 6px; }
      .btn.menu-trigger svg { color: var(--muted); }
      .menu {
        position: absolute;
        top: 34px;
        right: 0;
        z-index: 5;
        min-width: 190px;
        padding: 4px;
        border: 1px solid var(--control-line);
        border-radius: 6px;
        background: var(--surface);
        box-shadow: 0 8px 16px rgba(0, 0, 0, 0.14), 0 0 2px rgba(0, 0, 0, 0.12);
      }
      .menu[hidden] { display: none; }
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
      }
      .menu-item svg { flex: none; color: var(--muted); }

      .dropdown {
        height: 32px;
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 0 10px 0 12px;
        border-radius: 4px;
        background: var(--field);
        color: var(--ink);
        font-size: 13px;
        white-space: nowrap;
      }
      .dropdown .chev { color: var(--muted); flex: none; }

      /* The applied period filter: the same 32 px control as the dropdowns beside it, filled with the
         selected tone, its label in ink while "Period:" stays muted, and a drawn cross in a 20 px hit
         box so the chip's height is untouched. */
      .filter-chip {
        height: 32px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 0 6px 0 12px;
        border-radius: 4px;
        background: var(--nav-active);
        color: var(--ink);
        font-size: 13px;
        white-space: nowrap;
      }
      .filter-chip b { font-weight: 600; }
      .filter-chip .k { color: var(--muted); }
      .chip-remove {
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 0;
        border-radius: 3px;
        background: transparent;
        color: var(--muted);
      }

      .grid-table { table-layout: fixed; }
      .grid-table th {
        padding: 7px 13px;
        color: var(--ink-2);
        font-size: 12px;
        font-weight: 500;
        letter-spacing: 0;
        text-transform: none;
        white-space: nowrap;
      }
      .grid-table td { padding: 7px 13px; vertical-align: middle; }
      .grid-table th:last-child,
      .grid-table td:last-child { padding-right: 13px; padding-left: 0; text-align: right; }
      .grid-table tbody tr:last-child td { border-bottom: 0; }
      .grid-cell { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .grid-tile {
        width: 34px;
        height: 34px;
        flex: none;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        border-radius: 8px;
        background: var(--brand-soft);
        color: var(--brand);
        line-height: 1;
      }
      .grid-tile b { font-size: 13px; font-weight: 600; }
      .grid-tile span { font-size: 8px; letter-spacing: 0.06em; text-transform: uppercase; }
      .grid-name-line { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .grid-name { font-size: 13px; font-weight: 600; color: var(--ink); white-space: nowrap; }
      a.grid-name { color: var(--brand); text-decoration: none; }
      .grid-sub {
        font-size: 12px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .grid-badge {
        display: inline-flex;
        align-items: center;
        height: 18px;
        padding: 0 7px;
        border-radius: 9px;
        background: var(--brand-soft);
        color: var(--brand);
        font-size: 10.5px;
        font-weight: 500;
        white-space: nowrap;
      }
      .grid-badge.plain { background: var(--field); color: var(--ink-2); }
      .grid-pill {
        display: inline-flex;
        align-items: center;
        max-width: 160px;
        height: 18px;
        padding: 0 8px;
        border: 1px solid var(--line);
        border-radius: 9px;
        color: var(--ink-2);
        font-size: 10.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .grid-att { display: flex; flex-direction: column; gap: 4px; min-width: 92px; }
      .grid-att-text { font-size: 12px; color: var(--ink-2); white-space: nowrap; }
      .grid-att-track {
        display: block;
        height: 3px;
        border-radius: 2px;
        background: var(--hair);
        overflow: hidden;
      }
      .grid-att-fill { display: block; height: 3px; border-radius: 2px; background: var(--brand); }
      .grid-status {
        display: inline-flex;
        align-items: center;
        height: 18px;
        padding: 0 8px;
        border-radius: 9px;
        background: var(--ok-soft);
        color: var(--ok);
        font-size: 10.5px;
        font-weight: 500;
        white-space: nowrap;
      }
      .grid-status.held { background: var(--brand-soft); color: var(--brand); }
      .grid-status.upcoming { background: var(--brand-soft); color: var(--brand); }
      .grid-status.cancelled { background: var(--bad-soft); color: var(--bad); }
      .grid-open {
        width: 26px;
        height: 26px;
        display: inline-grid;
        place-items: center;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--muted);
      }
      .when-main { font-size: 12.5px; color: var(--ink); white-space: nowrap; }
      .when-sub { font-size: 11px; color: var(--muted); white-space: nowrap; }
      .foot-note { color: var(--muted); }
      .panel { margin-bottom: 16px; }
      .panel-foot.split {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 13px;
        font-size: 11.5px;
      }
`;

/* ---------- the rows ---------- */

/*
 * Every fact here is the set's, not a placeholder. `22` gives Miracle Sunday its three dates, its
 * Choir audience at 12 expected, its 09:00-11:00 in the Main Auditorium and its number
 * (`EVT-2026-042`); the other two are the period's other cycles, resolved from the same settled
 * calendar, so a reader can check each range against the rule on `24` (every month, week 1, Sunday).
 *
 * The **badge** uses the model's two event types - a period event with a frequency is `Repeats`, a
 * one-cycle one stores its dates and is `Standalone` - which is why the first badge is brand-tinted.
 * The **date tile** shows the row's first date: the next occurrence for the recurring row, the first
 * day of the range for the others.
 */
const events = [
  {
    id: 'evt-2026-042',
    day: '06',
    month: 'Dec',
    name: 'Miracle Sunday choir ministration',
    badge: 'Repeats',
    badgeClass: '',
    sub: 'EVT-2026-042 &middot; Communion Week',
    audience: 'Choir',
    when: 'Monthly on Sunday',
    whenSub: 'Next 6 Dec 2026 &middot; 09:00 &middot; Main Auditorium',
    attendance: '12 expected',
    attendancePct: null,
    offerings: 'None',
    status: 'Active',
    statusClass: '',
  },
  {
    id: 'evt-2026-045',
    day: '30',
    month: 'Nov',
    name: 'Communion Week Evening Service',
    badge: 'Standalone',
    badgeClass: 'plain',
    sub: 'EVT-2026-045 &middot; Communion Week',
    audience: 'Everyone',
    when: 'Mon 30 Nov &ndash; Sun 6 Dec 2026',
    whenSub: 'Main Auditorium',
    attendance: '&mdash;',
    attendancePct: null,
    offerings: 'None',
    status: 'Upcoming',
    statusClass: 'upcoming',
  },
  {
    id: 'evt-2026-046',
    day: '28',
    month: 'Dec',
    name: 'Communion Week Teaching',
    badge: 'Standalone',
    badgeClass: 'plain',
    sub: 'EVT-2026-046 &middot; Communion Week',
    audience: 'Everyone',
    when: 'Mon 28 Dec 2026 &ndash; Sun 3 Jan 2027',
    whenSub: 'Upper Room',
    attendance: '&mdash;',
    attendancePct: null,
    offerings: 'None',
    status: 'Upcoming',
    statusClass: 'upcoming',
  },
];

const moreIcon = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg>`;

const attendanceCell = (event) => {
  if (event.attendancePct === null) {
    return event.attendance === '&mdash;'
      ? `<span class="foot-note">&mdash;</span>`
      : `<span class="grid-att-text">${event.attendance}</span>`;
  }
  return `<div class="grid-att"><span class="grid-att-text">${event.attendance}</span><span class="grid-att-track"><span class="grid-att-fill" style="width:${event.attendancePct}%"></span></span></div>`;
};

const rows = events
  .map(
    (event) => `<tr>
                <td>
                  <div class="grid-cell">
                    <span class="grid-tile"><b>${event.day}</b><span>${event.month}</span></span>
                    <div>
                      <div class="grid-name-line">
                        <a class="grid-name" href="#/events/${event.id}">${event.name}</a>
                        <span class="grid-badge ${event.badgeClass}">${event.badge}</span>
                      </div>
                      <div class="grid-sub">${event.sub}</div>
                    </div>
                  </div>
                </td>
                <td><span class="grid-pill">${event.audience}</span></td>
                <td>
                  <div class="when-main">${event.when}</div>
                  <div class="when-sub">${event.whenSub}</div>
                </td>
                <td>${attendanceCell(event)}</td>
                <td>${event.offerings}</td>
                <td><span class="grid-status ${event.statusClass}">${event.status}</span></td>
                <td><button class="grid-open" aria-label="More actions for ${event.name}">${moreIcon}</button></td>
              </tr>`,
  )
  .join('\n              ');

/* ---------- the page ---------- */

const refresh = `<button class="icon-btn" type="button" aria-label="Refresh">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg>
              </button>`;

const cross = `<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="m2.5 2.5 7 7M9.5 2.5l-7 7" /></svg>`;

const newEventIcon = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.4" rx="1.4" /><path d="M2 6.4h12M5.4 2v2.4M10.6 2v2.4M8 8.2v3.4M6.3 9.9h3.4" /></svg>`;

const body = `<main class="mock-page">
          <div class="mock-head">
            <div>
              <div class="crumb">Events / Events</div>
              <div class="mock-title-row">
                <h1 class="mock-title">Events</h1>
                <!-- The result count, and the same number 24 prints beside the period: the pair is
                     readable against each other, which is the point of the link. -->
                <span class="badge">3 events</span>
              </div>
              <p class="mock-meta">Every activity the church holds: one row per event, with its audience, schedule, attendance and offerings.</p>
            </div>
            <div class="head-controls">
              ${refresh}
              <div class="actions-wrap">
                <button class="btn menu-trigger" type="button" aria-haspopup="menu" aria-expanded="false">
                  Actions
                  ${chevron}
                </button>
                <div class="menu" role="menu" aria-label="Actions" hidden>
                  <button class="menu-item" role="menuitem">
                    ${newEventIcon}
                    New event
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- The filter row: the applied period chip first, then the list's unset status filter. The
               chip is the "why is the list short" answer, and its cross is how the officer clears it. -->
          <div class="toolbar">
            <span class="filter-chip">
              <span><span class="k">Period:</span> <b>Communion Week</b></span>
              <button class="chip-remove" type="button" aria-label="Remove the Communion Week filter">
                ${cross}
              </button>
            </span>
            <span class="dropdown" style="width: 150px">All statuses ${chevron}</span>
          </div>

          <div class="panel">
            <div class="table-scroll">
              <table class="grid-table" aria-label="Events">
                <colgroup>
                  <col style="width: 30%" />
                  <col style="width: 14%" />
                  <col style="width: 22%" />
                  <col style="width: 11%" />
                  <col style="width: 9%" />
                  <col style="width: 9%" />
                  <col style="width: 5%" />
                </colgroup>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Audience</th>
                    <th>When</th>
                    <th>Attendance</th>
                    <th>Offerings</th>
                    <th>Status</th>
                    <th><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
              ${rows}
                </tbody>
              </table>
            </div>
            <div class="panel-foot split">
              <span>3 events from Communion Week &middot; 1 recurring &middot; 2 standalone</span>
              <span class="foot-note">Showing 1-3 of 3</span>
            </div>
          </div>
        </main>`;

const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - events list, filtered to a named period</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>${styles}    </style>
  </head>
  ${shell('events-list-filtered-period')}
      ${body}
    </div>
  </body>
</html>
`;

writeFileSync(join(here, '26-events-list-filtered-period.html'), page);
console.log('wrote 26-events-list-filtered-period.html');
