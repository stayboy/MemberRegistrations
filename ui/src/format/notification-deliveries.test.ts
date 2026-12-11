import { describe, expect, it } from 'vitest';
import type { NotificationDeliveryRow } from '../api/notification-deliveries';
import { deliveryReadState, isReplayableDelivery } from './notification-deliveries';

function row(overrides: Partial<NotificationDeliveryRow> = {}): NotificationDeliveryRow {
  return {
    id: 'del-1',
    instanceId: 'inst-1',
    memberId: 'member-1',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'reminder',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-1',
    destinationMasked: 'k•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-26T09:01:00.000Z',
    createdAt: '2026-11-26T09:00:00.000Z',
    readAt: null,
    ...overrides,
  };
}

describe('deliveryReadState', () => {
  it('marks an own sent row Read only when the member read it', () => {
    expect(deliveryReadState(row({ readAt: null }))).toBe('Unread');
    expect(deliveryReadState(row({ readAt: '2026-11-26T10:00:00.000Z' }))).toBe('Read');
  });

  it('gives a guardian-routed sent row no read state of its own', () => {
    expect(
      deliveryReadState(
        row({ routedVia: 'guardian', contactId: 'guardian-contact', readAt: null }),
      ),
    ).toBeNull();
  });

  it('gives a non-sent row no read state', () => {
    expect(deliveryReadState(row({ status: 'pending', sentAt: null }))).toBeNull();
  });
});

describe('isReplayableDelivery', () => {
  it('offers replay for a sent non-change delivery only', () => {
    expect(isReplayableDelivery(row({ status: 'sent', kind: 'announce' }))).toBe(true);
    expect(isReplayableDelivery(row({ status: 'sent', kind: 'change' }))).toBe(false);
    expect(isReplayableDelivery(row({ status: 'failed', kind: 'announce' }))).toBe(false);
  });
});
