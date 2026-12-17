import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The reason catalogue's read and writes (FR-83, AC-105; round
 * `notifications-reasons-page`, slice 1). The composer and the Reasons page
 * share one read, and the page's create/edit/retire verbs mirror the server
 * routes: `POST /`, `PUT /{id}`, `POST /{id}/retire`.
 */

const gatewayRequest = vi.hoisted(() => vi.fn());

vi.mock('./gateway', () => ({ gatewayRequest }));

import {
  CHANGE_REASONS_PATH,
  changeReasonPath,
  changeReasonRetirePath,
  createChangeReason,
  listChangeReasons,
  retireChangeReason,
  updateChangeReason,
  type NotificationChangeReason,
  type NotificationChangeReasonInput,
} from './notification-change';

const BASE = 'https://gateway.test';
const TOKEN = 'session-token';

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-1',
    label: 'Cancellation - weather',
    about: 'date',
    content: { body: 'The session is cancelled: {{reason}}' },
    usedInCount: 2,
    retiredAt: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-03T09:00:00.000Z',
    ...overrides,
  };
}

const INPUT: NotificationChangeReasonInput = {
  label: 'Cancellation - weather',
  about: 'date',
  content: {
    body: 'The session is cancelled: {{reason}}',
    email: { subject: 'A change: {{reason}}' },
    whatsapp: { template: 'service_cancelled_v1', parameterMap: { reason: 1 } },
  },
};

describe('listChangeReasons', () => {
  beforeEach(() => {
    gatewayRequest.mockReset();
  });

  it('reads the catalogue and carries the list’s from-scratch count', async () => {
    gatewayRequest.mockResolvedValue({ reasons: [reason()], fromScratchCount: 6 });

    const catalogue = await listChangeReasons(BASE, TOKEN);

    expect(gatewayRequest).toHaveBeenCalledWith(
      BASE,
      CHANGE_REASONS_PATH,
      expect.objectContaining({ sessionToken: TOKEN }),
    );
    expect(catalogue.reasons).toHaveLength(1);
    expect(catalogue.reasons[0]?.usedInCount).toBe(2);
    expect(catalogue.fromScratchCount).toBe(6);
  });

  it('treats an empty answer as no reasons and no scratch notices', async () => {
    gatewayRequest.mockResolvedValue(null);

    expect(await listChangeReasons(BASE, TOKEN)).toEqual({ reasons: [], fromScratchCount: 0 });
  });
});

describe('the reason writes', () => {
  beforeEach(() => {
    gatewayRequest.mockReset();
  });

  it('creates with POST on the catalogue path', async () => {
    gatewayRequest.mockResolvedValue(reason({ usedInCount: 0 }));

    const created = await createChangeReason(BASE, TOKEN, INPUT);

    expect(gatewayRequest).toHaveBeenCalledWith(BASE, CHANGE_REASONS_PATH, {
      method: 'POST',
      sessionToken: TOKEN,
      body: INPUT,
    });
    expect(created.usedInCount).toBe(0);
  });

  it('edits with PUT on the reason’s own path', async () => {
    gatewayRequest.mockResolvedValue(reason());

    const edited = await updateChangeReason(BASE, TOKEN, 'reason-1', INPUT);

    expect(gatewayRequest).toHaveBeenCalledWith(BASE, changeReasonPath('reason-1'), {
      method: 'PUT',
      sessionToken: TOKEN,
      body: INPUT,
    });
    expect(edited.id).toBe('reason-1');
  });

  it('retires with POST on the retire path and no body', async () => {
    gatewayRequest.mockResolvedValue(reason({ retiredAt: '2026-12-17T09:00:00.000Z' }));

    const retired = await retireChangeReason(BASE, TOKEN, 'reason-1');

    expect(gatewayRequest).toHaveBeenCalledWith(BASE, changeReasonRetirePath('reason-1'), {
      method: 'POST',
      sessionToken: TOKEN,
    });
    expect(retired.retiredAt).toBe('2026-12-17T09:00:00.000Z');
  });

  it('encodes an id in both path builders', () => {
    expect(changeReasonPath('a/b c')).toBe(`${CHANGE_REASONS_PATH}/a%2Fb%20c`);
    expect(changeReasonRetirePath('a/b c')).toBe(`${CHANGE_REASONS_PATH}/a%2Fb%20c/retire`);
  });
});
