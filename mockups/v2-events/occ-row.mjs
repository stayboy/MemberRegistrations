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
      .occ-kebab[aria-expanded='true'] { background: var(--field); color: var(--ink-2); }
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
 */
export const menuCell = ({ date, items, open = false, up = false }) => {
  if (items.length === 0) return '';
  const body = items
    .map((item) =>
      item === null
        ? '<div class="sep" role="separator"></div>'
        : `<button role="menuitem"${item.disabled ? ' disabled aria-disabled="true"' : ''}>${item.label}</button>`,
    )
    .join('\n              ');
  return `<div class="occ-actions">
                <button class="occ-kebab" aria-haspopup="menu" aria-expanded="${open}" aria-label="More actions for ${date}">${kebabGlyph}</button>
                <div class="occ-menu${up ? ' up' : ''}" role="menu" aria-label="More actions for ${date}"${open ? '' : ' hidden'}>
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
