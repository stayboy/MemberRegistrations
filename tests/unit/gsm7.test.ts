import { describe, expect, it } from 'vitest';
import {
  GSM_BASIC,
  GSM_EXTENSION,
  SEPARATOR,
  isGsm7,
  septets,
  toGsm7,
} from '../../src/domain/gsm7.js';

describe('the GSM 03.38 alphabet', () => {
  it('transliterates diacritics and typographic punctuation to the basic table', () => {
    expect(toGsm7('Café')).toBe('Cafe');
    expect(toGsm7('naïve résumé')).toBe('naive resume');
    expect(toGsm7('don’t ‘quote’ “this”')).toBe("don't 'quote' \"this\"");
    expect(toGsm7('a–b—c')).toBe('a-b-c');
    expect(toGsm7('wait…')).toBe('wait...');
    expect(toGsm7('A·B')).toBe('A-B');
    expect(toGsm7('A\u00A0B')).toBe('A B');
    expect(toGsm7('🎉')).toBe('?');
  });

  it('is idempotent', () => {
    const once = toGsm7('Résumé — “Église”… 🎉');
    expect(toGsm7(once)).toBe(once);
  });

  it('keeps a basic character and replaces an extension one', () => {
    expect(toGsm7('£§¡')).toBe('£§¡');
    expect(toGsm7('€')).toBe('?');
  });

  it('recognises only the basic table as GSM-7', () => {
    expect(isGsm7('plain ASCII')).toBe(true);
    expect(isGsm7('café')).toBe(true); // é is in the basic table
    expect(isGsm7('a\nb')).toBe(true);
    expect(isGsm7('€')).toBe(false);
    expect(isGsm7('🎉')).toBe(false);
  });

  it('counts basic characters as one septet and extension characters as two', () => {
    expect(septets('')).toBe(0);
    expect(septets('abc')).toBe(3);
    expect(septets('€')).toBe(2);
    expect(septets('a€b')).toBe(4);
  });

  it('exports both tables', () => {
    expect(GSM_BASIC.has('a')).toBe(true);
    expect(GSM_BASIC.has('€')).toBe(false);
    expect(GSM_EXTENSION.has('€')).toBe(true);
  });

  it('keeps the separator inside the basic table', () => {
    expect(isGsm7(SEPARATOR)).toBe(true);
    expect(septets(SEPARATOR)).toBe(SEPARATOR.length);
  });
});
