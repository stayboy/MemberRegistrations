import type {
  NotificationChannel,
  NotificationScopeTarget,
  NotificationScopeTargetType,
  NotificationSlotKind,
  NotificationTemplateListRow,
  NotificationTemplateScope,
  NotificationTemplateState,
} from '../api/notification-templates';

/**
 * The template library's own vocabulary (FR-77, FR-89). Labels live here so the
 * landing, the editor and their tests read one spelling; no view composes one.
 */

/** The landing's chip filters, in the order the bar draws them (P-2). */
export const TEMPLATE_STATE_FILTERS = ['all', 'draft', 'ready', 'archived'] as const;

export type TemplateStateFilter = (typeof TEMPLATE_STATE_FILTERS)[number];

export const TEMPLATE_STATE_FILTER_LABELS: Readonly<Record<TemplateStateFilter, string>> = {
  all: 'All',
  draft: 'Draft',
  ready: 'Ready',
  archived: 'Archived',
};

export function templateStateFilterLabel(filter: TemplateStateFilter): string {
  return TEMPLATE_STATE_FILTER_LABELS[filter];
}

export const TEMPLATE_STATE_LABELS: Readonly<Record<NotificationTemplateState, string>> = {
  draft: 'Draft',
  ready: 'Ready',
  archived: 'Archived',
};

export function templateStateLabel(state: NotificationTemplateState): string {
  return TEMPLATE_STATE_LABELS[state];
}

export const SLOT_KIND_LABELS: Readonly<Record<NotificationSlotKind, string>> = {
  announce: 'Announce',
  reminder: 'Reminder',
  starts: 'Starts',
  last: 'Last',
};

export function slotKindLabel(kind: NotificationSlotKind): string {
  return SLOT_KIND_LABELS[kind];
}

/** The three trigger kinds' officer-facing labels (event-occurrence-media Q1-Q3, Q14). */
export const TRIGGER_KIND_LABELS: Readonly<Record<string, string>> = {
  occurrence_opened: 'Occurrence opened',
  activity_start: 'Sub-activity start',
  media_posted: 'Media live',
};

export const TRIGGER_KIND_DESCRIPTIONS: Readonly<
  Record<string, { readonly firesWhen: string; readonly detail: string }>
> = {
  occurrence_opened: {
    firesWhen: 'an officer marks opened',
    detail: "on the commit · or at the officer's set instant, from the tick",
  },
  activity_start: {
    firesWhen: "a sub-activity's start time is reached",
    detail: 'from the tick, within 15 minutes of the start · never for a past start',
  },
  media_posted: {
    firesWhen: 'an item is posted',
    detail: 'on the commit · held to the first opening outside quiet hours',
  },
};

/**
 * `ussd` is the member-facing **inbox** body (FR-70/FR-84), so it reads as the
 * inbox rather than as the dial-in channel of the USSD section.
 */
export const CHANNEL_LABELS: Readonly<Record<NotificationChannel, string>> = {
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  ussd: 'Inbox',
};

export function channelLabel(channel: NotificationChannel): string {
  return CHANNEL_LABELS[channel];
}

/** The Applies-to type labels; the whole scope reads as "Applies to" (FR-89). */
export const SCOPE_TARGET_TYPE_LABELS: Readonly<Record<NotificationScopeTargetType, string>> = {
  event: 'Event',
  period: 'Period',
  audience: 'Audience',
  venueType: 'Venue type',
  weekday: 'Weekday',
  tag: 'Tag',
};

export function scopeTargetTypeLabel(type: NotificationScopeTargetType): string {
  return SCOPE_TARGET_TYPE_LABELS[type];
}

export const VENUE_TYPE_TARGETS = [
  { id: 'auditorium', label: 'Auditorium' },
  { id: 'virtual', label: 'Virtual' },
  { id: 'hybrid', label: 'Hybrid' },
] as const;

/** The scope's weekday vocabulary: the period catalogue's `MON`-`SUN` codes. */
export const WEEKDAY_TARGETS = [
  { id: 'MON', label: 'Monday' },
  { id: 'TUE', label: 'Tuesday' },
  { id: 'WED', label: 'Wednesday' },
  { id: 'THU', label: 'Thursday' },
  { id: 'FRI', label: 'Friday' },
  { id: 'SAT', label: 'Saturday' },
  { id: 'SUN', label: 'Sunday' },
] as const;

function closedSetLabel(
  options: readonly { readonly id: string; readonly label: string }[],
  id: string,
): string | null {
  return options.find((option) => option.id === id)?.label ?? null;
}

/**
 * A target's display text: the server-resolved `label` when the read carries
 * one, the closed set's own word for a venue type or weekday, and the id as the
 * last resort (a target the register no longer holds).
 */
export function scopeTargetLabel(target: NotificationScopeTarget): string {
  if (target.label?.trim()) return target.label.trim();
  if (target.type === 'venueType') {
    return closedSetLabel(VENUE_TYPE_TARGETS, target.id) ?? target.id;
  }
  if (target.type === 'weekday') {
    return closedSetLabel(WEEKDAY_TARGETS, target.id.toUpperCase()) ?? target.id;
  }
  return target.id;
}

/**
 * The Applies-to row's side mark (FR-89, AC-95): a row is marked **include** or
 * **except** - the exclude side takes the dialog's own word, never its wire name.
 */
export const SCOPE_SIDE_LABELS: Readonly<Record<'include' | 'exclude', string>> = {
  include: 'include',
  exclude: 'except',
};

export function scopeSideLabel(side: 'include' | 'exclude'): string {
  return SCOPE_SIDE_LABELS[side];
}

/**
 * The Applies-to cell: `Global` when no include row is present (FR-65), else
 * the include labels and, after them, what the scope excepts.
 */
export function scopeSummaryText(scope: NotificationTemplateScope): string {
  if (scope.include.length === 0 && scope.exclude.length === 0) return 'Global';
  const include =
    scope.include.length === 0
      ? 'Every event'
      : scope.include.map((target) => scopeTargetLabel(target)).join(', ');
  if (scope.exclude.length === 0) return include;
  return `${include} · except ${scope.exclude.map((target) => scopeTargetLabel(target)).join(', ')}`;
}

/** How many rows carry each chip's state; every count comes from one response. */
export function templateStateCounts(
  rows: readonly NotificationTemplateListRow[],
): Readonly<Record<TemplateStateFilter, number>> {
  const counts: Record<TemplateStateFilter, number> = {
    all: rows.length,
    draft: 0,
    ready: 0,
    archived: 0,
  };
  for (const row of rows) counts[row.state] += 1;
  return counts;
}

/**
 * A row's in-force total: the plans frozen on the head revision plus the ones
 * still frozen on an older revision. Both still send, so both count (FR-82).
 */
export function templateInForceTotal(row: NotificationTemplateListRow): number {
  return row.inForceCount + row.inForceOlderRevisionCount;
}

/**
 * The panel's meta line, derived from the same rows the table draws. "In force"
 * counts every frozen plan that still sends - the head revision's and an older
 * one's alike - so it is their sum, never the head row alone.
 */
export function templatesPanelMeta(
  rows: readonly NotificationTemplateListRow[],
  total: number,
): string {
  const matching = rows.reduce((sum, row) => sum + row.matchingEventCount, 0);
  const inForce = rows.reduce((sum, row) => sum + templateInForceTotal(row), 0);
  const eventWord = matching === 1 ? 'event' : 'events';
  return `${rows.length} of ${total} in view · ${matching} matching ${eventWord} · ${inForce} in force`;
}

/**
 * An archived row reads `archived · in force on N` - the frozen plans it still
 * serves, the head's and an older one's alike - and stays editable (FR-75,
 * FR-77). Every other state is its badge.
 */
export function archivedRowStateText(row: NotificationTemplateListRow): string {
  return `archived · in force on ${templateInForceTotal(row)}`;
}

/** The row's last-edit cell; an unparseable instant reads as the em dash. */
export function lastEditedText(
  instant: string,
  formatInstant: (value: string | null | undefined) => string,
): string {
  return formatInstant(instant) || '—';
}
