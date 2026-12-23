/*
 * The product shell, in one place for the set's generators: the top bar, the sidebar head with its
 * collapse control, the section's submenu and the pinned footer (Date and time above Appearance).
 *
 * `build-event-form.mjs`, `build-event-detail-period.mjs` and `build-periods.mjs` all emit it byte
 * for byte, so the form, the detail and the catalogue cannot drift from each other or from
 * `scripts/mock/shell-check.mjs`. Extracted from `build-event-form.mjs`, whose six states emitted
 * this exact string.
 *
 * The shell is the **section's**, not the screen's: `shell(state)` draws the Events section
 * (`Events`, `Offerings`), `shell(state, { section: 'notifications', active: 'Deliveries' })` draws
 * Notifications (`Templates`, `Deliveries`, `Plans`, `Mutes & blocks`, `Reasons`, `Defaults`) and
 * `shell(state, { section: 'admin' })` draws Admin (`Ministries`, `Audiences`, `Periods`). The only
 * thing a section changes is the top-nav item that is active, the sidebar's section name and its
 * items; the top bar, the collapse control and the footer are the same string in every section, which
 * is what keeps a page in any section recognisably the same product.
 *
 * Notifications is a **top-level section** (N-12 / FR-49 / AC-71, owner 2026-12-01): the top nav
 * carries it immediately after Events and marks it active on every notification route, and its
 * six sub-pages are the sidebar items (Plans added 2026-12-07, AC-71's amended order).
 * `active: null` is the plan family - no sub-nav item is active there - and the plan page's back
 * link names its event.
 */

export const chevron = `<svg
                class="chev"
                viewBox="0 0 12 12"
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                stroke-width="1.1"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m2.6 4.3 3.4 3.5 3.4-3.5" />
              </svg>`;

/* The submenu glyphs, drawn in the shell's 16 px stroke idiom. One per link, which is what
   `shell-check` asserts: a submenu item without an icon is a failure. */
const iconEvents = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3.2" width="12" height="10.4" rx="1.4" />
                <path d="M2 6.4h12M5.4 2v2.4M10.6 2v2.4" />
              </svg>`;

const iconOfferings = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.2 11.4V5.6a1.2 1.2 0 0 1 1.2-1.2h3l1.4 1.8h4.8a1.2 1.2 0 0 1 1.2 1.2v4a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2Z" />
              </svg>`;

const iconMinistries = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="5.4" cy="5.6" r="2.1" />
                <path d="M1.8 13c0-2 1.6-3.4 3.6-3.4S9 11 9 13" />
                <circle cx="11.4" cy="6.4" r="1.7" />
                <path d="M10.2 9.6c2-.3 3.8 1 3.8 3.4" />
              </svg>`;

const iconAudiences = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.4 3.4h11.2l-4.4 4.8v4.6l-2.4 1.3V8.2L2.4 3.4Z" />
              </svg>`;

const iconPeriods = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.8 6.6a5.4 5.4 0 0 1 9.9-1.4" />
                <path d="M12.9 2.6v2.7h-2.7" />
                <path d="M13.2 9.4a5.4 5.4 0 0 1-9.9 1.4" />
                <path d="M3.1 13.4V10.7h2.7" />
              </svg>`;

/* The Notifications section's six glyphs, in the shell's 16 px, 1.2 stroke idiom. */
const iconNotificationsTemplates = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2.6" y="2.4" width="10.8" height="11.2" rx="1.3" />
                <path d="M5.2 5.8h5.6M5.2 8.2h5.6M5.2 10.6h3.4" />
              </svg>`;

const iconNotificationsDeliveries = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.4 8.1 13.5 2.9 10.4 13.2 7.4 9.1 2.4 8.1Z" />
                <path d="M7.4 9.1 13.5 2.9" />
              </svg>`;

const iconNotificationsPlans = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2.6" y="3.2" width="10.8" height="10.4" rx="1.3" />
                <path d="M2.6 6.4h10.8M5.6 2.2v2.2M10.4 2.2v2.2" />
                <path d="m5.6 9.5 1.6 1.6 3.2-3.3" />
              </svg>`;

const iconNotificationsMutes = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 2.2a3.9 3.9 0 0 1 3.9 3.9c0 3.1 1.1 4.1 1.1 4.1H3c0 0 1.1-1 1.1-4.1A3.9 3.9 0 0 1 8 2.2Z" />
                <path d="M6.6 12.6a1.5 1.5 0 0 0 2.8 0" />
                <path d="m2.6 2.6 10.8 10.8" />
              </svg>`;

const iconNotificationsReasons = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 3.4h10v9.2H3z" />
                <path d="M5.4 6.2h5.2M5.4 8.6h5.2M5.4 11h3" />
              </svg>`;

const iconNotificationsDefaults = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.6 5h4.2M9.8 5h3.6M2.6 11h2.4M8 11h5.4" />
                <circle cx="8.2" cy="5" r="1.6" />
                <circle cx="6.4" cy="11" r="1.6" />
              </svg>`;

const topNav = ['Members', 'Events', 'Notifications', 'Imports', 'Shepherding', 'USSD', 'Admin'];

const sections = {
  events: {
    label: 'Events',
    items: [
      { label: 'Events', icon: iconEvents, active: true },
      { label: 'Offerings', icon: iconOfferings },
    ],
  },
  /*
   * Notifications' six sub-pages (N-12/FR-49/AC-71, amended 2026-12-07): Plans sits after
   * Deliveries and Reasons before the Defaults hand-off. Each carries its route, so a sub-nav
   * item is a real link; `Defaults` is a hand-off to the Admin editor FR-31 owns, and there is no
   * second one.
   */
  notifications: {
    label: 'Notifications',
    items: [
      {
        label: 'Templates',
        icon: iconNotificationsTemplates,
        href: '#/notifications/templates',
      },
      {
        label: 'Deliveries',
        icon: iconNotificationsDeliveries,
        href: '#/notifications/deliveries',
      },
      {
        label: 'Plans',
        icon: iconNotificationsPlans,
        href: '#/notifications/plans',
      },
      {
        label: 'Mutes & blocks',
        icon: iconNotificationsMutes,
        href: '#/notifications/mutes-blocks',
      },
      {
        label: 'Reasons',
        icon: iconNotificationsReasons,
        href: '#/notifications/reasons',
      },
      { label: 'Defaults', icon: iconNotificationsDefaults, href: '#/admin/defaults' },
    ],
  },
  admin: {
    label: 'Admin',
    items: [
      { label: 'Ministries', icon: iconMinistries },
      { label: 'Audiences', icon: iconAudiences },
      { label: 'Periods', icon: iconPeriods, active: true },
    ],
  },
};

/*
 * A section draws its own items in the sidebar: the same `.side-nav` list, the same icon per item,
 * and the top nav keeps the section's own item active. `active` names the sidebar item to mark;
 * omitted, the section's `active: true` item is used, and **`active: null` marks nothing** - the
 * plan family's rule (the plan, preview, publish and notice pages are none of the four items).
 */
export const shell = (state, { section = 'events', active } = {}) => {
  const current = sections[section];
  if (current === undefined) throw new Error(`mock-shell: no section "${section}"`);
  const { label, items } = current;
  const activeLabel =
    active === undefined ? items.find((item) => item.active === true)?.label : active;

  return `<body data-state="${state}">
    <header class="top">
      <div class="brand">
        <div class="mark" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2.5 4.2c2.4-1.1 4.6-1.1 7.5 0v11.6c-2.9-1.1-5.1-1.1-7.5 0V4.2Z" />
            <path d="M17.5 4.2c-2.4-1.1-4.6-1.1-7.5 0v11.6c2.9-1.1 5.1-1.1 7.5 0V4.2Z" />
          </svg>
        </div>
        <div class="brand-text">
          <b>Church Register</b>
          <small>Member registrations</small>
        </div>
      </div>
      <nav class="nav">
        ${topNav
          .map((item) => `<a href="#"${item === current.label ? ' class="active"' : ''}>${item}</a>`)
          .join('\n        ')}
      </nav>
      <div class="account"><span class="avatar">AM</span></div>
    </header>

    <div class="body">
      <aside class="side">
        <div class="side-head">
          <div class="side-title"><span>Section</span><b>${label}</b></div>
          <button class="side-toggle" aria-label="Collapse sidebar">
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" />
              <path d="M6.5 3.5v9" />
              <path d="M9.6 6.7 8.4 8l1.2 1.3" />
            </svg>
          </button>
        </div>
        <nav class="side-nav" aria-label="${label} submenu">
${items
  .map(
    (item) => `            <a href="${item.href ?? '#'}"${item.label === activeLabel ? ' class="active"' : ''}>
              ${item.icon}
              ${item.label}
            </a>`,
  )
  .join('\n')}
          </nav>
        <div class="side-foot">
          <div class="foot-block">
            <p class="foot-label">Date and time</p>
            <button class="date-trigger" aria-label="Date and time format">
          <svg
            viewBox="0 0 20 20"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.1"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="5.1" />
            <circle cx="10" cy="10" r="2.1" />
            <g fill="currentColor" stroke="none">
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(45 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(90 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(135 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(180 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(225 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(270 10 10)" />
              <rect x="9.1" y="2.1" width="1.8" height="3.4" rx="0.9" transform="rotate(315 10 10)" />
            </g>
          </svg>
              <span>Day Month Year · 24-hour</span>
              ${chevron}
            </button>
          </div>
          <div class="foot-block">
            <p class="foot-label">Appearance</p>
            <div class="foot-row">
              <span class="select-mini">Fluent
                ${chevron}
              </span>
              <span class="switch"></span>
              <span class="switch-label">Dark</span>
            </div>
          </div>
        </div>
      </aside>`;
};
