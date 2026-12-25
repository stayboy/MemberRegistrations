/**
 * Occurrence media validation and token helpers
 * (member-registrations-event-occurrence-media.md Q16–Q18, Q20).
 *
 * Pure rules shared by the write routes and the public capability routes:
 * HTTPS links only (never fetched by the server), PDFs sniffed by magic bytes
 * and capped at 10 MiB, and the first-party `/m/<token>` address plus the
 * shortened first-party link `<short-host>/<10-char Crockford base32>`.
 *
 * The short code carries the first 50 bits of the stable 256-bit token: the
 * top 48 bits are the token's first 12 hex characters, plus the top two bits
 * of the 13th. Encoding is canonical lowercase Crockford base32 (0-9 and
 * letters excluding I/L/O/U); input is case-insensitive with I/L -> 1, O -> 0
 * and hyphens ignored, while B/8, S/5, Z/2 and G/6 stay distinct.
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

/** The shortened code is 10 Crockford base32 characters = 50 bits. */
export const MEDIA_SHORT_CODE_LENGTH = 10;
/** The short host cap keeps the mock's two-item 10c screen inside 182 characters. */
export const MEDIA_SHORT_HOST_MAX_LENGTH = 19;
/** The token prefix looked up for a short code: the top 48 bits, 12 lowercase hex. */
export const MEDIA_SHORT_PREFIX_LENGTH = 12;

/** Canonical lowercase Crockford base32 alphabet (no I, L, O or U). */
const CROCKFORD_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

/** The token as the legacy `/m/<16-hex>` prefix addresses it. */
export function shortMediaToken(token: string): string {
  return token.slice(0, 16);
}

/** The relative public capability path; callers prepend the configured origin. */
export function mediaUrlPath(token: string): string {
  return `/m/${token}`;
}

/** The 12-hex prefix used for mint-time uniqueness and short-code lookup. */
export function mediaTokenPrefix(token: string): string {
  return token.slice(0, MEDIA_SHORT_PREFIX_LENGTH).toLowerCase();
}

function tokenBits(token: string): bigint {
  const prefix = token.slice(0, 13).toLowerCase();
  if (!/^[0-9a-f]{13}$/.test(prefix)) {
    throw new Error('An occurrence-media token is at least 13 hex characters');
  }
  // 13 hex digits are 52 bits; dropping the lowest two leaves the first 50.
  return BigInt(`0x${prefix}`) >> 2n;
}

/** Encode a 50-bit value as its canonical lowercase 10-character code. */
export function encodeMediaShortBits(bits: bigint): string {
  if (bits < 0n || bits >= 1n << 50n) {
    throw new Error('A media short code is a 50-bit value');
  }
  let value = bits;
  let out = '';
  for (let index = 0; index < MEDIA_SHORT_CODE_LENGTH; index += 1) {
    out = `${CROCKFORD_ALPHABET[Number(value & 31n)]}${out}`;
    value >>= 5n;
  }
  return out;
}

/** Normalise user input to the canonical lowercase code, or null if invalid. */
export function normalizeMediaShortCode(input: string): string | null {
  const compact = input.replace(/-/g, '').toLowerCase();
  if (compact.length !== MEDIA_SHORT_CODE_LENGTH) return null;
  let canonical = '';
  for (const character of compact) {
    if (character === 'i' || character === 'l') canonical += '1';
    else if (character === 'o') canonical += '0';
    else if (CROCKFORD_ALPHABET.includes(character)) canonical += character;
    else return null;
  }
  return canonical;
}

/** The stable short code derived from the token's first 50 bits. */
export function mediaShortCode(token: string): string {
  return encodeMediaShortBits(tokenBits(token));
}

export interface DecodedMediaShortCode {
  /** The canonical lowercase code. */
  canonical: string;
  /** The 50-bit value. */
  bits: bigint;
  /** The 12-hex token prefix (the top 48 bits). */
  prefix: string;
}

/** Decode any accepted short-code spelling to its value and token prefix. */
export function decodeMediaShortCode(input: string): DecodedMediaShortCode | null {
  const canonical = normalizeMediaShortCode(input);
  if (!canonical) return null;
  let bits = 0n;
  for (const character of canonical) {
    bits = (bits << 5n) | BigInt(CROCKFORD_ALPHABET.indexOf(character));
  }
  return {
    canonical,
    bits,
    prefix: (bits >> 2n).toString(16).padStart(MEDIA_SHORT_PREFIX_LENGTH, '0'),
  };
}

/** The configured short host, including any non-default port, lowercased. */
export function mediaShortHost(baseUrl: string): string {
  return new URL(baseUrl).host.toLowerCase();
}

/** The configured short hostname without a port, for host routing. */
export function mediaShortHostname(baseUrl: string): string {
  return new URL(baseUrl).hostname.toLowerCase();
}

/** The canonical shortened absolute URL: `https://<short-host>/<10-char code>`. */
export function mediaShortAbsoluteUrl(baseUrl: string, code: string): string {
  return `https://${mediaShortHost(baseUrl)}/${code}`;
}

/** The handset form: `<short-host>/<10-char code>` with no scheme. */
export function mediaShortDisplayUrl(baseUrl: string, code: string): string {
  return `${mediaShortHost(baseUrl)}/${code}`;
}

/** Whether a parsed short-link URL names an allowed origin and host length. */
export function isValidMediaShortBaseUrl(value: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  if (parsed.hostname.length === 0) return false;
  if (parsed.username.length > 0 || parsed.password.length > 0) return false;
  return (
    parsed.hostname.length <= MEDIA_SHORT_HOST_MAX_LENGTH &&
    parsed.host.length <= MEDIA_SHORT_HOST_MAX_LENGTH
  );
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
