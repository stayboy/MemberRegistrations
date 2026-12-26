import { createHmac, randomInt } from 'node:crypto';
import { zonedWallClockToUtc } from './notifications/plan.js';

/**
 * Verified anonymous access code helpers
 * (member-registrations-verified-anonymous-access.md, Q3–Q6, Q16–Q17).
 *
 * A six-digit numeric code from a CSPRNG (`000000`–`999999`, leading zeros
 * significant) is stored only as `HMAC-SHA-256(USSD_CODE_PEPPER,
 * 'event-access:' || sixDigits)` in lowercase hex together with the masked
 * display hint `NN***N` (first two digits, three mask characters and last
 * digit). Input normalisation trims the value, ignores ASCII whitespace and
 * hyphens, and requires exactly six ASCII digits.
 */

export const ACCESS_CODE_DOMAIN_PREFIX = 'event-access:';
export const ACCESS_CODE_DIGITS = 6;
export const ACCESS_CODE_HINT_PATTERN = /^[0-9]{2}\*{3}[0-9]$/;
export const ACCESS_CODE_EXPIRY_CAP_DAYS = 7;
export const ACCESS_CODE_ATTEMPT_LIMIT = 5;
export const ACCESS_CODE_ATTEMPT_WINDOW_MINUTES = 15;
/**
 * Deliberately the same literal as ACCESS_CODE_DOMAIN_PREFIX: one is the HMAC
 * domain separator and one is the auth_rate_limits key prefix (Q4/Q16). Keep
 * both explicit rather than deduplicating them.
 */
export const ACCESS_CODE_RATE_LIMIT_PREFIX = 'event-access:';

const DAY_MS = 86_400_000;

export type AccessCodeStatus = 'active' | 'expired' | 'voided';

/** True when the value is exactly six ASCII digits. */
export function isSixDigitAccessCode(value: string): boolean {
  return /^[0-9]{6}$/.test(value);
}

/** A fresh six-digit CSPRNG code with leading zeros preserved. */
export function generateAccessCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(ACCESS_CODE_DIGITS, '0');
}

/**
 * Masked display hint `NN***N`: first two digits, three mask characters and
 * the last digit (`482911` -> `48***1`). Derived from the plaintext at issue
 * before it is discarded; the plaintext itself is never stored.
 */
export function accessCodeHint(sixDigits: string): string {
  if (!isSixDigitAccessCode(sixDigits)) {
    throw new Error('An access code hint requires six ASCII digits');
  }
  return `${sixDigits.slice(0, 2)}***${sixDigits.slice(5)}`;
}

/**
 * Normalise caller input: trim, ignore ASCII whitespace (including spaces) and
 * hyphens, then require exactly six ASCII digits. Returns null when invalid.
 */
export function normalizeAccessCode(input: string): string | null {
  const compact = input.trim().replace(/[\t\n\v\f\r -]/g, '');
  return isSixDigitAccessCode(compact) ? compact : null;
}

/** The deterministic lowercase hex HMAC stored on the code row. */
export function hashAccessCode(sixDigits: string, pepper: string): string {
  return createHmac('sha256', pepper)
    .update(`${ACCESS_CODE_DOMAIN_PREFIX}${sixDigits}`)
    .digest('hex');
}

/** Derived status: voided wins over expired, which wins over active. */
export function deriveAccessCodeStatus(
  code: { voidedAt: Date | string | null; expiresAt: Date | string },
  now: Date = new Date(),
): AccessCodeStatus {
  if (code.voidedAt !== null && code.voidedAt !== undefined) return 'voided';
  const expiresAt = code.expiresAt instanceof Date ? code.expiresAt : new Date(code.expiresAt);
  return expiresAt.getTime() <= now.getTime() ? 'expired' : 'active';
}

export interface OccurrenceExpiryFacts {
  /** The occurrence date (UTC calendar date, event timezone wall date). */
  date: string;
  timezone: string;
  /** The occurrence's effective end wall-clock time, or null for end of day. */
  endTime: string | null;
}

function wallClock(value: string): string {
  return /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : '00:00';
}

/** The occurrence's effective end instant in the event timezone (Q6). */
export function occurrenceExpiryDefault(facts: OccurrenceExpiryFacts): Date {
  if (facts.endTime) {
    return zonedWallClockToUtc(facts.date, wallClock(facts.endTime), facts.timezone);
  }
  const endOfDay = zonedWallClockToUtc(facts.date, '23:59', facts.timezone);
  return new Date(endOfDay.getTime() + 59_999);
}

/** The latest instant a code may expire: occurrence end + 7 days. */
export function occurrenceExpiryCap(facts: OccurrenceExpiryFacts): Date {
  return new Date(occurrenceExpiryDefault(facts).getTime() + ACCESS_CODE_EXPIRY_CAP_DAYS * DAY_MS);
}
