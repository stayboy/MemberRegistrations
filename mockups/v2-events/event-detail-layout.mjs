/*
 * The event detail's shell-free layout, drawn once for every state in the set (owner, 2026-12-24).
 *
 * One page shape everywhere:
 *
 *   head        crumb, title with its status badge, the provenance line where there is one, and the
 *               **description** inline under the title - no separate full-width description row at the
 *               foot of the identity card (owner item 38/2)
 *   toolbar     the window's From/To
 *   identity    the meta card: event number, audience, ministry, timezone, venue, status, dates, times,
 *               offerings
 *   body        `.panels.wide-left` - the **main column** carrying the tab strip and its pane, and the
 *               **320 px right rail** carrying the four summary cards, the Notifications card and the
 *               Offerings card
 *
 * The tab strip is the notifications template editor's (`panel-tabs`/`panel-tab`, copied rule for rule):
 * **Occurrences** (default) · **Sub-activities** · **Media** · **Recurrence**. Recurrence stops being a
 * panel beside the occurrences and becomes the tab that holds the schedule versions, the exceptions or -
 * for a period event - the period rule.
 *
 * The occurrence row is the settled one (owner 2026-12-24): the date is the row's navigation, every
 * generic verb sits in the trailing menu, and the **headcount reads as one compact line per group**
 * ("Visitors 12/8/2") with an info glyph carrying the words and one `Correct` link into the correction
 * dialog - no stacked lanes, so the row keeps its height.
 */

export const DETAIL_CSS = `
      /* ---- the two-column body (the set's .panels.wide-left idiom) ---- */
      /* ed-grid, not detail-grid: mock.css already owns a detail-grid that restyles every bold run
         inside it, and a wrapper named after it silently uppercases the page. */
      .ed-grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
      .detail-main { min-width: 0; display: flex; flex-direction: column; gap: 16px; }
      .detail-rail { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      /* The rail: a dashboard of four KPI tiles, two a row, then the Notifications and Offerings cards. */
      /* The grid's window filter: presets, then the two fields the API reads, then the hint. */
      .grid-filter { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 9px 13px; border-bottom: 1px solid var(--hair); }
      .gf-label { font-size: 11px; color: var(--muted); }
      .gf-seg { display: inline-flex; align-items: center; gap: 4px; }
      .gf-seg .chip { height: 26px; padding: 0 10px; font-size: 11.5px; border: 1px solid var(--control-line); background: var(--surface); color: var(--ink-2); }
      .gf-seg .chip.active { background: var(--field); border-color: var(--control-line); color: var(--ink); font-weight: 600; }
      .gf-field { display: inline-flex; align-items: center; gap: 6px; }
      .gf-hint { margin-left: auto; font-size: 11px; color: var(--muted); }
      /* Status pills (owner, 2026-12-24): shrink-to-fit, never stretched across the cell, text
         centred, semibold, with a 1 px border in the status colour. Row heights do not change. */
      .grid-status {
        display: inline-flex;
        width: fit-content;
        max-width: 8.5rem;
        height: 18px;
        padding: 0 8px;
        align-items: center;
        justify-content: center;
        text-align: center;
        vertical-align: middle;
        border: 1px solid currentColor;
        font-weight: 600;
      }
      /* Inside a grid every status pill takes one width - the cap, or the cell when it is narrower - so
         Held, Scheduled and Cancelled are exactly equal (owner, 2026-12-24). A lone header badge keeps
         fit-to-text. */
      .grid-table .grid-status { width: 8.5rem; max-width: 100%; white-space: nowrap; }
      /* The event's own state, on the same pill. */
      .grid-status.draft { background: var(--brand-soft); color: var(--brand); }
      .grid-status.archived { background: var(--field); color: var(--ink-2); border-color: var(--control-line); }
      .ed-rail-head { margin: 0 0 8px; font-size: 11px; line-height: 14px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
      .ed-dash { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      /* The tile set for a 150 px column: the set's KPI hierarchy (label, value, caption) at the sizes
         two-up can hold, every line inside its own box and every tile the same height. */
      .ed-dash .kpi { height: 98px; min-width: 0; overflow: hidden; display: flex; flex-direction: column; gap: 1px; padding: 9px 11px; }
      .ed-dash .kpi-label { font-size: 11.5px; line-height: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ed-dash .kpi-value { margin-top: auto; font-size: 16px; line-height: 21px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ed-dash .kpi-value.attention { color: #c43501; }
      .ed-dash .kpi-caption { font-size: 10.5px; line-height: 14px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      /* The identity's description, moved up beside the title (owner item 38/2). */
      .mock-desc { margin: 6px 0 0; max-width: 760px; font-size: 13px; line-height: 19px; color: var(--ink-2); }
      /* ---- the tab strip: the template editor's tabs, rule for rule ---- */
      .panel-tabs { display: flex; align-items: stretch; gap: 2px; margin: 0 0 10px; border-bottom: 1px solid var(--line); }
      .panel-tab { position: relative; display: inline-flex; align-items: baseline; gap: 7px; padding: 5px 10px 9px; border: 0; border-radius: 4px 4px 0 0; background: none; font: inherit; font-size: 13px; line-height: 18px; color: var(--muted); cursor: pointer; }
      .panel-tab:hover { background: var(--field); }
      .panel-tab .n { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
      .panel-tab.on { color: var(--ink); font-weight: 600; }
      .panel-tab.on .n { color: var(--ink-2); font-weight: 400; }
      .panel-tab.on::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px; background: var(--brand); }
      .panel-pane[hidden] { display: none; }
      /* ---- the compact headcount cell (owner item 53) ---- */
      /* No header may spill into its neighbour at this width. */
      /* A header breaks at its words rather than spilling or ellipsising. */
      .grid-table th { white-space: normal; line-height: 15px; }
      .occ-hc-block { display: block; }
      .occ-hc-line { display: flex; align-items: center; gap: 5px; flex-wrap: nowrap; white-space: nowrap; font-size: 11.5px; line-height: 16px; color: var(--ink-2); }
      .occ-hc-line .dash { color: var(--muted); }
      .occ-hc { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
      .occ-hc b { font-weight: 600; color: var(--ink); }
      .occ-hc .split { color: var(--muted); font-variant-numeric: tabular-nums; }
      .occ-hc .dot { color: var(--muted); }
      .occ-i { width: 14px; height: 14px; display: inline-grid; place-items: center; border: 1px solid var(--control-line); border-radius: 50%; background: var(--surface); color: var(--muted); font-size: 9px; line-height: 1; cursor: help; }
      .occ-link { background: none; border: 0; padding: 0; font: inherit; font-size: 12px; color: var(--brand); cursor: pointer; }
      .occ-hc-line .occ-link { padding: 0; }
      .occ-uncounted { font-size: 12px; color: var(--muted); }
      /* An empty pane says what would be there rather than drawing an empty table. */
      .pane-empty { padding: 18px 14px; text-align: center; }
      .pane-empty p { margin: 0; font-size: 12.5px; color: var(--muted); }
      .pane-empty p + p { margin-top: 3px; }
      /* ---- the rail's compact offerings list ---- */
      .rail-off { display: flex; flex-direction: column; }
      .rail-off-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .rail-off-row:first-child { border-top: 0; padding-top: 0; }
      .rail-off-row .nm { font-weight: 600; color: var(--ink); }
      .rail-off-row .mt { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; line-height: 15px; }
      .rail-off-row .act { align-self: center; }
`;

/* The status badge a title row carries, and the tone map the set already uses. */
const badge = (text, tone = '') =>
  `<span class="${tone === 'plain' ? 'grid-badge plain' : tone === 'status' ? 'grid-status' : 'grid-badge'}${
    tone === 'cancelled' ? ' cancelled' : tone === 'held' ? ' held' : ''
  }">${text}</span>`;

export const identity = ({ meta, description }) => `        <section class="meta-card" aria-label="Event details">
          <div class="meta-rows">
${meta.map(([label, value]) => `            <div class="meta-row"><span class="meta-label">${label}</span><span class="meta-value">${value}</span></div>`).join('\n')}
          </div>
        </section>`;

export const pageHead = ({ crumb, title, badges = '', provenance = '', description, controls }) => `        <div class="mock-head">
          <div class="mock-head-main">
            <div class="crumb">${crumb}</div>
            ${badges === '' ? `<h1 class="mock-title">${title}</h1>` : `<div class="mock-title-row"><h1 class="mock-title">${title}</h1>${badges}</div>`}
            ${provenance === '' ? '' : `<p class="mock-provenance">${provenance}</p>`}
            <p class="mock-desc">${description}</p>
          </div>
          <div class="head-controls">
            ${controls}
          </div>
        </div>`;

/*
 * The window filter, drawn directly above the occurrences grid (owner, 2026-12-24): three preset
 * toggles - Next 30 · Next 60 · Next 90, one selected - beside the editable From/To fields the API
 * actually reads, with the UTC/today hint carried compactly in the bar. Next 90 is drawn selected
 * because the default window is 90 days; what a preset sets From/To to is an open question recorded in
 * the return, not settled here.
 */
export const gridFilter = ({ from, to, hint, preset = 90 }) => `            <div class="grid-filter" role="group" aria-label="Occurrence window">
              <div class="gf-seg" role="group" aria-label="Preset window">
${[30, 60, 90]
  .map(
    (days) =>
      `                <button class="chip${days === preset ? ' active' : ''}" aria-pressed="${days === preset}">Next ${days}</button>`,
  )
  .join('\n')}
              </div>
              <span class="gf-field"><span class="gf-label">From</span><span class="read-field">${from}</span></span>
              <span class="gf-field"><span class="gf-label">To</span><span class="read-field">${to}</span></span>
              <span class="gf-hint">${hint}</span>
            </div>`;

/** The tab strip. `counts` are the pane's own counts, so a tab can never disagree with its rows. */
export const tabStrip = (active, counts) => {
  /* Occurrences · Sub-activities · Media · Offerings · Recurrence (owner, 2026-12-24). A tab whose
     count is null is not drawn at all - an archived event carries no offerings list. */
  const tabs = [
    ['occurrences', 'Occurrences', counts.occurrences],
    ['sub', 'Sub-activities', counts.sub],
    ['media', 'Media', counts.media],
    ['offerings', 'Offerings', counts.offerings === undefined ? null : counts.offerings],
    ['recurrence', 'Recurrence', counts.recurrence],
  ].filter(([, , n]) => n !== null);
  return `          <div class="panel-tabs" role="tablist" aria-label="Event detail">
${tabs
  .map(
    ([key, label, n]) =>
      `            <button class="panel-tab${key === active ? ' on' : ''}" role="tab" id="tab-${key}" aria-controls="pane-${key}" aria-selected="${key === active}">${label}<span class="n">${n}</span></button>`,
  )
  .join('\n')}
          </div>`;
};

export const pane = (key, active, body) =>
  `          <div class="panel-pane" id="pane-${key}" role="tabpanel" aria-labelledby="tab-${key}"${key === active ? '' : ' hidden'}>
${body}
          </div>`;

/* ---- the summary rail ------------------------------------------------------------------------- */

/* The rail's dashboard: the four summary stats as the set's own KPI tiles, two a row, under one
   heading (owner, 2026-12-24 #3 - the plain-row and the main-column treatments are both cancelled). */
export const summaryRail = (cards) => `          <section class="ed-rail-dash" aria-label="Event summary">
            <div class="ed-dash">
${cards
  .map(
    ({ label, value, caption, attention = false }) =>
      `              <div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value${attention ? ' attention' : ''}">${value}</div><div class="kpi-caption">${caption}</div></div>`,
  )
  .join('\n')}
            </div>
          </section>`;

/** The Notifications card. `head` and `body` are the state's own - 28-32 swap them. */
export const notificationsCard = ({ head, body }) => `        <section class="panel" aria-label="Notifications">
          <div class="panel-head">
            <h2>Notifications</h2>
            ${head}
          </div>
${body}
        </section>`;

/**
 * The Offerings pane (owner, 2026-12-24): the event's attached offerings in full, on the main page
 * beside the other tabs rather than in the rail. `rows` carries the six facts each offering has;
 * `empty` is the pane's guidance when nothing is attached.
 */
export const offeringsPane = ({ meta, rows, empty, attach = true }) => `            <div class="occ-scope">
              <span><b>Attached offerings</b> · counted on the date they are given</span>
              <span class="who">${meta}</span>
              ${attach ? '<button class="btn panel-verb">Attach offering</button>' : ''}
            </div>
${
  rows.length === 0
    ? `            <div class="pane-empty"><p><b>No offering is attached to this event yet.</b></p><p>${empty}</p></div>`
    : `            <div class="table-scroll">
              <table class="grid-table" aria-label="Offerings attached to this event">
                <colgroup><col style="width: 28%" /><col style="width: 12%" /><col style="width: 12%" /><col style="width: 16%" /><col style="width: 14%" /><col style="width: 18%" /></colgroup>
                <thead><tr><th>Offering</th><th>Kind</th><th>Terms</th><th>Available until</th><th>State</th><th><span class="sr-only">Action</span></th></tr></thead>
                <tbody>
${rows
  .map(
    (row) => `                  <tr>
                    <td><span class="grid-name">${row.name}</span></td>
                    <td>${row.kind}</td>
                    <td>${row.terms}</td>
                    <td>${row.until}</td>
                    <td><span class="grid-status${row.state === 'Expired' ? ' cancelled' : row.state === 'Pending pledge' ? ' held' : ''}">${row.state}</span></td>
                    <td><div class="row-actions"><button class="link-btn">View terms</button>${row.detach ? '<button class="link-btn">Detach</button>' : ''}</div></td>
                  </tr>`,
  )
  .join('\n')}
                </tbody>
              </table>
            </div>`
}`;

/* The notifications bodies the publish door's states swap in and out - kept byte-identical so
   `build-publish-states.mjs` keeps its anchors. */
export const CARD_HEAD_DRAFT = '<span class="meta">read-only · nothing in force</span>';
export const CARD_DRAFT = `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge">Not notified yet</span><span class="muted-12">because this event is a <b>draft</b></span></div>
            <div class="notif-line"><span class="muted-12">Matches <b>«Sunday announcement» - ready to open</b></span></div>
            <p class="import-note">Publishing opens the plan: <b>Publish</b> makes the revision in force against this event's occurrences, and its announce sends at that instant - the reminder and start then follow their offsets. Nobody is told before that act. Authoring lives on the template, so this card carries one control - <b>Open plan</b>.</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>`;

export const CARD_LIVE_RAIL = ({ plan, since, next, template, revision, badge = '' }) => `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge">In force</span><span>since <b>${since}</b> · next send <b>${next}</b></span></div>
            <div class="notif-line"><span>${template} · <b>${revision}</b></span>${badge}</div>
            <p class="import-note">The event owns the plan; the template owns the words. ${plan}</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>`;

export const CARD_NONE = '<span class="meta">active · no plan</span>';
export const CARD_NONE_BODY = `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge plain">No plan</span><span>nothing in force · no revision frozen</span></div>
            <div class="notif-line"><span class="muted-12">Matches <b>Sunday announcement · ready to open</b></span></div>
            <p class="import-note">The event is active with no plan opened. An occurrence fact is still recorded; a trigger notice sends only once a plan is in force, and a later plan never sends an earlier moment.</p>
          </div>
          <div class="panel-foot"><button class="link-btn">Open plan</button></div>`;

export const CARD_ARCHIVED = '<span class="meta">archived · nothing in force</span>';
export const CARD_ARCHIVED_BODY = `          <div class="notif-body">
            <div class="notif-line"><span class="grid-badge plain">Read-only</span><span class="muted-12">an archived event opens no plan</span></div>
            <p class="import-note">Archiving is terminal by contract: no revision can be put in force, no occurrence can be opened and no trigger can fire. The sent history stays where it is.</p>
          </div>`;

export { badge };
