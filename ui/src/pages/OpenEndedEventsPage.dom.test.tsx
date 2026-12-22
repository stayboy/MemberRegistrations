import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpenEndedEventItem } from '../api/events';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { OpenEndedEventsPage } from './OpenEndedEventsPage';

const ROWS: OpenEndedEventItem[] = [
  {
    id: 'evt-1',
    eventNo: 'EVT-2026-021',
    name: 'Building Project Phase 2',
    occurrenceSource: 'manual',
    createdDate: '2026-05-21',
    ageDays: 214,
    nextOccurrence: null,
    liveOfferingCount: 3,
    pendingPledgeCount: 6,
  },
  {
    id: 'evt-2',
    eventNo: 'EVT-2026-033',
    name: 'Early Bird Sunday',
    occurrenceSource: 'series',
    createdDate: '2026-08-02',
    ageDays: 141,
    nextOccurrence: '2026-12-27',
    liveOfferingCount: 1,
    pendingPledgeCount: 2,
  },
];

const STATE = vi.hoisted(() => ({
  rows: [] as OpenEndedEventItem[],
  archive: vi.fn(async (_baseUrl: string, _token: string, _eventId: string) => ({})),
}));

vi.mock('../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/events')>();
  return {
    ...actual,
    listOpenEndedEvents: vi.fn(async () => STATE.rows),
    archiveEventParent: vi.fn(async (baseUrl: string, token: string, eventId: string) =>
      STATE.archive(baseUrl, token, eventId),
    ),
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

function renderPage(): void {
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <OpenEndedEventsPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('OpenEndedEventsPage audit (row 35)', () => {
  beforeEach(() => {
    STATE.rows = ROWS;
    STATE.archive.mockClear();
  });

  it('lists the audit columns, source labels and footer totals', async () => {
    renderPage();

    const table = await screen.findByRole('table', { name: 'Open-ended events' });
    expect(within(table).getByText('Building Project Phase 2')).toBeVisible();
    expect(within(table).getByText('EVT-2026-021 · Manual dates')).toBeVisible();
    expect(within(table).getByText('No future occurrence')).toBeVisible();
    expect(within(table).getByText('214 days')).toBeVisible();
    expect(within(table).getByText(/Weekly series/)).toBeVisible();
    expect(
      screen.getByText(/2 open-ended events · 4 live offerings · 8 pending pledges/),
    ).toBeVisible();
  });

  it('filters by search and archives after the confirm dialog', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('table', { name: 'Open-ended events' });

    const search = screen.getByRole('searchbox', { name: 'Search open-ended events' });
    await user.type(search, 'early');
    expect(screen.queryByText('Building Project Phase 2')).toBeNull();
    expect(screen.getByText('Early Bird Sunday')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Archive Early Bird Sunday' }));
    const dialog = await screen.findByRole('dialog', { name: 'Archive this event?' });
    await user.click(within(dialog).getByRole('button', { name: 'Archive event' }));
    await waitFor(() => expect(STATE.archive).toHaveBeenCalled());
  });
});
