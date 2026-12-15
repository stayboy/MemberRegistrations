import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationPlanList, NotificationPlanListRow } from '../../api/notification-plans';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { PlansLandingPage } from './PlansLandingPage';

function row(overrides: Partial<NotificationPlanListRow> = {}): NotificationPlanListRow {
  return {
    eventId: 'event-1',
    eventName: 'Sunday Service',
    eventCycle: 'Weekly',
    nextOccurrence: '2026-12-13',
    state: 'in_force',
    statusAt: '2026-11-29T09:00:00.000Z',
    templateName: 'Sunday announcement',
    templateDescription: 'The weekly announcement of Sunday’s service.',
    templateRevision: 8,
    nextSendAt: '2026-12-13T08:00:00.000Z',
    nextSendKind: 'announce',
    audienceCount: 318,
    ...overrides,
  };
}

const ROWS: readonly NotificationPlanListRow[] = [
  row(),
  row({
    eventId: 'event-2',
    eventName: 'Carols by Candlelight',
    eventCycle: null,
    nextOccurrence: '2026-12-20',
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 412,
  }),
  row({
    eventId: 'event-3',
    eventName: 'Harvest Thanksgiving',
    eventCycle: 'Period',
    nextOccurrence: '2026-12-19',
    state: 'cancelled',
    statusAt: '2026-11-28T16:40:00.000Z',
    templateName: 'Convention announcement',
    templateDescription: 'The Convention’s dates, venue and registration.',
    templateRevision: 1,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 391,
  }),
];

const state = vi.hoisted(() => ({
  rows: [] as NotificationPlanListRow[],
  calls: [] as Array<string | undefined>,
  fail: false as boolean,
}));

vi.mock('../../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plans')>();
  return {
    ...actual,
    listNotificationPlans: vi.fn(async (_base, _token, options) => {
      state.calls.push(options.q);
      if (state.fail) throw new Error('The gateway refused the read');
      // The search resolves server-side, so the read answers the query.
      const q = options.q?.trim().toLowerCase();
      const items = q
        ? state.rows.filter((row) => row.eventName.toLowerCase().includes(q))
        : state.rows;
      const list: NotificationPlanList = { items, total: items.length };
      return list;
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

function renderPage(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/notifications/plans']}>
      <ThemeProvider>
        <DateTimeProvider>
          <PlansLandingPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('PlansLandingPage', () => {
  beforeEach(() => {
    state.rows = [...ROWS];
    state.calls = [];
    state.fail = false;
  });

  it('lists one row per active event with the client-derived chip counts', async () => {
    renderPage();
    const table = await screen.findByRole('table', { name: 'Plans' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);

    // The chips count the fetched rows, and the meta describes the same rows.
    expect(screen.getByRole('button', { name: /^All/ })).toHaveTextContent('All3');
    expect(screen.getByRole('button', { name: /^In force/ })).toHaveTextContent('In force1');
    expect(screen.getByRole('button', { name: /^Not revised/ })).toHaveTextContent('Not revised1');
    expect(screen.getByRole('button', { name: /^Cancelled/ })).toHaveTextContent('Cancelled1');
    expect(screen.getByText('3 of 3 in view · 1 sending')).toBeInTheDocument();
  });

  it('links the Event cell to the plan page and keeps the menu to Open event', async () => {
    renderPage();
    const table = await screen.findByRole('table', { name: 'Plans' });
    const link = within(table).getByRole('link', { name: 'Sunday Service' });
    expect(link).toHaveAttribute('href', '/events/event-1/notifications');

    await userEvent.click(
      within(table).getByRole('button', { name: 'Actions for Sunday Service' }),
    );
    const menu = await screen.findByRole('menu');
    expect(within(menu).getAllByRole('menuitem')).toHaveLength(1);
    expect(within(menu).getByRole('menuitem', { name: 'Open event' })).toBeInTheDocument();
  });

  // FR-99, AC-109: the landing carries no coverage field or chip this round.
  it('carries no coverage word or column', async () => {
    renderPage();
    const table = await screen.findByRole('table', { name: 'Plans' });
    expect(within(table).queryByText('Covered')).not.toBeInTheDocument();
    expect(within(table).queryByText('Waiting')).not.toBeInTheDocument();
    expect(within(table).queryByText('Uncovered')).not.toBeInTheDocument();
    expect(within(table).queryByText('Held')).not.toBeInTheDocument();
  });

  it('filters the rows client-side and restates the meta', async () => {
    renderPage();
    await screen.findByRole('table', { name: 'Plans' });

    await userEvent.click(screen.getByRole('button', { name: /^Not revised/ }));
    const table = await screen.findByRole('table', { name: 'Plans' });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(screen.getByText('1 of 3 in view · 0 sending')).toBeInTheDocument();
  });

  it('resolves the search server-side', async () => {
    renderPage();
    await screen.findByRole('table', { name: 'Plans' });

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search plans by event name' }),
      'car',
    );
    await waitFor(() => {
      expect(state.calls).toContain('car');
    });
  });

  it('reads No active events when no event is active', async () => {
    state.rows = [];
    renderPage();
    expect(await screen.findByText('No active events')).toBeInTheDocument();
  });

  it('reads No event matches when the search matches nothing', async () => {
    renderPage();
    await screen.findByRole('table', { name: 'Plans' });
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search plans by event name' }),
      'zzz',
    );
    expect(await screen.findByText('No event matches')).toBeInTheDocument();
  });

  it('names the filter when a chip filters every row out', async () => {
    // One active event and no cancelled plan: the chip's own state is empty
    // while rows exist, so the sentence names the filter (P3-14).
    state.rows = [row({ eventId: 'event-9', eventName: 'Choir practice', state: 'in_force' })];
    renderPage();
    await screen.findByRole('table', { name: 'Plans' });

    await userEvent.click(screen.getByRole('button', { name: /^Cancelled/ }));
    expect(await screen.findByText('No cancelled events')).toBeInTheDocument();
  });

  // AC-106, P3-13: **No event matches** belongs to the search alone. A search
  // that does match rows, with a chip that filters them all out, names the chip.
  it('keeps No event matches for a search that matches nothing', async () => {
    renderPage();
    await screen.findByRole('table', { name: 'Plans' });
    const search = screen.getByRole('searchbox', { name: 'Search plans by event name' });

    await userEvent.click(screen.getByRole('button', { name: /^Cancelled/ }));
    await userEvent.type(search, 'carols');
    expect(await screen.findByText('No cancelled events')).toBeInTheDocument();
    expect(screen.queryByText('No event matches')).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(await screen.findByText('No event matches')).toBeInTheDocument();
  });

  it('shows a retry and claims no counts when the read fails', async () => {
    state.fail = true;
    renderPage();
    expect(await screen.findByText('Plans could not be loaded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.queryByText(/\d+ of \d+ in view/)).not.toBeInTheDocument();
    // AC-106: a failed read claims no count, so the chips render bare.
    expect(screen.getByRole('button', { name: /^All/ })).toHaveTextContent(/^All$/);
    expect(screen.getByRole('button', { name: /^In force/ })).toHaveTextContent(/^In force$/);
  });
});
