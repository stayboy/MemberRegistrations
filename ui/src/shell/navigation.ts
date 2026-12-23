import {
  AlertRegular,
  ArchiveRegular,
  BookContactsRegular,
  CalendarLtrRegular,
  ClipboardTaskRegular,
  ClockRegular,
  DocumentBulletListRegular,
  DocumentRegular,
  DocumentTableRegular,
  DocumentTextRegular,
  GridRegular,
  HeartRegular,
  HistoryRegular,
  KeyRegular,
  MoneyRegular,
  NotepadRegular,
  PeopleAddRegular,
  PeopleRegular,
  PeopleTeamRegular,
  PersonAddRegular,
  PersonCallRegular,
  PhoneDesktopRegular,
  PhoneRegular,
  PlugConnectedRegular,
  SendRegular,
  SettingsRegular,
  SpeakerMuteRegular,
  type FluentIcon,
} from '@fluentui/react-icons';
import { isLocalTools } from '../env/localTools';

export type SectionId =
  'members' | 'events' | 'notifications' | 'imports' | 'shepherding' | 'ussd' | 'admin';

export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: FluentIcon;
  readonly description: string;
  /** Development-only items are hidden from the production sidebar. */
  readonly devOnly?: boolean;
}

export interface NavSection {
  readonly id: SectionId;
  readonly label: string;
  readonly icon: FluentIcon;
  readonly items: readonly NavItem[];
}

export const SECTIONS: readonly NavSection[] = [
  {
    id: 'members',
    label: 'Members',
    icon: PeopleRegular,
    items: [
      {
        label: 'All members',
        path: '/members',
        icon: PeopleRegular,
        description: 'Look up a registration, attendance, ministries and coverage.',
      },
      {
        label: 'Add member',
        path: '/members/new',
        icon: PeopleAddRegular,
        description: 'Create a new member registration.',
      },
      {
        label: 'Archived',
        path: '/members/archived',
        icon: ArchiveRegular,
        description: 'Review archived registrations and restore them.',
      },
    ],
  },
  {
    id: 'events',
    label: 'Events',
    icon: CalendarLtrRegular,
    items: [
      {
        label: 'Events',
        path: '/events',
        icon: CalendarLtrRegular,
        description: 'Events and their meeting dates.',
      },
      {
        label: 'Open-ended events',
        path: '/events/open-ended',
        icon: ClockRegular,
        description: 'Audit non-attended events with no end date and archive the stale ones.',
      },
      {
        label: 'Offerings',
        path: '/events/offerings',
        icon: MoneyRegular,
        description: 'Church giving totals, pledge follow-up, terms and the USSD preview.',
      },
    ],
  },
  {
    // FR-49: immediately after Events, and its landing is Notification templates.
    id: 'notifications',
    label: 'Notifications',
    icon: AlertRegular,
    items: [
      {
        label: 'Templates',
        path: '/notifications/templates',
        icon: DocumentBulletListRegular,
        description: 'Author, publish and archive the message templates a plan picks.',
      },
      {
        label: 'Deliveries',
        path: '/notifications/deliveries',
        icon: SendRegular,
        description: 'Every sent, skipped, failed and queued delivery across the four channels.',
      },
      {
        label: 'Plans',
        path: '/notifications/plans',
        icon: ClipboardTaskRegular,
        description: "Each active event's plan and the template revision it froze.",
      },
      {
        label: 'Mutes & blocks',
        path: '/notifications/mutes-blocks',
        icon: SpeakerMuteRegular,
        description: 'Live member mutes and channel blocks, and how one is lifted.',
      },
      {
        label: 'Reasons',
        path: '/notifications/reasons',
        icon: NotepadRegular,
        description: 'The change-notice reasons the composer offers, in their stable order.',
      },
      {
        // A hand-off, not a second editor: the Admin editor owns this page
        // (FR-31, UI spec §4.3), so `sectionForPath` resolves `/admin` to Admin.
        label: 'Defaults',
        path: '/admin/defaults',
        icon: SettingsRegular,
        description: 'The notification defaults the Admin editor owns.',
      },
    ],
  },
  {
    id: 'imports',
    label: 'Imports',
    icon: DocumentTableRegular,
    items: [
      {
        label: 'Member database',
        path: '/imports/members',
        icon: DocumentTableRegular,
        description: 'Import the member database from a CSV or the Excel template.',
      },
      {
        label: 'Batch lookup',
        path: '/imports/batches',
        icon: HistoryRegular,
        description: 'Look up an import batch from this tab.',
      },
    ],
  },
  {
    id: 'shepherding',
    label: 'Shepherding',
    icon: PeopleTeamRegular,
    items: [
      {
        label: 'Officers',
        path: '/shepherding/officers',
        icon: PeopleTeamRegular,
        description: 'Church coverage and the per-officer roster summary.',
      },
      {
        label: 'Roster',
        path: '/shepherding/roster',
        icon: PersonCallRegular,
        description: 'An officer roster, follow-up filters and call logging.',
      },
      {
        label: 'Church report',
        path: '/shepherding/report',
        icon: DocumentRegular,
        description: 'Church totals and the still-in-church distribution.',
      },
    ],
  },
  {
    id: 'ussd',
    label: 'USSD',
    icon: PhoneRegular,
    items: [
      {
        label: 'Codes',
        path: '/ussd/codes',
        icon: KeyRegular,
        description: 'Issue, review and void handset attendance and registration codes.',
      },
      {
        label: 'Registrations',
        path: '/ussd/registrations',
        icon: PersonAddRegular,
        description: 'Approve or reject pending USSD registration requests.',
      },
      {
        label: 'Clocking',
        path: '/ussd/clocking',
        icon: ClockRegular,
        description: 'Session attendance, clock-ins and presbyter delegations.',
      },
      {
        label: 'Offerings count',
        path: '/ussd/offerings',
        icon: MoneyRegular,
        description: 'Record and correct the counted offering cash for a session.',
      },
      {
        label: 'Activities',
        path: '/ussd/activities',
        icon: CalendarLtrRegular,
        description: 'The handset activity list with the same eligibility and ordering.',
      },
      {
        label: 'Products',
        path: '/ussd/products',
        icon: HeartRegular,
        description: 'Welfare products, eligibility, payer, period, cover and dependents.',
      },
      {
        label: 'Claims',
        path: '/ussd/claims',
        icon: DocumentTextRegular,
        description: 'Record welfare claims and move them through their statuses.',
      },
      {
        label: 'Simulator',
        path: '/ussd/simulator',
        icon: PhoneDesktopRegular,
        description: 'Development-only handset simulator over the real provider adapters.',
        devOnly: true,
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: GridRegular,
    items: [
      {
        label: 'Ministries',
        path: '/admin/ministries',
        icon: GridRegular,
        description: 'Maintain the ministry list used by member records.',
      },
      {
        label: 'USSD menu',
        path: '/admin/ussd-menu',
        icon: DocumentBulletListRegular,
        description: 'Block or unblock USSD menu domains and child screens church-wide.',
      },
      {
        label: 'API connection',
        path: '/connect',
        icon: PlugConnectedRegular,
        description: 'Check the gateway connection and sign in.',
      },
      {
        label: 'Settings',
        path: '/settings',
        icon: SettingsRegular,
        description: 'Appearance, navigation and sign out.',
      },
    ],
  },
];

export const BRAND_ICON = BookContactsRegular;

/**
 * The sidebar's item list. A deployed build drops development-only items, while
 * the local Compose console build (`localTools`) keeps them; `sectionForPath`/
 * `navItemForPath` still resolve the full map so a deep link to a hidden page
 * keeps its section and breadcrumb.
 */
export function visibleNavItems(
  section: NavSection,
  localTools = isLocalTools(),
): readonly NavItem[] {
  return localTools ? section.items : section.items.filter((item) => !item.devOnly);
}

function itemMatchesPath(item: NavItem, pathname: string): boolean {
  return pathname === item.path || pathname.startsWith(`${item.path}/`);
}

export function sectionForPath(pathname: string): NavSection {
  // A path inside `/admin` belongs to the Admin section even when a Notifications
  // item carries it: the Notifications sub-nav's **Defaults** is a hand-off to the
  // Admin editor at `/admin/defaults`, which is also where the Admin row points
  // (UI spec §4.3, FR-31/FR-49; owner, 2026-12-09).
  const admin = SECTIONS.find((section) => section.id === 'admin');
  if (admin && (pathname === '/admin' || pathname.startsWith('/admin/'))) return admin;

  for (const section of SECTIONS) {
    if (section.items.some((item) => itemMatchesPath(item, pathname))) return section;
  }

  const firstSegment = `/${pathname.split('/')[1] ?? ''}`;
  return (
    SECTIONS.find((section) => section.items.some((item) => item.path.startsWith(firstSegment))) ??
    SECTIONS[0]
  );
}

export function navItemForPath(pathname: string): NavItem {
  const section = sectionForPath(pathname);
  const exact = section.items.find((item) => item.path === pathname);
  if (exact) return exact;

  const prefixed = section.items
    .filter((item) => pathname.startsWith(`${item.path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0];

  return prefixed ?? section.items[0];
}

/**
 * Paths a page occupies that no section's item list carries, with the page title
 * the browser tab reads: the Notifications sub-nav's **Defaults** is a hand-off
 * to the Admin editor at `/admin/defaults`, which `sectionForPath` resolves to
 * the Admin section by prefix - so `navItemForPath` would fall back to Admin's
 * first item ("Ministries") and name the wrong page (UI spec §4.3, FR-31,
 * FR-49). The shell's tab title reads this map before that fallback.
 */
const PATH_TITLES: Readonly<Record<string, string>> = {
  '/admin/defaults': 'Notification defaults',
};

/** The tab title for a path: an unlisted page's explicit title, else the item it resolves to. */
export function titleForPath(pathname: string): string {
  return PATH_TITLES[pathname] ?? navItemForPath(pathname).label;
}

export function firstItemOf(section: NavSection): NavItem {
  return section.items[0];
}
