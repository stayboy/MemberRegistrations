import { describe, expect, it } from 'vitest';
import { cadenceAllows } from '../../src/domain/notifications/skip.js';
import { applySendPolicy } from '../../src/domain/notifications/send-policy.js';
import { quietHoldUntil } from '../../src/domain/notifications/quiet-hours.js';
import {
  isPdfBytes,
  isValidHttpsLink,
  shortMediaToken,
} from '../../src/domain/occurrence-media.js';

const frame = { hasStarts: true, hasLast: true, isFirst: false, isLast: false };

describe('trigger kind cadence and quiet-hours classification', () => {
  it('delivers opened and activity-start on all/essential/minimal, and filters media_posted on minimal', () => {
    for (const kind of ['occurrence_opened', 'activity_start'] as const) {
      expect(cadenceAllows('all', kind, frame)).toBe(true);
      expect(cadenceAllows('essential', kind, frame)).toBe(true);
      expect(cadenceAllows('minimal', kind, frame)).toBe(true);
    }
    expect(cadenceAllows('all', 'media_posted', frame)).toBe(true);
    expect(cadenceAllows('essential', 'media_posted', frame)).toBe(true);
    expect(cadenceAllows('minimal', 'media_posted', frame)).toBe(false);
  });

  it('bypasses the send window for opened and activity-start, holds media_posted outside it', () => {
    const defaults = {
      sendFrom: '08:00',
      sendTo: '20:00',
      sendHour: '14:00',
      churchTimezone: 'UTC',
    };
    const late = new Date('2026-12-23T22:00:00.000Z');
    expect(applySendPolicy(late, 'occurrence_opened', 'window', defaults).toISOString()).toBe(
      late.toISOString(),
    );
    expect(applySendPolicy(late, 'activity_start', 'window', defaults).toISOString()).toBe(
      late.toISOString(),
    );
    expect(applySendPolicy(late, 'media_posted', 'window', defaults).toISOString()).toBe(
      '2026-12-24T08:00:00.000Z',
    );
  });

  it('bypasses quiet hours for opened and activity-start and holds media_posted to the opening', () => {
    const defaults = {
      sendMode: 'always' as const,
      sendFrom: '08:00',
      sendTo: '20:00',
      sendHour: '14:00',
      churchTimezone: 'UTC',
    };
    const quiet = { quietFrom: '22:00', quietHours: 4 };
    const late = new Date('2026-12-23T22:30:00.000Z');
    expect(quietHoldUntil(late, 'occurrence_opened', quiet, defaults).toISOString()).toBe(
      late.toISOString(),
    );
    expect(quietHoldUntil(late, 'activity_start', quiet, defaults).toISOString()).toBe(
      late.toISOString(),
    );
    const held = quietHoldUntil(late, 'media_posted', quiet, defaults);
    expect(held.getTime()).toBeGreaterThan(late.getTime());
    expect(held.toISOString()).toBe('2026-12-24T02:00:00.000Z');
  });
});

describe('occurrence media validation', () => {
  it('accepts only https links with a host up to 2048 characters', () => {
    expect(isValidHttpsLink('https://example.org/live')).toBe(true);
    expect(isValidHttpsLink('http://example.org/live')).toBe(false);
    expect(isValidHttpsLink('https://example.org/' + 'a'.repeat(2048))).toBe(false);
    expect(isValidHttpsLink('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsLink('https://user:pass@example.org/live')).toBe(false);
    expect(isValidHttpsLink('https://user@example.org/live')).toBe(false);
  });

  it('sniffs the PDF magic bytes and names the short sixteen-hex token', () => {
    expect(isPdfBytes(Buffer.from('%PDF-1.7\n'))).toBe(true);
    expect(isPdfBytes(Buffer.from('<html>'))).toBe(false);
    const token = '0123456789abcdef'.repeat(4);
    expect(shortMediaToken(token)).toBe('0123456789abcdef');
  });
});
