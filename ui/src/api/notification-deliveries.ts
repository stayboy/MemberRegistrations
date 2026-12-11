import { ApiError } from './errors';
import { gatewayRequest } from './gateway';

/**
 * The deliveries surface's wire shapes (`openapi.json`: `NotificationDeliveryList`,
 * `NotificationDeliveryRow`, `NotificationSummary`, the retry and replay results).
 *
 * The grid and a member's Deliveries tab share one row shape (FR-49, FR-51): the
 * member named beside the number, the event named beside its id, the instance
 * `kind`, and the message's `readAt` on a sent row. The destination is always
 * masked - the officer traces a failure to the person, never to a contact value
 * (FR-35, AC-53).
 */

/** The five stored statuses. */
export type NotificationDeliveryStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';

/**
 * The status select's values: the five stored statuses plus the two **derived**
 * filters (`queued` = pending ∪ sending; `retryable` = failed with
 * `transport_unavailable`). A derived value is never a row's own status.
 */
export type NotificationDeliveryStatusFilter = NotificationDeliveryStatus | 'queued' | 'retryable';

export type NotificationDeliveryChannel = 'email' | 'sms' | 'whatsapp';

/** The instance kinds a delivery row can carry; `change` is a change notice. */
export type NotificationDeliveryKind = 'announce' | 'reminder' | 'starts' | 'last' | 'change';

/** Every reason a row never reached a provider (N-14, FR-9, FR-96). */
export type NotificationSkipReason =
  | 'channel_blocked'
  | 'event_muted'
  | 'period_muted'
  | 'cadence_filtered'
  | 'no_template'
  | 'no_contact'
  | 'event_suppressed'
  | 'occurrence_cancelled';

export type NotificationDeliveryErrorCode =
  'channel_unconfigured' | 'transport_unavailable' | 'provider_rejected';

export interface NotificationDeliveryRow {
  readonly id: string;
  readonly instanceId: string;
  readonly memberId: string;
  readonly memberNo: string;
  readonly displayName: string;
  readonly eventId: string;
  readonly eventName: string;
  readonly kind: NotificationDeliveryKind;
  readonly channel: NotificationDeliveryChannel;
  readonly routedVia: 'own' | 'guardian';
  readonly contactId: string | null;
  readonly destinationMasked: string | null;
  readonly status: NotificationDeliveryStatus;
  readonly skipReason: NotificationSkipReason | null;
  readonly attempts: number;
  readonly lastErrorCode: NotificationDeliveryErrorCode | null;
  readonly sentAt: string | null;
  readonly createdAt: string;
  /** The member's read instant on the message a sent row recorded (FR-51). */
  readonly readAt: string | null;
}

export interface NotificationDeliveryList {
  readonly items: readonly NotificationDeliveryRow[];
  readonly nextCursor?: string;
}

export interface NotificationCounts {
  readonly sent: number;
  readonly skipped: number;
  readonly failed: number;
  readonly queued: number;
}

export interface NotificationChannelCounts extends NotificationCounts {
  readonly channel: NotificationDeliveryChannel;
}

export interface NotificationSummary {
  readonly from: string;
  readonly to: string;
  readonly overall: NotificationCounts;
  /** A sub-count of `failed`, never a fifth partition member (FR-49). */
  readonly retryableFailed: number;
  readonly channels: readonly NotificationChannelCounts[];
}

/** The new row a replay writes; the original is untouched (FR-52). */
export interface NotificationReplayResult extends NotificationDeliveryRow {
  readonly replayOf: string;
}

export interface NotificationBulkRetryRow {
  readonly id: string;
  readonly outcome: 'retried' | 'refused';
  readonly reason: 'delivery_not_failed' | 'delivery_not_retryable' | 'not_found' | null;
}

export interface NotificationBulkRetryResult {
  readonly retried: number;
  readonly refused: number;
  readonly results: readonly NotificationBulkRetryRow[];
}

export interface NotificationDigestResult {
  readonly recipient: string;
  readonly failureCount: number;
  readonly sentAt: string;
}

/** The list read's filters; an absent value is not sent at all. */
export interface NotificationDeliveryQuery {
  readonly channel?: NotificationDeliveryChannel;
  readonly status?: NotificationDeliveryStatusFilter;
  readonly q?: string;
  readonly from?: string;
  readonly to?: string;
  readonly cursor?: string;
}

function memberPath(memberNo: string): string {
  return `/gateway/v1/members/${encodeURIComponent(memberNo)}`;
}

function queryString(query: NotificationDeliveryQuery): string {
  const params = new URLSearchParams();
  for (const key of ['channel', 'status', 'q', 'from', 'to', 'cursor'] as const) {
    const value = query[key];
    if (value !== undefined && value !== '') params.set(key, value);
  }
  const rendered = params.toString();
  return rendered ? `?${rendered}` : '';
}

/** `GET /v1/notification-deliveries`: the cross-event grid, scoped by range (FR-49). */
export async function listNotificationDeliveries(
  baseUrl: string,
  sessionToken: string,
  query: NotificationDeliveryQuery = {},
  signal?: AbortSignal,
): Promise<NotificationDeliveryList> {
  const result = await gatewayRequest<NotificationDeliveryList>(
    baseUrl,
    `/gateway/v1/notification-deliveries${queryString(query)}`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The deliveries response was empty.');
  return {
    items: [...(result.items ?? [])],
    ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
  };
}

/** `GET /v1/members/{memberNo}/notification-deliveries`: one member's full history. */
export async function listMemberNotificationDeliveries(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  options: {
    readonly cursor?: string;
    /** The same stored/derived status filter the grid accepts (FR-51). */
    readonly status?: NotificationDeliveryStatusFilter;
  } = {},
  signal?: AbortSignal,
): Promise<NotificationDeliveryList> {
  const params = new URLSearchParams();
  if (options.cursor) params.set('cursor', options.cursor);
  if (options.status) params.set('status', options.status);
  const query = params.toString();
  const result = await gatewayRequest<NotificationDeliveryList>(
    baseUrl,
    `${memberPath(memberNo)}/notification-deliveries${query ? `?${query}` : ''}`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The member deliveries response was empty.');
  return {
    items: [...(result.items ?? [])],
    ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
  };
}

/** `GET /v1/notification-summary`: the four counts and the retryable sub-count. */
export async function getNotificationSummary(
  baseUrl: string,
  sessionToken: string,
  range: { readonly from: string; readonly to: string },
  signal?: AbortSignal,
): Promise<NotificationSummary> {
  const params = new URLSearchParams({ from: range.from, to: range.to });
  const result = await gatewayRequest<NotificationSummary>(
    baseUrl,
    `/gateway/v1/notification-summary?${params.toString()}`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The summary response was empty.');
  return { ...result, channels: [...(result.channels ?? [])] };
}

/** `POST /v1/notification-deliveries/{id}/retry`: the audited single retry (FR-45). */
export async function retryNotificationDelivery(
  baseUrl: string,
  sessionToken: string,
  id: string,
): Promise<NotificationDeliveryRow> {
  const result = await gatewayRequest<NotificationDeliveryRow>(
    baseUrl,
    `/gateway/v1/notification-deliveries/${encodeURIComponent(id)}/retry`,
    { method: 'POST', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The retried delivery response was empty.');
  return result;
}

/** `POST /v1/notification-deliveries/retry`: the explicit ids the officer saw (FR-53). */
export async function retryNotificationDeliveries(
  baseUrl: string,
  sessionToken: string,
  ids: readonly string[],
): Promise<NotificationBulkRetryResult> {
  const result = await gatewayRequest<NotificationBulkRetryResult>(
    baseUrl,
    '/gateway/v1/notification-deliveries/retry',
    { method: 'POST', sessionToken, body: { ids: [...ids] } },
  );
  if (!result) throw new ApiError(500, 'The bulk retry response was empty.');
  return { ...result, results: [...(result.results ?? [])] };
}

/** `POST /v1/notification-deliveries/{id}/replay`: one delivery at a time (FR-52). */
export async function replayNotificationDelivery(
  baseUrl: string,
  sessionToken: string,
  id: string,
): Promise<NotificationReplayResult> {
  const result = await gatewayRequest<NotificationReplayResult>(
    baseUrl,
    `/gateway/v1/notification-deliveries/${encodeURIComponent(id)}/replay`,
    { method: 'POST', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The replay response was empty.');
  return result;
}

/** `POST /v1/notification-digest`: the on-demand failure digest (FR-33, AC-51). */
export async function sendNotificationFailureDigest(
  baseUrl: string,
  sessionToken: string,
): Promise<NotificationDigestResult> {
  const result = await gatewayRequest<NotificationDigestResult>(
    baseUrl,
    '/gateway/v1/notification-digest',
    { method: 'POST', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The failure report response was empty.');
  return result;
}
