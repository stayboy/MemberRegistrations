import { describe, expect, it } from 'vitest';
import { notificationDeliverySchema } from '../../src/schemas/notifications.js';

/**
 * The stored delivery row's skip reasons (FR-9, FR-96). The `0035` check
 * constraint has permitted `event_suppressed` and `occurrence_cancelled`
 * since that migration, so the wire enum must carry them too; a strict client
 * that omits one rejects a row the server legitimately stores.
 */
const row = {
  id: '3c4d5e6f-7081-4b9c-8d2e-3f4a5b6c7d8e',
  instanceId: '4d5e6f70-8192-4c0d-9e3f-4a5b6c7d8e9f',
  memberId: '5e6f7081-92a3-4d1e-8f4a-5b6c7d8e9f01',
  memberNo: 'M-1042',
  channel: 'sms',
  routedVia: 'own',
  contactId: null,
  destinationMasked: '***1042',
  status: 'skipped',
  skipReason: 'event_suppressed',
  attempts: 0,
  lastErrorCode: null,
  sentAt: null,
  createdAt: '2026-12-06T08:00:00.000Z',
};

describe('notificationDeliverySchema', () => {
  it.each(['event_suppressed', 'occurrence_cancelled'])(
    'accepts a stored %s skip reason',
    (reason) => {
      expect(notificationDeliverySchema.safeParse({ ...row, skipReason: reason }).success).toBe(
        true,
      );
    },
  );

  it('still refuses a skip reason the database does not store', () => {
    expect(
      notificationDeliverySchema.safeParse({ ...row, skipReason: 'provider_paused' }).success,
    ).toBe(false);
  });
});
