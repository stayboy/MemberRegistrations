import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { smsSegments, ussdScreens } from './notification-counters';

interface CounterRow {
  readonly input: string;
  readonly smsSegments: number;
  readonly ussdScreens: number;
}

/**
 * The UI side of the counter fixture pair. A cross-workspace import has no path
 * here, so both lanes read `tests/fixtures/notification-counters.json`; a change
 * to the server's SMS or USSD rules moves this table or fails there.
 */
const rows = JSON.parse(
  readFileSync(
    new URL('../../../tests/fixtures/notification-counters.json', import.meta.url),
    'utf8',
  ),
) as CounterRow[];

describe('the notification counter fixture', () => {
  it('covers every boundary the table claims', () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows.some((row) => row.input.length === 160)).toBe(true);
    expect(rows.some((row) => row.input.length === 161)).toBe(true);
    expect(rows.some((row) => row.input.length === 120)).toBe(true);
    expect(rows.some((row) => row.input.length === 121)).toBe(true);
  });

  it.each(rows)('counts $input as $smsSegments segments and $ussdScreens screens', (row) => {
    expect(smsSegments(row.input).segments).toBe(row.smsSegments);
    expect(ussdScreens(row.input, 120)).toBe(row.ussdScreens);
  });

  it('names the encoding behind each SMS count', () => {
    expect(smsSegments('Hello world').encoding).toBe('gsm7');
    expect(smsSegments('{}[]~^|\\').encoding).toBe('gsm7');
    expect(smsSegments('Happy day 🎉').encoding).toBe('ucs2');
    // Each extension character costs two septets, so eight characters bill sixteen.
    expect(smsSegments('{}[]~^|\\').length).toBe(16);
  });
});
