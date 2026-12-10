import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_USSD_BUDGET,
  paginateUssd,
  smsSegments,
} from '../../src/domain/notifications/render.js';

interface CounterRow {
  readonly input: string;
  readonly smsSegments: number;
  readonly ussdScreens: number;
}

/**
 * The server side of the counter fixture pair. The UI cannot import this
 * workspace's helpers, so both lanes read `tests/fixtures/notification-counters.json`;
 * a change to the server's SMS or USSD rules moves this table or fails here.
 */
const rows = JSON.parse(
  readFileSync(new URL('../fixtures/notification-counters.json', import.meta.url), 'utf8'),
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
    expect(paginateUssd(row.input, DEFAULT_USSD_BUDGET)).toHaveLength(row.ussdScreens);
  });
});
