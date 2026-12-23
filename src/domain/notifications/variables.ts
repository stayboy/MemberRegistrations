import { ValidationError } from '../../errors/domain-errors.js';

/**
 * The closed variable set (member-registrations-event-notifications.md N-7, FR-14).
 *
 * The server substitutes every variable; a browser never does. The set is closed
 * so "first name" cannot mean four different things across four channels, and an
 * unknown name is `422 unknown_variable` rather than a silent empty string.
 *
 * Two **flier** names sit outside the sixteen (the 2026-12-12 amendment):
 * `{{flierUrl}}` is legal in the email body, the email plain-text alternative
 * and SMS, and refused in USSD and in WhatsApp parameters; `{{flierImage}}` is
 * legal in the email body only, alone in its paragraph. Both are slot content,
 * so a change notice refuses either.
 */

export const NOTIFICATION_BODY_VARIABLES = [
  'firstName',
  'fullName',
  'eventName',
  'eventDate',
  'startTime',
  'endTime',
  'venue',
  'periodName',
  'memberNo',
  'churchName',
  'daysToGo',
  'reminderNumber',
  'reminderCount',
  'weekday',
  'occurrenceDate',
  'eventEndDate',
] as const;

export const NOTIFICATION_FLIER_URL_VARIABLE = 'flierUrl' as const;
export const NOTIFICATION_FLIER_IMAGE_VARIABLE = 'flierImage' as const;

/** Trigger content's closed additions (event-occurrence-media Q14). */
export const NOTIFICATION_TRIGGER_VARIABLES = [
  'subActivityName',
  'mediaTitle',
  'mediaUrl',
] as const;
export type NotificationTriggerVariable = (typeof NOTIFICATION_TRIGGER_VARIABLES)[number];

export type NotificationBodyVariable = (typeof NOTIFICATION_BODY_VARIABLES)[number];
export type NotificationVariable =
  | NotificationBodyVariable
  | typeof NOTIFICATION_FLIER_URL_VARIABLE
  | typeof NOTIFICATION_FLIER_IMAGE_VARIABLE
  | NotificationTriggerVariable;

/** Trigger email content: the sixteen plus the three trigger names; no flier names. */
export const TRIGGER_EMAIL_BODY_VARIABLES: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLES,
  ...NOTIFICATION_TRIGGER_VARIABLES,
];
export const TRIGGER_EMAIL_TEXT_VARIABLES: readonly string[] = TRIGGER_EMAIL_BODY_VARIABLES;
export const TRIGGER_SMS_VARIABLES: readonly string[] = TRIGGER_EMAIL_BODY_VARIABLES;
export const TRIGGER_USSD_VARIABLES: readonly string[] = TRIGGER_EMAIL_BODY_VARIABLES;
/** WhatsApp carries title and sub-activity name only: no URL in its parameters (Q14). */
export const TRIGGER_WHATSAPP_VARIABLES: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLES,
  'subActivityName',
  'mediaTitle',
];

/** The email body: the sixteen, plus the absolute link and the inline poster. */
export const EMAIL_BODY_VARIABLES: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLES,
  NOTIFICATION_FLIER_URL_VARIABLE,
  NOTIFICATION_FLIER_IMAGE_VARIABLE,
];

/** The email plain-text alternative may name the flier URL, never the image. */
export const EMAIL_TEXT_VARIABLES: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLES,
  NOTIFICATION_FLIER_URL_VARIABLE,
];

/** SMS renders `{{flierUrl}}` as the short form; `{{flierImage}}` is refused. */
export const SMS_VARIABLES: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLES,
  NOTIFICATION_FLIER_URL_VARIABLE,
];

export interface NotificationValues {
  firstName: string | null;
  fullName: string | null;
  eventName: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  periodName: string | null;
  memberNo: string | null;
  churchName: string | null;
  /** Whole days from the send date to the occurrence/event date (FR-14). */
  daysToGo?: string | null;
  /** The reminder's cardinal position in its run-up, and the run-up's size. */
  reminderNumber?: string | null;
  reminderCount?: string | null;
  /** The occurrence date's weekday name. */
  weekday?: string | null;
  /** The instance's occurrence date, and the event's final date. */
  occurrenceDate?: string | null;
  eventEndDate?: string | null;
  /** Trigger content's closed names (event-occurrence-media Q14). */
  subActivityName?: string | null;
  mediaTitle?: string | null;
  mediaUrl?: string | null;
  flierUrl: string | null;
}

const VARIABLE_PATTERN = /\{\{([A-Za-z0-9_]+)\}\}/g;

/** Every `{{name}}` in the text, in order of first appearance. */
export function variablesIn(text: string): string[] {
  const seen = new Set<string>();
  for (const match of text.matchAll(VARIABLE_PATTERN)) seen.add(match[1]!);
  return [...seen];
}

/**
 * Refuses an unknown variable by name, and — when `allowed` is supplied — a
 * variable this surface may not use (`{{flierUrl}}` outside email text).
 */
export function assertKnownVariables(
  text: string,
  allowed: readonly string[] = NOTIFICATION_BODY_VARIABLES,
): void {
  for (const name of variablesIn(text)) {
    if (!allowed.includes(name)) {
      throw new ValidationError(`unknown variable {{${name}}}`, 'unknown_variable');
    }
  }
}

/**
 * `{{firstName}}` falls back to the full name and then to "friend" (N-7); every
 * other null value renders empty rather than "null" or a placeholder.
 */
export function resolvedValues(values: NotificationValues): NotificationValues {
  const fullName = values.fullName?.trim() || null;
  const firstName = values.firstName?.trim() || fullName || 'friend';
  return { ...values, firstName, fullName };
}

/** The occurrence date's weekday name, or null when the date is absent. */
export function weekdayName(date: string | null | undefined): string | null {
  if (!date) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][
    parsed.getUTCDay()
  ]!;
}

/** Whole days from the send date to the occurrence date (FR-14). */
export function wholeDaysBetween(
  occurrenceDate: string | null | undefined,
  sendDate: string | null | undefined,
): string | null {
  if (!occurrenceDate || !sendDate) return null;
  const occurrence = Date.parse(`${occurrenceDate}T00:00:00.000Z`);
  const sent = Date.parse(`${sendDate}T00:00:00.000Z`);
  if (Number.isNaN(occurrence) || Number.isNaN(sent)) return null;
  return String(Math.round((occurrence - sent) / 86_400_000));
}

/** HTML escaping for the one rich channel. Text is escaped, never trusted. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function valueOf(values: NotificationValues, name: string): string {
  return (values as unknown as Record<string, string | null>)[name] ?? '';
}

/** Plain-text substitution (SMS, USSD, WhatsApp values, email text). */
export function substitutePlain(
  text: string,
  values: NotificationValues,
  allowed: readonly string[] = NOTIFICATION_BODY_VARIABLES,
): string {
  assertKnownVariables(text, allowed);
  return text.replaceAll(VARIABLE_PATTERN, (_match, name: string) => valueOf(values, name));
}

/** HTML substitution: each value is escaped before it joins the document. */
export function substituteHtml(
  text: string,
  values: NotificationValues,
  allowed: readonly string[] = NOTIFICATION_BODY_VARIABLES,
): string {
  assertKnownVariables(text, allowed);
  return text.replaceAll(VARIABLE_PATTERN, (_match, name: string) =>
    escapeHtml(valueOf(values, name)),
  );
}
