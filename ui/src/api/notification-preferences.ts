import type { Gender } from './members';
import { ApiError } from './errors';
import { gatewayRequest } from './gateway';

/**
 * The live preference surface (`openapi.json`: `NotificationPreferenceList`,
 * `NotificationPreferenceRow`, `MemberNotificationSettings`). This is FR-44's
 * one named exception: the officer page lists who declined a notice, because
 * lifting a mute or block early means finding the person who asked.
 */

export type NotificationPreferenceKind = 'event_mute' | 'period_mute' | 'channel_block';

/** The four muteable kinds; a narrowed mute carries a subset (N-10, FR-27). */
export type NotificationMuteKind = 'announce' | 'reminder' | 'starts' | 'last';

/** The three delivery channels; USSD is the inbox body and never a delivery. */
export type NotificationDeliveryChannel = 'email' | 'sms' | 'whatsapp';

/** How the member gave it (FR-50). `ussd_code` stays legal on a lift. */
export type NotificationAuthorisationVia = 'in_person' | 'phone' | 'ussd_code';

/** The pair an officer's create and every lift carry (FR-50, AC-107). */
export interface NotificationAuthorisationPair {
  readonly authorisedVia: NotificationAuthorisationVia;
  readonly reference: string;
}

export interface NotificationPreferenceRow {
  /** The row a lift revokes; the row is never deleted. */
  readonly id: string;
  readonly kind: NotificationPreferenceKind;
  readonly memberNo: string;
  readonly displayName: string;
  /** Null when the register holds none; `undisclosed` is a value, not an absence. */
  readonly gender: Gender | null;
  /** Completed UTC years; null without a date of birth. */
  readonly age: number | null;
  readonly scopeId: string | null;
  /** The scope's display name, never an id. Null for a channel block. */
  readonly scope: string | null;
  readonly channel: NotificationDeliveryChannel | null;
  /** The narrowing: the kinds this event mute covers, or null for a whole mute. */
  readonly kinds: readonly NotificationMuteKind[] | null;
  readonly expiresAt: string;
  readonly source: 'ussd' | 'admin';
  /**
   * How the member authorised an officer's create, from the create event's
   * recorded pair (FR-50, FR-51). Null for a member-set row and for a legacy
   * officer row without one.
   */
  readonly authorisedVia?: NotificationAuthorisationVia | null;
}

/**
 * One message in a member's inbox (FR-51, AC-55). `bodyText` is the rendered
 * body the member received; reading the list sets no `read_at`.
 */
export interface NotificationInboxMessage {
  readonly id: string;
  /** `event` is a slot's broadcast; `system` is a notice with no event; `reminder` is a pledge reminder. */
  readonly kind: 'event' | 'system' | 'reminder';
  readonly title: string;
  readonly bodyText: string;
  readonly eventId: string | null;
  readonly eventName: string | null;
  readonly instanceId: string | null;
  /** The reminder row's ref (`reminder:<id>`), or null for other kinds. */
  readonly reminderId: string | null;
  readonly slotKind: 'announce' | 'reminder' | 'starts' | 'last' | 'change' | null;
  readonly sentAt: string | null;
  readonly createdAt: string;
  readonly readAt: string | null;
}

/** Pending first, then read; cursor-paged with the whole inbox's `pendingCount`. */
export interface NotificationInboxList {
  readonly items: readonly NotificationInboxMessage[];
  readonly nextCursor?: string;
  readonly pendingCount: number;
}

export interface NotificationPreferenceList {
  readonly items: readonly NotificationPreferenceRow[];
}

export interface MemberNotificationSettings {
  readonly memberNo: string;
  readonly displayName: string;
  readonly cadence: 'all' | 'essential' | 'minimal';
  readonly updatedAt: string | null;
  readonly quietFrom?: string | null;
  readonly quietHours?: number | null;
  readonly lifeEventOptOut?: boolean;
  readonly mutes: readonly NotificationPreferenceRow[];
  readonly blocks: readonly NotificationPreferenceRow[];
}

/** The revoked row: revoked, never deleted, so `revokedAt` proves the lift. */
export interface NotificationPreferenceRevokeResult extends NotificationPreferenceRow {
  readonly revokedAt: string;
  readonly revokedBy: string;
}

/** An officer's mute create: the scope, the duration and the narrowing. */
export interface CreateNotificationMuteInput {
  readonly scopeType: 'event' | 'period';
  readonly scopeId: string;
  readonly durationDays: 30 | 90 | 365;
  /**
   * The narrowing, inside the event branch only. All four kinds is the whole
   * event and is sent as no `kinds` at all (N-12, AC-107).
   */
  readonly kinds?: readonly NotificationMuteKind[];
  readonly authorisedVia: 'in_person' | 'phone';
  readonly reference: string;
}

/** An officer's block create: the channel, the duration and the reason. */
export interface CreateNotificationBlockInput {
  readonly channel: NotificationDeliveryChannel;
  readonly durationDays: 30 | 90 | 365;
  readonly reason?: string;
  readonly authorisedVia: 'in_person' | 'phone';
  readonly reference: string;
}

export const NOTIFICATION_PREFERENCES_PATH = '/gateway/v1/notification-preferences';
export const NOTIFICATION_MUTE_KINDS: readonly NotificationMuteKind[] = [
  'announce',
  'reminder',
  'starts',
  'last',
];
export const NOTIFICATION_DELIVERY_CHANNELS: readonly NotificationDeliveryChannel[] = [
  'email',
  'whatsapp',
  'sms',
];

function memberPath(memberNo: string): string {
  return `/gateway/v1/members/${encodeURIComponent(memberNo)}`;
}

/**
 * `GET /v1/notification-preferences?live=true`: the one live read the landing
 * makes. The page filters and paginates over the rows it gets back, so the
 * wire carries no cursor, count or offset (N-12, OS-17).
 */
export async function listNotificationPreferences(
  baseUrl: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<NotificationPreferenceList> {
  const result = await gatewayRequest<NotificationPreferenceList>(
    baseUrl,
    `${NOTIFICATION_PREFERENCES_PATH}?live=true`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The preferences response was empty.');
  return { items: [...(result.items ?? [])] };
}

/**
 * `GET /v1/members/{memberNo}/notifications`: the drawer's Inbox tab. The read
 * never marks a message read: only the member's own read does (FR-51).
 */
export async function listMemberInbox(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  options: { readonly cursor?: string; readonly limit?: number } = {},
  signal?: AbortSignal,
): Promise<NotificationInboxList> {
  const params = new URLSearchParams();
  if (options.cursor) params.set('cursor', options.cursor);
  if (options.limit !== undefined) params.set('limit', String(options.limit));
  const query = params.toString();
  const result = await gatewayRequest<NotificationInboxList>(
    baseUrl,
    `${memberPath(memberNo)}/notifications${query ? `?${query}` : ''}`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The inbox response was empty.');
  return {
    items: [...(result.items ?? [])],
    pendingCount: result.pendingCount,
    ...(result.nextCursor ? { nextCursor: result.nextCursor } : {}),
  };
}

/**
 * `GET /v1/members/{memberNo}/notification-settings`: the member's live rows,
 * the read the detail page lists. The head falls back to `displayName` when no
 * live row supplies a gender or an age (N-12).
 */
export async function getMemberNotificationSettings(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  signal?: AbortSignal,
): Promise<MemberNotificationSettings> {
  const result = await gatewayRequest<MemberNotificationSettings>(
    baseUrl,
    `${memberPath(memberNo)}/notification-settings`,
    { sessionToken, signal },
  );
  if (!result) throw new ApiError(500, 'The settings response was empty.');
  return {
    memberNo: result.memberNo,
    displayName: result.displayName,
    cadence: result.cadence,
    updatedAt: result.updatedAt ?? null,
    quietFrom: result.quietFrom ?? null,
    quietHours: result.quietHours ?? null,
    lifeEventOptOut: result.lifeEventOptOut === true,
    mutes: [...(result.mutes ?? [])],
    blocks: [...(result.blocks ?? [])],
  };
}

/**
 * `POST /v1/members/{memberNo}/notification-mutes`: the officer's mute. The
 * authorisation pair travels with it (FR-50), and the narrowing only ever
 * rides an event scope (FR-27).
 */
export async function createNotificationMute(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  input: CreateNotificationMuteInput,
): Promise<NotificationPreferenceRow> {
  const result = await gatewayRequest<NotificationPreferenceRow>(
    baseUrl,
    `${memberPath(memberNo)}/notification-mutes`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The created mute response was empty.');
  return result;
}

/**
 * `POST /v1/members/{memberNo}/channel-blocks`: the officer's block. A block
 * is whole-channel: it carries no kinds (FR-28).
 */
export async function createNotificationBlock(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  input: CreateNotificationBlockInput,
): Promise<NotificationPreferenceRow> {
  const result = await gatewayRequest<NotificationPreferenceRow>(
    baseUrl,
    `${memberPath(memberNo)}/channel-blocks`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The created block response was empty.');
  return result;
}

/** `POST .../notification-mutes/{id}/revoke`: the lift, with its pair (FR-50). */
export async function liftNotificationMute(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  id: string,
  input: NotificationAuthorisationPair,
): Promise<NotificationPreferenceRevokeResult> {
  const result = await gatewayRequest<NotificationPreferenceRevokeResult>(
    baseUrl,
    `${memberPath(memberNo)}/notification-mutes/${encodeURIComponent(id)}/revoke`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The revoked mute response was empty.');
  return result;
}

/** `POST .../channel-blocks/{id}/revoke`: the block's lift, with its pair. */
export async function liftNotificationBlock(
  baseUrl: string,
  sessionToken: string,
  memberNo: string,
  id: string,
  input: NotificationAuthorisationPair,
): Promise<NotificationPreferenceRevokeResult> {
  const result = await gatewayRequest<NotificationPreferenceRevokeResult>(
    baseUrl,
    `${memberPath(memberNo)}/channel-blocks/${encodeURIComponent(id)}/revoke`,
    { method: 'POST', sessionToken, body: input },
  );
  if (!result) throw new ApiError(500, 'The revoked block response was empty.');
  return result;
}
