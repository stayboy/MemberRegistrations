import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationDeliveryRow } from '../../api/notification-deliveries';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import {
  DEFAULT_DATE_TIME_PREFERENCE,
  formatCalendarDate,
  formatInstantTime,
} from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { DeliveriesTab } from './DeliveriesTab';

/**
 * The Deliveries tab (AC-92, state 66): the plan's read-only trace, one branch
 * per instance, assembled across the read's cursor pages. A branch collapses
 * when every row is terminal and none failed - the Instances tab's rule in
 * delivery terms - and each branch retries only its own failed rows while the
 * head retries the loaded retryable set. A delivery's own retry and replay are
 * never drawn here.
 */
const state = vi.hoisted(() => ({
  pages: {} as Record<string, { items: unknown[]; nextCursor?: string }>,
  retryCalls: [] as string[][],
  fail: false,
  endless: false,
  endlessCalls: 0,
}));

vi.mock('../../api/notification-plan-tabs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plan-tabs')>();
  return {
    ...actual,
    listPlanDeliveries: vi.fn(async (_base, _token, _eventId, query = {}) => {
      if (state.fail) throw new Error('The gateway refused the read');
      if (state.endless) {
        state.endlessCalls += 1;
        return {
          items: [row({ id: `endless-${state.endlessCalls}`, instanceId: 'instance-a' })],
          nextCursor: 'more',
        };
      }
      const page = state.pages[query.cursor ?? 'first'];
      if (!page) return { items: [] };
      return page;
    }),
  };
});

vi.mock('../../api/notification-deliveries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-deliveries')>();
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

function row(overrides: Partial<NotificationDeliveryRow>): NotificationDeliveryRow {
  return {
    id: 'row-1',
    instanceId: 'instance-a',
    memberId: 'member-1',
    memberNo: 'M-0001',
    displayName: 'Ada Mensah',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: null,
    destinationMasked: 'a***@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-12-20T09:01:00.000Z',
    createdAt: '2026-12-20T09:00:00.000Z',
    readAt: null,
    ...overrides,
  };
}

function planInstance(overrides: Partial<NotificationPlanInstance>): NotificationPlanInstance {
  return {
    id: 'instance-a',
    planId: 'plan-1',
    kind: 'announce',
    revision: 1,
    occurrenceDate: '2026-12-20',
    sendAt: '2026-12-20T09:00:00.000Z',
    deliveryAt: '2026-12-20T09:00:00.000Z',
    status: 'sent',
    recipientCount: 2,
    sentCount: 2,
    skippedCount: 0,
    failedCount: 0,
    inboxSkipped: false,
    noticeId: null,
    cancellationCode: null,
    cancellationReason: null,
    cancelledAt: null,
    cancelledBy: null,
    ...overrides,
  };
}

const INSTANCES = [
  planInstance({ id: 'instance-a', kind: 'announce', occurrenceDate: '2026-12-20' }),
  planInstance({
    id: 'instance-b',
    kind: 'starts',
    occurrenceDate: '2026-12-27',
    sendAt: '2026-12-27T09:30:00.000Z',
    status: 'failed',
    failedCount: 2,
  }),
  planInstance({
    id: 'instance-c',
    kind: 'reminder',
    occurrenceDate: '2027-01-03',
    sendAt: '2027-01-02T09:00:00.000Z',
  }),
];

const retryable = row({
  id: 'row-b1',
  instanceId: 'instance-b',
  kind: 'starts',
  displayName: 'Yaw Darko',
  memberNo: 'M-1006',
  channel: 'sms',
  status: 'failed',
  lastErrorCode: 'transport_unavailable',
  attempts: 2,
  sentAt: null,
});
const terminal = row({
  id: 'row-b2',
  instanceId: 'instance-b',
  kind: 'starts',
  displayName: 'Efua Owusu',
  memberNo: 'M-1007',
  channel: 'email',
  status: 'failed',
  lastErrorCode: 'provider_rejected',
  attempts: 1,
  sentAt: null,
});
const sentB = row({
  id: 'row-b3',
  instanceId: 'instance-b',
  kind: 'starts',
  displayName: 'Kojo Appiah',
});

/** Page 1 is cut inside instance A; page 2 closes A and adds B and C. */
function twoPages(): void {
  state.pages = {
    first: {
      items: [
        row({ id: 'row-a1', instanceId: 'instance-a', displayName: 'Ada Mensah' }),
        row({
          id: 'row-a2',
          instanceId: 'instance-a',
          displayName: 'Kofi Boateng',
          memberNo: 'M-0002',
          status: 'skipped',
          skipReason: 'no_contact',
          sentAt: null,
        }),
      ],
      nextCursor: 'page-2',
    },
    'page-2': {
      items: [
        retryable,
        terminal,
        sentB,
        row({
          id: 'row-c1',
          instanceId: 'instance-c',
          kind: 'reminder',
          displayName: 'Ama Serwaa',
        }),
      ],
    },
  };
}

function renderTab(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/events/event-1/notifications']}>
      <ThemeProvider>
        <DateTimeProvider>
          <DeliveriesTab
            eventId="event-1"
            eventName="Sunday Service"
            instances={INSTANCES}
            onRetried={vi.fn()}
          />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('DeliveriesTab', () => {
  beforeEach(() => {
    state.pages = {};
    state.retryCalls = [];
    state.fail = false;
    state.endless = false;
    state.endlessCalls = 0;
  });

  it('assembles the pages into branches, first appearance first, with the shared collapse rule', async () => {
    twoPages();
    renderTab();

    // The head counts the assembled set.
    expect(await screen.findByText('6 rows · 3 instances · 1 retryable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry the 1 retryable failure' })).toBeEnabled();

    // Branches keep first-appearance order: announce, starts, then reminder.
    const parents = within(screen.getByRole('table', { name: 'Plan deliveries' }))
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-expanded') !== null);
    expect(parents.map((button) => button.textContent)).toEqual([
      expect.stringContaining('announce'),
      expect.stringContaining('starts'),
      expect.stringContaining('reminder'),
    ]);

    // Instance A's rows are all terminal and clean: its branch starts collapsed.
    const parentA = screen.getByRole('button', { name: /announce/ });
    expect(parentA).toHaveAttribute('aria-expanded', 'false');
    // Instance B holds failures, so it starts expanded; its rows are drawn.
    const parentB = screen.getByRole('button', { name: /starts/ });
    expect(parentB).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Yaw Darko')).toBeInTheDocument();
    expect(screen.getByText('Efua Owusu')).toBeInTheDocument();
    // Instance C is one sent row: collapsed.
    expect(screen.getByRole('button', { name: /reminder/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByText('Ama Serwaa')).not.toBeInTheDocument();

    // Expanding A draws its rows; the parent header carries the date + instant.
    await userEvent.click(parentA);
    expect(screen.getByText('Ada Mensah')).toBeInTheDocument();
    expect(parentA).toHaveTextContent(
      `${formatCalendarDate('2026-12-20', DEFAULT_DATE_TIME_PREFERENCE)}, ${formatInstantTime(
        '2026-12-20T09:00:00.000Z',
        DEFAULT_DATE_TIME_PREFERENCE,
      )}`,
    );
  });

  it('retries one instance’s failed rows with only that instance’s retryable ids', async () => {
    twoPages();
    renderTab();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Retry the 2 failed from this instance' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/The 1 retryable delivery in starts on 2026-12-27/),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Retry 1 delivery' }));

    await waitFor(() => {
      expect(state.retryCalls).toEqual([['row-b1']]);
    });
  });

  it('bulk retries the loaded retryable set, never a filter', async () => {
    twoPages();
    renderTab();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Retry the 1 retryable failure' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/The 1 retryable delivery in this plan/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Retry 1 delivery' }));

    await waitFor(() => {
      expect(state.retryCalls).toEqual([['row-b1']]);
    });
  });

  it('draws no per-delivery retry or replay verb', async () => {
    twoPages();
    renderTab();

    const table = await screen.findByRole('table', { name: 'Plan deliveries' });
    const buttons = within(table).getAllByRole('button');
    for (const button of buttons) {
      const name = button.textContent ?? '';
      expect(name).not.toBe('Retry');
      expect(name).not.toBe('Replay');
    }
    // The only retry inside the table is the branch's own foot verb.
    expect(within(table).getAllByRole('button', { name: /from this instance/ })).toHaveLength(1);
  });

  it('reads an empty state when the plan has nothing yet', async () => {
    state.pages = { first: { items: [] } };
    renderTab();
    expect(await screen.findByText('No delivery yet')).toBeInTheDocument();
  });

  it('surfaces a failed read', async () => {
    state.fail = true;
    renderTab();
    expect(await screen.findByText('The deliveries could not be loaded')).toBeInTheDocument();
  });

  it('names the paging bound when the guard trips, with a route to the landing', async () => {
    state.endless = true;
    renderTab();

    expect(
      await screen.findByText(/The tab loads the newest 10000 rows \(200 pages of 50\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/newest 200 rows loaded · 1 instance · 0 retryable/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: 'Deliveries landing' }).length,
    ).toBeGreaterThanOrEqual(1);
  });
});
