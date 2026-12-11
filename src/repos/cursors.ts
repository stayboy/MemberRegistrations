import { z, type ZodType } from 'zod';
import { ValidationError } from '../errors/domain-errors.js';

/**
 * Opaque keyset cursors (FR-49's grid, FR-51's drawer). The cursor is the
 * ordering key of a page's last row, base64url-encoded so a client copies it
 * verbatim; the repository turns it back into a keyset predicate. A cursor
 * that does not decode, that decodes without the keys the caller's keyset
 * reads, or whose value is not the type that key binds, is refused rather than
 * ignored, so a truncated, hand-mangled or hand-made cursor never silently
 * restarts a list and never reaches a `::timestamptz` or `::uuid` bind.
 */
export function encodeCursor(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/**
 * A cursor timestamp this API issues: an ISO-8601 UTC instant at millisecond
 * or microsecond precision. Zod's `datetime()` checks the shape and the
 * calendar but admits year `0000`, which PostgreSQL refuses at the
 * `::timestamptz` bind - so a right-shaped cursor would answer 500 instead of
 * `422 cursor_not_valid` (FR-49, FR-51). The lower bound is therefore stated
 * here, once, for every keyset that carries a timestamp.
 */
export const cursorTimestampSchema = z
  .string()
  .datetime()
  .refine((value) => !value.startsWith('0000-'), {
    message: 'must be a timestamp this API issued',
  });

export function decodeCursor(
  cursor: string | undefined,
  keys: Record<string, ZodType>,
): Record<string, unknown> | null {
  if (cursor === undefined || cursor === '') return null;
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const value = parsed as Record<string, unknown>;
      if (Object.entries(keys).every(([key, schema]) => schema.safeParse(value[key]).success)) {
        return value;
      }
    }
  } catch {
    // falling through to the refusal
  }
  throw new ValidationError('cursor must be a cursor this API issued', 'cursor_not_valid');
}
