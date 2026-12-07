import { ValidationError } from '../errors/domain-errors.js';

/**
 * Opaque keyset cursors (FR-49's grid, FR-51's drawer). The cursor is the
 * ordering key of a page's last row, base64url-encoded so a client copies it
 * verbatim; the repository turns it back into a keyset predicate. A cursor
 * that does not decode, or that decodes without the keys the caller's keyset
 * reads, is refused rather than ignored, so a truncated or hand-mangled cursor
 * never silently restarts a list.
 */
export function encodeCursor(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(
  cursor: string | undefined,
  keys: readonly string[],
): Record<string, unknown> | null {
  if (cursor === undefined || cursor === '') return null;
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && keys.every((key) => key in (parsed as object))) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // falling through to the refusal
  }
  throw new ValidationError('cursor must be a cursor this API issued', 'cursor_not_valid');
}
