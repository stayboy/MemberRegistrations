/**
 * The reviewed route descriptors (decision 25): one per built page plus the
 * placeholder, unbuilt and dev paths the assistant must recognise. A meta test
 * flattens the real router and compares it with this set, so a new page cannot
 * arrive without a descriptor (or a descriptor without a page).
 *
 * The descriptor feeds the sidebar selector, the context line and the R5
 * navigation directory; no member data enters it.
 */
export type AssistantPageKind = 'built' | 'placeholder' | 'dev' | 'unbuilt';

export interface AssistantRouteDescriptor {
  readonly routePattern: string;
  readonly section: string;
  readonly label: string;
  readonly purpose: string;
  readonly pageKind: AssistantPageKind;
}

export const ASSISTANT_ROUTES: readonly AssistantRouteDescriptor[] = [
  // Members
  {
    routePattern: '/members',
    section: 'Members',
    label: 'Members',
    purpose: 'Search the register, add a member or open an archived record.',
    pageKind: 'built',
  },
  {
    routePattern: '/members/new',
    section: 'Members',
    label: 'Add member',
    purpose: 'Create one member with the required identity, personal and contact details.',
    pageKind: 'built',
  },
  {
    routePattern: '/members/archived',
    section: 'Members',
    label: 'Archived members',
    purpose: 'Find and restore an archived member, or explain archive and purge.',
    pageKind: 'built',
  },
  {
    routePattern: '/members/:memberNo',
    section: 'Members',
    label: 'Member record',
    purpose:
      'Read one member record and run its actions: verify, assign, contacts, edit or archive.',
    pageKind: 'built',
  },
  {
    routePattern: '/members/:memberNo/edit',
    section: 'Members',
    label: 'Edit member',
    purpose: 'Edit one member form; the record validates on save.',
    pageKind: 'built',
  },
  // Events
  {
    routePattern: '/events',
    section: 'Events',
    label: 'Events',
    purpose: 'Find an event or series and open its detail.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/new',
    section: 'Events',
    label: 'New event',
    purpose: 'Create one event with its schedule and audience.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/open-ended',
    section: 'Events',
    label: 'Open-ended events',
    purpose: 'Audit non-attended events with no end date and archive the stale ones.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/offerings',
    section: 'Events',
    label: 'Offerings',
    purpose: 'Count and reconcile offerings for an event.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/:id',
    section: 'Events',
    label: 'Event detail',
    purpose: 'Read one event, its occurrences, attendance, headcount and offerings.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/:id/edit',
    section: 'Events',
    label: 'Edit event',
    purpose: 'Edit one event; an active event is locked from edits.',
    pageKind: 'built',
  },
  {
    routePattern: '/events/:id/notifications',
    section: 'Events',
    label: 'Notifications plan',
    purpose: 'Read and revise the notification plan for one event.',
    pageKind: 'built',
  },
  // Notifications
  {
    routePattern: '/notifications/templates',
    section: 'Notifications',
    label: 'Notification templates',
    purpose: 'Find a notification template and open its editor.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/templates/new',
    section: 'Notifications',
    label: 'New template',
    purpose: 'Create one notification template.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/templates/:id',
    section: 'Notifications',
    label: 'Template editor',
    purpose: 'Edit one notification template and its revisions.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/deliveries',
    section: 'Notifications',
    label: 'Deliveries',
    purpose: 'Read deliveries and retry a failed one.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/plans',
    section: 'Notifications',
    label: 'Notification plans',
    purpose: 'Read the notification plans in force.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/mutes-blocks',
    section: 'Notifications',
    label: 'Mutes and blocks',
    purpose: 'Read and lift member mutes and blocks.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/mutes-blocks/:memberNo',
    section: 'Notifications',
    label: 'Member mutes and blocks',
    purpose: 'Read one member’s mutes and blocks.',
    pageKind: 'built',
  },
  {
    routePattern: '/notifications/reasons',
    section: 'Notifications',
    label: 'Change reasons',
    purpose: 'Read and edit the change reasons offered in the composer.',
    pageKind: 'built',
  },
  // Imports
  {
    routePattern: '/imports/members',
    section: 'Imports',
    label: 'Member import',
    purpose: 'Import the member database from a CSV or Excel file.',
    pageKind: 'built',
  },
  {
    routePattern: '/imports/batches',
    section: 'Imports',
    label: 'Batch lookup',
    purpose: 'Look up one import batch and its rows.',
    pageKind: 'built',
  },
  // Shepherding
  {
    routePattern: '/shepherding/officers',
    section: 'Shepherding',
    label: 'Shepherding officers',
    purpose: 'Read and appoint shepherding officers.',
    pageKind: 'built',
  },
  {
    routePattern: '/shepherding/roster',
    section: 'Shepherding',
    label: 'Shepherding roster',
    purpose: 'Read an officer’s roster and log a call.',
    pageKind: 'built',
  },
  {
    routePattern: '/shepherding/report',
    section: 'Shepherding',
    label: 'Church report',
    purpose: 'Read the church-wide shepherding report.',
    pageKind: 'built',
  },
  // USSD
  {
    routePattern: '/ussd/codes',
    section: 'USSD',
    label: 'USSD codes',
    purpose: 'Issue and void one-time USSD codes.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/registrations',
    section: 'USSD',
    label: 'USSD registrations',
    purpose: 'Approve or reject pending USSD registration requests.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/clocking',
    section: 'USSD',
    label: 'USSD clocking',
    purpose: 'Read event clocking recorded over USSD.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/offerings',
    section: 'USSD',
    label: 'USSD offerings',
    purpose: 'Record an offerings count over USSD.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/activities',
    section: 'USSD',
    label: 'USSD activities',
    purpose: 'Read the activities valid on USSD today.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/products',
    section: 'USSD',
    label: 'USSD products',
    purpose: 'Read the welfare products offered over USSD.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/claims',
    section: 'USSD',
    label: 'USSD claims',
    purpose: 'Read and decide welfare claims.',
    pageKind: 'built',
  },
  {
    routePattern: '/ussd/simulator',
    section: 'USSD',
    label: 'USSD simulator',
    purpose: 'Run the development USSD console.',
    pageKind: 'dev',
  },
  // Admin
  {
    routePattern: '/admin/ussd-menu',
    section: 'Admin',
    label: 'USSD menu',
    purpose:
      'Block or unblock USSD menu domains and child screens church-wide, with the append-only audit history.',
    pageKind: 'built',
  },
  {
    routePattern: '/admin/ministries',
    section: 'Admin',
    label: 'Ministries',
    purpose: 'The ministries administration page is not built yet.',
    pageKind: 'placeholder',
  },
  {
    routePattern: '/admin/defaults',
    section: 'Admin',
    label: 'Notification defaults',
    purpose: 'The notification defaults editor is not built yet.',
    pageKind: 'placeholder',
  },
  {
    routePattern: '/admin/audiences',
    section: 'Admin',
    label: 'Audiences',
    purpose: 'The audiences administration page is not built yet.',
    pageKind: 'unbuilt',
  },
  {
    routePattern: '/settings',
    section: 'Settings',
    label: 'Settings',
    purpose: 'Change the date and time format and the appearance.',
    pageKind: 'built',
  },
];

/** The route pattern a live path lands on, or `null` when it is not routed. */
export function routePatternForPath(pathname: string): string | null {
  const segments = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  let best: string | null = null;

  for (const descriptor of ASSISTANT_ROUTES) {
    const pattern = descriptor.routePattern.split('/').filter(Boolean);
    if (pattern.length !== segments.length) continue;
    const matches = pattern.every(
      (part, index) => part.startsWith(':') || part === segments[index],
    );
    if (!matches) continue;
    // A literal pattern beats a parameterised one at the same depth.
    if (best === null || !pattern.some((part) => part.startsWith(':')))
      best = descriptor.routePattern;
  }

  return best;
}

export function routeDescriptor(routePattern: string | null): AssistantRouteDescriptor | null {
  if (!routePattern) return null;
  return ASSISTANT_ROUTES.find((candidate) => candidate.routePattern === routePattern) ?? null;
}
