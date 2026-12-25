import { describe, expect, it } from 'vitest';
import {
  decodeMediaShortCode,
  encodeMediaShortBits,
  isValidMediaShortBaseUrl,
  mediaShortAbsoluteUrl,
  mediaShortCode,
  mediaShortDisplayUrl,
  mediaShortHostname,
  mediaTokenPrefix,
  normalizeMediaShortCode,
} from '../../src/domain/occurrence-media.js';

const TOKEN = '0123456789abcdef'.repeat(4);

describe('occurrence media shortened code (Crockford base32, 10 chars, 50 bits)', () => {
  it('encodes a 50-bit value canonically in lowercase Crockford base32', () => {
    expect(encodeMediaShortBits(0n)).toBe('0000000000');
    expect(encodeMediaShortBits(1n)).toBe('0000000001');
    expect(encodeMediaShortBits(31n)).toBe('000000000z');
    expect(encodeMediaShortBits(32n)).toBe('0000000010');
    expect(encodeMediaShortBits((1n << 50n) - 1n)).toBe('zzzzzzzzzz');
    expect(() => encodeMediaShortBits(-1n)).toThrow(/50-bit/);
    expect(() => encodeMediaShortBits(1n << 50n)).toThrow(/50-bit/);
  });

  it('derives the code from the token first 50 bits and the 12-hex prefix from the top 48', () => {
    const bits = BigInt('0x0123456789abc') >> 2n;
    const code = encodeMediaShortBits(bits);
    expect(mediaShortCode(TOKEN)).toBe(code);
    expect(mediaTokenPrefix(TOKEN)).toBe('0123456789ab');
    const decoded = decodeMediaShortCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded!.canonical).toBe(code);
    expect(decoded!.bits).toBe(bits);
    expect(decoded!.prefix).toBe('0123456789ab');
    expect(mediaShortCode(TOKEN)).toHaveLength(10);
    expect(() => mediaShortCode('abcd')).toThrow(/13 hex/);
  });

  it('normalises case, hyphens, I/L to 1 and O to 0, keeping B/8, S/5, Z/2 and G/6 distinct', () => {
    const code = mediaShortCode(TOKEN);
    expect(normalizeMediaShortCode(code.toUpperCase())).toBe(code);
    expect(normalizeMediaShortCode(`${code.slice(0, 5)}-${code.slice(5)}`)).toBe(code);
    expect(normalizeMediaShortCode('9C1E-4A7B-2D')).toBe('9c1e4a7b2d');
    expect(normalizeMediaShortCode('iiiiiiiiii')).toBe('1111111111');
    expect(normalizeMediaShortCode('LLLLLLLLLL')).toBe('1111111111');
    expect(normalizeMediaShortCode('oooooooooo')).toBe('0000000000');
    expect(normalizeMediaShortCode('OOOO-OOOO-OO')).toBe('0000000000');

    const decoded = decodeMediaShortCode('9C1E-4A7B-2D');
    expect(decoded?.canonical).toBe('9c1e4a7b2d');
    expect(decoded?.prefix).toMatch(/^[a-f0-9]{12}$/);

    const pairs: Array<[string, string]> = [
      ['bbbbbbbbbb', '8888888888'],
      ['ssssssssss', '5555555555'],
      ['zzzzzzzzzz', '2222222222'],
      ['gggggggggg', '6666666666'],
    ];
    for (const [left, right] of pairs) {
      expect(decodeMediaShortCode(left)!.canonical).toBe(left);
      expect(decodeMediaShortCode(right)!.canonical).toBe(right);
      expect(decodeMediaShortCode(left)!.bits).not.toBe(decodeMediaShortCode(right)!.bits);
    }
  });

  it('rejects an invalid alphabet or length', () => {
    for (const invalid of [
      '',
      '000000000',
      '00000000000',
      'uuuuuuuuuu',
      'abc defghj',
      '9c1e4a7b2!',
      '9c1e_4a7b2',
      '9c1e4a7b2\u00e9',
      '--------',
      '--------00000000001',
    ]) {
      expect(normalizeMediaShortCode(invalid), invalid).toBeNull();
      expect(decodeMediaShortCode(invalid), invalid).toBeNull();
    }
  });

  it('builds the absolute https link and the scheme-less handset display', () => {
    expect(mediaShortAbsoluteUrl('https://bit.ly/', '9c1e4a7b2d')).toBe(
      'https://bit.ly/9c1e4a7b2d',
    );
    expect(mediaShortDisplayUrl('https://bit.ly', '9c1e4a7b2d')).toBe('bit.ly/9c1e4a7b2d');
    expect(mediaShortHostname('http://localhost:3000')).toBe('localhost');
    expect(isValidMediaShortBaseUrl('https://abcdefghijklmnopqrs')).toBe(true);
    expect(isValidMediaShortBaseUrl('https://abcdefghijklmnopqrst')).toBe(false);
    expect(isValidMediaShortBaseUrl('ftp://bit.ly')).toBe(false);
    expect(isValidMediaShortBaseUrl('https://user:pass@bit.ly')).toBe(false);
    expect(isValidMediaShortBaseUrl('not-a-url')).toBe(false);
  });
});
