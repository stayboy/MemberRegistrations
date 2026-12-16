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
 */

export const COMPOSE_DRAFT_VERSION = 1;
export const COMPOSE_DRAFT_PREFIX = 'notification-compose:';

/** The authored fields the officer typed, kept per mode. */
export interface ComposeDraftContent {
  readonly body: string;
  readonly subject: string;
}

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
  /** Null from a reason, whose text is the reason's own. */
  readonly content: ComposeDraftContent | null;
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
  const content = record.content;
  let authored: ComposeDraftContent | null = null;
  if (content !== null && content !== undefined) {
    if (typeof content !== 'object') return null;
    const fields = content as Record<string, unknown>;
    if (typeof fields.body !== 'string' || typeof fields.subject !== 'string') return null;
    authored = { body: fields.body, subject: fields.subject };
  }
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
    content: authored,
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
