/*
 * Emits the event form's states as standalone mock pages (`10-event-create` plus its siblings).
 *
 * Every state carries the same shell, byte for byte, so a shell drift is impossible between them; the
 * per-state part is the form's own content. The HTML files are the artifacts - this generator is kept
 * only so the eleven files cannot disagree about the sidebar, the top bar or the footer.
 *
 * The shell itself is `mock-shell.mjs`, shared with `build-event-detail-period.mjs`, so the form and the
 * detail of an event it creates carry the same top bar, sidebar and footer. The stylesheet is
 * `mockups/mvp-offerings/mock.css` and every local class below is prefixed `ef-` so no page wrapper can
 * shadow a class the stylesheet owns (`mock.css`'s `.state` and `.screen`).
 *
 * Run: `node mockups/v2-events/build-event-form.mjs`
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chevron, shell } from './mock-shell.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/* ---------- shared glyphs ---------- */

const chipRemove = `<svg
                  viewBox="0 0 12 12"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="m3 3 6 6M9 3 3 9" />
                </svg>`;

const plus = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true">
              <path d="M8 3.2v9.6M3.2 8h9.6" />
            </svg>`;

/* The edit form's two schedule notices: a rule being replaced, and a rule that is locked. */
const versionGlyph = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2.6 6.6A5.4 5.4 0 1 1 2.7 9.4" />
                    <path d="M2.4 3.2v3.6h3.6" />
                    <path d="M8 5.4V8.2l1.9 1.1" />
                  </svg>`;

const lockGlyph = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3.4" y="7" width="9.2" height="6.4" rx="1.3" />
                    <path d="M5.6 7V5.4a2.4 2.4 0 0 1 4.8 0V7" />
                  </svg>`;

/* ---------- the form's own stylesheet ---------- */

const styles = `
      /*
       * The event form. The box (surface, border, radius), the fields, buttons, switches, badges and
       * the page frame come from mock.css; these classes only name what the form adds, so no shared
       * class is redefined and no wrapper shadows one the stylesheet owns.
       */
      .ef-head {
        display: flex;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
        min-height: 30px;
      }
      .ef-head .actions {
        margin-left: auto;
      }
      .ef-meta {
        max-width: 760px;
        margin: 0 0 16px;
        color: var(--muted);
        font-size: 13px;
      }
      /*
       * FR-42b (event-form layout, owner 2026-11-24): two columns, never a stack. The main column
       * carries identity, the cycle/provenance line and the schedule; the rail carries when and where.
       * The rail's width is the stylesheet's own rail width (the .panels.wide-left column), so the form
       * and the read surfaces agree about what "narrow" means.
       */
      .ef-form {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 320px;
        gap: 16px;
        align-items: start;
      }
      .ef-main,
      .ef-rail {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
      }
      .ef-section {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px 18px;
      }
      .ef-section h2 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
      }
      /* mock.css's .input is a 30 px single line; the description is the build's 2-row textarea. */
      textarea.input {
        height: auto;
        min-height: 56px;
        padding: 5px 7px;
        line-height: 1.45;
        resize: vertical;
      }
      .ef-section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 24px;
      }
      .ef-repeat {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--ink);
      }
      .ef-hint {
        margin: 0;
        color: var(--muted);
        font-size: 12px;
        line-height: 1.45;
      }
      .ef-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 14px 16px;
        align-items: start;
      }
      .ef-grid .input,
      .ef-grid select {
        width: 100%;
        box-sizing: border-box;
      }
      .ef-grid .span {
        grid-column: 1 / -1;
      }
      /*
       * Two fields per row for the arms that keep only two (the period mode's period and frequency):
       * the main column is ~756 px, so auto-fit would stretch them three across and leave a hole.
       */
      .ef-grid.two {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .ef-label {
        display: block;
        font-size: 12px;
        color: var(--muted);
      }
      /*
       * The cycle line, at the foot of Identity (FR-42b): the period's provenance or the repeating
       * cycle, in the brand tint the event detail gives the same line, separated from the identity
       * fields by a hairline so the order - identity, cycle, schedule - is legible without a third card.
       */
      .ef-cycle {
        margin: 0;
        padding-top: 12px;
        border-top: 1px solid var(--line);
        font-size: 13px;
        line-height: 1.45;
        color: var(--brand);
      }
      .ef-cycle b {
        font-weight: 600;
      }
      /* The rail is one field per row: 320 px is a column, not a grid. */
      .ef-rail .ef-grid {
        grid-template-columns: minmax(0, 1fr);
      }
      /*
       * The rail's start date is a derived fact, not an input (FR-42a: the form collects no range), so
       * it is drawn in the read-only row idiom and separated from the fields beneath it.
       */
      .ef-start {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--line);
      }
      .ef-start .ef-hint {
        font-size: 11.5px;
      }
      /* The audience control: an ordered multi-select whose selected audiences keep their order, the
         first marked primary (spec: the ordered set; the first exists for ordering, not meaning). */
      .ef-aud-row {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .ef-picker {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
        min-height: 32px;
        padding: 3px 6px;
        border: 1px solid var(--control-line);
        border-radius: 4px;
        background: var(--surface);
      }
      .ef-aud {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 24px;
        padding: 0 3px 0 8px;
        border-radius: 12px;
        background: var(--field);
        font-size: 12.5px;
        color: var(--ink);
      }
      .ef-aud b {
        font-weight: 600;
      }
      .ef-aud .count {
        color: var(--muted);
      }
      .ef-primary {
        height: 16px;
        padding: 0 6px;
        border-radius: 8px;
        background: var(--brand-soft);
        color: var(--brand);
        font-size: 10.5px;
        font-weight: 600;
        line-height: 16px;
      }
      .ef-aud button {
        width: 18px;
        height: 18px;
        display: grid;
        place-items: center;
        padding: 0;
        border: 0;
        border-radius: 9px;
        background: transparent;
        color: var(--muted);
      }
      .ef-add {
        color: var(--muted);
        font-size: 12.5px;
      }
      .ef-picker .chev {
        margin-left: auto;
        color: var(--muted);
      }
      /* The cadence detail: the weekday set, the interval, or the monthly choice. */
      .ef-cadence {
        display: flex;
        align-items: flex-end;
        gap: 22px;
        flex-wrap: wrap;
      }
      .ef-days {
        display: flex;
        gap: 6px;
      }
      .ef-day {
        width: 34px;
        height: 28px;
        display: grid;
        place-items: center;
        border: 1px solid var(--control-line);
        border-radius: 4px;
        background: var(--surface);
        color: var(--ink-2);
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
      }
      .ef-day[aria-pressed='true'] {
        border-color: var(--brand);
        background: var(--brand-soft);
        color: var(--brand);
      }
      .ef-interval {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        color: var(--ink-2);
      }
      .ef-interval .input {
        width: 62px;
      }
      .ef-choice {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 12.5px;
        color: var(--ink);
      }
      .ef-choice label {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ef-choice .input {
        width: 62px;
        height: 26px;
      }
      .ef-choice select {
        height: 26px;
      }
      /* The period mode's frequency: two radios, each with the arm it names spelled out beneath it. */
      .ef-choice label.ef-freq {
        align-items: flex-start;
      }
      .ef-freq > span {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .ef-freq b {
        font-weight: 600;
      }
      .ef-mode {
        font-size: 12px;
        color: var(--muted);
      }
      /*
       * The preview is not an input (FR-42b): the form carries one line - range, number of dates and
       * the first date's intersection count - and the control that opens the dialog with the table.
       */
      .ef-sub {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 14px;
        border-top: 1px solid var(--line);
      }
      .ef-sub-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ef-sub-head h3 {
        margin: 0;
        font-size: 13.5px;
        font-weight: 600;
      }
      .ef-preview {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .ef-preview-summary {
        font-size: 12.5px;
        color: var(--ink-2);
      }
      /* The preview dialog: the mock.css .dialog with the table in its body and the count marked. */
      .ef-dates {
        width: 100%;
      }
      .ef-dates th:first-child,
      .ef-dates td:first-child {
        width: 62%;
      }
      .ef-dates td {
        height: 33px;
      }
      .ef-zero {
        color: #c43501;
        font-weight: 600;
      }
      /*
       * The preview dialog's scrim, as the set's other dialogs draw it: the shell stays behind the
       * overlay, which is why the dialog is part of the page and not a screenshot of its own.
       */
      .scrim {
        position: fixed;
        inset: 0;
        display: grid;
        place-items: center;
        background: rgba(0, 0, 0, 0.32);
        z-index: 40;
      }
      .scrim[hidden] {
        display: none;
      }
      .ef-warn {
        display: flex;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid color-mix(in srgb, var(--warn) 42%, var(--surface));
        border-radius: 6px;
        background: var(--warn-soft);
      }
      .ef-warn svg {
        flex: none;
        margin-top: 1px;
        color: var(--warn);
      }
      .ef-warn-title {
        display: block;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--ink);
      }
      .ef-warn-body {
        display: block;
        margin-top: 2px;
        font-size: 12px;
        line-height: 1.45;
        color: var(--ink-2);
      }
      /* Edit mode's read-only schedule summary. */
      .ef-rows {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px 16px;
      }
      .ef-row-label {
        display: block;
        font-size: 11px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .ef-row-value {
        display: block;
        margin-top: 3px;
        font-size: 13px;
        color: var(--ink);
      }
      .ef-off {
        opacity: 0.45;
      }
      /*
       * The edit form's schedule note: saving an edited rule replaces the version in force, so the
       * note says what is replaced - the rule and the dates it produced. Brand tinted, not a warning:
       * it is the normal consequence of the edit, not a problem with it.
       */
      .ef-note {
        display: flex;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid color-mix(in srgb, var(--brand) 30%, var(--surface));
        border-radius: 6px;
        background: var(--brand-soft);
      }
      .ef-note svg {
        flex: none;
        margin-top: 1px;
        color: var(--brand);
      }
      .ef-note-title,
      .ef-lock-title {
        display: block;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--ink);
      }
      .ef-note-body,
      .ef-lock-body {
        display: block;
        margin-top: 2px;
        font-size: 12px;
        line-height: 1.45;
        color: var(--ink-2);
      }
      /* The locked rule: the same builder, inert, with the specific cause above it. */
      .ef-lock {
        display: flex;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: var(--field);
      }
      .ef-lock svg {
        flex: none;
        margin-top: 1px;
        color: var(--muted);
      }
      .ef-locked {
        opacity: 0.55;
      }
      .ef-locked .input,
      .ef-locked select,
      .ef-locked .ef-day {
        cursor: not-allowed;
      }
      /*
       * A standalone event's rows (FR-42b): a date and two optional times, and no other control.
       * The remove control is a bare glyph - the table has no room for a labelled verb per row.
       */
      .ef-rows-table {
        width: 100%;
        max-width: 800px;
      }
      .ef-rows-table td {
        height: 40px;
      }
      .ef-rows-table td:first-child {
        width: 32%;
      }
      .ef-rows-table td:nth-child(2),
      .ef-rows-table td:nth-child(3) {
        width: 27%;
      }
      .ef-rows-table td:last-child {
        width: 40px;
        text-align: right;
      }
      .ef-rows-table .input {
        width: 100%;
        box-sizing: border-box;
      }
      .ef-remove {
        width: 24px;
        height: 24px;
        display: inline-grid;
        place-items: center;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--muted);
      }
`;

/* ---------- the form's parts ---------- */

/*
 * The page head follows the build's `PageFrame`: the breadcrumb row carries the page's controls at
 * its trailing edge, then the title, then the description - not one block with the buttons inside it.
 */
const head = ({ crumb, title, badge = '', meta, actions }) => `<main>
        <div class="ef-head">
          <nav class="crumb" aria-label="Breadcrumb">${crumb}</nav>
          <div class="actions">${actions}</div>
        </div>
        <h1>${title}${badge}</h1>
        <p class="ef-meta">${meta}</p>`;

const audience = ({ audiences, firstDate }) => {
  const chips = audiences
    .map(
      (audience, index) => `<span class="ef-aud">
                  <b>${audience.name}</b>
                  <span class="count">· ${audience.count}</span>
                  ${index === 0 ? '<span class="ef-primary">Primary</span>' : ''}
                  <button type="button" aria-label="Remove ${audience.name}">${chipRemove}</button>
                </span>`,
    )
    .join('\n                ');

  return `<div class="field span">
                <label id="event-audience">Audience</label>
                <div class="ef-aud-row">
                  <div class="ef-picker" aria-labelledby="event-audience">
                    ${chips}
                    <span class="ef-add">Add audience</span>
                    ${chevron}
                  </div>
                  <button class="btn" type="button">${plus} New audience</button>
                </div>
                <span class="ef-hint"
                  >A member is in the event when they match every audience; the first is the primary.
                  Each count is the register&rsquo;s at the first resolved date, ${firstDate}. Ministry and
                  presbyter status are read as of today.</span
                >
              </div>`;
};

/* The first date's day and month, as the summary line names it: "Mon 30 Nov 2026" -> "30 Nov". */
const shortDate = (date) => date.split(' ').slice(1, 3).join(' ');

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/*
 * FR-42b (preview placement, owner 2026-11-24): the resolved dates are a preview, not an input. The
 * form carries one line - the range, how many dates it resolves to and the first date's intersection
 * count - plus the control that opens the dialog holding the table. The count comes from `rows`, so
 * the line and the dialog cannot disagree, and no inline table lengthens the form (AC-63a).
 */
const previewRow = ({ title = 'Resolved dates', range, rows, warning = '' }) => `<div class="ef-sub">
                <div class="ef-sub-head">
                  <h3>${title}</h3>
                  <div class="ef-preview">
                    <span class="ef-preview-summary">${plural(rows.length, 'date')} · ${range} · ${plural(
                      rows[0].members,
                      'member',
                    )} on ${shortDate(rows[0].date)}</span>
                    <button class="btn" type="button">Preview dates</button>
                  </div>
                </div>
                ${warning}
              </div>`;

/*
 * The preview dialog: the full table - date and members - for the rule or period as it stands. In the
 * build it fetches `POST /v1/events/preview` when it opens, so the form fetches nothing per keystroke;
 * here it is drawn open over the create form, in the dialog idiom the set already uses (mock.css's
 * `.dialog`, its head with the close control, its body and its footer).
 */
const previewDialog = ({ context, rows, footer }) => `<div class="scrim" id="preview-scrim">
      <div class="dialog" id="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title">
        <div class="dialog-head">
          <h2 id="preview-title">Preview dates</h2>
          <button class="dialog-close" aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
          </button>
        </div>
        <div class="dialog-body">
          <p class="dialog-context">${context}</p>
          <table class="ef-dates" aria-label="Resolved dates">
            <thead>
              <tr><th>Date</th><th class="num">Members</th></tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (row) =>
                    `<tr><td>${row.date}</td><td class="num${row.members === 0 ? ' ef-zero' : ''}">${row.members}</td></tr>`,
                )
                .join('\n              ')}
            </tbody>
          </table>
          <p class="ef-hint">${footer}</p>
        </div>
        <div class="dialog-foot">
          <button class="btn" type="button">Close</button>
        </div>
      </div>
    </div>`;

const warningBar = `<div class="ef-warn">
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M8 2.6 14 13H2L8 2.6Z" />
                    <path d="M8 6.4v3.2M8 11.4v.1" />
                  </svg>
                  <div>
                    <span class="ef-warn-title">No member matches every audience at these dates</span>
                    <span class="ef-warn-body"
                      >Visitors only admits registered visitors, and Choir&rsquo;s rule names no visitor, so
                      the two audiences resolve to no one at any date. Saving is allowed: the emptiness is
                      the data, and the detail will report 0 expected.</span
                    >
                  </div>
                </div>`;

const weekdaySet = (selected, interval, unitLabel, locked = false) => `<div class="ef-cadence${locked ? ' ef-locked' : ''}">
                  <div>
                    <span class="ef-label">Repeat on</span>
                    <div class="ef-days" role="group" aria-label="Repeat on">
                      ${['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
                        .map(
                          (day) =>
                            `<button class="ef-day" type="button" aria-pressed="${selected.includes(day)}"${locked ? ' disabled' : ''}>${day}</button>`,
                        )
                        .join('\n                      ')}
                    </div>
                  </div>
                  <div>
                    <label class="ef-label" for="ef-interval">Every</label>
                    <div class="ef-interval">
                      <input class="input" id="ef-interval" type="number" min="1" max="4" value="${interval}"${locked ? ' disabled' : ''} />
                      <span>${unitLabel}</span>
                    </div>
                  </div>
                </div>`;

const dailyInterval = (interval) => `<div class="ef-cadence">
                  <div>
                    <label class="ef-label" for="ef-interval">Every</label>
                    <div class="ef-interval">
                      <input class="input" id="ef-interval" type="number" min="1" max="7" value="${interval}" />
                      <span>day${interval === 1 ? '' : 's'}</span>
                    </div>
                  </div>
                  <span class="ef-hint">A daily rule carries no weekday set: it repeats every ${interval === 1 ? 'day' : `${interval} days`} from the start date.</span>
                </div>`;

const monthlyChoice = `<div class="ef-cadence">
                  <div class="ef-choice">
                    <label>
                      <input type="radio" name="ef-monthly" />
                      On day
                      <input class="input" type="number" min="1" max="31" value="28" aria-label="Day of the month" />
                      of the month
                    </label>
                    <label>
                      <input type="radio" name="ef-monthly" checked />
                      On the
                      <select aria-label="Position in the month"><option selected>Last</option><option>First</option></select>
                      <select aria-label="Weekday"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option selected>Saturday</option><option>Sunday</option></select>
                      of the month
                    </label>
                  </div>
                  <span class="ef-hint">Monthly on the day is a fixed date, so a 31st skips short months; the positional rule takes the first or last named weekday, so a five-Saturday month still has one vigil.</span>
                </div>`;

/*
 * The period mode's two arms (owner, 2026-11-24: "a period can recur, not only resolve once"). The
 * frequency sits beside the period because it decides which of the two shapes the mode has:
 *
 *   One cycle - a single month, resolved once at save, stored as its dates (no rule).
 *   Monthly   - the period rule itself, generated over the same 90-day window an rrule uses; one
 *               date per cycle when a day inside the period is chosen, the whole period otherwise.
 *
 * The arm that is not chosen has no field at all: no cycle month under Monthly, no day control under
 * One cycle. A closed vocabulary, so a weekday strip here would read as several days; the day is one
 * optional choice, drawn as a select.
 */
const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const periodFrequency = ({ monthly }) => `<div class="field">
                  <span class="ef-label" id="event-frequency">Frequency</span>
                  <div class="ef-choice" role="radiogroup" aria-labelledby="event-frequency">
                    <label class="ef-freq">
                      <input type="radio" name="ef-frequency"${monthly ? '' : ' checked'} />
                      <span><b>One cycle</b><span class="ef-mode">a single month, resolved once</span></span>
                    </label>
                    <label class="ef-freq">
                      <input type="radio" name="ef-frequency"${monthly ? ' checked' : ''} />
                      <span><b>Monthly</b><span class="ef-mode">one date per cycle, generated</span></span>
                    </label>
                  </div>
                </div>`;

const dayInsidePeriod = (day) => `<div class="ef-cadence">
                  <div>
                    <label class="ef-label" for="event-period-day">Day inside the period (optional)</label>
                    <select id="event-period-day">
                      <option${day === '' ? ' selected' : ''}>Whole period</option>
                      ${WEEKDAY_NAMES.map(
                        (name) =>
                          `<option${day === name ? ' selected' : ''}>${name}</option>`,
                      ).join('\n                      ')}
                    </select>
                  </div>
                  <span class="ef-hint">Leave it blank and the whole period is scheduled &mdash; seven dates for Communion Week. Choose a weekday and one date per cycle is scheduled, which is how &ldquo;Miracle Sunday&rdquo; is the Sunday of Communion Week. Home Cells is a single date, so it takes no day.</span>
                </div>`;

/*
 * One builder for both arms, so the two drawings differ only in what the ruling makes them differ in:
 * the frequency, the arm's field, the rule sentence and the resolved dates. Monthly's `effectiveFrom`
 * is **not** drawn here: FR-42b puts the start date in the rail, where it is the one start field - the
 * arm's anchor - and "one field, not two" rules out a second copy beside the frequency.
 */
const periodSection = ({ hint, monthly, cycle, day, rule, range, rows }) => `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch on" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">${hint}</p>
              <div class="ef-grid${monthly ? ' two' : ''}">
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period">
                    <option>None</option>
                    <option selected>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                ${periodFrequency({ monthly })}
                ${
                  monthly
                    ? ''
                    : `<div class="field">
                  <label for="event-cycle">Cycle month</label>
                  <input class="input" type="month" id="event-cycle" value="${cycle}" />
                </div>`
                }
              </div>
              ${monthly ? dayInsidePeriod(day) : ''}
              <p class="ef-hint">${rule}</p>
              ${previewRow({ range, rows })}
            </section>`;

const sectionIdentity = ({ name, description, audiences, firstDate, cycle, edit = false }) => `<section class="panel ef-section" aria-labelledby="event-identity-heading">
              <h2 id="event-identity-heading">Identity</h2>
              <p class="ef-hint">${
                edit
                  ? 'The event number was minted by the server and never changes.'
                  : 'The event number is minted by the server when you save, and never changes.'
              }</p>
              <div class="ef-grid">
                <div class="field span">
                  <label for="event-name">Name</label>
                  <input class="input" id="event-name" value="${name}" />
                </div>
                ${audience({ audiences, firstDate })}
                <div class="field span">
                  <label for="event-description">Description (optional)</label>
                  <textarea class="input" id="event-description" rows="2">${description}</textarea>
                </div>
              </div>
              <p class="ef-cycle">${cycle}</p>
            </section>`;

/*
 * FR-42b: "When and where" moves out of the middle of the page and into the narrow right rail, and the
 * event's **start date** sits at the top of it. There is **one** start field, not two: where the form
 * owns a start anchor - a schedule version's `effectiveFrom`, or a period recurrence's `effectiveFrom`,
 * which is the Monthly arm's anchor - that anchor is this control, drawn where the start date lives.
 * Where the dates come from a cycle month or from the date rows instead, there is no anchor to collect,
 * so the rail states the derived start read-only, from the same `rows` the summary counts (FR-42a: the
 * form collects no range, and the first generated date need not be the anchor - `21` is anchored on
 * 30 Nov 2026 and its first date is Sun 6 Dec 2026).
 */
const startsControl = ({ rows, startsOn, locked, caption }) => {
  const note = caption ?? `${plural(rows.length, 'date')} &middot; ends ${rows.at(-1).date}`;
  if (startsOn === undefined) {
    return `<div class="ef-start">
                <span class="ef-row-label">Starts</span>
                <span class="ef-row-value">${rows[0].date}</span>
                <span class="ef-hint">${note}</span>
              </div>`;
  }
  return `<div class="ef-start">
                <div class="field">
                  <label for="event-starts-on">Starts on</label>
                  <input class="input" type="date" id="event-starts-on" value="${startsOn}"${locked ? ' disabled' : ''} />
                </div>
                <span class="ef-hint">${note}</span>
              </div>`;
};

const sectionWhen = ({
  startTime,
  endTime,
  venueType,
  venueName,
  perDate = false,
  rows,
  startsOn,
  locked = false,
  caption,
}) => `<section class="panel ef-section" aria-labelledby="event-when-heading">
              <h2 id="event-when-heading">When and where</h2>
              ${startsControl({ rows, startsOn, locked, caption })}
              <div class="ef-grid">
                <div class="field">
                  <label for="event-start-time">Start time</label>
                  <input class="input" type="time" id="event-start-time" value="${startTime}" />
                </div>
                <div class="field">
                  <label for="event-end-time">End time (optional)</label>
                  <input class="input" type="time" id="event-end-time" value="${endTime}" />
                </div>
                <div class="field">
                  <label for="event-venue-type">Venue type</label>
                  <select id="event-venue-type">
                    <option${venueType === 'Auditorium' ? ' selected' : ''}>Auditorium</option>
                    <option${venueType === 'Virtual' ? ' selected' : ''}>Virtual</option>
                    <option${venueType === 'Hybrid' ? ' selected' : ''}>Hybrid</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-venue-name">Venue name (optional)</label>
                  <input class="input" id="event-venue-name" value="${venueName}" />
                </div>
              </div>
              <p class="ef-hint">${perDate ? 'These times apply to every date that leaves them blank; a date row can set its own. A blank end time leaves that session open-ended.' : 'The times apply to every date. A blank end time leaves the session open-ended.'}</p>
            </section>`;

const sectionTracking = ({ edit = false }) => `<section class="panel ef-section" aria-labelledby="event-tracking-heading">
              <h2 id="event-tracking-heading">Tracking</h2>
              <div class="ef-repeat">
                <span class="switch on${edit ? ' ef-off' : ''}" aria-hidden="true"></span>
                <span>Members tracking</span>
              </div>
              <p class="ef-hint">${
                edit
                  ? 'Members tracking is read-only here: flipping it changes whether future attendance is counted, and that decision is not offered as an edit.'
                  : 'Off records a headcount only.'
              }</p>
            </section>`;

const page = ({ state, title, crumb, badge, meta, actions, sections, rail, dialog = '' }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${title}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>${styles}    </style>
  </head>
  ${shell(state)}
      ${head({ crumb, title, badge, meta, actions })}

          <form class="ef-form" novalidate>
            <div class="ef-main">
            ${sections.join('\n\n            ')}
            </div>
            <aside class="ef-rail">
            ${rail.join('\n\n            ')}
            </aside>
          </form>
      </main>
    </div>
    ${dialog}
  </body>
</html>
`;

/* ---------- the states ---------- */

const createActions = `<button class="btn" type="button">Cancel</button>
            <button class="btn" type="button">Save draft</button>
            <button class="btn primary" type="button">Save and activate</button>`;

const rehearsal =
  'Joint rehearsal for the choir and the youth band, three evenings a week.';

/*
 * The rehearsal's nine dates and their intersection counts. One list feeds the create preview, both
 * edit states and the standalone rows, so the four screens cannot disagree about a number.
 */
const rehearsalDates = [
  { date: 'Mon 30 Nov 2026', members: 7 },
  { date: 'Thu 3 Dec 2026', members: 7 },
  { date: 'Fri 4 Dec 2026', members: 7 },
  { date: 'Mon 7 Dec 2026', members: 6 },
  { date: 'Thu 10 Dec 2026', members: 6 },
  { date: 'Fri 11 Dec 2026', members: 6 },
  { date: 'Mon 14 Dec 2026', members: 6 },
  { date: 'Thu 17 Dec 2026', members: 6 },
  { date: 'Fri 18 Dec 2026', members: 6 },
];

/* 10 - the create form, weekly on MO/TH/FR, two audiences. */
const createMain = [
    sectionIdentity({
      name: 'Choir and youth rehearsal',
      description: rehearsal,
      firstDate: 'Mon 30 Nov 2026',
      cycle:
        '<b>Repeats every week</b> on Monday, Thursday and Friday, from Mon 30 Nov 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
    }),
    `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch on" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">The API generates the first window from this version. The weekday or day comes from the start date in When and where; Preview dates shows the window it generates.</p>
              <div class="ef-grid">
                <div class="field">
                  <label for="event-cadence">Repeats</label>
                  <select id="event-cadence">
                    <option>Daily</option>
                    <option selected>Weekly</option>
                    <option>Fortnightly</option>
                    <option>Monthly on the day</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period">
                    <option selected>None</option>
                    <option>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-ends-on">Ends on (optional)</label>
                  <input class="input" type="date" id="event-ends-on" value="2026-12-18" />
                </div>
              </div>
              ${weekdaySet(['MO', 'TH', 'FR'], 1, 'week')}
              <p class="ef-hint">Every week on Monday, Thursday and Friday. The church week runs Sunday to Saturday, so an interval is counted from Sunday.</p>
              ${previewRow({
                range: 'Mon 30 Nov – Fri 18 Dec 2026',
                rows: rehearsalDates,
              })}
            </section>`,
    sectionTracking({}),
];

const createRail = [
  sectionWhen({
    startTime: '18:00',
    endTime: '19:30',
    venueType: 'Auditorium',
    venueName: 'Main Auditorium',
    rows: rehearsalDates,
    startsOn: '2026-11-30',
  }),
];

const create = page({
  state: 'event-create',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  sections: createMain,
  rail: createRail,
});

/* 10-event-create-daily - daily with an interval: "Every 3 days" is authored, not refused (AC 17). */
/* The morning prayer's nine dates: the same list feeds the summary and the rail's start. */
const dailyDates = [
  { date: 'Mon 30 Nov 2026', members: 12 },
  { date: 'Thu 3 Dec 2026', members: 12 },
  { date: 'Sun 6 Dec 2026', members: 12 },
  { date: 'Wed 9 Dec 2026', members: 12 },
  { date: 'Sat 12 Dec 2026', members: 12 },
  { date: 'Tue 15 Dec 2026', members: 12 },
  { date: 'Fri 18 Dec 2026', members: 12 },
  { date: 'Mon 21 Dec 2026', members: 12 },
  { date: 'Thu 24 Dec 2026', members: 12 },
];

const daily = page({
  state: 'event-create-daily',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '05:30',
      endTime: '06:15',
      venueType: 'Virtual',
      venueName: 'Online',
      rows: dailyDates,
      startsOn: '2026-11-30',
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Choir morning prayer',
      description: 'Early prayer before the office opens, every third morning.',
      firstDate: 'Mon 30 Nov 2026',
      cycle: '<b>Repeats every 3 days</b>, from Mon 30 Nov 2026.',
      audiences: [{ name: 'Choir', count: 12 }],
    }),
    `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch on" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">The API generates the first window from this version. The weekday or day comes from the start date in When and where; Preview dates shows the window it generates.</p>
              <div class="ef-grid">
                <div class="field">
                  <label for="event-cadence">Repeats</label>
                  <select id="event-cadence">
                    <option selected>Daily</option>
                    <option>Weekly</option>
                    <option>Fortnightly</option>
                    <option>Monthly on the day</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period">
                    <option selected>None</option>
                    <option>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-ends-on">Ends on (optional)</label>
                  <input class="input" type="date" id="event-ends-on" value="2026-12-24" />
                </div>
              </div>
              ${dailyInterval(3)}
              <p class="ef-hint">The list labels this schedule “Every 3 days”, and “Daily” when the interval is 1.</p>
              ${previewRow({
                range: 'Mon 30 Nov – Thu 24 Dec 2026',
                rows: dailyDates,
              })}
            </section>`,
    sectionTracking({}),
  ],
});

/* The vigil's four dates: the same list feeds the summary and the rail's start. */
const monthlyDates = [
  { date: 'Sat 28 Nov 2026', members: 5 },
  { date: 'Sat 26 Dec 2026', members: 5 },
  { date: 'Sat 30 Jan 2027', members: 5 },
  { date: 'Sat 27 Feb 2027', members: 5 },
];

/* 10-event-create-monthly - monthly positional: the last Saturday, so the control for BYSETPOS=-1 is visible. */
const monthly = page({
  state: 'event-create-monthly',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '19:00',
      endTime: '21:00',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      rows: monthlyDates,
      startsOn: '2026-11-28',
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Last Saturday vigil',
      description: 'The monthly vigil for the adult members of the choir.',
      firstDate: 'Sat 28 Nov 2026',
      cycle:
        '<b>Repeats every month</b> on the last Saturday, from Sat 28 Nov 2026.',
      audiences: [
        { name: 'Adults 18+', count: 96 },
        { name: 'Choir', count: 12 },
      ],
    }),
    `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch on" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">The API generates the first window from this version. The weekday or day comes from the start date in When and where; Preview dates shows the window it generates.</p>
              <div class="ef-grid">
                <div class="field">
                  <label for="event-cadence">Repeats</label>
                  <select id="event-cadence">
                    <option>Daily</option>
                    <option>Weekly</option>
                    <option>Fortnightly</option>
                    <option selected>Monthly on the day</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period">
                    <option selected>None</option>
                    <option>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-ends-on">Ends on (optional)</label>
                  <input class="input" type="date" id="event-ends-on" value="2027-02-28" />
                </div>
              </div>
              ${monthlyChoice}
              <p class="ef-hint">Every month on the last Saturday, from Sat 28 Nov 2026.</p>
              ${previewRow({
                range: 'Sat 28 Nov 2026 – Sat 27 Feb 2027',
                rows: monthlyDates,
              })}
            </section>`,
    sectionTracking({}),
  ],
});

/*
 * 10-event-create-period (re-cut, 2026-11-24) - the period mode's first arm: One cycle, so the
 * cycle month is on the form, no day control is, and the dates are resolved once at save. Drawn over
 * the same two audiences and the same Communion Week as before, so the re-cut is comparable with its
 * v8; under the settled Monday start (524a52c) the December 2026 cycle opens on Mon 30 Nov and
 * closes on its Communion Sunday, 6 Dec.
 */
const periodDates = [
  { date: 'Mon 30 Nov 2026', members: 7 },
  { date: 'Tue 1 Dec 2026', members: 7 },
  { date: 'Wed 2 Dec 2026', members: 7 },
  { date: 'Thu 3 Dec 2026', members: 7 },
  { date: 'Fri 4 Dec 2026', members: 7 },
  { date: 'Sat 5 Dec 2026', members: 7 },
  { date: 'Sun 6 Dec 2026', members: 7 },
];

const period = page({
  state: 'event-create-period',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '18:00',
      endTime: '19:30',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      rows: periodDates,
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Communion Week choir and youth services',
      description: 'Communion Week services, Monday to Sunday.',
      firstDate: 'Mon 30 Nov 2026',
      cycle: '<b>Communion Week</b> &middot; 30 Nov &ndash; 6 Dec 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
    }),
    periodSection({
      monthly: false,
      cycle: '2026-12',
      hint: 'A named period replaces the cadence. One cycle resolves once, before saving, into the dates Preview dates shows; the event stores the period it came from, not a rule.',
      rule: '<b>Communion Week &mdash; before 6 December 2026: Mon 30 November &ndash; Sun 6 December 2026.</b> The cycle defaults to the next one, never a past one: November&rsquo;s Communion Week ran 26 October &ndash; 1 November, so the form opens on December. The cycle is the month of the Communion Sunday the week ends on, and the week can cross a month boundary.',
      range: 'Mon 30 Nov – Sun 6 Dec 2026',
      rows: periodDates,
    }),
    sectionTracking({}),
  ],
});

/*
 * 21-event-create-period-recurring - the period mode's second arm: Monthly, so there is no cycle
 * month and a day inside the period is offered. Drawn as "Miracle Sunday": Communion Week's Sunday,
 * every month, over the 90-day window the create's preview and the generator share. The window runs
 * from the start date it is authored against, 30 Nov 2026 - the Monthly arm's own **Starts on**, the
 * optional `effectiveFrom` the spec added - to 28 Feb 2027, so three cycles fall in it (December
 * 2026, January and February 2027) and the dates are their Communion Sundays - 6 Dec, 3 Jan, 7 Feb.
 */
const recurringDates = [
  { date: 'Sun 6 Dec 2026', members: 12 },
  { date: 'Sun 3 Jan 2027', members: 12 },
  { date: 'Sun 7 Feb 2027', members: 12 },
];

const recurring = page({
  state: 'event-create-period-recurring',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '09:00',
      endTime: '11:00',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      rows: recurringDates,
      startsOn: '2026-11-30',
      caption:
        '3 dates &middot; first Sun 6 Dec 2026 &middot; ends Sun 7 Feb 2027',
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Miracle Sunday choir ministration',
      description: 'The choir leads the Miracle Sunday service, the Sunday of Communion Week.',
      firstDate: 'Sun 6 Dec 2026',
      cycle: '<b>Communion Week</b> &middot; Sundays &middot; monthly.',
      audiences: [{ name: 'Choir', count: 12 }],
    }),
    periodSection({
      monthly: true,
      day: 'Sunday',
      hint: 'A named period replaces the cadence. Monthly stores the period rule on the event and generates one date per cycle, over the same 90-day window a recurrence uses; no rrule is involved.',
      rule: '<b>Miracle Sunday &mdash; the Sunday of Communion Week, every month.</b> The window is the 90 days from 30 November 2026 to 28 February 2027, so three cycles fall inside it: December 2026, January and February 2027. Nothing before the start date is generated, and past dates are never rewritten.',
      range: 'Sun 6 Dec 2026, Sun 3 Jan, Sun 7 Feb 2027',
      rows: recurringDates,
    }),
    sectionTracking({}),
  ],
});

/* 10-event-create-no-match - an empty intersection: authorable, warned before saving (AC 13, AC 15). */
const noMatchDates = [
  { date: 'Thu 26 Nov 2026', members: 0 },
  { date: 'Thu 3 Dec 2026', members: 0 },
  { date: 'Thu 10 Dec 2026', members: 0 },
  { date: 'Thu 17 Dec 2026', members: 0 },
];

const noMatch = page({
  state: 'event-create-no-match',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '18:30',
      endTime: '20:00',
      venueType: 'Hybrid',
      venueName: 'Main Auditorium and online',
      rows: noMatchDates,
      startsOn: '2026-11-26',
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Visitors’ welcome evening',
      description: 'An evening for the registered visitors.',
      firstDate: 'Thu 26 Nov 2026',
      cycle: '<b>Repeats every week</b> on Thursday, from Thu 26 Nov 2026.',
      audiences: [
        { name: 'Visitors only', count: 4 },
        { name: 'Choir', count: 12 },
      ],
    }),
    `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch on" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">The API generates the first window from this version. The weekday or day comes from the start date in When and where; Preview dates shows the window it generates.</p>
              <div class="ef-grid">
                <div class="field">
                  <label for="event-cadence">Repeats</label>
                  <select id="event-cadence">
                    <option>Daily</option>
                    <option selected>Weekly</option>
                    <option>Fortnightly</option>
                    <option>Monthly on the day</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period">
                    <option selected>None</option>
                    <option>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-ends-on">Ends on (optional)</label>
                  <input class="input" type="date" id="event-ends-on" value="2026-12-17" />
                </div>
              </div>
              ${weekdaySet(['TH'], 1, 'week')}
              <p class="ef-hint">Every week on Thursday, from Thu 26 Nov 2026.</p>
              ${previewRow({
                range: 'Thu 26 Nov – Thu 17 Dec 2026',
                warning: warningBar,
                rows: noMatchDates,
              })}
            </section>`,
    sectionTracking({}),
  ],
});

/* 16 - the same form on `#/events/:id/edit`: no Repeats switch anywhere, and the rule is live while the event has no history. */

const DAY_NAME = {
  MO: 'Monday',
  TU: 'Tuesday',
  WE: 'Wednesday',
  TH: 'Thursday',
  FR: 'Friday',
  SA: 'Saturday',
  SU: 'Sunday',
};

const listOf = (items) =>
  items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

/*
 * The caption is derived from the interval and the weekday set, never from the preset that filled
 * them: picking Fortnightly and then editing the interval to 3 must read "Every 3 weeks", not
 * "Fortnightly". The preset is a shortcut into the builder, not a second source of truth.
 */
const weeklyCaption = (days, interval) =>
  `${interval === 1 ? 'Every week' : `Every ${interval} weeks`} on ${listOf(
    days.map((day) => DAY_NAME[day]),
  )}. The church week runs Sunday to Saturday, so an interval is counted from Sunday.`;

const recurrenceBuilder = ({ locked = false }) => `<div class="ef-grid${locked ? ' ef-locked' : ''}">
                <div class="field">
                  <label for="event-cadence">Repeats</label>
                  <select id="event-cadence"${locked ? ' disabled' : ''}>
                    <option>Daily</option>
                    <option selected>Weekly</option>
                    <option>Fortnightly</option>
                    <option>Monthly on the day</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-period">Named period</label>
                  <select id="event-period"${locked ? ' disabled' : ''}>
                    <option selected>None</option>
                    <option>Communion Week</option>
                    <option>Gospel Week</option>
                    <option>Home Cells</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-ends-on">Ends on (optional)</label>
                  <input class="input" type="date" id="event-ends-on" value="2026-12-18"${locked ? ' disabled' : ''} />
                </div>
              </div>
              ${weekdaySet(['MO', 'TH', 'FR'], 1, 'week', locked)}
              <p class="ef-hint">${weeklyCaption(['MO', 'TH', 'FR'], 1)}</p>`;

/*
 * A rule that can still change is replaced, not appended: the server deletes the version in force and
 * inserts the replacement with the same `effective_from`, so the officer is told which dates go. The
 * notice is conditional because the spec makes an unchanged rule no write at all - `PATCH` omits
 * `recurrence` - and the builder below is drawn equal to the rule in force.
 */
const replaceNote = `<div class="ef-note">
                  ${versionGlyph}
                  <div>
                    <span class="ef-note-title">Saving a changed rule replaces the dates from Mon 30 Nov 2026</span>
                    <span class="ef-note-body"
                      >This event has no history yet: no occurrence has started, no offering is attached and
                      no headcount is recorded, so the rule can still change. Changing it replaces the rule in
                      force &mdash; every week on Monday, Thursday and Friday, 30 Nov &ndash; 18 Dec 2026
                      &mdash; and the nine dates it produced with the rule above and the dates it resolves to,
                      in one write, and regenerates the calendar to match. Nothing dated today or earlier is
                      touched.</span
                    >
                  </div>
                </div>`;

const lockNotice = `<div class="ef-lock">
                  ${lockGlyph}
                  <div>
                    <span class="ef-lock-title">The rule cannot change: an offering is attached to Thu 3 Dec 2026</span>
                    <span class="ef-lock-body"
                      >Harvest pledge points at one of the nine occurrences, so the dates it was scheduled
                      against are fixed. A schedule write here is refused <b>409 recurrence_locked</b>; the
                      name, description, audience and times still save.</span
                    >
                  </div>
                </div>`;

/*
 * The edit form carries no Repeats switch (owner, 2026-11-24): recurring versus standalone is the
 * event's type, chosen on the create, so the section reads as this event's rule - a hint saying the
 * type is fixed, then the builder, the replacement notice and the resolved dates.
 */
const datesSectionEdit = ({ locked }) => `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <h2 id="event-dates-heading">Dates${locked ? ' <span class="badge superseded">Not saved</span>' : ''}</h2>
              <p class="ef-hint">This event repeats. Its type was chosen when it was created and is not part of an edit.</p>
              ${locked ? lockNotice : replaceNote}
              ${recurrenceBuilder({ locked })}
              ${previewRow({
                title: locked ? 'Dates on the rule in force' : 'Dates this rule resolves to',
                range: 'Mon 30 Nov – Fri 18 Dec 2026',
                rows: rehearsalDates,
              })}
            </section>`;

const edit = page({
  state: 'event-edit',
  title: 'Edit event',
  crumb: 'Events / EVT-2026-041 / Edit',
  badge: '<span class="badge">Draft</span>',
  meta: 'EVT-2026-041 was minted by the server on save. The number never changes; nothing has happened to this event yet, so its rule can still be fixed.',
  actions: `<button class="btn" type="button">Cancel</button>
            <button class="btn primary" type="button">Save changes</button>`,
  rail: [
    sectionWhen({
      startTime: '18:00',
      endTime: '19:30',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      rows: rehearsalDates,
      startsOn: '2026-11-30',
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Choir and youth rehearsal',
      description: rehearsal,
      firstDate: 'Mon 30 Nov 2026',
      cycle:
        '<b>Repeats every week</b> on Monday, Thursday and Friday, from Mon 30 Nov 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
      edit: true,
    }),
    datesSectionEdit({ locked: false }),
    sectionTracking({ edit: true }),
  ],
});

/* 17 - the same edit form with the guard closed: the cause is named and the section is excluded. */
const editLocked = page({
  state: 'event-edit-locked',
  title: 'Edit event',
  crumb: 'Events / EVT-2026-041 / Edit',
  badge: '<span class="badge">Draft</span>',
  meta: 'EVT-2026-041 was minted by the server on save. Harvest pledge already points at one of its dates, so the schedule is fixed and this save leaves it alone.',
  actions: `<button class="btn" type="button">Cancel</button>
            <button class="btn primary" type="button">Save changes</button>`,
  rail: [
    sectionWhen({
      startTime: '18:00',
      endTime: '19:30',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      rows: rehearsalDates,
      startsOn: '2026-11-30',
      locked: true,
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Choir and youth rehearsal',
      description: rehearsal,
      firstDate: 'Mon 30 Nov 2026',
      cycle:
        '<b>Repeats every week</b> on Monday, Thursday and Friday, from Mon 30 Nov 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
      edit: true,
    }),
    datesSectionEdit({ locked: true }),
    sectionTracking({ edit: true }),
  ],
});

/* ---------- the standalone create: Repeats off, one row per date (FR-42b) ---------- */

/*
 * The same nine dates as the rehearsal, carried as rows instead of a rule: with Repeats off there is
 * no range to generate and no cadence to fill. One row sets its own times to show that a blank time
 * inherits the event's.
 */
const standaloneRows = [
  { date: '2026-11-30', label: 'Mon 30 Nov 2026', start: '', end: '' },
  { date: '2026-12-03', label: 'Thu 3 Dec 2026', start: '', end: '' },
  { date: '2026-12-04', label: 'Fri 4 Dec 2026', start: '17:00', end: '18:30' },
  { date: '2026-12-07', label: 'Mon 7 Dec 2026', start: '', end: '' },
  { date: '2026-12-10', label: 'Thu 10 Dec 2026', start: '', end: '' },
  { date: '2026-12-11', label: 'Fri 11 Dec 2026', start: '', end: '' },
  { date: '2026-12-14', label: 'Mon 14 Dec 2026', start: '', end: '' },
  { date: '2026-12-17', label: 'Thu 17 Dec 2026', start: '', end: '' },
  { date: '2026-12-18', label: 'Fri 18 Dec 2026', start: '', end: '' },
];

const dateRow = (row) => `<tr>
                    <td><input class="input" type="date" value="${row.date}" aria-label="Date ${row.label}" /></td>
                    <td><input class="input" type="time" value="${row.start}" aria-label="Start time ${row.label}" /></td>
                    <td><input class="input" type="time" value="${row.end}" aria-label="End time ${row.label}" /></td>
                    <td><button class="ef-remove" type="button" aria-label="Remove ${row.label}">${chipRemove}</button></td>
                  </tr>`;

const datesSectionStandalone = () => `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <div class="ef-section-head">
                <h2 id="event-dates-heading">Dates</h2>
                <span class="ef-repeat"><span class="switch" aria-hidden="true"></span>Repeats</span>
              </div>
              <p class="ef-hint">Repeats is off, so this event is exactly these rows: one occurrence each, and the API generates nothing. A blank time inherits the event&rsquo;s 18:00&ndash;19:30.</p>
              <table class="ef-rows-table" aria-label="Dates">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Start time (optional)</th>
                    <th>End time (optional)</th>
                    <th><span class="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  ${standaloneRows.map(dateRow).join('\n                  ')}
                </tbody>
              </table>
              <div><button class="btn" type="button">${plus} Add date</button></div>
              ${previewRow({
                range: 'Mon 30 Nov – Fri 18 Dec 2026',
                rows: rehearsalDates,
              })}
            </section>`;

/* 18 - the standalone create: the date rows replace the recurrence fields entirely. */
const standalone = page({
  state: 'event-create-standalone',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, dates and venue for a new event. With Repeats off the rows below are the whole event, and the API mints the event number and the range from them.',
  actions: createActions,
  rail: [
    sectionWhen({
      startTime: '18:00',
      endTime: '19:30',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      perDate: true,
      rows: rehearsalDates,
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Choir and youth rehearsal',
      description: rehearsal,
      firstDate: 'Mon 30 Nov 2026',
      cycle: '<b>Does not repeat</b> &middot; nine dates, Mon 30 Nov &ndash; Fri 18 Dec 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
    }),
    datesSectionStandalone(),
    sectionTracking({}),
  ],
});

/*
 * 19 - the standalone event's edit form: the same nine rows as the create, and no Repeats switch, no
 * range and no cadence anywhere. The type was fixed when the event was created, so this section
 * edits the rows themselves; nothing has happened to the event yet, so they stay editable.
 */
const datesSectionStandaloneEdit = () => `<section class="panel ef-section" aria-labelledby="event-dates-heading">
              <h2 id="event-dates-heading">Dates</h2>
              <p class="ef-hint">This event does not repeat. Its type was chosen when it was created and is not part of an edit.</p>
              <table class="ef-rows-table" aria-label="Dates">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Start time (optional)</th>
                    <th>End time (optional)</th>
                    <th><span class="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  ${standaloneRows.map(dateRow).join('\n                  ')}
                </tbody>
              </table>
              <div><button class="btn" type="button">${plus} Add date</button></div>
              ${previewRow({
                range: 'Mon 30 Nov – Fri 18 Dec 2026',
                rows: rehearsalDates,
              })}
            </section>`;

const standaloneEdit = page({
  state: 'event-edit-standalone',
  title: 'Edit event',
  crumb: 'Events / EVT-2026-041 / Edit',
  badge: '<span class="badge">Draft</span>',
  meta: 'EVT-2026-041 was minted by the server on save. The number never changes; nothing has happened to this event yet, so its dates can still be fixed.',
  actions: `<button class="btn" type="button">Cancel</button>
            <button class="btn primary" type="button">Save changes</button>`,
  rail: [
    sectionWhen({
      startTime: '18:00',
      endTime: '19:30',
      venueType: 'Auditorium',
      venueName: 'Main Auditorium',
      perDate: true,
      rows: rehearsalDates,
    }),
  ],
  sections: [
    sectionIdentity({
      name: 'Choir and youth rehearsal',
      description: rehearsal,
      firstDate: 'Mon 30 Nov 2026',
      cycle: '<b>Does not repeat</b> &middot; nine dates, Mon 30 Nov &ndash; Fri 18 Dec 2026.',
      audiences: [
        { name: 'Choir', count: 12 },
        { name: 'Youth 13-17', count: 22 },
      ],
      edit: true,
    }),
    datesSectionStandaloneEdit(),
    sectionTracking({ edit: true }),
  ],
});

/*
 * 20 - the preview dialog (FR-42b, AC-63a): drawn open over the create form it belongs to, so the
 * state is the same screen as `10-event-create` with the table in front of it. The form behind it
 * keeps its one-line summary and control; the dialog is where the dates live.
 */
const preview = page({
  state: 'event-preview-dialog',
  title: 'New event',
  crumb: 'Events / New event',
  meta: 'Audiences, repeat and venue for a new event. The API mints the event number and derives the range from the dates below.',
  actions: createActions,
  sections: createMain,
  rail: createRail,
  dialog: previewDialog({
    context:
      'Choir and youth rehearsal · every week on Monday, Thursday and Friday · Mon 30 Nov – Fri 18 Dec 2026',
    rows: rehearsalDates,
    footer:
      'Members is the intersection at that date: a member appears only when they match every audience. Fetched from POST /v1/events/preview when this dialog opened; nothing is saved until you commit.',
  }),
});

/*
 * Every create state hangs off `10-event-create`, the surface it is a state of: the catalogue's
 * `12-`, `13-` and `14-` keys are the audience dialog and the two event-detail states, so a second
 * meaning for those numbers would make two states claim one key.
 */
const states = {
  '10-event-create': create,
  '10-event-create-daily': daily,
  '10-event-create-monthly': monthly,
  '10-event-create-period': period,
  '10-event-create-no-match': noMatch,
  '16-event-edit': edit,
  '17-event-edit-locked': editLocked,
  '18-event-create-standalone': standalone,
  '19-event-edit-standalone': standaloneEdit,
  '20-event-preview-dialog': preview,
  '21-event-create-period-recurring': recurring,
};

for (const [name, html] of Object.entries(states)) {
  writeFileSync(join(here, `${name}.html`), html);
  console.log(`wrote ${name}.html`);
}
