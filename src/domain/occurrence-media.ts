/**
 * Occurrence media validation and token helpers
 * (member-registrations-event-occurrence-media.md Q16–Q18).
 *
 * Pure rules shared by the write routes and the public capability route:
 * HTTPS links only (never fetched by the server), PDFs sniffed by magic bytes
 * and capped at 10 MiB, and the first-party `/m/<token>` address forms. The
 * short form is the first sixteen hex characters of the full token; the full
 * form is the whole token, and both resolve through the same live token check.
 */

export const OCCURRENCE_MEDIA_KINDS = ['link', 'pdf'] as const;
export type OccurrenceMediaKind = (typeof OCCURRENCE_MEDIA_KINDS)[number];

export const OCCURRENCE_MEDIA_STATUSES = ['draft', 'published', 'withdrawn'] as const;
export type OccurrenceMediaStatus = (typeof OCCURRENCE_MEDIA_STATUSES)[number];

export const TRIGGER_KINDS = ['occurrence_opened', 'activity_start', 'media_posted'] as const;
export type TriggerKind = (typeof TRIGGER_KINDS)[number];

export const MEDIA_TITLE_MAX = 200;
export const MEDIA_DESCRIPTION_MAX = 280;
export const MEDIA_LINK_MAX = 2048;
export const MEDIA_PDF_MAX_BYTES = 10 * 1024 * 1024;

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

/** The token as `/m/<16-hex>` addresses it. */
export function shortMediaToken(token: string): string {
  return token.slice(0, 16);
}

/** The relative public capability path; callers prepend the configured origin. */
export function mediaUrlPath(token: string): string {
  return `/m/${token}`;
}

export function shortMediaUrlPath(token: string): string {
  return `/m/${shortMediaToken(token)}`;
}

/** The PDF magic-byte sniff: a valid PDF begins with `%PDF-`. */
export function isPdfBytes(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC.length) return false;
  return PDF_MAGIC.every((value, index) => bytes[index] === value);
}

/**
 * Refuses a link whose scheme or host cannot be trusted: HTTPS only, a host
 * present, no control characters, and no more than 2048 characters. The server
 * never fetches the target; it validates and later redirects with a 302.
 */
export function isValidHttpsLink(value: string): boolean {
  if (value.length === 0 || value.length > MEDIA_LINK_MAX) return false;
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f || /\s/.test(character)) return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  return (
    parsed.protocol === 'https:' &&
    parsed.hostname.length > 0 &&
    parsed.username.length === 0 &&
    parsed.password.length === 0
  );
}

/** A JS Date from an ISO-8601 instant with an offset, or null. */
export function parseInstant(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
