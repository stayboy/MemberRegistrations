import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  NotificationDeliveryList,
  NotificationDeliveryRow,
  NotificationSummary,
} from '../../api/notification-deliveries';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { DeliveriesPage } from './DeliveriesPage';

function row(overrides: Partial<NotificationDeliveryRow> = {}): NotificationDeliveryRow {
  return {
    id: 'del-1',
    instanceId: 'inst-1',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-1',
    destinationMasked: 'k•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-26T14:02:00.000Z',
    createdAt: '2026-11-26T14:00:00.000Z',
    readAt: null,
    ...overrides,
  };
}

const ROWS: readonly NotificationDeliveryRow[] = [
  row(),
  row({
    id: 'del-2',
    kind: 'reminder',
    channel: 'sms',
    status: 'failed',
    lastErrorCode: 'transport_unavailable',
    attempts: 2,
    sentAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
  }),
  row({
    id: 'del-3',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    eventName: 'Carols by Candlelight',
    channel: 'sms',
    status: 'failed',
    lastErrorCode: 'transport_unavailable',
    attempts: 2,
    sentAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
  }),
  row({
    id: 'del-4',
    memberNo: 'M-0577',
    displayName: 'Emeka Balogun',
    eventName: 'Carols by Candlelight',
    status: 'failed',
    lastErrorCode: 'provider_rejected',
    attempts: 1,
    sentAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
  }),
  row({
    id: 'del-5',
    memberNo: 'M-0718',
    displayName: 'Ngozi Adeyemi',
    eventName: 'Youth Night',
    kind: 'reminder',
    channel: 'sms',
    status: 'skipped',
    skipReason: 'event_muted',
    attempts: 0,
    sentAt: null,
    createdAt: '2026-11-26T12:00:00.000Z',
  }),
];

const SUMMARY: NotificationSummary = {
  from: '2026-11-20',
  to: '2026-11-26',
  overall: { sent: 1904, skipped: 175, failed: 3, queued: 39 },
  retryableFailed: 2,
  channels: [
    { channel: 'email', sent: 412, skipped: 38, failed: 1, queued: 6 },
    { channel: 'whatsapp', sent: 288, skipped: 41, failed: 0, queued: 9 },
    { channel: 'sms', sent: 1204, skipped: 96, failed: 2, queued: 24 },
  ],
};

const state = vi.hoisted(() => ({
  rows: [] as NotificationDeliveryRow[],
  pages: [] as NotificationDeliveryList[],
  calls: [] as unknown[],
  replayIds: [] as string[],
  digestCalls: 0,
  fail: false as boolean,
}));

vi.mock('../../api/notification-deliveries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-deliveries')>();
  return {
    ...actual,
    getNotificationSummary: vi.fn(async () => SUMMARY),
    listNotificationDeliveries: vi.fn(async (_base, _token, query) => {
      state.calls.push(query);
      if (state.fail) throw new Error('The gateway refused the read');
      const page = state.pages[state.calls.length - 1] ?? { items: state.rows };
      return page;
    }),
    replayNotificationDelivery: vi.fn(async (_base, _token, id) => {
      state.replayIds.push(id);
      const source = state.rows.find((candidate) => candidate.id === id) ?? state.rows[0]!;
      return { ...source, id: 'replayed', replayOf: id };
    }),
    sendNotificationFailureDigest: vi.fn(async () => {
      state.digestCalls += 1;
      return {
        recipient: 'o•••@example.test',
        failureCount: 3,
        sentAt: '2026-11-26T15:00:00.000Z',
      };
    }),
  };
});

vi.mock('../../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/gateway')>();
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

function renderPage(path = '/notifications/deliveries'): void {
  renderWithProviders(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <DateTimeProvider>
          <DeliveriesPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('DeliveriesPage', () => {
  beforeEach(() => {
    state.rows = [...ROWS];
    state.pages = [];
    state.calls = [];
    state.replayIds = [];
    state.digestCalls = 0;
    state.fail = false;
  });

  it('draws the four counts, the channel rail and the panel meta from the summary', async () => {
    renderPage();

    expect(await screen.findByText('1,904')).toBeVisible();
    expect(screen.getByText('175')).toBeVisible();
    expect(screen.getByText('39')).toBeVisible();
    expect(screen.getByText('2 retryable · 1 terminal')).toBeVisible();
    expect(screen.getByText('5 of 2,121 in view · 2 retryable · 1 terminal')).toBeVisible();
    expect(screen.getByLabelText('Delivery counts by channel')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Deliveries' })).toBeVisible();
    const header = within(screen.getByRole('table', { name: 'Deliveries' })).getAllByRole(
      'columnheader',
    );
    expect(header.map((cell) => cell.textContent)).toEqual([
      'Member',
      'Event',
      'Kind',
      'Channel',
      'Status',
      'Attempts',
      'Destination',
      'Created',
      'Sent',
      'Action',
    ]);
    // The Event cell opens the event's **plan page** (round
    // `notifications-plans-port`, criterion 4).
    expect(screen.getAllByRole('link', { name: 'Sunday Service' })[0]).toHaveAttribute(
      'href',
      '/events/event-1/notifications',
    );
  });

  it('seeds the search from the plan tab’s ?q= link', async () => {
    renderPage('/notifications/deliveries?q=Sunday%20Service');

    expect(
      await screen.findByLabelText('Search deliveries by event name or member number'),
    ).toHaveValue('Sunday Service');
    await waitFor(() => {
      expect(state.calls).toContainEqual(expect.objectContaining({ q: 'Sunday Service' }));
    });
  });

  it('resets the cursor stack when a filter changes', async () => {
    const user = userEvent.setup();
    state.pages = [{ items: state.rows, nextCursor: 'cursor-2' }, { items: state.rows }];
    renderPage();

    const table = await screen.findByRole('table', { name: 'Deliveries' });
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByText('Page 2 · 50 per page')).toBeVisible());
    expect(state.calls.at(-1)).toMatchObject({ cursor: 'cursor-2' });

    await user.click(screen.getByRole('button', { name: /^SMS/ }));
    await waitFor(() => expect(screen.getByText('Page 1 · 50 per page')).toBeVisible());
    expect(state.calls.at(-1)).toMatchObject({ cursor: undefined, channel: 'sms' });
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('offers selection only in the failed filters, over retryable rows only', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('table', { name: 'Deliveries' });
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Filter by status' }));
    await user.click(screen.getByRole('option', { name: 'Failed' }));

    const table = await screen.findByRole('table', { name: 'Deliveries' });
    const checkboxes = within(table).getAllByRole('checkbox');
    // The select-all plus the two retryable rows; the terminal failure has none.
    expect(checkboxes).toHaveLength(3);

    await user.click(checkboxes[0]!);
    expect(screen.getByRole('button', { name: 'Retry the retryable failures (2)' })).toBeEnabled();
  });

  it('never offers Replay for a change notice', async () => {
    state.rows = [
      row({
        id: 'del-change',
        kind: 'change',
        status: 'sent',
        eventName: 'Sunday Service',
        sentAt: '2026-11-26T14:02:00.000Z',
      }),
      row({ id: 'del-sent', status: 'sent' }),
    ];

    renderPage();

    const table = await screen.findByRole('table', { name: 'Deliveries' });
    const rows = within(table).getAllByRole('row');
    expect(within(rows[1]!).queryByRole('button', { name: 'Replay' })).not.toBeInTheDocument();
    expect(within(rows[2]!).getByRole('button', { name: 'Replay' })).toBeVisible();
  });

  it('offers one visible verb per row and none where no verb applies', async () => {
    renderPage();

    const table = await screen.findByRole('table', { name: 'Deliveries' });
    const rows = within(table).getAllByRole('row');
    expect(within(rows[1]!).getByRole('button', { name: 'Replay' })).toBeVisible();
    expect(within(rows[2]!).getByRole('button', { name: 'Retry' })).toBeVisible();
    expect(within(rows[4]!).queryByRole('button', { name: 'Replay' })).not.toBeInTheDocument();
    expect(within(rows[4]!).queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(within(rows[5]!).getByRole('button', { name: 'Open preferences' })).toBeVisible();
  });

  it('replays exactly the one delivery id on confirm and surfaces the result', async () => {
    const user = userEvent.setup();
    renderPage();

    const table = await screen.findByRole('table', { name: 'Deliveries' });
    const first = within(table).getAllByRole('row')[1]!;
    await user.click(within(first).getByRole('button', { name: 'Replay' }));

    const dialog = await screen.findByRole('dialog', { name: 'Replay this notification?' });
    await user.click(within(dialog).getByRole('button', { name: 'Replay' }));

    await waitFor(() => expect(state.replayIds).toEqual(['del-1']));
    expect(await screen.findByText('Replay queued')).toBeVisible();
    expect(screen.getByText(/A new delivery row will send Announce/)).toBeVisible();
  });

  it('posts the failure digest once on confirm', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('table', { name: 'Deliveries' });
    await user.click(screen.getByRole('button', { name: 'Send failure report' }));
    const dialog = await screen.findByRole('dialog', { name: 'Send the failure report?' });
    await user.click(within(dialog).getByRole('button', { name: 'Send failure report' }));

    await waitFor(() => expect(state.digestCalls).toBe(1));
    expect(await screen.findByText('Failure report sent')).toBeVisible();
    expect(screen.getByText(/o•••@example\.test received 3 failures/)).toBeVisible();
  });

  it('posts no failure digest when the confirmation is cancelled', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('table', { name: 'Deliveries' });
    await user.click(screen.getByRole('button', { name: 'Send failure report' }));
    const dialog = await screen.findByRole('dialog', { name: 'Send the failure report?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(dialog).not.toBeVisible();
    expect(state.digestCalls).toBe(0);
  });
});
