import type { UssdContext, UssdState } from './machine.js';

/**
 * The blockable USSD menu registry: the seven top-level domains in
 * member-menu order and their twenty child screens, derived from the machine's
 * state tree. Blocking acts on child screens; a parent domain is derived as
 * Open, Partial or Blocked from its children.
 */
export type UssdDomainKey =
  'offerings' | 'activities' | 'attendance' | 'welfare' | 'notifications' | 'profile' | 'register';

export type UssdScreenKey =
  | 'offerings.give'
  | 'offerings.pledge'
  | 'offerings.pledges'
  | 'offerings.payments'
  | 'activities.today'
  | 'activities.week'
  | 'activities.date'
  | 'attendance.day'
  | 'attendance.period'
  | 'attendance.present'
  | 'attendance.clocking'
  | 'welfare.list'
  | 'welfare.product'
  | 'welfare.my_services'
  | 'notifications.inbox'
  | 'notifications.item'
  | 'notifications.settings'
  | 'notifications.upcoming'
  | 'profile.profile'
  | 'register.registration';

export interface UssdScreenDef {
  readonly key: UssdScreenKey;
  readonly label: string;
}

export interface UssdDomainDef {
  readonly key: UssdDomainKey;
  readonly label: string;
  readonly screens: readonly UssdScreenDef[];
}

export const USSD_DOMAINS: readonly UssdDomainDef[] = [
  {
    key: 'offerings',
    label: 'Offerings',
    screens: [
      { key: 'offerings.give', label: 'Give' },
      { key: 'offerings.pledge', label: 'Pledge' },
      { key: 'offerings.pledges', label: 'My pledges' },
      { key: 'offerings.payments', label: 'My payments' },
    ],
  },
  {
    key: 'activities',
    label: 'Events',
    screens: [
      { key: 'activities.today', label: 'Today' },
      { key: 'activities.week', label: 'This week' },
      { key: 'activities.date', label: 'A date' },
    ],
  },
  {
    key: 'attendance',
    label: 'Attendance',
    screens: [
      { key: 'attendance.day', label: 'A day' },
      { key: 'attendance.period', label: 'Period' },
      { key: 'attendance.present', label: 'Present code' },
      { key: 'attendance.clocking', label: 'Clocking' },
    ],
  },
  {
    key: 'welfare',
    label: 'Welfare & Services',
    screens: [
      { key: 'welfare.list', label: 'Services' },
      { key: 'welfare.product', label: 'Subscribe' },
      { key: 'welfare.my_services', label: 'My services' },
    ],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    screens: [
      { key: 'notifications.inbox', label: 'Inbox' },
      { key: 'notifications.item', label: 'Item' },
      { key: 'notifications.settings', label: 'Alert settings' },
      { key: 'notifications.upcoming', label: 'Upcoming' },
    ],
  },
  {
    key: 'profile',
    label: 'My Profile',
    screens: [{ key: 'profile.profile', label: 'Profile' }],
  },
  {
    key: 'register',
    label: 'Register',
    screens: [{ key: 'register.registration', label: 'Registration' }],
  },
];

export const USSD_SCREEN_KEYS: readonly UssdScreenKey[] = USSD_DOMAINS.flatMap((domain) =>
  domain.screens.map((screen) => screen.key),
);

const SCREEN_INDEX = new Map<UssdScreenKey, { domain: UssdDomainDef; screen: UssdScreenDef }>();
for (const domain of USSD_DOMAINS) {
  for (const screen of domain.screens) SCREEN_INDEX.set(screen.key, { domain, screen });
}

export function isUssdScreenKey(value: string): value is UssdScreenKey {
  return SCREEN_INDEX.has(value as UssdScreenKey);
}

export function isUssdDomainKey(value: string): value is UssdDomainKey {
  return USSD_DOMAINS.some((domain) => domain.key === value);
}

export function domainForScreen(screenKey: UssdScreenKey): UssdDomainDef {
  return SCREEN_INDEX.get(screenKey)!.domain;
}

export function screenLabel(screenKey: string): string {
  return isUssdScreenKey(screenKey) ? SCREEN_INDEX.get(screenKey)!.screen.label : screenKey;
}

export function domainLabel(domainKey: string): string {
  return USSD_DOMAINS.find((domain) => domain.key === domainKey)?.label ?? domainKey;
}

/** Screens of a domain that are not blocked, in registry order. */
export function openScreens(
  domain: UssdDomainDef,
  blocked: ReadonlySet<UssdScreenKey>,
): UssdScreenDef[] {
  return domain.screens.filter((screen) => !blocked.has(screen.key));
}

export function isScreenOpen(
  screenKey: UssdScreenKey,
  blocked: ReadonlySet<UssdScreenKey>,
): boolean {
  return !blocked.has(screenKey);
}

/** A domain is visible in the member menu while at least one child is open. */
export function isDomainVisible(
  domainKey: UssdDomainKey,
  blocked: ReadonlySet<UssdScreenKey>,
): boolean {
  const domain = USSD_DOMAINS.find((entry) => entry.key === domainKey)!;
  return openScreens(domain, blocked).length > 0;
}

export function domainState(
  domainKey: UssdDomainKey,
  blocked: ReadonlySet<UssdScreenKey>,
): 'open' | 'partial' | 'blocked' {
  const domain = USSD_DOMAINS.find((entry) => entry.key === domainKey)!;
  const blockedCount = domain.screens.filter((screen) => blocked.has(screen.key)).length;
  if (blockedCount === 0) return 'open';
  if (blockedCount === domain.screens.length) return 'blocked';
  return 'partial';
}

/** The top-level domain a state belongs to, or null for main/error. */
export function domainForState(state: UssdState): UssdDomainKey | null {
  if (state === 'main' || state === 'error') return null;
  // The verified anonymous Event access flow is a host sub-flow, not a domain.
  if (state.startsWith('access.')) return null;
  if (
    state === 'offerings' ||
    state.startsWith('offerings.') ||
    state.startsWith('pledges.') ||
    state === 'payments.summary'
  ) {
    return 'offerings';
  }
  if (state === 'activities' || state.startsWith('activities.')) return 'activities';
  if (state === 'attendance' || state.startsWith('attendance.')) return 'attendance';
  if (state.startsWith('welfare.')) return 'welfare';
  if (state === 'notifications' || state.startsWith('notifications.')) return 'notifications';
  if (state === 'profile' || state === 'verify.sent') return 'profile';
  if (state.startsWith('register.')) return 'register';
  return null;
}

/**
 * The child screen a state renders. `null` means the state belongs to a host
 * sub-flow (an event's reminder calendar, opened from Activities/pledges) that
 * follows only the whole-domain block, not one child screen.
 */
export function screenForState(state: UssdState, context: UssdContext = {}): UssdScreenKey | null {
  if (state.startsWith('access.')) return null;
  switch (state) {
    case 'offerings.name':
      return 'offerings.give';
    case 'offerings.amount':
    case 'offerings.select':
    case 'offerings.split':
    case 'offerings.confirm':
    case 'offerings.done':
      return context.flow === 'pledge' ? 'offerings.pledge' : 'offerings.give';
    case 'offerings.pledge_date':
    case 'offerings.pledge_confirm':
      return 'offerings.pledge';
    case 'pledges.list':
    case 'pledges.detail':
    case 'pledges.confirm':
    case 'pledges.done':
      return 'offerings.pledges';
    case 'payments.summary':
      return 'offerings.payments';
    case 'activities':
      return context.screenOrigin === 'activities.date' ? 'activities.date' : 'activities.today';
    case 'activities.week':
      return 'activities.week';
    case 'activities.date':
      return 'activities.date';
    case 'activities.event':
    case 'activities.media':
      if (context.screenOrigin) return context.screenOrigin;
      return context.activitiesBack === 'activities.week' ? 'activities.week' : 'activities.today';
    case 'attendance.day':
      return 'attendance.day';
    case 'attendance.period':
      return 'attendance.period';
    case 'attendance.status':
      return context.screenOrigin === 'attendance.period' ? 'attendance.period' : 'attendance.day';
    case 'attendance.code':
    case 'attendance.event':
      return 'attendance.present';
    case 'attendance.clocking':
    case 'attendance.clock':
    case 'attendance.headcount':
    case 'attendance.headcount.mode':
    case 'attendance.headcount.entry':
    case 'attendance.headcount.confirm':
    case 'attendance.headcount.done':
    case 'attendance.delegate':
    case 'attendance.delegate_reason':
      return 'attendance.clocking';
    case 'attendance.done':
      return 'attendance.present';
    case 'welfare.list':
      return 'welfare.list';
    case 'welfare.product':
    case 'welfare.dependents':
    case 'welfare.confirm':
    case 'welfare.done':
      return 'welfare.product';
    case 'welfare.services':
      return 'welfare.my_services';
    case 'notifications':
      return 'notifications.inbox';
    case 'notifications.item':
    case 'notifications.body':
    case 'notifications.duration':
    case 'notifications.muted':
      return 'notifications.item';
    case 'notifications.upcoming':
      return 'notifications.upcoming';
    case 'notifications.settings':
    case 'notifications.muted_items':
    case 'notifications.mute':
    case 'notifications.blocked':
    case 'notifications.block_channel':
    case 'notifications.block_done':
    case 'notifications.block':
    case 'notifications.quiet':
    case 'notifications.quiet_start':
    case 'notifications.quiet_hours':
      return 'notifications.settings';
    case 'notifications.event_reminders':
    case 'notifications.member_date_reminders':
    case 'notifications.pledge_reminders':
    case 'notifications.reminder':
    case 'notifications.reminder_add':
    case 'notifications.reminder_date':
    case 'notifications.reminder_channel':
    case 'notifications.reminder_cancel':
      return null;
    case 'profile':
    case 'verify.sent':
      return 'profile.profile';
    case 'register.code':
    case 'register.first':
    case 'register.last':
    case 'register.done':
      return 'register.registration';
    default:
      return null;
  }
}

/** True when the state belongs to a blocked domain (all children blocked) or a blocked child. */
export function isStateBlocked(
  state: UssdState,
  context: UssdContext,
  blocked: ReadonlySet<UssdScreenKey>,
): boolean {
  const domain = domainForState(state);
  if (domain && domainState(domain, blocked) === 'blocked') return true;
  const screen = screenForState(state, context);
  return screen !== null && blocked.has(screen);
}
