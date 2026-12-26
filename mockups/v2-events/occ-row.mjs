/*
 * The occurrence row's trailing menu (owner, 2026-12-24), drawn once for every state in the set.
 *
 * The built component is `ui/src/components/RowActionsMenu.tsx` - P-1's trailing row menu, an
 * icon-only `MoreHorizontal` trigger at row scope with Fluent's `Menu` under it, the destructive item
 * after a separator and last, and **nothing at all on a row with no items**. Two consequences the
 * owner ruled on:
 *
 *   - **no inline verb run on the row.** Every generic verb - the opening family, Sub-activities,
 *     Media, Cancel - lives in the menu, so the row keeps its height and the page its rhythm;
 *   - **the occurrence date is the row's navigation.** The date cell is the link to the attendance
 *     rows, so `View rows` is not a button and the action column holds the kebab alone.
 *
 * The headcount cell's own verbs (`Record headcount`, `Import`, `End of session`) are the attendance
 * feature's inline controls - FR-4b/AC-3 puts them on the row - and are not row-menu items.
 *
 * The items are drawn text-only: `RowAction.icon` is optional in the built component, and five new
 * glyphs would be five new drawings. The menu's surface, radius, 12.5 px item and 1 px separator are
 * the set's.
 */

export const OCC_ROW_CSS = `
      /* The occurrence row's trailing menu (P-1 / RowActionsMenu). */
      .occ-actions { position: relative; }
      .occ-kebab {
        width: 26px;
        height: 26px;
        display: inline-grid;
        place-items: center;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--muted);
      }
      /* The trigger while its menu is open: Fluent's subtle button in its pressed state, with a hairline
         so the open card is visibly tied to the row it belongs to (the P2 on 53). */
      .occ-kebab[aria-expanded='true'] {
        background: var(--field);
        color: var(--ink);
        box-shadow: inset 0 0 0 1px var(--control-line);
      }
      /* The row whose menu is open reads as the menu's owner. */
      .grid-table tr.is-menu-open > td { background: var(--field); }
      .occ-menu {
        position: absolute;
        top: 30px;
        right: 0;
        z-index: 6;
        min-width: 196px;
        padding: 4px;
        border: 1px solid var(--control-line);
        border-radius: 6px;
        background: var(--surface);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
        text-align: left;
      }
      .occ-menu[hidden] { display: none; }
      /* Fluent flips the popover when it would leave the viewport; a last-occurrence row's menu opens
         upward for the same reason. */
      .occ-menu.up { top: auto; bottom: 30px; }
      .occ-menu button {
        display: block;
        width: 100%;
        padding: 6px 8px;
        border: 0;
        border-radius: 4px;
        background: none;
        font: inherit;
        font-size: 12.5px;
        line-height: 18px;
        color: var(--ink);
        text-align: left;
      }
      .occ-menu button:disabled { color: var(--muted); }
      .occ-menu .sep { height: 1px; margin: 4px 0; background: var(--line); }
      /* The occurrence date is the row's navigation (owner 2026-12-24). */
      .occ-date { color: var(--brand); text-decoration: none; }
      /* A panel's own caption, under the rows. */
      .occ-note { margin: 0; padding: 10px 13px; border-top: 1px solid var(--hair); font-size: 11.5px; line-height: 16px; color: var(--muted); }
      .occ-note b { color: var(--ink-2); font-weight: 600; }
      /* An open row menu is lifted out of the panel's and the scroller's clip. */
      .occ-lift, .occ-lift .table-scroll { overflow: visible; }
`;

const kebabGlyph = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg>`;

/** The date cell: the row's navigation to the attendance rows for that occurrence. */
export const dateCell = (date, href, className = 'occ-date') =>
  `<a class="${className}" href="${href}" aria-label="View attendance rows for ${date}">${date}</a>`;

/**
 * The trailing cell. `items` is one row's menu: `{ label, disabled? }` entries, and `null` for the
 * separator that opens the destructive group. An empty list draws nothing, never an empty kebab.
 * `label` names the row in "More actions for …" - the occurrence date by default, a media title on
 * the Media tab.
 */
export const menuCell = ({ date, label = date, items, open = false, up = false }) => {
  if (items.length === 0) return '';
  const body = items
    .map((item) =>
      item === null
        ? '<div class="sep" role="separator"></div>'
        : `<button role="menuitem"${item.disabled ? ' disabled aria-disabled="true"' : ''}>${item.label}</button>`,
    )
    .join('\n              ');
  return `<div class="occ-actions">
                <button class="occ-kebab" aria-haspopup="menu" aria-expanded="${open}" aria-label="More actions for ${label}">${kebabGlyph}</button>
                <div class="occ-menu${up ? ' up' : ''}" role="menu" aria-label="More actions for ${label}"${open ? '' : ' hidden'}>
              ${body}
                </div>
              </div>`;
};

/*
 * The state matrix (owner 2026-12-24, Q2).
 *
 *   draft      preparation only - Sub-activities and Media; Cancel is present but disabled, and its
 *              reason is stated outside the closed menu (AC-62)
 *   active     the opening family by fact: Mark opened on today's unopened occurrence, Scheduled open
 *              on a future unopened one (whether or not it already carries an instant), Void opening on
 *              every unvoided opened one, and nothing on a past unopened row; then the two panels and
 *              Cancel on every non-cancelled occurrence, before or after its end
 *   read-only  the two panels as entries only - archived events and cancelled occurrences
 */
export const draftMenu = () => [
  { label: 'Sub-activities' },
  { label: 'Media' },
  null,
  { label: 'Cancel', disabled: true },
];

export const activeMenu = ({ opened = false, today = false, future = false }) => [
  ...(opened
    ? [{ label: 'Void opening' }]
    : today
      ? [{ label: 'Mark opened' }]
      : future
        ? [{ label: 'Scheduled open' }]
        : []),
  { label: 'Sub-activities' },
  { label: 'Media' },
  null,
  { label: 'Cancel' },
];

export const readOnlyMenu = () => [{ label: 'Sub-activities' }, { label: 'Media' }];

/*
 * The headcount cell (owner item 53): one compact line per group - "Visitors 12/8/2" - with an info
 * glyph whose tooltip carries the words, and one `Correct` link into the correction dialog, instead
 * of a stacked lane block with a correction under every group. `groups` is
 * `[{ name, split, words }]`; `actions` is the attendance run (Record headcount / Import), shown only
 * where it applies.
 */
const infoGlyph = (words) =>
  `<span class="occ-i" role="img" aria-label="${words}" title="${words}">i</span>`;

export const headcountCell = ({ groups = [], uncounted = '', actions = [] }) => {
  if (groups.length === 0) {
    return `<div class="occ-uncounted">${uncounted}</div>${
      actions.length === 0 ? '' : `\n                  <div class="lane-actions">${actions.join('')}</div>`
    }`;
  }
  /* One group per line (owner, 2026-12-24): the name, the em dash, its words, and the tooltip that
     carries the same sentence; then ONE Correct link on its own line. */
  const lines = groups
    .map(
      (group) =>
        `<div class="occ-hc-line"><b>${group.name}</b><span class="dash">—</span><span class="split">${group.detail}</span>${infoGlyph(group.words)}</div>`,
    )
    .join('\n                  ');
  return `<div class="occ-hc-block">
                  ${lines}
                  <div class="occ-hc-line"><button class="occ-link">Correct</button></div>
                </div>${
                  actions.length === 0 ? '' : `\n                  <div class="lane-actions">${actions.join('')}</div>`
                }`;
};

const linkBtn = (label, disabled = false) =>
  `<button class="link-btn"${disabled ? ' disabled' : ''}>${label}</button>`;

/** One occurrence row: date link, pill and marker, capture, compact headcount, counts, menu. */
export const occurrenceRow = ({
  date,
  href,
  pill,
  tone = '',
  marker = '',
  capture,
  headcount,
  present,
  roster,
  imported,
  source,
  menu,
  menuUp = false,
}) => `              <tr>
                <td>${dateCell(date, href)}</td>
                <td><div class="counts-cell"><span class="grid-status ${tone}">${pill}</span>${marker ? `<span class="when-sub">${marker}</span>` : ''}</div></td>
                <td><span class="muted-12">${capture}</span></td>
                <td>${headcount}</td>
                <td><div class="counts-cell"><span>${present === null ? '—' : `${present} present`}</span>${roster === null ? '' : `<span>Roster ${roster}</span>`}</div></td>
                <td>${imported}</td>
                <td>${source}</td>
                <td>${menuCell({ date, items: menu, up: menuUp })}</td>
              </tr>`;

/** The occurrences table: the set's eight columns, the trailing action holding the kebab alone. */
export const occurrencesTable = (rows, { label = 'Event occurrences' } = {}) => `            <table class="grid-table" aria-label="${label}">
              <colgroup>
                <col style="width: 13%" /><col style="width: 14%" /><col style="width: 9%" />
                <col style="width: 30%" /><col style="width: 11%" /><col style="width: 8%" />
                <col style="width: 7%" /><col style="width: 8%" />
              </colgroup>
              <thead>
                <tr>
                  <th>Date</th><th>Status</th><th>Capture</th><th>Headcount</th>
                  <th>Present / Roster</th><th>Imported</th><th>Source</th>
                  <th><span class="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
${rows.join('\n')}
              </tbody>
            </table>`;

export { linkBtn };
