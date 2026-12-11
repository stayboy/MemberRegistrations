import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { cursorTimestampSchema, decodeCursor, encodeCursor } from '../../src/repos/cursors.js';
import { ValidationError } from '../../src/errors/domain-errors.js';

/**
 * Opaque keyset cursors: a cursor that decodes to an object without the keys
 * the caller's keyset reads, or whose value is not the type that key binds, is
 * refused exactly like a mangled one - never an empty page and never a driver
 * error (FR-49's grid, FR-51's drawer).
 */
const gridKeys = { c: cursorTimestampSchema, i: z.string().uuid() };
const inboxKeys = { r: z.boolean(), c: cursorTimestampSchema, i: z.string().uuid() };
const uuid = 'a7f4e2c1-0b3d-4e5f-8a9b-1c2d3e4f5a6b';

describe('decodeCursor', () => {
  it('returns the payload a real cursor decodes to', () => {
    const cursor = encodeCursor({ c: '2026-12-07T10:00:00.000Z', i: uuid });
    expect(decodeCursor(cursor, gridKeys)).toEqual({
      c: '2026-12-07T10:00:00.000Z',
      i: uuid,
    });
  });

  it('answers null for an absent or empty cursor', () => {
    expect(decodeCursor(undefined, gridKeys)).toBeNull();
    expect(decodeCursor('', gridKeys)).toBeNull();
  });

  it('refuses a cursor that does not decode', () => {
    expect(() => decodeCursor('!!not-a-cursor!!', gridKeys)).toThrow(ValidationError);
  });

  it('refuses a decoded object with none of the keyset keys', () => {
    // {"x":1} is valid JSON and valid base64url - still not a cursor the API
    // issued, and silently reading `undefined` keys would be an empty page.
    const cursor = Buffer.from(JSON.stringify({ x: 1 }), 'utf8').toString('base64url');
    expect(() => decodeCursor(cursor, gridKeys)).toThrow(ValidationError);
  });

  it('refuses a decoded object missing even one of the keys', () => {
    const cursor = encodeCursor({ c: '2026-12-07T10:00:00.000Z' });
    expect(() => decodeCursor(cursor, gridKeys)).toThrow(ValidationError);
  });

  it('refuses a valid-shaped cursor whose `c` is not a timestamp', () => {
    // Right keys, wrong value: `::timestamptz` would answer 500 at the bind, so
    // the decode refuses it as the cursor it is not.
    const cursor = Buffer.from(JSON.stringify({ c: 'yesterday', i: uuid }), 'utf8').toString(
      'base64url',
    );
    expect(() => decodeCursor(cursor, gridKeys)).toThrow(ValidationError);
  });

  it('refuses a valid-shaped cursor whose `i` is not a uuid', () => {
    const cursor = Buffer.from(
      JSON.stringify({ c: '2026-12-07T10:00:00.000Z', i: 'a7f4e2c1' }),
      'utf8',
    ).toString('base64url');
    expect(() => decodeCursor(cursor, gridKeys)).toThrow(ValidationError);
  });

  it('accepts the microsecond-exact timestamp the delivery reads emit', () => {
    const cursor = encodeCursor({ c: '2026-12-07T10:00:00.123456Z', i: uuid });
    expect(decodeCursor(cursor, gridKeys)).toEqual({
      c: '2026-12-07T10:00:00.123456Z',
      i: uuid,
    });
  });

  it('refuses a timestamp PostgreSQL cannot bind, though its shape is right', () => {
    // Year 0000 passes a calendar-shaped check but `::timestamptz` refuses it,
    // so a right-shaped cursor must be a `422`, never a 500 (FR-49, FR-51).
    const cursor = Buffer.from(
      JSON.stringify({ c: '0000-01-01T00:00:00.000Z', i: uuid }),
      'utf8',
    ).toString('base64url');
    let thrown: unknown;
    try {
      decodeCursor(cursor, gridKeys);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ValidationError);
    expect((thrown as ValidationError).code).toBe('cursor_not_valid');
  });

  it('refuses the same hand-made cursor with the route’s advertised code', () => {
    const cursor = Buffer.from(
      JSON.stringify({ c: '2026-12-07T10:00:00.000Z', i: 'a7f4e2c1' }),
      'utf8',
    ).toString('base64url');
    let thrown: unknown;
    try {
      decodeCursor(cursor, gridKeys);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ValidationError);
    expect((thrown as ValidationError).code).toBe('cursor_not_valid');
  });

  it('validates the inbox keyset’s boolean as a boolean', () => {
    const cursor = encodeCursor({ r: true, c: '2026-12-07T10:00:00.000Z', i: uuid });
    expect(decodeCursor(cursor, inboxKeys)).toEqual({
      r: true,
      c: '2026-12-07T10:00:00.000Z',
      i: uuid,
    });
    const wrong = Buffer.from(
      JSON.stringify({ r: 'true', c: '2026-12-07T10:00:00.000Z', i: uuid }),
      'utf8',
    ).toString('base64url');
    expect(() => decodeCursor(wrong, inboxKeys)).toThrow(ValidationError);
  });
});
