import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getNotificationSummary,
  listMemberNotificationDeliveries,
  listNotificationDeliveries,
  retryNotificationDeliveries,
  sendNotificationFailureDigest,
} from './notification-deliveries';

const BASE = 'https://gateway.test';
const TOKEN = 'session-token';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requestUrl(call: number): string {
  return String(fetchMock.mock.calls[call]?.[0] ?? '');
}

function requestOptions(call: number): RequestInit {
  return (fetchMock.mock.calls[call]?.[1] ?? {}) as RequestInit;
}

describe('the deliveries reads', () => {
  it('sends the whole bar and omits absent values', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await listNotificationDeliveries(BASE, TOKEN, {
      from: '2026-11-20',
      to: '2026-11-26',
      channel: 'sms',
      status: 'retryable',
      q: 'Sunday Service',
    });

    expect(requestUrl(0)).toBe(
      `${BASE}/gateway/v1/notification-deliveries?channel=sms&status=retryable&q=Sunday+Service&from=2026-11-20&to=2026-11-26`,
    );
    expect(requestOptions(0).headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
  });

  it('scopes the summary to the range', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        from: '2026-11-20',
        to: '2026-11-26',
        overall: { sent: 1, skipped: 0, failed: 0, queued: 0 },
        retryableFailed: 0,
        channels: [],
      }),
    );

    await getNotificationSummary(BASE, TOKEN, { from: '2026-11-20', to: '2026-11-26' });

    expect(requestUrl(0)).toBe(
      `${BASE}/gateway/v1/notification-summary?from=2026-11-20&to=2026-11-26`,
    );
  });

  it('pages a member history by its cursor', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], nextCursor: 'next' }));

    await listMemberNotificationDeliveries(BASE, TOKEN, 'M-1001', { cursor: 'cursor-1' });

    expect(requestUrl(0)).toBe(
      `${BASE}/gateway/v1/members/M-1001/notification-deliveries?cursor=cursor-1`,
    );
  });

  it('asks the member history for a stored or derived status', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

    await listMemberNotificationDeliveries(BASE, TOKEN, 'M-1001', { status: 'queued' });

    expect(requestUrl(0)).toBe(
      `${BASE}/gateway/v1/members/M-1001/notification-deliveries?status=queued`,
    );
  });
});

describe('the delivery verbs', () => {
  it('posts the explicit ids and never a filter', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ retried: 1, refused: 0, results: [] }));

    await retryNotificationDeliveries(BASE, TOKEN, ['delivery-1', 'delivery-2']);

    expect(requestUrl(0)).toBe(`${BASE}/gateway/v1/notification-deliveries/retry`);
    expect(requestOptions(0).method).toBe('POST');
    expect(JSON.parse(String(requestOptions(0).body))).toEqual({
      ids: ['delivery-1', 'delivery-2'],
    });
  });

  it('posts the digest and reads its result', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        recipient: 'o•••@example.test',
        failureCount: 16,
        sentAt: '2026-11-26T15:00:00.000Z',
      }),
    );

    const result = await sendNotificationFailureDigest(BASE, TOKEN);

    expect(requestUrl(0)).toBe(`${BASE}/gateway/v1/notification-digest`);
    expect(result.failureCount).toBe(16);
  });
});
