/*
 * The occurrence surfaces of the event detail (round occurrence-media-portal, build round 2,
 * 2026-12-23), against `documents/specs/member-registrations-event-occurrence-media.md`:
 *
 *   38  the entry points        Mark opened, Scheduled open, Void opening, Sub-activities, Media,
 *                               and the separate `Opened · time` marker (Q4/FR-4b marker)
 *   39  Mark opened             occurrence/date, projected recipient and channel counts (Q22)
 *   40  Mark opened - typed     the acknowledgement above `sms_confirm_threshold` (Q22)
 *   41  Mark opened - no plan   "no trigger notice will send": the fact is recorded, no error (Q9)
 *   42  Scheduled open          an explicit future instant, empty by rule, with clear (Q4 delta)
 *   43  Void opening            required reason; both facts remain, no second notice (Q5)
 *   44  Sub-activities          one occurrence's list: name, start, end, inherited venue, status (Q6)
 *   45  Sub-activity dialog     add/edit; the tick copy, and no automatic change notice (Q7)
 *   46  Sub-activity cancelled  the confirmation: cancelled, never deleted (Q7)
 *   47  Occurrence media        draft / published / withdrawn, type, scope, visible-until (Q8, Q16)
 *   48  Media add dialog        HTTPS link or PDF, the shareable-by-link warning, Copy to future (Q15)
 *   49  Media Post              counts and the typed acknowledgement (Q22)
 *   50  Media Post - no plan    the frozen revision has no `media_posted` content (Q9)
 *   51  Media withdraw          reason and the optional visible-until (Q8, Q18)
 *   52  Cancelled occurrence    read-only: no write verb, nothing implying per-officer rights (Q21)
 *
 * The page is `02-event-detail`'s: its two `<style>` blocks, its `mock-page` shapes and the set's
 * shell are lifted from that file, so the detail cannot be drawn twice. 02 itself is re-cut here
 * (its occurrence rows gain the row verbs and the `Opened · time` marker, and its shell becomes the
 * set's `mock-shell.mjs` one - the file predated it), and every new state is the same page with one
 * panel or one dialog.
 *
 * Fixture, one story across every state: **Sunday Evening Service**, EVT-2026-032, Sun 6 - Sun 20 Dec
 * 2026, 17:30-19:30, Auditorium, Everyone, Africa/Accra - the event `13-event-detail-draft` drew as a
 * draft and 28-32 published. Its audience is the one those states published to: 150 active members,
 * email 97, WhatsApp 54, SMS 128, inbox 128, and the church's `sms_confirm_threshold` is 100, so the
 * 128-SMS reach is what asks for the typed acknowledgement. Today is **Sun 13 Dec 2026**, the middle
 * occurrence - the only date manual Mark opened is allowed on (Q4).
 *
 * Run: node mockups/v2-events/build-occurrence-media.mjs [state-prefix ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from './mock-shell.mjs';
import { OCC_ROW_CSS, activeMenu, dateCell, menuCell, readOnlyMenu } from './occ-row.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '02-event-detail.html'), 'utf8');

/* 02's own two style blocks, lifted verbatim: the page shapes (`mock-*`, `grid-*`, `lane*`, `scrim`,
   `dialog`) live in that file, and a new state that restated them would be a second drawing. The
   block this builder injects is skipped, so re-running reads the same two. */
const pageStyles = [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)]
  .map((match) => match[1].trim())
  .filter((block) => !block.includes('.occ-scope'))
  .join('\n');
if (!pageStyles.includes('.row-actions')) throw new Error('02-event-detail: the page styles moved');

const chevron = `<svg class="chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>`;
const tick = `<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.4 6.2 2.3 2.3 4.9-5" /></svg>`;

/* The only new shapes: the occurrence panels' scope line, the dialog's count block and field grid,
   the two-option kind choice, and the read-only chip. Everything else composes `mock.css` and 02's
   own classes, so a shared rule is never restated. */
const occCss = `    <style>
${OCC_ROW_CSS}
      /* The occurrence panels: a scope line naming the occurrence they belong to, and the panel's
         read-only chip. */
      .occ-scope { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 13px; border-bottom: 1px solid var(--hair); font-size: 12.5px; color: var(--ink-2); }
      .occ-scope .who { margin-left: auto; color: var(--muted); font-size: 11.5px; }
      /* A dialog's facts block: the projected reach, or the no-notice sentence. */
      .occ-count { margin: 0; padding: 9px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; line-height: 18px; color: var(--ink-2); }
      .occ-count b { color: var(--ink); font-weight: 600; }
      .occ-count span.chans { display: block; margin-top: 3px; color: var(--muted); }
      .occ-count.quiet { border-color: var(--control-line); background: var(--canvas); }
      /* Two fields on one row, the way the form draws When and where. */
      .occ-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      /* The existing scheduled opening, with the one verb that clears it. */
      .occ-strip { display: flex; align-items: center; gap: 10px; padding: 8px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--ink-2); }
      .occ-strip .grow { min-width: 0; }
      .occ-strip .verb { margin-left: auto; flex: none; }
      /* The link-or-PDF choice: two chips, the chosen one filled the set's way. */
      .occ-choice { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .occ-choice .chip { height: 30px; padding: 0 12px; }
      /* The description's own count, under its field. */
      .occ-count-line { display: flex; justify-content: space-between; gap: 10px; margin: 4px 0 0; font-size: 11.5px; color: var(--muted); }
      .occ-check { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; line-height: 18px; color: var(--ink-2); }
      /* A Fluent checkbox, checked: the brand fill and its tick (the set draws no checkbox of its own). */
      .cbox { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); color: transparent; flex: none; }
      .cbox.on { border-color: var(--brand); background: var(--brand); color: #fff; }
      .occ-check .cbox { margin-top: 2px; }
      .occ-check small { display: block; margin-top: 2px; color: var(--muted); font-size: 11.5px; line-height: 16px; }
      /* A cell's two lines, left-aligned: the badge must not stretch to the column. */
      .occ-stack { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
      /* A cancelled sub-activity's reason, under its name. */
      .occ-reason { display: block; margin-top: 2px; font-size: 11.5px; color: var(--muted); }
      /* The dialog's free-text field, on the set's control skin (02 draws no textarea). */
      .dlg-field { display: flex; flex-direction: column; gap: 4px; }
      .dlg-field label { font-size: 12.5px; font-weight: 600; color: var(--ink); }
      .dlg-field label .req { color: var(--bad); }
      .dlg-input, .dlg-textarea { width: 100%; border: 1px solid var(--control-line); border-radius: 4px; background: var(--field); color: var(--ink); font: inherit; font-size: 12.5px; }
      .dlg-input { height: 32px; padding: 0 10px; }
      .dlg-textarea { min-height: 68px; padding: 8px 10px; resize: vertical; line-height: 18px; }
      .dlg-input::placeholder, .dlg-textarea::placeholder { color: var(--muted); }
      .dlg-hint { margin: 0; font-size: 11.5px; line-height: 16px; color: var(--muted); }
      .dlg-hint b { color: var(--ink-2); font-weight: 600; }
      .dlg-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
    </style>`;

/* The dialog shell the set draws (02's `.scrim` and `mock.css`'s `.dialog`): one surface, the head's
   title and close, the body, the foot's cancel then the verb. */
const dialog = ({ id, title, width = 560, body, cancel, confirm, confirmDisabled = false }) => `    <div class="scrim" role="presentation">
      <div class="dialog" id="occ-dialog" role="dialog" aria-modal="true" aria-labelledby="${id}-title" style="width: ${width}px">
        <div class="dialog-head">
          <h2 id="${id}-title">${title}</h2>
          <button class="dialog-close" aria-label="Close">&times;</button>
        </div>
        <div class="dialog-body">
${body}
        </div>
        <div class="dialog-foot">
          <button class="btn">${cancel}</button>
          <button class="btn primary"${confirmDisabled ? ' disabled aria-disabled="true"' : ''}>${confirm}</button>
        </div>
      </div>
    </div>`;

/* The page head: the crumb, the event, the utility before the verb, and the Actions menu closed (a
   state is about the occurrence, not about the menu). */
const pageHead = () => `        <div class="mock-head">
          <div>
            <div class="crumb">Events / Sunday Evening Service</div>
            <h1 class="mock-title">Sunday Evening Service</h1>
            <p class="mock-meta">Occurrences, attendance and offerings for one event, as the API derives them for the chosen window.</p>
          </div>
          <div class="head-controls">
            <button class="icon-btn" aria-label="Refresh">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg>
            </button>
            <button class="btn">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 8h-9" /><path d="M7 4.5 3.5 8 7 11.5" /></svg>
              Back to events
            </button>
            <div class="actions-wrap">
              <button class="btn menu-trigger" aria-haspopup="menu" aria-expanded="false">
                Actions
                ${chevron}
              </button>
              <div class="menu" role="menu" aria-label="Actions" hidden>
                <button class="menu-item" role="menuitem">Edit</button>
                <div class="menu-sep" role="separator"></div>
                <button class="menu-item" role="menuitem">Archive</button>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-toolbar" role="group" aria-label="Event window">
          <div class="field"><span>From</span><span class="read-field">6 Dec 2026</span></div>
          <div class="field"><span>To</span><span class="read-field">20 Dec 2026</span></div>
          <span class="toolbar-hint">UTC dates · today is 13 Dec 2026, the event's own timezone is Africa/Accra.</span>
        </div>`;

const metaCard = () => `        <section class="meta-card" aria-label="Event details">
          <div class="meta-rows">
            <div class="meta-row"><span class="meta-label">Event number</span><span class="meta-value">EVT-2026-032</span></div>
            <div class="meta-row"><span class="meta-label">Audience</span><span class="meta-value">Everyone · Active members of the register</span></div>
            <div class="meta-row"><span class="meta-label">Ministry</span><span class="meta-value">—</span></div>
            <div class="meta-row"><span class="meta-label">Timezone</span><span class="meta-value">Africa/Accra</span></div>
            <div class="meta-row"><span class="meta-label">Venue</span><span class="meta-value"><span class="grid-badge">Auditorium</span> Main Auditorium</span></div>
            <div class="meta-row"><span class="meta-label">Status</span><span class="meta-value"><span class="grid-status">Active</span></span></div>
            <div class="meta-row"><span class="meta-label">Dates</span><span class="meta-value">6 Dec 2026 – 20 Dec 2026</span></div>
            <div class="meta-row"><span class="meta-label">Times</span><span class="meta-value">17:30–19:30 · Africa/Accra</span></div>
            <div class="meta-row"><span class="meta-label">Offerings</span><span class="meta-value">1 offering</span></div>
          </div>
          <div class="meta-desc">
            <span class="meta-label">Description</span>
            <p>The evening gathering: worship, the word and the week's notices.</p>
          </div>
        </section>`;

const kpis = () => `        <section class="kpis" aria-label="Event summary">
          <div class="kpi"><div class="kpi-label">Next occurrence</div><div class="kpi-value">20 Dec 2026</div><div class="kpi-caption">From today, up to 90 days</div></div>
          <div class="kpi"><div class="kpi-label">Occurrences</div><div class="kpi-value">3</div><div class="kpi-caption">in this window</div></div>
          <div class="kpi"><div class="kpi-label">Attendance</div><div class="kpi-value">81%</div><div class="kpi-caption">96 present · Roster 118 on 6 Dec 2026</div></div>
          <div class="kpi"><div class="kpi-label">Offerings</div><div class="kpi-value">1</div><div class="kpi-caption">GHS 2,140.00 paid this window</div></div>
        </section>`;

const notifPanel = ({ noPlan = false, triggers = 3 } = {}) =>
  noPlan
    ? `        <section class="panel" aria-label="Notifications">
          <div class="panel-head">
            <h2>Notifications</h2>
            <span class="meta">active · no plan</span>
          </div>
          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge plain">No plan</span><span>nothing in force · no revision frozen</span></div>
            <div class="notif-line"><span class="muted-12">Matches <b>Sunday announcement · ready to open</b></span></div>
            <p class="import-note">The event is active with no plan opened. An occurrence fact is still recorded; a trigger notice sends only once a plan is in force, and a later plan never sends an earlier moment.</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>
        </section>`
    : `        <section class="panel" aria-label="Notifications">
          <div class="panel-head">
            <h2>Notifications</h2>
            <span class="meta">active · plan r1</span>
          </div>
          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge">In force</span><span>since <b>2 Dec 2026</b> · next send <b>19 Dec 2026, 09:00</b></span></div>
            <div class="notif-line"><span>Sunday announcement · <b>r8 frozen</b></span><span class="grid-badge plain">4 slots · ${triggers} triggers</span></div>
            <p class="import-note">${
              triggers === 3
                ? 'The event owns the plan; the template owns the words. The frozen revision carries the three trigger kinds beside its slots.'
                : 'The event owns the plan; the template owns the words. This frozen revision carries two trigger kinds beside its slots — <b>media_posted</b> is not among them.'
            }</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>
        </section>`;

/* One occurrence row. `menu` is the row's trailing menu (owner 2026-12-24); `marker` is the
   separate opened/opening fact under the status pill - the FR-4b marker that never closes a session. */
const occRow = ({ date, href, status, tone = '', marker = '', capture, lanes, present, roster, imported, source, menu, menuUp = false }) => `              <tr>
                <td>${dateCell(date, href)}</td>
                <td><div class="counts-cell"><span class="grid-status ${tone}">${status}</span>${marker ? `<span class="when-sub">${marker}</span>` : ''}</div></td>
                <td><span class="muted-12">${capture}</span></td>
                <td>
                  <div class="lanes">
${lanes}
                  </div>
                  <div class="lane-actions">
                    <button class="link-btn"${lanes === '' ? '' : ' disabled'}>Record headcount</button>
                    <button class="link-btn">Import</button>
                  </div>
                </td>
                <td><div class="counts-cell"><span>${present} present</span><span>Roster ${roster}</span></div></td>
                <td>${imported}</td>
                <td>${source}</td>
                <td>${menuCell({ date, items: menu, up: menuUp })}</td>
              </tr>`;

const lane = (name, buckets) => `                    <div class="lane">
                      <span class="lane-name">${name}</span>
                      <span class="lane-buckets">${buckets}</span>
                      <button class="link-btn lane-correct" disabled>Correct</button>
                    </div>`;

const link = (label, extra = '') => `                    <button class="link-btn"${extra}>${label}</button>`;

const heldLanes = `${lane('Evening service', 'Men 41 · Women 50')}
${lane('Visitors', 'Men 3 · Women 2')}`;

/* The three rows of the one fixture. `cancelled` is 52's state of the last date, and `openMenu`
   is 53's: the menu drawn open on the row named, with its panel lifted out of the clip. */
const occHref = (iso) => `#/events/evt-2026-032/occurrences/${iso}`;

const occurrenceRows = ({ cancelled = false, openMenu = null } = {}) => {
  const rows = [
    occRow({
      date: '6 Dec 2026',
      href: occHref('2026-12-06'),
      status: 'Held',
      marker: 'Opened · 17:31',
      capture: 'End of session · 6 Dec 19:47',
      lanes: heldLanes,
      present: 96,
      roster: 118,
      imported: 96,
      source: 'Import',
      menu: activeMenu({ opened: true }),
    }),
    occRow({
      date: '13 Dec 2026',
      href: occHref('2026-12-13'),
      status: 'Scheduled',
      tone: 'held',
      capture: 'No capture yet',
      lanes: '',
      present: 0,
      roster: 118,
      imported: 0,
      source: 'None',
      menu: activeMenu({ today: true }),
      menuUp: openMenu === '13 Dec 2026',
    }),
    cancelled
      ? occRow({
          date: '20 Dec 2026',
          href: occHref('2026-12-20'),
          status: 'Cancelled',
          tone: 'cancelled',
          marker: 'Opening cleared',
          capture: 'Cancelled · 18 Dec 2026, 15:04',
          lanes: '',
          present: 0,
          roster: 118,
          imported: 0,
          source: 'None',
          menu: readOnlyMenu(),
        })
      : occRow({
          date: '20 Dec 2026',
          href: occHref('2026-12-20'),
          status: 'Scheduled',
          tone: 'held',
          marker: 'Opening set · 17:30',
          capture: 'No capture yet',
          lanes: '',
          present: 0,
          roster: 118,
          imported: 0,
          source: 'None',
          menu: activeMenu({ future: true }),
        }),
  ];
  if (openMenu !== null) {
    const index = rows.findIndex((row) => openMenu !== null && row.includes(`aria-label="More actions for ${openMenu}"`));
    if (index === -1) throw new Error(`no occurrence row named ${openMenu}`);
    rows[index] = rows[index]
      .replace('aria-expanded="false"', 'aria-expanded="true"')
      .replace(`aria-label="More actions for ${openMenu}" hidden>`, `aria-label="More actions for ${openMenu}">`);
  }
  return rows.join('\n');
};

const occurrencesPanel = ({ cancelled = false, meta, lift = false, openMenu = null } = {}) => `        <section class="panel${lift ? ' occ-lift' : ''}" aria-label="Event occurrences">
          <div class="panel-head">
            <h2>Event occurrences</h2>
            <span class="meta">${meta ?? (cancelled ? '3 occurrences · 1 cancelled' : '3 occurrences in this window')}</span>
          </div>
          <div class="table-scroll">
            <table class="grid-table" aria-label="Event occurrences">
              <colgroup>
                <col style="width: 9%" /><col style="width: 11%" /><col style="width: 13%" />
                <col style="width: 23%" /><col style="width: 12%" /><col style="width: 10%" />
                <col style="width: 7%" /><col style="width: 15%" />
              </colgroup>
              <thead>
                <tr>
                  <th>Date</th><th>Status</th><th>Capture</th><th>Headcount</th>
                  <th>Present / Roster</th><th>Imported rows</th><th>Source</th>
                  <th><span class="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
${occurrenceRows({ cancelled, openMenu })}
              </tbody>
            </table>
          </div>
          <p class="occ-note"><b>Mark opened</b> is offered on today's occurrence only. <b>Scheduled open</b> takes a future instant you set. The <b>Opened</b> marker is an officer's append-only fact — live stays clock-derived and <b>End of session</b> is still the only close. Every row's verbs are in its trailing menu; the date opens the attendance rows.</p>
        </section>`;

/* 44: the sub-activities of one occurrence. The venue column reads the inheritance rather than a
   value, because a sub-activity has no venue of its own in v1 (Q6). */
const subRow = (row, readOnly) => `                <tr>
                  <td>${row.reason ? `<span class="grid-name">${row.name}</span><span class="occ-reason">${row.reason}</span>` : `<span class="grid-name">${row.name}</span>`}</td>
                  <td>${row.start}</td>
                  <td>${row.end}</td>
                  <td><span class="muted-12">Main Auditorium · inherited</span></td>
                  <td><span class="grid-status${row.cancelled ? ' cancelled' : ''}">${row.cancelled ? 'Cancelled' : 'Scheduled'}</span></td>
                  <td>${
                    readOnly || row.cancelled
                      ? ''
                      : `<div class="row-actions"><button class="link-btn">Edit</button><button class="link-btn">Cancel</button></div>`
                  }</td>
                </tr>`;

const occurrences = {
  '13-dec': {
    scope: 'Sun 13 Dec 2026',
    subs: [
      { name: 'Bible study', start: '18:00', end: '19:00' },
      { name: 'Sermon', start: '19:00', end: '—', cancelled: true, reason: 'Cancelled: the preacher was delayed from the morning service.' },
    ],
    subsMeta: '2 sub-activities · 1 cancelled',
    media: [
      {
        title: 'Watch the evening service',
        scope: 'Occurrence · link',
        kind: 'Link',
        status: 'Published',
        tone: '',
        fact: '13 Dec 17:35',
        posted: '13 Dec 2026, 17:35',
        visibleUntil: '—',
        revision: 'r2',
        verbs: ['Edit', 'Replace', 'Withdraw'],
      },
      {
        title: 'Bible study notes — Week 3',
        scope: 'Bible study · PDF',
        kind: 'PDF',
        size: '96 KB',
        status: 'Published',
        tone: '',
        fact: '13 Dec 18:04',
        posted: '13 Dec 2026, 18:04',
        visibleUntil: '20 Dec 2026',
        revision: 'r1',
        verbs: ['Edit', 'Replace', 'Withdraw'],
      },
      {
        title: 'Order of service',
        scope: 'Occurrence · PDF',
        kind: 'PDF',
        size: '214 KB',
        status: 'Draft',
        tone: 'held',
        fact: 'never posted',
        posted: '—',
        visibleUntil: '—',
        revision: 'r1',
        verbs: ['Post', 'Edit', 'Replace'],
      },
      {
        title: "Last week's stream",
        scope: 'Occurrence · link',
        kind: 'Link',
        status: 'Withdrawn',
        tone: 'cancelled',
        fact: 'withdrawn 12 Dec',
        posted: '6 Dec 2026, 17:32',
        visibleUntil: '—',
        revision: 'r1',
        reason: 'Reason: stale link',
      },
    ],
    mediaMeta: '4 items · 2 published',
  },
  '20-dec': {
    scope: 'Sun 20 Dec 2026',
    subs: [{ name: 'Carols rehearsal', start: '18:00', end: '19:00' }],
    subsMeta: '1 sub-activity',
    media: [
      {
        title: 'Carols song sheet',
        scope: 'Occurrence · PDF',
        kind: 'PDF',
        size: '180 KB',
        status: 'Draft',
        tone: 'held',
        fact: 'never posted',
        posted: '—',
        visibleUntil: '—',
        revision: 'r1',
      },
      {
        title: 'Carol sing-along stream',
        scope: 'Carols rehearsal · link',
        kind: 'Link',
        status: 'Draft',
        tone: 'held',
        fact: 'never posted',
        posted: '—',
        visibleUntil: '—',
        revision: 'r1',
      },
    ],
    mediaMeta: '2 items · 0 published',
  },
};

const subActivitiesPanel = ({ readOnly = false, occurrence = occurrences['13-dec'] } = {}) => `        <section class="panel" aria-label="Sub-activities">
          <div class="panel-head">
            <h2>Sub-activities</h2>
            <span class="meta">${occurrence.subsMeta}${readOnly ? '' : ` · ${occurrence.scope}`}</span>
          </div>
          <div class="occ-scope">
            <span><b>${occurrence.scope}</b> · 17:30–19:30 · Main Auditorium</span>
            <span class="who">${readOnly ? 'this occurrence is cancelled' : 'the venue is inherited from the occurrence'}</span>
            ${readOnly ? '<span class="grid-badge plain">Read-only</span>' : `<button class="btn panel-verb">Add sub-activity</button>`}
          </div>
          <div class="table-scroll">
            <table class="grid-table" aria-label="Sub-activities of this occurrence">
              <colgroup><col style="width: 30%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 22%" /><col style="width: 12%" /><col style="width: 16%" /></colgroup>
              <thead><tr><th>Sub-activity</th><th>Starts</th><th>Ends</th><th>Venue</th><th>Status</th><th><span class="sr-only">Action</span></th></tr></thead>
              <tbody>
${occurrence.subs.map((row) => subRow(row, readOnly)).join('\n')}
              </tbody>
            </table>
          </div>
          <p class="occ-note">${readOnly ? 'A cancelled occurrence is read-only: its sub-activities are kept as they were, and no start fires.' : 'Each start fires <b>activity_start</b> on the tick, within 15 minutes of it. A cancelled row is kept, never deleted. <b>No automatic notice</b> tells members of a move or a cancellation — the per-date change notice does that.'}</p>
        </section>`;

/* 47: the occurrence's media. Status carries the lifecycle; the type is the attachment kind; the
   scope names the sub-activity an item belongs to (or the occurrence itself). */
const mediaRow = (item, readOnly) => `                <tr>
                  <td><div class="occ-stack"><span class="grid-name">${item.title}</span><span class="when-sub">${item.scope}</span></div></td>
                  <td><div class="occ-stack"><span class="grid-badge plain">${item.kind}</span>${item.size ? `<span class="when-sub">${item.size}</span>` : ''}</div></td>
                  <td><div class="counts-cell"><span class="grid-status ${item.tone}">${item.status}</span>${item.fact ? `<span class="when-sub">${item.fact}</span>` : ''}</div></td>
                  <td>${item.posted}</td>
                  <td>${item.visibleUntil}</td>
                  <td class="dlg-mono">${item.revision}</td>
                  <td>${
                    readOnly
                      ? '<div class="row-actions"><span class="muted-12">read-only</span></div>'
                      : item.reason
                        ? `<div class="row-actions"><span class="muted-12">${item.reason}</span></div>`
                        : `<div class="row-actions">${item.verbs.map((verb) => `<button class="link-btn">${verb}</button>`).join('')}</div>`
                  }</td>
                </tr>`;

const mediaPanel = ({ readOnly = false, occurrence = occurrences['13-dec'] } = {}) => `        <section class="panel" aria-label="Occurrence media">
          <div class="panel-head">
            <h2>Occurrence media</h2>
            <span class="meta">${occurrence.mediaMeta}${readOnly ? '' : ` · ${occurrence.scope}`}</span>
          </div>
          <div class="occ-scope">
            <span><b>${occurrence.scope}</b> · 17:30–19:30 · Main Auditorium</span>
            <span class="who">${readOnly ? 'hidden while the occurrence is cancelled' : 'served at one capability URL each'}</span>
            ${readOnly ? '<span class="grid-badge plain">Read-only</span>' : `<button class="btn panel-verb">Add media</button>`}
          </div>
          <div class="table-scroll">
            <table class="grid-table" aria-label="Occurrence media">
              <colgroup><col style="width: 28%" /><col style="width: 10%" /><col style="width: 13%" /><col style="width: 15%" /><col style="width: 12%" /><col style="width: 7%" /><col style="width: 15%" /></colgroup>
              <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>Posted</th><th>Visible until</th><th>Rev</th><th><span class="sr-only">Action</span></th></tr></thead>
              <tbody>
${occurrence.media.map((item) => mediaRow(item, readOnly)).join('\n')}
              </tbody>
            </table>
          </div>
          <p class="occ-note">${readOnly ? '<b>Occurrence cancelled:</b> nothing here is surfaced or fired, and the rows stay exactly as they were — history is never rewritten and no bytes are deleted.' : 'A posted item fires <b>media_posted</b> once; editing its words or replacing the file does not send again. A withdrawn item stops at once — its link answers <b>404</b> — and the row and its revision are kept.'}</p>
        </section>`;

/* 52's banner: the read-only reason, stated on the page rather than implied. */
const readOnlyBanner = () => `        <div class="notice">
          <b>This occurrence is cancelled, so its sub-activities and media are read-only</b>
          <p>Cancelled on 18 Dec 2026 by Ama Mensah. The pending opening and activity-start triggers were stopped when it was cancelled; nothing here is deleted, and nothing is surfaced to members. An archived event reads the same way.</p>
        </div>`;

/* ---------------------------------------------------------------- the dialogs */

const markOpenedBody = ({ variant }) => {
  const counts =
    variant === 'none'
      ? `<p class="occ-count quiet"><b>No trigger notice will send.</b> This event has no plan in force, so the opening is recorded and nothing is queued.<span class="chans">Email 0 · WhatsApp 0 · SMS 0 · Inbox 0 — no plan, no content, no error.</span></p>`
      : `<p class="occ-count"><b>128 of 150</b> members of this event's audience at this date will be notified.<span class="chans">Email 97 · WhatsApp 54 · SMS 128 · Inbox 128 — counts only; no member list is shown.</span></p>`;
  const template =
    variant === 'none'
      ? `<p class="dlg-hint">The fact is still worth recording: the marker appears on the occurrence, and a plan opened later <b>never sends this opening retroactively</b>.</p>`
      : `<p class="dlg-hint">The notice is <b>occurrence_opened</b> from <b>Sunday announcement · r8 frozen</b> (plan r1). It is time-critical, so quiet hours do not hold it.</p>`;
  const ack =
    variant === 'ack'
      ? `
          <div class="dlg-field">
            <label for="occ-ack">Type 128 to confirm</label>
            <input class="dlg-input" id="occ-ack" inputmode="numeric" autocomplete="off" placeholder="128" aria-describedby="occ-ack-hint" />
            <p class="dlg-hint" id="occ-ack-hint">It's an arbitrary check that you've read the reach — the SMS count is above the 100 this church confirms. Not a figure to work out.</p>
          </div>`
      : '';
  return `          <p class="dialog-context">Sunday Evening Service · Sun 13 Dec 2026 · 17:30–19:30 · Main Auditorium · the event's timezone is Africa/Accra.</p>
          ${counts}
          ${template}
${ack}
          <p class="dlg-hint">Marking opened records an append-only fact with your actor and the server's instant. <b>Live stays clock-derived</b> and <b>End of session</b> is unchanged — the occurrence then carries an <b>Opened</b> marker beside its state.</p>`;
};

const markOpenedDialog = (variant) =>
  dialog({
    id: 'mark-opened',
    title: 'Mark Sun 13 Dec 2026 opened?',
    body: markOpenedBody({ variant }),
    cancel: 'Cancel',
    confirm: variant === 'none' ? 'Record the opening' : 'Mark opened',
    confirmDisabled: variant === 'ack',
  });

const scheduledOpenDialog = () =>
  dialog({
    id: 'scheduled-open',
    title: 'Scheduled opening for Sun 20 Dec 2026',
    width: 580,
    body: `          <p class="dialog-context">Sunday Evening Service · 17:30–19:30 · Main Auditorium · Africa/Accra. A scheduled opening is a future instant only — it is never back-dated.</p>
          <div class="occ-pair">
            <div class="dlg-field">
              <label for="open-date">Date <span class="req" aria-hidden="true">*</span></label>
              <input class="dlg-input" id="open-date" type="text" placeholder="Choose a date" aria-describedby="open-hint" />
            </div>
            <div class="dlg-field">
              <label for="open-time">Time <span class="req" aria-hidden="true">*</span></label>
              <input class="dlg-input" id="open-time" type="text" placeholder="Choose a time" aria-describedby="open-hint" />
            </div>
          </div>
          <p class="dlg-hint" id="open-hint">Nothing is filled in for you: <b>there is no default and no automatic schedule</b>, because you are the one in charge of the opening. The notice fires from the notification tick at the time you set — within 15 minutes of it, and never before.</p>
          <div class="occ-strip">
            <span class="grow">Currently set: <b>20 Dec 2026, 17:30</b> · set 12 Dec 2026 by Ama Mensah</span>
            <button class="link-btn verb">Clear schedule</button>
          </div>
          <p class="dlg-hint">Setting a new date and time replaces it; clearing leaves the occurrence unopened until someone marks it. <b>In charge: Ama Mensah</b> — every set and clear is recorded with the actor and the instant.</p>`,
    cancel: 'Cancel',
    confirm: 'Set schedule',
  });

const voidOpeningDialog = () =>
  dialog({
    id: 'void-opening',
    title: 'Void the opening of Sun 6 Dec 2026?',
    width: 580,
    body: `          <p class="dialog-context">Opened <b>17:31</b> by Ama Mensah · 6 Dec 2026, 17:30–19:30 · Main Auditorium.</p>
          <div class="dlg-field">
            <label for="void-reason">Reason <span class="req" aria-hidden="true">*</span></label>
            <textarea class="dlg-textarea" id="void-reason" required aria-required="true" aria-describedby="void-hint" placeholder="Marked opened in error — the hall was still being set up."></textarea>
            <p class="dlg-hint" id="void-hint">Required: it stays with the void fact on the occurrence's history and is never sent to members.</p>
          </div>
          <p class="occ-count"><b>What this does.</b> A pending trigger is suppressed if it has not fanned out. This occurrence's opening notice was <b>sent 6 Dec 2026, 17:31</b> to 128 members, so it cannot be unsent: <b>both facts remain</b>, and <b>no second automatic notice</b> is sent. Use the per-date change notice if members must be told.</p>`,
    cancel: 'Keep the opening',
    confirm: 'Void opening',
  });

const subActivityDialog = () =>
  dialog({
    id: 'sub-activity',
    title: 'Add a sub-activity to Sun 13 Dec 2026',
    width: 580,
    body: `          <p class="dialog-context">Sunday Evening Service · 17:30–19:30. A sub-activity belongs to this occurrence alone; it is not copied to another date.</p>
          <div class="dlg-field">
            <label for="sub-name">Name <span class="req" aria-hidden="true">*</span></label>
            <input class="dlg-input" id="sub-name" value="Bible study" aria-describedby="sub-name-hint" />
            <p class="dlg-hint" id="sub-name-hint">The notice says this name, not the event's.</p>
          </div>
          <div class="occ-pair">
            <div class="dlg-field">
              <label for="sub-start">Starts <span class="req" aria-hidden="true">*</span></label>
              <input class="dlg-input" id="sub-start" value="18:00" />
            </div>
            <div class="dlg-field">
              <label for="sub-end">Ends (optional)</label>
              <input class="dlg-input" id="sub-end" value="19:00" />
            </div>
          </div>
          <div class="dlg-field">
            <label for="sub-venue">Venue</label>
            <input class="dlg-input" id="sub-venue" value="Main Auditorium · inherited from the occurrence" readonly aria-readonly="true" />
          </div>
          <p class="dlg-hint">The start time fires <b>activity_start</b> on the tick, within 15 minutes of it. Creating or moving one <b>after</b> its start sends nothing; moving or cancelling <b>before</b> it retimes or cancels the pending notice. No automatic notice tells members of the change — the per-date change notice does.</p>`,
    cancel: 'Cancel',
    confirm: 'Add sub-activity',
  });

const subCancelDialog = () =>
  dialog({
    id: 'sub-cancel',
    title: 'Cancel Bible study?',
    body: `          <p class="dialog-context">Sun 13 Dec 2026 · 18:00–19:00 · Main Auditorium. The row is kept as <b>Cancelled</b>, never deleted.</p>
          <div class="dlg-field">
            <label for="sub-cancel-reason">Reason (optional)</label>
            <textarea class="dlg-textarea" id="sub-cancel-reason" placeholder="The study moved to the Upper Room after the service."></textarea>
            <p class="dlg-hint">It stays on the row's history and is not sent to members.</p>
          </div>
          <p class="occ-count">Its pending <b>activity_start</b> notice stops if it has not fired. <b>No automatic notice</b> tells members it was cancelled.</p>`,
    cancel: 'Keep it',
    confirm: 'Cancel sub-activity',
  });

const mediaAddDialog = () =>
  dialog({
    id: 'media-add',
    title: 'Add media to Sun 13 Dec 2026',
    width: 620,
    body: `          <p class="dialog-context">Sunday Evening Service · 17:30–19:30. An item belongs to this occurrence, or to one of its sub-activities — never to the event with inheritance.</p>
          <div class="dlg-field">
            <label id="kind-label">What you are attaching</label>
            <div class="occ-choice" role="radiogroup" aria-labelledby="kind-label">
              <button class="chip active" role="radio" aria-checked="true">HTTPS link</button>
              <button class="chip" role="radio" aria-checked="false">PDF upload</button>
            </div>
            <p class="dlg-hint">A link is an external <span class="dlg-mono">https://</span> address (up to 2048 characters) that the server never fetches. A PDF is one file, up to 10 MiB, checked as a real PDF. Nothing else is accepted — no images, office files, video or audio.</p>
          </div>
          <div class="dlg-field">
            <label for="media-url">Link <span class="req" aria-hidden="true">*</span></label>
            <input class="dlg-input" id="media-url" value="https://live.gracechapel.example/evening" />
          </div>
          <div class="dlg-field">
            <label for="media-title">Title <span class="req" aria-hidden="true">*</span></label>
            <input class="dlg-input" id="media-title" value="Watch the evening service" />
          </div>
          <div class="dlg-field">
            <label for="media-desc">Description (optional)</label>
            <textarea class="dlg-textarea" id="media-desc" aria-describedby="media-desc-count">Opens at 17:30. The recording stays here for a week.</textarea>
            <p class="occ-count-line"><span id="media-desc-count">55 of 280 characters</span></p>
          </div>
          <div class="occ-pair">
            <div class="dlg-field">
              <label for="media-scope">Belongs to</label>
              <button class="dlg-input" id="media-scope" style="display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left">Occurrence-wide ${chevron}</button>
            </div>
            <div class="dlg-field">
              <label for="media-until">Visible until (optional)</label>
              <input class="dlg-input" id="media-until" placeholder="No end date" />
            </div>
          </div>
          <div class="occ-check">
            <span class="cbox on" role="checkbox" aria-checked="true" aria-label="Copy to future occurrences" tabindex="0">${tick}</span>
            <span>Copy to future occurrences
              <small>Creates a separate item on each future scheduled occurrence — 20 Dec 2026 today. Occurrences generated later start empty, and every copy has its own link and its own trigger history.</small>
            </span>
          </div>
          <div class="notice">
            <b>Documents are shareable by link</b>
            <p>Anyone holding an item's link can open it. Do not put member personal data — names, phone numbers, member numbers — in a PDF or in a link.</p>
          </div>`,
    cancel: 'Cancel',
    confirm: 'Save draft',
  });

const mediaPostDialog = ({ variant } = {}) => {
  const counts =
    variant === 'none'
      ? `<p class="occ-count quiet"><b>No trigger notice will send.</b> Sunday announcement · r8 frozen carries no <b>media_posted</b> content, so posting publishes the item and queues nothing.<span class="chans">Email 0 · WhatsApp 0 · SMS 0 · Inbox 0 — the item is still visible to members at its link.</span></p>`
      : `<p class="occ-count"><b>128 of 150</b> members of this event's audience at this date will be notified.<span class="chans">Email 97 · WhatsApp 54 · SMS 128 · Inbox 128 — counts only; no member list is shown.</span></p>`;
  const ack =
    variant === 'none'
      ? ''
      : `
          <div class="dlg-field">
            <label for="post-ack">Type 128 to confirm</label>
            <input class="dlg-input" id="post-ack" inputmode="numeric" autocomplete="off" placeholder="128" aria-describedby="post-ack-hint" />
            <p class="dlg-hint" id="post-ack-hint">It's an arbitrary check that you've read the reach — the SMS count is above the 100 this church confirms.</p>
          </div>`;
  return dialog({
    id: 'media-post',
    title: "Post 'Order of service'?",
    width: 580,
    body: `          <p class="dialog-context">Sun 13 Dec 2026 · 17:30–19:30 · Main Auditorium · PDF · 214 KB · occurrence-wide.</p>
          ${counts}
          <p class="dlg-hint">The notice carries the title and the short link <span class="dlg-mono">/m/9c1e</span> in email, SMS, inbox and the USSD body; <b>WhatsApp carries the title alone</b>. <b>No file is attached on any channel</b>, in this round or in v1.</p>
${ack}
          <p class="dlg-hint">Posting sets the item visible and fires <b>media_posted once</b>. Editing its words later, or replacing the file, does not send again.</p>`,
    cancel: 'Cancel',
    confirm: 'Post',
    confirmDisabled: variant !== 'none',
  });
};

const mediaWithdrawDialog = () =>
  dialog({
    id: 'media-withdraw',
    title: "Withdraw 'Watch the evening service'?",
    body: `          <p class="dialog-context">Published 13 Dec 2026, 17:35 · link · occurrence-wide · revision r2.</p>
          <div class="dlg-field">
            <label for="withdraw-reason">Reason (optional)</label>
            <textarea class="dlg-textarea" id="withdraw-reason" placeholder="The stream ended and the recording moved to the site."></textarea>
          </div>
          <div class="dlg-field">
            <label for="withdraw-until">Visible until (optional)</label>
            <input class="dlg-input" id="withdraw-until" placeholder="Leave blank to stop it now" aria-describedby="withdraw-until-hint" />
            <p class="dlg-hint" id="withdraw-until-hint">A date keeps the item live until then and stops it after.</p>
          </div>
          <p class="occ-count">Withdrawing stops the link now: <span class="dlg-mono">/m/4f2a</span> answers <b>404</b>, and the item leaves USSD and the member's list. The row and its revision are kept, and <b>no bytes are deleted</b>.</p>`,
    cancel: 'Keep it live',
    confirm: 'Withdraw',
  });

/* The page every state is drawn on. `extra` is the panel or panels the state adds below the
   occurrences. */
const detailMain = ({ cancelled = false, banner = '', extra = '', noPlan = false, triggers = 3, openMenu = null } = {}) => `${pageHead()}

${metaCard()}

${kpis()}

${banner}${notifPanel({ noPlan, triggers })}

${occurrencesPanel({ cancelled, lift: openMenu !== null, openMenu })}
${extra}`;

const document = ({ state, title, main, overlay = '' }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${title}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>
${pageStyles}
    </style>
${occCss}
  </head>
  ${shell(state)}
      <main class="mock-page" data-state="event-detail">
${main}
      </main>
    </div>
${overlay}  </body>
</html>
`;

const states = [
  {
    state: '38-occurrence-surfaces',
    title: 'event detail, occurrence actions',
    main: detailMain(),
  },
  {
    state: '39-mark-opened',
    title: 'event detail, mark opened - the reach',
    main: detailMain(),
    overlay: markOpenedDialog('counts'),
  },
  {
    state: '40-mark-opened-acknowledgement',
    title: 'event detail, mark opened - type the count',
    main: detailMain(),
    overlay: markOpenedDialog('ack'),
  },
  {
    state: '41-mark-opened-no-notice',
    title: 'event detail, mark opened - no trigger notice',
    main: detailMain({ noPlan: true }),
    overlay: markOpenedDialog('none'),
  },
  {
    state: '42-scheduled-open',
    title: 'event detail, scheduled opening',
    main: detailMain(),
    overlay: scheduledOpenDialog(),
  },
  {
    state: '43-void-opening',
    title: 'event detail, void the opening',
    main: detailMain(),
    overlay: voidOpeningDialog(),
  },
  {
    state: '44-sub-activities',
    title: 'event detail, sub-activities of one occurrence',
    main: detailMain({ extra: `\n${subActivitiesPanel()}` }),
  },
  {
    state: '45-sub-activity-dialog',
    title: 'event detail, add a sub-activity',
    main: detailMain({ extra: `\n${subActivitiesPanel()}` }),
    overlay: subActivityDialog(),
  },
  {
    state: '46-sub-activity-cancel',
    title: 'event detail, cancel a sub-activity',
    main: detailMain({ extra: `\n${subActivitiesPanel()}` }),
    overlay: subCancelDialog(),
  },
  {
    state: '47-occurrence-media',
    title: 'event detail, occurrence media',
    main: detailMain({ extra: `\n${mediaPanel()}` }),
  },
  {
    state: '48-media-add',
    title: 'event detail, add occurrence media',
    main: detailMain({ extra: `\n${mediaPanel()}` }),
    overlay: mediaAddDialog(),
  },
  {
    state: '49-media-post',
    title: 'event detail, post occurrence media',
    main: detailMain({ extra: `\n${mediaPanel()}` }),
    overlay: mediaPostDialog({ variant: 'counts' }),
  },
  {
    state: '50-media-post-no-notice',
    title: 'event detail, post - no trigger notice',
    main: detailMain({ extra: `\n${mediaPanel()}`, triggers: 2 }),
    overlay: mediaPostDialog({ variant: 'none' }),
  },
  {
    state: '51-media-withdraw',
    title: 'event detail, withdraw occurrence media',
    main: detailMain({ extra: `\n${mediaPanel()}` }),
    overlay: mediaWithdrawDialog(),
  },
  {
    state: '53-occurrence-row-menu',
    title: 'event detail, an occurrence row menu open',
    main: detailMain({ openMenu: '13 Dec 2026' }),
  },
  {
    state: '52-occurrence-readonly',
    title: 'event detail, a cancelled occurrence is read-only',
    main: detailMain({
      cancelled: true,
      banner: `${readOnlyBanner()}\n\n        `,
      extra: `\n${subActivitiesPanel({ readOnly: true, occurrence: occurrences['20-dec'] })}\n${mediaPanel({ readOnly: true, occurrence: occurrences['20-dec'] })}`,
    }),
  },
];

/* 02 is re-cut in place, from itself: its two style blocks and its main content are lifted, the
   shell is the set's, and its occurrence rows gain the two panels' entry points and the `Opened`
   marker. Re-running is safe - the lifts read whatever the file holds. */
function rebuild02() {
  const main = /<main class="mock-page"[^>]*>([\s\S]*?)<\/main>/.exec(source);
  if (main === null) throw new Error('02-event-detail: no main to lift');
  let body = main[1];
  /* Three separators in the lifted text arrived as U+FFFD (a `·` mangled when the state was first
     written); they are restored here rather than shipped as a visible defect. */
  body = body.replaceAll('\uFFFD', '·');

  const table = /<table class="grid-table" aria-label="Event occurrences">([\s\S]*?)<\/table>/.exec(body);
  if (table === null) throw new Error('02-event-detail: no occurrence table');
  const tbody = /<tbody>([\s\S]*?)<\/tbody>/.exec(table[1]);
  if (tbody === null) throw new Error('02-event-detail: the occurrence table has no body');
  const rows = [...tbody[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
  if (rows.length !== 4) throw new Error(`02-event-detail: expected 4 occurrence rows, found ${rows.length}`);

  /* Per row: the marker under the status pill, then the row's menu. The three held dates carry the
     opened fact they earned when they were today; 29 Nov is the future occurrence, so it carries
     Scheduled open. */
  const markers = ['Opened · 08:04', 'Opened · 08:11', 'Opened · 08:06', ''];
  const menus = [
    activeMenu({ opened: true }),
    activeMenu({ opened: true }),
    activeMenu({ opened: true }),
    activeMenu({ future: true }),
  ];
  const hrefs = ['2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29'];

  let next = body;
  rows.forEach((row, index) => {
    const original = `<tr>${row[1]}</tr>`;
    let replaced = row[1];
    const plain = /<td>(\d{1,2} \w{3} \d{4})<\/td>/.exec(replaced);
    const linked = /<a class="occ-date"[^>]*>(\d{1,2} \w{3} \d{4})<\/a>/.exec(replaced);
    const date = plain ?? linked;
    if (date === null) throw new Error(`02: row ${index} has no date cell`);

    // The date cell: the row's navigation. A cell already drawn as a link is left alone.
    if (plain !== null) {
      replaced = replaced.replace(
        date[0],
        `<td>${dateCell(date[1], `#/events/evt-2026-002/occurrences/${hrefs[index]}`)}</td>`,
      );
    }

    // The status cell: the pill, then the marker as its own mute line.
    if (!/<td><div class="counts-cell"><span class="grid-status/.test(replaced)) {
      const status = /<td><span class="grid-status ?(held|cancelled)?">(Held|Scheduled|Cancelled)<\/span><\/td>/.exec(replaced);
      if (status === null) throw new Error(`02: row ${index} has no status cell`);
      const tone = status[1] === undefined ? '' : status[1];
      const marker = markers[index];
      const statusCell = `<td><div class="counts-cell"><span class="grid-status${tone === '' ? '' : ` ${tone}`}">${status[2]}</span>${
        marker === '' ? '' : `<span class="when-sub">${marker}</span>`
      }</div></td>`;
      replaced = replaced.replace(status[0], statusCell);
    }

    // The trailing cell: the kebab, never an inline run. Whichever shape the row carries now - the
    // original `View rows | Cancel` run or the re-cut run - is replaced by the one menu.
    const cell = /<td>(?:\s*<div class="row-actions">[\s\S]*?<\/div>\s*)<\/td>/;
    if (cell.test(replaced)) {
      replaced = replaced.replace(cell, `<td>${menuCell({ date: date[1], items: menus[index] })}</td>`);
    } else if (!replaced.includes('class="occ-actions"')) {
      throw new Error(`02: row ${index} has no trailing cell to replace`);
    }

    next = next.replace(original, `<tr>${replaced}</tr>`);
  });

  /* The panel's caption: the three things the new verbs mean, on the panel rather than in a foot. A
     panel that already carries it is left alone, so a second run is a no-op. */
  const CAPTION =
    `<p class="occ-note"><b>Mark opened</b> is offered on today's occurrence only. <b>Scheduled open</b> takes a future instant you set. The <b>Opened</b> marker is an officer's append-only fact - live stays clock-derived and <b>End of session</b> is still the only close. Every row's verbs are in its trailing menu; the date opens the attendance rows.</p>`;
  if (next.includes('class="occ-note"')) {
    next = next.replace(/<p class="occ-note">[\s\S]*?<\/p>/, CAPTION);
  } else {
    const panelFoot =
      /<\/table>\n          <\/div>\n        <\/section>\n\n        <section class="panel" aria-label="Active offerings">/.exec(
        next,
      );
    if (panelFoot === null) throw new Error('02: the occurrences panel foot moved');
    next = next.replace(
      panelFoot[0],
      `</table>
          </div>
          <p class="occ-note"><b>Mark opened</b> is offered on today's occurrence only. <b>Scheduled open</b> takes a future instant you set. <b>Sub-activities</b> and <b>Media</b> belong to that date alone; the <b>Opened</b> marker is an officer's append-only fact, and <b>End of session</b> is still the only close.</p>
        </section>

        <section class="panel" aria-label="Active offerings">`,
    );
  }

  return document({ state: 'events', title: 'event detail', main: next, overlay: '' });
}

const only = process.argv.slice(2);
const selected =
  only.length === 0 ? states : states.filter(({ state }) => only.some((prefix) => state.startsWith(prefix)));

if (only.includes('02-event-detail')) {
  writeFileSync(join(here, '02-event-detail.html'), rebuild02());
  console.log('wrote 02-event-detail.html');
}

if (selected.length === 0) {
  /* `02-event-detail` is not one of `states` - it is the page they are drawn on, rebuilt from
     itself - so naming it alone is a complete request. */
  if (only.includes('02-event-detail')) process.exit(0);
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}

for (const { state, title, main, overlay } of selected) {
  writeFileSync(join(here, `${state}.html`), document({ state, title, main, overlay }));
  console.log(`wrote ${state}.html`);
}
