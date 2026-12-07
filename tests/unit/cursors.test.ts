import { describe, expect, it } from 'vitest';
import { decodeCursor, encodeCursor } from '../../src/repos/cursors.js';
import { ValidationError } from '../../src/errors/domain-errors.js';

/**
 * Opaque keyset cursors: a cursor that decodes to an object without the keys
 * the caller's keyset reads is refused exactly like a mangled one - never an
 * empty page (FR-49's grid, FR-51's drawer).
 */
describe('decodeCursor', () => {
  it('returns the payload a real cursor decodes to', () => {
    const cursor = encodeCursor({ c: '2026-12-07T10:00:00.000Z', i: 'a7f4e2c1' });
    expect(decodeCursor(cursor, ['c', 'i'])).toEqual({
      c: '2026-12-07T10:00:00.000Z',
      i: 'a7f4e2c1',
    });
  });

  it('answers null for an absent or empty cursor', () => {
    expect(decodeCursor(undefined, ['c', 'i'])).toBeNull();
    expect(decodeCursor('', ['c', 'i'])).toBeNull();
  });

  it('refuses a cursor that does not decode', () => {
    expect(() => decodeCursor('!!not-a-cursor!!', ['c', 'i'])).toThrow(ValidationError);
  });

  it('refuses a decoded object with none of the keyset keys', () => {
    // {"x":1} is valid JSON and valid base64url - still not a cursor the API
    // issued, and silently reading `undefined` keys would be an empty page.
    const cursor = Buffer.from(JSON.stringify({ x: 1 }), 'utf8').toString('base64url');
    expect(() => decodeCursor(cursor, ['c', 'i'])).toThrow(ValidationError);
  });

  it('refuses a decoded object missing even one of the keys', () => {
    const cursor = encodeCursor({ c: '2026-12-07T10:00:00.000Z' });
    expect(() => decodeCursor(cursor, ['c', 'i'])).toThrow(ValidationError);
  });
});
