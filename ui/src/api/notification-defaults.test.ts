import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The church defaults read (FR-62, FR-70). The WhatsApp allowlist and the
 * church name keep their parsing; `slots` is the create's preset schedule,
 * parsed defensively so one malformed entry cannot poison the whole read.
 */

const gatewayRequest = vi.hoisted(() => vi.fn());

vi.mock('./gateway', () => ({ gatewayRequest }));

import { getNotificationDefaults, NOTIFICATION_DEFAULTS_PATH } from './notification-defaults';

const BASE = 'https://gateway.test';
const TOKEN = 'session-token';

describe('getNotificationDefaults', () => {
  beforeEach(() => {
    gatewayRequest.mockReset();
  });

  it('keeps the preset schedule and copies each kept entry', async () => {
    const rawSlots = [
      { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      { kind: 'last', anchor: 'event_end', offsetMinutes: 30 },
    ];
    gatewayRequest.mockResolvedValue({
      churchName: 'Grace Chapel',
      whatsappTemplates: { announce: 'service_announce_v1', reminder: '  ' },
      slots: rawSlots,
      smsMaxSegments: 5,
    });

    const defaults = await getNotificationDefaults(BASE, TOKEN);

    expect(gatewayRequest).toHaveBeenCalledWith(
      BASE,
      NOTIFICATION_DEFAULTS_PATH,
      expect.objectContaining({ sessionToken: TOKEN }),
    );
    // The read keeps churchName and the non-blank WhatsApp names as before.
    expect(defaults.churchName).toBe('Grace Chapel');
    expect(defaults.whatsappTemplates).toEqual({ announce: 'service_announce_v1' });
    expect(defaults.slots).toEqual(rawSlots);
    expect(defaults.smsMaxSegments).toBe(5);
    // Copies, not aliases: a later mutation of the read cannot reach this state.
    expect(defaults.slots[0]).not.toBe(rawSlots[0]);
  });

  it('drops every malformed slot entry and keeps the valid ones', async () => {
    gatewayRequest.mockResolvedValue({
      slots: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'nope', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'announce', anchor: 'nope', offsetMinutes: 0 },
        { kind: 'announce', anchor: 'revision', offsetMinutes: 1.5 },
        { kind: 'announce', anchor: 'revision', offsetMinutes: '0' },
        { kind: 'announce', anchor: 'revision', offsetMinutes: Number.POSITIVE_INFINITY },
        { kind: 'announce', anchor: 'revision' },
        null,
        'not a slot',
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: 15 },
      ],
    });

    const defaults = await getNotificationDefaults(BASE, TOKEN);

    expect(defaults.slots).toEqual([
      { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: 15 },
    ]);
  });

  it('treats a missing or non-array slots value as no preset', async () => {
    gatewayRequest.mockResolvedValue({ churchName: 'Grace Chapel' });
    expect((await getNotificationDefaults(BASE, TOKEN)).slots).toEqual([]);

    gatewayRequest.mockResolvedValue({ slots: { kind: 'announce' } });
    expect((await getNotificationDefaults(BASE, TOKEN)).slots).toEqual([]);
  });

  it('reads a missing segment cap as the server default, never zero', async () => {
    gatewayRequest.mockResolvedValue({ churchName: 'Grace Chapel' });
    // A zero fallback would warn on every body; the server's own default is 3.
    expect((await getNotificationDefaults(BASE, TOKEN)).smsMaxSegments).toBe(3);

    gatewayRequest.mockResolvedValue({ smsMaxSegments: 7 });
    expect((await getNotificationDefaults(BASE, TOKEN)).smsMaxSegments).toBe(7);
  });
});
