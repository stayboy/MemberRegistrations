import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventOccurrenceItem } from '../../api/events';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import {
  DEFAULT_DATE_TIME_PREFERENCE,
  formatCalendarDate,
  formatInstant,
} from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { ChangeNoticesTab, type ChangeNoticesDoor } from './ChangeNoticesTab';

/**
 * The Change notices tab (AC-92, states 65/70/74): the plan's notices newest
 * first, each naming its date, title, timing, status with per-channel counts,
 * reason, author and instant; its true empty state; and the general door, a
 * menu of the event's dates from today inside the 90-day window. A cancelled
 * date is offered and carries its reason; a date with no plan instance says it
 * carries no notification.
 */
const state = vi.hoisted(() => ({
  notices: [] as unknown[],
  fail: false,
}));

vi.mock('../../api/notification-plan-tabs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plan-tabs')>();
  return {
    ...actual,
    listPlanChangeNotices: vi.fn(async () => {
      if (state.fail) throw new Error('The gateway refused the read');
      return { notices: state.notices };
    }),
  };
});

const TODAY = '2026-12-16';

function notice(overrides: Record<string, unknown> = {}) {
  return {
    id: 'notice-1',
    occurrenceDate: '2026-12-20',
    title: 'Service moves to 15:00 for this date',
    timing: 'now',
    status: 'sent',
    counts: { inbox: 128, email: 97, whatsapp: 54, sms: 0 },
    recipients: 128,
    reason: 'Public holiday',
    author: 'A. Mensah',
    sentAt: '2026-12-02T15:40:00.000Z',
    ...overrides,
  };
}

function occurrence(overrides: Partial<EventOccurrenceItem> = {}): EventOccurrenceItem {
  return {
    id: 'occurrence-1',
    date: '2026-12-20',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    venueType: 'auditorium',
    capture: null,
    note: null,
    present: 0,
    expected: 0,
    importedRows: 0,
    source: 'none',
    legacyEventNo: null,
    ...overrides,
  };
}

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 1,
    occurrenceDate: '2026-12-20',
    sendAt: '2026-12-20T09:00:00.000Z',
    deliveryAt: null,
    status: 'scheduled',
    recipientCount: 1,
    sentCount: 0,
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

function door(overrides: Partial<ChangeNoticesDoor> = {}): ChangeNoticesDoor {
  return {
    occurrences: [],
    instances: [],
    today: TODAY,
    canCompose: true,
    onCompose: vi.fn(),
    ...overrides,
  };
}

function calendarText(date: string): string {
  return formatCalendarDate(date, DEFAULT_DATE_TIME_PREFERENCE);
}

function instantText(instant: string): string {
  return formatInstant(instant, DEFAULT_DATE_TIME_PREFERENCE);
}

function renderTab(overrides: Partial<ChangeNoticesDoor> = {}): ChangeNoticesDoor {
  const value = door(overrides);
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <ChangeNoticesTab eventId="event-1" door={value} />
      </DateTimeProvider>
    </ThemeProvider>,
  );
  return value;
}

describe('ChangeNoticesTab', () => {
  beforeEach(() => {
    state.notices = [];
    state.fail = false;
  });

  it('lists a notice with its date, title, timing, counts, reason, author and instant', async () => {
    state.notices = [notice()];
    renderTab();

    const table = await screen.findByRole('table', { name: 'Plan change notices' });
    expect(within(table).getByText(calendarText('2026-12-20'))).toBeInTheDocument();
    expect(within(table).getByText('Service moves to 15:00 for this date')).toBeInTheDocument();
    expect(within(table).getByText('Now')).toBeInTheDocument();
    // The status badge and the column header both read `Sent`.
    expect(within(table).getAllByText('Sent').length).toBeGreaterThanOrEqual(1);
    expect(
      within(table).getByText('Email 97 · WhatsApp 54 · SMS 0 · Inbox 128'),
    ).toBeInTheDocument();
    expect(within(table).getByText('Public holiday')).toBeInTheDocument();
    expect(within(table).getByText('A. Mensah')).toBeInTheDocument();
    expect(within(table).getByText(instantText('2026-12-02T15:40:00.000Z'))).toBeInTheDocument();
    // The head counts the notices listed.
    expect(screen.getByText('1 notice · newest first')).toBeInTheDocument();
  });

  it('reads `With the plan` for a queued notice and the sent reason text when no reason label', async () => {
    state.notices = [
      notice({
        id: 'notice-2',
        timing: 'with_plan',
        status: 'scheduled',
        title: 'Doors open at 08:45, not 09:00',
        reason: 'Start time was wrong',
      }),
    ];
    renderTab();

    const table = await screen.findByRole('table', { name: 'Plan change notices' });
    expect(within(table).getByText('With the plan')).toBeInTheDocument();
    expect(within(table).getByText('Scheduled')).toBeInTheDocument();
    expect(within(table).getByText('Start time was wrong')).toBeInTheDocument();
  });

  it('keeps the read order (newest first)', async () => {
    state.notices = [
      notice({ id: 'newest', title: 'The newest', sentAt: '2026-12-03T09:00:00.000Z' }),
      notice({ id: 'older', title: 'The older', sentAt: '2026-12-01T09:00:00.000Z' }),
    ];
    renderTab();

    const table = await screen.findByRole('table', { name: 'Plan change notices' });
    const titles = within(table)
      .getAllByRole('cell')
      .map((cell) => cell.textContent);
    expect(titles.indexOf('The newest')).toBeLessThan(titles.indexOf('The older'));
  });

  it('reads a true empty state before the first notice, with the door still drawn', async () => {
    renderTab();

    expect(await screen.findByText('No notice has been sent for this plan')).toBeInTheDocument();
    // AC-92: the general door is the empty state's way out, never a send verb
    // planted in the table.
    expect(screen.getByRole('button', { name: 'Add notice' })).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Plan change notices' })).not.toBeInTheDocument();
  });

  it('offers only today-or-later dates in the window, marks a cancelled date and names a date with no notification', async () => {
    const user = userEvent.setup();
    const value = renderTab({
      occurrences: [
        occurrence({ id: 'past', date: '2026-12-15' }),
        occurrence({
          id: 'cancelled',
          date: '2026-12-20',
          status: 'cancelled',
          note: 'Roofing work',
        }),
        occurrence({ id: 'scheduled', date: '2026-12-27' }),
        occurrence({ id: 'quiet', date: '2027-01-03' }),
        occurrence({ id: 'beyond', date: '2027-03-17' }),
      ],
      instances: [
        instance({ id: 'cancelled-instance', occurrenceDate: '2026-12-20', status: 'cancelled' }),
        instance({ id: 'scheduled-instance', occurrenceDate: '2026-12-27' }),
      ],
    });

    await user.click(screen.getByRole('button', { name: 'Add notice' }));
    const menu = await screen.findByRole('menu');

    expect(
      within(menu).getByText(`From today, within 90 days · to ${calendarText('2027-03-16')}`),
    ).toBeInTheDocument();
    // A past date and one beyond the 90 days are never offered.
    expect(within(menu).queryByText(calendarText('2026-12-15'))).toBeNull();
    expect(within(menu).queryByText(calendarText('2027-03-17'))).toBeNull();
    // The cancelled date is offered with its reason; the empty date says so.
    const cancelled = within(menu)
      .getByText(calendarText('2026-12-20'))
      .closest('[role="menuitem"]') as HTMLElement;
    expect(within(cancelled).getByText('cancelled · Roofing work')).toBeInTheDocument();
    const quiet = within(menu)
      .getByText(calendarText('2027-01-03'))
      .closest('[role="menuitem"]') as HTMLElement;
    expect(within(quiet).getByText('no notifications')).toBeInTheDocument();

    await user.click(cancelled);
    expect(value.onCompose).toHaveBeenCalledWith('2026-12-20');
  });

  it('draws no door while no revision is in force, and does not send the officer to one', async () => {
    renderTab({ canCompose: false, occurrences: [occurrence()] });
    await screen.findByText('No notice has been sent for this plan');
    expect(screen.queryByRole('button', { name: 'Add notice' })).not.toBeInTheDocument();
    // The door renders nothing without a revision in force, so the empty state
    // must not tell the officer to open it.
    expect(screen.queryByText(/Open .*Add notice/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /A revision must be in force on an active event before a notice can be composed/,
      ),
    ).toBeInTheDocument();
  });

  it('surfaces a failed read', async () => {
    state.fail = true;
    renderTab();
    expect(await screen.findByText('The change notices could not be loaded')).toBeInTheDocument();
  });
});
