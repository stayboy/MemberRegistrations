import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import {
  addEventRecurrenceException,
  addEventScheduleVersion,
  archiveEventParent,
  cancelEventOccurrence,
  getEventParent,
  listEventPeriods,
  removeEventRecurrenceException,
  updateEventParent,
  type EventOfferingItem,
  type EventParentDetailItem,
  type EventWindowSummary,
} from '../api/events';
import {
  getNotificationPlan,
  listNotificationSuppressions,
  type NotificationCoverage,
  type NotificationCoverageReason,
  type NotificationOpenedPlan,
  type NotificationPlan,
} from '../api/notification-plans';
import {
  attachOffering,
  detachOffering,
  listOfferings,
  type OfferingDefinitionItem,
} from '../api/offerings';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { EventDetailPage } from './EventDetailPage';

/**
 * Event detail on the parent read (events FR-4/FR-5/FR-6, UI FR-42). The
 * occurrence table is the discriminating surface: the transitional roster
 * figure is labelled Roster and never merged with present, the capture state is
 * the computed line, and the rail's four window facts come from the single
 * `summary` the endpoint returns and from the event's own attachments, never
 * from local arithmetic.
 */

const SUMMARY: EventWindowSummary = {
  from: '2026-10-01',
  to: '2026-12-31',
  nextOccurrence: '2026-11-29',
  attendance: {
    memberSessions: { held: 1, expected: 120, present: 86, rate: 0.75 },
    lastHeld: { date: '2026-10-13', expected: 120, present: 86 },
    headcountSessions: { held: 0 },
    cancelled: 0,
    upcoming: 1,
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
};

const PARENT: EventParentDetailItem = {
  id: 'evt-1',
  eventNo: 'EVT-2026-014',
  name: 'Strategic Conference',
  audienceIds: ['aud-everyone'],
  audiences: [
    {
      id: 'aud-everyone',
      name: 'Everyone',
      system: true,
      summary: 'Everyone in the register',
    },
  ],
  audienceId: 'aud-everyone',
  audience: {
    id: 'aud-everyone',
    name: 'Everyone',
    system: true,
    summary: 'Everyone in the register',
  },
  period: null,
  ministry: { code: 'LEAD', name: 'Leadership' },
  presbyterOnly: false,
  timezone: 'UTC',
  description: null,
  venueType: 'auditorium',
  venueName: 'Main Auditorium',
  startDate: '2026-10-13',
  endDate: '2026-10-15',
  startTime: '17:30',
  endTime: '20:30',
  tracksMembers: true,
  status: 'active',
  schedule: { locked: false, reasons: [] },
  recurrence: {
    schedules: [{ effectiveFrom: '2026-10-13', rrule: 'FREQ=DAILY', endsOn: '2026-10-15' }],
    exceptions: [{ date: '2026-10-14', kind: 'cancelled', note: 'Venue flooded' }],
  },
  occurrences: [
    {
      id: 'occ-1',
      date: '2026-10-13',
      startTime: '17:30',
      endTime: '20:30',
      status: 'held',
      capture: { asOf: '2026-10-13T17:30:00.000Z', ended: true },
      note: null,
      present: 86,
      expected: 120,
      importedRows: 86,
      source: 'import',
      legacyEventNo: null,
    },
    {
      id: 'occ-2',
      date: '2026-11-29',
      startTime: '17:30',
      endTime: '20:30',
      status: 'scheduled',
      capture: null,
      note: null,
      present: 0,
      expected: 120,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
  ],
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
};

/**
 * One attached offering. The summary prints **names only** (owner, 2026-11-26),
 * so the terms are deliberately uninteresting - no currency, amount or status is
 * allowed to reach the line, and this fixture would show it if one did.
 */
function offering(name: string, overrides: Partial<EventOfferingItem> = {}): EventOfferingItem {
  return {
    offeringId: `offering-${name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    availableUntil: null,
    expired: false,
    terms: {
      version: 1,
      name,
      purpose: name,
      kind: 'other',
      currency: 'GHS',
      targetMinor: null,
      defaultAmountMinor: null,
      startsOn: null,
      endsOn: null,
      availableUntil: null,
      scripture: null,
      gatewayAccount: null,
      gatewayMetadata: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'officer-1',
      reason: null,
    },
    exceptions: [],
    stats: PARENT.stats,
    ...overrides,
  };
}

/** One catalogue definition for the picker (`GET /v1/offerings`). */
function definition(
  id: string,
  name: string,
  overrides: Partial<OfferingDefinitionItem> = {},
): OfferingDefinitionItem {
  return {
    id,
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    terms: { ...offering(name).terms, name },
    ...overrides,
  };
}

/**
 * The detail's period block reads both of its facts - the definition and the
 * shape - from the single event read (`period.definition`, `period.dates`), so
 * this page never fetches the catalogue (owner, 2026-11-27). `listEventPeriods`
 * stays mocked only so a test can prove it is never called.
 */
vi.mock('../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/events')>();
  return {
    ...actual,
    getEventParent: vi.fn(async () => PARENT),
    updateEventParent: vi.fn(),
    archiveEventParent: vi.fn(),
    cancelEventOccurrence: vi.fn(),
    addEventScheduleVersion: vi.fn(),
    addEventRecurrenceException: vi.fn(),
    removeEventRecurrenceException: vi.fn(),
    listEventPeriods: vi.fn(async () => []),
  };
});

vi.mock('../api/offerings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/offerings')>();
  return {
    ...actual,
    // The Active offerings panel's own reads and writes; the page renders the
    // attachments from the event read, so only the picker and the two verbs call
    // these.
    listOfferings: vi.fn(async () => []),
    attachOffering: vi.fn(),
    detachOffering: vi.fn(),
  };
});

/**
 * The notifications card's two reads (AC-52). The card is a page-local
 * component of this page, so its cases live here: the in-force default keeps
 * every other detail test's card quiet, and each card case sets its own read.
 */
const notificationState = vi.hoisted(() => ({
  plan: null as unknown,
  suppressions: [] as unknown[],
  failPlan: false as boolean,
  failSuppressions: false as boolean,
}));

vi.mock('../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-plans')>();
  return {
    ...actual,
    getNotificationPlan: vi.fn(async () => {
      if (notificationState.failPlan) throw new Error('The plan read failed');
      return notificationState.plan;
    }),
    listNotificationSuppressions: vi.fn(async () => {
      if (notificationState.failSuppressions) throw new Error('The suppressions read failed');
      return { suppressions: notificationState.suppressions };
    }),
  };
});

const occurrenceMediaState = vi.hoisted(() => ({
  open: {
    occurrenceId: '',
    opened: null,
    scheduledFor: null,
    voided: null,
  } as unknown,
  subActivities: [] as unknown[],
  media: [] as unknown[],
  preview: null as unknown,
}));

vi.mock('../api/occurrence-media', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/occurrence-media')>();
  const mutation = {
    item: {
      id: 'media-1',
      occurrenceId: 'occ-1',
      subActivityId: null,
      subActivityName: null,
      kind: 'link',
      title: 'Item',
      description: null,
      status: 'draft',
      visibleUntil: null,
      allowVerifiedAnonymous: false,
      token: 'token',
      shortToken: '9c1e4a7b2d',
      url: '/m/token',
      shortUrl: 'https://bit.ly/9c1e4a7b2d',
      revision: 1,
      content: { linkUrl: null, contentType: null, byteSize: null, sha256: null },
      postedAt: null,
      postedBy: null,
      withdrawnAt: null,
      withdrawnBy: null,
      withdrawReason: null,
      copiedFromItemId: null,
      createdBy: 'officer-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedBy: 'officer-1',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    copiedToOccurrenceIds: [],
    notice: null,
  };
  return {
    ...actual,
    getOccurrenceOpen: vi.fn(
      async (_base: string, _token: string, _e: string, occurrenceId: string) => ({
        ...(occurrenceMediaState.open as object),
        occurrenceId,
      }),
    ),
    listSubActivities: vi.fn(async () => ({ items: occurrenceMediaState.subActivities })),
    listOccurrenceMedia: vi.fn(async () => ({ items: occurrenceMediaState.media })),
    previewOccurrenceTrigger: vi.fn(
      async () =>
        occurrenceMediaState.preview ?? {
          kind: 'occurrence_opened',
          occurrenceId: 'occ-1',
          occurrenceDate: '2026-10-13',
          willNotify: false,
          reason: 'no_plan',
          projected: { recipients: 0, channels: { email: 0, sms: 0, whatsapp: 0 } },
          smsReach: 0,
          smsConfirmThreshold: 100,
          acknowledgementRequired: false,
          smsBodyPresent: false,
          kindSuppressed: false,
          smsSuppressed: false,
          message: 'No trigger notice will send.',
        },
    ),
    markOccurrenceOpened: vi.fn(async () => ({
      occurrenceId: 'occ-1',
      opened: null,
      scheduledFor: null,
      voided: null,
      created: true,
      notice: {
        kind: 'occurrence_opened',
        status: 'no_notice',
        reason: 'no_plan',
        instanceId: null,
        shortfall: null,
        message: 'No trigger notice will send.',
      },
    })),
    setOccurrenceScheduledOpen: vi.fn(async () => occurrenceMediaState.open),
    clearOccurrenceScheduledOpen: vi.fn(async () => occurrenceMediaState.open),
    voidOccurrenceOpen: vi.fn(async () => ({
      occurrenceId: 'occ-1',
      opened: null,
      scheduledFor: null,
      voided: null,
      created: true,
      suppressedInstance: false,
    })),
    createSubActivity: vi.fn(async () => ({})),
    updateSubActivity: vi.fn(async () => ({})),
    cancelSubActivity: vi.fn(async () => ({})),
    createOccurrenceMediaLink: vi.fn(async () => mutation),
    createOccurrenceMediaPdf: vi.fn(async () => mutation),
    patchOccurrenceMedia: vi.fn(async () => mutation),
    replaceOccurrenceMediaLink: vi.fn(async () => mutation),
    replaceOccurrenceMediaPdf: vi.fn(async () => mutation),
    postOccurrenceMedia: vi.fn(async () => mutation),
    withdrawOccurrenceMedia: vi.fn(async () => mutation),
    listOccurrenceAccessCodes: vi.fn(async () => ({ items: [] })),
    issueOccurrenceAccessCode: vi.fn(),
    voidOccurrenceAccessCode: vi.fn(),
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

vi.mock('../api/imports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/imports')>();
  return {
    ...actual,
    // The panel's contract is not what this test asserts; an empty format keeps
    // the dialog mounted without a download or an upload.
    getImportFormats: vi.fn(async () => []),
  };
});

vi.mock('../api/ussd', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/ussd')>();
  return {
    ...actual,
    getHeadcounts: vi.fn(async () => ({
      sessionDate: '2026-10-13',
      current: {
        adults: {
          id: 'headcount-1',
          eventId: 'evt-1',
          sessionDate: '2026-10-13',
          asOf: '2026-10-13T17:30:00.000Z',
          mode: 'adults',
          total: 150,
          ended: true,
          recordedBy: 'officer-1',
          recordedAt: '2026-10-13T17:31:00.000Z',
          supersedesId: null,
          supersededBy: null,
          lines: [],
        },
      },
      observations: [],
    })),
  };
});

const getEventParentMock = vi.mocked(getEventParent);
const updateEventParentMock = vi.mocked(updateEventParent);
const archiveEventParentMock = vi.mocked(archiveEventParent);
const cancelOccurrenceMock = vi.mocked(cancelEventOccurrence);
const addScheduleVersionMock = vi.mocked(addEventScheduleVersion);
const addExceptionMock = vi.mocked(addEventRecurrenceException);
const removeExceptionMock = vi.mocked(removeEventRecurrenceException);
const listPeriodsMock = vi.mocked(listEventPeriods);
const listOfferingsMock = vi.mocked(listOfferings);
const attachOfferingMock = vi.mocked(attachOffering);
const detachOfferingMock = vi.mocked(detachOffering);
const getNotificationPlanMock = vi.mocked(getNotificationPlan);
const listNotificationSuppressionsMock = vi.mocked(listNotificationSuppressions);

/** The card's default fixture: a revision in force, and therefore covered. */
function planWith(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'evt-1',
    revision: 4,
    status: 'in_force',
    template: { id: 'template-1', revision: 7, name: 'Sunday announcement', description: '' },
    matchingTemplates: [],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [
      {
        id: 'instance-1',
        planId: 'plan-1',
        kind: 'announce',
        revision: 4,
        occurrenceDate: '2026-12-06',
        sendAt: '2026-12-05T09:00:00.000Z',
        deliveryAt: '2026-12-05T09:00:00.000Z',
        status: 'scheduled',
        recipientCount: 150,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
    ],
    designSets: [],
    revisions: [
      {
        revision: 4,
        status: 'in_force',
        templateId: 'template-1',
        templateRevision: 7,
        madeInForceAt: '2026-11-18T14:00:00.000Z',
        madeInForceBy: 'officer.one',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
    ],
    ...overrides,
  };
}

/** The nothing-in-force fixture, with the coverage the read derived. */
function notRevised(
  coverage: NotificationCoverage | null,
  coverageReason: NotificationCoverageReason | null,
): NotificationPlan {
  return planWith({
    planId: null,
    status: 'not_revised',
    template: null,
    instances: [],
    revisions: [],
    coverage,
    coverageReason,
    matchingTemplates: [
      {
        id: 'template-1',
        name: 'Sunday reminder',
        description: 'Sunday service run-up',
        archived: false,
        readyRevision: coverageReason === 'template_ready_to_open' ? 3 : null,
      },
    ],
  });
}

/** The summary a publish carries when its opening succeeds (FR-98). */
const OPENED_PLAN: NotificationOpenedPlan = {
  templateId: 'template-1',
  templateName: 'Sunday announcement',
  templateRevision: 8,
  revision: 1,
  instanceCount: 7,
  smsReach: 128,
};

/** The `422 template_ambiguous` read: two offerable matches, so the pick has no default. */
function ambiguousPlan(): NotificationPlan {
  return planWith({
    planId: null,
    status: 'not_revised',
    template: null,
    instances: [],
    revisions: [],
    coverage: null,
    coverageReason: null,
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
  });
}

beforeEach(() => {
  getEventParentMock.mockReset();
  getEventParentMock.mockResolvedValue(PARENT);
  notificationState.plan = planWith();
  notificationState.suppressions = [];
  notificationState.failPlan = false;
  notificationState.failSuppressions = false;
  getNotificationPlanMock.mockClear();
  listNotificationSuppressionsMock.mockClear();
  updateEventParentMock.mockReset();
  updateEventParentMock.mockResolvedValue({ ...PARENT, status: 'active', openedPlan: null });
  archiveEventParentMock.mockReset();
  archiveEventParentMock.mockResolvedValue({ ...PARENT, status: 'archived' });
  cancelOccurrenceMock.mockReset();
  cancelOccurrenceMock.mockResolvedValue({
    ...PARENT.occurrences[1]!,
    status: 'cancelled',
    note: 'Public holiday',
  });
  addScheduleVersionMock.mockReset();
  addScheduleVersionMock.mockResolvedValue(PARENT.recurrence!);
  addExceptionMock.mockReset();
  addExceptionMock.mockResolvedValue(PARENT.recurrence!);
  removeExceptionMock.mockReset();
  removeExceptionMock.mockResolvedValue({ schedules: [], exceptions: [] });
  listPeriodsMock.mockReset();
  listPeriodsMock.mockResolvedValue([]);
  listOfferingsMock.mockReset();
  listOfferingsMock.mockResolvedValue([]);
  attachOfferingMock.mockReset();
  attachOfferingMock.mockResolvedValue({
    attachmentId: 'att-1',
    offeringId: 'offering-attached',
    availableUntil: null,
    terms: offering('Attached offering').terms,
  });
  detachOfferingMock.mockReset();
  detachOfferingMock.mockResolvedValue(undefined);
});

/** The plan route's location, so the AC-62 handoff can be proved by its URL. */
function PlanLocationProbe() {
  const location = useLocation();
  return (
    <span data-testid="plan-location">
      {location.pathname}
      {location.search}
    </span>
  );
}

function renderDetail(
  importDate?: string,
  state: { readonly openedPlan?: NotificationOpenedPlan; readonly held?: boolean } | null = null,
): void {
  const params = new URLSearchParams({ from: '2026-10-01', to: '2026-12-31' });
  if (importDate) params.set('import', importDate);
  renderWithProviders(
    <MemoryRouter
      initialEntries={[{ pathname: '/events/evt-1', search: `?${params.toString()}`, state }]}
    >
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/notifications" element={<PlanLocationProbe />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

async function openTab(name: string): Promise<void> {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('tab', { name: new RegExp(`^${name}`) }));
}

async function openRowAction(
  user: ReturnType<typeof userEvent.setup>,
  dateLabel: string,
  action: string,
): Promise<void> {
  await user.click(await screen.findByRole('button', { name: `More actions for ${dateLabel}` }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
}

describe('EventDetailPage parent read', () => {
  it('labels the transitional expected count Roster and shows the capture state', async () => {
    renderDetail();

    const table = await screen.findByRole('table', { name: 'Event occurrences' });
    expect(within(table).getByText('86 present')).toBeVisible();
    expect(within(table).getAllByText('Roster 120').length).toBeGreaterThan(0);
    expect(within(table).getAllByText(/End of session/).length).toBeGreaterThan(0);
    expect(within(table).getAllByText('Import').length).toBeGreaterThan(0);
  });

  it('feeds the rail’s four window facts, the offerings count from the event', async () => {
    renderDetail();

    const facts = await screen.findByRole('region', { name: 'Event summary' });
    expect(within(facts).getByText('Next occurrence')).toBeVisible();
    expect(within(facts).getByText('Occurrences')).toBeVisible();
    expect(within(facts).getByText('in this window')).toBeVisible();
    expect(within(facts).getByText('75%')).toBeVisible();
    expect(within(facts).getByText('86 present · Roster 120 on Oct 13, 2026')).toBeVisible();
    // The offerings fact is a count with a caption that implies no money; empty reads None.
    expect(within(facts).getByText('None attached')).toBeVisible();
  });

  /**
   * The body adopts the drawing's two columns (mock v8, owner 2026-12-08): the
   * notifications card leads the main column, the occurrences table follows it,
   * the recurrence and offerings panels follow as one pair of equal columns, and
   * the summary is the 320 px rail's child rather than a row of tiles above the
   * panels.
   */
  it('draws the tabbed main column and the summary KPI cards with the notifications card in the rail', async () => {
    renderDetail();

    const card = await screen.findByTestId('plan-status-card');
    const occurrences = await screen.findByRole('region', { name: 'Event occurrences' });
    const summary = screen.getByRole('region', { name: 'Event summary' });
    const tabs = screen.getByRole('tablist', { name: 'Event detail' });
    expect(within(tabs).getByRole('tab', { name: /^Occurrences/ })).toBeVisible();
    expect(within(tabs).getByRole('tab', { name: /^Sub-activities/ })).toBeVisible();
    expect(within(tabs).getByRole('tab', { name: /^Media/ })).toBeVisible();
    expect(within(tabs).getByRole('tab', { name: /^Offerings/ })).toBeVisible();
    expect(within(tabs).getByRole('tab', { name: /^Recurrence/ })).toBeVisible();

    // The occurrences are the default pane; the rail holds the KPI cards then the card.
    expect(occurrences).toBeVisible();
    const rail = summary.parentElement;
    expect(rail?.tagName).toBe('ASIDE');
    expect(rail?.getAttribute('aria-label')).toBe('Event facts');
    expect(card).toBeVisible();
    expect(card.parentElement).toBe(rail);
    expect(within(summary).queryByRole('heading')).toBeNull();
    expect(rail?.parentElement?.children.length).toBe(2);
    expect(within(card).getByRole('link', { name: 'Open plan' })).toHaveAttribute(
      'href',
      '/events/evt-1/notifications',
    );
  });

  it("summarises no offerings as None, shows the list's empty state and draws no table", async () => {
    renderDetail();
    await openTab('Offerings');

    const identity = await screen.findByTestId('event-identity');
    expect(within(identity).getByText('Offerings')).toBeVisible();
    expect(within(identity).getByTestId('event-offerings')).toHaveTextContent(/^None$/);
    // FR-39: the list is a semantic list, never the retired table, and its empty
    // state is the panel's own copy.
    const panel = screen.getByRole('region', { name: 'Active offerings' });
    expect(within(panel).getByText('No offerings attached')).toBeVisible();
    expect(
      within(panel).getByText('Attach an offering to this event before recording giving.'),
    ).toBeVisible();
    expect(within(panel).getByRole('button', { name: 'Attach offering' })).toBeVisible();
    expect(within(panel).queryByRole('table')).toBeNull();
    expect(screen.queryByRole('table', { name: 'Active offerings' })).toBeNull();
    expect(screen.queryByText('View terms')).toBeNull();
  });

  it('summarises one offering as its count, then its name as an anchor', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, offerings: [offering('Sunday offering')] });
    renderDetail();

    const identity = await screen.findByTestId('event-identity');
    // Count first, then the bracketed name - inline, names only (drawing v16).
    expect(within(identity).getByTestId('event-offerings')).toHaveTextContent(
      /^1 \(Sunday offering\)$/,
    );
    // The name is a Fluent link (an anchor). It has no destination in this build,
    // so it is an `<a>` with no href - inert, and never a button.
    const anchor = within(identity).getByText('Sunday offering');
    expect(anchor.tagName).toBe('A');
    expect(anchor).not.toHaveAttribute('href');
    expect(within(identity).queryByText(/GHS/)).toBeNull();
  });

  it('brackets two offering names, each an anchor, middle-dot separated', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering'), offering('Building fund')],
    });
    renderDetail();

    const identity = await screen.findByTestId('event-identity');
    expect(within(identity).getByTestId('event-offerings')).toHaveTextContent(
      /^2 \(Sunday offering · Building fund\)$/,
    );
    expect(within(identity).getByText('Sunday offering').closest('a')).not.toBeNull();
    expect(within(identity).getByText('Building fund').closest('a')).not.toBeNull();
    // Names only: no currency, no money, no terms in the summary line.
    expect(within(identity).queryByText(/GHS|paid|terms/)).toBeNull();

    // The rail's Offerings fact repeats the identity count from the same
    // attachments. This fixture's window summary still says 0 attached (it is a
    // window metric), so the fact reading 2 is what keeps `2` from sitting beside
    // `0` on the page.
    const rail = screen.getByRole('region', { name: 'Event summary' });
    const offeringTerm = within(rail).getByText('Offerings', { exact: true });
    const railCount = offeringTerm.parentElement?.textContent?.match(/Offerings2/)?.[0];
    const identityCount = within(identity)
      .getByTestId('event-offerings')
      .textContent?.match(/^\d+/)?.[0];
    expect(identityCount).toBe('2');
    expect(railCount).toBe('Offerings2');
  });

  it('shows the server-rendered audience summary and the Draft badge on a draft parent', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    renderDetail();

    expect(await screen.findByText('Everyone in the register')).toBeVisible();
    expect(screen.getAllByText('Draft').length).toBeGreaterThan(0);
  });

  it('opens the import panel for the occurrence the import date names', async () => {
    renderDetail('2026-11-29');

    expect(await screen.findByText('Import attendance')).toBeVisible();
    expect(screen.getByText('Selected occurrence')).toBeVisible();
  });

  it('ignores an import date no occurrence in the window matches', async () => {
    renderDetail('2026-12-01');

    expect(await screen.findByRole('table', { name: 'Event occurrences' })).toBeVisible();
    expect(screen.queryByText('Import attendance')).toBeNull();
  });

  it('renders the headcount surface on the occurrence row', async () => {
    renderDetail();

    const table = await screen.findByRole('table', { name: 'Event occurrences' });
    expect(within(table).getByRole('columnheader', { name: 'Headcount' })).toBeVisible();

    const heldRow = within(table)
      .getAllByRole('row')
      .find((row) => within(row).queryByText('Oct 13, 2026'));
    expect(heldRow).toBeDefined();
    expect(await within(heldRow!).findByText('Adult service')).toBeVisible();
    expect(within(heldRow!).getByText('150')).toBeVisible();
    expect(within(heldRow!).getByRole('button', { name: 'Record headcount' })).toBeVisible();
    expect(within(heldRow!).getByRole('button', { name: 'Import' })).toBeVisible();
  });
});

/**
 * FR-42e/FR-42f/FR-42g, AC-62/AC-63/AC-64: the detail's write verbs per state,
 * the occurrence row's Cancel dialog and the recurrence panel's two dialogs.
 * Requests and rendered surfaces are asserted, not internals.
 */
describe('EventDetailPage write verbs', () => {
  it('offers Edit and Archive in the one Actions menu on an active parent', async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('heading', { level: 1, name: 'Strategic Conference' });

    // Refresh is the bare utility; the verbs are behind the one Actions menu.
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(within(menu).getByRole('menuitem', { name: 'Archive' })).toBeEnabled();
    expect(screen.queryByRole('menuitem', { name: 'Restore' })).toBeNull();
  });

  it('makes Publish primary and disables Archive and the row Cancel on a draft', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    const user = userEvent.setup();
    renderDetail();
    await screen.findAllByText('Draft', { exact: true });

    // MR-1: a primary verb renders visibly beside the menu.
    expect(screen.getByRole('button', { name: 'Publish' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(within(menu).getByRole('menuitem', { name: 'Archive' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Actions' }));

    // AC-62: the kebab carries Cancel disabled, with its reason shown outside it.
    await user.click(screen.getByRole('button', { name: 'More actions for Nov 29, 2026' }));
    const cancel = screen.getByRole('menuitem', { name: 'Cancel' });
    expect(cancel).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getAllByText('Publish the event before cancelling a date').length,
    ).toBeGreaterThan(0);
  });

  it('offers no write verb and says the event is read-only when archived', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'archived' });
    renderDetail();

    expect(await screen.findByText('This event is archived')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Cancel / })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add schedule version' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add exception' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Remove exception/ })).toBeNull();
  });

  it('cancels an occurrence from its row, refusing a blank reason first', async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });

    await openRowAction(user, 'Nov 29, 2026', 'Cancel');
    const dialog = screen.getByRole('dialog', { name: 'Cancel this date' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel date' }));

    // AC-64: the local check sends nothing, so `reason_required` is never reached.
    expect(
      await within(dialog).findByText('Enter a reason for cancelling this date.'),
    ).toBeVisible();
    expect(cancelOccurrenceMock).not.toHaveBeenCalled();

    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), '  Public holiday  ');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel date' }));

    await waitFor(() => expect(cancelOccurrenceMock).toHaveBeenCalledTimes(1));
    const [, token, eventId, date, input] = cancelOccurrenceMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(date).toBe('2026-11-29');
    expect(input).toEqual({ note: 'Public holiday' });
  });

  it('swaps the cancel dialog to a success state that hands off to the compose door', async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });

    await openRowAction(user, 'Nov 29, 2026', 'Cancel');
    const dialog = screen.getByRole('dialog', { name: 'Cancel this date' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Public holiday');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel date' }));

    // AC-62: the form is replaced by the confirmation, which shows the
    // register's note and offers the notice handoff while a plan is in force.
    const success = await screen.findByRole('dialog', { name: 'Date cancelled' });
    expect(within(success).getByText(/Members were not told/)).toBeVisible();
    expect(within(success).getByText('Reason: Public holiday')).toBeVisible();
    expect(within(success).getByText(/not used in the notice/)).toBeVisible();

    await user.click(within(success).getByRole('button', { name: 'Send a change notice' }));
    await waitFor(() => {
      expect(screen.getByTestId('plan-location')).toHaveTextContent(
        '/events/evt-1/notifications?compose=2026-11-29',
      );
    });
  });

  it('says no plan is in force in the cancel success state and offers only Close', async () => {
    notificationState.plan = notRevised('waiting', 'template_ready_to_open');
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });

    await openRowAction(user, 'Nov 29, 2026', 'Cancel');
    const dialog = screen.getByRole('dialog', { name: 'Cancel this date' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Public holiday');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel date' }));

    const success = await screen.findByRole('dialog', { name: 'Date cancelled' });
    expect(
      within(success).getByText(/No plan is in force for this event, so there is no change notice/),
    ).toBeVisible();
    expect(within(success).queryByRole('button', { name: 'Send a change notice' })).toBeNull();
    expect(within(success).getByRole('button', { name: 'Close' })).toBeVisible();
  });

  it('keeps the cancellation reason and shows a 409 event_draft in the dialog', async () => {
    cancelOccurrenceMock.mockRejectedValueOnce(
      new ApiError(409, 'A draft event cannot be cancelled', { code: 'event_draft' }),
    );
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });

    await openRowAction(user, 'Nov 29, 2026', 'Cancel');
    const dialog = screen.getByRole('dialog', { name: 'Cancel this date' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Public holiday');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel date' }));

    expect(await within(dialog).findByText('The event is still a draft')).toBeVisible();
    expect(within(dialog).getByRole('textbox', { name: 'Reason' })).toHaveValue('Public holiday');
  });

  it('shows a refused publish as a page banner, carrying status alone', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    updateEventParentMock.mockRejectedValueOnce(
      new ApiError(409, 'The status move was refused', { code: 'status' }),
    );
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));

    expect(
      (await screen.findAllByText('The API refused this status change')).length,
    ).toBeGreaterThan(0);
    // The immediate attempt carries only the status: no pick and no typed
    // acknowledgement until a refusal asks for one (FR-98, AC-56).
    expect(updateEventParentMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      'evt-1',
      {
        status: 'active',
      },
    );
  });

  it('archives from the menu after a confirmation and shows a refusal on the page', async () => {
    archiveEventParentMock.mockRejectedValueOnce(
      new ApiError(409, 'The event is already archived', { code: 'status' }),
    );
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('heading', { level: 1, name: 'Strategic Conference' });

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Archive' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Archive event' }));

    expect(await screen.findByText('The API refused this status change')).toBeVisible();
    expect(archiveEventParentMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      'evt-1',
    );
  });

  it('opens the pick on 422 template_ambiguous with no default, and retries with the pick', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    notificationState.plan = ambiguousPlan();
    updateEventParentMock.mockRejectedValueOnce(
      new ApiError(422, 'Several templates match this event; name one with templateId', {
        code: 'template_ambiguous',
      }),
    );
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Several templates match this event',
    });

    // Q4/AC-56: no default selection, so the primary stays unavailable until a pick.
    expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeDisabled();
    // The hint names the match refusals the pick resolves.
    expect(within(dialog).getByText(/no_matching_template/)).toBeVisible();

    const dropdown = await within(dialog).findByRole('combobox', { name: 'Template' });
    await user.click(dropdown);
    await user.click(await screen.findByRole('option', { name: /Evening welcome/ }));
    expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeEnabled();
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(updateEventParentMock).toHaveBeenCalledTimes(2));
    expect(updateEventParentMock).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      'evt-1',
      { status: 'active', templateId: 'template-2' },
    );
  });

  it('opens the typed check on 422 acknowledgement_required and retries with the note', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    const sentence =
      'This act reaches 128 SMS messages, above the 100 the church confirms; carry an acknowledgement';
    updateEventParentMock.mockRejectedValueOnce(
      new ApiError(422, sentence, { code: 'acknowledgement_required' }),
    );
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));
    const dialog = await screen.findByRole('dialog', { name: 'Type the count to confirm' });

    // The refusal's own sentence (reach and threshold), and the number framed as
    // an arbitrary token to type back (AC-56).
    expect(within(dialog).getByText(sentence)).toBeVisible();
    expect(within(dialog).getByText(/arbitrary check/)).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeDisabled();

    await user.type(within(dialog).getByRole('textbox', { name: 'Type 128 to confirm' }), '128');
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(updateEventParentMock).toHaveBeenCalledTimes(2));
    expect(updateEventParentMock).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      'evt-1',
      { status: 'active', acknowledgement: { note: '128' } },
    );
  });

  it('carries the pick and the typed note together when the refusals answer in sequence', async () => {
    // P1: the server resolves the template before the acknowledgement check, so
    // one event can refuse twice. Each retry must send every carrier accumulated
    // so far, or picking then acknowledging would loop forever.
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    notificationState.plan = ambiguousPlan();
    const sentence =
      'This act reaches 128 SMS messages, above the 100 the church confirms; carry an acknowledgement';
    updateEventParentMock
      .mockRejectedValueOnce(
        new ApiError(422, 'Several templates match this event; name one with templateId', {
          code: 'template_ambiguous',
        }),
      )
      .mockRejectedValueOnce(new ApiError(422, sentence, { code: 'acknowledgement_required' }))
      .mockResolvedValueOnce({
        ...PARENT,
        status: 'active',
        openedPlan: {
          templateId: 'template-2',
          templateName: 'Evening welcome',
          templateRevision: 3,
          revision: 1,
          instanceCount: 3,
          smsReach: 96,
        },
      });
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));

    const pick = await screen.findByRole(
      'dialog',
      { name: 'Several templates match this event' },
      { timeout: 5000 },
    );
    await user.click(
      await within(pick).findByRole('combobox', { name: 'Template' }, { timeout: 5000 }),
    );
    await user.click(
      await screen.findByRole('option', { name: /Evening welcome/ }, { timeout: 5000 }),
    );
    const pickPublish = within(pick).getByRole('button', { name: 'Publish' });
    await waitFor(() => expect(pickPublish).toBeEnabled(), { timeout: 5000 });
    await user.click(pickPublish);

    // The pick's retry answers `acknowledgement_required`: the typed check opens.
    const ack = await screen.findByRole(
      'dialog',
      { name: 'Type the count to confirm' },
      { timeout: 5000 },
    );
    await user.type(within(ack).getByRole('textbox', { name: 'Type 128 to confirm' }), '128');
    await user.click(within(ack).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(updateEventParentMock).toHaveBeenCalledTimes(3));
    // The immediate attempt carries status alone, the pick retry adds the pick,
    // and the acknowledgement retry keeps the pick while adding the note.
    expect(updateEventParentMock.mock.calls[0]?.[3]).toEqual({ status: 'active' });
    expect(updateEventParentMock.mock.calls[1]?.[3]).toEqual({
      status: 'active',
      templateId: 'template-2',
    });
    expect(updateEventParentMock.mock.calls[2]?.[3]).toEqual({
      status: 'active',
      templateId: 'template-2',
      acknowledgement: { note: '128' },
    });
    // A combined retry settles: the banner claims the plan the pick froze.
    expect(await screen.findByText('Plan opened', {}, { timeout: 5000 })).toBeVisible();
    expect(screen.getByText(/Evening welcome · r3 · plan revision r1/)).toBeVisible();
  });

  it('offers Retry when the held read fails, and refetches on the click', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    const user = userEvent.setup();
    renderDetail();
    // Settle the card's own read before the post-publish read is made to fail.
    const card = await screen.findByTestId('plan-status-card');
    await within(card).findByText('In force');

    notificationState.failPlan = true;
    const readsBefore = getNotificationPlanMock.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    // Both the card and the banner can say it; the door's own words are the banner's.
    const banner = await screen.findByTestId('publish-outcome');
    expect(await within(banner).findByText(/The plan could not be read/)).toBeVisible();
    const retry = within(banner).getByRole('button', { name: 'Retry' });

    notificationState.failPlan = false;
    notificationState.plan = notRevised('held', 'cadence_too_coarse');
    await user.click(retry);

    expect(
      await screen.findByText(/Held — the cadence is too coarse for a starts slot/),
    ).toBeVisible();
    await waitFor(() =>
      expect(getNotificationPlanMock.mock.calls.length).toBeGreaterThan(readsBefore),
    );
  });

  it('warns of a held publish with the coverage reason and claims no plan', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    updateEventParentMock.mockResolvedValueOnce({
      ...PARENT,
      status: 'active',
      openedPlan: null,
    });
    const user = userEvent.setup();
    renderDetail();
    await screen.findAllByText('Draft', { exact: true });

    // The read after the publish is the one that names the hold.
    notificationState.plan = notRevised('held', 'cadence_too_coarse');
    const readsBefore = getNotificationPlanMock.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('The event is active, but no plan opened')).toBeVisible();
    expect(
      await screen.findByText(/Held — the cadence is too coarse for a starts slot/),
    ).toBeVisible();
    expect(screen.getByText(/nothing is in force and nothing was sent/)).toBeVisible();
    await waitFor(() =>
      expect(getNotificationPlanMock.mock.calls.length).toBeGreaterThan(readsBefore),
    );
    // The banner claims no plan, and no opened banner is drawn.
    expect(screen.queryByText('Plan opened')).toBeNull();
  });

  it('banners the opened plan facts with a link to the plan page', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    updateEventParentMock.mockResolvedValueOnce({
      ...PARENT,
      status: 'active',
      openedPlan: OPENED_PLAN,
    });
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Plan opened')).toBeVisible();
    expect(
      screen.getByText(
        /Sunday announcement · r8 · plan revision r1 · 7 instances · 128 SMS messages/,
      ),
    ).toBeVisible();
    const banner = screen.getByTestId('publish-outcome');
    expect(within(banner).getByRole('link', { name: 'Open plan' })).toBeVisible();
  });

  it('banners a handed-over opened plan on arrival', async () => {
    renderDetail(undefined, { openedPlan: OPENED_PLAN });

    expect(await screen.findByText('Plan opened')).toBeVisible();
    expect(
      screen.getByText(
        /Sunday announcement · r8 · plan revision r1 · 7 instances · 128 SMS messages/,
      ),
    ).toBeVisible();
  });

  it.each([
    [
      'no_matching_template',
      'No matching template',
      /author a ready template whose Applies to selects it/,
    ],
    ['template_not_ready', 'No template is ready', /no published revision/],
    ['template_archived', 'The matching template is archived', /replace the archived template/],
    [
      'event_has_no_future_occurrence',
      'No future occurrence to notify',
      /add a future date to its schedule or recurrence/,
    ],
  ])('titles the %s refusal on this surface', async (code, title, sentence) => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    updateEventParentMock.mockRejectedValueOnce(new ApiError(422, 'The API sentence', { code }));
    const user = userEvent.setup();
    renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Publish' }));

    expect(await screen.findByText(title)).toBeVisible();
    expect(screen.getByText(sentence)).toBeVisible();
    // Only the template codes repair on another surface (drawing 32).
    const elsewhere = code !== 'event_has_no_future_occurrence';
    expect(screen.queryByRole('link', { name: 'Open templates' }) !== null).toBe(elsewhere);
  });

  it('appends a schedule version built from the cadence, never a typed RRULE', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openTab('Recurrence');
    await user.click(await screen.findByRole('button', { name: 'Add schedule version' }));

    const dialog = screen.getByRole('dialog', { name: 'Add schedule version' });
    // AC-63: no raw RRULE control exists on the surface.
    expect(within(dialog).queryByRole('textbox', { name: /Recurrence rule/ })).toBeNull();

    fireEvent.change(within(dialog).getByLabelText(/^Effective from/), {
      target: { value: '2026-06-07' },
    });
    await user.click(within(dialog).getByRole('combobox', { name: 'Repeats' }));
    await user.click(await screen.findByRole('option', { name: 'Fortnightly' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add version' }));

    await waitFor(() => expect(addScheduleVersionMock).toHaveBeenCalledTimes(1));
    const [, token, eventId, input] = addScheduleVersionMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(input).toEqual({
      effectiveFrom: '2026-06-07',
      rrule: 'FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=SU',
      endsOn: null,
    });
  });

  it('keeps the dialog values and shows a 409 recurrence against the schedule dialog', async () => {
    addScheduleVersionMock.mockRejectedValueOnce(
      new ApiError(409, 'This event records its dates by hand', { code: 'recurrence' }),
    );
    const user = userEvent.setup();
    renderDetail();
    await openTab('Recurrence');
    await user.click(await screen.findByRole('button', { name: 'Add schedule version' }));

    const dialog = screen.getByRole('dialog', { name: 'Add schedule version' });
    fireEvent.change(within(dialog).getByLabelText(/^Effective from/), {
      target: { value: '2026-06-07' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Add version' }));

    expect(await within(dialog).findByText('This event has no recurrence to change')).toBeVisible();
    expect(within(dialog).getByLabelText(/^Effective from/)).toHaveValue('2026-06-07');
  });

  it('shows a 422 on the schedule dialog as a banner and keeps the values', async () => {
    addScheduleVersionMock.mockRejectedValueOnce(
      new ApiError(422, 'endsOn must not be before effectiveFrom'),
    );
    const user = userEvent.setup();
    renderDetail();
    await openTab('Recurrence');
    await user.click(await screen.findByRole('button', { name: 'Add schedule version' }));

    const dialog = screen.getByRole('dialog', { name: 'Add schedule version' });
    fireEvent.change(within(dialog).getByLabelText(/^Effective from/), {
      target: { value: '2026-06-07' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Add version' }));

    expect(await within(dialog).findByText('The schedule version was not added')).toBeVisible();
    expect(within(dialog).getByText('endsOn must not be before effectiveFrom')).toBeVisible();
    expect(within(dialog).getByLabelText(/^Effective from/)).toHaveValue('2026-06-07');
  });

  it('adds an extra date and offers no cancelled kind', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openTab('Recurrence');
    await user.click(await screen.findByRole('button', { name: 'Add exception' }));

    const dialog = screen.getByRole('dialog', { name: 'Add exception' });
    // FR-42e: a cancelled exception is not authored from the UI.
    expect(within(dialog).queryByRole('combobox', { name: /Kind/ })).toBeNull();

    fireEvent.change(within(dialog).getByLabelText(/^Date/), {
      target: { value: '2026-11-29' },
    });
    await user.type(within(dialog).getByLabelText('Note (optional)'), 'Harvest thanksgiving');
    await user.click(within(dialog).getByRole('button', { name: 'Add extra date' }));

    await waitFor(() => expect(addExceptionMock).toHaveBeenCalledTimes(1));
    const [, token, eventId, input] = addExceptionMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(input).toEqual({
      date: '2026-11-29',
      kind: 'extra',
      note: 'Harvest thanksgiving',
    });
  });

  it('renders a stored schedule inside the vocabulary as its own label', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      recurrence: {
        schedules: [
          {
            effectiveFrom: '2026-10-13',
            rrule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU',
            endsOn: null,
          },
        ],
        exceptions: [],
      },
    });
    renderDetail();
    await openTab('Recurrence');

    const versions = await screen.findByRole('table', { name: 'Recurrence' });
    expect(within(versions).getByText('Fortnightly', { exact: true })).toBeVisible();
  });

  it('renders a schedule outside the vocabulary read-only from the stored string', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      recurrence: {
        schedules: [{ effectiveFrom: '2026-10-13', rrule: 'FREQ=YEARLY', endsOn: null }],
        exceptions: [],
      },
    });
    renderDetail();
    await openTab('Recurrence');

    const versions = await screen.findByRole('table', { name: 'Recurrence' });
    expect(within(versions).getByText('FREQ=YEARLY')).toBeVisible();
    expect(within(versions).getByText(/cannot be edited here/)).toBeVisible();
  });

  it('removes one exception directive after a confirmation', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openTab('Recurrence');

    await user.click(
      await screen.findByRole('button', { name: 'Remove exception on Oct 14, 2026' }),
    );
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Remove exception' }));

    await waitFor(() => expect(removeExceptionMock).toHaveBeenCalledTimes(1));
    const [, token, eventId, date] = removeExceptionMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(date).toBe('2026-10-14');
  });

  it('orders one grid by date, resolves the exception’s rule version and pills its kind', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      recurrence: {
        schedules: [
          { effectiveFrom: '2025-01-05', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null },
          { effectiveFrom: '2026-12-06', rrule: 'FREQ=MONTHLY;BYMONTHDAY=6', endsOn: null },
        ],
        exceptions: [{ date: '2026-12-27', kind: 'cancelled', note: 'Christmas break' }],
      },
    });
    renderDetail();
    await openTab('Recurrence');

    const grid = await screen.findByRole('table', { name: 'Recurrence' });
    expect(within(grid).getByRole('columnheader', { name: 'Date' })).toBeVisible();
    expect(within(grid).getByRole('columnheader', { name: 'Rule' })).toBeVisible();
    expect(within(grid).getByRole('columnheader', { name: 'Ends on' })).toBeVisible();
    expect(within(grid).getByRole('columnheader', { name: 'Kind' })).toBeVisible();

    const body = within(grid).getAllByRole('row').slice(1);
    expect(body).toHaveLength(3);
    // The one grid can assert the order the split tables could not: the 6 Dec
    // schedule row precedes the 27 Dec exception row.
    expect(within(body[1]!).getByText('Dec 6, 2026')).toBeVisible();
    const exceptionRow = body[2]!;
    expect(within(exceptionRow).getByText('Dec 27, 2026')).toBeVisible();

    // The rule in force on 27 Dec is the newest version on or before it.
    expect(within(exceptionRow).getByText('Monthly on the day')).toBeVisible();
    expect(within(exceptionRow).queryByText('Weekly on Sunday')).toBeNull();
    expect(within(exceptionRow).getByText('Cancelled')).toBeVisible();
    expect(within(exceptionRow).getByText('—')).toBeVisible();
    expect(within(exceptionRow).getByText('Christmas break')).toBeVisible();
  });

  it('says No reason recorded for a cancelled exception with no note, and a dash for an extra', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      recurrence: {
        schedules: [{ effectiveFrom: '2026-10-13', rrule: 'FREQ=DAILY', endsOn: '2026-10-15' }],
        exceptions: [
          { date: '2026-10-14', kind: 'cancelled', note: null },
          { date: '2026-10-20', kind: 'extra', note: null },
        ],
      },
    });
    renderDetail();
    await openTab('Recurrence');

    const grid = await screen.findByRole('table', { name: 'Recurrence' });
    expect(within(grid).getByText('No reason recorded')).toBeVisible();
    // FR-4a requires a reason only for `cancelled`; an extra with no note prints a dash.
    const extraRow = within(grid)
      .getAllByRole('row')
      .find((row) => within(row).queryByText('Oct 20, 2026') !== null)!;
    expect(within(extraRow).queryByText('No reason recorded')).toBeNull();
    expect(within(extraRow).getAllByText('—')).toHaveLength(2);
  });

  it('keeps Remove in the exception row', async () => {
    renderDetail();
    await openTab('Recurrence');

    const grid = await screen.findByRole('table', { name: 'Recurrence' });
    expect(
      within(grid).getByRole('button', { name: 'Remove exception on Oct 14, 2026' }),
    ).toBeVisible();
  });

  it('drops Remove from the exception row on an archived event', async () => {
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'archived' });
    renderDetail();
    await openTab('Recurrence');

    const grid = await screen.findByRole('table', { name: 'Recurrence' });
    expect(within(grid).queryByRole('button', { name: /Remove exception/ })).toBeNull();
    expect(within(grid).getByText('Cancelled')).toBeVisible();
  });

  it('renders the attachments as a semantic list with no money, terms dialog or table', async () => {
    const sunday: EventOfferingItem = {
      ...offering('Sunday offering'),
      terms: { ...offering('Sunday offering').terms, kind: 'tithe', version: 2 },
    };
    const building: EventOfferingItem = {
      ...offering('Building fund'),
      terms: { ...offering('Building fund').terms, kind: 'building' },
    };
    getEventParentMock.mockResolvedValue({ ...PARENT, offerings: [sunday, building] });
    renderDetail();
    await openTab('Offerings');

    const panel = await screen.findByRole('region', { name: 'Active offerings' });
    const list = within(panel).getByRole('list', { name: 'Attached offerings' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('Sunday offering')).toBeVisible();
    expect(within(rows[0]!).getByText('Tithe')).toBeVisible();
    expect(within(rows[0]!).getByText('GHS')).toBeVisible();
    expect(within(rows[0]!).getByText('2')).toBeVisible();
    // The Kind cell is the vocabulary's label, never the terms' own name.
    expect(within(rows[1]!).getByText('Building')).toBeVisible();
    expect(within(rows[1]!).getByText('Building fund')).toBeVisible();
    expect(within(panel).queryByRole('table')).toBeNull();
    expect(within(panel).queryByText(/GHS\s*\d/)).toBeNull();
    expect(
      within(panel).getByRole('button', { name: 'View terms for Sunday offering' }),
    ).toBeVisible();
  });

  it('lists an expired attachment and badges it', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Building fund', { expired: true })],
    });
    renderDetail();
    await openTab('Offerings');

    const panel = await screen.findByRole('region', { name: 'Active offerings' });
    const row = within(panel).getByRole('listitem');
    expect(within(row).getByText('Building fund')).toBeVisible();
    expect(within(row).getByText('Expired')).toBeVisible();
  });

  it('excludes attached definitions and disables a definition whose terms ended', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([
      definition('offering-sunday-offering', 'Sunday offering'),
      definition('offering-tithe', 'Tithe', {
        terms: { ...offering('Tithe').terms, availableUntil: '2000-01-01' },
      }),
    ]);
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering')],
    });
    renderDetail();
    await openTab('Offerings');

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Attach offering' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Offering' }));

    const options = await screen.findAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent(/^Tithe · Other · GHS · v1 · Terms ended Jan 1, 2000$/);
    expect(options[0]).toHaveAttribute('aria-disabled', 'true');
  });

  it('writes the picker’s no-definitions empty state', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openTab('Offerings');

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    expect(await screen.findByText('No offering definitions exist yet.')).toBeVisible();
  });

  it('writes the picker’s every-offering-attached empty state', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([
      definition('offering-sunday-offering', 'Sunday offering'),
    ]);
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering')],
    });
    renderDetail();
    await openTab('Offerings');

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    expect(
      await screen.findByText('Every active offering is already attached to this event.'),
    ).toBeVisible();
  });

  it('closes the picker and messages the panel when the server says already attached', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([definition('offering-attached', 'Missions')]);
    attachOfferingMock.mockRejectedValueOnce(
      new ApiError(409, 'The offering is already attached', {
        code: 'offering_already_attached',
      }),
    );
    renderDetail();
    await openTab('Offerings');
    const before = getEventParentMock.mock.calls.length;

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Attach offering' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Offering' }));
    await user.click(await screen.findByRole('option', { name: /Missions/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Attach offering' }));

    expect(await screen.findByText('This offering is already attached')).toBeVisible();
    expect(await screen.findByText('The offering is already attached')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(getEventParentMock.mock.calls.length).toBeGreaterThan(before));
  });

  it('keeps the picker open and refetches the catalogue on a stale definition', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([definition('offering-stale', 'Missions')]);
    attachOfferingMock.mockRejectedValueOnce(new ApiError(422, 'The offering has ended'));
    renderDetail();
    await openTab('Offerings');

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Attach offering' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Offering' }));
    await user.click(await screen.findByRole('option', { name: /Missions/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Attach offering' }));

    expect(await within(dialog).findByText('The offering has ended')).toBeVisible();
    await waitFor(() => expect(listOfferingsMock).toHaveBeenCalledTimes(2));
  });

  it('confirms a detach and refreshes the event read on 204', async () => {
    const user = userEvent.setup();
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering')],
    });
    renderDetail();
    await openTab('Offerings');
    const before = getEventParentMock.mock.calls.length;

    await user.click(await screen.findByRole('button', { name: 'Detach Sunday offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Detach Sunday offering?' });
    expect(
      within(dialog).getByText(/Gifts and counts already recorded stay in the register/),
    ).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Detach' }));

    await waitFor(() => expect(detachOfferingMock).toHaveBeenCalledTimes(1));
    const [, token, eventId, offeringId] = detachOfferingMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(offeringId).toBe('offering-sunday-offering');
    await waitFor(() => expect(getEventParentMock.mock.calls.length).toBeGreaterThan(before));
  });

  it('closes the picker and messages the panel with the server reason on 409 event_not_active', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([definition('offering-attached', 'Missions')]);
    attachOfferingMock.mockRejectedValueOnce(
      new ApiError(409, 'The event has ended', { code: 'event_not_active' }),
    );
    renderDetail();
    await openTab('Offerings');
    const before = getEventParentMock.mock.calls.length;

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Attach offering' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Offering' }));
    await user.click(await screen.findByRole('option', { name: /Missions/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Attach offering' }));

    const panel = await screen.findByRole('region', { name: 'Active offerings' });
    expect(await within(panel).findByText('The event does not accept offerings')).toBeVisible();
    expect(within(panel).getByText('The event has ended')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(getEventParentMock.mock.calls.length).toBeGreaterThan(before));
  });

  it('attaches on 201: the picker closes and the event read refreshes', async () => {
    const user = userEvent.setup();
    listOfferingsMock.mockResolvedValue([definition('offering-attached', 'Missions')]);
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering')],
    });
    renderDetail();
    await openTab('Offerings');
    const before = getEventParentMock.mock.calls.length;

    await user.click(await screen.findByRole('button', { name: 'Attach offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Attach offering' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Offering' }));
    await user.click(await screen.findByRole('option', { name: /Missions/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Attach offering' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [, token, eventId, offeringId] = attachOfferingMock.mock.calls[0] ?? [];
    expect(token).toBe('dom-lane-session');
    expect(eventId).toBe('evt-1');
    expect(offeringId).toBe('offering-attached');
    await waitFor(() => expect(getEventParentMock.mock.calls.length).toBeGreaterThan(before));
  });

  it('closes a stale detach on 404, refreshes the event read and messages the panel', async () => {
    const user = userEvent.setup();
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering')],
    });
    detachOfferingMock.mockRejectedValueOnce(new ApiError(404, 'No active attachment'));
    renderDetail();
    await openTab('Offerings');
    const before = getEventParentMock.mock.calls.length;

    await user.click(await screen.findByRole('button', { name: 'Detach Sunday offering' }));
    const dialog = screen.getByRole('dialog', { name: 'Detach Sunday offering?' });
    await user.click(within(dialog).getByRole('button', { name: 'Detach' }));

    const panel = await screen.findByRole('region', { name: 'Active offerings' });
    expect(await within(panel).findByText('The offering was not detached')).toBeVisible();
    expect(within(panel).getByText('No active attachment')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(getEventParentMock.mock.calls.length).toBeGreaterThan(before));
  });

  it('shows no list and no attach verb on an archived event, and still counts the names', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      status: 'archived',
      offerings: [offering('Sunday offering'), offering('Building fund')],
    });
    renderDetail();

    expect(await screen.findByTestId('event-offerings')).toHaveTextContent(
      '2 (Sunday offering · Building fund)',
    );
    expect(screen.queryByRole('region', { name: 'Active offerings' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Attached offerings' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Attach offering' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Detach / })).toBeNull();
  });

  it('labels each list value for a screen reader while the column head stays visual', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      offerings: [offering('Sunday offering', { availableUntil: '2026-12-31' })],
    });
    renderDetail();
    await openTab('Offerings');

    const panel = await screen.findByRole('region', { name: 'Active offerings' });
    const row = within(panel).getByRole('listitem');
    expect(within(row).getByText('Offering:')).toBeInTheDocument();
    expect(within(row).getByText('Kind:')).toBeInTheDocument();
    expect(within(row).getByText('Currency:')).toBeInTheDocument();
    expect(within(row).getByText('Available until:')).toBeInTheDocument();
    expect(within(row).getByText('Terms:')).toBeInTheDocument();
    // The head stays decorative: the values carry their own labels.
    expect(within(panel).queryByRole('columnheader')).toBeNull();
  });
});

/**
 * The period's provenance line and the stored-rule preview (spec: named periods -
 * "the detail shows one line"; UI FR-42b/FR-42e, AC-63a). The four shapes are the
 * spec's own; the ambiguous one - a monthly period with no day - is settled by the
 * read's `dates`, never by the period's name.
 */
describe('EventDetailPage period block', () => {
  const COMMUNION_DEFINITION =
    "The month's first week, Monday to Sunday, closing on the first Sunday - the day the service is held.";

  const HOME_CELLS_DEFINITION =
    'The Monday of week 1 of the cycle month - the Monday of Communion Week.';

  const ONE_OFF: EventParentDetailItem = {
    ...PARENT,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: '2026-12',
      frequency: null,
      days: [],
      dates: 'week',
      definition: COMMUNION_DEFINITION,
    },
    recurrence: null,
    startDate: '2026-11-29',
    endDate: '2026-12-05',
  };

  const MONTHLY_WITH_DAY: EventParentDetailItem = {
    ...PARENT,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: null,
      frequency: 'monthly',
      days: ['SUN'],
      // A named day stores one date per cycle, so this event's own dates are a
      // month apart and the read reports `date` (owner, 2026-11-27); the line uses
      // the day, never the span.
      dates: 'date',
      definition: COMMUNION_DEFINITION,
    },
    recurrence: null,
  };

  /** A period event whose dates have not started: the Dates/Roster pair (FR-6e). */
  const PERIOD_TILES: EventParentDetailItem = {
    ...MONTHLY_WITH_DAY,
    audienceIds: ['aud-choir'],
    audiences: [
      { id: 'aud-choir', name: 'Choir', system: true, summary: 'Choir - all of ministry CHR' },
    ],
    audienceId: 'aud-choir',
    audience: {
      id: 'aud-choir',
      name: 'Choir',
      system: true,
      summary: 'Choir - all of ministry CHR',
    },
    startDate: '2026-12-06',
    endDate: '2027-02-07',
    summary: {
      ...PARENT.summary,
      nextOccurrence: null,
      attendance: {
        memberSessions: { held: 0, expected: 0, present: 0, rate: null },
        lastHeld: null,
        headcountSessions: { held: 0 },
        cancelled: 0,
        upcoming: 3,
      },
    },
    occurrences: [
      {
        ...PARENT.occurrences[0]!,
        id: 'p-1',
        date: '2026-12-06',
        status: 'scheduled',
        expected: 12,
        present: 0,
        importedRows: 0,
        capture: null,
        note: null,
        source: 'none',
      },
      {
        ...PARENT.occurrences[0]!,
        id: 'p-2',
        date: '2027-01-03',
        status: 'scheduled',
        expected: 12,
        present: 0,
        importedRows: 0,
        capture: null,
        note: null,
        source: 'none',
      },
      {
        ...PARENT.occurrences[0]!,
        id: 'p-3',
        date: '2027-02-07',
        status: 'scheduled',
        expected: 12,
        present: 0,
        importedRows: 0,
        capture: null,
        note: null,
        source: 'none',
      },
    ],
  };

  const MONTHLY_WHOLE_WEEK: EventParentDetailItem = {
    ...PARENT,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: null,
      frequency: 'monthly',
      days: [],
      dates: 'week',
      definition: COMMUNION_DEFINITION,
    },
    recurrence: null,
  };

  const MONTHLY_SINGLE_DATE: EventParentDetailItem = {
    ...PARENT,
    period: {
      id: 'home-cells',
      name: 'Home Cells',
      cycle: null,
      frequency: 'monthly',
      days: [],
      dates: 'date',
      definition: HOME_CELLS_DEFINITION,
    },
    recurrence: null,
  };

  /** The shape the closed id set makes unreachable: no `dates`, no prose. */
  const UNKNOWN_SHAPE: EventParentDetailItem = {
    ...PARENT,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: null,
      frequency: 'monthly',
      days: [],
      dates: null,
      definition: '',
    },
    recurrence: null,
  };

  /** Opens the period glyph's tooltip and returns it once it is on screen. */
  async function periodTooltip(): Promise<HTMLElement> {
    const user = userEvent.setup();
    await user.hover(screen.getByLabelText('What the named period means'));
    const tooltip = await screen.findByRole('tooltip');
    await waitFor(() => expect(tooltip).toBeVisible());
    return tooltip;
  }

  it('prints the period name only, and its held range in the tooltip, for a one-off', async () => {
    getEventParentMock.mockResolvedValue(ONE_OFF);
    renderDetail();
    await openTab('Recurrence');

    // v16: the block prints the name; the grammar is the glyph's tooltip.
    expect(await screen.findByTestId('event-period-provenance')).toHaveTextContent(
      /^Communion Week$/,
    );
    expect(await periodTooltip()).toHaveTextContent('Communion Week · Nov 29, 2026 – Dec 5, 2026');
    // The read carries the definition, so a one-off prints it too - and the page
    // never fetches the catalogue (owner, 2026-11-27).
    expect(await screen.findByTestId('event-period-definition')).toHaveTextContent(
      COMMUNION_DEFINITION,
    );
    expect(listPeriodsMock).not.toHaveBeenCalled();
  });

  it('prints the read’s definition beneath the name, the day in the tooltip', async () => {
    getEventParentMock.mockResolvedValue(MONTHLY_WITH_DAY);
    renderDetail();
    await openTab('Recurrence');

    expect(await screen.findByTestId('event-period-provenance')).toHaveTextContent(
      /^Communion Week$/,
    );
    expect(await screen.findByTestId('event-period-definition')).toHaveTextContent(
      COMMUNION_DEFINITION,
    );
    expect(await periodTooltip()).toHaveTextContent('Communion Week · Sundays · monthly');
    // One request serves the block: the detail read, never the catalogue.
    expect(listPeriodsMock).not.toHaveBeenCalled();
  });

  it('names the first date when the registers differ', async () => {
    // A member who joins mid-period is in the later dates' register and not the earlier ones,
    // so the fact states which date its figure belongs to (A-3).
    getEventParentMock.mockResolvedValue({
      ...PERIOD_TILES,
      occurrences: PERIOD_TILES.occurrences.map((row, index) => ({
        ...row,
        expected: 12 + index,
      })),
    });
    renderDetail();

    const facts = await screen.findByRole('region', { name: 'Event summary' });
    expect(within(facts).getByText('Choir, on Dec 6, 2026')).toBeVisible();
    expect(within(facts).queryByText('Choir, at every date')).toBeNull();
  });
  it('gives a period event the Dates and Roster facts, not Next occurrence and Occurrences', async () => {
    getEventParentMock.mockResolvedValue(PERIOD_TILES);
    renderDetail();

    const facts = await screen.findByRole('region', { name: 'Event summary' });
    // FR-6e (owner 2026-12-01): the period's first two facts are Dates and Roster.
    expect(within(facts).getByText('Dates', { exact: true })).toBeVisible();
    expect(within(facts).getByText('Roster', { exact: true })).toBeVisible();
    expect(within(facts).queryByText('Next occurrence')).toBeNull();
    expect(within(facts).queryByText('Occurrences', { exact: true })).toBeNull();

    // Dates counts the list the table renders; its caption is the event's stored range.
    expect(within(facts).getByText('3')).toBeVisible();
    expect(within(facts).getByText('Dec 6, 2026 – Feb 7, 2027')).toBeVisible();
    // The roster is the list's own figure for its first date, stated once with the audience.
    expect(within(facts).getByText('12')).toBeVisible();
    expect(within(facts).getByText('Choir, at every date')).toBeVisible();
    // Nothing has been held, so the period says so in its own words.
    expect(within(facts).getByText('No date has started')).toBeVisible();
    expect(within(facts).getByText('None attached')).toBeVisible();
  });

  it('says whole week in the tooltip when a monthly period names no day', async () => {
    getEventParentMock.mockResolvedValue(MONTHLY_WHOLE_WEEK);
    renderDetail();
    await openTab('Recurrence');

    expect(await screen.findByTestId('event-period-provenance')).toHaveTextContent(
      /^Communion Week$/,
    );
    expect(await periodTooltip()).toHaveTextContent('Communion Week · whole week · monthly');
  });

  it('names only the period and the frequency in the tooltip for a single-date period', async () => {
    getEventParentMock.mockResolvedValue(MONTHLY_SINGLE_DATE);
    renderDetail();
    await openTab('Recurrence');

    await waitFor(() =>
      expect(screen.getByTestId('event-period-definition')).toHaveTextContent(
        HOME_CELLS_DEFINITION,
      ),
    );
    const tooltip = await periodTooltip();
    expect(tooltip).toHaveTextContent('Home Cells · monthly');
    expect(tooltip).not.toHaveTextContent('whole week');
  });

  it('draws no period block when the event was not created from a period', async () => {
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });

    expect(screen.queryByTestId('event-period-provenance')).toBeNull();
    expect(screen.queryByLabelText('What the named period means')).toBeNull();
    expect(screen.queryByTestId('event-period-definition')).toBeNull();
  });

  it('keeps the block on a draft', async () => {
    getEventParentMock.mockResolvedValue({ ...MONTHLY_WITH_DAY, status: 'draft' });
    renderDetail();
    await openTab('Recurrence');
    expect(await screen.findByTestId('event-period-provenance')).toHaveTextContent(
      /^Communion Week$/,
    );
  });

  it('keeps the block on an archived event', async () => {
    getEventParentMock.mockResolvedValue({ ...MONTHLY_WITH_DAY, status: 'archived' });
    renderDetail();
    await openTab('Recurrence');
    expect(await screen.findByText('This event is archived')).toBeVisible();
    expect(screen.getByTestId('event-period-provenance')).toHaveTextContent(/^Communion Week$/);
  });

  it('keeps the explanation off the page, on the glyph, and puts the period rule in the Recurrence pane', async () => {
    getEventParentMock.mockResolvedValue(MONTHLY_WITH_DAY);
    renderDetail();
    await openTab('Recurrence');

    // Nothing prints the mechanics: they exist only inside the tooltip.
    expect(screen.queryByText(/rather than an rrule/, { ignore: '[role="tooltip"]' })).toBeNull();
    // The period event's Recurrence pane carries the rule, not a schedule grid.
    const recurrence = screen.getByRole('region', { name: 'Recurrence' });
    expect(within(recurrence).getByRole('table', { name: 'Period rule' })).toBeVisible();
    // The glyph is a named, focusable tab stop (reachable without a mouse).
    const glyph = screen.getByLabelText('What the named period means');
    expect(glyph).toHaveAttribute('tabindex', '0');
    expect(await periodTooltip()).toHaveTextContent(/stored on the event/);
  });

  it('makes no span claim and prints no definition when the read has no shape or prose', async () => {
    getEventParentMock.mockResolvedValue(UNKNOWN_SHAPE);
    renderDetail();
    await openTab('Recurrence');

    expect(await screen.findByTestId('event-period-provenance')).toHaveTextContent(
      /^Communion Week$/,
    );
    expect(screen.queryByTestId('event-period-definition')).toBeNull();
    const tooltip = await periodTooltip();
    expect(tooltip).toHaveTextContent('Communion Week · monthly');
    expect(tooltip).not.toHaveTextContent('whole week');
  });
});

/**
 * AC-52's notifications card. It is a page-local component of the detail
 * (`PlanStatusCard`), so its cases render the detail and scope to the card.
 */
describe('event detail notifications card (AC-52)', () => {
  it('names the plan, the frozen template, the next send and Covered', async () => {
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findByText('In force')).toBeVisible();
    expect(within(card).getByText('Covered')).toBeVisible();
    expect(within(card).getByText(/Sunday announcement · r7 frozen/)).toBeVisible();
    expect(within(card).getByText(/next send/)).toBeVisible();
    expect(within(card).getByRole('link', { name: 'Open plan' })).toHaveAttribute(
      'href',
      '/events/evt-1/notifications',
    );
  });

  it('names a live suppression on one read-only line', async () => {
    notificationState.suppressions = [
      {
        id: 'suppression-1',
        eventId: 'evt-1',
        axis: 'channel',
        kind: null,
        positionInKind: null,
        channel: 'sms',
        note: null,
        createdBy: 'officer.one',
        createdAt: '2026-11-18T14:00:00.000Z',
        revokedBy: null,
        revokedAt: null,
      },
    ];
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findByText('SMS off for this event')).toBeVisible();
  });

  it('reads Not notified yet, Waiting, with the ready-to-open caption', async () => {
    notificationState.plan = notRevised('waiting', 'template_ready_to_open');
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findByText('Not notified yet')).toBeVisible();
    expect(within(card).getByText('Waiting')).toBeVisible();
    expect(within(card).getByText('Matches «Sunday reminder» - ready to open')).toBeVisible();
  });

  it('reads the not-ready-yet caption when the matching head is a draft', async () => {
    notificationState.plan = notRevised('waiting', 'template_not_ready');
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(
      await within(card).findByText('Matches «Sunday reminder» - not ready yet'),
    ).toBeVisible();
    expect(within(card).getByText('Waiting')).toBeVisible();
  });

  it('reads Uncovered when no template matches the event', async () => {
    notificationState.plan = planWith({
      planId: null,
      status: 'not_revised',
      template: null,
      instances: [],
      revisions: [],
      matchingTemplates: [],
      coverage: 'uncovered',
      coverageReason: null,
    });
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findByText('Uncovered')).toBeVisible();
    expect(within(card).getByText('No template matches this event')).toBeVisible();
  });

  it('reads Held with its structural reason', async () => {
    notificationState.plan = notRevised('held', 'duplicate_slot_time');
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findByText('Held')).toBeVisible();
    expect(within(card).getByText('Held - a slot instant is computed twice')).toBeVisible();
  });

  it('names the event status as the reason on a draft event', async () => {
    notificationState.plan = notRevised('waiting', 'template_ready_to_open');
    getEventParentMock.mockResolvedValue({ ...PARENT, status: 'draft' });
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(
      await within(card).findByText(
        'The event is draft, so a revision cannot be made in force: publishing it opens the plan.',
      ),
    ).toBeVisible();
  });

  it('reads Cancelled and never a coverage word', async () => {
    notificationState.plan = planWith({
      status: 'cancelled',
      coverage: null,
      coverageReason: null,
      revisions: [
        {
          revision: 1,
          status: 'cancelled',
          templateId: 'template-1',
          templateRevision: 1,
          madeInForceAt: '2026-12-02T10:15:00.000Z',
          madeInForceBy: 'A. Mensah',
          cancelledAt: '2026-12-09T16:40:00.000Z',
          cancelledBy: 'A. Mensah',
          cancelReason: 'The service moved to the 23rd.',
          acknowledgement: null,
        },
      ],
    });
    renderDetail();
    const card = await screen.findByTestId('plan-status-card');
    expect(await within(card).findAllByText('Cancelled')).not.toHaveLength(0);
    expect(within(card).getByText(/The service moved to the 23rd\./)).toBeVisible();
    expect(within(card).queryByText('Covered')).not.toBeInTheDocument();
    expect(within(card).queryByText('Waiting')).not.toBeInTheDocument();
  });

  it('reads Plan unavailable when the suppressions read fails, never as no plan', async () => {
    notificationState.failSuppressions = true;
    renderDetail();
    await waitFor(() => {
      expect(screen.getByTestId('plan-status-card-state')).toHaveTextContent('Plan unavailable');
    });
    const card = screen.getByTestId('plan-status-card');
    expect(within(card).queryByText('Not notified yet')).not.toBeInTheDocument();
  });

  it('reads Plan unavailable when the plan read itself fails', async () => {
    notificationState.failPlan = true;
    renderDetail();
    await waitFor(() => {
      expect(screen.getByTestId('plan-status-card-state')).toHaveTextContent('Plan unavailable');
    });
    const header = screen.getByTestId('plan-status-card-state');
    // The header never claims "not revised": the register does not know.
    expect(header).not.toHaveTextContent('not revised');
    const card = screen.getByTestId('plan-status-card');
    expect(within(card).queryByText('Not notified yet')).not.toBeInTheDocument();
  });
});

describe('EventDetailPage non-attended and member-date facelift (rows 34/36)', () => {
  const ceremony = {
    ...PARENT.occurrences[0]!,
    id: 'occ-ceremony',
    date: '2026-12-26',
    status: 'scheduled' as const,
    venue: "St. Peter's, Tema",
    subject: 'Funeral and burial, Ama Mensah’s father',
    subjects: [],
    capture: null,
    present: 0,
    expected: 0,
    importedRows: 0,
  };

  it('suppresses capture, headcount, roster and imported rows on a manual non-attended event, and opens the Add occurrence dialog', async () => {
    const user = userEvent.setup();
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      name: 'Funeral',
      eventType: 'non_attended',
      occurrenceSource: 'manual',
      memberDateField: null,
      tracksMembers: false,
      recurrence: null,
      occurrences: [ceremony],
      endDate: null,
    });
    renderDetail();

    const table = await screen.findByRole('table', { name: 'Ceremonies' });
    expect(within(table).getByText("St. Peter's, Tema")).toBeVisible();
    expect(within(table).getByText('Funeral and burial, Ama Mensah’s father')).toBeVisible();
    expect(within(table).queryByText('Capture')).toBeNull();
    expect(within(table).queryByText('Headcount')).toBeNull();
    expect(within(table).queryByText('Present / Roster')).toBeNull();
    expect(within(table).queryByText('Imported rows')).toBeNull();
    expect(screen.getByText('Not tracked')).toBeVisible();
    expect(screen.queryByRole('columnheader', { name: 'Capture' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Add occurrence' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add occurrence' });
    expect(within(dialog).getByLabelText('Ceremony date')).toBeVisible();
    expect(within(dialog).getByLabelText('Venue')).toBeVisible();
    expect(within(dialog).getByLabelText('Subject')).toBeVisible();
    expect(within(dialog).getByLabelText('Linked member 1')).toBeVisible();
    expect(within(dialog).getByLabelText('Life-event date')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Add occurrence' })).toBeVisible();
  });

  it('shows member-date occurrences with the target member and hides Attach offering with the refusal explanation', async () => {
    getEventParentMock.mockResolvedValue({
      ...PARENT,
      name: 'Birthday blessing',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
      tracksMembers: false,
      recurrence: null,
      endDate: null,
      occurrences: [
        {
          ...ceremony,
          id: 'occ-member',
          memberId: 'member-1',
          memberNo: 'M-1006',
          memberName: 'Kwame Asante',
          venue: 'Main Auditorium',
          subject: 'Birthday blessing for Kwame',
        },
      ],
    });
    renderDetail();

    const table = await screen.findByRole('table', { name: 'Member occurrences' });
    expect(within(table).getByText('Kwame Asante')).toBeVisible();
    expect(within(table).getByText('M-1006')).toBeVisible();
    expect(within(table).getByText('Main Auditorium')).toBeVisible();
    expect(within(table).getByText('Birthday blessing for Kwame')).toBeVisible();
    expect(within(table).getByText('Targets this member alone')).toBeVisible();
    expect(screen.getAllByText('Member dates').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Attach offering' })).toBeNull();
    await openTab('Offerings');
    const panel = screen.getByRole('region', { name: 'Active offerings' });
    expect(
      within(panel).getByText(/Event-level offerings are refused on member-date events/),
    ).toBeVisible();
  });
});
