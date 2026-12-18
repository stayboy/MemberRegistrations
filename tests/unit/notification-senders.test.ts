import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ResendNotificationSender,
  type NotificationPayload,
} from '../../src/messaging/notification-sender.js';

/**
 * FR-78: the reply-to the officer previews is the one the member receives, so the
 * email adapter sets the provider `reply_to` from the frozen per-message value
 * (AC-85) and from nothing else - no constructor wiring, no live defaults. A
 * payload that carries none sends no header.
 */
afterEach(() => {
  vi.unstubAllGlobals();
});

async function postedBody(payload: NotificationPayload): Promise<Record<string, unknown>> {
  const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  const sender = new ResendNotificationSender('re_test_key', 'noreply@example.test');
  await sender.send('ama@example.test', payload);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe('https://api.resend.com/emails');
  return JSON.parse(String(init.body)) as Record<string, unknown>;
}

describe('ResendNotificationSender reply-to (FR-78, AC-85)', () => {
  it('sets reply_to from the payload’s frozen value', async () => {
    const body = await postedBody({
      subject: 'Sunday',
      html: '<p>Hello</p>',
      text: 'Hello',
      replyTo: 'events@example.org',
    });

    expect(body.reply_to).toBe('events@example.org');
  });

  it('sends no reply_to when the payload carries none', async () => {
    const body = await postedBody({ subject: 'Sunday', html: '<p>Hello</p>', text: 'Hello' });

    expect(body).not.toHaveProperty('reply_to');
  });
});
