/*
 * Emits the event detail of a period-created event, and the preview dialog it opens:
 *
 *   22-event-detail-period          the detail of "Miracle Sunday", created from Communion Week +
 *                                   Monthly + Sunday, with the period's provenance directly under
 *                                   the title (period · day · frequency) and a schedule panel that
 *                                   reflects the period rule rather than an rrule (spec: named
 *                                   periods, a period can recur).
 *   23-event-detail-period-preview  the same page with Preview dates open - the three dates the
 *                                   period rule generated, read from the event, not recomputed.
 *
 * The shell is `mock-shell.mjs`, the same string `build-event-form.mjs` emits, so the form and the
 * detail cannot drift. The page follows `02-event-detail`'s structure - title with badges, the
 * provenance line, the when-and-where meta line, four tiles, the dated-session table, the offerings
 * section - in the newer detail idiom the set's `03-activity-detail` states already use.
 *
 * Run: `node mockups/v2-events/build-event-detail-period.mjs`
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from './mock-shell.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/* ---------- the event this drawing is about ---------- */

/*
 * "Miracle Sunday" is a recurring period event: Communion Week, monthly, the Sunday inside the
 * period. Its start is 30 Nov 2026, so the create's 90-day window (to 28 Feb 2027) covered three
 * cycles - December 2026, January and February 2027 - and generated their Communion Sundays:
 * 6 Dec 2026, 3 Jan and 7 Feb 2027. The audience is the choir alone (12), the register's Choir
 * count, so every date expects 12.
 */
const dates = [
  { date: 'Sun 6 Dec 2026', start: '09:00' },
  { date: 'Sun 3 Jan 2027', start: '09:00' },
  { date: 'Sun 7 Feb 2027', start: '09:00' },
];

const expected = 12;

/* The schedule panel's rule, as the event stores it: three period fields, no rrule string. */
const rule = [
  { label: 'Period', value: 'Communion Week' },
  { label: 'Frequency', value: 'Monthly' },
  { label: 'Day inside the period', value: 'Sunday (&ldquo;Miracle Sunday&rdquo;)' },
  { label: 'Cycles in this window', value: '3 &mdash; December 2026, January and February 2027' },
  { label: 'First cycle&rsquo;s week', value: '30 Nov 2026 &ndash; 6 Dec 2026' },
  { label: 'Rule changes', value: 'Until a date has started' },
];

const styles = `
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
        flex-wrap: wrap;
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
      /* The provenance line sits directly under the title row (FR-42b), brand tinted, above the
         when-and-where meta: the period is what the event is, the times and venue are where it happens. */
      .ed-period {
        margin: 2px 0 0;
        font-size: 13px;
        line-height: 1.4;
        color: var(--brand);
      }
      .mock-tiles {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        margin: 20px 0 24px;
      }
      .mock-tile {
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 8px;
        padding: 14px 16px;
        min-height: 96px;
      }
      .mock-tile .kpi-eyebrow {
        display: block;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 6px;
      }
      .mock-tile .kpi-value {
        display: block;
        font-size: 24px;
        line-height: 30px;
        font-weight: 600;
      }
      .mock-tile .kpi-caption {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        color: var(--muted);
      }
      .mock-panel {
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: 20px;
      }
      .mock-panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid var(--hair);
        font-weight: 600;
      }
      .mock-panel-note {
        padding: 8px 16px 0;
        font-size: 12px;
        color: var(--muted);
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
      .mock-table td.num,
      .mock-table th.num {
        text-align: right;
      }
      .mock-table tr.total td {
        color: var(--muted);
        font-size: 12px;
      }
      .mock-capture {
        margin-top: 2px;
        font-size: 12px;
        color: var(--muted);
      }
      /* The period rule, as a definition grid rather than a schedule-version table: there is no rrule. */
      .ed-rule {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px 24px;
        margin: 0;
        padding: 14px 16px 4px;
      }
      .ed-rule dt {
        font-size: 11px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .ed-rule dd {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--ink);
      }
      /* The resolved dates are a preview here too (FR-42b): one line and the control, never a table. */
      .ed-sub {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin: 16px 0 0;
        padding: 12px 16px 14px;
        border-top: 1px solid var(--hair);
      }
      .ed-summary {
        font-size: 12.5px;
        color: var(--ink-2);
      }
      .ed-dates {
        width: 100%;
      }
      .ed-dates th:first-child,
      .ed-dates td:first-child {
        width: 62%;
      }
      .ed-dates td {
        height: 33px;
      }
      /* The preview dialog, in the idiom the set's dialogs already use (mock.css's .dialog). */
      .scrim {
        position: fixed;
        inset: 0;
        display: grid;
        place-items: center;
        background: rgba(0, 0, 0, 0.32);
        z-index: 40;
      }
      .ed-dialog-body {
        padding: 16px 20px;
      }
      .ed-dialog-foot {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding: 14px 20px;
        border-top: 1px solid var(--line);
      }
      .ed-hint {
        margin: 14px 0 0;
        font-size: 12px;
        line-height: 1.45;
        color: var(--muted);
      }
`;

/* ---------- the page ---------- */

const tiles = `<div class="mock-tiles">
          <div class="mock-tile">
            <span class="kpi-eyebrow">Dates</span>
            <span class="kpi-value">3</span>
            <span class="kpi-caption">6 Dec 2026 &ndash; 7 Feb 2027</span>
          </div>
          <div class="mock-tile">
            <span class="kpi-eyebrow">Expected</span>
            <span class="kpi-value">${expected}</span>
            <span class="kpi-caption">Choir, at every date</span>
          </div>
          <div class="mock-tile">
            <span class="kpi-eyebrow">Attendance</span>
            <span class="kpi-value">&mdash;</span>
            <span class="kpi-caption">No date has started</span>
          </div>
          <div class="mock-tile">
            <span class="kpi-eyebrow">Offerings</span>
            <span class="kpi-value">0</span>
            <span class="kpi-caption">None attached</span>
          </div>
        </div>`;

const schedulePanel = `<section class="mock-panel" aria-label="Schedule">
          <div class="mock-panel-head">
            <span>Schedule</span>
            <span class="badge">Named period</span>
          </div>
          <div class="mock-panel-note">
            This event is scheduled by a named period, not an rrule. The rule is stored on the event as
            three period fields, so it has no schedule versions and the dates it generated are ordinary
            occurrences.
          </div>
          <dl class="ed-rule">
            ${rule
              .map(
                (item) =>
                  `<div><dt>${item.label}</dt><dd>${item.value}</dd></div>`,
              )
              .join('\n            ')}
          </dl>
          <div class="ed-sub">
            <span class="ed-summary">3 dates &middot; Sun 6 Dec 2026, Sun 3 Jan, Sun 7 Feb 2027 &middot; ${expected} expected on 6 Dec</span>
            <button class="btn" type="button">Preview dates</button>
          </div>
        </section>`;

const sessionRows = dates
  .map(
    (row) => `<tr>
                <td>${row.date}</td>
                <td>${row.start}</td>
                <td class="num">${expected}</td>
                <td>&mdash;</td>
                <td>
                  <span class="badge">Scheduled</span>
                  <div class="mock-capture">Not started</div>
                </td>
                <td>View rows</td>
              </tr>`,
  )
  .join('\n              ');

const sessionsPanel = `<section class="mock-panel" aria-label="Event dates and attendance">
          <div class="mock-panel-head">
            <span>Event dates and attendance</span>
            <span class="badge">3 sessions</span>
          </div>
          <div class="mock-panel-note">
            Each date is one occurrence the period rule generated. Attendance is imported against the
            date; Expected is the audience the event rosters at it.
          </div>
          <table class="mock-table">
            <thead>
              <tr><th>Date</th><th>Start</th><th class="num">Expected</th><th>Attendance</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              ${sessionRows}
              <tr class="total">
                <td colspan="4">Sun 6 Dec 2026 &ndash; Sun 7 Feb 2027 &middot; Main Auditorium</td>
                <td colspan="2">3 dated sessions</td>
              </tr>
            </tbody>
          </table>
        </section>`;

const offeringsPanel = `<section class="mock-panel" aria-label="Offerings attached">
          <div class="mock-panel-head">
            <span>Offerings attached</span>
            <span class="badge">0</span>
          </div>
          <div class="mock-panel-note">
            No offering is attached to this event yet. An offering attaches to the event and is counted
            on the date it is given, not on the rule that generated the dates.
          </div>
        </section>`;

const actions = `<button class="icon-btn" type="button" aria-label="Refresh">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg>
            </button>
            <button class="btn">← Back to events</button>
            <button class="btn primary">Edit</button>`;

const pageBody = `<main class="mock-page">
        <div class="mock-head">
          <div>
            <div class="crumb">Events / Miracle Sunday</div>
            <div class="mock-title-row">
              <h1 class="mock-title">Miracle Sunday choir ministration</h1>
              <span class="badge">Active</span>
              <span class="badge">Auditorium</span>
            </div>
            <p class="ed-period">Communion Week &middot; Sundays &middot; monthly</p>
            <p class="mock-meta">
              Sun 6 Dec 2026 &ndash; Sun 7 Feb 2027 &middot; 09:00&ndash;11:00 &middot; Main Auditorium &middot;
              EVT-2026-042
            </p>
          </div>
          <div class="actions">${actions}</div>
        </div>

        ${tiles}

        ${schedulePanel}

        ${sessionsPanel}

        ${offeringsPanel}
      </main>`;

const previewDialog = `<div class="scrim" id="detail-preview-scrim">
      <div class="dialog" id="detail-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-preview-title">
        <div class="dialog-head">
          <h2 id="detail-preview-title">Preview dates</h2>
          <button class="dialog-close" aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
          </button>
        </div>
        <div class="dialog-body">
          <p class="dialog-context">Miracle Sunday &middot; Communion Week, monthly &middot; Sun 6 Dec 2026, Sun 3 Jan, Sun 7 Feb 2027</p>
          <table class="ed-dates" aria-label="Dates this period rule generated">
            <thead>
              <tr><th>Date</th><th class="num">Members</th></tr>
            </thead>
            <tbody>
              ${dates
                .map(
                  (row) =>
                    `<tr><td>${row.date}</td><td class="num">${expected}</td></tr>`,
                )
                .join('\n              ')}
            </tbody>
          </table>
          <p class="ed-hint">
            Each row is a stored occurrence the period rule generated when the event was created, not a
            list computed now and not an rrule preview. The rule can still change only while the event
            has no history; a date that has started is never rewritten.
          </p>
        </div>
        <div class="dialog-foot">
          <button class="btn" type="button">Close</button>
        </div>
      </div>
    </div>`;

const page = ({ state, dialog = '' }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${state}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>${styles}    </style>
  </head>
  ${shell(state)}
      ${pageBody}
    </div>
    ${dialog}
  </body>
</html>
`;

const states = {
  '22-event-detail-period': page({ state: 'event-detail-period' }),
  '23-event-detail-period-preview': page({
    state: 'event-detail-period-preview',
    dialog: previewDialog,
  }),
};

for (const [name, html] of Object.entries(states)) {
  writeFileSync(join(here, `${name}.html`), html);
  console.log(`wrote ${name}.html`);
}
