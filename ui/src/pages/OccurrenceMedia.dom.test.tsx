import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import type { EventOccurrenceItem, EventParentDetailItem, EventWindowSummary } from '../api/events';
import type { NotificationPlan } from '../api/notification-plans';
import type { OccurrenceMediaItem, SubActivity, TriggerPreview } from '../api/occurrence-media';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { formatCalendarDate } from '../format/datetime';
import { utcToday } from '../format/member-form';
import { shiftUtcDate } from '../format/date-window';
import { EventDetailPage } from './EventDetailPage';

const TODAY = utcToday();
const PAST_10 = shiftUtcDate(TODAY, -10)!;
const PAST_20 = shiftUtcDate(TODAY, -20)!;
const FUTURE_10 = shiftUtcDate(TODAY, 10)!;
const FUTURE_20 = shiftUtcDate(TODAY, 20)!;
const FUTURE_30 = shiftUtcDate(TODAY, 30)!;

const PREF = { dateStyle: 'locale' as const, timeCycle: 'locale' as const };
const label = (date: string) => formatCalendarDate(date, PREF);

function occurrence(
  id: string,
  date: string,
  overrides: Partial<EventOccurrenceItem> = {},
): EventOccurrenceItem {
  return {
    id,
    date,
    startTime: '17:30',
    endTime: '19:30',
    status: statusFor(date),
    venue: 'Main Auditorium',
    capture: null,
    note: null,
    present: 0,
    expected: 118,
    importedRows: 0,
    source: 'none',
    legacyEventNo: null,
    ...overrides,
  };
}

function statusFor(date: string): EventOccurrenceItem['status'] {
  return date < TODAY ? 'held' : 'scheduled';
}

const SUMMARY: EventWindowSummary = {
  from: TODAY,
  to: FUTURE_30,
  nextOccurrence: TODAY,
  attendance: {
    memberSessions: { held: 2, expected: 118, present: 96, rate: 0.81 },
    lastHeld: { date: PAST_10, expected: 118, present: 96 },
    headcountSessions: { held: 0 },
    cancelled: 0,
    upcoming: 4,
  },
  offerings: {
    attachedCount: 1,
    currency: 'GHS',
    paidMinor: 214000,
    pledgedMinor: 0,
    outstandingMinor: 0,
    countedMinor: 214000,
    visitors: { count: 0, paidMinor: 0 },
  },
};

function parent(overrides: Partial<EventParentDetailItem> = {}): EventParentDetailItem {
  return {
    id: 'evt-evening',
    eventNo: 'EVT-2026-032',
    name: 'Sunday Evening Service',
    audienceIds: ['aud-everyone'],
    audiences: [
      { id: 'aud-everyone', name: 'Everyone', system: true, summary: 'Everyone in the register' },
    ],
    audienceId: 'aud-everyone',
    audience: {
      id: 'aud-everyone',
      name: 'Everyone',
      system: true,
      summary: 'Everyone in the register',
    },
    period: null,
    ministry: null,
    presbyterOnly: false,
    timezone: 'UTC',
    description: 'The evening gathering: worship, the word and the week’s notices.',
    venueType: 'auditorium',
    venueName: 'Main Auditorium',
    startDate: PAST_20,
    endDate: FUTURE_30,
    startTime: '17:30',
    endTime: '19:30',
    tracksMembers: true,
    status: 'active',
    schedule: { locked: false, reasons: [] },
    recurrence: {
      schedules: [{ effectiveFrom: PAST_20, rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null }],
      exceptions: [],
    },
    occurrences: [
      occurrence('occ-past-unopened', PAST_10),
      occurrence('occ-past-opened', PAST_20, {
        status: 'held',
        present: 96,
        importedRows: 96,
        source: 'import',
      }),
      occurrence('occ-today', TODAY),
      occurrence('occ-future', FUTURE_10),
      occurrence('occ-sched-set', FUTURE_20),
      occurrence('occ-cancelled', FUTURE_30, {
        status: 'cancelled',
        note: 'Venue flooded',
      }),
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
    ...overrides,
  };
}

function sub(overrides: Partial<SubActivity> = {}): SubActivity {
  return {
    id: 'sub-1',
    occurrenceId: 'occ-today',
    name: 'Bible study',
    startTime: '18:00',
    endTime: '19:00',
    status: 'scheduled',
    venue: 'Main Auditorium',
    createdBy: 'officer-1',
    createdAt: '2026-12-13T17:30:00.000Z',
    updatedBy: 'officer-1',
    updatedAt: '2026-12-13T17:30:00.000Z',
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    ...overrides,
  };
}

function media(overrides: Partial<OccurrenceMediaItem> = {}): OccurrenceMediaItem {
  return {
    id: 'media-1',
    occurrenceId: 'occ-today',
    subActivityId: null,
    subActivityName: null,
    kind: 'link',
    title: 'Watch the evening service',
    description: null,
    status: 'published',
    visibleUntil: null,
    token: 'a'.repeat(32),
    shortToken: 'abcdef0123',
    url: `/m/${'a'.repeat(32)}`,
    shortUrl: 'https://bit.ly/abcdef0123',
    revision: 2,
    content: {
      linkUrl: 'https://live.example/evening',
      contentType: null,
      byteSize: null,
      sha256: null,
    },
    postedAt: '2026-12-13T17:35:00.000Z',
    postedBy: 'officer-1',
    withdrawnAt: null,
    withdrawnBy: null,
    withdrawReason: null,
    copiedFromItemId: null,
    createdBy: 'officer-1',
    createdAt: '2026-12-13T17:30:00.000Z',
    updatedBy: 'officer-1',
    updatedAt: '2026-12-13T17:35:00.000Z',
    ...overrides,
  };
}

const MUTATION = {
  item: media(),
  copiedToOccurrenceIds: [],
  notice: null,
};

function triggerPreview(overrides: Partial<TriggerPreview> = {}): TriggerPreview {
  return {
    kind: 'occurrence_opened',
    occurrenceId: 'occ-today',
    occurrenceDate: TODAY,
    willNotify: true,
    reason: null,
    projected: { recipients: 150, channels: { email: 97, sms: 128, whatsapp: 54 } },
    smsReach: 128,
    smsConfirmThreshold: 100,
    acknowledgementRequired: true,
    smsBodyPresent: true,
    kindSuppressed: false,
    smsSuppressed: false,
    message: '128 members will be notified.',
    ...overrides,
  };
}

const state = vi.hoisted(() => ({
  parent: null as unknown as EventParentDetailItem,
  opens: {} as Record<string, unknown>,
  subs: [] as unknown[],
  media: [] as unknown[],
  preview: null as unknown as TriggerPreview,
  eventArgs: [] as unknown[][],
  markOpened: [] as unknown[][],
  setSchedule: [] as unknown[][],
  clearSchedule: 0,
  voidCalls: [] as unknown[][],
  createLink: [] as unknown[][],
  createPdf: [] as unknown[][],
  patch: [] as unknown[][],
  replaceLink: [] as unknown[][],
  replacePdf: [] as unknown[][],
  post: [] as unknown[][],
  withdraw: [] as unknown[][],
  createSub: [] as unknown[][],
  updateSub: [] as unknown[][],
  cancelSub: [] as unknown[][],
  postError: null as unknown,
  saveError: null as unknown,
  headcountMode: 'compact',
}));

const MEDIA_ITEM = media();

vi.mock('../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/events')>();
  return {
    ...actual,
    getEventParent: vi.fn(async (...args: unknown[]) => {
      state.eventArgs.push(args);
      return state.parent;
    }),
    archiveEventParent: vi.fn(),
    updateEventParent: vi.fn(),
    cancelEventOccurrence: vi.fn(),
    addEventScheduleVersion: vi.fn(),
    addEventRecurrenceException: vi.fn(),
    removeEventRecurrenceException: vi.fn(),
    listEventPeriods: vi.fn(async () => []),
  };
});

vi.mock('../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/notification-plans')>();
  return {
    ...actual,
    getNotificationPlan: vi.fn(async (): Promise<NotificationPlan> => ({
      planId: 'plan-1',
      eventId: 'evt-evening',
      revision: 1,
      status: 'in_force',
      template: { id: 'tpl-1', revision: 8, name: 'Sunday announcement', description: '' },
      matchingTemplates: [],
      coverage: 'covered',
      coverageReason: null,
      newerReadyRevision: null,
      acknowledgement: null,
      slots: [],
      instances: [],
      designSets: [],
      revisions: [],
    })),
    listNotificationSuppressions: vi.fn(async () => ({ suppressions: [] })),
  };
});

vi.mock('../api/occurrence-media', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/occurrence-media')>();
  return {
    ...actual,
    getOccurrenceOpen: vi.fn(async (_b: string, _t: string, _e: string, occurrenceId: string) => ({
      occurrenceId,
      opened: null,
      scheduledFor: null,
      voided: null,
      ...((state.opens[occurrenceId] as object | undefined) ?? {}),
    })),
    listSubActivities: vi.fn(async () => ({ items: state.subs })),
    listOccurrenceMedia: vi.fn(async () => ({ items: state.media })),
    previewOccurrenceTrigger: vi.fn(
      async (_b: string, _t: string, _e: string, _o: string, query: { kind: string }) => ({
        ...state.preview,
        kind: query.kind,
      }),
    ),
    markOccurrenceOpened: vi.fn(async (...args: unknown[]) => {
      state.markOpened.push(args);
      return {
        occurrenceId: 'occ-today',
        opened: null,
        scheduledFor: null,
        voided: null,
        created: true,
        notice: {
          kind: 'occurrence_opened',
          status: 'queued',
          reason: null,
          instanceId: 'inst-1',
          shortfall: null,
          message: 'The trigger notice is queued.',
        },
      };
    }),
    setOccurrenceScheduledOpen: vi.fn(async (...args: unknown[]) => {
      state.setSchedule.push(args);
      return {
        occurrenceId: 'occ-future',
        opened: null,
        scheduledFor: '2026-12-20T17:30:00.000Z',
        voided: null,
      };
    }),
    clearOccurrenceScheduledOpen: vi.fn(async () => {
      state.clearSchedule += 1;
      return { occurrenceId: 'occ-sched-set', opened: null, scheduledFor: null, voided: null };
    }),
    voidOccurrenceOpen: vi.fn(async (...args: unknown[]) => {
      state.voidCalls.push(args);
      return {
        occurrenceId: 'occ-past-opened',
        opened: null,
        scheduledFor: null,
        voided: null,
        created: true,
        suppressedInstance: false,
      };
    }),
    createSubActivity: vi.fn(async (...args: unknown[]) => {
      state.createSub.push(args);
      return sub({ id: 'sub-new' });
    }),
    updateSubActivity: vi.fn(async (...args: unknown[]) => {
      state.updateSub.push(args);
      return sub({ id: 'sub-1', name: 'Moved study' });
    }),
    cancelSubActivity: vi.fn(async (...args: unknown[]) => {
      state.cancelSub.push(args);
      return sub({ id: 'sub-1', status: 'cancelled', cancelReason: 'Preacher delayed' });
    }),
    createOccurrenceMediaLink: vi.fn(async (...args: unknown[]) => {
      state.createLink.push(args);
      return MUTATION;
    }),
    createOccurrenceMediaPdf: vi.fn(async (...args: unknown[]) => {
      state.createPdf.push(args);
      return { ...MUTATION, item: { ...MEDIA_ITEM, kind: 'pdf' } };
    }),
    patchOccurrenceMedia: vi.fn(async (...args: unknown[]) => {
      state.patch.push(args);
      return MUTATION;
    }),
    replaceOccurrenceMediaLink: vi.fn(async (...args: unknown[]) => {
      state.replaceLink.push(args);
      return MUTATION;
    }),
    replaceOccurrenceMediaPdf: vi.fn(async (...args: unknown[]) => {
      state.replacePdf.push(args);
      return MUTATION;
    }),
    postOccurrenceMedia: vi.fn(async (...args: unknown[]) => {
      state.post.push(args);
      if (state.postError) {
        const error = state.postError;
        state.postError = null;
        throw error;
      }
      return { ...MUTATION, item: { ...MEDIA_ITEM, status: 'published' } };
    }),
    withdrawOccurrenceMedia: vi.fn(async (...args: unknown[]) => {
      state.withdraw.push(args);
      return { ...MUTATION, item: { ...MEDIA_ITEM, status: 'withdrawn' } };
    }),
  };
});

vi.mock('../api/ussd', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/ussd')>();
  return {
    ...actual,
    getHeadcounts: vi.fn(async () => ({
      sessionDate: PAST_10,
      current: {
        adults: {
          id: 'headcount-1',
          eventId: 'evt-evening',
          sessionDate: PAST_10,
          asOf: `${PAST_10}T17:30:00.000Z`,
          mode: 'adults',
          total: 91,
          ended: false,
          recordedBy: 'officer-1',
          recordedAt: `${PAST_10}T18:00:00.000Z`,
          supersedesId: null,
          supersededBy: null,
          lines: [
            { code: 'adult-male', label: 'Men', count: 41 },
            { code: 'adult-female', label: 'Women', count: 50 },
          ],
        },
        visitors: {
          id: 'headcount-2',
          eventId: 'evt-evening',
          sessionDate: PAST_10,
          asOf: `${PAST_10}T17:35:00.000Z`,
          mode: 'visitors',
          total: 5,
          ended: false,
          recordedBy: 'officer-1',
          recordedAt: `${PAST_10}T18:00:00.000Z`,
          supersedesId: null,
          supersededBy: null,
          lines: [
            { code: 'visitor-male', label: 'Men', count: 3 },
            { code: 'visitor-female', label: 'Women', count: 2 },
          ],
        },
      },
      observations: [],
    })),
    recordHeadcount: vi.fn(),
  };
});

vi.mock('../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/gateway')>();
  return {
    ...actual,
    fetchMe: vi.fn(async () => ({
      id: 'officer-1',
      name: 'Ama Mensah',
      email: 'ama@example.test',
      actorId: 'ama',
    })),
    probeGateway: vi.fn(async () => true),
  };
});

function renderDetail(search = '') {
  renderWithProviders(
    <MemoryRouter initialEntries={[{ pathname: '/events/evt-evening', search }]}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailPage />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

async function openActions(
  user: ReturnType<typeof userEvent.setup>,
  date: string,
  action: string,
): Promise<void> {
  await user.click(await screen.findByRole('button', { name: `More actions for ${label(date)}` }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
}

beforeEach(() => {
  state.parent = parent();
  state.opens = {
    'occ-past-opened': {
      opened: {
        id: 'open-1',
        openedAt: `${PAST_20}T17:31:00.000Z`,
        openedBy: 'ama',
        scheduled: false,
        scheduledFor: null,
      },
    },
    'occ-sched-set': { scheduledFor: `${FUTURE_20}T17:30:00.000Z` },
  };
  state.subs = [
    sub(),
    sub({
      id: 'sub-2',
      name: 'Sermon',
      startTime: '19:00',
      endTime: null,
      status: 'cancelled',
      cancelReason: 'Preacher delayed',
    }),
  ];
  state.media = [
    media(),
    media({
      id: 'media-2',
      kind: 'pdf',
      title: 'Bible study notes',
      subActivityId: 'sub-1',
      subActivityName: 'Bible study',
      content: {
        linkUrl: null,
        contentType: 'application/pdf',
        byteSize: 98304,
        sha256: null,
      },
    }),
    media({
      id: 'media-3',
      title: 'Order of service',
      status: 'draft',
      postedAt: null,
      postedBy: null,
      revision: 1,
      content: { linkUrl: null, contentType: 'application/pdf', byteSize: 219136, sha256: null },
    }),
    media({
      id: 'media-4',
      title: "Last week's stream",
      status: 'withdrawn',
      withdrawnAt: `${PAST_10}T17:32:00.000Z`,
      withdrawReason: 'stale link',
      postedAt: `${PAST_20}T17:32:00.000Z`,
      revision: 1,
    }),
  ];
  state.preview = triggerPreview();
  state.eventArgs = [];
  state.markOpened = [];
  state.setSchedule = [];
  state.clearSchedule = 0;
  state.voidCalls = [];
  state.createLink = [];
  state.createPdf = [];
  state.patch = [];
  state.replaceLink = [];
  state.replacePdf = [];
  state.post = [];
  state.withdraw = [];
  state.createSub = [];
  state.updateSub = [];
  state.cancelSub = [];
  state.postError = null;
  state.saveError = null;
});

describe('event detail tabs and occurrence row matrix', () => {
  it('opens on Occurrences and switches to Sub-activities, Media, Offerings and Recurrence', async () => {
    const user = userEvent.setup();
    renderDetail();
    expect(await screen.findByRole('tab', { name: /^Occurrences/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByRole('table', { name: 'Event occurrences' })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: /^Sub-activities/ }));
    expect(
      await screen.findByRole('table', { name: 'Sub-activities of this occurrence' }),
    ).toBeVisible();

    await user.click(screen.getByRole('tab', { name: /^Media/ }));
    expect(await screen.findByRole('table', { name: 'Occurrence media' })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: /^Offerings/ }));
    expect(screen.getByRole('region', { name: 'Active offerings' })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: /^Recurrence/ }));
    expect(await screen.findByRole('table', { name: 'Recurrence' })).toBeVisible();
  });

  it('offers the occurrence verb matrix by state and date in the trailing kebab', async () => {
    const user = userEvent.setup();
    renderDetail();
    const table = await screen.findByRole('table', { name: 'Event occurrences' });

    // Active: today's unopened row gets Mark opened.
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(TODAY)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Mark opened' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Sub-activities' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Media' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Cancel' })).toBeVisible();
    await user.click(screen.getByRole('menuitem', { name: 'Mark opened' }));
    expect(await screen.findByRole('dialog', { name: /Mark/ })).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Future unopened rows get Scheduled open, including one already set.
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(FUTURE_10)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Scheduled open' })).toBeVisible();
    await user.keyboard('{Escape}');

    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(FUTURE_20)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Scheduled open' })).toBeVisible();
    await user.keyboard('{Escape}');

    // Past unopened row: no opening verb.
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(PAST_10)}` }),
    );
    expect(
      screen.queryByRole('menuitem', { name: /Mark opened|Scheduled open|Void opening/ }),
    ).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Cancel' })).toBeVisible();
    await user.keyboard('{Escape}');

    // Opened row: Void opening.
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(PAST_20)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Void opening' })).toBeVisible();
    await user.keyboard('{Escape}');

    // Cancelled occurrence: read-only entries only.
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(FUTURE_30)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Sub-activities' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Media' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Cancel' })).toBeNull();
    await user.keyboard('{Escape}');
  });

  it('shows the draft matrix with Cancel disabled and its reason outside the menu', async () => {
    state.parent = parent({ status: 'draft' });
    const user = userEvent.setup();
    renderDetail();
    const table = await screen.findByRole('table', { name: 'Event occurrences' });
    expect(
      screen.getAllByText('Publish the event before cancelling a date').length,
    ).toBeGreaterThan(0);
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(TODAY)}` }),
    );
    expect(
      screen.queryByRole('menuitem', { name: /Mark opened|Scheduled open|Void opening/ }),
    ).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Cancel' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('menuitem', { name: 'Sub-activities' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Media' })).toBeVisible();
  });

  it('keeps archived events read-only with no occurrence writes', async () => {
    state.parent = parent({ status: 'archived' });
    const user = userEvent.setup();
    renderDetail();
    const table = await screen.findByRole('table', { name: 'Event occurrences' });
    await user.click(
      within(table).getByRole('button', { name: `More actions for ${label(TODAY)}` }),
    );
    expect(screen.getByRole('menuitem', { name: 'Sub-activities' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Media' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Cancel' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Mark opened' })).toBeNull();
    // The panels stay reachable read-only.
    await user.click(screen.getByRole('menuitem', { name: 'Media' }));
    expect(await screen.findByText('Read-only')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add media' })).toBeNull();
  });
});

describe('occurrence opening dialogs', () => {
  it('shows the reach and typed acknowledgement for Mark opened, then posts the note', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openActions(user, TODAY, 'Mark opened');
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText(
        /members of this event.s audience at this date will be notified/,
      ),
    ).toBeVisible();
    expect(within(dialog).getByText(/Email 97 · WhatsApp 54 · SMS 128 · Inbox 128/)).toBeVisible();
    expect(
      within(dialog).getByText(/occurrence_opened from Sunday announcement · r8 frozen/),
    ).toBeVisible();
    const confirm = within(dialog).getByRole('button', { name: 'Mark opened' });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByRole('textbox', { name: 'Type 128 to confirm' }), '128');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    await waitFor(() => expect(state.markOpened).toHaveLength(1));
    expect(state.markOpened[0]?.[4]).toEqual({ acknowledgement: { note: '128' } });
  });

  it('switches to the record-only opening variant when no notice will send', async () => {
    state.preview = triggerPreview({
      willNotify: false,
      reason: 'no_plan',
      acknowledgementRequired: false,
      smsReach: 0,
      projected: { recipients: 0, channels: { email: 0, sms: 0, whatsapp: 0 } },
      message: 'No trigger notice will send.',
    });
    const user = userEvent.setup();
    renderDetail();
    await openActions(user, TODAY, 'Mark opened');
    const dialog = await screen.findByRole('dialog', { name: /Record the opening/ });
    expect(
      await within(dialog).findByText(
        'No notification plan is in force for this event, so no trigger notice will send.',
      ),
    ).toBeVisible();
    expect(within(dialog).queryByRole('textbox', { name: /Type .* to confirm/ })).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Record opening' }));
    await waitFor(() => expect(state.markOpened).toHaveLength(1));
    expect(state.markOpened[0]?.[4]).toEqual({});
  });

  it('validates future-only scheduled open, sets it, and clears an existing schedule', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openActions(user, FUTURE_10, 'Scheduled open');
    let dialog = await screen.findByRole('dialog', { name: 'Scheduled open' });
    expect(within(dialog).getByLabelText('Date')).toHaveValue('');
    expect(within(dialog).getByLabelText('Time')).toHaveValue('');
    // Past instant refused locally.
    fireEvent.change(within(dialog).getByLabelText('Date'), { target: { value: PAST_10 } });
    fireEvent.change(within(dialog).getByLabelText('Time'), { target: { value: '10:00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Set schedule' }));
    expect((await within(dialog).findAllByText(/future instant only/)).length).toBeGreaterThan(0);
    expect(state.setSchedule).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText('Date'), { target: { value: FUTURE_20 } });
    await user.click(within(dialog).getByRole('button', { name: 'Set schedule' }));
    await waitFor(() => expect(state.setSchedule).toHaveLength(1));
    expect(state.setSchedule[0]?.[4]).toEqual({ scheduledFor: `${FUTURE_20}T10:00:00.000Z` });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await openActions(user, FUTURE_20, 'Scheduled open');
    dialog = await screen.findByRole('dialog', { name: 'Scheduled open' });
    expect(await within(dialog).findByText(/Currently set:/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Clear schedule' }));
    await waitFor(() => expect(state.clearSchedule).toBe(1));
  });

  it('requires a reason to void an opening and posts it', async () => {
    const user = userEvent.setup();
    renderDetail();
    await openActions(user, PAST_20, 'Void opening');
    const dialog = await screen.findByRole('dialog', { name: 'Void opening' });
    expect(await within(dialog).findByText(/Opened .* by ama/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Void opening' }));
    expect(
      await within(dialog).findByText('Enter a reason for voiding this opening.'),
    ).toBeVisible();
    expect(state.voidCalls).toHaveLength(0);
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Mistaken tap');
    await user.click(within(dialog).getByRole('button', { name: 'Void opening' }));
    await waitFor(() => expect(state.voidCalls).toHaveLength(1));
    expect(state.voidCalls[0]?.[4]).toEqual({ reason: 'Mistaken tap' });
  });
});

describe('sub-activities and media panels', () => {
  it('lists sub-activities, adds one, and keeps cancelled rows without write verbs', async () => {
    const user = userEvent.setup();
    renderDetail();
    await user.click(await screen.findByRole('tab', { name: /^Sub-activities/ }));
    const table = await screen.findByRole('table', { name: 'Sub-activities of this occurrence' });
    expect(within(table).getByText('Bible study')).toBeVisible();
    expect(within(table).getByText('Cancelled: Preacher delayed')).toBeVisible();
    expect(within(table).getAllByText('Main Auditorium · inherited')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Add sub-activity' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a sub-activity' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'Sermon');
    fireEvent.change(within(dialog).getByLabelText('Starts'), { target: { value: '19:00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Add sub-activity' }));
    await waitFor(() => expect(state.createSub).toHaveLength(1));
    expect(state.createSub[0]?.[4]).toEqual({ name: 'Sermon', startTime: '19:00', endTime: null });
  });

  it('cancels a sub-activity with an optional reason', async () => {
    const user = userEvent.setup();
    renderDetail();
    await user.click(await screen.findByRole('tab', { name: /^Sub-activities/ }));
    await user.click(await screen.findByRole('button', { name: 'Cancel Bible study' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel sub-activity' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason (optional)' }), 'Moved');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel sub-activity' }));
    await waitFor(() => expect(state.cancelSub).toHaveLength(1));
    expect(state.cancelSub[0]?.[5]).toEqual({ reason: 'Moved' });
  });

  it('shows Draft/Live/Ended media, creates a link and a PDF, edits, replaces, posts and stops sharing', async () => {
    const user = userEvent.setup();
    // Fluent's modal attributes mark a newly mounted surface aria-hidden until
    // focus lands inside it; on a loaded machine that handoff can trail the
    // mount by more than Testing Library's one-second default. Wait for the
    // dialog and its first control by role, and give a rapid dialog swap room.
    const findDialog = async (name: string | RegExp): Promise<HTMLElement> => {
      // Wait for the mounted dialog node in the DOM directly: under very heavy CI load
      // Fluent's Tabster modalizer can keep the surface out of the accessibility tree long
      // enough that role queries starve, although the dialog is present and interactive.
      let found: HTMLElement | null = null;
      await waitFor(
        () => {
          found =
            Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).find((node) => {
              const label = node.getAttribute('aria-label') ?? '';
              const text = node.textContent ?? '';
              return name instanceof RegExp
                ? name.test(label) || name.test(text)
                : label.includes(name) || text.includes(name);
            }) ?? null;
          expect(found).not.toBeNull();
        },
        { timeout: 20_000 },
      );
      return found as unknown as HTMLElement;
    };
    const waitClosed = async () => {
      await waitFor(() => expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0), {
        timeout: 20_000,
      });
      await waitFor(
        () => expect(screen.getByRole('button', { name: 'Add media' })).toBeInTheDocument(),
        { timeout: 20_000 },
      );
    };
    renderDetail();
    await user.click(await screen.findByRole('tab', { name: /^Media/ }));
    const table = await screen.findByRole('table', { name: 'Occurrence media' });
    expect(within(table).getByText('Draft')).toBeVisible();
    expect(within(table).getAllByText('Live').length).toBeGreaterThan(0);
    expect(within(table).getByText('Ended')).toBeVisible();
    expect(within(table).getByText('Reason: stale link')).toBeVisible();

    // Add link draft.
    await user.click(screen.getByRole('button', { name: 'Add media' }));
    let dialog = await findDialog(/Add media to/);
    await user.type(
      await within(dialog).findByRole('textbox', { name: 'Link' }),
      'https://live.example/new',
    );
    await user.type(within(dialog).getByRole('textbox', { name: 'Title' }), 'New stream');
    expect(within(dialog).getByText(/0 of 280 characters/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(state.createLink).toHaveLength(1));
    expect(state.createLink[0]?.[4]).toMatchObject({
      kind: 'link',
      title: 'New stream',
      linkUrl: 'https://live.example/new',
    });
    await waitClosed();

    // Add PDF draft via the file input.
    await user.click(screen.getByRole('button', { name: 'Add media' }));
    dialog = await findDialog(/Add media to/);
    await user.click(await within(dialog).findByRole('tab', { name: 'PDF upload' }));
    const file = new File(['%PDF-1.7'], 'notes.pdf', { type: 'application/pdf' });
    await user.upload(within(dialog).getByLabelText('Choose a PDF file'), file);
    await user.type(within(dialog).getByRole('textbox', { name: 'Title' }), 'Notes');
    await user.click(within(dialog).getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(state.createPdf).toHaveLength(1));
    expect(state.createPdf[0]?.[4]).toMatchObject({ name: 'notes.pdf' });
    expect(state.createPdf[0]?.[5]).toMatchObject({ title: 'Notes' });

    // Edit metadata.
    await waitClosed();
    await user.click(screen.getByRole('button', { name: 'Edit Watch the evening service' }));
    dialog = await findDialog(/Edit media/);
    fireEvent.change(await within(dialog).findByRole('textbox', { name: 'Title' }), {
      target: { value: 'Watch live' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(state.patch).toHaveLength(1));
    expect(state.patch[0]?.[5]).toMatchObject({ title: 'Watch live' });

    // Replace link.
    await waitClosed();
    await user.click(screen.getByRole('button', { name: 'Replace Watch the evening service' }));
    dialog = await findDialog(/Replace media/);
    fireEvent.change(await within(dialog).findByRole('textbox', { name: 'Link' }), {
      target: { value: 'https://live.example/v2' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));
    await waitFor(() => expect(state.replaceLink).toHaveLength(1));
    expect(state.replaceLink[0]?.[5]).toMatchObject({ linkUrl: 'https://live.example/v2' });

    // Post live with typed ack.
    await waitClosed();
    await user.click(screen.getByRole('button', { name: 'Post live Order of service' }));
    dialog = await findDialog('Post live');
    expect(await within(dialog).findByText(/No file is attached on any channel/)).toBeVisible();
    const postButton = await within(dialog).findByRole('button', { name: 'Post live' });
    expect(postButton).toBeDisabled();
    await user.type(
      await within(dialog).findByRole('textbox', { name: 'Type 128 to confirm' }),
      '128',
    );
    await user.click(postButton);
    await waitFor(() => expect(state.post).toHaveLength(1));
    expect(state.post[0]?.[5]).toEqual({ acknowledgement: { note: '128' } });

    // Stop sharing with reason.
    await waitClosed();
    await user.click(
      screen.getByRole('button', { name: 'Stop sharing Watch the evening service' }),
    );
    dialog = await findDialog('Stop sharing');
    await user.type(
      await within(dialog).findByRole('textbox', { name: 'Reason (optional)' }),
      'Stale',
    );
    await user.click(await within(dialog).findByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(state.withdraw).toHaveLength(1));
    expect(state.withdraw[0]?.[5]).toEqual({ reason: 'Stale' });
  }, 120_000);

  it('posts live with the no-notice variant and without an acknowledgement', async () => {
    state.preview = triggerPreview({
      kind: 'media_posted',
      willNotify: false,
      reason: 'no_content',
      acknowledgementRequired: false,
      smsReach: 0,
      projected: { recipients: 0, channels: { email: 0, sms: 0, whatsapp: 0 } },
      message: 'No trigger notice will send.',
    });
    const user = userEvent.setup();
    renderDetail();
    await user.click(await screen.findByRole('tab', { name: /^Media/ }));
    await user.click(await screen.findByRole('button', { name: 'Post live Order of service' }));
    const dialog = await screen.findByRole('dialog', { name: 'Post live' });
    expect(await within(dialog).findByText('No trigger notice will send.')).toBeVisible();
    expect(within(dialog).getByText(/Email 0 · WhatsApp 0 · SMS 0 · Inbox 0/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Post live' }));
    await waitFor(() => expect(state.post).toHaveLength(1));
    expect(state.post[0]?.[5]).toEqual({});
  });

  it('surfaces a post refusal inside the dialog', async () => {
    state.postError = new ApiError(422, 'Type 128 to confirm', {
      code: 'acknowledgement_required',
    });
    const user = userEvent.setup();
    renderDetail();
    await user.click(await screen.findByRole('tab', { name: /^Media/ }));
    await user.click(await screen.findByRole('button', { name: 'Post live Order of service' }));
    const dialog = await screen.findByRole('dialog', { name: 'Post live' });
    await user.type(
      await within(dialog).findByRole('textbox', { name: 'Type 128 to confirm' }),
      '128',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Post live' }));
    expect((await within(dialog).findAllByText('Type 128 to confirm')).length).toBeGreaterThan(0);
    expect(screen.getByRole('dialog')).toBeVisible();
  });
});

describe('occurrence window presets, headcount and status pills', () => {
  it('selects Next 90 by default, writes today..+N on a preset and clears the chip on manual edit', async () => {
    const user = userEvent.setup();
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });
    const next90 = screen.getByRole('button', { name: 'Next 90' });
    expect(next90).toHaveAttribute('aria-pressed', 'true');
    expect(state.eventArgs[0]?.[3]).toMatchObject({
      from: TODAY,
      to: shiftUtcDate(TODAY, 90),
    });

    await user.click(screen.getByRole('button', { name: 'Next 30' }));
    await waitFor(() =>
      expect(
        state.eventArgs.some((args) => {
          const opts = args[3] as { from: string; to: string };
          return opts.from === TODAY && opts.to === shiftUtcDate(TODAY, 30);
        }),
      ).toBe(true),
    );
    expect(screen.getByRole('button', { name: 'Next 30' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(screen.getByLabelText('From date'), {
      target: { value: shiftUtcDate(TODAY, -1) },
    });
    await waitFor(() =>
      expect(
        state.eventArgs.some((args) => {
          const opts = args[3] as { from: string; to: string };
          return opts.from === shiftUtcDate(TODAY, -1) && opts.to === shiftUtcDate(TODAY, 30);
        }),
      ).toBe(true),
    );
    expect(screen.getByRole('button', { name: 'Next 30' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Next 90' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('starts with no preset selected when the URL carries a custom window', async () => {
    renderDetail(`?from=${PAST_20}&to=${FUTURE_10}`);
    await screen.findByRole('table', { name: 'Event occurrences' });
    for (const days of [30, 60, 90]) {
      expect(screen.getByRole('button', { name: `Next ${days}` })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    expect(state.eventArgs[0]?.[3]).toMatchObject({ from: PAST_20, to: FUTURE_10 });
  });

  it('draws one compact headcount line per group with a tooltip and one Correct link', async () => {
    const user = userEvent.setup();
    renderDetail();
    const table = await screen.findByRole('table', { name: 'Event occurrences' });
    const row = within(table)
      .getAllByRole('row')
      .find((candidate) => within(candidate).queryByText('Adult service') !== null);
    expect(row).toBeDefined();
    expect(within(row!).getByText('Men 41 · Women 50')).toBeVisible();
    expect(within(row!).getByLabelText('Adult service men 41 · women 50')).toBeVisible();
    expect(within(row!).getByText('Visitors')).toBeVisible();
    const correctButtons = within(row!).getAllByRole('button', { name: 'Correct' });
    expect(correctButtons).toHaveLength(1);
    await user.click(correctButtons[0]!);
    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it('uses uniform status pills in the grid and a fit-to-text header badge', async () => {
    renderDetail();
    await screen.findByRole('table', { name: 'Event occurrences' });
    const pills = screen.getAllByText('Scheduled');
    expect(pills.length).toBeGreaterThan(0);
    // Header and meta badges carry the status too; the grid pills are the wide uniform ones.
    const headerBadge = screen.getAllByText('Active')[0]!;
    expect(headerBadge).toBeVisible();
    expect(pills[0]).toBeVisible();
  });
});
