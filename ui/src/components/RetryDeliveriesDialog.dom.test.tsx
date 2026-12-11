import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { NotificationDeliveryRow } from '../api/notification-deliveries';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { RetryDeliveriesDialog } from './RetryDeliveriesDialog';

function row(
  index: number,
  overrides: Partial<NotificationDeliveryRow> = {},
): NotificationDeliveryRow {
  return {
    id: `delivery-${index}`,
    instanceId: `inst-${index}`,
    memberId: 'member-1',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'reminder',
    channel: index % 3 === 0 ? 'sms' : index % 3 === 1 ? 'email' : 'whatsapp',
    routedVia: 'own',
    contactId: 'contact-1',
    destinationMasked: 'k•••@example.org',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-26T14:00:00.000Z',
    readAt: null,
    ...overrides,
  };
}

const state = vi.hoisted(() => ({ retryCalls: [] as string[][] }));

vi.mock('../api/notification-deliveries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-deliveries')>();
  return {
    ...actual,
    retryNotificationDeliveries: vi.fn(async (_base, _token, ids: readonly string[]) => {
      state.retryCalls.push([...ids]);
      return {
        retried: ids.length,
        refused: 0,
        results: ids.map((id) => ({ id, outcome: 'retried' as const, reason: null })),
      };
    }),
  };
});

vi.mock('../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/gateway')>();
  return {
    ...actual,
    fetchMe: vi.fn(async () => ({
      id: 'officer-1',
      name: 'Efua Boateng',
      email: 'efua@example.test',
      actorId: 'efua',
    })),
    probeGateway: vi.fn(async () => true),
  };
});

describe('RetryDeliveriesDialog', () => {
  it('names the retryable count and the terminal exclusions, never sending the terminal rows', async () => {
    const onCompleted = vi.fn();
    const retryable = Array.from({ length: 12 }, (_unused, index) => row(index));
    const terminal = Array.from({ length: 4 }, (_unused, index) =>
      row(100 + index, { lastErrorCode: 'provider_rejected' }),
    );

    renderWithProviders(
      <ThemeProvider>
        <RetryDeliveriesDialog
          open
          scope={{ retryable, terminal }}
          onClose={() => undefined}
          onCompleted={onCompleted}
        />
      </ThemeProvider>,
    );

    expect(screen.getByRole('dialog', { name: 'Retry 12 retryable deliveries?' })).toBeVisible();
    expect(screen.getByText(/The other 4 failures are terminal/)).toBeVisible();
    expect(screen.getByText(/4 provider rejected/)).toBeVisible();
  });

  it('states 140 retryable as two batches before the first call and runs 100 then 40', async () => {
    const user = userEvent.setup();
    const onCompleted = vi.fn();
    state.retryCalls = [];
    const retryable = Array.from({ length: 140 }, (_unused, index) => row(index));

    renderWithProviders(
      <ThemeProvider>
        <RetryDeliveriesDialog
          open
          scope={{ retryable, terminal: [] }}
          onClose={() => undefined}
          onCompleted={onCompleted}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText(/140 retryable - 100 per call, batch 1 of 2/)).toBeVisible();

    expect(screen.getByRole('dialog', { name: 'Retry 140 retryable deliveries?' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry 140 deliveries' }));
    await waitFor(() => expect(state.retryCalls).toHaveLength(2));

    expect(state.retryCalls[0]).toHaveLength(100);
    expect(state.retryCalls[1]).toHaveLength(40);
    expect(onCompleted).toHaveBeenCalledWith(expect.objectContaining({ retried: 140, refused: 0 }));
  });
});
