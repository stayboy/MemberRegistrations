/*
 * The publish door's five states over the draft event detail (round publish-opening-ui, 2026-12-16).
 *
 * The door is the detail's own Publish (AC-62): an immediate `PATCH` carrying `status: active`, and
 * a dialog only on refusal (grill Q3). These states are therefore the **same page** as
 * `13-event-detail-draft.html` with one delta each - never a second drawing of the detail - so this
 * builder reads 13 and writes the five, asserting every anchor it rewrites:
 *
 *   28-publish-pick-dialog   `422 template_ambiguous` - the offerable matches, no default selection
 *   29-publish-acknowledgement  `422 acknowledgement_required` - the server's own sentence, typed
 *   30-publish-held          active, `openedPlan: null` - the held warning and a Held card
 *   31-publish-opened        active with the `openedPlan` facts banner and a Covered card
 *   32-publish-refused       `422 no_matching_template` - the refusal banner and its repair pointer
 *
 * Fixture, one story across the five (Sunday Evening Service, EVT-2026-032, 6-20 Dec 2026, 17:30-19:30,
 * Auditorium, Everyone):
 *   audience    150 active members; email 97, WhatsApp 54, SMS 128 resolve, inbox 128 - the event's
 *               own audience, so every slot reaches the same 128 (FR-86)
 *   instances   7 = 1 announce (revision-anchored, fires at the revise instant) + 3 reminders and 3
 *               starts over the 6, 13 and 20 Dec occurrences
 *   threshold   the church's `sms_confirm_threshold` is 100 here, so the 128 SMS reach refuses
 *               `acknowledgement_required`; the API's sentence names both numbers
 *   matches     two ready templates select this event - Sunday announcement r8 (the fixture row the
 *               templates landing draws) and Evening welcome r3 (a second match invented for this
 *               sitting, as 44c invented Carols invitation r2) - so the pick is the honest door
 *   moment      2 Dec 2026, the family's; the plan opens at r1, next send 5 Dec 09:00 (the reminder
 *               for the 6 Dec occurrence)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { activeMenu } from './occ-row.mjs';
import { menuCell } from './occ-row.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '13-event-detail-draft.html'), 'utf8');

const must = (haystack, needle, what) => {
  if (!haystack.includes(needle)) throw new Error(`anchor missing: ${what}`);
  return haystack;
};

/* One replacement, asserted: a state is the draft detail with exactly these edits. */
const replace = (html, from, to, what) => {
  must(html, from, what);
  return html.replace(from, to);
};

const HEAD_PRIMARY = `            <button class="btn primary">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.9" /><path d="m5.5 8.2 1.7 1.7 3.3-3.5" /></svg>
              Publish
            </button>
`;

const ARCHIVE_DISABLED = '<button class="menu-item" role="menuitem" disabled>';
const STATUS_DRAFT = '<span class="meta-value"><span class="grid-badge">Draft</span></span>';
const STATUS_ACTIVE = '<span class="meta-value"><span class="grid-status">Active</span></span>';

const CARD_DRAFT = `              <div class="notif-body">
                <div class="notif-line"><span class="grid-badge">Not notified yet</span><span class="muted-12">because this event is a <b>draft</b></span></div>
                <div class="notif-line"><span class="muted-12">Matches <b>«Sunday announcement» - ready to open</b></span></div>
                <p class="import-note">Publishing opens the plan: <b>Publish</b> makes the revision in force against this event's occurrences, and its announce sends at that instant - the reminder and start then follow their offsets. Nobody is told before that act. Authoring lives on the template, so this card carries one control - <b>Open plan</b>.</p>
              </div>`;

const CARD_HELD = `              <div class="notif-body">
                <div class="notif-line"><span class="grid-badge warn">Held</span><span class="muted-12">because the cadence is too coarse for a starts slot</span></div>
                <div class="notif-line"><span class="muted-12">No plan revision is in force, and nothing has been sent.</span></div>
                <p class="import-note">Publishing opened nothing: a <b>starts</b> slot cannot be resolved while the church's send cadence batches daily. Fix the template's schedule or the church's send window, then <b>Revise</b> from the plan. Authoring lives on the template, so this card carries one control - <b>Open plan</b>.</p>
              </div>`;

const CARD_COVERED = `              <div class="notif-body">
                <div class="notif-line"><span class="grid-badge">Covered</span><span>in force since <b>2 Dec 2026, 10:05</b> · next send <b>5 Dec 2026, 09:00</b></span></div>
                <div class="notif-line"><span>Sunday announcement · <b>r8 frozen</b></span><span class="grid-badge plain">plan r1</span></div>
                <p class="import-note">The event owns the plan; the template owns the words. Publishing opened it, and the announce went at that instant; the reminder and start follow their offsets. This card names the revision in force and carries one control - <b>Open plan</b>.</p>
              </div>`;

const CARD_HEAD_DRAFT = '<span class="meta">read-only · nothing in force</span>';
const CARD_HEAD_HELD = '<span class="meta">active · no plan opened</span>';
const CARD_HEAD_COVERED = '<span class="meta">active · plan r1</span>';

const BANNER_ANCHOR = '        <div class="detail-toolbar" role="group" aria-label="Event window">';

const css = `
      /* The publish door's dialogs, on the shell's own dialog skin (the one 27 draws). */
      .dialog-scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); z-index: 40; }
      .dialog { position: fixed; z-index: 41; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 520px; max-width: calc(100vw - 32px); background: var(--surface); border-radius: 8px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25); padding: 20px 24px 16px; }
      .dialog h2 { margin: 0 0 6px; font-size: 20px; line-height: 26px; font-weight: 600; }
      .dialog .sub { margin: 0 0 12px; font-size: 12.5px; color: var(--muted); }
      .dialog label { display: block; margin: 10px 0 4px; font-size: 12.5px; font-weight: 600; }
      .dialog .hint { margin: 4px 0 0; font-size: 11.5px; line-height: 16px; color: var(--muted); }
      .dialog .count { margin: 12px 0 0; padding: 9px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; line-height: 18px; color: var(--ink-2); }
      .dialog .count b { font-weight: 600; color: var(--ink); }
      .dialog .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
      /* The publish door's banners (AC-56): the Fluent MessageBar's tones over the detail. */
      .msgbar { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 6px; font-size: 12.5px; line-height: 18px; }
      .msgbar .mb-icon { display: grid; place-items: center; width: 16px; height: 18px; flex: none; }
      .msgbar .mb-body { flex: 1; min-width: 0; }
      .msgbar b { font-weight: 600; }
      .msgbar p { margin: 2px 0 0; }
      .msgbar .mb-verbs { display: flex; align-items: center; gap: 10px; flex: none; }
      .msgbar.success { border-color: #b6e0c2; background: #f1faf3; color: #0b5a2a; }
      .msgbar.warning { border-color: #f0d9a8; background: #fdf6e7; color: #6b4a0b; }
      .msgbar.error { border-color: #f0c8b4; background: #fdf3ef; color: #6b2a12; }
      .grid-badge.warn { background: var(--warn-soft); color: var(--warn); }
      /* The pick dialog's select: a Fluent Dropdown, drawn open so both offerable matches read. */
      .select-trigger { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--field); font: inherit; font-size: 12.5px; color: var(--muted); cursor: pointer; }
      .select-list { list-style: none; margin: 4px 0 0; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 8px 20px rgba(0, 0, 0, .10); }
      .select-list .opt { display: flex; flex-direction: column; gap: 1px; padding: 6px 8px; border-radius: 4px; font-size: 12.5px; }
      .select-list .opt b { font-weight: 600; }
      .select-list .opt small { color: var(--muted); font-size: 11px; line-height: 15px; }
      .select-list .opt:hover { background: var(--field); }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
      .dialog .input { width: 100%; height: 32px; padding: 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--field); font: inherit; font-size: 12.5px; color: var(--ink); }
      .dialog .input::placeholder { color: var(--muted); }
`;

const iconCheck = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.4 3.2 3.2L13 4.8" /></svg>';
const iconWarn = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.6 14.4 13H1.6L8 2.6Z" /><path d="M8 6.4v3" /><path d="M8 11.4v.1" /></svg>';
const iconError = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="m5.9 5.9 4.2 4.2M10.1 5.9 5.9 10.1" /></svg>';

const bannerOpened = `        <div class="msgbar success" role="status">
          <span class="mb-icon">${iconCheck}</span>
          <div class="mb-body">
            <b>Plan opened</b>
            <p>Sunday announcement · r8 · plan revision r1 · <b>7 instances</b> · <b>128 SMS messages</b>. The announce went at this instant; the reminder and start follow their offsets.</p>
          </div>
          <span class="mb-verbs"><button class="link-btn">Open plan</button><button class="link-btn" aria-label="Dismiss">Dismiss</button></span>
        </div>

`;

const bannerHeld = `        <div class="msgbar warning" role="status">
          <span class="mb-icon">${iconWarn}</span>
          <div class="mb-body">
            <b>The event is active, but no plan opened</b>
            <p>Held - the cadence is too coarse for a starts slot. The event is published; nothing is in force and nothing was sent. Fix the template's schedule or the church's send window, then Revise from the plan.</p>
          </div>
          <span class="mb-verbs"><button class="link-btn">Open plan</button><button class="link-btn" aria-label="Dismiss">Dismiss</button></span>
        </div>

`;

const bannerRefused = `        <div class="msgbar error" role="alert">
          <span class="mb-icon">${iconError}</span>
          <div class="mb-body">
            <b>No matching template</b>
            <p>No template matches this event. The event stays a draft - author a ready template whose Applies to selects it; the repair lives on <b>Templates</b>, not here.</p>
          </div>
          <span class="mb-verbs"><button class="link-btn">Open templates</button><button class="link-btn" aria-label="Dismiss">Dismiss</button></span>
        </div>

`;

const pickDialog = `    <div class="dialog-scrim" aria-hidden="true"></div>
    <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="pick-title" aria-describedby="pick-desc">
      <h2 id="pick-title">Several templates match this event</h2>
      <p class="sub" id="pick-desc">Sunday Evening Service · nothing is in force yet. The template you name is the one the plan freezes.</p>
      <label for="pick" id="pick-label">Template</label>
      <button class="select-trigger" id="pick" aria-haspopup="listbox" aria-expanded="true" aria-labelledby="pick-label"><span>Choose a template</span><svg class="chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg></button>
      <ul class="select-list" role="listbox" aria-label="Templates that match this event">
        <li class="opt" role="option" aria-selected="false" tabindex="0"><b>Sunday announcement · r8 · ready</b><small>The weekly Sunday invite, every channel</small></li>
        <li class="opt" role="option" aria-selected="false" tabindex="0"><b>Evening welcome · r3 · ready</b><small>A shorter invite to the evening gathering, email and SMS</small></li>
      </ul>
      <p class="hint" id="pick-hint">Naming one resolves the match refusals - <span class="mono">no_matching_template</span>, <span class="mono">template_not_ready</span> and <span class="mono">template_archived</span> - because the plan freezes the revision the pick names (FR-98).</p>
      <p class="count"><b>This event's own audience · 128 of 150.</b> Email 97 · WhatsApp 54 · SMS 128 · Inbox 128. The template you name supplies the slots, their offsets and the instances; nothing sends before the plan is in force.</p>
      <div class="actions">
        <button class="btn">Cancel</button>
        <button class="btn primary" disabled aria-disabled="true">Publish</button>
      </div>
    </section>
`;

const ackDialog = `    <div class="dialog-scrim" aria-hidden="true"></div>
    <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="ack-title" aria-describedby="ack-desc">
      <h2 id="ack-title">Type the count to confirm</h2>
      <p class="sub" id="ack-desc">This act reaches 128 SMS messages, above the 100 the church confirms; carry an acknowledgement.</p>
      <label for="ack">Type 128 to confirm</label>
      <input class="input" id="ack" inputmode="numeric" autocomplete="off" placeholder="128" aria-describedby="ack-hint" />
      <p class="hint" id="ack-hint">It's an arbitrary check that you've read the reach — not a figure to work out.</p>
      <div class="actions">
        <button class="btn">Cancel</button>
        <button class="btn primary" disabled aria-disabled="true">Publish</button>
      </div>
    </section>
`;

/* The draft detail as every state starts from: 13's page with the banner slot and the dialog slot.
   The Actions menu 13 draws open is closed here - these states are about the publish door, and an
   open menu would overlap the banner. */
const base = (title) => {
  const titled = replace(source, '<title>Mock - event detail, draft</title>', `<title>Mock - ${title}</title>`, 'title');
  const styled = titled.replace('</style>', `${css}    </style>`);
  /* 13 is generated by build-event-details.mjs, which draws the Actions menu already closed and
     hidden; a state that still carried it open would be closed here. */
  const menuClosed = styled.includes('aria-expanded="true"')
    ? styled.replace(
        '<button class="btn menu-trigger" aria-haspopup="menu" aria-expanded="true">',
        '<button class="btn menu-trigger" aria-haspopup="menu" aria-expanded="false">',
      )
    : styled;
  return menuClosed.includes('<div class="menu" role="menu" aria-label="Actions">')
    ? menuClosed.replace('<div class="menu" role="menu" aria-label="Actions">', '<div class="menu" role="menu" aria-label="Actions" hidden>')
    : menuClosed;
};

const withBanner = (html, banner) => replace(html, BANNER_ANCHOR, `${banner}${BANNER_ANCHOR}`, 'banner slot');
const withDialog = (html, dialog) => replace(html, '  </body>', `${dialog}  </body>`, 'dialog slot');

/*
 * The occurrence rows of an **active** event (owner 2026-12-24, Q2/Q4): 13 draws the draft matrix, so
 * the two active states swap each row's menu for the active one and drop the draft's Cancel caption.
 * The moment is 2 Dec 2026 and the three occurrences are 6, 13 and 20 Dec, so every row is a future
 * unopened one and carries **Scheduled open**, the two panels and Cancel.
 */
const OCC_CAPTION_DRAFT = /\n *<p class="occ-note"><b>Cancel<\/b> is unavailable on a draft[\s\S]*?<\/p>/;
const OCC_CAPTION_ACTIVE =
  '\n            <p class="occ-note"><b>Scheduled open</b> takes a future instant you set, and a row keeps its compact height because every verb sits in its trailing menu; the date opens the attendance rows. The <b>Opened</b> marker is an officer\u2019s append-only fact, and <b>End of session</b> is still the only close.</p>';

const withActiveOccurrences = (html) => {
  if (!html.includes('class="occ-menu"')) throw new Error('publish: 13 carries no row menu to swap');
  let next = html.replace(
    /<td>(<div class="occ-actions">[\s\S]*?)<\/td>/g,
    (cell) => {
      const date = /aria-label="More actions for ([^"]+)"/.exec(cell);
      if (date === null) throw new Error('publish: a row menu with no row name');
      return cell.replace(
        /<div class="occ-actions">[\s\S]*$/,
        `${menuCell({ date: date[1], items: activeMenu({ future: true }) })}</td>`,
      );
    },
  );
  if (OCC_CAPTION_DRAFT.test(next)) next = next.replace(OCC_CAPTION_DRAFT, OCC_CAPTION_ACTIVE);
  else throw new Error('publish: the draft caption moved');
  return next;
};

/* The active detail: no Publish primary, Archive offered, Status Active. */
const asActive = (html) => {
  const withoutPrimary = replace(html, HEAD_PRIMARY, '', 'the Publish primary');
  const archive = replace(
    withoutPrimary,
    ARCHIVE_DISABLED,
    '<button class="menu-item" role="menuitem">',
    'the disabled Archive',
  );
  return withActiveOccurrences(replace(archive, STATUS_DRAFT, STATUS_ACTIVE, 'the Draft status row'));
};

/* The card a state swaps in, and the head meta above it. */
/* 13 is generated by build-event-details.mjs, so the card's own markup is matched by shape rather
   than by a pinned string: the head is the meta beside the panel's title, and the body is everything
   from the notif-body to the panel's close (the state's body carries its own foot). */
const withCard = (html, head, body, what) => {
  if (!/<h2[^>]*>Notifications<\/h2>/.test(html)) throw new Error(`publish: no Notifications card (${what})`);
  const headed = html.replace(
    /(<h2[^>]*>Notifications<\/h2>\s*)<span class="meta">[\s\S]*?<\/span>/,
    `$1${head}`,
  );
  return headed.replace(/<div class="notif-body">[\s\S]*?<\/section>/, `${body}\n        </section>`);
};

const states = [
  {
    state: '28-publish-pick-dialog',
    html: withDialog(base('event detail, publish - pick the template'), pickDialog),
  },
  {
    state: '29-publish-acknowledgement',
    html: withDialog(base('event detail, publish - type the count'), ackDialog),
  },
  {
    state: '30-publish-held',
    html: withBanner(withCard(asActive(base('event detail, publish - held')), CARD_HEAD_HELD, CARD_HELD, 'held'), bannerHeld),
  },
  {
    state: '31-publish-opened',
    html: withBanner(
      withCard(asActive(base('event detail, publish - opened')), CARD_HEAD_COVERED, CARD_COVERED, 'covered'),
      bannerOpened,
    ),
  },
  {
    state: '32-publish-refused',
    html: withBanner(base('event detail, publish - refused, no matching template'), bannerRefused),
  },
];

const only = process.argv.slice(2);
const selected = only.length === 0 ? states : states.filter((s) => only.some((p) => s.state.startsWith(p)));
if (selected.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}
for (const { state, html } of selected) {
  writeFileSync(join(here, `${state}.html`), html);
  console.log(`wrote ${state}.html`);
}
