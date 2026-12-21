import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationDeliveryRow } from '../api/notification-deliveries';
import type {
  MemberNotificationSettings,
  NotificationInboxList,
} from '../api/notification-preferences';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { MemoryRouter } from 'react-router-dom';
import { MemberNotificationDrawer } from './MemberNotificationDrawer';

function deliveryRow(overrides: Partial<NotificationDeliveryRow> = {}): NotificationDeliveryRow {
  return {
    id: 'del-1',
    instanceId: 'inst-1',
    memberId: 'member-1001',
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
    readAt: '2026-11-26T10:00:00.000Z',
    ...overrides,
  };
}

const SETTINGS: MemberNotificationSettings = {
  memberNo: 'M-1001',
  displayName: 'Kwame Asante',
  cadence: 'all',
  updatedAt: null,
  mutes: [
    {
      id: 'mute-1',
      kind: 'event_mute',
      memberNo: 'M-1001',
      displayName: 'Kwame Asante',
      gender: 'male',
      age: 41,
      scopeId: 'event-1',
      scope: 'Sunday Service',
      channel: null,
      kinds: ['announce'],
      expiresAt: '2026-12-19T00:00:00.000Z',
      source: 'admin',
      authorisedVia: 'in_person',
    },
  ],
  blocks: [
    {
      id: 'block-1',
      kind: 'channel_block',
      memberNo: 'M-1001',
      displayName: 'Kwame Asante',
      gender: 'male',
      age: 41,
      scopeId: null,
      scope: null,
      channel: 'whatsapp',
      kinds: null,
      expiresAt: '2027-01-18T00:00:00.000Z',
      source: 'admin',
      authorisedVia: 'phone',
    },
  ],
};

const INBOX_FIRST: NotificationInboxList = {
  pendingCount: 2,
  nextCursor: 'inbox-page-2',
  items: [
    {
      id: 'msg-1',
      kind: 'event',
      title: 'Sunday Service · reminder',
      bodyText: 'This Sunday we meet at 09:00 in the Main Hall.',
      eventId: 'event-1',
      eventName: 'Sunday Service',
      instanceId: 'inst-1',
      reminderId: null,
      slotKind: 'reminder',
      sentAt: '2026-11-26T09:00:00.000Z',
      createdAt: '2026-11-26T09:00:00.000Z',
      readAt: null,
    },
    {
      id: 'msg-2',
      kind: 'event',
      title: 'Carols by Candlelight · reminder',
      bodyText: 'Join us for Carols by Candlelight on 21 December.',
      eventId: 'event-carols',
      eventName: 'Carols by Candlelight',
      instanceId: 'inst-2',
      reminderId: null,
      slotKind: 'reminder',
      sentAt: '2026-11-25T14:00:00.000Z',
      createdAt: '2026-11-25T14:00:00.000Z',
      readAt: null,
    },
  ],
};

const INBOX_SECOND: NotificationInboxList = {
  pendingCount: 2,
  items: [
    {
      id: 'msg-3',
      kind: 'event',
      title: 'Communion Week · announce',
      bodyText: 'Communion Week begins on Sunday 23 November.',
      eventId: 'event-communion',
      eventName: 'Communion Week',
      instanceId: 'inst-3',
      reminderId: null,
      slotKind: 'announce',
      sentAt: '2026-11-19T09:00:00.000Z',
      createdAt: '2026-11-19T09:00:00.000Z',
      readAt: '2026-11-19T10:00:00.000Z',
    },
  ],
};

const DELIVERY_ROWS: readonly NotificationDeliveryRow[] = [
  deliveryRow(),
  deliveryRow({
    id: 'del-2',
    channel: 'sms',
    readAt: null,
    sentAt: '2026-11-26T09:01:00.000Z',
  }),
  deliveryRow({
    id: 'del-3',
    channel: 'whatsapp',
    status: 'skipped',
    skipReason: 'channel_blocked',
    sentAt: null,
    readAt: null,
  }),
  deliveryRow({
    id: 'del-4',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    channel: 'sms',
    status: 'failed',
    lastErrorCode: 'transport_unavailable',
    attempts: 2,
    sentAt: null,
    readAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
  }),
];

const state = vi.hoisted(() => ({
  inboxCalls: 0,
  deliveryCalls: 0,
  retryCalls: [] as string[][],
}));

vi.mock('../api/notification-preferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-preferences')>();
  return {
    ...actual,
    getMemberNotificationSettings: vi.fn(async () => SETTINGS),
    listMemberInbox: vi.fn(async () => {
      state.inboxCalls += 1;
      return state.inboxCalls === 1 ? INBOX_FIRST : INBOX_SECOND;
    }),
  };
});

vi.mock('../api/notification-deliveries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-deliveries')>();
  return {
    ...actual,
    listMemberNotificationDeliveries: vi.fn(async () => {
      state.deliveryCalls += 1;
      if (state.deliveryCalls === 1) {
        return {
          items: DELIVERY_ROWS.slice(0, 3),
          nextCursor: 'member-page-2',
        };
      }
      return { items: [DELIVERY_ROWS[3]!] };
    }),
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

function renderDrawer(initialTab: 'inbox' | 'deliveries' = 'inbox'): void {
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <MemberNotificationDrawer
            open
            memberNo="M-1001"
            displayName="Kwame Asante"
            initialTab={initialTab}
            onClose={() => undefined}
          />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('MemberNotificationDrawer', () => {
  beforeEach(() => {
    state.inboxCalls = 0;
    state.deliveryCalls = 0;
    state.retryCalls = [];
  });

  it('renders the inbox pending-first with bodies and no per-message channels', async () => {
    renderDrawer('inbox');

    expect(await screen.findByText(/2 messages shown/)).toBeVisible();
    expect(screen.getByText('Sunday Service · reminder')).toBeVisible();
    expect(screen.getByText('This Sunday we meet at 09:00 in the Main Hall.')).toBeVisible();
    expect(screen.getByText(/1 mute · 1 block/)).toBeVisible();
    // The inbox read serves no channels; the drawer does not invent them.
    expect(screen.queryByText(/Email, SMS, WhatsApp/)).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Communion Week · announce')).toBeVisible();
    expect(screen.getByText(/3 messages shown/)).toBeVisible();
  });

  it('groups deliveries by event and regroups as an appended page arrives', async () => {
    renderDrawer('deliveries');

    const sunday = await screen.findByRole('table', { name: 'Deliveries for Sunday Service' });
    expect(within(sunday).getAllByRole('row')).toHaveLength(4);
    expect(screen.getByText(/3 channels · 0 retryable/)).toBeVisible();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Load more' }));

    await waitFor(() =>
      expect(
        within(
          screen.getByRole('table', { name: 'Deliveries for Carols by Candlelight' }),
        ).getAllByRole('row'),
      ).toHaveLength(2),
    );
    expect(screen.getByText(/4 deliveries shown/)).toBeVisible();
  });

  it('opens the shared retry dialog for a group and sends only its retryable ids', async () => {
    renderDrawer('deliveries');

    const user = userEvent.setup();
    await screen.findByRole('table', { name: 'Deliveries for Sunday Service' });
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    await screen.findByRole('table', { name: 'Deliveries for Carols by Candlelight' });

    await user.click(screen.getByRole('button', { name: 'Retry the retryable failures (1)' }));
    expect(screen.getByRole('dialog', { name: 'Retry 1 retryable delivery?' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry 1 delivery' }));

    await waitFor(() => expect(state.retryCalls).toHaveLength(1));
    expect(state.retryCalls[0]).toEqual(['del-4']);
  });
});
