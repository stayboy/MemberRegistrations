import { ApiError } from './errors';
import { gatewayRequest, gatewayRequestWithMeta } from './gateway';

/**
 * The template library's wire shapes (`openapi.json`:
 * `NotificationTemplateList`, `NotificationTemplateDetail`, …). The list read
 * carries its labels resolved server-side - a scope target's `label` is never
 * composed here (FR-66) - and the detail read carries the head revision's
 * `If-Match` token as its `ETag` (FR-87).
 */

export type NotificationTemplateState = 'draft' | 'ready' | 'archived';
export type NotificationTemplateRevisionState = 'draft' | 'ready' | 'superseded';

/** The six Applies-to target types. `tag` has no entity yet (FR-89). */
export type NotificationScopeTargetType =
  'event' | 'period' | 'audience' | 'venueType' | 'weekday' | 'tag';

export interface NotificationScopeTarget {
  readonly type: NotificationScopeTargetType;
  /** An event/period/audience/tag id; the venue type or the `MON`-`SUN` code. */
  readonly id: string;
  /** Resolved by the server on a read; omitted on a write the client authors. */
  readonly label?: string;
}

/** No include row means global (FR-65); this is not the audience. */
export interface NotificationTemplateScope {
  readonly include: readonly NotificationScopeTarget[];
  readonly exclude: readonly NotificationScopeTarget[];
}

export type NotificationSlotKind = 'announce' | 'reminder' | 'starts' | 'last';

/** The three occurrence trigger kinds (event-occurrence-media Q1-Q3, Q14). */
export type NotificationTriggerKind = 'occurrence_opened' | 'activity_start' | 'media_posted';

/** Every content kind a template revision may carry: the slots plus the triggers. */
export type NotificationContentKind = NotificationSlotKind | NotificationTriggerKind;

export type NotificationSlotAnchor =
  'revision' | 'event_start' | 'event_end' | 'occurrence_start' | 'occurrence_end';

export type NotificationChannel = 'email' | 'whatsapp' | 'sms' | 'ussd';

/** One stored slot; `slotId` is server-assigned and keys a content override (FR-70). */
export interface NotificationTemplateScheduleSlot {
  readonly slotId: string;
  readonly kind: NotificationSlotKind;
  readonly anchor: NotificationSlotAnchor;
  readonly offsetMinutes: number;
}

/** The client's slot write: the stored slot without its server-assigned id. */
export type NotificationTemplateScheduleSlotInput = Omit<
  NotificationTemplateScheduleSlot,
  'slotId'
>;

/**
 * Content by kind and channel, echoed back verbatim on a save: the update
 * replaces the whole revision, so the editor must never send a partial one.
 * U1a does not edit it, so the payloads stay `unknown` to this client.
 */
export interface NotificationTemplateContent {
  readonly kinds: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly slotOverrides?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

/** One library row (FR-77). */
export interface NotificationTemplateListRow {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly state: NotificationTemplateState;
  readonly headRevision: number;
  readonly kinds: readonly NotificationSlotKind[];
  readonly channels: readonly NotificationChannel[];
  readonly scope: NotificationTemplateScope;
  /** Derived at read time from the scope query materialisation uses (FR-66). */
  readonly matchingEventCount: number;
  /** Plans whose frozen revision is this template's newest ready one. */
  readonly inForceCount: number;
  /** Plans still frozen from an older ready revision. */
  readonly inForceOlderRevisionCount: number;
  readonly lastEditedAt: string;
  readonly archivedAt: string | null;
}

export interface NotificationTemplateList {
  readonly items: readonly NotificationTemplateListRow[];
  /** The count of matching rows, independent of any client-side chip filter. */
  readonly total: number;
}

/** One revision in the history, newest first. */
export interface NotificationTemplateRevision {
  readonly revision: number;
  readonly state: NotificationTemplateRevisionState;
  readonly scope: NotificationTemplateScope;
  readonly schedule: readonly NotificationTemplateScheduleSlot[];
  readonly content: NotificationTemplateContent;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
  readonly publishedBy: string | null;
  readonly publishedAt: string | null;
  /** The frozen compiled change summary; null until published (FR-87). */
  readonly publishSummary: string | null;
  /** The officer's publish reason; null until published. */
  readonly publishReason: string | null;
  readonly frozenAt: string | null;
}

export interface NotificationTemplateDetail {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly archivedAt: string | null;
  readonly archivedBy: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
  readonly revisionCount: number;
  readonly headRevision: NotificationTemplateRevision;
  readonly readyRevision: NotificationTemplateRevision | null;
  readonly revisions: readonly NotificationTemplateRevision[];
}

/** The detail body and its `ETag`: the head revision's `If-Match` token. */
export interface NotificationTemplateDetailRead {
  readonly detail: NotificationTemplateDetail;
  readonly etag: string | null;
}

/** One event the Applies-to scope selects (FR-66). */
export interface NotificationTemplateEvent {
  readonly id: string;
  readonly eventNo: string;
  readonly name: string;
  readonly status: 'draft' | 'active' | 'archived';
  readonly nextOccurrence: string | null;
}

export interface NotificationTemplateEventList {
  readonly items: readonly NotificationTemplateEvent[];
  readonly total: number;
}

/** One event whose plan revision is in force from this template (FR-82). */
export interface NotificationTemplateInForceRow {
  readonly eventId: string;
  readonly eventName: string;
  readonly eventStatus: 'draft' | 'active' | 'archived';
  /** The frozen template revision the plan holds. */
  readonly revision: number;
  /** When the plan's revision was made in force, as a UTC instant. */
  readonly inForceSince: string;
}

/**
 * One page of the events in force from a template, newest first. `total` is the
 * page's own length, never a grand total: the server caps a page at 100 and
 * hands a `nextCursor` when anything is left, so a read with a cursor is not
 * "the N plans" and the header says so.
 */
export interface NotificationTemplateInForceList {
  readonly items: readonly NotificationTemplateInForceRow[];
  readonly total: number;
  /** Plans still frozen on a revision older than the newest ready one. */
  readonly olderRevisionCount: number;
  readonly nextCursor?: string;
}

/** One preview block: a slot's render on one content channel (FR-78). */
export interface NotificationTemplatePreviewBlock {
  readonly slotId: string;
  readonly kind: NotificationSlotKind;
  readonly anchor: NotificationSlotAnchor;
  readonly offsetMinutes: number;
  readonly channel: NotificationChannel;
  readonly subject: string | null;
  readonly body: string;
  readonly screens: readonly string[];
  readonly headerMediaUrl: string | null;
  /**
   * The message as it sends, server-escaped and drawn in a sandboxed iframe:
   * rendered HTML on Email, null on the other channels (FR-78).
   */
  readonly html: string | null;
  /**
   * The approved WhatsApp template's name, drawn beside its ordered parameters
   * and header; null on the other channels (FR-78).
   */
  readonly templateName: string | null;
}

/**
 * One slot's resolution against the preview's sample event (FR-78). `resolvedAt`
 * is its first instant as UTC ISO-8601, a past instant included; the pair is
 * null together for the `revision` anchor, and `resolvedAt` alone is null for an
 * occurrence anchor with no live occurrence (`occurrenceCount` 0).
 */
export interface NotificationTemplatePreviewSlot {
  readonly slotId: string;
  readonly resolvedAt: string | null;
  readonly occurrenceCount: number | null;
}

/** One trigger kind rendered for one content channel with sample values (Q14). */
export interface NotificationTemplateTriggerPreviewBlock {
  readonly kind: NotificationTriggerKind;
  readonly channel: NotificationChannel;
  readonly subject: string | null;
  readonly body: string;
  readonly screens: readonly string[];
  readonly html: string | null;
  readonly templateName: string | null;
}

export interface NotificationTemplatePreview {
  readonly revision: number;
  readonly sampleEventId: string | null;
  /** The sample event's series timezone; null when nothing matches the scope. */
  readonly sampleEventTimezone: string | null;
  /** One entry per schedule slot, in schedule order. */
  readonly slots: readonly NotificationTemplatePreviewSlot[];
  readonly blocks: readonly NotificationTemplatePreviewBlock[];
  /** Trigger kinds defined on the revision, rendered with sample values (Q14). */
  readonly triggers?: readonly NotificationTemplateTriggerPreviewBlock[];
  readonly counts: Readonly<{
    audience: number;
    email: number;
    whatsapp: number;
    sms: number;
    ussd: number;
  }>;
  readonly smsSegmentRange: Readonly<{ min: number; max: number }>;
  readonly projectedMemberDateSends?: number;
  readonly memberDateSendWarning?: boolean;
  readonly memberDateSendWarningThreshold?: number;
}

/** The create's whole write: revision 1 as a draft, carrying what the client copied. */
export interface CreateNotificationTemplateInput {
  readonly name: string;
  readonly description: string;
  readonly scope: NotificationTemplateScope;
  readonly schedule?: readonly NotificationTemplateScheduleSlotInput[];
  readonly content?: NotificationTemplateContent;
}

/** The save's whole write: `scope`, `schedule` and `content` replace the revision. */
export interface SaveNotificationTemplateInput {
  readonly name?: string;
  readonly description?: string;
  readonly scope: NotificationTemplateScope;
  readonly schedule: readonly NotificationTemplateScheduleSlotInput[];
  readonly content: NotificationTemplateContent;
}

export interface ListNotificationTemplatesOptions {
  /**
   * Matches the name or description, joined server-side. `state` is
   * deliberately absent: the landing sends one unfiltered read and filters its
   * chips from the rows it got back, so every chip keeps a real count.
   */
  readonly q?: string;
  readonly signal?: AbortSignal;
}

export const NOTIFICATION_TEMPLATES_PATH = '/gateway/v1/notification-templates';
export const NOTIFICATION_TEMPLATE_SCOPE_TYPES: readonly NotificationScopeTargetType[] = [
  'event',
  'period',
  'audience',
  'venueType',
  'weekday',
  'tag',
];

export function notificationTemplatePath(id: string): string {
  return `${NOTIFICATION_TEMPLATES_PATH}/${encodeURIComponent(id)}`;
}

export function notificationTemplatePublishPath(id: string): string {
  return `${notificationTemplatePath(id)}/publish`;
}

export function notificationTemplateArchivePath(id: string): string {
  return `${notificationTemplatePath(id)}/archive`;
}

export function notificationTemplateEventsPath(id: string): string {
  return `${notificationTemplatePath(id)}/events`;
}

export function notificationTemplateInForcePath(id: string, cursor?: string): string {
  const path = `${notificationTemplatePath(id)}/in-force`;
  if (!cursor) return path;
  return `${path}?cursor=${encodeURIComponent(cursor)}`;
}

export function notificationTemplatePreviewPath(
  id: string,
  sampleEventId?: string,
  revision?: number,
): string {
  const path = `${notificationTemplatePath(id)}/preview`;
  const params = new URLSearchParams();
  // The sample is always sent explicitly when one is picked (FR-78); omitting it
  // is the no-sample branch, which the read answers rather than erroring.
  if (sampleEventId) params.set('sampleEventId', sampleEventId);
  if (revision !== undefined) params.set('revision', String(revision));
  return params.size === 0 ? path : `${path}?${params.toString()}`;
}

/**
 * `GET /v1/notification-templates?q=`: one row per template. The query carries
 * `q` only - never `state`, which would collapse every other chip's count.
 */
export async function listNotificationTemplates(
  baseUrl: string,
  sessionToken: string,
  options: ListNotificationTemplatesOptions = {},
): Promise<NotificationTemplateList> {
  const params = new URLSearchParams();
  const q = options.q?.trim();
  if (q) params.set('q', q);
  const path =
    params.size === 0
      ? NOTIFICATION_TEMPLATES_PATH
      : `${NOTIFICATION_TEMPLATES_PATH}?${params.toString()}`;

  const result = await gatewayRequest<NotificationTemplateList>(baseUrl, path, {
    sessionToken,
    signal: options.signal,
  });
  if (!result) throw new ApiError(500, 'The template list response was empty.');
  return { items: [...(result.items ?? [])], total: result.total ?? 0 };
}

/** `GET /v1/notification-templates/{id}`: the record, its head and its history. */
export async function getNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  id: string,
  signal?: AbortSignal,
): Promise<NotificationTemplateDetailRead> {
  const result = await gatewayRequestWithMeta<NotificationTemplateDetail>(
    baseUrl,
    notificationTemplatePath(id),
    { sessionToken, signal },
  );
  if (!result.data) throw new ApiError(500, 'The template response was empty.');
  return { detail: result.data, etag: result.headers.get('ETag') };
}

/** `POST /v1/notification-templates`: revision 1 as a draft. */
export async function createNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  input: CreateNotificationTemplateInput,
): Promise<NotificationTemplateDetail> {
  const result = await gatewayRequest<NotificationTemplateDetail>(
    baseUrl,
    NOTIFICATION_TEMPLATES_PATH,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The created template response was empty.');
  return result;
}

/**
 * `PUT /v1/notification-templates/{id}`: the whole next draft revision,
 * carrying the `If-Match` token of the read it was authored from (FR-87). An
 * absent token is refused `422 if_match_required`, a stale one
 * `409 template_revision_stale`.
 */
export async function saveNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  id: string,
  input: SaveNotificationTemplateInput,
  ifMatch: string,
): Promise<NotificationTemplateDetail> {
  const result = await gatewayRequest<NotificationTemplateDetail>(
    baseUrl,
    notificationTemplatePath(id),
    {
      method: 'PUT',
      sessionToken,
      body: input,
      headers: ifMatch ? { 'If-Match': ifMatch } : undefined,
    },
  );
  if (!result) throw new ApiError(500, 'The saved template response was empty.');
  return result;
}

/** `POST …/publish`: flips the head draft to ready; idempotent when already ready. */
export async function publishNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  id: string,
  input: PublishNotificationTemplateInput,
  ifMatch: string,
): Promise<NotificationTemplateDetail> {
  const result = await gatewayRequest<NotificationTemplateDetail>(
    baseUrl,
    notificationTemplatePublishPath(id),
    {
      method: 'POST',
      sessionToken,
      body: input,
      headers: ifMatch ? { 'If-Match': ifMatch } : undefined,
    },
  );
  if (!result) throw new ApiError(500, 'The published template response was empty.');
  return result;
}

/** The publish body: the officer's required reason, trimmed 1-500 (FR-87). */
export interface PublishNotificationTemplateInput {
  readonly publishReason: string;
}

/** One section of the compiled publish summary, in reading order. */
export type NotificationTemplatePublishSectionId = 'applies-to' | 'schedule' | 'messages';

export interface NotificationTemplatePublishSummarySection {
  readonly id: NotificationTemplatePublishSectionId;
  readonly title: string;
  readonly lines: readonly string[];
}

/** One frozen template revision still serving a plan, and how many hold it. */
export interface NotificationTemplatePublishPlanCount {
  readonly revision: number;
  readonly count: number;
}

/**
 * `GET …/publish-preview` (FR-87): the compiled summary for the head draft
 * against the ready revision it would supersede, and the in-force plan counts
 * the confirmation's consequence line states by revision.
 */
export interface NotificationTemplatePublishPreview {
  readonly templateId: string;
  readonly draftRevision: number;
  readonly baselineRevision: number | null;
  readonly unchanged: boolean;
  /** The text the publish transaction stores frozen. */
  readonly summary: string;
  readonly sections: readonly NotificationTemplatePublishSummarySection[];
  readonly inForce: {
    readonly total: number;
    readonly byRevision: readonly NotificationTemplatePublishPlanCount[];
  };
  readonly projectedMemberDateSends?: number;
  readonly memberDateSendWarning?: boolean;
  readonly memberDateSendWarningThreshold?: number;
}

export function notificationTemplatePublishPreviewPath(id: string): string {
  return `${notificationTemplatePath(id)}/publish-preview`;
}

/** `GET …/publish-preview`: what the draft publish would freeze (FR-87). */
export async function getNotificationTemplatePublishPreview(
  baseUrl: string,
  sessionToken: string,
  id: string,
  signal?: AbortSignal,
): Promise<NotificationTemplatePublishPreview> {
  const result = await gatewayRequest<NotificationTemplatePublishPreview>(
    baseUrl,
    notificationTemplatePublishPreviewPath(id),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The publish preview response was empty.');
  return result;
}

/** `POST …/archive`: retires the record; idempotent, and there is no un-archive. */
export async function archiveNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  id: string,
): Promise<NotificationTemplateDetail> {
  const result = await gatewayRequest<NotificationTemplateDetail>(
    baseUrl,
    notificationTemplateArchivePath(id),
    { method: 'POST', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The archived template response was empty.');
  return result;
}

/** `GET …/events`: the events the scope selects, derived at read time (FR-66). */
export async function listNotificationTemplateEvents(
  baseUrl: string,
  sessionToken: string,
  id: string,
  signal?: AbortSignal,
): Promise<NotificationTemplateEventList> {
  const result = await gatewayRequest<NotificationTemplateEventList>(
    baseUrl,
    notificationTemplateEventsPath(id),
    { sessionToken, signal },
  );
  return { items: [...(result?.items ?? [])], total: result?.total ?? 0 };
}

/**
 * `GET …/in-force`: the events whose plan revision is in force from this
 * template, newest first, one page of at most 100 (FR-82). The read is the
 * editor rail's own; it writes nothing and its `nextCursor` is what lets the
 * rail say "100+" rather than claim a total it was not given.
 */
export async function getNotificationTemplateInForce(
  baseUrl: string,
  sessionToken: string,
  id: string,
  cursor?: string,
  signal?: AbortSignal,
): Promise<NotificationTemplateInForceList> {
  const result = await gatewayRequest<NotificationTemplateInForceList>(
    baseUrl,
    notificationTemplateInForcePath(id, cursor),
    { sessionToken, signal },
  );
  return {
    items: [...(result?.items ?? [])],
    total: result?.total ?? 0,
    olderRevisionCount: result?.olderRevisionCount ?? 0,
    ...(result?.nextCursor ? { nextCursor: result.nextCursor } : {}),
  };
}

/** What the preview read is asked for: the sample event and, in the wizard, the stored revision. */
export interface PreviewNotificationTemplateOptions {
  /** Sent explicitly whenever a matching event is picked (FR-78, AC-85). */
  readonly sampleEventId?: string;
  /** The stored revision the wizard's Preview step renders; the head by default. */
  readonly revision?: number;
  readonly signal?: AbortSignal;
}

/** `GET …/preview`: one block per slot per channel; writes nothing (FR-78). */
export async function previewNotificationTemplate(
  baseUrl: string,
  sessionToken: string,
  id: string,
  options: PreviewNotificationTemplateOptions = {},
): Promise<NotificationTemplatePreview> {
  const result = await gatewayRequest<NotificationTemplatePreview>(
    baseUrl,
    notificationTemplatePreviewPath(id, options.sampleEventId, options.revision),
    { sessionToken, signal: options.signal },
  );
  if (!result) throw new ApiError(500, 'The template preview response was empty.');
  return result;
}
