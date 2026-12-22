import { fireEvent, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventParentItem, EventWindowSummary } from '../api/events';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { EventsListPage } from './EventsListPage';

/**
 * Events list on the parent read (events FR-1/FR-2/FR-5, UI FR-42). The
 * discriminating cases: a draft parent carries the Draft badge and a dash in the
 * When and Occurrences cells, an archived parent dashes the same two cells, a
 * null `summary.nextOccurrence` shows the explicit empty state instead of a date
 * the browser computed, the Occurrences cell is the summary's own held/total
 * partition (cancelled appended only when non-zero, headcount-only sessions
 * counted as held), a period row shows its next date, the audience cell is the
 * server's `summary` in a tag (never a locally composed rule), and a recurring
 * row is labelled from its latest `recurrence.schedules` version while a
 * standalone row carries its dates. The signed drawing adds the number-and-venue
 * line, the attendance bar with the text as its value, and the row-count footer;
 * the dead series filter is gone.
 */

const SUMMARY: EventWindowSummary = {
  from: '2026-09-01',
  to: '2026-12-01',
  nextOccurrence: '2026-11-29',
  attendance: {
    memberSessions: { held: 3, expected: 120, present: 98, rate: 0.82 },
    lastHeld: { date: '2026-11-22', expected: 40, present: 34 },
    headcountSessions: { held: 0 },
    cancelled: 0,
    upcoming: 1,
  },
  offerings: {
    attachedCount: 3,
    currency: 'GHS',
    paidMinor: 620000,
    pledgedMinor: 0,
    outstandingMinor: 0,
    countedMinor: 0,
    visitors: { count: 0, paidMinor: 0 },
  },
};

function parent(overrides: Partial<EventParentItem> = {}): EventParentItem {
  return {
    id: 'evt-draft',
    eventNo: 'EVT-2026-014',
    name: 'Strategic Conference',
    audienceIds: ['aud-presbyters'],
    audiences: [
      {
        id: 'aud-presbyters',
        name: 'Presbyters',
        system: true,
        summary: 'All presbyters, active and retired',
      },
    ],
    audienceId: 'aud-presbyters',
    audience: {
      id: 'aud-presbyters',
      name: 'Presbyters',
      system: true,
      summary: 'All presbyters, active and retired',
    },
    period: null,
    ministry: { code: 'LEAD', name: 'Leadership' },
    presbyterOnly: true,
    timezone: 'UTC',
    description: null,
    venueType: 'auditorium',
    venueName: 'Main Auditorium',
    startDate: '2026-10-13',
    endDate: '2026-10-15',
    startTime: '17:30',
    endTime: '20:30',
    tracksMembers: true,
    status: 'draft',
    schedule: { locked: false, reasons: [] },
    recurrence: {
      schedules: [{ effectiveFrom: '2026-10-13', rrule: 'FREQ=DAILY', endsOn: null }],
      exceptions: [],
    },
    occurrences: [],
    offerings: [],
    stats: {
      attachedEvents: 0,
      pledgedMinor: 0,
      paidMinor: 0,
      pendingMinor: 0,
      honorRate: 0,
      contributionCount: 0,
    },
    summary: SUMMARY,
    ...overrides,
  };
}

const DRAFT = parent();

const NO_NEXT = parent({
  id: 'evt-active',
  eventNo: 'EVT-2026-002',
  name: 'Sunday Main English Service',
  audience: {
    id: 'aud-everyone',
    name: 'Everyone',
    system: true,
    summary: 'Everyone in the register',
  },
  ministry: null,
  presbyterOnly: false,
  status: 'active',
  recurrence: {
    schedules: [{ effectiveFrom: '2026-08-01', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null }],
    exceptions: [],
  },
  summary: {
    ...SUMMARY,
    nextOccurrence: null,
    attendance: {
      ...SUMMARY.attendance,
      memberSessions: { held: 0, expected: 0, present: 0, rate: null },
      lastHeld: null,
    },
    offerings: { ...SUMMARY.offerings, attachedCount: 0 },
  },
});

/** Two schedule versions: the later `effectiveFrom` is the one the row labels. */
const VERSIONS = parent({
  id: 'evt-versions',
  eventNo: 'EVT-2026-009',
  name: 'Bible Study',
  audience: { id: 'aud-youth', name: 'Youth', system: false, summary: 'All youth members' },
  status: 'active',
  // No name: the venue line falls back to the type's label.
  venueName: null,
  recurrence: {
    schedules: [
      { effectiveFrom: '2026-10-13', rrule: 'FREQ=DAILY', endsOn: '2026-10-15' },
      { effectiveFrom: '2026-11-01', rrule: 'FREQ=MONTHLY;BYMONTHDAY=15', endsOn: null },
    ],
    exceptions: [],
  },
  summary: { ...SUMMARY, nextOccurrence: '2026-11-15' },
});

/** No recurrence: the row carries its own dates and no schedule label. */
const STANDALONE = parent({
  id: 'evt-standalone',
  eventNo: 'EVT-2026-021',
  name: 'Leaders retreat',
  audience: { id: 'aud-leaders', name: 'Leaders', system: false, summary: 'All leaders' },
  status: 'active',
  startDate: '2026-10-10',
  endDate: '2026-10-11',
  recurrence: null,
  summary: {
    ...SUMMARY,
    nextOccurrence: null,
    offerings: { ...SUMMARY.offerings, attachedCount: 0 },
  },
});

/**
 * Two member sessions held plus one headcount-only session, one cancelled and
 * one upcoming: the summary says `3 of 5 held · 1 cancelled`, and `occurrences`
 * is left empty to prove the row never counts it.
 */
const PROGRESS = parent({
  id: 'evt-progress',
  eventNo: 'EVT-2026-031',
  name: 'Quarterly review',
  audience: { id: 'aud-leaders', name: 'Leaders', system: false, summary: 'All leaders' },
  status: 'active',
  startDate: '2026-11-30',
  endDate: '2026-11-30',
  recurrence: null,
  occurrences: [],
  summary: {
    ...SUMMARY,
    nextOccurrence: '2026-11-30',
    attendance: {
      ...SUMMARY.attendance,
      memberSessions: { held: 2, expected: 80, present: 70, rate: 0.875 },
      headcountSessions: { held: 1 },
      cancelled: 1,
      upcoming: 1,
    },
  },
});

/** A period event: its next date is the summary's, exactly as for any other kind. */
const PERIOD = parent({
  id: 'evt-period',
  eventNo: 'EVT-2026-040',
  name: 'Ordination week',
  audience: { id: 'aud-presbyters', name: 'Presbyters', system: true, summary: 'All presbyters' },
  status: 'active',
  period: {
    id: 'per-ordination',
    name: 'Ordination week',
    cycle: '2026-11',
    frequency: 'monthly',
    days: ['MON', 'TUE'],
  },
  startDate: '2026-11-09',
  endDate: '2026-11-15',
  recurrence: null,
  summary: { ...SUMMARY, nextOccurrence: '2026-11-09' },
});

/** An archived parent: both window cells are a dash, whatever the summary computes. */
const ARCHIVED = parent({
  id: 'evt-archived',
  eventNo: 'EVT-2026-003',
  name: 'Retired conference',
  audience: { id: 'aud-leaders', name: 'Leaders', system: false, summary: 'All leaders' },
  status: 'archived',
  recurrence: null,
  summary: {
    ...SUMMARY,
    nextOccurrence: '2026-11-28',
    attendance: {
      ...SUMMARY.attendance,
      cancelled: 2,
      upcoming: 0,
    },
  },
});

/** The default read: four rows whose kinds the footer counts. */
const DEFAULT_ROWS: readonly EventParentItem[] = [DRAFT, NO_NEXT, VERSIONS, STANDALONE];

/**
 * The rows the mocked read answers with. A test that needs a row the default set
 * does not carry replaces the set before rendering; `beforeEach` puts it back.
 */
const listRows = vi.hoisted(() => ({ current: [] as EventParentItem[] }));

vi.mock('../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/events')>();
  return {
    ...actual,
    listEventParents: vi.fn(async () => listRows.current),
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

function renderList(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/events?from=2026-09-01&to=2026-12-01']}>
      <ThemeProvider>
        <DateTimeProvider>
          <EventsListPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('EventsListPage parent read', () => {
  beforeEach(() => {
    listRows.current = [...DEFAULT_ROWS];
  });

  it('shows a Draft badge for a draft parent', async () => {
    renderList();

    expect(await screen.findByText('Strategic Conference')).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
  });

  it('shows the explicit empty state when the server sends no next occurrence', async () => {
    renderList();

    const row = (await screen.findByText('Sunday Main English Service')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('None in 90 days')).toBeVisible();
  });

  it('no longer offers the dead series filter', async () => {
    renderList();

    expect(await screen.findByText('Strategic Conference')).toBeVisible();
    expect(screen.queryByRole('combobox', { name: 'Series filter' })).toBeNull();
    expect(screen.queryByText('All series')).toBeNull();
  });

  it('renders the audience name as a tag whose title carries the full summary', async () => {
    renderList();

    const presbyters = await screen.findByTitle('All presbyters, active and retired');
    expect(presbyters).toBeVisible();
    expect(presbyters).toHaveTextContent('Presbyters');

    const everyone = screen.getByTitle('Everyone in the register');
    expect(everyone).toHaveTextContent('Everyone');
  });

  it('writes the event number with its venue, falling back to the venue type', async () => {
    renderList();

    const draft = (await screen.findByText('Strategic Conference')).closest('tr');
    expect(draft).not.toBeNull();
    expect(within(draft!).getByText('EVT-2026-014 · Main Auditorium')).toBeVisible();

    const versions = screen.getByText('Bible Study').closest('tr');
    expect(versions).not.toBeNull();
    expect(within(versions!).getByText('EVT-2026-009 · Auditorium')).toBeVisible();
  });

  it('draws the attendance bar from the summary rate and keeps the text as its value', async () => {
    renderList();

    const recurring = (await screen.findByText('Bible Study')).closest('tr');
    expect(recurring).not.toBeNull();
    expect(within(recurring!).getByText('98/120 · 82%')).toBeVisible();
    const bar = within(recurring!).getByRole('progressbar', { hidden: true });
    expect(bar).toHaveAttribute('aria-valuenow', '0.82');

    // A summary with no rate shows the dash and no bar.
    const noRate = screen.getByText('Sunday Main English Service').closest('tr');
    expect(noRate).not.toBeNull();
    expect(within(noRate!).getByText('—')).toBeVisible();
    expect(within(noRate!).queryByRole('progressbar', { hidden: true })).toBeNull();
  });

  it('counts the loaded rows in the footer', async () => {
    renderList();

    expect(
      await screen.findByText(
        '4 events in this window · 4 attended · 0 non-attended · 0 member-date · 0 open-ended',
      ),
    ).toBeVisible();
  });

  it('labels a recurring row from its latest schedule and gives a standalone row no label', async () => {
    renderList();

    // The label comes from `recurrence.schedules`, not from `summary`: the later
    // `effectiveFrom` wins, so the daily version never names the row.
    const recurring = (await screen.findByText('Bible Study')).closest('tr');
    expect(recurring).not.toBeNull();
    expect(within(recurring!).getByText('Monthly on day 15')).toBeVisible();
    expect(within(recurring!).getByText('Next Nov 15, 2026')).toBeVisible();
    expect(within(recurring!).queryByText('Daily')).toBeNull();

    // A standalone event keeps its own dates, carries no schedule label and has
    // no next date inside the summary's horizon.
    const standalone = screen.getByText('Leaders retreat').closest('tr');
    expect(standalone).not.toBeNull();
    expect(within(standalone!).getByText('Oct 10, 2026 – Oct 11, 2026')).toBeVisible();
    expect(within(standalone!).getByText('None in 90 days')).toBeVisible();
    expect(within(standalone!).queryByText(/^(Daily|Weekly on|Monthly on)/)).toBeNull();
  });

  it('shows the window progress as held of total, appending cancelled only when non-zero', async () => {
    listRows.current = [PROGRESS];
    renderList();

    expect(
      await screen.findByRole('columnheader', { name: 'Occurrences in window' }),
    ).toBeVisible();
    const row = screen.getByText('Quarterly review').closest('tr');
    expect(row).not.toBeNull();
    // memberSessions.held (2) + headcountSessions.held (1) = 3 of 3 + 1 + 1;
    // `occurrences` is empty on the fixture and is never counted.
    expect(within(row!).getByText('3 of 5 held · 1 cancelled')).toBeVisible();
  });

  it('leaves the cancelled suffix off a row that has none', async () => {
    renderList();

    const row = (await screen.findByText('Bible Study')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('3 of 4 held')).toBeVisible();
    expect(within(row!).queryByText(/cancelled/)).toBeNull();
  });

  it('gives a period event its next date beside its range', async () => {
    listRows.current = [PERIOD];
    renderList();

    const row = (await screen.findByText('Ordination week')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('Next Nov 9, 2026')).toBeVisible();
    expect(within(row!).getByText('Nov 9, 2026 – Nov 15, 2026')).toBeVisible();
    expect(within(row!).queryByText(/^Monthly on/)).toBeNull();
  });

  it('dashes both window cells for a draft parent', async () => {
    renderList();

    const row = (await screen.findByText('Strategic Conference')).closest('tr');
    expect(row).not.toBeNull();
    // The summary still computes Next Nov 29 and 3 of 4; the draft prints neither.
    expect(within(row!).getAllByText('—')).toHaveLength(2);
    expect(within(row!).queryByText(/^Next /)).toBeNull();
    expect(within(row!).queryByText(/held/)).toBeNull();
  });

  it('dashes both window cells for an archived parent, even with cancelled rows', async () => {
    listRows.current = [ARCHIVED];
    renderList();

    const row = (await screen.findByText('Retired conference')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getAllByText('—')).toHaveLength(2);
    expect(within(row!).queryByText(/cancelled/)).toBeNull();
    expect(within(row!).queryByText(/^Next /)).toBeNull();
  });

  it('shows the Non-attended badge, the anchor badge and Not tracked for a non-attended row', async () => {
    listRows.current = [
      parent({
        id: 'evt-birthday',
        eventNo: 'EVT-2026-043',
        name: 'Birthday blessing',
        status: 'active',
        eventType: 'non_attended',
        occurrenceSource: 'member_date',
        memberDateField: 'dob',
        endDate: null,
        tracksMembers: false,
        venueName: null,
        occurrences: [],
        summary: {
          ...SUMMARY,
          nextOccurrence: '2027-01-01',
          attendance: {
            ...SUMMARY.attendance,
            memberSessions: { held: 0, expected: 0, present: 0, rate: null },
            lastHeld: null,
          },
        },
      }),
    ];
    renderList();

    const row = (await screen.findByText('Birthday blessing')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).getByText('Non-attended')).toBeVisible();
    expect(within(row!).getByText('Member-date · Birthday')).toBeVisible();
    expect(within(row!).getByText("Each member's date of birth")).toBeVisible();
    expect(within(row!).getByText(/open-ended/)).toBeVisible();
    expect(within(row!).getByText('Not tracked')).toBeVisible();
    expect(within(row!).getByText('EVT-2026-043 · Member dates · dob')).toBeVisible();
  });

  it('filters the rows by search and shows the empty filter state', async () => {
    renderList();
    expect(await screen.findByText('Strategic Conference')).toBeVisible();
    const search = screen.getByRole('searchbox', {
      name: 'Search events by name, event number, venue or subject',
    });
    fireEvent.change(search, { target: { value: 'zzz-no-match' } });
    expect(screen.getByText('No events match these filters')).toBeVisible();
  });
});
