import { ApiError } from './errors';
import { gatewayRequest } from './gateway';
import type { NotificationChannel, NotificationSlotKind } from './notification-templates';

/**
 * The plans surface's wire shapes (`openapi.json`: `NotificationPlanList`,
 * `NotificationPlan`, `NotificationCancelResult`, the suppression list).
 *
 * The landing's rows and the plan page's read are two shapes of the same
 * facts (FR-97, FR-49): the landing resolves the plan's state and its next
 * send per event, and the plan read carries the whole plan for one event,
 * including the derived **coverage** state (FR-99).
 *
 * Two wire gates live here too: the cancel's required reason and the notices it
 * names (FR-18), and the acknowledgement a deferred `starts` needs (FR-46) with
 * the plan read's stored one.
 */

export type NotificationPlanState = 'in_force' | 'not_revised' | 'cancelled';

/** The instance kinds a plan can carry; `change` is a change notice (FR-19). */
export type NotificationPlanInstanceKind = NotificationSlotKind | 'change';

export type NotificationPlanInstanceStatus =
  'scheduled' | 'fanning_out' | 'sent' | 'cancelled' | 'failed';

/** The closed cancellation-code set (FR-9, FR-90, FR-96). */
export type NotificationPlanCancellationCode =
  'occurrence_cancelled' | 'kind_suppressed' | 'slot_suppressed' | 'plan_cancelled';

/**
 * FR-99: the event's **derived** coverage - never stored, computed at read.
 * `covered` when a revision is in force; `held` when an offerable match exists
 * and an opening's structural checks would refuse it; `waiting` when a match
 * exists but no revision is in force; `uncovered` when no head scope selects
 * the event.
 */
export type NotificationCoverage = 'covered' | 'held' | 'waiting' | 'uncovered';

/**
 * Why the coverage state is what it is (FR-80, FR-99): the three held reasons -
 * the two structural opening faults plus the event-level fact a series
 * unarchive holds on - and the three waiting reasons, which are FR-80's caption
 * branches.
 */
export type NotificationCoverageReason =
  | 'duplicate_slot_time'
  | 'cadence_too_coarse'
  | 'event_has_no_future_occurrence'
  | 'template_not_ready'
  | 'template_archived'
  | 'template_ready_to_open';

/** The typed acknowledgement FR-46 records when a `starts` send would defer. */
export interface NotificationAcknowledgement {
  readonly note: string;
}

/**
 * Mirrors `notificationOpenedPlanSchema` (FR-98): the summary a publish carries
 * when its activating save opened the plan - the frozen template, plan revision
 * 1, the instances it materialised and the SMS reach the act committed.
 */
export interface NotificationOpenedPlan {
  readonly templateId: string;
  readonly templateName: string;
  readonly templateRevision: number;
  readonly revision: number;
  readonly instanceCount: number;
  readonly smsReach: number;
}

/** One landing row: one active event, left-joined to its plan (FR-97). */
export interface NotificationPlanListRow {
  readonly eventId: string;
  readonly eventName: string;
  /** The event's cycle, when it has one; the next occurrence otherwise. */
  readonly eventCycle: string | null;
  readonly nextOccurrence: string | null;
  readonly state: NotificationPlanState;
  /** The in-force or cancelled instant, the chip's date. */
  readonly statusAt: string | null;
  /** The template record's live name and description beside the frozen revision. */
  readonly templateName: string | null;
  readonly templateDescription: string | null;
  readonly templateRevision: number | null;
  readonly nextSendAt: string | null;
  readonly nextSendKind: NotificationPlanInstanceKind | null;
  readonly audienceCount: number;
}

export interface NotificationPlanList {
  readonly items: readonly NotificationPlanListRow[];
  readonly total: number;
}

/** The frozen pair, named by the template record's live labels (FR-12). */
export interface NotificationPlanTemplate {
  readonly id: string;
  readonly revision: number;
  readonly name: string;
  readonly description: string;
}

/** A template the event's scope selects, with the readiness the pick reads (FR-79). */
export interface NotificationPlanMatchingTemplate {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly archived: boolean;
  /** The newest ready revision; null when the template has none. */
  readonly readyRevision: number | null;
}

/** A slot's design resolution against the plan revision's own design set (FR-22). */
export type NotificationPlanDesignResolution =
  'own' | 'explicit_none' | 'plan_default' | 'text_only';

export interface NotificationPlanSlot {
  readonly slotId: string;
  readonly kind: NotificationSlotKind;
  readonly anchor: 'revision' | 'event_start' | 'event_end' | 'occurrence_start' | 'occurrence_end';
  readonly offsetMinutes: number;
  readonly sortOrder: number;
  readonly positionInKind: number | null;
  readonly kindCount: number | null;
  /** Present on a later slot of a kind: the key its design hangs on (FR-22). */
  readonly designKey?: string;
  readonly designResolution?: NotificationPlanDesignResolution;
}

export interface NotificationPlanInstance {
  readonly id: string;
  readonly planId: string;
  readonly kind: NotificationPlanInstanceKind;
  readonly revision: number;
  readonly occurrenceDate: string | null;
  readonly occurrenceVenue?: string | null;
  readonly memberNo?: string | null;
  readonly memberName?: string | null;
  readonly sendAt: string;
  readonly deliveryAt: string | null;
  readonly status: NotificationPlanInstanceStatus;
  readonly recipientCount: number;
  readonly sentCount: number;
  readonly skippedCount: number;
  readonly failedCount: number;
  readonly inboxSkipped: boolean;
  /** The change notice this instance carries; null for a slot instance (FR-19). */
  readonly noticeId: string | null;
  readonly cancellationCode: NotificationPlanCancellationCode | null;
  readonly cancellationReason: string | null;
  readonly cancelledAt: string | null;
  readonly cancelledBy: string | null;
}

export interface NotificationPlanRevision {
  readonly revision: number;
  readonly status: 'in_force' | 'superseded' | 'cancelled';
  readonly templateId: string;
  readonly templateRevision: number;
  readonly madeInForceAt: string | null;
  readonly madeInForceBy: string | null;
  readonly cancelledAt: string | null;
  readonly cancelledBy: string | null;
  /** FR-18: the reason the plan was cancelled, on the cancel stamp. */
  readonly cancelReason: string | null;
  /** FR-46: the acknowledgement this revision carries, when one was required. */
  readonly acknowledgement: NotificationAcknowledgement | null;
}

/** One design of a revision's design set; a `design` carries its file (FR-22, 0043). */
export interface NotificationPlanDesign {
  readonly key: string;
  readonly state: 'design' | 'explicit_none';
  readonly contentType?: 'image/webp' | 'image/jpeg' | 'image/png';
  readonly byteSize?: number;
  readonly sha256?: string;
  readonly url?: string;
  readonly uploadedAt?: string;
}

/** A revision's design set: the plan's own designs, one entry per key (FR-22). */
export interface NotificationPlanDesignSet {
  readonly revision: number;
  readonly designs: readonly NotificationPlanDesign[];
}

/** The plan read (FR-12, FR-46, FR-63, FR-82, FR-97, FR-99). */
export interface NotificationPlan {
  readonly planId: string | null;
  readonly eventId: string;
  readonly revision: number;
  readonly status: NotificationPlanState;
  readonly template: NotificationPlanTemplate | null;
  readonly matchingTemplates: readonly NotificationPlanMatchingTemplate[];
  /**
   * FR-99: the derived coverage and the reason it holds. `null` while a
   * cancelled plan reads its plan state - a cancel is the officer's own answer,
   * never an absence of coverage.
   */
  readonly coverage: NotificationCoverage | null;
  readonly coverageReason: NotificationCoverageReason | null;
  /** The newest ready revision of the frozen template, when newer than the frozen one. */
  readonly newerReadyRevision: number | null;
  /** FR-46: the current revision's acknowledgement, when one was required. */
  readonly acknowledgement: NotificationAcknowledgement | null;
  readonly slots: readonly NotificationPlanSlot[];
  readonly instances: readonly NotificationPlanInstance[];
  /** FR-22: each revision's design set, newest last. */
  readonly designSets: readonly NotificationPlanDesignSet[];
  readonly revisions: readonly NotificationPlanRevision[];
}

/** One queued change notice the cancel stopped and named (FR-18). */
export interface NotificationCancelledNotice {
  readonly id: string;
  /** The occurrence date the notice was for; empty when it names none. */
  readonly date: string;
  readonly title: string;
  /** The instant the notice would have sent. */
  readonly instant: string;
}

export interface NotificationCancelResult {
  readonly planId: string;
  readonly revision: number;
  readonly status: 'cancelled';
  readonly cancelledAt: string;
  readonly cancelledInstances: number;
  /** FR-18: the officer's reason, stored on the revision's cancel stamp. */
  readonly cancelReason: string;
  /** FR-18: the queued notices the cancel stopped, each one named. */
  readonly cancelledNotices: readonly NotificationCancelledNotice[];
}

/**
 * The revise write: the optional pick and the acknowledgement. N-3's SMS spend
 * guard is the client's own confirmation - the wire carries no `confirmed`
 * field - and the acknowledgement is FR-46's typed note.
 */
export interface ReviseNotificationPlanInput {
  readonly templateId?: string;
  /** FR-46: required when a `starts` send instant is deferred. */
  readonly acknowledgement?: NotificationAcknowledgement;
}

/** One live suppression (FR-90): a kind, a slot or a channel. */
export interface NotificationSuppression {
  readonly id: string;
  readonly eventId: string;
  readonly axis: 'kind' | 'slot' | 'channel';
  readonly kind: NotificationSlotKind | null;
  readonly positionInKind: number | null;
  readonly channel: Exclude<NotificationChannel, 'ussd'> | null;
  readonly note: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly revokedBy: string | null;
  readonly revokedAt: string | null;
}

export interface NotificationSuppressionList {
  readonly suppressions: readonly NotificationSuppression[];
}

/**
 * The body a control write carries (N-5, FR-90). The axes are a closed set:
 * a `kind` names one of the four kinds, a `slot` names its kind and its 1-based
 * position in that kind (never a slot id, so it survives a revision), and a
 * `channel` names one delivery channel - `ussd` is the inbox, not a channel.
 * The note is optional and capped at 280 characters by the API.
 */
export interface NotificationSuppressionInput {
  readonly axis: 'kind' | 'slot' | 'channel';
  readonly kind?: NotificationSlotKind;
  readonly positionInKind?: number;
  readonly channel?: Exclude<NotificationChannel, 'ussd'>;
  readonly note?: string;
}

/** A revoke's answer: the row and the instant it stopped applying (FR-90). */
export interface NotificationSuppressionRevoke {
  readonly id: string;
  readonly revokedAt: string;
}

export const NOTIFICATION_PLANS_PATH = '/gateway/v1/notification-plans';

export function notificationPlanPath(eventId: string): string {
  return `/gateway/v1/events/${encodeURIComponent(eventId)}/notification-plan`;
}

export function notificationPlanRevisionsPath(eventId: string): string {
  return `${notificationPlanPath(eventId)}/revisions`;
}

export function notificationPlanReFreezePath(eventId: string): string {
  return `${notificationPlanPath(eventId)}/re-freeze`;
}

export function notificationPlanCancelPath(eventId: string): string {
  return `${notificationPlanPath(eventId)}/cancel`;
}

export function notificationSuppressionsPath(eventId: string): string {
  return `/gateway/v1/events/${encodeURIComponent(eventId)}/notification-suppressions`;
}

export function notificationSuppressionPath(eventId: string, id: string): string {
  return `${notificationSuppressionsPath(eventId)}/${encodeURIComponent(id)}`;
}

/**
 * `GET /v1/notification-plans?q=`: one row per active event, left-joined to its
 * plan. The search resolves server-side; the state chips are the client's, over
 * the rows it got back (FR-97).
 */
export async function listNotificationPlans(
  baseUrl: string,
  sessionToken: string,
  options: { readonly q?: string; readonly signal?: AbortSignal } = {},
): Promise<NotificationPlanList> {
  const params = new URLSearchParams();
  const q = options.q?.trim();
  if (q) params.set('q', q);
  const path =
    params.size === 0 ? NOTIFICATION_PLANS_PATH : `${NOTIFICATION_PLANS_PATH}?${params.toString()}`;

  const result = await gatewayRequest<NotificationPlanList>(baseUrl, path, {
    sessionToken,
    signal: options.signal,
  });
  if (!result) throw new ApiError(500, 'The plans response was empty.');
  return { items: [...(result.items ?? [])], total: result.total ?? 0 };
}

/** `GET /v1/events/{eventId}/notification-plan`: the whole plan for one event. */
export async function getNotificationPlan(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  signal?: AbortSignal,
): Promise<NotificationPlan> {
  const result = await gatewayRequest<NotificationPlan>(baseUrl, notificationPlanPath(eventId), {
    sessionToken,
    signal,
  });
  if (!result) throw new ApiError(500, 'The plan response was empty.');
  return result;
}

/** `POST …/notification-plan/revisions`: make a revision in force (FR-17). */
export async function reviseNotificationPlan(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  input: ReviseNotificationPlanInput = {},
): Promise<NotificationPlan> {
  const result = await gatewayRequest<NotificationPlan>(
    baseUrl,
    notificationPlanRevisionsPath(eventId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The revised plan response was empty.');
  return result;
}

/** `POST …/notification-plan/re-freeze`: adopt the newest ready revision (FR-82). */
export async function reFreezeNotificationPlan(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
): Promise<NotificationPlan> {
  const result = await gatewayRequest<NotificationPlan>(
    baseUrl,
    notificationPlanReFreezePath(eventId),
    { method: 'POST', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The re-frozen plan response was empty.');
  return result;
}

/**
 * `POST …/notification-plan/cancel`: the reason is required (FR-18) and the
 * response names the queued notices the cancel stopped.
 */
export async function cancelNotificationPlan(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  reason: string,
): Promise<NotificationCancelResult> {
  const result = await gatewayRequest<NotificationCancelResult>(
    baseUrl,
    notificationPlanCancelPath(eventId),
    { method: 'POST', sessionToken, body: { reason } },
  );
  if (!result) throw new ApiError(500, 'The cancelled plan response was empty.');
  return result;
}

/** `GET /v1/events/{eventId}/notification-suppressions`: the live controls (FR-90). */
export async function listNotificationSuppressions(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  signal?: AbortSignal,
): Promise<NotificationSuppressionList> {
  const result = await gatewayRequest<NotificationSuppressionList>(
    baseUrl,
    notificationSuppressionsPath(eventId),
    { sessionToken, signal },
  );
  return { suppressions: [...(result?.suppressions ?? [])] };
}

/**
 * `POST …/notification-suppressions`: add one control (FR-90). The API answers
 * `422 suppression_invalid` for a value outside the closed sets and
 * `409 event_archived` for a read-only event; the caller renders the problem.
 */
export async function createNotificationSuppression(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  input: NotificationSuppressionInput,
): Promise<NotificationSuppression> {
  const result = await gatewayRequest<NotificationSuppression>(
    baseUrl,
    notificationSuppressionsPath(eventId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The suppression response was empty.');
  return result;
}

/**
 * `DELETE …/notification-suppressions/{id}`: revoke, never delete (FR-90). A
 * second revoke answers `409 suppression_revoked`.
 */
export async function revokeNotificationSuppression(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  id: string,
): Promise<NotificationSuppressionRevoke> {
  const result = await gatewayRequest<NotificationSuppressionRevoke>(
    baseUrl,
    notificationSuppressionPath(eventId, id),
    { method: 'DELETE', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The revoke response was empty.');
  return result;
}
