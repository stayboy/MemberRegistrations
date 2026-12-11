import type { NotificationPreferenceRow } from '../api/notification-preferences';
import type {
  NotificationDeliveryChannel,
  NotificationDeliveryKind,
  NotificationDeliveryRow,
  NotificationDeliveryStatus,
  NotificationDeliveryStatusFilter,
} from '../api/notification-deliveries';

/**
 * The deliveries surfaces' vocabulary (FR-49, FR-51, AC-53, AC-55). Labels and
 * derivations live here so the grid, the drawer, the panel and their tests read
 * one spelling; no view composes one.
 */

export const DELIVERY_KIND_LABELS: Readonly<Record<NotificationDeliveryKind, string>> = {
  announce: 'Announce',
  reminder: 'Reminder',
  starts: 'Starts',
  last: 'Last',
  change: 'Change notice',
};

export function deliveryKindLabel(kind: NotificationDeliveryKind): string {
  return DELIVERY_KIND_LABELS[kind];
}

/**
 * The status cell's word. `pending` and `sending` read as the inline `queued`
 * the page draws; a stored status keeps its own word.
 */
export function deliveryStatusWord(status: NotificationDeliveryStatus): string {
  return status === 'pending' || status === 'sending' ? 'queued' : status;
}

const ERROR_CODE_LABELS = {
  channel_unconfigured: 'channel unconfigured',
  transport_unavailable: 'transport unavailable',
  provider_rejected: 'provider rejected',
} as const;

const SKIP_REASON_LABELS = {
  channel_blocked: 'channel blocked',
  event_muted: 'event muted',
  period_muted: 'period muted',
  cadence_filtered: 'cadence filtered',
  no_template: 'no template',
  no_contact: 'no contact',
  event_suppressed: 'event suppressed',
  occurrence_cancelled: 'occurrence cancelled',
} as const;

/** A failed row whose dead-lettered code a retry can fix (FR-45, FR-53). */
export function isRetryableFailure(row: NotificationDeliveryRow): boolean {
  return row.status === 'failed' && row.lastErrorCode === 'transport_unavailable';
}

/**
 * A sent delivery offers replay one at a time (FR-52). A `change` notice never
 * does: it describes a change at a moment, and a later copy states something
 * false.
 */
export function isReplayableDelivery(row: NotificationDeliveryRow): boolean {
  return row.status === 'sent' && row.kind !== 'change';
}

/** A failed row a retry cannot fix: a rejected destination or no provider. */
export function isTerminalFailure(row: NotificationDeliveryRow): boolean {
  return row.status === 'failed' && !isRetryableFailure(row);
}

/**
 * The status cell's second line: a failure's code and whether it is retryable,
 * a skip's reason, or the queued state's own note. A sent row has none.
 */
export function deliveryStatusDetail(row: NotificationDeliveryRow): string | null {
  if (row.status === 'failed') {
    const code = row.lastErrorCode ? ERROR_CODE_LABELS[row.lastErrorCode] : 'failed';
    return isRetryableFailure(row) ? `${code} · retryable` : code;
  }
  if (row.status === 'skipped' && row.skipReason) {
    return SKIP_REASON_LABELS[row.skipReason];
  }
  if (row.status === 'pending') return 'not yet due';
  if (row.status === 'sending') return 'in flight';
  return null;
}

/** The read mark a sent row carries; a non-sent row has no message to read. */
export function deliveryReadState(row: NotificationDeliveryRow): 'Read' | 'Unread' | null {
  if (row.status !== 'sent') return null;
  // A guardian-routed delivery has no message of the member's own, so there is
  // no read mark to report; it is not an unread message of theirs (FR-51).
  if (row.routedVia === 'guardian') return null;
  return row.readAt === null ? 'Unread' : 'Read';
}

export interface DeliveryStatusFilterOption {
  readonly id: NotificationDeliveryStatusFilter;
  readonly label: string;
}

/**
 * The status select's list. `Retryable failures (N)` carries the summary's own
 * `retryableFailed` count (FR-49); the two derived values are served by the
 * list read and are never stored statuses.
 */
export function deliveryStatusFilterOptions(
  retryableFailed: number,
): readonly DeliveryStatusFilterOption[] {
  return [
    { id: 'sent', label: 'Sent' },
    { id: 'skipped', label: 'Skipped' },
    { id: 'failed', label: 'Failed' },
    { id: 'queued', label: 'Queued' },
    { id: 'retryable', label: `Retryable failures (${retryableFailed})` },
  ];
}

/** The four channel chips, in the rail's own order, plus the all-channels chip. */
export const DELIVERY_CHANNELS: readonly NotificationDeliveryChannel[] = [
  'email',
  'sms',
  'whatsapp',
];

/** The total the `All` chip carries: the summary's four counts partition it. */
export function summaryTotal(counts: {
  readonly sent: number;
  readonly skipped: number;
  readonly failed: number;
  readonly queued: number;
}): number {
  return counts.sent + counts.skipped + counts.failed + counts.queued;
}

/** The channel's own total, over the same four partition counts. */
export function channelTotal(counts: {
  readonly sent: number;
  readonly skipped: number;
  readonly failed: number;
  readonly queued: number;
}): number {
  return summaryTotal(counts);
}

/** The panel meta: `N of T in view · R retryable · K terminal` (FR-49). */
export function deliveriesPanelMeta(
  shown: number,
  total: number,
  retryable: number,
  terminal: number,
): string {
  return `${shown} of ${total.toLocaleString()} in view · ${retryable} retryable · ${terminal} terminal`;
}

/**
 * The head's range line: the two UTC dates, the three delivery channels and the
 * population. `formatRange` is the date-and-time preference's own range.
 */
export function deliveriesRangeMeta(
  from: string,
  to: string,
  total: number,
  formatRange: (from: string | null | undefined, to: string | null | undefined) => string,
): string {
  const deliveries = total === 1 ? '1 delivery' : `${total.toLocaleString()} deliveries`;
  return `${formatRange(from, to)} (UTC) · email, SMS and WhatsApp · ${deliveries}`;
}

/** The failed tile's sub-line: `12 retryable · 4 terminal`. */
export function failedTileSubLine(retryable: number, terminal: number): string {
  return `${retryable} retryable · ${terminal} terminal`;
}

/** The drawer group's one verb, always naming its reach (FR-53). */
export function retryGroupLabel(retryable: number): string {
  return `Retry the retryable failures (${retryable})`;
}

export interface MemberDeliveryGroup {
  readonly eventId: string;
  readonly eventName: string;
  /** Newest first, as the read returned them. */
  readonly rows: readonly NotificationDeliveryRow[];
  readonly retryable: readonly NotificationDeliveryRow[];
  readonly terminal: readonly NotificationDeliveryRow[];
  /** The newest row's instant, the group's ordering key. */
  readonly newestAt: string;
}

/**
 * Group one member's deliveries by event (FR-51): groups ordered by their newest
 * row, rows newest first, and the retryable/terminal split each group's verb
 * needs. Re-running over an appended page regroups the whole history, so a group
 * that gains an older row keeps its newest-first order.
 */
export function groupDeliveriesByEvent(
  rows: readonly NotificationDeliveryRow[],
): readonly MemberDeliveryGroup[] {
  const groups = new Map<string, NotificationDeliveryRow[]>();
  for (const row of rows) {
    const current = groups.get(row.eventId);
    if (current) current.push(row);
    else groups.set(row.eventId, [row]);
  }
  return [...groups.entries()]
    .map(([eventId, eventRows]) => {
      const ordered = [...eventRows].sort(
        (left, right) =>
          Date.parse(right.createdAt) - Date.parse(left.createdAt) ||
          right.id.localeCompare(left.id),
      );
      return {
        eventId,
        eventName: ordered[0]?.eventName ?? '',
        rows: ordered,
        retryable: ordered.filter(isRetryableFailure),
        terminal: ordered.filter(isTerminalFailure),
        newestAt: ordered[0]?.createdAt ?? '',
      };
    })
    .sort(
      (left, right) =>
        Date.parse(right.newestAt) - Date.parse(left.newestAt) ||
        left.eventName.localeCompare(right.eventName),
    );
}

/** The retry dialog's view: what it counts, names and sends. */
export interface RetryScope {
  /** The retryable rows the dialog defaults to when no explicit selection exists. */
  readonly retryable: readonly NotificationDeliveryRow[];
  /** Terminal failures named and excluded, never sent (FR-53). */
  readonly terminal: readonly NotificationDeliveryRow[];
}

/** The channels the chosen rows span, in the rail's order. */
export function deliveryChannelsOf(
  rows: readonly NotificationDeliveryRow[],
): readonly NotificationDeliveryChannel[] {
  const present = new Set(rows.map((row) => row.channel));
  return DELIVERY_CHANNELS.filter((channel) => present.has(channel));
}

/** `140 retryable - 100 per call, batch 1 of 2` (FR-53, AC-57). */
export function batchStatement(count: number, cap: number): string {
  const batches = Math.max(1, Math.ceil(count / cap));
  return `${count} retryable - ${cap} per call, batch 1 of ${batches}`;
}

/** The dialog's batches, each at most the cap; the caller runs them in order. */
export function batchIds<T>(ids: readonly T[], cap: number): readonly (readonly T[])[] {
  const batches: T[][] = [];
  for (let index = 0; index < ids.length; index += cap) {
    batches.push(ids.slice(index, index + cap));
  }
  return batches;
}

/**
 * The drawer's preferences summary: both live counts and the earliest end
 * (FR-51). It never names a cadence: the drawer carries no cadence line.
 */
export function preferenceSummaryLine(
  mutes: readonly NotificationPreferenceRow[],
  blocks: readonly NotificationPreferenceRow[],
  formatDate: (value: string | null | undefined) => string,
): string {
  const total = mutes.length + blocks.length;
  if (total === 0) return 'No live mutes or blocks';
  const parts = [
    `${mutes.length} ${mutes.length === 1 ? 'mute' : 'mutes'}`,
    `${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'}`,
  ];
  const earliest = [...mutes, ...blocks]
    .map((row) => row.expiresAt)
    .sort((left, right) => Date.parse(left) - Date.parse(right))[0];
  return `${parts.join(' · ')} — next ends ${earliest ? formatDate(earliest) : '—'}`;
}

/**
 * A mute or block's authorisation indicator (FR-51, AC-55): the create event's
 * pair reads `via In person` / `via By phone`; otherwise the source word, the
 * officer's row reading `Officer` and the member's own `Self-service`.
 */
export function preferenceAuthorisationLabel(row: NotificationPreferenceRow): string {
  if (row.authorisedVia === 'in_person') return 'via In person';
  if (row.authorisedVia === 'phone') return 'via By phone';
  if (row.authorisedVia === 'ussd_code') return 'via USSD code';
  return row.source === 'admin' ? 'Officer' : 'Self-service';
}

/** The mute's scope with its narrowed kinds: `Sunday Service · Announcements only`. */
export function muteScopeLine(
  row: NotificationPreferenceRow,
  kindLabels: Readonly<Record<'announce' | 'reminder' | 'starts' | 'last', string>>,
): string {
  const scope = row.scope ?? '—';
  if (!row.kinds || row.kinds.length === 0) return scope;
  return `${scope} · ${row.kinds.map((kind) => kindLabels[kind]).join(', ')} only`;
}
