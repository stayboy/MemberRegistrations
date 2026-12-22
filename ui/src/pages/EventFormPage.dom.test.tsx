import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudience, listAudiences, type AudienceItem } from '../api/audiences';
import { ApiError } from '../api/errors';
import {
  createEventParent,
  getEventParent,
  listEventPeriods,
  previewEvent,
  updateEventParent,
  writeEventSchedule,
  type EventParentDetailItem,
  type EventPeriodItem,
  type EventPreview,
  type EventScheduleWriteResult,
} from '../api/events';
import { ScheduleBuilder } from '../components/ScheduleBuilder';
import { createEmptySchedule } from '../format/event-form';
import { DATE_TIME_STORAGE_KEY, DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { EventFormPage, type EventDetailHandover } from './EventFormPage';

/**
 * FR-42a/FR-42b/FR-42c/FR-42f, AC-8/AC-56/AC-57/AC-60/AC-63/AC-63a: the create
 * form is two columns, carries no event-number control, sends an ordered
 * audience set, authors the four cadences and a named period, and shows the
 * resolved dates only as a server-fetched preview.
 */

vi.mock('../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/events')>();
  return {
    ...actual,
    createEventParent: vi.fn(),
    updateEventParent: vi.fn(),
    getEventParent: vi.fn(),
    listEventPeriods: vi.fn(),
    previewEvent: vi.fn(),
    writeEventSchedule: vi.fn(),
  };
});

vi.mock('../api/audiences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/audiences')>();
  return { ...actual, listAudiences: vi.fn(), createAudience: vi.fn() };
});

/**
 * The pick dialog's plan read (FR-98). Only the refusal path opens it; the
 * default two-match read lets the combined-refusal test pick one, and no other
 * case on this surface mounts the query for long enough to read it.
 */
vi.mock('../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-plans')>();
  return {
    ...actual,
    getNotificationPlan: vi.fn(async (_baseUrl: string, _token: string, eventId: string) => ({
      planId: null,
      eventId,
      revision: 1,
      status: 'not_revised',
      template: null,
      matchingTemplates: [
        {
          id: 'template-1',
          name: 'Sunday announcement',
          description: 'The weekly Sunday invite, every channel',
          archived: false,
          readyRevision: 8,
        },
        {
          id: 'template-2',
          name: 'Evening welcome',
          description: 'A shorter invite to the evening gathering, email and SMS',
          archived: false,
          readyRevision: 3,
        },
      ],
      coverage: null,
      coverageReason: null,
      newerReadyRevision: null,
      acknowledgement: null,
      slots: [],
      instances: [],
      designSets: [],
      revisions: [],
    })),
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

const EVERYONE: AudienceItem = {
  id: 'aud-everyone',
  name: 'Everyone',
  system: true,
  systemKey: 'everyone',
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'membershipStatus', value: 'active' }] },
  summary: 'Everyone - all of membership status active',
  memberCount: 96,
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const CHOIR: AudienceItem = {
  ...EVERYONE,
  id: 'aud-choir',
  name: 'Choir',
  systemKey: 'ministry:CHR',
  rule: { operator: 'allOf', clauses: [{ attribute: 'ministry', ministryCode: 'CHR' }] },
  summary: 'Choir - all of ministry CHR',
  memberCount: 12,
};

const YOUTH: AudienceItem = {
  ...EVERYONE,
  id: 'aud-youth',
  name: 'Youth 13-17',
  systemKey: 'age:13-17',
  rule: { operator: 'allOf', clauses: [{ attribute: 'ageBand', minYears: 13, maxYears: 17 }] },
  summary: 'Youth 13-17 - all of age 13-17',
  memberCount: 22,
};

const CREATED_AUDIENCE: AudienceItem = {
  ...EVERYONE,
  id: 'aud-young-adults',
  name: 'Young Adults',
  system: false,
  systemKey: null,
  rule: { operator: 'allOf', clauses: [{ attribute: 'ageBand', minYears: 18, maxYears: 35 }] },
  summary: 'Young Adults - all of age 18-35',
  memberCount: 41,
};

const PERIODS: EventPeriodItem[] = [
  {
    id: 'communion-week',
    name: 'Communion Week',
    definition:
      'The week of the monthly communion service: week 1 of the cycle month, the seven days ending on that month’s first Sunday.',
    dates: 'week',
  },
  {
    id: 'gospel-week',
    name: 'Gospel Week',
    definition: 'The last week of the month before, when ministries hold their meetings.',
    dates: 'week',
  },
  {
    id: 'home-cells',
    name: 'Home Cells',
    definition: 'The Monday of week 1 of the cycle month - the Monday of Communion Week.',
    dates: 'date',
  },
];

const PREVIEW: EventPreview = {
  occurrences: [
    { date: '2026-12-06', expected: 7 },
    { date: '2026-12-13', expected: 7 },
    { date: '2026-12-20', expected: 6 },
  ],
  audienceCounts: [
    { id: 'aud-everyone', count: 96 },
    { id: 'aud-choir', count: 12 },
  ],
};

/**
 * Communion Week resolved for two cycle months, written out as the server resolves
 * it - week 1 of the cycle month, the seven days ending on that month's first
 * Sunday. `ui/e2e/fixtures.ts` recomputes the same dates for the capture, so these
 * literals are the second opinion on that copy.
 */
const COMMUNION_WEEK_DECEMBER = [
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
];

const COMMUNION_WEEK_JANUARY = [
  '2026-12-28',
  '2026-12-29',
  '2026-12-30',
  '2026-12-31',
  '2027-01-01',
  '2027-01-02',
  '2027-01-03',
];

/** A resolved-dates preview over literal dates, with one intersection count. */
function previewOf(dates: readonly string[]): EventPreview {
  return {
    occurrences: dates.map((date) => ({ date, expected: 7 })),
    audienceCounts: [
      { id: 'aud-choir', count: 7 },
      { id: 'aud-youth', count: 22 },
    ],
  };
}

/** The summary a successful publish hands the detail (FR-98, AC-56). */
const OPENED_PLAN = {
  templateId: 'template-1',
  templateName: 'Sunday announcement',
  templateRevision: 8,
  revision: 1,
  instanceCount: 7,
  smsReach: 128,
} as const;

const DRAFT: EventParentDetailItem = {
  id: 'created-1',
  eventNo: 'EVT-2026-023',
  name: 'Strategic Conference',
  audienceIds: ['aud-everyone'],
  audiences: [
    {
      id: 'aud-everyone',
      name: 'Everyone',
      system: true,
      summary: 'Everyone - all of membership status active',
    },
  ],
  audienceId: 'aud-everyone',
  audience: {
    id: 'aud-everyone',
    name: 'Everyone',
    system: true,
    summary: 'Everyone - all of membership status active',
  },
  period: null,
  ministry: null,
  presbyterOnly: false,
  timezone: 'UTC',
  description: null,
  venueType: 'auditorium',
  venueName: null,
  startDate: '2026-11-22',
  endDate: '2026-11-22',
  startTime: '09:00',
  endTime: null,
  tracksMembers: true,
  status: 'draft',
  schedule: { locked: false, reasons: [] },
  recurrence: null,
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
  summary: {
    from: '2026-11-22',
    to: '2026-11-22',
    nextOccurrence: null,
    attendance: {
      memberSessions: { held: 0, expected: 0, present: 0, rate: null },
      lastHeld: null,
      headcountSessions: { held: 0 },
      cancelled: 0,
      upcoming: 0,
    },
    offerings: {
      attachedCount: 0,
      currency: 'GHS',
      paidMinor: 0,
      pledgedMinor: 0,
      outstandingMinor: 0,
      countedMinor: 0,
      visitors: { count: 0, paidMinor: 0 },
    },
  },
};

const RECURRING: EventParentDetailItem = {
  ...DRAFT,
  id: 'event-recurring',
  eventNo: 'EVT-2026-014',
  name: 'Sunday Celebration',
  status: 'active',
  audienceIds: ['aud-choir', 'aud-youth'],
  audiences: [
    { id: 'aud-choir', name: 'Choir', system: true, summary: 'Choir - all of ministry CHR' },
    {
      id: 'aud-youth',
      name: 'Youth 13-17',
      system: true,
      summary: 'Youth 13-17 - all of age 13-17',
    },
  ],
  audienceId: 'aud-choir',
  audience: {
    id: 'aud-choir',
    name: 'Choir',
    system: true,
    summary: 'Choir - all of ministry CHR',
  },
  recurrence: {
    schedules: [
      { effectiveFrom: '2025-01-05', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null },
      {
        effectiveFrom: '2026-01-04',
        rrule: 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=SU',
        endsOn: null,
      },
    ],
    exceptions: [],
  },
};

/** The catalogue prose the read carries, as a fixture; the form never draws it. */
const PERIOD_DEFINITION = 'The week of the monthly communion service, Monday to Sunday.';

/** A monthly period rule: the arm the contract can rewrite (FR-42h). */
const PERIOD_RULE: EventParentDetailItem = {
  ...RECURRING,
  id: 'event-period',
  eventNo: 'EVT-2026-031',
  name: 'Miracle Sunday',
  recurrence: null,
  period: {
    id: 'communion-week',
    name: 'Communion Week',
    cycle: null,
    frequency: 'monthly',
    days: ['SUN'],
    // A named day stores one date per cycle: the read's shape is `date`.
    dates: 'date',
    definition: PERIOD_DEFINITION,
  },
};

/**
 * A monthly period with no day inside it: the shape whose line must say "whole
 * week" (Q6) - and must make no span claim when the read carries no shape (Q4).
 */
const PERIOD_WHOLE_WEEK: EventParentDetailItem = {
  ...PERIOD_RULE,
  id: 'event-period-week',
  period: {
    id: 'communion-week',
    name: 'Communion Week',
    cycle: null,
    frequency: 'monthly',
    days: [],
    dates: 'week',
    definition: PERIOD_DEFINITION,
  },
};

/** One cycle resolved once: no stored rule, so the write offers no arm. */
const PERIOD_ONE_CYCLE: EventParentDetailItem = {
  ...PERIOD_RULE,
  id: 'event-period-once',
  // The week the cycle resolved to - the range the line must name (Q6).
  startDate: '2026-11-30',
  endDate: '2026-12-06',
  period: {
    id: 'communion-week',
    name: 'Communion Week',
    cycle: '2026-12',
    frequency: null,
    days: [],
    dates: 'week',
    definition: PERIOD_DEFINITION,
  },
};

/**
 * A single-date period rule. The stored `day` is impossible in production (the
 * API refuses one for Home Cells); it is here so the write test proves the
 * **catalogue's** `dates: 'date'` drops the day, not a null seed.
 */
const HOME_CELLS_RULE: EventParentDetailItem = {
  ...PERIOD_RULE,
  id: 'event-home-cells',
  name: 'Home Cells',
  period: {
    id: 'home-cells',
    name: 'Home Cells',
    cycle: null,
    frequency: 'monthly',
    days: ['MON'],
    dates: 'date',
    definition: PERIOD_DEFINITION,
  },
};

/** The guard closed by history: the read names the causes (FR-42h). */
const LOCKED: EventParentDetailItem = {
  ...RECURRING,
  schedule: {
    locked: true,
    reasons: [
      { code: 'occurrence_started', date: '2026-12-03' },
      { code: 'offering_attached', date: null },
    ],
  },
};

/**
 * A standalone event with stored dates. Its edit form draws them read-only
 * (FR-42b, owner 2026-11-25): the edit carries no occurrence write, so the rows
 * are values and a date is changed from the event detail.
 */
const STANDALONE: EventParentDetailItem = {
  ...RECURRING,
  id: 'event-standalone',
  eventNo: 'EVT-2026-041',
  name: 'Strategic Conference',
  status: 'draft',
  recurrence: null,
  startDate: '2026-11-30',
  endDate: '2026-12-01',
  occurrences: [
    {
      id: 'occ-1',
      date: '2026-11-30',
      startTime: '18:00',
      endTime: '19:30',
      status: 'scheduled',
      capture: null,
      note: null,
      present: 0,
      expected: 7,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
    {
      id: 'occ-2',
      date: '2026-12-01',
      startTime: '18:00',
      endTime: null,
      status: 'scheduled',
      capture: null,
      note: null,
      present: 0,
      expected: 7,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
  ],
};

const createMock = vi.mocked(createEventParent);
const updateMock = vi.mocked(updateEventParent);
const getParentMock = vi.mocked(getEventParent);
const listAudiencesMock = vi.mocked(listAudiences);
const createAudienceMock = vi.mocked(createAudience);
const listPeriodsMock = vi.mocked(listEventPeriods);
const previewMock = vi.mocked(previewEvent);
const scheduleMock = vi.mocked(writeEventSchedule);

const SCHEDULE_RESULT: EventScheduleWriteResult = {
  recurrence: RECURRING.recurrence,
  period: null,
  occurrences: [],
  generated: true,
};

beforeEach(() => {
  createMock.mockReset();
  createMock.mockResolvedValue(DRAFT);
  updateMock.mockReset();
  updateMock.mockResolvedValue({ ...DRAFT, status: 'active', openedPlan: null });
  getParentMock.mockReset();
  getParentMock.mockResolvedValue(RECURRING);
  listAudiencesMock.mockReset();
  listAudiencesMock.mockResolvedValue([EVERYONE, CHOIR, YOUTH]);
  createAudienceMock.mockReset();
  createAudienceMock.mockResolvedValue(CREATED_AUDIENCE);
  listPeriodsMock.mockReset();
  listPeriodsMock.mockResolvedValue(PERIODS);
  previewMock.mockReset();
  previewMock.mockResolvedValue(PREVIEW);
  scheduleMock.mockReset();
  scheduleMock.mockResolvedValue(SCHEDULE_RESULT);
});

afterEach(() => {
  // The cycle-repair test pins the clock and the date style; neither may leak into
  // the next test.
  vi.useRealTimers();
  window.localStorage.removeItem(DATE_TIME_STORAGE_KEY);
});

/** The detail the create opens, reading the router state the door handed over. */
function CreatedDetailProbe() {
  const location = useLocation();
  const state = (location.state ?? null) as EventDetailHandover | null;
  return (
    <>
      <h1>Created event detail</h1>
      {state?.openedPlan ? (
        <p>{`opened ${state.openedPlan.templateName} r${state.openedPlan.templateRevision}`}</p>
      ) : state?.held ? (
        <p>held</p>
      ) : null}
    </>
  );
}

function renderCreate(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/events/new']}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/events/new" element={<EventFormPage />} />
            <Route path="/events/:id" element={<CreatedDetailProbe />} />
            <Route path="/events/:id/edit" element={<EventFormPage />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function renderEdit(id = 'event-recurring'): void {
  renderWithProviders(
    <MemoryRouter initialEntries={[`/events/${id}/edit`]}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/events/new" element={<EventFormPage />} />
            <Route path="/events/:id" element={<h1>Created event detail</h1>} />
            <Route path="/events/:id/edit" element={<EventFormPage />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The picker resolves its default audience after the list arrives. */
async function waitForDefaultAudience(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByText('Primary · 96 members')).toBeVisible();
  });
}

async function setStartDate(value: string): Promise<void> {
  fireEvent.change(screen.getByLabelText(/^Starts on/), { target: { value } });
}

async function chooseCadence(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('combobox', { name: 'Repeats' }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

async function choosePeriod(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('combobox', { name: 'Named period' }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

/** A multiselect keeps its list open; reopen only when it is closed. */
async function addAudience(user: ReturnType<typeof userEvent.setup>, summary: string) {
  if (!screen.queryByRole('option', { name: summary })) {
    await user.click(screen.getByRole('combobox', { name: 'Audience' }));
  }
  await user.click(await screen.findByRole('option', { name: summary }));
}

function lastCreatePayload(): Record<string, unknown> {
  const call = createMock.mock.calls[0];
  return (call?.[2] ?? {}) as unknown as Record<string, unknown>;
}

describe('EventFormPage create - layout and controls (FR-42b, AC-8)', () => {
  it('renders two columns: identity and schedule in main, when and where in the rail', async () => {
    renderCreate();
    await waitForDefaultAudience();

    expect(screen.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();

    const main = screen.getByRole('group', { name: 'Event details' });
    expect(within(main).getByRole('heading', { level: 2, name: 'Identity' })).toBeVisible();
    expect(within(main).getByRole('heading', { level: 2, name: 'Dates' })).toBeVisible();
    expect(within(main).getByRole('heading', { level: 2, name: 'Tracking' })).toBeVisible();

    const rail = screen.getByRole('complementary', { name: 'When and where' });
    expect(within(rail).getByLabelText(/^Start time/)).toBeVisible();
    expect(within(rail).getByLabelText(/^End time/)).toBeVisible();
    expect(within(rail).getByLabelText('Venue type')).toBeVisible();
    expect(within(rail).getByLabelText(/^Venue name/)).toBeVisible();

    // The field-to-column mapping (the layout itself is the mock's gate).
    expect(within(rail).queryByLabelText(/^Name/)).toBeNull();
    expect(within(rail).queryByRole('heading', { name: 'Identity' })).toBeNull();
    expect(within(main).queryByLabelText(/^Start time/)).toBeNull();

    // AC 8: the create form has no event-number control at any point.
    expect(screen.queryByLabelText(/^Event number/)).toBeNull();
    expect(screen.queryByText(/EVT-<year>/)).toBeNull();

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save and publish' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();

    expect(screen.getByRole('switch', { name: 'Repeats' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Members tracking' })).toBeChecked();
    expect(screen.getByLabelText('Occurrence 1 date')).toHaveValue(today());
  });

  it('shows the required-field errors inline and never posts an invalid form', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Name is required.')).toBeVisible();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('Save draft posts the ordered audience set and its date rows, and never an event number', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), '  Strategic Conference  ');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();

    expect(createMock).toHaveBeenCalledTimes(1);
    const [, token, payload] = createMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(payload).toEqual({
      name: 'Strategic Conference',
      audienceIds: ['aud-everyone'],
      venueType: 'auditorium',
      startTime: '09:00',
      tracksMembers: true,
      occurrences: [{ date: today() }],
    });
    for (const key of [
      'eventNo',
      'audienceId',
      'sessions',
      'startDate',
      'endDate',
      'ministry',
      'presbyterOnly',
      'status',
      'source',
      'timezone',
    ]) {
      expect(payload).not.toHaveProperty(key);
    }
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('Save and publish creates the draft and then publishes it with status alone', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();

    expect(createMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledTimes(1);
    const [, , eventId, patch] = updateMock.mock.calls[0] ?? [];
    expect(eventId).toBe('created-1');
    // The immediate attempt carries only the status: no pick, no typed check.
    expect(patch).toEqual({ status: 'active' });
    // Nothing opened, so no summary is handed over and the create does not
    // report itself as saved-but-not-published (a held publish is its own test).
    expect(screen.queryByText(/^opened /)).toBeNull();
  });

  it('hands the opened plan summary to the detail it opens', async () => {
    updateMock.mockResolvedValueOnce({ ...DRAFT, status: 'active', openedPlan: OPENED_PLAN });
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(await screen.findByText('opened Sunday announcement r8')).toBeVisible();
    expect(updateMock).toHaveBeenCalledWith(expect.any(String), 'dom-lane-session', 'created-1', {
      status: 'active',
    });
  });

  it('carries the pick and the typed note together from the create surface', async () => {
    // P1 on the second call site: the form shares the detail's door, so a create
    // publish that refuses twice must also send both carriers on the last retry.
    const sentence =
      'This act reaches 128 SMS messages, above the 100 the church confirms; carry an acknowledgement';
    updateMock
      .mockRejectedValueOnce(
        new ApiError(422, 'Several templates match this event; name one with templateId', {
          code: 'template_ambiguous',
        }),
      )
      .mockRejectedValueOnce(new ApiError(422, sentence, { code: 'acknowledgement_required' }))
      .mockResolvedValueOnce({ ...DRAFT, status: 'active', openedPlan: OPENED_PLAN });
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    // The DOM lane runs many files in one process; give the two dialogs a load budget.
    const pick = await screen.findByRole(
      'dialog',
      { name: 'Several templates match this event' },
      { timeout: 5000 },
    );
    await user.click(
      await within(pick).findByRole('combobox', { name: 'Template' }, { timeout: 5000 }),
    );
    await user.click(
      await screen.findByRole('option', { name: /Sunday announcement/ }, { timeout: 5000 }),
    );
    const pickPublish = within(pick).getByRole('button', { name: 'Publish' });
    await waitFor(() => expect(pickPublish).toBeEnabled(), { timeout: 5000 });
    await user.click(pickPublish);

    const ack = await screen.findByRole(
      'dialog',
      { name: 'Type the count to confirm' },
      { timeout: 5000 },
    );
    await user.type(within(ack).getByRole('textbox', { name: 'Type 128 to confirm' }), '128');
    await user.click(within(ack).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(updateMock).toHaveBeenCalledTimes(3));
    expect(updateMock.mock.calls[0]?.[3]).toEqual({ status: 'active' });
    expect(updateMock.mock.calls[1]?.[3]).toEqual({
      status: 'active',
      templateId: 'template-1',
    });
    expect(updateMock.mock.calls[2]?.[3]).toEqual({
      status: 'active',
      templateId: 'template-1',
      acknowledgement: { note: '128' },
    });
    // The create is not repeated, and the opened summary is handed to the detail.
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText('opened Sunday announcement r8', {}, { timeout: 5000 }),
    ).toBeVisible();
  });

  it('leaves the operator on the created draft when publishing fails, and re-offers Publish', async () => {
    updateMock.mockRejectedValueOnce(
      new ApiError(409, 'A parent status move the route refuses', { code: 'status' }),
    );
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(await screen.findByText('Saved as a draft but not published')).toBeVisible();
    // The create surface keeps the created draft: it never reports the create as
    // failed, and the minted event is not created a second time.
    expect(screen.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('The event was not saved')).toBeNull();

    updateMock.mockResolvedValueOnce({ ...DRAFT, status: 'active', openedPlan: null });
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenLastCalledWith(
      expect.any(String),
      'dom-lane-session',
      'created-1',
      { status: 'active' },
    );
  });

  it('titles a match refusal on the create surface and points the repair at Templates', async () => {
    updateMock.mockRejectedValueOnce(
      new ApiError(422, 'No template matches this event', { code: 'no_matching_template' }),
    );
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(await screen.findByText('No matching template')).toBeVisible();
    expect(screen.getByText(/author a ready template whose Applies to selects it/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open templates' })).toBeVisible();
    expect(screen.getByText('Saved as a draft but not published')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeVisible();
  });

  it.each([
    ['template_not_ready', 'No template is ready'],
    ['template_archived', 'The matching template is archived'],
    ['event_has_no_future_occurrence', 'No future occurrence to notify'],
  ])('titles the %s refusal on the create surface', async (code, title) => {
    updateMock.mockRejectedValueOnce(new ApiError(422, 'The API sentence', { code }));
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(await screen.findByText(title)).toBeVisible();
    expect(screen.getByText('Saved as a draft but not published')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeVisible();
  });

  it('hands a held publish to the detail rather than claiming a plan', async () => {
    updateMock.mockResolvedValueOnce({ ...DRAFT, status: 'active', openedPlan: null });
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Strategic Conference');
    await user.click(screen.getByRole('button', { name: 'Save and publish' }));

    expect(await screen.findByText('held')).toBeVisible();
    expect(screen.queryByText('Plan opened')).toBeNull();
  });

  it('reports a create 409 as a banner, because there is no number field to bind it to', async () => {
    createMock.mockRejectedValue(new ApiError(409, 'Event number EVT-2026-001 is already in use'));
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Duplicate conference');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('The event was not saved')).toBeVisible();
    expect(screen.getByText('Event number EVT-2026-001 is already in use')).toBeVisible();
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Duplicate conference');
    expect(screen.getByRole('heading', { level: 1, name: 'New event' })).toBeVisible();
    expect(screen.queryByLabelText(/^Event number/)).toBeNull();
  });
});

describe('EventFormPage create - the audience set (FR-42c, AC-60)', () => {
  it('shows each audience’s own count, marks the first primary, and sends the order', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    // The first selected audience is the primary; its count is the server's.
    expect(screen.getByText('Primary · 96 members')).toBeVisible();

    await addAudience(user, CHOIR.summary);
    expect(await screen.findByText('12 members')).toBeVisible();

    await addAudience(user, YOUTH.summary);

    // No union total is shown anywhere.
    expect(screen.queryByText(/130 members/)).toBeNull();
    expect(screen.queryByText(/total/i)).toBeNull();

    await user.type(screen.getByLabelText(/^Name/), 'Choir and youth');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().audienceIds).toEqual(['aud-everyone', 'aud-choir', 'aud-youth']);
  });

  it('offers New audience and adds the created audience to the set', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('button', { name: 'New audience' }));
    const dialog = await screen.findByRole('dialog', { name: 'New audience' });
    expect(dialog).toBeVisible();

    listAudiencesMock.mockResolvedValue([EVERYONE, CHOIR, YOUTH, CREATED_AUDIENCE]);

    await user.type(within(dialog).getByLabelText(/^Name/), 'Young Adults');
    await user.click(within(dialog).getByRole('combobox', { name: 'Clause 1 attribute' }));
    await user.click(await screen.findByRole('option', { name: 'Presbyter' }));
    await user.click(within(dialog).getByRole('button', { name: 'Create audience' }));

    await waitFor(() => {
      expect(createAudienceMock).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'New audience' })).toBeNull();
    });
    expect(await screen.findByText(/41 members/)).toBeVisible();

    await user.type(screen.getByLabelText(/^Name/), 'Young adults meeting');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().audienceIds).toEqual(['aud-everyone', 'aud-young-adults']);
  });
});

describe('EventFormPage create - the schedule builder (FR-42f, AC-63)', () => {
  it('authors a daily rule with its interval and no weekday', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Choir morning prayer');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await chooseCadence('Daily');
    await user.clear(screen.getByLabelText('Interval in days'));
    await user.type(screen.getByLabelText('Interval in days'), '3');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().recurrence).toEqual({
      schedules: [{ effectiveFrom: '2027-03-04', rrule: 'FREQ=DAILY;INTERVAL=3' }],
    });
    expect(lastCreatePayload()).not.toHaveProperty('occurrences');
  });

  it('authors a weekly weekday set, emitting WKST=SU when an interval is present', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Choir and youth rehearsal');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    // The start date re-seeds the untouched weekday; Thursday 4 March 2027.
    await setStartDate('2027-03-04');
    expect(screen.getByRole('button', { name: 'Thursday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Monday' }));
    await user.clear(screen.getByLabelText('Interval in weeks'));
    await user.type(screen.getByLabelText('Interval in weeks'), '2');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().recurrence).toEqual({
      schedules: [
        { effectiveFrom: '2027-03-04', rrule: 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=MO,TH' },
      ],
    });
  });

  it('keeps fortnightly as the interval-of-two preset on the start date’s weekday', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Fortnight study');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await chooseCadence('Fortnightly');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().recurrence).toEqual({
      schedules: [
        { effectiveFrom: '2027-03-04', rrule: 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=TH' },
      ],
    });
  });

  it('reads the pending rule in words on the cycle line and in the dialog (FR-42f)', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04'); // a Thursday
    await user.click(screen.getByRole('button', { name: 'Monday' }));

    // The cycle line names the authored rule, not its RRULE string.
    expect(await screen.findByText(/^Weekly on Monday and Thursday from .+\.$/)).toBeVisible();
    expect(screen.queryByText(/FREQ=WEEKLY/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Preview dates' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview dates' });
    expect(within(dialog).getByText(/^Weekly on Monday and Thursday · from/)).toBeVisible();
    expect(within(dialog).queryByText(/FREQ=WEEKLY/)).toBeNull();
  });

  it('authors monthly on the day', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Monthly vigil');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await chooseCadence('Monthly on the day');
    await user.click(screen.getByRole('radio', { name: 'On a day of the month' }));
    await user.clear(screen.getByLabelText('Day of the month'));
    await user.type(screen.getByLabelText('Day of the month'), '28');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().recurrence).toEqual({
      schedules: [{ effectiveFrom: '2027-03-04', rrule: 'FREQ=MONTHLY;BYMONTHDAY=28' }],
    });
  });

  it('authors the monthly positional rule (last Saturday)', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Last Saturday vigil');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await chooseCadence('Monthly on the day');
    await user.click(
      screen.getByRole('radio', { name: 'On the first or last weekday of the month' }),
    );
    await user.click(screen.getByRole('combobox', { name: 'Which one' }));
    await user.click(await screen.findByRole('option', { name: 'Last' }));
    await user.click(screen.getByRole('combobox', { name: 'Weekday' }));
    await user.click(await screen.findByRole('option', { name: 'Saturday' }));

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().recurrence).toEqual({
      schedules: [{ effectiveFrom: '2027-03-04', rrule: 'FREQ=MONTHLY;BYSETPOS=-1;BYDAY=SA' }],
    });
  });
});

describe('EventFormPage create - the named period (FR-42f, AC-18)', () => {
  it('resolves one cycle on the server and sends the period instead of an rrule', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Communion Week services');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await choosePeriod('Communion Week');

    // The period replaces the cadence controls.
    expect(screen.queryByRole('combobox', { name: 'Repeats' })).toBeNull();
    // One inline frequency row: a named group of exactly two named options.
    const frequency = screen.getByRole('radiogroup', { name: 'Frequency' });
    expect(within(frequency).getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'One cycle' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Monthly' })).not.toBeChecked();
    // The explanation lives on the info glyph, not under each radio.
    await user.hover(screen.getByLabelText('What the frequency means'));
    const tooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(tooltip).toBeVisible());
    expect(tooltip).toHaveTextContent(/One cycle resolves the period once, for a single month\./);
    // The row is two columns: the one period select with the frequency directly
    // beneath it in the first, the cycle month in the same row's second. One
    // cycle offers no day control at all.
    expect(screen.getAllByRole('combobox', { name: 'Named period' })).toHaveLength(1);
    const frequencyField = screen.getByRole('radiogroup', { name: 'Frequency' }).parentElement;
    const firstColumn = frequencyField?.parentElement ?? null;
    const row = firstColumn?.parentElement ?? null;
    expect(firstColumn).not.toBeNull();
    expect(row).not.toBeNull();
    // The frequency is stacked under the period, never beside it.
    const periodCell = firstColumn?.firstElementChild as HTMLElement | null;
    const frequencyCell = firstColumn?.lastElementChild as HTMLElement | null;
    expect(periodCell).not.toBeNull();
    expect(frequencyCell).not.toBeNull();
    expect(periodCell).toContainElement(screen.getByRole('combobox', { name: 'Named period' }));
    expect(frequencyCell).toContainElement(screen.getByRole('radiogroup', { name: 'Frequency' }));
    // The arm's own field is the row's second column.
    const armColumn = row?.lastElementChild as HTMLElement | null;
    expect(armColumn).not.toBeNull();
    expect(armColumn).toContainElement(screen.getByLabelText(/^Cycle month/));
    expect(screen.queryByRole('group', { name: /Days inside the period/ })).toBeNull();
    // The cycle defaults to the start date's month when it is still ahead.
    expect(screen.getByLabelText(/^Cycle month/)).toHaveValue('2027-03');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().period).toEqual({
      id: 'communion-week',
      cycleMonth: '2027-03',
    });
    expect(lastCreatePayload()).not.toHaveProperty('recurrence');
    expect(lastCreatePayload()).not.toHaveProperty('occurrences');
  });

  it('carries the named period explanation on an info glyph, not a hint line', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await choosePeriod('Communion Week');

    // The glyph is a named, focusable tab stop (a tooltip must be reachable
    // without a mouse); the form prints no hint line under the select.
    const glyph = screen.getByLabelText('What a named period means');
    expect(glyph).toHaveAttribute('tabindex', '0');
    // The sentence is nowhere but the tooltip: no hint line under the select.
    expect(
      screen.queryByText(/A named period replaces the cadence/, { ignore: '[role="tooltip"]' }),
    ).toBeNull();

    await user.hover(glyph);
    const tooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(tooltip).toBeVisible());
    expect(tooltip).toHaveTextContent(
      'A named period replaces the cadence. The API resolves its dates, not this form.',
    );
  });

  it('sends a monthly period recurrence with the day inside the period and its anchor', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Miracle Sunday');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await choosePeriod('Communion Week');
    await user.click(screen.getByRole('radio', { name: 'Monthly' }));
    // Monthly swaps the arm's own field: the cycle month leaves, the day group
    // arrives in the row's second column, beside the period and the frequency.
    expect(screen.queryByLabelText(/^Cycle month/)).toBeNull();
    // The day's copy rides its own info glyph: no hint line under the control,
    // and the sentence appears when its trigger is hovered.
    expect(screen.queryByText(/Leave blank for the whole period/)).not.toBeVisible();
    await user.hover(screen.getByLabelText('What the days inside the period mean'));
    const dayTooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(dayTooltip).toBeVisible());
    expect(dayTooltip).toHaveTextContent(
      'Leave blank for the whole period; pick one or more weekdays for those dates each cycle.',
    );
    const dayGroup = screen.getByRole('group', { name: /Days inside the period/ });
    const frequency = screen.getByRole('radiogroup', { name: 'Frequency' });
    const firstColumn = frequency.parentElement?.parentElement ?? null;
    const row = firstColumn?.parentElement ?? null;
    expect(firstColumn).not.toBeNull();
    expect(firstColumn).toContainElement(frequency);
    expect(row).not.toBeNull();
    // The day group is the same row's second column, never the first.
    const armColumn = row?.lastElementChild as HTMLElement | null;
    expect(armColumn).not.toBeNull();
    expect(armColumn).toContainElement(dayGroup);
    expect(armColumn).not.toContainElement(frequency);
    await user.click(within(dayGroup).getByRole('button', { name: 'Sunday' }));
    expect(within(dayGroup).getByRole('button', { name: 'Sunday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    // The period day is the API's three-letter vocabulary, never the rrule's `SU`.
    expect(lastCreatePayload().period).toEqual({
      id: 'communion-week',
      frequency: 'monthly',
      days: ['SUN'],
      effectiveFrom: '2027-03-04',
    });
  });

  it('offers one group of seven period toggles, whose empty selection is whole period', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Communion meeting');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await choosePeriod('Communion Week');
    await user.click(screen.getByRole('radio', { name: 'Monthly' }));

    // One group of seven Fluent toggles, not a multiselect: the period's own
    // labels in `MON`-`SUN` order, each button's text the code and its accessible
    // name the full day (FR-42f).
    const group = screen.getByRole('group', { name: /Days inside the period/ });
    const toggles = within(group).getAllByRole('button');
    expect(toggles.map((toggle) => toggle.textContent)).toEqual([
      'MON',
      'TUE',
      'WED',
      'THU',
      'FRI',
      'SAT',
      'SUN',
    ]);
    expect(toggles.map((toggle) => toggle.getAttribute('aria-label'))).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
    // Closing without a choice keeps the whole period, and the create sends no
    // `days` key at all.
    for (const toggle of toggles) {
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
    }

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    const period = lastCreatePayload().period;
    expect(period).toEqual({
      id: 'communion-week',
      frequency: 'monthly',
      effectiveFrom: '2027-03-04',
    });
    expect(period).not.toHaveProperty('days');
  });

  it('stores four chosen days in canonical order however they are clicked', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Communion choir');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await choosePeriod('Communion Week');
    await user.click(screen.getByRole('radio', { name: 'Monthly' }));

    // Four days is the case the multiselect could not show; all four stay
    // pressed, and the stored set is the period's canonical `MON`-`SUN` order.
    const group = screen.getByRole('group', { name: /Days inside the period/ });
    for (const day of ['Friday', 'Tuesday', 'Thursday', 'Monday']) {
      await user.click(within(group).getByRole('button', { name: day }));
    }
    for (const day of ['Monday', 'Tuesday', 'Thursday', 'Friday']) {
      expect(within(group).getByRole('button', { name: day })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    }
    expect(within(group).getByRole('button', { name: 'Wednesday' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    expect(lastCreatePayload().period).toEqual({
      id: 'communion-week',
      frequency: 'monthly',
      days: ['MON', 'TUE', 'THU', 'FRI'],
      effectiveFrom: '2027-03-04',
    });
  });

  it('hides the day control for a single-date period and submits it with no day', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Home cells meeting');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await setStartDate('2027-03-04');
    await choosePeriod('Home Cells');
    await user.click(screen.getByRole('radio', { name: 'Monthly' }));

    // `dates: "date"` means one date, so there is no day control to offer, and
    // the one-line hint takes the arm column's place in the row.
    expect(screen.queryByLabelText(/^Cycle month/)).toBeNull();
    expect(screen.queryByRole('group', { name: /Days inside the period/ })).toBeNull();
    expect(screen.getByText(/resolves to a single date/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByRole('heading', { level: 1, name: 'Created event detail' });

    const period = lastCreatePayload().period;
    expect(period).toEqual({
      id: 'home-cells',
      frequency: 'monthly',
      effectiveFrom: '2027-03-04',
    });
    expect(period).not.toHaveProperty('days');
  });
});

describe('EventFormPage create - the resolved-dates preview (FR-42b, AC-63a)', () => {
  it('fetches once the rule settles, never on each keystroke, and shows no inline table', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();
    expect(previewMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^Name/), 'Previewed rehearsal');
    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));

    expect(await screen.findByText(/3 dates/)).toBeVisible();
    expect(screen.getByText(/7 members on/)).toBeVisible();
    // A preview, not an input: no table lengthens the form.
    expect(screen.queryByRole('table')).toBeNull();

    // Two quick edits coalesce into one fetch once they settle.
    previewMock.mockClear();
    const start = screen.getByLabelText(/^Starts on/);
    fireEvent.change(start, { target: { value: '2027-03-07' } });
    fireEvent.change(start, { target: { value: '2027-03-08' } });
    expect(previewMock).not.toHaveBeenCalled();
    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));
  });

  it('re-fetches when the dialog opens and renders the server table', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));
    previewMock.mockClear();

    await user.click(screen.getByRole('button', { name: 'Preview dates' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview dates' });

    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));
    const table = await within(dialog).findByRole('table', { name: 'Resolved dates' });
    expect(within(table).getAllByText('7').length).toBeGreaterThan(0);
    expect(within(dialog).getAllByRole('row')).toHaveLength(4); // header + three dates
  });

  it('reports a failed preview inside the dialog and never disables Save', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('switch', { name: 'Repeats' }));
    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));

    previewMock.mockRejectedValueOnce(new ApiError(500, 'The preview is unavailable'));
    await user.click(screen.getByRole('button', { name: 'Preview dates' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview dates' });

    expect(await within(dialog).findByText('The dates could not be resolved')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
  });

  it('warns when no member matches every audience at these dates', async () => {
    previewMock.mockResolvedValue({
      occurrences: [
        { date: '2026-12-03', expected: 0 },
        { date: '2026-12-10', expected: 0 },
      ],
      audienceCounts: [],
    });
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.click(screen.getByRole('switch', { name: 'Repeats' }));

    expect(
      await screen.findByText('No member matches every audience at these dates'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
  });
});

describe('EventFormPage edit (FR-42b, AC-56, AC-63)', () => {
  it('seeds from the parent with the event number read-only and no Repeats switch', async () => {
    renderEdit();

    expect(await screen.findByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
    const eventNumber = screen.getByLabelText(/^Event number/);
    expect(eventNumber).toHaveValue('EVT-2026-014');
    expect(eventNumber).toHaveAttribute('readonly');
    // The muted read-only treatment (the drawing's `ef-readonly`): the field's
    // root carries the house hook, so a future edit cannot quietly re-enable the
    // editable look by dropping the style class.
    expect(eventNumber.closest('.ef-readonly')).not.toBeNull();
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Sunday Celebration');
    expect(screen.getByRole('switch', { name: 'Members tracking' })).toBeDisabled();

    // The authored-rule preview settles and moves the chip count basis, so the
    // audience query re-renders; wait for the settled tree before asserting it.
    expect(await screen.findByText(/3 dates/)).toBeVisible();
    await waitFor(() => {
      // The one-round alias is honoured: the ordered set is read from `audienceIds`.
      expect(screen.getByText('Choir')).toBeVisible();
      expect(screen.getByText('Youth 13-17')).toBeVisible();
      expect(screen.getByText(/^Primary/)).toBeVisible();
    });

    // The cycle line shows the label that authored the stored rule.
    expect(screen.getByText('Every 2 weeks on Sunday.')).toBeVisible();
    expect(screen.queryByRole('switch', { name: 'Repeats' })).toBeNull();
    expect(screen.queryByLabelText('Occurrence 1 date')).toBeNull();
  });

  it('draws a standalone event’s dates read-only, with no Add date and no row verbs (FR-42b)', async () => {
    // A fixed preference so the stored date and time are asserted as the officer would read them.
    window.localStorage.setItem(
      DATE_TIME_STORAGE_KEY,
      JSON.stringify({ dateStyle: 'dmy', timeCycle: 'h24' }),
    );
    getParentMock.mockResolvedValue(STANDALONE);
    renderEdit('event-standalone');

    const table = await screen.findByRole('table', { name: 'Event dates' });
    // Stored values, never controls: the edit form carries no occurrence write, so a
    // date is changed from the event detail, not here.
    expect(
      within(table).queryAllByLabelText(/^Occurrence \d+ (date|start time|end time)$/),
    ).toEqual([]);
    expect(within(table).queryByRole('button')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add date' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Remove occurrence/ })).toBeNull();

    // The stored times are printed; a blank end time reads as a dash rather than an empty cell.
    expect(within(table).getAllByText('18:00')).toHaveLength(2);
    expect(within(table).getByText('19:30')).toBeVisible();
    expect(within(table).getByText('—')).toBeVisible();

    // The type is stated, not offered: no Repeats switch on any edit.
    expect(screen.getByText('Standalone event')).toBeVisible();
    expect(screen.queryByRole('switch', { name: 'Repeats' })).toBeNull();
  });

  it('renders a schedule outside the vocabulary from the stored string', async () => {
    getParentMock.mockResolvedValue({
      ...RECURRING,
      recurrence: {
        schedules: [{ effectiveFrom: '2026-01-04', rrule: 'FREQ=YEARLY', endsOn: null }],
        exceptions: [],
      },
    });
    renderEdit();

    expect(await screen.findByText("A schedule outside the form's vocabulary")).toBeVisible();
    expect(screen.getAllByText('FREQ=YEARLY').length).toBeGreaterThan(0);
  });

  it('PATCHes the identity fields as a set, without the event number or Members tracking', async () => {
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    await user.clear(screen.getByLabelText(/^Name/));
    await user.type(screen.getByLabelText(/^Name/), 'Sunday Gathering');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();

    expect(updateMock).toHaveBeenCalledTimes(1);
    const [, , eventId, payload] = updateMock.mock.calls[0] ?? [];
    expect(eventId).toBe('event-recurring');
    expect(payload).toEqual({
      name: 'Sunday Gathering',
      audienceIds: ['aud-choir', 'aud-youth'],
      venueType: 'auditorium',
      startTime: '09:00',
      endTime: null,
      venueName: null,
      description: null,
    });
    expect(payload).not.toHaveProperty('eventNo');
    expect(payload).not.toHaveProperty('audienceId');
    expect(payload).not.toHaveProperty('tracksMembers');
    expect(payload).not.toHaveProperty('status');
    expect(createMock).not.toHaveBeenCalled();
  });

  it('offers the builder while the guard is open and sends exactly one PUT for a changed rule', async () => {
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    // The subtitle names what this screen edits on every shape; it never names a
    // rule, which a period or standalone event does not have.
    expect(
      screen.getByText(
        'Update the event’s identity and when/where fields; once a date has history, only those stay editable.',
      ),
    ).toBeVisible();
    const cadence = screen.getByRole('combobox', { name: 'Repeats' });
    expect(cadence).toBeEnabled();
    expect(cadence).toHaveTextContent('Fortnightly');
    // The type is fixed at create: no Repeats switch on the edit surface.
    expect(screen.queryByRole('switch', { name: 'Repeats' })).toBeNull();

    await user.click(cadence);
    await user.click(await screen.findByRole('option', { name: 'Daily' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledWith(
      expect.any(String),
      'dom-lane-session',
      'event-recurring',
      {
        recurrence: { rrule: 'FREQ=DAILY' },
      },
    );
  });

  it('sends no schedule write when the rule is unchanged', async () => {
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    await user.clear(screen.getByLabelText(/^Name/));
    await user.type(screen.getByLabelText(/^Name/), 'Sunday Gathering');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).not.toHaveBeenCalled();
  });

  it('previews the authored rule from the edit route and re-fetches it on open', async () => {
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    // The resolved-dates summary is the create route's own component (FR-42b).
    expect(await screen.findByText(/3 dates/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Preview dates' })).toBeVisible();

    await user.click(screen.getByRole('combobox', { name: 'Repeats' }));
    await user.click(await screen.findByRole('option', { name: 'Daily' }));
    await waitFor(() => expect(previewMock).toHaveBeenCalled());
    previewMock.mockClear();

    await user.click(screen.getByRole('button', { name: 'Preview dates' }));
    const dialog = await screen.findByRole('dialog', { name: 'Preview dates' });
    await waitFor(() => expect(previewMock).toHaveBeenCalledTimes(1));

    // The preview resolves the **authored** rule, not the stored one.
    expect(previewMock.mock.calls[0]?.[2]).toEqual({
      audienceIds: ['aud-choir', 'aud-youth'],
      recurrence: { schedules: [{ effectiveFrom: '2026-01-04', rrule: 'FREQ=DAILY' }] },
    });
    expect(await within(dialog).findByRole('table', { name: 'Resolved dates' })).toBeVisible();
  });

  it('renders a locked rule read-only with its causes and sends no schedule write', async () => {
    getParentMock.mockResolvedValue(LOCKED);
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    expect(screen.getByText('The schedule cannot change')).toBeVisible();
    // The header keeps the fixed-type sentence the drawing shows
    // (`17-event-edit-locked.html`); the cause is the banner's own sentence, said
    // once, never copied into the header.
    expect(
      screen.getByText(
        'This event repeats. Its type was chosen when it was created and is not part of an edit.',
      ),
    ).toBeVisible();
    expect(screen.getAllByText(/An occurrence started on/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/an offering is attached to the event/).length).toBeGreaterThan(0);

    // No schedule control is offered at all (AC-66).
    expect(screen.queryByRole('combobox', { name: 'Repeats' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Named period' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Repeat on' })).toBeNull();
    expect(screen.queryByLabelText(/^Ends on/)).toBeNull();
    // The stored rule is still readable, but there is no preview to open: the
    // officer cannot author a different one.
    expect(screen.getByText(/Every 2 weeks on Sunday · from/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Preview dates' })).toBeNull();
    expect(previewMock).not.toHaveBeenCalled();
    expect(screen.getByText('Every 2 weeks on Sunday')).toBeVisible();

    await user.clear(screen.getByLabelText(/^Name/));
    await user.type(screen.getByLabelText(/^Name/), 'Sunday Gathering');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).not.toHaveBeenCalled();
  });

  it('edits a monthly period rule through the period arm, in the period vocabulary', async () => {
    getParentMock.mockResolvedValue(PERIOD_RULE);
    const user = userEvent.setup();
    renderEdit('event-period');

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    // The frequency is the stored rule's, not a choice on edit: the same inline
    // row, with the value where the radios would be.
    expect(screen.queryByRole('radiogroup', { name: 'Frequency' })).toBeNull();
    expect(screen.getByText('Monthly — dates generated from the period each cycle')).toBeVisible();
    // The header keeps the fixed-type sentence: the frequency is stored, not
    // chosen here, so the event still repeats (drawing 17's header, applied to
    // the monthly arm).
    expect(screen.getByText(/This event repeats. Its type was chosen/)).toBeVisible();
    expect(screen.getByLabelText('What the frequency means')).toBeInTheDocument();
    // A single-day period renders exactly as it always has - the line the
    // owner-signed `16-event-edit-cycle` draws must not move.
    expect(screen.getByText('Communion Week · Sundays · monthly.')).toBeVisible();
    const days = screen.getByRole('group', { name: /Days inside the period/ });
    expect(within(days).getByRole('button', { name: 'Sunday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(days).getByRole('button', { name: 'Monday' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // The toggle row adds a day; removing Sunday leaves Monday alone, so the
    // write carries the new set rather than a union of old and new.
    await user.click(within(days).getByRole('button', { name: 'Monday' }));
    await user.click(within(days).getByRole('button', { name: 'Sunday' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledWith(
      expect.any(String),
      'dom-lane-session',
      'event-period',
      {
        period: { frequency: 'monthly', days: ['MON'] },
      },
    );
  });

  it('derives a single-date period from the catalogue, so the write carries no day', async () => {
    getParentMock.mockResolvedValue(HOME_CELLS_RULE);
    const user = userEvent.setup();
    renderEdit('event-home-cells');

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    // The catalogue says `dates: 'date'`; the edit seed cannot carry that shape
    // itself, so the page seeds it and the day control is absent.
    await waitFor(() => {
      expect(screen.queryByRole('combobox', { name: 'Days inside the period' })).toBeNull();
    });
    expect(screen.getByText(/resolves to a single date/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledWith(
      expect.any(String),
      'dom-lane-session',
      'event-home-cells',
      { period: { frequency: 'monthly' } },
    );
  });

  it('repairs a one-cycle period through the cycle arm, and offers nothing else', async () => {
    // A pinned clock and an ISO date style, so the picker's `min` and the dates the
    // preview renders are literals rather than whatever day the suite runs on.
    // `toFake: ['Date']` keeps the timers real, as the member-detail lane does.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-18T12:00:00.000Z'));
    window.localStorage.setItem(
      DATE_TIME_STORAGE_KEY,
      JSON.stringify({ dateStyle: 'iso', timeCycle: 'h24' }),
    );
    // The dates the API resolves, written out instead of computed: `ui/e2e/fixtures.ts`
    // keeps its own copy of the resolver for the capture, and these literals are what
    // make a drift between that copy and the server visible here.
    previewMock.mockImplementation(async (_baseUrl, _token, input) => {
      const cycle = (input as { period?: { cycleMonth?: string } }).period?.cycleMonth;
      const dates = cycle === '2027-01' ? COMMUNION_WEEK_JANUARY : COMMUNION_WEEK_DECEMBER;
      return previewOf(dates);
    });
    getParentMock.mockResolvedValue(PERIOD_ONE_CYCLE);
    const user = userEvent.setup();
    renderEdit('event-period-once');

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });

    // Exactly one period control: the cycle month. A one-cycle event stores no
    // rule, so the picker, the frequency and the day are all absent - not
    // disabled - and there is no per-date table on the edit form.
    const cycleMonth = screen.getByLabelText(/^Cycle month/);
    expect(cycleMonth).toHaveValue('2026-12');
    // A month that has already ended is not offered: the write refuses it, so the
    // picker's minimum is the event's own current month.
    expect(cycleMonth).toHaveAttribute('min', '2026-11');
    expect(screen.queryByRole('combobox', { name: 'Named period' })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Frequency' })).toBeNull();
    expect(screen.queryByText('Monthly — dates generated from the period each cycle')).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Days inside the period' })).toBeNull();
    expect(screen.queryByRole('table', { name: 'Event dates' })).toBeNull();

    // The preview is the create's own call: `{ period: { id, cycleMonth } }`, and the
    // row under the picker names the dates the month resolves to.
    await waitFor(() => expect(previewMock).toHaveBeenCalled());
    expect(previewMock.mock.calls[0]?.[2]).toEqual({
      audienceIds: ['aud-choir', 'aud-youth'],
      period: { id: 'communion-week', cycleMonth: '2026-12' },
    });
    expect(await screen.findByText('Resolves to 7 dates · 2026-11-30 – 2026-12-06')).toBeVisible();

    fireEvent.change(cycleMonth, { target: { value: '2027-01' } });
    expect(await screen.findByText('Resolves to 7 dates · 2026-12-28 – 2027-01-03')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledWith(
      expect.any(String),
      'dom-lane-session',
      'event-period-once',
      { period: { cycleMonth: '2027-01' } },
    );
  });

  it('claims no repeat for a one-cycle period, whose dates the cycle repair manages', async () => {
    getParentMock.mockResolvedValue(PERIOD_ONE_CYCLE);
    renderEdit('event-period-once');

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    // A one-cycle period resolves once and does not repeat, so the header must
    // not borrow the rrule sentence; the cycle repair below is what says how its
    // dates are managed.
    expect(screen.queryByText(/This event repeats/)).toBeNull();
    expect(screen.queryByText(/does not repeat/)).toBeNull();
    expect(screen.getByText(/Changing the month replaces the week in force/)).toBeVisible();
  });

  it('sends no cycle write when the month is unchanged', async () => {
    getParentMock.mockResolvedValue(PERIOD_ONE_CYCLE);
    const user = userEvent.setup();
    renderEdit('event-period-once');

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Created event detail' }),
    ).toBeVisible();
    expect(scheduleMock).not.toHaveBeenCalled();
  });

  it('names the held range, not the cycle month, for a one-off edit', async () => {
    // Q6: "Communion Week · 2026-12" described an input; the edit describes the
    // range the event actually holds.
    getParentMock.mockResolvedValue(PERIOD_ONE_CYCLE);
    renderEdit('event-period-once');

    const lines = await screen.findAllByText('Communion Week · Nov 30, 2026 – Dec 6, 2026.');
    expect(lines.length).toBeGreaterThan(0);
    expect(screen.queryByText(/2026-12/)).toBeNull();
  });

  it('says whole week for a day-less monthly period, through the shared line', async () => {
    getParentMock.mockResolvedValue(PERIOD_WHOLE_WEEK);
    renderEdit('event-period-week');

    // The line, not the builder's tooltip: "whole period" is the control's own
    // copy and stays (FR-42f); the line says what the period is.
    expect(await screen.findByText('Communion Week · whole week · monthly.')).toBeVisible();
  });

  it('makes no span claim when the catalogue row is missing', async () => {
    // Q4: the read cannot tell a whole week from a single date, so with no row
    // the line names the period and the frequency only.
    listPeriodsMock.mockResolvedValue([]);
    getParentMock.mockResolvedValue(PERIOD_WHOLE_WEEK);
    renderEdit('event-period-week');

    expect(await screen.findByText('Communion Week · monthly.')).toBeVisible();
    expect(screen.queryByText(/whole week/)).toBeNull();
  });

  it('renders a 409 recurrence_locked as the banner with its reasons and stays on the form', async () => {
    scheduleMock.mockRejectedValueOnce(
      new ApiError(409, 'The event has history; its schedule cannot be rewritten', {
        code: 'recurrence_locked',
        reasons: [{ code: 'offering_counted', date: '2026-12-03' }],
      }),
    );
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    await user.click(screen.getByRole('combobox', { name: 'Repeats' }));
    await user.click(await screen.findByRole('option', { name: 'Daily' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('The schedule cannot change')).toBeVisible();
    expect(screen.getAllByText(/An offering count was recorded on/).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(scheduleMock).toHaveBeenCalledTimes(1);
  });

  it('reports a saved rule whose window could not be generated, without failing twice', async () => {
    scheduleMock.mockResolvedValueOnce({ ...SCHEDULE_RESULT, generated: false });
    const user = userEvent.setup();
    renderEdit();

    await screen.findByRole('heading', { level: 1, name: 'Edit event' });
    await user.click(screen.getByRole('combobox', { name: 'Repeats' }));
    await user.click(await screen.findByRole('option', { name: 'Daily' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText('The schedule was saved; its dates were not generated'),
    ).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit event' })).toBeVisible();
    expect(scheduleMock).toHaveBeenCalledTimes(1);
  });

  it('refuses a duplicate date row before sending', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Harvest');
    // Row 1 defaults to today, so pin it: otherwise the second row's date collides
    // with it whenever the calendar reaches that date, and the validator reports two
    // duplicate pairs where this test means to assert one.
    fireEvent.change(screen.getByLabelText('Occurrence 1 date'), {
      target: { value: '2026-12-05' },
    });
    await user.click(screen.getByRole('button', { name: 'Add date' }));
    fireEvent.change(screen.getByLabelText('Occurrence 2 date'), {
      target: { value: '2026-11-28' },
    });
    await user.click(screen.getByRole('button', { name: 'Add date' }));

    // A third row repeats the second date, which the validator refuses.
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Each date must be unique.')).toBeVisible();
    expect(createMock).not.toHaveBeenCalled();
  });
});

/**
 * The builder's inert state (FR-42h, AC-19): a read-only monthly period renders
 * the same seven toggles, disabled, with the stored set still pressed. The page
 * does not mount the builder when the schedule is locked, so the state is
 * exercised on the component.
 */
describe('ScheduleBuilder - the read-only period arm', () => {
  it('disables every period toggle but still shows the stored set', () => {
    renderWithProviders(
      <ThemeProvider>
        <ScheduleBuilder
          value={{
            ...createEmptySchedule('2027-03-04'),
            mode: 'period',
            periodId: 'communion-week',
            periodDates: 'week',
            periodFrequency: 'monthly',
            periodDays: ['TUE', 'THU'],
          }}
          onChange={() => undefined}
          effectiveFrom="2027-03-04"
          endsOn=""
          onEndsOnChange={() => undefined}
          errors={{}}
          periods={PERIODS}
          readOnly
        />
      </ThemeProvider>,
    );

    const days = screen.getByRole('group', { name: /Days inside the period/ });
    for (const toggle of within(days).getAllByRole('button')) {
      expect(toggle).toBeDisabled();
    }
    expect(within(days).getByRole('button', { name: 'Tuesday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(days).getByRole('button', { name: 'Monday' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

describe('EventFormPage non-attended facelift (row 33 v7)', () => {
  it('lets the officer author a manual non-attended event with venue per occurrence and hides Members tracking', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Funeral');
    await user.click(screen.getByRole('radio', { name: 'Non-attended' }));
    expect(screen.getByRole('heading', { level: 1, name: 'New non-attended event' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Manual dates' })).toBeChecked();
    expect(screen.queryByRole('switch', { name: 'Members tracking' })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Open-ended' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Occurrence 1 venue'), 'Ridge Chapel');
    await user.type(screen.getByLabelText('Occurrence 1 subject'), 'Late service for Akosua');
    expect(screen.queryByLabelText('Occurrence 1 start time')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(lastCreatePayload()).toMatchObject({
      name: 'Funeral',
      eventType: 'non_attended',
      occurrenceSource: 'manual',
      tracksMembers: false,
      endDate: null,
    });
    expect(lastCreatePayload().occurrences).toEqual([
      {
        date: today(),
        venue: 'Ridge Chapel',
        subject: 'Late service for Akosua',
      },
    ]);
  });

  it('authors a member-date event from the chosen anchor and generates no occurrences', async () => {
    const user = userEvent.setup();
    renderCreate();
    await waitForDefaultAudience();

    await user.type(screen.getByLabelText(/^Name/), 'Wedding Anniversaries');
    await user.click(screen.getByRole('radio', { name: 'Non-attended' }));
    await user.click(screen.getByRole('radio', { name: 'Member dates' }));
    await user.click(screen.getByRole('radio', { name: 'Wedding anniversary (wedding on)' }));
    expect(
      screen.getByText(/One occurrence per eligible member per year is generated/),
    ).toBeVisible();
    expect(screen.queryByRole('table', { name: 'Manual occurrence rows' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(lastCreatePayload()).toMatchObject({
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'wedding_on',
      tracksMembers: false,
    });
    expect(lastCreatePayload()).not.toHaveProperty('occurrences');
  });
});
