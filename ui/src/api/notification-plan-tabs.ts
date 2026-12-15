import { ApiError } from './errors';
import { gatewayRequest, gatewayRequestRaw } from './gateway';
import type {
  NotificationDeliveryKind,
  NotificationDeliveryList,
  NotificationDeliveryStatusFilter,
} from './notification-deliveries';
import type { NotificationPlan } from './notification-plans';

/**
 * The plan page's three follow-on tabs' wire reads and design writes (AC-92;
 * FR-19, FR-22, FR-49, FR-53).
 *
 * The deliveries log and the change-notice history are the two plan-scoped
 * reads the U4a wire gate added; the designs ride the plan read already, and
 * only their reach read and the three write verbs are new here. The PUT and
 * DELETE answer `201` with the whole plan detail - the same shape `GET
 * …/notification-plan` serves - so a write's revision is the response's, never
 * a second read's guess.
 */

export interface PlanDeliveryQuery {
  readonly kind?: NotificationDeliveryKind;
  readonly status?: NotificationDeliveryStatusFilter;
  readonly q?: string;
  readonly cursor?: string;
}

function planPath(eventId: string): string {
  return `/gateway/v1/events/${encodeURIComponent(eventId)}/notification-plan`;
}

export function planDeliveriesPath(eventId: string): string {
  return `${planPath(eventId)}/deliveries`;
}

export function planChangeNoticesPath(eventId: string): string {
  return `${planPath(eventId)}/change-notices`;
}

export function planDesignPath(eventId: string, key: string): string {
  return `${planPath(eventId)}/designs/${encodeURIComponent(key)}`;
}

export function planDesignReachPath(eventId: string, key: string): string {
  return `${planDesignPath(eventId, key)}/reach`;
}

function deliveryQueryString(query: PlanDeliveryQuery): string {
  const params = new URLSearchParams();
  for (const key of ['kind', 'status', 'q', 'cursor'] as const) {
    const value = query[key];
    if (value !== undefined && value !== '') params.set(key, value);
  }
  const rendered = params.toString();
  return rendered ? `?${rendered}` : '';
}

/** `GET …/notification-plan/deliveries`: the plan's log, newest first (AC-92). */
export async function listPlanDeliveries(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  query: PlanDeliveryQuery = {},
  signal?: AbortSignal,
): Promise<NotificationDeliveryList> {
  const result = await gatewayRequest<NotificationDeliveryList>(
    baseUrl,
    `${planDeliveriesPath(eventId)}${deliveryQueryString(query)}`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The plan deliveries response was empty.');
  return {
    items: [...(result.items ?? [])],
    ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
  };
}

/** One change notice's row: the newest 50, no pager this round (AC-92). */
export interface NotificationChangeNoticeRow {
  readonly id: string;
  readonly occurrenceDate: string;
  readonly title: string;
  /** Derived at read: a `with_plan` notice sends on the plan's tick. */
  readonly timing: 'now' | 'with_plan';
  readonly status: 'scheduled' | 'fanning_out' | 'sent' | 'cancelled' | 'failed';
  /** Recipients reached per channel, the inbox being written copies. */
  readonly counts: {
    readonly inbox: number;
    readonly email: number;
    readonly whatsapp: number;
    readonly sms: number;
  };
  /** The instance's audience; the denominator the counts sit over. */
  readonly recipients: number;
  readonly reason: string | null;
  readonly author: string;
  readonly sentAt: string;
}

export interface NotificationChangeNoticeList {
  readonly notices: readonly NotificationChangeNoticeRow[];
}

/** `GET …/notification-plan/change-notices`: newest first, the newest 50. */
export async function listPlanChangeNotices(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  signal?: AbortSignal,
): Promise<NotificationChangeNoticeList> {
  const result = await gatewayRequest<NotificationChangeNoticeList>(
    baseUrl,
    planChangeNoticesPath(eventId),
    { sessionToken, signal },
  );
  return { notices: [...(result?.notices ?? [])] };
}

/** The sends a design change would re-point (FR-22): the confirmation's ceiling. */
export interface PlanDesignReach {
  readonly futureSendCount: number;
}

/** `GET …/designs/{key}/reach`: up to N future sends. */
export async function getPlanDesignReach(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  key: string,
  signal?: AbortSignal,
): Promise<PlanDesignReach> {
  const result = await gatewayRequest<PlanDesignReach>(baseUrl, planDesignReachPath(eventId, key), {
    sessionToken,
    signal,
  });
  if (!result) throw new ApiError(500, 'The design reach response was empty.');
  return result;
}

/**
 * `PUT …/designs/{key}` with the image bytes: the body is the file itself, so
 * the request is raw and the answer is the plan detail the write produced.
 */
export async function uploadPlanDesign(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  key: string,
  file: Blob,
): Promise<NotificationPlan> {
  const response = await gatewayRequestRaw(baseUrl, planDesignPath(eventId, key), {
    method: 'PUT',
    body: file,
    contentType: file.type,
    sessionToken,
    accept: 'application/json',
  });
  return (await response.json()) as NotificationPlan;
}

/** `PUT …/designs/{key}` with `{"none": true}`: the explicit-none marker. */
export async function markPlanDesignNone(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  key: string,
): Promise<NotificationPlan> {
  const result = await gatewayRequest<NotificationPlan>(baseUrl, planDesignPath(eventId, key), {
    method: 'PUT',
    sessionToken,
    body: { none: true },
  });
  if (!result) throw new ApiError(500, 'The design marker response was empty.');
  return result;
}

/** `DELETE …/designs/{key}`: remove the entry and write the next revision. */
export async function removePlanDesign(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  key: string,
): Promise<NotificationPlan> {
  const result = await gatewayRequest<NotificationPlan>(baseUrl, planDesignPath(eventId, key), {
    method: 'DELETE',
    sessionToken,
  });
  if (!result) throw new ApiError(500, 'The design removal response was empty.');
  return result;
}
