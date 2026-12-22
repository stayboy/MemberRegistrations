import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationDeliveryRow } from '../api/notification-deliveries';
import type {
  MemberNotificationSettings,
  NotificationInboxList,
} from '../api/notification-preferences';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { MemberNotificationsPanel } from './MemberNotificationsPanel';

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
    sentAt: '2026-11-26T10:00:00.000Z',
    createdAt: '2026-11-26T09:00:00.000Z',
    readAt: '2026-11-26T11:00:00.000Z',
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

const DELIVERIES: readonly NotificationDeliveryRow[] = [
  row({
    id: 'del-pending-1',
    eventId: 'event-youth',
    eventName: 'Youth Night',
    kind: 'announce',
    channel: 'whatsapp',
    status: 'pending',
    sentAt: null,
    createdAt: '2026-11-20T09:00:00.000Z',
    readAt: null,
  }),
  row({
    id: 'del-pending-2',
    eventId: 'event-communion',
    eventName: 'Communion Week',
    kind: 'reminder',
    channel: 'sms',
    status: 'pending',
    sentAt: null,
    createdAt: '2026-11-19T09:00:00.000Z',
    readAt: null,
  }),
  row(),
  row({
    id: 'del-sent-2',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'email',
    readAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
  }),
  row({
    id: 'del-failed',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'sms',
    status: 'failed',
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-25T13:00:00.000Z',
    readAt: null,
  }),
];

const STATE = vi.hoisted(() => ({
  settings: null as unknown,
  deliveries: [] as unknown[],
  pendingCount: 0,
  fail: false,
}));

vi.mock('../api/notification-preferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-preferences')>();
  return {
    ...actual,
    getMemberNotificationSettings: vi.fn(async () => {
      if (STATE.fail) throw new Error('The gateway refused the read');
      return STATE.settings;
    }),
    listMemberInbox: vi.fn(async () => {
      if (STATE.fail) throw new Error('The gateway refused the read');
      return { items: [], pendingCount: STATE.pendingCount } satisfies NotificationInboxList;
    }),
  };
});

vi.mock('../api/notification-deliveries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-deliveries')>();
  return {
    ...actual,
    listMemberNotificationDeliveries: vi.fn(async (_base, _token, _memberNo, options) => {
      if (STATE.fail) throw new Error('The gateway refused the read');
      const rows = STATE.deliveries as NotificationDeliveryRow[];
      return {
        items:
          options?.status === 'queued'
            ? rows.filter((row) => row.status === 'pending' || row.status === 'sending')
            : rows,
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

function renderPanel(onOpen = vi.fn()): void {
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <MemberNotificationsPanel memberNo="M-1001" displayName="Kwame Asante" onOpen={onOpen} />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('MemberNotificationsPanel', () => {
  beforeEach(() => {
    STATE.settings = SETTINGS;
    STATE.deliveries = [...DELIVERIES];
    STATE.pendingCount = 2;
    STATE.fail = false;
  });

  it('derives the pending, recent, mute and block lines with their indicators', async () => {
    const onOpen = vi.fn();
    renderPanel(onOpen);

    expect(await screen.findByText('Upcoming')).toBeVisible();
    expect(screen.getByRole('button', { name: /Announce · Youth Night/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Reminder · Communion Week/ })).toBeVisible();
    expect(screen.getByText('Recently sent')).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Sunday Service · Email · Announce · sent/ }),
    ).toBeVisible();
    expect(screen.getByText(/· Read$/)).toBeVisible();
    expect(screen.getByText(/· Unread$/)).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Carols by Candlelight · SMS · Reminder · failed/ }),
    ).toBeVisible();
    expect(screen.getByText('Mutes & blocks')).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Sunday Service · Announcements only/ }),
    ).toHaveTextContent(/via In person/);
    expect(screen.getByRole('link', { name: /WhatsApp blocked/ })).toHaveTextContent(
      /via By phone/,
    );
    expect(
      screen.getByRole('link', { name: /Sunday Service · Announcements only/ }),
    ).toHaveAttribute('href', '/notifications/mutes-blocks/M-1001');

    const user = userEvent.setup();
    expect(screen.getByRole('button', { name: 'Inbox (2)' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Inbox (2)' }));
    expect(onOpen).toHaveBeenCalledWith('inbox');
    await user.click(screen.getByRole('button', { name: /Announce · Youth Night/ }));
    expect(onOpen).toHaveBeenCalledWith('deliveries');
  });

  it('reads No notifications yet for a member with only skipped deliveries, and still counts the inbox', async () => {
    STATE.settings = { ...SETTINGS, mutes: [], blocks: [] };
    STATE.deliveries = [
      row({
        id: 'del-skipped',
        status: 'skipped',
        skipReason: 'event_muted',
        sentAt: null,
        readAt: null,
      }),
    ];
    STATE.pendingCount = 2;

    renderPanel();

    expect(await screen.findByText('No notifications yet')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Inbox (2)' })).toBeVisible();
  });

  it('reads No notifications yet and keeps the Inbox button present', async () => {
    STATE.settings = { ...SETTINGS, mutes: [], blocks: [] };
    STATE.deliveries = [];
    STATE.pendingCount = 0;
    renderPanel();

    expect(await screen.findByText('No notifications yet')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Inbox' })).toBeVisible();
  });

  it('reads Notifications unavailable with no retry control and keeps the Inbox button', async () => {
    STATE.fail = true;
    renderPanel();

    await waitFor(() => expect(screen.getByText('Notifications unavailable')).toBeVisible());
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inbox' })).toBeVisible();
  });

  it('renders the Settings subhead read-only: quiet window and life-event opt-out', async () => {
    STATE.settings = {
      ...SETTINGS,
      quietFrom: '22:00',
      quietHours: 4,
      lifeEventOptOut: true,
    };
    renderPanel();

    expect(await screen.findByText('Settings')).toBeVisible();
    expect(screen.getByText('Quiet hours')).toBeVisible();
    expect(
      screen.getByText(/22:00-02:00, church time · held, never dropped · set in USSD/),
    ).toBeVisible();
    expect(screen.getByText('Life-event notices')).toBeVisible();
    expect(screen.getByText(/Off, at the member's request/)).toBeVisible();
    // Display only: no editor controls for quiet hours or opt-out.
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});
