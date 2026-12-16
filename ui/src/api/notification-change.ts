import { ApiError } from './errors';
import { gatewayRequest } from './gateway';

/**
 * The change-notice composer's wire shapes (`src/schemas/notifications.ts`:
 * `notificationChangeDraftInputSchema`, `notificationChangeDraftResultSchema`,
 * `notificationChangeReasonSchema`) - FR-19, FR-83.
 *
 * A notice is authored for **one date** and held client-side under its draft id:
 * the draft write validates, renders with the synthetic sample recipient and
 * stores nothing; the send carries the document back beside the id and the
 * `composeEtag`. The draft id is the client's own (a uuid minted at open, kept
 * across a refresh), which is what makes a repeat send idempotent.
 *
 * This module is the composer's read and draft write only. The send and the
 * reason catalogue's writes are the follow-on slices' clients.
 */

/** The channels a notice drafts; `inbox` is the USSD screen sequence. */
export type NoticeDocumentChannel = 'sms' | 'inbox' | 'email' | 'whatsapp';

/** One text channel's body; `{{atoms}}` stay unrendered until fan-out (FR-16). */
export interface NoticeText {
  readonly text: string;
}

export interface NoticeEmail {
  readonly subject: string;
  readonly text: string;
}

/** A WhatsApp binding: the approved template name and its ordered parameters. */
export interface NoticeWhatsapp {
  readonly template: string;
  readonly parameters: readonly string[];
}

/** The validated document the draft write returned; the send echoes it back. */
export interface NotificationNoticeDocument {
  readonly sms: NoticeText;
  readonly inbox: NoticeText;
  readonly email: NoticeEmail;
  readonly whatsapp?: NoticeWhatsapp;
}

/** One channel's render for the labelled sample recipient (FR-83). */
export interface NoticeSample {
  readonly recipient: 'Sample recipient';
  readonly sms: {
    readonly body: string;
    readonly encoding: 'gsm7' | 'ucs2';
    readonly length: number;
    readonly segments: number;
  };
  readonly inbox: {
    readonly body: string;
    readonly screens: readonly string[];
    readonly budget: number;
  };
  readonly email: { readonly subject: string; readonly text: string };
  readonly whatsapp: { readonly template: string; readonly parameters: readonly string[] } | null;
}

/** The email overrides on the draft write: its own subject, and a deviating body. */
export interface NotificationChangeAuthoredEmail {
  readonly subject: string;
  readonly body?: string;
}

/** The WhatsApp binding on the draft write: a template name and its ordered map. */
export interface NotificationChangeAuthoredWhatsapp {
  readonly template: string;
  readonly parameterMap: Readonly<Record<string, number>>;
}

/**
 * The officer's authored content on the draft write (FR-83): one body for SMS
 * and the inbox, and from scratch the email subject and body. From a reason it
 * overrides that reason per channel, so an absent entry is the reason's own.
 */
export interface NotificationChangeAuthoredContent {
  readonly body?: string;
  readonly email?: NotificationChangeAuthoredEmail;
  readonly whatsapp?: NotificationChangeAuthoredWhatsapp;
}

/** The draft write's body: the client's uuid, the date, and the authored facts. */
export interface NotificationChangeDraftInput {
  readonly draftId: string;
  readonly occurrenceDate: string;
  /** The reason template it started from; absent from scratch. */
  readonly reasonId?: string;
  /** The one reason sentence, substituted last into `{{reason}}` (FR-83). */
  readonly reason?: string;
  /** The inbox title; defaults to the reason's label, then the event's name. */
  readonly title?: string;
  readonly content?: NotificationChangeAuthoredContent;
}

export interface NotificationChangeDraftResult {
  readonly draftId: string;
  readonly composeEtag: string;
  readonly document: NotificationNoticeDocument;
  /** The inbox title the read derived: the reason's label, or the event's name. */
  readonly title: string;
  readonly sample: NoticeSample;
}

/** A reason template, officer-defined and retired rather than deleted (FR-83). */
export type NotificationChangeReasonAbout =
  'date' | 'announce' | 'reminder' | 'starts' | 'last' | 'plan';

export interface NotificationChangeReason {
  readonly id: string;
  readonly label: string;
  /**
   * The fact the reason's sentence asserts; the officer asserts it, and the
   * register never derives, confirms or blocks on it (FR-83).
   */
  readonly about: NotificationChangeReasonAbout;
  readonly content: {
    readonly body: string;
    readonly email?: { readonly subject: string; readonly body?: string };
    readonly whatsapp?: {
      readonly template: string;
      readonly parameterMap: Readonly<Record<string, number>>;
    };
  };
  readonly retiredAt: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
  readonly updatedBy: string;
  readonly updatedAt: string;
}

export interface NotificationChangeReasonList {
  readonly reasons: readonly NotificationChangeReason[];
}

export function notificationPlanPath(eventId: string): string {
  return `/gateway/v1/events/${encodeURIComponent(eventId)}/notification-plan`;
}

export function notificationChangeDraftPath(eventId: string): string {
  return `${notificationPlanPath(eventId)}/change-notice-draft`;
}

export function notificationChangeSendPath(eventId: string): string {
  return `${notificationPlanPath(eventId)}/change`;
}

/** FR-19's two timings: now, or the plan's own next send. */
export type NotificationChangeTiming = 'now' | 'with_plan';

/**
 * The send's body: the draft id (its idempotency key), the `composeEtag` the
 * approved facts answered, the **document the draft write returned** carried
 * back verbatim, and the timing. The reason fields travel when the notice came
 * from a reason, because the notice stores `reason_sent` beside its row.
 */
export interface NotificationChangeSendInput {
  readonly draftId: string;
  readonly composeEtag: string;
  readonly occurrenceDate: string;
  readonly reasonId?: string;
  readonly reason?: string;
  /** The inbox title the draft write derived; required, 1-200 characters. */
  readonly title: string;
  readonly document: NotificationNoticeDocument;
  readonly timing: NotificationChangeTiming;
}

/** What a send answers: the notice, and whether this draft id created it. */
export interface NotificationChangeResult {
  readonly noticeId: string;
  /** False when this draft id had already been sent: the repeat returns the first row. */
  readonly created: boolean;
}

export const CHANGE_REASONS_PATH = '/gateway/v1/notification-change-reasons';

/**
 * `PUT …/notification-plan/change-notice-draft`: validate, render and return the
 * document; store nothing (FR-83). The same `draftId` on a second write is the
 * same draft, so a refusal costs the officer nothing but a re-compose.
 */
export async function composeNoticeDraft(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  input: NotificationChangeDraftInput,
): Promise<NotificationChangeDraftResult> {
  const result = await gatewayRequest<NotificationChangeDraftResult>(
    baseUrl,
    notificationChangeDraftPath(eventId),
    { method: 'PUT', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The notice draft response was empty.');
  return result;
}

/**
 * `GET /v1/notification-change-reasons`: every reason, retired ones included.
 * The composer filters and orders client-side - the route keeps its stable
 * order and gains no parameter (FR-83).
 */
export async function listChangeReasons(
  baseUrl: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<NotificationChangeReasonList> {
  const result = await gatewayRequest<NotificationChangeReasonList>(baseUrl, CHANGE_REASONS_PATH, {
    sessionToken,
    signal,
  });
  return { reasons: [...(result?.reasons ?? [])] };
}

/**
 * `POST …/notification-plan/change`: send the drafted notice (FR-19, FR-83). It
 * names the draft, carries the document the draft write returned and the
 * `composeEtag`, and is idempotent on the draft id: a repeat answers the notice
 * the first write made with `created: false`.
 */
export async function sendChangeNotice(
  baseUrl: string,
  sessionToken: string,
  eventId: string,
  input: NotificationChangeSendInput,
): Promise<NotificationChangeResult> {
  const result = await gatewayRequest<NotificationChangeResult>(
    baseUrl,
    notificationChangeSendPath(eventId),
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The send response was empty.');
  return result;
}
