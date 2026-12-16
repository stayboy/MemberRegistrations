import type {
  NotificationChangeAuthoredContent,
  NotificationChangeAuthoredEmail,
  NotificationChangeAuthoredWhatsapp,
} from '../api/notification-change';
import type { NotificationChannel } from '../api/notification-templates';
import { COMPOSE_PAGE_ORDER } from './notification-compose';
import type { ComposeStep } from './notification-compose';

/**
 * The composer's client-side draft (FR-83, Q6): its id, date, step and entries
 * in `sessionStorage`, keyed by event and date, carrying **no member data and no
 * bearer**. The document and its `composeEtag` are deliberately absent - a
 * restore re-composes with the same draft id and takes the fresh etag, so a
 * fact that moved is re-approved rather than replayed.
 *
 * One entry per `(event, date)`, versioned so a shape change drops a stale entry
 * instead of reading it as this one. A past date's entry is swept on mount.
 *
 * **v2** stores the draft's authored **content** as the draft write's own shape
 * (`NotificationChangeAuthoredContent`): the shared SMS + inbox body, the email's
 * subject and optional deviating body, and the WhatsApp binding. v1 held only
 * `{body, subject}` and never left this branch, so a v1 entry is dropped rather
 * than migrated.
 */

export const COMPOSE_DRAFT_VERSION = 2;
export const COMPOSE_DRAFT_PREFIX = 'notification-compose:';

export interface ComposeDraftEntry {
  readonly v: typeof COMPOSE_DRAFT_VERSION;
  readonly draftId: string;
  readonly occurrenceDate: string;
  readonly step: ComposeStep;
  readonly page: NotificationChannel;
  /** Null when the draft is written from scratch. */
  readonly reasonId: string | null;
  readonly reason: string;
  /** The inbox title the last compose returned; empty before the first compose. */
  readonly title: string;
  /**
   * The authored overrides, in the draft write's shape. Null from a reason until
   * a channel is taken over; from scratch it carries the body and subject the
   * Why step took.
   */
  readonly content: NotificationChangeAuthoredContent | null;
  readonly savedAt: string;
}

/** `notification-compose:{eventId}:{date}`, the key Q6 names. */
export function composeDraftKey(eventId: string, date: string): string {
  return `${COMPOSE_DRAFT_PREFIX}${eventId}:${date}`;
}

/**
 * A fresh draft id. The client owns it (FR-83): the server answers the same id
 * back on every compose, and the send's idempotency keys on it.
 */
export function newComposeDraftId(): string {
  return crypto.randomUUID();
}

function authoredFrom(value: unknown): NotificationChangeAuthoredContent | null | undefined {
  if (value === null) return null;
  if (value === undefined) return null;
  if (typeof value !== 'object') return undefined;

  const record = value as Record<string, unknown>;
  const content: {
    body?: string;
    email?: NotificationChangeAuthoredEmail;
    whatsapp?: NotificationChangeAuthoredWhatsapp;
  } = {};

  if (record.body !== undefined) {
    if (typeof record.body !== 'string') return undefined;
    content.body = record.body;
  }

  if (record.email !== undefined) {
    if (record.email === null || typeof record.email !== 'object') return undefined;
    const email = record.email as Record<string, unknown>;
    if (typeof email.subject !== 'string') return undefined;
    if (email.body !== undefined && typeof email.body !== 'string') return undefined;
    content.email =
      email.body !== undefined
        ? { subject: email.subject, body: email.body }
        : { subject: email.subject };
  }

  if (record.whatsapp !== undefined) {
    if (record.whatsapp === null || typeof record.whatsapp !== 'object') return undefined;
    const whatsapp = record.whatsapp as Record<string, unknown>;
    if (typeof whatsapp.template !== 'string') return undefined;
    const map = whatsapp.parameterMap;
    if (map === null || typeof map !== 'object') return undefined;
    const parameterMap: Record<string, number> = {};
    for (const [name, slot] of Object.entries(map as Record<string, unknown>)) {
      if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 1) return undefined;
      parameterMap[name] = slot;
    }
    content.whatsapp = { template: whatsapp.template, parameterMap };
  }

  return content;
}

function entryFrom(parsed: unknown, occurrenceDate: string): ComposeDraftEntry | null {
  if (parsed === null || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  if (record.v !== COMPOSE_DRAFT_VERSION) return null;
  if (record.occurrenceDate !== occurrenceDate) return null;
  if (typeof record.draftId !== 'string' || record.draftId.length === 0) return null;
  if (!isStep(record.step)) return null;
  if (!isPage(record.page)) return null;
  if (record.reasonId !== null && typeof record.reasonId !== 'string') return null;
  if (typeof record.reason !== 'string' || typeof record.title !== 'string') return null;
  const content = authoredFrom(record.content);
  if (content === undefined) return null;
  if (typeof record.savedAt !== 'string') return null;

  return {
    v: COMPOSE_DRAFT_VERSION,
    draftId: record.draftId,
    occurrenceDate,
    step: record.step,
    page: record.page,
    reasonId: record.reasonId,
    reason: record.reason,
    title: record.title,
    content,
    savedAt: record.savedAt,
  };
}

function isStep(value: unknown): value is ComposeStep {
  return value === 'why' || value === 'content' || value === 'review';
}

function isPage(value: unknown): value is NotificationChannel {
  return typeof value === 'string' && (COMPOSE_PAGE_ORDER as readonly string[]).includes(value);
}

/** The saved entry for this event and date, or null when absent or unreadable. */
export function readComposeDraft(
  storage: Storage,
  eventId: string,
  date: string,
): ComposeDraftEntry | null {
  try {
    const raw = storage.getItem(composeDraftKey(eventId, date));
    return raw === null ? null : entryFrom(JSON.parse(raw), date);
  } catch {
    return null;
  }
}

/**
 * One entry per `(event, date)`; `savedAt` is the write's own instant. A blocked
 * storage loses only the refresh survival, never the compose.
 */
export function saveComposeDraft(
  storage: Storage,
  eventId: string,
  entry: ComposeDraftEntry,
): void {
  try {
    storage.setItem(composeDraftKey(eventId, entry.occurrenceDate), JSON.stringify(entry));
  } catch {
    // A blocked sessionStorage only loses the survival; the dialog still works.
  }
}

/** Cleared only when a send succeeds (FR-83); a plain close keeps the entry. */
export function clearComposeDraft(storage: Storage, eventId: string, date: string): void {
  try {
    storage.removeItem(composeDraftKey(eventId, date));
  } catch {
    // nothing to clear when the storage is blocked
  }
}

/**
 * Sweeps the entries whose date is before today (UTC, AGENTS §4). Returns the
 * keys removed, so a test can prove the sweep and a caller can log it.
 */
export function sweepComposeDrafts(storage: Storage, today: string): readonly string[] {
  const stale: string[] = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key === null || !key.startsWith(COMPOSE_DRAFT_PREFIX)) continue;
      const date = key.slice(key.lastIndexOf(':') + 1);
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date < today) stale.push(key);
    }
    for (const key of stale) storage.removeItem(key);
  } catch {
    return stale;
  }
  return stale;
}
