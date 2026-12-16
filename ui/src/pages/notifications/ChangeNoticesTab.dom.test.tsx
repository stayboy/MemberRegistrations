import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_DATE_TIME_PREFERENCE,
  formatCalendarDate,
  formatInstant,
} from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { ChangeNoticesTab } from './ChangeNoticesTab';

/**
 * The Change notices tab (AC-92, state 65): the plan's notices newest first,
 * each naming its date, title, timing, status with per-channel counts, reason,
 * author and instant. The tab is the list and its true empty state - no door,
 * no composer verb (that is the follow-up round).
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

function calendarText(date: string): string {
  return formatCalendarDate(date, DEFAULT_DATE_TIME_PREFERENCE);
}

function instantText(instant: string): string {
  return formatInstant(instant, DEFAULT_DATE_TIME_PREFERENCE);
}

function renderTab(): void {
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <ChangeNoticesTab eventId="event-1" />
      </DateTimeProvider>
    </ThemeProvider>,
  );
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

  it('reads a true empty state before the first notice, with no verb', async () => {
    renderTab();

    expect(await screen.findByText('No change notice yet')).toBeInTheDocument();
    // The composer door is the follow-up round: no send/add verb is drawn here.
    expect(screen.queryByRole('button', { name: /change notice/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /change notice/i })).not.toBeInTheDocument();
  });

  it('surfaces a failed read', async () => {
    state.fail = true;
    renderTab();
    expect(await screen.findByText('The change notices could not be loaded')).toBeInTheDocument();
  });
});
