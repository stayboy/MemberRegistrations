/*
 * Every event-detail state of the set, from one page shape (owner, 2026-12-24).
 *
 * The shape: head with the description inline, the identity card, the window toolbar, and
 * `.panels.wide-left` - the tab strip (Occurrences · Sub-activities · Media · Recurrence) and its pane
 * on the left, the 320 px rail on the right with the four summary cards, Notifications and Offerings.
 * The row (`occ-row.mjs`): date as navigation, one compact headcount line per group, every generic
 * verb in the trailing menu.
 *
 * Copy follows the review: 39 sends a trigger notice and 41 records an opening with none; occurrence
 * media reads **Post live / Live / Ended**, and **Stop sharing** is the verb that ends it; the media
 * trigger reads **Media live** (enum `media_posted`).
 *
 * Run: node mockups/v2-events/build-event-details.mjs [state-prefix ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from './mock-shell.mjs';
import {
  activeMenu,
  dateCell,
  draftMenu,
  headcountCell,
  linkBtn,
  menuCell,
  occurrenceRow,
  occurrencesTable,
  readOnlyMenu,
} from './occ-row.mjs';
import {
  CARD_ARCHIVED,
  CARD_ARCHIVED_BODY,
  CARD_DRAFT,
  CARD_HEAD_DRAFT,
  CARD_NONE,
  CARD_NONE_BODY,
  DETAIL_CSS,
  notificationsCard,
  offeringsPane,
  pageHead,
  pane,
  summaryRail,
  tabStrip,
  gridFilter,
} from './event-detail-layout.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '02-event-detail.html'), 'utf8');
const pageStyles = [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)]
  .map((match) => match[1].trim())
  .filter((block) => !block.includes('.occ-scope') && !block.includes('.ed-grid') && !block.includes('.panel-tabs'))
  .join('\n');
if (!pageStyles.includes('.mock-head')) throw new Error('02-event-detail: the page styles moved');

const chevron = `<svg class="chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>`;
const tick = `<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.4 6.2 2.3 2.3 4.9-5" /></svg>`;

const EXTRA_CSS = `      .occ-scope { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 13px; border-bottom: 1px solid var(--hair); font-size: 12.5px; color: var(--ink-2); }
      .occ-scope .who { margin-left: auto; color: var(--muted); font-size: 11.5px; }
      .occ-count { margin: 0; padding: 9px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; line-height: 18px; color: var(--ink-2); }
      .occ-count b { color: var(--ink); font-weight: 600; }
      .occ-count span.chans { display: block; margin-top: 3px; color: var(--muted); }
      .occ-count.quiet { border-color: var(--control-line); background: var(--canvas); }
      .occ-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .occ-strip { display: flex; align-items: center; gap: 10px; padding: 8px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--ink-2); }
      .occ-strip .grow { min-width: 0; }
      .occ-strip .verb { margin-left: auto; flex: none; }
      .occ-choice { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .occ-choice .chip { height: 30px; padding: 0 12px; }
      .occ-count-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 4px 0 0; font-size: 11.5px; color: var(--muted); }
      .occ-check { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; line-height: 18px; color: var(--ink-2); }
      .cbox { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); color: transparent; flex: none; }
      .cbox.on { border-color: var(--brand); background: var(--brand); color: #fff; }
      .occ-check .cbox { margin-top: 2px; }
      .occ-check small { display: block; margin-top: 2px; color: var(--muted); font-size: 11.5px; line-height: 16px; }
      .occ-reason { display: block; margin-top: 2px; font-size: 11.5px; color: var(--muted); }
      .occ-stack { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; }
      .dlg-field { display: flex; flex-direction: column; gap: 4px; }
      .dlg-field label { font-size: 12.5px; font-weight: 600; color: var(--ink); }
      .dlg-field label .req { color: var(--bad); }
      .dlg-input, .dlg-textarea { width: 100%; border: 1px solid var(--control-line); border-radius: 4px; background: var(--field); color: var(--ink); font: inherit; font-size: 12.5px; }
      .dlg-input { height: 32px; padding: 0 10px; }
      .dlg-textarea { min-height: 58px; padding: 8px 10px; resize: vertical; line-height: 18px; }
      .dlg-input::placeholder, .dlg-textarea::placeholder { color: var(--muted); }
      .dlg-hint { margin: 0; font-size: 11.5px; line-height: 16px; color: var(--muted); }
      .dlg-hint b { color: var(--ink-2); font-weight: 600; }
      .dlg-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
      .dropzone { display: flex; align-items: center; gap: 12px; padding: 10px 13px; border: 1px dashed var(--control-line); border-radius: 8px; background: var(--field); }
      .dropzone .dz-icon { color: var(--muted); flex: none; }
      .dropzone .dz-title { display: block; font-size: 12.5px; color: var(--ink); }
      .dropzone .dz-sub { display: block; margin-top: 2px; font-size: 11.5px; line-height: 15px; color: var(--muted); }
      .dropzone .dz-browse { color: var(--brand); text-decoration: underline; }
`;

/* ---- the page --------------------------------------------------------------------------------- */

const document = ({ state, title, main }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${title}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>
${pageStyles}
    </style>
    <style>
${DETAIL_CSS}${EXTRA_CSS}
    </style>
  </head>
  ${shell(state)}
${main}    </div>
  </body>
</html>
`;

const page = (cfg) => {
  const {
    state = 'event-detail',
    crumb,
    title,
    badges = '',
    provenance = '',
    description,
    meta,
    window: win,
    controls,
    banner = '',
    active = 'occurrences',
    counts,
    panes,
    summary,
    notifications,
    offerings,
    overlay = '',
    lift = false,
  } = cfg;
  return `<main class="mock-page" data-state="${state}">
${pageHead({ crumb, title, badges, provenance, description, controls })}

${banner}${identity(meta)}

        <div class="panels wide-left ed-grid">
          <div class="detail-main">
            <section class="panel${lift ? ' occ-lift' : ''}" aria-label="Event detail">
${tabStrip(active, counts)}
${(() => {
  const order = ['occurrences', 'sub', 'media', 'offerings', 'recurrence'];
  const byKey = new Map(panes);
  if (counts.offerings !== null && counts.offerings !== undefined) {
    byKey.set('offerings', offeringsPane(offerings));
  }
  return order
    .filter((key) => byKey.has(key) && counts[key === 'sub' ? 'sub' : key] !== null)
    .map((key) => pane(key, active, (key === 'occurrences' ? gridFilter(win) + '\n' : '') + byKey.get(key)))
    .join('\n');
})()}
            </section>
          </div>
          <aside class="detail-rail" aria-label="Event facts">
${summaryRail(summary)}

${notificationsCard(notifications)}

          </aside>
        </div>
        </main>
${overlay}`;
};

const identity = (meta) => `        <section class="meta-card" aria-label="Event details">
          <div class="meta-rows">
${meta.map(([label, value]) => `            <div class="meta-row"><span class="meta-label">${label}</span><span class="meta-value">${value}</span></div>`).join('\n')}
          </div>
        </section>`;

/* ---- controls -------------------------------------------------------------------------------- */

const menuTrigger = (items) => `            <div class="actions-wrap">
              <button class="btn menu-trigger" aria-haspopup="menu" aria-expanded="false">Actions ${chevron}</button>
              <div class="menu" role="menu" aria-label="Actions" hidden>
${items.map((item) => `                ${item}`).join('\n')}
              </div>
            </div>`;

const EDIT_ITEM = '<button class="menu-item" role="menuitem">Edit</button>';
const ARCHIVE_ITEM = '<button class="menu-item" role="menuitem">Archive</button>';
const ARCHIVE_ITEM_DISABLED = '<button class="menu-item" role="menuitem" disabled>Archive</button>';
const MENU_SEP = '<div class="menu-sep" role="separator"></div>';
const HEAD_PRIMARY = `            <button class="btn primary">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.9" /><path d="m5.5 8.2 1.7 1.7 3.3-3.5" /></svg>
              Publish
            </button>
`;
const REFRESH = `<button class="icon-btn" aria-label="Refresh">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg>
            </button>`;
const BACK = `<button class="btn">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 8h-9" /><path d="M7 4.5 3.5 8 7 11.5" /></svg>
              Back to events
            </button>`;

const headControls = ({ primary = '', items = [EDIT_ITEM, MENU_SEP, ARCHIVE_ITEM] }) =>
  `${REFRESH}\n            ${BACK}\n${primary}${items.length === 0 ? '' : menuTrigger(items)}`;

/* ---- pane bodies ----------------------------------------------------------------------------- */

const occPane = ({ rows, note = '', label = 'Event occurrences' }) => `            <div class="table-scroll">
${occurrencesTable(rows, { label })}
            </div>${note === '' ? '' : `\n            <p class="occ-note">${note}</p>`}`;

const emptyPane = (title, line) => `            <div class="pane-empty"><p><b>${title}</b></p><p>${line}</p></div>`;

const subTable = (rows, { readOnly = false, scope, note }) => `            <div class="occ-scope">
              <span><b>${scope}</b> · 17:30–19:30 · Main Auditorium</span>
              <span class="who">${readOnly ? 'this occurrence is cancelled' : 'the venue is inherited from the occurrence'}</span>
              ${readOnly ? '<span class="grid-badge plain">Read-only</span>' : '<button class="btn panel-verb">Add sub-activity</button>'}
            </div>
            <div class="table-scroll">
              <table class="grid-table" aria-label="Sub-activities of this occurrence">
                <colgroup><col style="width: 30%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 22%" /><col style="width: 12%" /><col style="width: 16%" /></colgroup>
                <thead><tr><th>Sub-activity</th><th>Starts</th><th>Ends</th><th>Venue</th><th>Status</th><th><span class="sr-only">Action</span></th></tr></thead>
                <tbody>
${rows.join('\n')}
                </tbody>
              </table>
            </div>
            <p class="occ-note">${note}</p>`;

const subRow = ({ name, start, end, reason, cancelled = false, readOnly = false }) => `                <tr>
                  <td>${reason ? `<span class="grid-name">${name}</span><span class="occ-reason">${reason}</span>` : `<span class="grid-name">${name}</span>`}</td>
                  <td>${start}</td>
                  <td>${end}</td>
                  <td><span class="muted-12">Main Auditorium · inherited</span></td>
                  <td><span class="grid-status${cancelled ? ' cancelled' : ''}">${cancelled ? 'Cancelled' : 'Scheduled'}</span></td>
                  <td>${readOnly || cancelled ? '' : '<div class="row-actions"><button class="link-btn">Edit</button><button class="link-btn">Cancel</button></div>'}</td>
                </tr>`;

const mediaRow = (item, readOnly) => `                <tr>
                  <td><div class="occ-stack"><span class="grid-name">${item.title}</span><span class="when-sub">${item.scope}</span></div></td>
                  <td><div class="occ-stack"><span class="grid-badge plain">${item.kind}</span>${item.size ? `<span class="when-sub">${item.size}</span>` : ''}</div></td>
                  <td><div class="occ-stack"><span class="grid-status ${item.tone}">${item.status}</span>${item.fact ? `<span class="when-sub">${item.fact}</span>` : ''}</div></td>
                  <td>${item.posted}</td>
                  <td>${item.visibleUntil}</td>
                  <td class="dlg-mono">${item.revision}</td>
                  <td>${readOnly ? '<div class="row-actions"><span class="muted-12">read-only</span></div>' : item.reason ? `<div class="row-actions"><span class="muted-12">${item.reason}</span></div>` : `<div class="row-actions">${item.verbs.map((v) => `<button class="link-btn">${v}</button>`).join('')}</div>`}</td>
                </tr>`;

const mediaTable = (items, { readOnly = false, scope, note }) => `            <div class="occ-scope">
              <span><b>${scope}</b> · 17:30–19:30 · Main Auditorium</span>
              <span class="who">${readOnly ? 'hidden while the occurrence is cancelled' : 'served at one capability URL each'}</span>
              ${readOnly ? '<span class="grid-badge plain">Read-only</span>' : '<button class="btn panel-verb">Add media</button>'}
            </div>
            <div class="table-scroll">
              <table class="grid-table" aria-label="Occurrence media">
                <colgroup><col style="width: 28%" /><col style="width: 10%" /><col style="width: 13%" /><col style="width: 15%" /><col style="width: 12%" /><col style="width: 7%" /><col style="width: 15%" /></colgroup>
                <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>Posted</th><th>Visible until</th><th>Rev</th><th><span class="sr-only">Action</span></th></tr></thead>
                <tbody>
${items.map((item) => mediaRow(item, readOnly)).join('\n')}
                </tbody>
              </table>
            </div>
            <p class="occ-note">${note}</p>`;

const recurrencePane = ({ versions = [], exceptions = [], body = '', note = '', period = false }) => {
  if (period) return `            <div class="occ-scope"><span><b>Named period</b> · the rule is stored on the event, not as a schedule version</span><span class="who">the dates it generated are ordinary occurrences</span></div>
${body}
            <p class="occ-note">${note}</p>`;
  return `            <div class="sub-head" style="border-top:0"><h3>Schedule versions</h3><button class="btn panel-verb">Add schedule version</button></div>
            <div class="table-scroll">
              <table class="grid-table" aria-label="Schedule versions">
                <colgroup><col style="width: 26%" /><col style="width: 44%" /><col style="width: 30%" /></colgroup>
                <thead><tr><th>Effective from</th><th>Schedule</th><th>Ends on</th></tr></thead>
                <tbody>
${versions.map(([from, rule, ends]) => `                  <tr><td>${from}</td><td>${rule}</td><td>${ends}</td></tr>`).join('\n')}
                </tbody>
              </table>
            </div>
            <div class="sub-head"><h3>Exceptions</h3><button class="btn panel-verb">Add exception</button></div>
            <div class="table-scroll">
              <table class="grid-table" aria-label="Exceptions">
                <colgroup><col style="width: 24%" /><col style="width: 16%" /><col style="width: 44%" /><col style="width: 16%" /></colgroup>
                <thead><tr><th>Date</th><th>Kind</th><th>Note</th><th><span class="sr-only">Action</span></th></tr></thead>
                <tbody>
${exceptions.map(([date, tone, kind, text]) => `                  <tr><td>${date}</td><td><span class="grid-status ${tone}">${kind}</span></td><td>${text}</td><td><button class="link-btn">Remove</button></td></tr>`).join('\n')}
                </tbody>
              </table>
            </div>
            <p class="occ-note">${note}</p>`;
};

/* ---- the dialog surface ----------------------------------------------------------------------- */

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

const overlayOf = (file, replacements = []) => {
  const html = readFileSync(join(here, file), 'utf8');
  const at = html.search(/<div class="(scrim|dialog-scrim)"/);
  const end = html.lastIndexOf('</body>');
  if (at === -1 || end <= at) throw new Error(`${file}: no dialog overlay to lift`);
  let overlay = html.slice(at, end).trimEnd();
  for (const [from, to] of replacements) {
    /* Idempotent: a file already carrying the reviewed copy is left as it is, and a file carrying
       neither form is a failure. */
    if (overlay.includes(from)) overlay = overlay.split(from).join(to);
    else if (!overlay.includes(to)) throw new Error(`${file}: copy anchor missing (${from.slice(0, 40)})`);
  }
  return `\n${overlay}\n`;
};

const recordOpeningDialog = () =>
  dialog({
    id: 'record-opening',
    title: 'Record the opening of Sun 13 Dec 2026',
    width: 600,
    body: `          <p class="dialog-context">Sunday Evening Service · Sun 13 Dec 2026 · 17:30–19:30 · Main Auditorium.</p>
          <div class="notice" style="margin:0">
            <b>No notification plan is in force for this event, so no trigger notice will send.</b>
            <p>The opening is recorded only. Nothing is queued on any channel, and a plan opened later never sends this opening retroactively.</p>
          </div>
          <p class="dlg-hint">The fact is still worth recording: the occurrence carries an <b>Opened</b> marker beside its state, and that marker is what this record keeps. Live stays clock-derived and <b>End of session</b> is unchanged.</p>`,
    cancel: 'Cancel',
    confirm: 'Record opening',
  });

const addMediaDialog = () =>
  dialog({
    id: 'media-add',
    title: 'Add media to Sun 13 Dec 2026',
    width: 620,
    body: `          <p class="dialog-context">Either an HTTPS link or one PDF, belonging to this occurrence or to one of its sub-activities.</p>
          <div class="occ-choice" role="radiogroup" aria-label="What you are attaching">
            <button class="chip active" role="radio" aria-checked="true">HTTPS link</button>
            <button class="chip" role="radio" aria-checked="false">PDF upload</button>
          </div>
          <div class="dlg-field">
            <label for="media-url">Link <span class="req" aria-hidden="true">*</span></label>
            <input class="dlg-input" id="media-url" value="https://live.gracechapel.example/evening" />
          </div>
          <div class="dropzone">
            <svg class="dz-icon" viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10.5V2.8" /><path d="m5.2 5.6 2.8-2.8 2.8 2.8" /><path d="M2.6 10.4v2.2c0 .5.4.9.9.9h9c.5 0 .9-.4.9-.9v-2.2" /></svg>
            <span><span class="dz-title">Drop a PDF here, or <span class="dz-browse">browse</span></span><span class="dz-sub">One file, up to 10 MiB, checked as a real PDF. No image, office file, video or audio.</span></span>
          </div>
          <div class="occ-pair">
            <div class="dlg-field">
              <label for="media-title">Title <span class="req" aria-hidden="true">*</span></label>
              <input class="dlg-input" id="media-title" value="Watch the evening service" />
            </div>
            <div class="dlg-field">
              <label for="media-scope">Belongs to</label>
              <button class="dlg-input" id="media-scope" style="display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left">Occurrence-wide ${chevron}</button>
            </div>
          </div>
          <div class="dlg-field">
            <label for="media-desc">Description (optional)</label>
            <textarea class="dlg-textarea" id="media-desc" aria-describedby="media-desc-count">Opens at 17:30. The recording stays here for a week.</textarea>
            <p class="occ-count-line"><span id="media-desc-count">55 of 280 characters</span><span>Visible until <input class="dlg-input" id="media-until" placeholder="no end date" style="width:140px;height:26px;margin-left:6px" /></span></p>
          </div>
          <div class="occ-check">
            <span class="cbox on" role="checkbox" aria-checked="true" aria-label="Copy to future occurrences" tabindex="0">${tick}</span>
            <span>Copy to future occurrences
              <small>One separate item per future scheduled occurrence — 20 Dec 2026 today; occurrences generated later start empty, each copy with its own link.</small>
            </span>
          </div>
          <p class="dlg-hint"><b>Documents are shareable by link.</b> Anyone holding an item’s link can open it, so keep member personal data — names, phone numbers, member numbers — out of a PDF and out of a link.</p>`,
    cancel: 'Cancel',
    confirm: 'Save draft',
  });

const stopSharingDialog = () =>
  dialog({
    id: 'stop-sharing',
    title: "Stop sharing 'Watch the evening service'?",
    body: `          <p class="dialog-context">Live since 13 Dec 2026, 17:35 · link · occurrence-wide · revision r2.</p>
          <div class="occ-count"><b>Stopping sharing removes this item from member views immediately.</b> Its link stops working (<b>404</b>), and the item leaves USSD and the member’s list. The item and its history stay in the record — no bytes are deleted.</div>
          <div class="dlg-field">
            <label for="stop-reason">Reason (optional)</label>
            <textarea class="dlg-textarea" id="stop-reason" placeholder="The stream ended and the recording moved to the site."></textarea>
          </div>
          <div class="dlg-field">
            <label for="stop-until">Visible until (optional)</label>
            <input class="dlg-input" id="stop-until" placeholder="Leave blank to stop it now" aria-describedby="stop-until-hint" />
            <p class="dlg-hint" id="stop-until-hint">A date keeps it live until then and stops it after.</p>
          </div>`,
    cancel: 'Keep it live',
    confirm: 'Stop sharing',
  });

/* ---- the evening fixture --------------------------------------------------------------------- */

const EVENING = 'evt-2026-032';
const occHref = (event, iso) => `#/events/${event}/occurrences/${iso}`;

const EVENING_META = [
  ['Event number', 'EVT-2026-032'],
  ['Audience', 'Everyone · Active members of the register'],
  ['Ministry', '—'],
  ['Timezone', 'Africa/Accra'],
  ['Venue', '<span class="grid-badge">Auditorium</span> Main Auditorium'],
  ['Status', '<span class="grid-status">Active</span>'],
  ['Dates', '6 Dec 2026 – 20 Dec 2026'],
  ['Times', '17:30–19:30 · Africa/Accra'],
  ['Offerings', '1 offering'],
];

const EVENING_SUMMARY = [
  { label: 'Next occurrence', value: '20 Dec 2026', caption: 'From today, up to 90 days' },
  { label: 'Occurrences', value: '3', caption: 'in this window' },
  { label: 'Attendance', value: '81%', caption: '96 present · Roster 118 on 6 Dec 2026' },
  { label: 'Offerings', value: '1', caption: 'GHS 2,140.00 paid this window' },
];

const EVENING_NOTIFICATIONS = {
  head: '<span class="meta">active · plan r1</span>',
  body: `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge">In force</span><span>since <b>2 Dec 2026</b> · next send <b>19 Dec 2026, 09:00</b></span></div>
            <div class="notif-line"><span>Sunday announcement · <b>r8 frozen</b></span><span class="grid-badge plain">4 slots · 3 triggers</span></div>
            <p class="import-note">The event owns the plan; the template owns the words. The frozen revision carries the three trigger kinds beside its slots.</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>`,
};

const notCounted = () => headcountCell({ uncounted: 'Not counted', actions: [linkBtn('Record headcount'), linkBtn('Import')] });

const eveningHeadcount = () =>
  headcountCell({
    groups: [
      { name: 'Evening service', detail: 'Men 41 · Women 50', words: 'Evening service men 41 · women 50' },
      { name: 'Visitors', detail: 'Men 3 · Women 2', words: 'Visitor men 3 · Visitor women 2' },
    ],
  });

const EVENING_SUBS = [
  subRow({ name: 'Bible study', start: '18:00', end: '19:00' }),
  subRow({ name: 'Sermon', start: '19:00', end: '—', cancelled: true, reason: 'Cancelled: the preacher was delayed from the morning service.' }),
];

const EVENING_MEDIA = [
  { title: 'Watch the evening service', scope: 'Occurrence · link', kind: 'Link', status: 'Live', tone: '', fact: '13 Dec 17:35', posted: '13 Dec 2026, 17:35', visibleUntil: '—', revision: 'r2', verbs: ['Edit', 'Replace', 'Stop sharing'] },
  { title: 'Bible study notes — Week 3', scope: 'Bible study · PDF', kind: 'PDF', size: '96 KB', status: 'Live', tone: '', fact: '13 Dec 18:04', posted: '13 Dec 2026, 18:04', visibleUntil: '20 Dec 2026', revision: 'r1', verbs: ['Edit', 'Replace', 'Stop sharing'] },
  { title: 'Order of service', scope: 'Occurrence · PDF', kind: 'PDF', size: '214 KB', status: 'Draft', tone: 'held', fact: 'never posted', posted: '—', visibleUntil: '—', revision: 'r1', verbs: ['Post live', 'Edit', 'Replace'] },
  { title: "Last week's stream", scope: 'Occurrence · link', kind: 'Link', status: 'Ended', tone: 'cancelled', fact: 'ended 12 Dec', posted: '6 Dec 2026, 17:32', visibleUntil: '—', revision: 'r1', reason: 'Reason: stale link' },
];

const evening = ({ active = 'occurrences', counts = { occurrences: 3, sub: 2, media: 4, offerings: 1, recurrence: 1 }, banner = '', overlay = '', lift = false, cancelled = false, openMenu = null, subReadOnly = false } = {}) => {
  const rows = [
    occurrenceRow({
      date: '6 Dec 2026',
      href: occHref(EVENING, '2026-12-06'),
      pill: 'Held',
      marker: 'Opened · 17:31',
      capture: 'End of session · 6 Dec 19:47',
      headcount: eveningHeadcount(),
      present: 96,
      roster: 118,
      imported: 96,
      source: 'Import',
      menu: activeMenu({ opened: true }),
    }),
    occurrenceRow({
      date: '13 Dec 2026',
      href: occHref(EVENING, '2026-12-13'),
      pill: 'Scheduled',
      tone: 'held',
      capture: 'No capture yet',
      headcount: notCounted(),
      present: 0,
      roster: 118,
      imported: 0,
      source: 'None',
      menu: activeMenu({ today: true }),
    }),
    cancelled
      ? occurrenceRow({
          date: '20 Dec 2026',
          href: occHref(EVENING, '2026-12-20'),
          pill: 'Cancelled',
          tone: 'cancelled',
          marker: 'Opening cleared',
          capture: 'Cancelled · 18 Dec 2026, 15:04',
          headcount: notCounted(),
          present: 0,
          roster: 118,
          imported: 0,
          source: 'None',
          menu: readOnlyMenu(),
        })
      : occurrenceRow({
          date: '20 Dec 2026',
          href: occHref(EVENING, '2026-12-20'),
          pill: 'Scheduled',
          tone: 'held',
          marker: 'Opens · 17:30',
          capture: 'No capture yet',
          headcount: notCounted(),
          present: 0,
          roster: 118,
          imported: 0,
          source: 'None',
          menu: activeMenu({ future: true }),
        }),
  ];

  if (openMenu !== null) {
    const index = rows.findIndex((row) => row.includes(`aria-label="More actions for ${openMenu}"`));
    if (index === -1) throw new Error(`no occurrence row named ${openMenu}`);
    rows[index] = rows[index]
      .replace('<tr>', '<tr class="is-menu-open">')
      .replace('aria-expanded="false"', 'aria-expanded="true"')
      .replace(`aria-label="More actions for ${openMenu}" hidden>`, `aria-label="More actions for ${openMenu}">`);
  }

  const subs = EVENING_SUBS.map((row) => (subReadOnly ? row.replace(/<div class="row-actions">[\s\S]*?<\/div>/, '') : row));

  return page({
    crumb: 'Events / Sunday Evening Service',
    title: 'Sunday Evening Service',
    description: 'The evening gathering: worship, the word and the week’s notices.',
    meta: EVENING_META,
    window: { from: '6 Dec 2026', to: '20 Dec 2026', hint: 'UTC dates · today is 13 Dec 2026 · Africa/Accra' },
    controls: headControls({}),
    banner,
    active,
    counts,
    panes: [
      [
        'occurrences',
        occPane({
          rows,
          label: 'Event occurrences',
          note: cancelled
            ? '<b>Mark opened</b> and <b>Scheduled open</b> are gone: this occurrence is cancelled. The date opens the attendance rows, and the two panels stay as read-only entries.'
            : '<b>Mark opened</b> is offered on today’s occurrence only, <b>Scheduled open</b> takes a future instant you set, and the <b>Opened</b> marker is an officer’s append-only fact — live stays clock-derived and <b>End of session</b> is still the only close. Every row’s verbs are in its trailing menu; the date opens the attendance rows.',
        }),
      ],
      [
        'sub',
        subReadOnly
          ? subTable(subs, { readOnly: true, scope: 'Sun 20 Dec 2026', note: 'A cancelled occurrence is read-only: its sub-activities are kept as they were, and no start fires.' })
          : subTable(subs, { scope: 'Sun 13 Dec 2026', note: 'Each start fires <b>activity_start</b> on the tick, within 15 minutes of it. A cancelled row is kept, never deleted; no automatic notice tells members of a move or a cancellation.' }),
      ],
      [
        'media',
        mediaTable(EVENING_MEDIA, {
          readOnly: subReadOnly,
          scope: subReadOnly ? 'Sun 20 Dec 2026' : 'Sun 13 Dec 2026',
          note: subReadOnly
            ? '<b>Occurrence cancelled:</b> nothing here is surfaced or fired, and the rows stay exactly as they were — history is never rewritten and no bytes are deleted.'
            : 'A posted item fires <b>media_posted</b> once; editing or replacing it does not send again. <b>Stop sharing</b> removes it from member views at once — its link answers <b>404</b> — and the item and its history stay in the record.',
        }),
      ],
      [
        'recurrence',
        recurrencePane({
          versions: [['7 Jun 2026', 'Weekly on Sunday', 'No end date']],
          exceptions: [],
          note: 'One schedule version, no exception. An occurrence is cancelled from its own row, and the exception lands here.',
        }),
      ],
    ],
    summary: EVENING_SUMMARY,
    notifications: EVENING_NOTIFICATIONS,
    offerings: {
      meta: '1 attached',
      rows: [{ name: 'Evening offering', kind: 'Freewill', terms: 'v1', until: '20 Dec 2026', state: 'Active', detach: false }],
      empty: 'No offering is attached to this event yet.',
    },
    overlay,
    lift,
  });
};

/* ---- the draft and archived fixtures --------------------------------------------------------- */

const DRAFT_META_HEAD = [
  ['Event number', 'EVT-2026-032'],
  ['Audience', 'Everyone · Active members of the register'],
  ['Ministry', '—'],
  ['Timezone', 'Africa/Accra'],
  ['Venue', '<span class="grid-badge">Auditorium</span> Main Auditorium'],
  ['Status', '<span class="meta-value"><span class="grid-status draft">Draft</span></span>'],
  ['Dates', '6 Dec 2026 – 20 Dec 2026'],
  ['Times', '17:30–19:30 · Africa/Accra'],
];

const draftRows = () =>
  ['6 Dec 2026', '13 Dec 2026', '20 Dec 2026'].map((date, i) =>
    occurrenceRow({
      date,
      href: occHref(EVENING, ['2026-12-06', '2026-12-13', '2026-12-20'][i]),
      pill: 'Scheduled',
      tone: 'held',
      capture: 'No capture yet',
      headcount: notCounted(),
      present: 0,
      roster: 4,
      imported: 0,
      source: 'None',
      menu: draftMenu(),
    }),
  );

const DRAFT_CAPTION =
  '<b>Cancel</b> is unavailable on a draft: the event is not published, so nothing about its dates can be cancelled yet. <b>Sub-activities</b> and <b>Media</b> are open for preparation, and the date opens the attendance rows.';

const draftPage = ({ offerings, offeringsMeta, offeringCount, active = 'occurrences' }) =>
  page({
    crumb: 'Events / Sunday Evening Service',
    title: 'Sunday Evening Service',
    description: 'A second Sunday gathering for the whole church.',
    meta: [...DRAFT_META_HEAD, ['Offerings', offeringsMeta]],
    window: { from: '1 Dec 2026', to: '31 Dec 2026', hint: 'UTC dates · today owns the window · 90 days' },
    controls: headControls({ primary: HEAD_PRIMARY, items: [EDIT_ITEM, MENU_SEP, ARCHIVE_ITEM_DISABLED] }),
    active,
    counts: { occurrences: 3, sub: 0, media: 0, offerings: offeringCount === '0' ? 0 : 2, recurrence: 2 },
    panes: [
      ['occurrences', occPane({ rows: draftRows(), label: 'Event occurrences', note: DRAFT_CAPTION })],
      ['sub', emptyPane('No sub-activity yet', 'A draft takes preparation: add a sub-activity to one of its dates before it is published.')],
      ['media', emptyPane('No occurrence media yet', 'A draft takes preparation: add a link or a PDF to one of its dates before it is published.')],
      [
        'recurrence',
        recurrencePane({
          versions: [['6 Dec 2026', 'Weekly on Sunday', 'No end date']],
          exceptions: [['27 Dec 2026', 'cancelled', 'Cancelled', 'Venue flooded']],
          note: 'One schedule version and one exception. A cancelled date is not generated, so it leaves the occurrences list and stays here.',
        }),
      ],
    ],
    summary: [
      { label: 'Next occurrence', value: '6 Dec 2026', caption: 'From today, up to 90 days' },
      { label: 'Occurrences', value: '3', caption: 'in this window' },
      { label: 'Attendance', value: '—', caption: 'No held sessions in this window' },
      { label: 'Offerings', value: offeringCount, caption: 'attached to this event' },
    ],
    notifications: { head: CARD_HEAD_DRAFT, body: CARD_DRAFT },
    offerings,
  });

const DRAFT_OFFERINGS = {
  meta: '2 attached',
  rows: [
    { name: 'Sunday offering', kind: 'Tithe', terms: 'v2', until: '31 Dec 2026', state: 'Active', detach: true },
    { name: 'Building fund', kind: 'Building', terms: 'v1', until: '31 Oct 2026', state: 'Expired', detach: true },
  ],
  empty: 'No offering is attached to this event yet. Attach one before recording giving.',
};
const DRAFT_OFFERINGS_META = '<span>2 (<a href="#" class="offering-link">Sunday offering</a> · <a href="#" class="offering-link">Building fund</a>)</span>';

const ARCHIVED_META = [
  ['Event number', 'EVT-2026-009'],
  ['Audience', 'Presbyters · Members who are presbyters'],
  ['Ministry', '—'],
  ['Timezone', 'Africa/Accra'],
  ['Venue', '<span class="grid-badge">Auditorium</span> Upper Room'],
  ['Status', '<span class="meta-value"><span class="grid-status archived">Archived</span></span>'],
  ['Dates', '15 Sep 2026 – 15 Nov 2026'],
  ['Times', '18:30–20:00 · Africa/Accra'],
  ['Offerings', 'No offerings'],
];

const archived = () =>
  page({
    crumb: 'Events / Bible Study',
    title: 'Bible Study',
    description: 'Monthly study for the presbyterate, in the Upper Room.',
    meta: ARCHIVED_META,
    window: { from: '15 Sep 2026', to: '15 Nov 2026', hint: 'UTC dates · today owns the window · 90 days' },
    controls: `${REFRESH}
            ${BACK}
            <button class="btn"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>Import attendance</button>`,
    banner: `<div class="notice">
          <b>This event is archived</b>
          <p>It is read-only: occurrences, schedule versions and exceptions cannot be changed. Archiving is terminal by contract, so there is no Restore.</p>
        </div>

        `,
    active: 'occurrences',
    counts: { occurrences: 3, sub: 0, media: 0, offerings: null, recurrence: 2 },
    panes: [
      [
        'occurrences',
        occPane({
          label: 'Event occurrences',
          rows: [
            occurrenceRow({ date: '15 Sep 2026', href: occHref('evt-2026-009', '2026-09-15'), pill: 'Held', capture: 'End of session · 15 Sep 20:22', headcount: headcountCell({ groups: [{ name: 'Presbyters', detail: 'Elders 4 · Deaconess 2 · Deacons 2', words: 'Elders 4 · Deaconess 2 · Deacons 2' }] }), present: 5, roster: 8, imported: 5, source: 'Import', menu: readOnlyMenu() }),
            occurrenceRow({ date: '15 Oct 2026', href: occHref('evt-2026-009', '2026-10-15'), pill: 'Held', capture: 'End of session · 15 Oct 20:31', headcount: headcountCell({ groups: [{ name: 'Presbyters', detail: 'Elders 4 · Deaconess 2 · Deacons 2', words: 'Elders 4 · Deaconess 2 · Deacons 2' }] }), present: 6, roster: 8, imported: 6, source: 'Import', menu: readOnlyMenu() }),
            occurrenceRow({ date: '15 Nov 2026', href: occHref('evt-2026-009', '2026-11-15'), pill: 'Held', capture: 'End of session · 15 Nov 20:26', headcount: headcountCell({ groups: [{ name: 'Presbyters', detail: 'Elders 4 · Deaconess 2 · Deacons 2', words: 'Elders 4 · Deaconess 2 · Deacons 2' }] }), present: 4, roster: 8, imported: 4, source: 'Import', menu: readOnlyMenu() }),
          ],
          note: 'An archived event is read-only: the date opens the attendance rows and the menu carries the two panels as read-only entries.',
        }),
      ],
      ['sub', emptyPane('No sub-activity', 'Read-only: an archived event’s dates cannot gain a sub-activity.')],
      ['media', emptyPane('No occurrence media', 'Read-only: an archived event’s dates cannot gain media.')],
      [
        'recurrence',
        recurrencePane({
          versions: [['15 Jan 2026', 'Monthly on day 15', 'No end date']],
          exceptions: [['15 Aug 2026', 'cancelled', 'Cancelled', 'Presbyters retreat']],
          note: 'Read-only: one schedule version and one exception, exactly as they were archived.',
        }),
      ],
    ],
    summary: [
      { label: 'Next occurrence', value: '15 Dec 2026', caption: 'From today, up to 90 days' },
      { label: 'Occurrences', value: '3', caption: 'in this window' },
      { label: 'Attendance', value: '63%', caption: '4 present · Roster 8 on 15 Nov 2026' },
      { label: 'Offerings', value: '0', caption: 'No offerings attached' },
    ],
    notifications: { head: CARD_ARCHIVED, body: CARD_ARCHIVED_BODY },
    offerings: { meta: 'none attached', rows: [], empty: 'No offering was ever attached to this event.' },
  });

/* ---- the main fixture ------------------------------------------------------------------------ */

const MAIN_META = [
  ['Event number', 'EVT-2026-002'],
  ['Audience', 'Everyone · Active members of the register'],
  ['Ministry', '—'],
  ['Timezone', 'Africa/Accra'],
  ['Venue', '<span class="grid-badge">Auditorium</span> Main Auditorium'],
  ['Status', '<span class="grid-status">Active</span>'],
  ['Dates', '8 Nov 2026 – 29 Nov 2026'],
  ['Times', '08:00–11:30 · Africa/Accra'],
  ['Offerings', '2 offerings'],
];

const mainService = ({ overlay = '' } = {}) => {
  const rows = [
    occurrenceRow({ date: '8 Nov 2026', href: occHref('evt-2026-002', '2026-11-08'), pill: 'Held', marker: 'Opened · 08:04', capture: 'End of session · 8 Nov 11:05', headcount: headcountCell({ groups: [{ name: 'Adult service', detail: 'Men 66 · Women 68', words: 'Adult men 66 · Adult women 68' }, { name: 'Visitors', detail: 'Men 12 · Women 8 · Children 2', words: 'Visitor men 12 · Visitor women 8 · Visitor children 2' }] }), present: 3, roster: 4, imported: 3, source: 'Import', menu: activeMenu({ opened: true }) }),
    occurrenceRow({ date: '15 Nov 2026', href: occHref('evt-2026-002', '2026-11-15'), pill: 'Held', marker: 'Opened · 08:11', capture: 'End of session · 15 Nov 11:05', headcount: headcountCell({ groups: [{ name: 'Adult service', detail: 'Men 58 · Women 60', words: 'Adult men 58 · Adult women 60' }, { name: 'Visitors', detail: 'Men 12 · Women 8 · Children 2', words: 'Visitor men 12 · Visitor women 8 · Visitor children 2' }] }), present: 4, roster: 4, imported: 4, source: 'Import', menu: activeMenu({ opened: true }) }),
    occurrenceRow({ date: '22 Nov 2026', href: occHref('evt-2026-002', '2026-11-22'), pill: 'Held', marker: 'Opened · 08:06', capture: 'End of session · 22 Nov 11:12', headcount: headcountCell({ groups: [{ name: 'Adult service', detail: 'Men 58 · Women 62', words: 'Adult men 58 · Adult women 62' }, { name: 'Visitors', detail: 'Men 10 · Women 6 · Children 2', words: 'Visitor men 10 · Visitor women 6 · Visitor children 2' }, { name: 'Presbyters', detail: 'Elders 4 · Deaconess 2 · Deacons 2', words: 'Elders 4 · Deaconess 2 · Deacons 2' }] }), present: 3, roster: 4, imported: 3, source: 'Import', menu: activeMenu({ opened: true }) }),
    occurrenceRow({ date: '29 Nov 2026', href: occHref('evt-2026-002', '2026-11-29'), pill: 'Scheduled', tone: 'held', capture: 'No capture yet', headcount: notCounted(), present: 0, roster: 4, imported: 0, source: 'None', menu: activeMenu({ future: true }) }),
  ];
  return page({
    crumb: 'Events / Sunday Main English Service',
    title: 'Sunday Main English Service',
    description: 'Our main Sunday gathering: worship and the word, with communion on the first Sunday of the month.',
    meta: MAIN_META,
    window: { from: '8 Nov 2026', to: '29 Nov 2026', hint: 'UTC dates · today owns the window · 90 days' },
    controls: headControls({}),
    active: 'occurrences',
    counts: { occurrences: 4, sub: 0, media: 0, offerings: 2, recurrence: 5 },
    panes: [
      [
        'occurrences',
        occPane({
          rows,
          label: 'Event occurrences',
          note: '<b>Mark opened</b> is offered on today’s occurrence only, and every ended date carries the officer’s <b>Opened</b> marker beside its state. Every row’s verbs are in its trailing menu; the date opens the attendance rows.',
        }),
      ],
      ['sub', emptyPane('No sub-activity yet', 'Sub-activities belong to one occurrence. Open a row’s menu on a date to add one.')],
      ['media', emptyPane('No occurrence media yet', 'Media belongs to one occurrence. Open a row’s menu on a date to add a link or a PDF.')],
      [
        'recurrence',
        recurrencePane({
          versions: [['7 Jun 2026', 'Weekly on Sunday', 'No end date'], ['7 Jan 2024', 'Weekly on Sunday', 'No end date']],
          exceptions: [
            ['24 Dec 2026', 'held', 'Extra', 'Christmas Eve service'],
            ['31 Oct 2026', 'cancelled', 'Cancelled', 'All Saints Vigil'],
            ['6 Sep 2026', 'cancelled', 'Cancelled', 'Founders’ Day'],
          ],
          note: 'Two schedule versions and three exceptions. A cancelled date is not generated, so it leaves the occurrences list and stays here.',
        }),
      ],
    ],
    summary: [
      { label: 'Next occurrence', value: '29 Nov 2026', caption: 'From today, up to 90 days' },
      { label: 'Occurrences', value: '4', caption: 'in this window' },
      { label: 'Attendance', value: '83%', caption: '3 present · Roster 4 on 22 Nov 2026' },
      { label: 'Offerings', value: '2', caption: 'GHS 5,600.00 paid this window' },
    ],
    notifications: {
      head: '<span class="meta">active · plan r4</span>',
      body: `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge">In force</span><span>since <b>18 Nov 2026</b> · next send <b>5 Dec 2026, 09:00</b></span></div>
            <div class="notif-line"><span>Sunday announcement · <b>r7 frozen</b></span><span class="grid-badge plain">SMS off</span></div>
            <p class="import-note">The event owns the plan; the template owns the words. Changing the plan makes a new revision, and this card names the one in force.</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>`,
    },
    offerings: {
      meta: '2 attached',
      rows: [
        { name: 'Sunday offering', kind: 'Tithe', terms: 'v3', until: '31 Dec 2026', state: 'Active', detach: false },
        { name: 'Building fund', kind: 'Building', terms: 'v1', until: '31 Dec 2026', state: 'Active', detach: false },
      ],
      empty: 'No offering is attached to this event yet.',
    },
    overlay,
  });
};

/* ---- 22, the period event -------------------------------------------------------------------- */

const periodRow = ({ date, iso, menu }) => `                <tr>
                  <td>${dateCell(date, occHref('evt-2026-042', iso))}</td>
                  <td>09:00</td>
                  <td>12</td>
                  <td>—</td>
                  <td><div class="counts-cell"><span class="grid-status held">Scheduled</span><span class="when-sub">Not started</span></div></td>
                  <td>${menuCell({ date, items: menu })}</td>
                </tr>`;

const periodPage = () =>
  page({
    crumb: 'Events / Miracle Sunday',
    title: 'Miracle Sunday choir ministration',
    badges: '<span class="grid-status">Active</span><span class="grid-badge">Auditorium</span>',
    provenance: 'Communion Week · Sundays · monthly',
    description: 'The choir’s monthly ministration, at every Communion Sunday in the window.',
    meta: [
      ['Event number', 'EVT-2026-042'],
      ['Audience', 'Choir · members of the choir'],
      ['Ministry', '—'],
      ['Timezone', 'Africa/Accra'],
      ['Venue', '<span class="grid-badge">Auditorium</span> Main Auditorium'],
      ['Status', '<span class="grid-status">Active</span>'],
      ['Dates', '6 Dec 2026 – 7 Feb 2027'],
      ['Times', '09:00–11:00 · Africa/Accra'],
      ['Offerings', 'No offerings'],
    ],
    window: { from: '6 Dec 2026', to: '7 Feb 2027', hint: 'UTC dates · the rule’s 90-day window' },
    controls: headControls({}),
    active: 'occurrences',
    counts: { occurrences: 3, sub: 0, media: 0, offerings: 0, recurrence: 1 },
    panes: [
      [
        'occurrences',
        `            <div class="table-scroll">
              <table class="grid-table" aria-label="Event dates and attendance">
                <colgroup><col style="width: 22%" /><col style="width: 12%" /><col style="width: 12%" /><col style="width: 14%" /><col style="width: 22%" /><col style="width: 18%" /></colgroup>
                <thead><tr><th>Date</th><th>Start</th><th>Expected</th><th>Attendance</th><th>Status</th><th><span class="sr-only">Action</span></th></tr></thead>
                <tbody>
${periodRow({ date: 'Sun 6 Dec 2026', iso: '2026-12-06', menu: activeMenu({}) })}
${periodRow({ date: 'Sun 3 Jan 2027', iso: '2027-01-03', menu: activeMenu({ future: true }) })}
${periodRow({ date: 'Sun 7 Feb 2027', iso: '2027-02-07', menu: activeMenu({ future: true }) })}
                </tbody>
              </table>
            </div>
            <p class="occ-note">Each date is one occurrence the period rule generated. Attendance is imported against the date; Expected is the audience the event rosters at it. The past, unopened 6 Dec row carries no opening verb.</p>`,
      ],
      ['sub', emptyPane('No sub-activity yet', 'Sub-activities belong to one occurrence.')],
      ['media', emptyPane('No occurrence media yet', 'Media belongs to one occurrence.')],
      [
        'recurrence',
        recurrencePane({
          period: true,
          body: `            <div class="table-scroll">
              <table class="grid-table" aria-label="Period rule">
                <thead><tr><th>Period</th><th>Frequency</th><th>Day inside the period</th></tr></thead>
                <tbody><tr><td>Communion Week</td><td>Monthly</td><td>Sunday (‘Miracle Sunday’)</td></tr></tbody>
              </table>
            </div>`,
          note: '3 cycles in this window — December 2026, January and February 2027 — the first cycle’s week 30 Nov 2026 – 6 Dec 2026. Rule changes apply until a date has started; a generated date is an ordinary occurrence.',
        }),
      ],
    ],
    summary: [
      { label: 'Dates', value: '3', caption: '6 Dec 2026 – 7 Feb 2027' },
      { label: 'Expected', value: '12', caption: 'Choir, at every date' },
      { label: 'Attendance', value: '—', caption: 'No date has started' },
      { label: 'Offerings', value: '0', caption: 'None attached' },
    ],
    notifications: { head: CARD_NONE, body: CARD_NONE_BODY },
    offerings: { meta: 'none attached', rows: [], empty: 'No offering is attached to this event yet.' },
  });

/* ---- the state table ------------------------------------------------------------------------- */

const states = [
  { state: '02-event-detail', title: 'event detail', main: mainService() },
  { state: '27-cancel-occurrence', title: 'event detail, cancel an occurrence', main: mainService({ overlay: overlayOf('27-cancel-occurrence.html') }) },
  { state: '13-event-detail-draft', title: 'event detail, draft', main: draftPage({ offerings: DRAFT_OFFERINGS, offeringsMeta: DRAFT_OFFERINGS_META, offeringCount: '2' }) },
  { state: '13b-event-detail-offerings-empty', title: 'event detail, offerings tab empty', main: draftPage({ active: 'offerings', offerings: { meta: 'none attached', rows: [], empty: 'Attach one before recording giving: the offering is the event’s, counted on the date it is given.' }, offeringsMeta: 'None', offeringCount: '0' }) },
  { state: '13c-attach-offering-picker', title: 'event detail, attach an offering', main: draftPage({ active: 'offerings', offerings: DRAFT_OFFERINGS, offeringsMeta: DRAFT_OFFERINGS_META, offeringCount: '2' }) },
  { state: '14-event-detail-archived', title: 'event detail, archived', main: archived() },
  { state: '22-event-detail-period', title: 'event detail, a period event', main: periodPage() },
  { state: '38-occurrence-surfaces', title: 'event detail, occurrence actions', main: evening() },
  { state: '39-mark-opened', title: 'event detail, mark opened - the reach', main: evening({ overlay: overlayOf('39-mark-opened.html') }) },
  { state: '40-mark-opened-acknowledgement', title: 'event detail, mark opened - type the count', main: evening({ overlay: overlayOf('40-mark-opened-acknowledgement.html') }) },
  { state: '41-mark-opened-no-notice', title: 'event detail, record an opening - no notice', main: evening({ overlay: recordOpeningDialog() }) },
  { state: '42-scheduled-open', title: 'event detail, scheduled opening', main: evening({ overlay: overlayOf('42-scheduled-open.html') }) },
  { state: '43-void-opening', title: 'event detail, void the opening', main: evening({ overlay: overlayOf('43-void-opening.html') }) },
  { state: '44-sub-activities', title: 'event detail, sub-activities tab', main: evening({ active: 'sub' }) },
  { state: '45-sub-activity-dialog', title: 'event detail, add a sub-activity', main: evening({ active: 'sub', overlay: overlayOf('45-sub-activity-dialog.html') }) },
  { state: '46-sub-activity-cancel', title: 'event detail, cancel a sub-activity', main: evening({ active: 'sub', overlay: overlayOf('46-sub-activity-cancel.html') }) },
  { state: '47-occurrence-media', title: 'event detail, media tab', main: evening({ active: 'media' }) },
  { state: '48-media-add', title: 'event detail, add occurrence media', main: evening({ active: 'media', overlay: addMediaDialog() }) },
  {
    state: '49-media-post',
    title: 'event detail, post media live',
    main: evening({
      active: 'media',
      overlay: overlayOf('49-media-post.html', [
        ["Post 'Order of service'?", "Post live 'Order of service'?"],
        ['>Post</button>', '>Post live</button>'],
        ['Posting sets the item visible and fires <b>media_posted once</b>.', 'Posting live sets the item visible and fires <b>media_posted</b> once.'],
      ]),
    }),
  },
  {
    state: '50-media-post-no-notice',
    title: 'event detail, post live - no trigger notice',
    main: evening({
      active: 'media',
      overlay: overlayOf('50-media-post-no-notice.html', [
        ["Post 'Order of service'?", "Post live 'Order of service'?"],
        ['>Post</button>', '>Post live</button>'],
        ['Posting sets the item visible and fires <b>media_posted once</b>.', 'Posting live sets the item visible and fires <b>media_posted</b> once.'],
      ]),
    }),
  },
  { state: '51-media-withdraw', title: 'event detail, stop sharing media', main: evening({ active: 'media', overlay: stopSharingDialog() }) },
  {
    state: '52-occurrence-readonly',
    title: 'event detail, a cancelled occurrence is read-only',
    main: evening({
      cancelled: true,
      subReadOnly: true,
      banner: `<div class="notice">
          <b>This occurrence is cancelled, so its sub-activities and media are read-only</b>
          <p>Cancelled on 18 Dec 2026 by Ama Mensah. The pending opening and activity-start triggers were stopped when it was cancelled; nothing here is deleted, and nothing is surfaced to members. An archived event reads the same way.</p>
        </div>

        `,
    }),
  },
  { state: '53-occurrence-row-menu', title: 'event detail, an occurrence row menu open', main: evening({ openMenu: '13 Dec 2026', lift: true }) },
];

/* 13c carries the attach-offering picker over the draft. */
{
  const entry = states.find((s) => s.state === '13c-attach-offering-picker');
  entry.main = `${entry.main}${overlayOf('13c-attach-offering-picker.html')}`;
}

const only = process.argv.slice(2);
const selected = only.length === 0 ? states : states.filter(({ state }) => only.some((p) => state.startsWith(p)));
if (selected.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}
for (const { state, title, main } of selected) {
  writeFileSync(join(here, `${state}.html`), document({ state: 'event-detail', title, main }));
  console.log(`wrote ${state}.html`);
}
