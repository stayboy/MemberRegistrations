import { ApiError } from './errors';
import { gatewayRequest, gatewayRequestRaw } from './gateway';
import { EVENTS_PATH } from './events';

/**
 * The occurrence-media and trigger wire shapes (`openapi.json`:
 * `OccurrenceMediaItem`, `SubActivity`, `TriggerPreview`, `OccurrenceOpenState`, ...).
 * Every officer route lives under `/gateway/v1/events/:eventId/occurrences/:occurrenceId`.
 * Writes send no `X-Actor-Id`: the session gateway derives the actor from the
 * signed-in officer (AGENTS §6).
 */

export const OCCURRENCE_MEDIA_KINDS = ['link', 'pdf'] as const;
export type OccurrenceMediaKind = (typeof OCCURRENCE_MEDIA_KINDS)[number];

export const OCCURRENCE_MEDIA_STATUSES = ['draft', 'published', 'withdrawn'] as const;
export type OccurrenceMediaStatus = (typeof OCCURRENCE_MEDIA_STATUSES)[number];

export const TRIGGER_KINDS = ['occurrence_opened', 'activity_start', 'media_posted'] as const;
export type TriggerKind = (typeof TRIGGER_KINDS)[number];

export type TriggerNoticeReason =
  | 'no_plan'
  | 'no_content'
  | 'not_eligible'
  | 'already_notified'
  | 'voided'
  | 'plan_allowance'
  | 'suppressed';

export interface TriggerNotice {
  readonly kind: TriggerKind;
  readonly status: 'queued' | 'no_notice' | 'plan_allowance' | 'already_notified' | 'voided';
  readonly reason: TriggerNoticeReason | null;
  readonly instanceId: string | null;
  readonly shortfall: Readonly<Record<string, number>> | null;
  readonly message: string;
}

export interface AcknowledgementInput {
  readonly note: string;
}

export interface MarkOccurrenceOpenInput {
  readonly acknowledgement?: AcknowledgementInput;
}

export interface SetScheduledOpenInput {
  readonly scheduledFor: string;
}

export interface VoidOccurrenceOpenInput {
  readonly reason: string;
}

export interface SubActivity {
  readonly id: string;
  readonly occurrenceId: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string | null;
  readonly status: 'scheduled' | 'cancelled';
  readonly venue: string;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
  readonly cancelledAt: string | null;
  readonly cancelledBy: string | null;
  readonly cancelReason: string | null;
}

export interface SubActivityList {
  readonly items: readonly SubActivity[];
}

export interface SubActivityCreateInput {
  readonly name: string;
  readonly startTime: string;
  readonly endTime?: string | null;
}

export interface SubActivityUpdateInput {
  readonly name?: string;
  readonly startTime?: string;
  readonly endTime?: string | null;
}

export interface SubActivityCancelInput {
  readonly reason?: string;
}

export interface OccurrenceMediaContent {
  readonly linkUrl: string | null;
  readonly contentType: string | null;
  readonly byteSize: number | null;
  readonly sha256: string | null;
}

export interface OccurrenceMediaItem {
  readonly id: string;
  readonly occurrenceId: string;
  readonly subActivityId: string | null;
  readonly subActivityName: string | null;
  readonly kind: OccurrenceMediaKind;
  readonly title: string;
  readonly description: string | null;
  readonly status: OccurrenceMediaStatus;
  readonly visibleUntil: string | null;
  readonly allowVerifiedAnonymous: boolean;
  readonly token: string;
  readonly shortToken: string;
  readonly url: string;
  readonly shortUrl: string;
  readonly revision: number;
  readonly content: OccurrenceMediaContent;
  readonly postedAt: string | null;
  readonly postedBy: string | null;
  readonly withdrawnAt: string | null;
  readonly withdrawnBy: string | null;
  readonly withdrawReason: string | null;
  readonly copiedFromItemId: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
}

export interface OccurrenceMediaList {
  readonly items: readonly OccurrenceMediaItem[];
}

export interface OccurrenceMediaCreateInput {
  readonly kind: 'link';
  readonly title: string;
  readonly description?: string | null;
  readonly subActivityId?: string | null;
  readonly visibleUntil?: string | null;
  readonly linkUrl: string;
  readonly copyToFutureOccurrences?: boolean;
}

/** Query metadata carried beside a raw `application/pdf` body. */
export interface OccurrenceMediaPdfQuery {
  readonly title: string;
  readonly description?: string;
  readonly subActivityId?: string | null;
  readonly visibleUntil?: string | null;
  readonly copyToFutureOccurrences?: boolean;
}

export interface OccurrenceMediaPatchInput {
  readonly title?: string;
  readonly description?: string | null;
  readonly subActivityId?: string | null;
  readonly visibleUntil?: string | null;
  readonly copyToFutureOccurrences?: boolean;
  readonly allowVerifiedAnonymous?: boolean;
}

export interface OccurrenceMediaReplaceInput {
  readonly linkUrl: string;
  readonly title?: string;
  readonly description?: string | null;
}

export interface OccurrenceMediaPdfReplaceQuery {
  readonly title?: string;
  readonly description?: string;
}

export interface OccurrenceMediaPostInput {
  readonly acknowledgement?: AcknowledgementInput;
  readonly copyToFutureOccurrences?: boolean;
}

export interface OccurrenceMediaWithdrawInput {
  readonly reason?: string;
}

export interface OccurrenceMediaMutationResult {
  readonly item: OccurrenceMediaItem;
  readonly copiedToOccurrenceIds: readonly string[];
  readonly notice: TriggerNotice | null;
}

export const ACCESS_CODE_STATUSES = ['active', 'expired', 'voided'] as const;
export type AccessCodeStatus = (typeof ACCESS_CODE_STATUSES)[number];

export interface AccessCode {
  readonly id: string;
  readonly occurrenceId: string;
  readonly status: AccessCodeStatus;
  readonly issuedBy: string;
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly voidedAt: string | null;
  readonly voidedBy: string | null;
  readonly voidReason: string | null;
  readonly redemptionCount: number;
  readonly lastRedeemedAt: string | null;
  /** Masked display hint `NN***N`; `null` for legacy rows (displayed `******`). */
  readonly codeHint: string | null;
}

export interface AccessCodeList {
  readonly items: readonly AccessCode[];
}

export interface AccessCodeIssueInput {
  readonly expiresAt?: string;
}

export interface AccessCodeIssueResult {
  readonly code: string;
  readonly item: AccessCode;
}

export interface AccessCodeVoidInput {
  readonly reason?: string;
}

export interface OccurrenceOpenState {
  readonly occurrenceId: string;
  readonly opened: {
    readonly id: string;
    readonly openedAt: string;
    readonly openedBy: string;
    readonly scheduled: boolean;
    readonly scheduledFor: string | null;
  } | null;
  readonly scheduledFor: string | null;
  readonly voided: {
    readonly id: string;
    readonly at: string;
    readonly actor: string;
    readonly reason: string;
  } | null;
}

export interface MarkOccurrenceOpenResult extends OccurrenceOpenState {
  readonly created: boolean;
  readonly notice: TriggerNotice;
}

export interface VoidOccurrenceOpenResult extends OccurrenceOpenState {
  readonly created: boolean;
  readonly suppressedInstance: boolean;
}

export interface ProjectedChannels {
  readonly email: number;
  readonly sms: number;
  readonly whatsapp: number;
}

export interface TriggerPreview {
  readonly kind: TriggerKind;
  readonly occurrenceId: string;
  readonly occurrenceDate: string;
  readonly willNotify: boolean;
  readonly reason: TriggerNoticeReason | null;
  readonly projected: {
    readonly recipients: number;
    readonly channels: ProjectedChannels;
  };
  readonly smsReach: number;
  readonly smsConfirmThreshold: number;
  readonly acknowledgementRequired: boolean;
  readonly smsBodyPresent: boolean;
  readonly kindSuppressed: boolean;
  readonly smsSuppressed: boolean;
  readonly message: string;
}

export interface TriggerPreviewQuery {
  readonly kind: TriggerKind;
  readonly subActivityId?: string;
  readonly mediaId?: string;
}

export function occurrenceMediaBasePath(eventId: string, occurrenceId: string): string {
  return `${EVENTS_PATH}/${encodeURIComponent(eventId)}/occurrences/${encodeURIComponent(occurrenceId)}`;
}

export function occurrenceOpenPath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/open`;
}

export function occurrenceOpenSchedulePath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/open-schedule`;
}

export function occurrenceOpenVoidPath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/open/void`;
}

export function occurrenceSubActivitiesPath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/sub-activities`;
}

export function occurrenceSubActivityPath(
  eventId: string,
  occurrenceId: string,
  subActivityId: string,
): string {
  return `${occurrenceSubActivitiesPath(eventId, occurrenceId)}/${encodeURIComponent(subActivityId)}`;
}

export function occurrenceMediaPath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/media`;
}

export function occurrenceMediaItemPath(
  eventId: string,
  occurrenceId: string,
  mediaId: string,
): string {
  return `${occurrenceMediaPath(eventId, occurrenceId)}/${encodeURIComponent(mediaId)}`;
}

export function occurrenceAccessCodesPath(eventId: string, occurrenceId: string): string {
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/access-codes`;
}

export function occurrenceAccessCodeVoidPath(
  eventId: string,
  occurrenceId: string,
  codeId: string,
): string {
  return `${occurrenceAccessCodesPath(eventId, occurrenceId)}/${encodeURIComponent(codeId)}/void`;
}

export function occurrenceTriggerPreviewPath(
  eventId: string,
  occurrenceId: string,
  query: TriggerPreviewQuery,
): string {
  const params = new URLSearchParams();
  params.set('kind', query.kind);
  if (query.subActivityId) params.set('subActivityId', query.subActivityId);
  if (query.mediaId) params.set('mediaId', query.mediaId);
  return `${occurrenceMediaBasePath(eventId, occurrenceId)}/trigger-preview?${params.toString()}`;
}

/** Query metadata for a raw PDF upload or replacement; undefined and null are omitted. */
function pdfQueryString(input: OccurrenceMediaPdfQuery | OccurrenceMediaPdfReplaceQuery): string {
  const params = new URLSearchParams();
  if (input.title !== undefined) params.set('title', input.title);
  if (input.description !== undefined) {
    params.set('description', input.description);
  }
  if ('subActivityId' in input && input.subActivityId) {
    params.set('subActivityId', input.subActivityId);
  }
  if ('visibleUntil' in input && input.visibleUntil) {
    params.set('visibleUntil', input.visibleUntil);
  }
  if ('copyToFutureOccurrences' in input && input.copyToFutureOccurrences !== undefined) {
    params.set('copyToFutureOccurrences', input.copyToFutureOccurrences ? 'true' : 'false');
  }
  return params.toString();
}

async function uploadPdf<T>(
  baseUrl: string,
  sessionToken: string,
  path: string,
  pdf: Blob,
): Promise<T> {
  const response = await gatewayRequestRaw(baseUrl, path, {
    method: 'POST',
    body: pdf,
    contentType: 'application/pdf',
    sessionToken,
    accept: 'application/json',
  });
  return (await response.json()) as T;
}

// -- opened facts -----------------------------------------------------------------

export async function getOccurrenceOpen(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  signal?: AbortSignal,
): Promise<OccurrenceOpenState> {
  const result = await gatewayRequest<OccurrenceOpenState>(
    baseUrl,
    occurrenceOpenPath(eventId, occurrenceId),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The occurrence open state response was empty.');
  return result;
}

export async function markOccurrenceOpened(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: MarkOccurrenceOpenInput = {},
): Promise<MarkOccurrenceOpenResult> {
  const result = await gatewayRequest<MarkOccurrenceOpenResult>(
    baseUrl,
    occurrenceOpenPath(eventId, occurrenceId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The mark-opened response was empty.');
  return result;
}

export async function setOccurrenceScheduledOpen(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: SetScheduledOpenInput,
): Promise<OccurrenceOpenState> {
  const result = await gatewayRequest<OccurrenceOpenState>(
    baseUrl,
    occurrenceOpenSchedulePath(eventId, occurrenceId),
    { method: 'PUT', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The scheduled-open response was empty.');
  return result;
}

export async function clearOccurrenceScheduledOpen(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
): Promise<OccurrenceOpenState> {
  const result = await gatewayRequest<OccurrenceOpenState>(
    baseUrl,
    occurrenceOpenSchedulePath(eventId, occurrenceId),
    { method: 'DELETE', sessionToken },
  );
  if (!result) throw new ApiError(500, 'The cleared-schedule response was empty.');
  return result;
}

export async function voidOccurrenceOpen(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: VoidOccurrenceOpenInput,
): Promise<VoidOccurrenceOpenResult> {
  const result = await gatewayRequest<VoidOccurrenceOpenResult>(
    baseUrl,
    occurrenceOpenVoidPath(eventId, occurrenceId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The void-opening response was empty.');
  return result;
}

// -- sub-activities ---------------------------------------------------------------

export async function listSubActivities(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  signal?: AbortSignal,
): Promise<SubActivityList> {
  const result = await gatewayRequest<SubActivityList>(
    baseUrl,
    occurrenceSubActivitiesPath(eventId, occurrenceId),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The sub-activities response was empty.');
  return { items: [...(result.items ?? [])] };
}

export async function createSubActivity(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: SubActivityCreateInput,
): Promise<SubActivity> {
  const result = await gatewayRequest<SubActivity>(
    baseUrl,
    occurrenceSubActivitiesPath(eventId, occurrenceId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The created sub-activity response was empty.');
  return result;
}

export async function updateSubActivity(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  subActivityId: string,
  input: SubActivityUpdateInput,
): Promise<SubActivity> {
  const result = await gatewayRequest<SubActivity>(
    baseUrl,
    occurrenceSubActivityPath(eventId, occurrenceId, subActivityId),
    { method: 'PATCH', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The updated sub-activity response was empty.');
  return result;
}

export async function cancelSubActivity(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  subActivityId: string,
  input: SubActivityCancelInput = {},
): Promise<SubActivity> {
  const result = await gatewayRequest<SubActivity>(
    baseUrl,
    `${occurrenceSubActivityPath(eventId, occurrenceId, subActivityId)}/cancel`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The cancelled sub-activity response was empty.');
  return result;
}

// -- occurrence media -------------------------------------------------------------

export async function listOccurrenceMedia(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  signal?: AbortSignal,
): Promise<OccurrenceMediaList> {
  const result = await gatewayRequest<OccurrenceMediaList>(
    baseUrl,
    occurrenceMediaPath(eventId, occurrenceId),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The occurrence media response was empty.');
  return { items: [...(result.items ?? [])] };
}

export async function createOccurrenceMediaLink(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: OccurrenceMediaCreateInput,
): Promise<OccurrenceMediaMutationResult> {
  const result = await gatewayRequest<OccurrenceMediaMutationResult>(
    baseUrl,
    occurrenceMediaPath(eventId, occurrenceId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The created occurrence media response was empty.');
  return result;
}

export async function createOccurrenceMediaPdf(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  pdf: Blob,
  query: OccurrenceMediaPdfQuery,
): Promise<OccurrenceMediaMutationResult> {
  const search = pdfQueryString(query);
  const path = `${occurrenceMediaPath(eventId, occurrenceId)}${search ? `?${search}` : ''}`;
  return uploadPdf<OccurrenceMediaMutationResult>(baseUrl, sessionToken, path, pdf);
}

export async function patchOccurrenceMedia(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  mediaId: string,
  input: OccurrenceMediaPatchInput,
): Promise<OccurrenceMediaMutationResult> {
  const result = await gatewayRequest<OccurrenceMediaMutationResult>(
    baseUrl,
    occurrenceMediaItemPath(eventId, occurrenceId, mediaId),
    { method: 'PATCH', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The updated occurrence media response was empty.');
  return result;
}

export async function replaceOccurrenceMediaLink(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  mediaId: string,
  input: OccurrenceMediaReplaceInput,
): Promise<OccurrenceMediaMutationResult> {
  const result = await gatewayRequest<OccurrenceMediaMutationResult>(
    baseUrl,
    `${occurrenceMediaItemPath(eventId, occurrenceId, mediaId)}/replace`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The replaced occurrence media response was empty.');
  return result;
}

export async function replaceOccurrenceMediaPdf(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  mediaId: string,
  pdf: Blob,
  query: OccurrenceMediaPdfReplaceQuery,
): Promise<OccurrenceMediaMutationResult> {
  const search = pdfQueryString(query);
  const path = `${occurrenceMediaItemPath(eventId, occurrenceId, mediaId)}/replace${search ? `?${search}` : ''}`;
  return uploadPdf<OccurrenceMediaMutationResult>(baseUrl, sessionToken, path, pdf);
}

export async function postOccurrenceMedia(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  mediaId: string,
  input: OccurrenceMediaPostInput = {},
): Promise<OccurrenceMediaMutationResult> {
  const result = await gatewayRequest<OccurrenceMediaMutationResult>(
    baseUrl,
    `${occurrenceMediaItemPath(eventId, occurrenceId, mediaId)}/post`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The posted occurrence media response was empty.');
  return result;
}

export async function withdrawOccurrenceMedia(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  mediaId: string,
  input: OccurrenceMediaWithdrawInput = {},
): Promise<OccurrenceMediaMutationResult> {
  const result = await gatewayRequest<OccurrenceMediaMutationResult>(
    baseUrl,
    `${occurrenceMediaItemPath(eventId, occurrenceId, mediaId)}/withdraw`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The withdrawn occurrence media response was empty.');
  return result;
}

// -- occurrence access codes ------------------------------------------------------

export async function listOccurrenceAccessCodes(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  signal?: AbortSignal,
): Promise<AccessCodeList> {
  const result = await gatewayRequest<AccessCodeList>(
    baseUrl,
    occurrenceAccessCodesPath(eventId, occurrenceId),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The occurrence access code response was empty.');
  return { items: [...(result.items ?? [])] };
}

export async function issueOccurrenceAccessCode(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  input: AccessCodeIssueInput = {},
): Promise<AccessCodeIssueResult> {
  const result = await gatewayRequest<AccessCodeIssueResult>(
    baseUrl,
    occurrenceAccessCodesPath(eventId, occurrenceId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The issued access code response was empty.');
  return result;
}

export async function voidOccurrenceAccessCode(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  codeId: string,
  input: AccessCodeVoidInput = {},
): Promise<AccessCode> {
  const result = await gatewayRequest<AccessCode>(
    baseUrl,
    occurrenceAccessCodeVoidPath(eventId, occurrenceId, codeId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The voided access code response was empty.');
  return result;
}

// -- trigger preview --------------------------------------------------------------

export async function previewOccurrenceTrigger(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  occurrenceId: string,
  query: TriggerPreviewQuery,
  signal?: AbortSignal,
): Promise<TriggerPreview> {
  const result = await gatewayRequest<TriggerPreview>(
    baseUrl,
    occurrenceTriggerPreviewPath(eventId, occurrenceId, query),
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The trigger preview response was empty.');
  return result;
}
