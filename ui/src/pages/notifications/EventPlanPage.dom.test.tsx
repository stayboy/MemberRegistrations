import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { NotificationChangeDraftInput } from '../../api/notification-change';
import { cancelNotificationPlan } from '../../api/notification-plans';
import type {
  NotificationPlan,
  NotificationPlanInstance,
  NotificationPlanMatchingTemplate,
  NotificationPlanRevision,
} from '../../api/notification-plans';
import type {
  NotificationTemplateContent,
  NotificationTemplatePreview,
} from '../../api/notification-templates';
import {
  DEFAULT_DATE_TIME_PREFERENCE,
  formatCalendarDate,
  formatInstantDate,
} from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { EventPlanPage } from './EventPlanPage';

const matching: NotificationPlanMatchingTemplate[] = [
  {
    id: 'template-1',
    name: 'Carols announcement',
    description: 'The Carols announcement.',
    archived: false,
    readyRevision: 5,
  },
];

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 1,
    occurrenceDate: null,
    sendAt: '2026-12-02T10:15:00.000Z',
    deliveryAt: '2026-12-02T10:15:00.000Z',
    status: 'sent',
    recipientCount: 132,
    sentCount: 120,
    skippedCount: 12,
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

function revision(overrides: Partial<NotificationPlanRevision> = {}): NotificationPlanRevision {
  return {
    revision: 1,
    status: 'in_force',
    templateId: 'template-1',
    templateRevision: 5,
    madeInForceAt: '2026-12-02T10:15:00.000Z',
    madeInForceBy: 'A. Mensah',
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    acknowledgement: null,
    ...overrides,
  };
}

function plan(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 1,
    status: 'in_force',
    template: {
      id: 'template-1',
      revision: 5,
      name: 'Carols announcement',
      description: 'The Carols announcement.',
    },
    matchingTemplates: matching,
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [instance()],
    designSets: [],
    revisions: [revision()],
    ...overrides,
  };
}

/**
 * A calendar date `days` after today (UTC). The silent-date line drops the
 * dates before today, so the fixtures that must survive it are dated ahead of
 * the day the test runs on.
 */
function daysFromToday(days: number): string {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
  return date.toISOString().slice(0, 10);
}

/** The calendar date, as the page renders it (the officer's date style). */
function calendarText(date: string): string {
  return formatCalendarDate(date, DEFAULT_DATE_TIME_PREFERENCE);
}

/** The instant's date, as the page renders it. */
function instantText(instant: string): string {
  return formatInstantDate(instant, DEFAULT_DATE_TIME_PREFERENCE);
}

const PREVIEW: NotificationTemplatePreview = {
  revision: 5,
  sampleEventId: 'event-1',
  sampleEventTimezone: 'Africa/Accra',
  slots: [{ slotId: 'slot_announce', resolvedAt: '2026-12-24T19:00:00.000Z', occurrenceCount: 1 }],
  blocks: [
    {
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
      channel: 'email',
      subject: null,
      body: '',
      screens: [],
      headerMediaUrl: null,
      html: null,
      templateName: null,
    },
  ],
  counts: { audience: 132, email: 80, whatsapp: 46, sms: 104, ussd: 104 },
  smsSegmentRange: { min: 1, max: 2 },
};

/** The frozen revision's content: all four channels carry content for `announce`. */
const FROZEN_CONTENT: NotificationTemplateContent = {
  kinds: {
    announce: {
      email: { subject: 'Carols', body: {}, bodyText: 'Carols' },
      whatsapp: { templateName: 'carols_v1', parameterMap: {} },
      sms: { bodyText: 'Carols tonight' },
      ussd: { bodyText: 'Carols tonight' },
    },
  },
};

const state = vi.hoisted(() => ({
  plan: null as NotificationPlan | null,
  planReads: 0,
  suppressions: [] as unknown[],
  templateRevisions: [] as Array<{ revision: number; schedule: unknown[] }>,
  reviseCalls: [] as unknown[],
  cancelCalls: [] as string[],
  cancelOccurrenceInputs: [] as unknown[][],
  composeInputs: [] as unknown[],
  refuseWithAcknowledgement: false,
  smsThreshold: 50,
  defaultsPending: false,
  eventStatus: 'active' as string,
  eventPending: false,
  occurrenceDate: '2026-12-24',
  cancelledOccurrenceDate: null as string | null,
  fail: false as boolean,
}));

vi.mock('../../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plans')>();
  return {
    ...actual,
    getNotificationPlan: vi.fn(async () => {
      state.planReads += 1;
      if (state.fail) throw new Error('The gateway refused the read');
      return state.plan!;
    }),
    listNotificationSuppressions: vi.fn(async () => ({ suppressions: state.suppressions })),
    reviseNotificationPlan: vi.fn(async (_base, _token, _eventId, input) => {
      state.reviseCalls.push(input);
      if (state.refuseWithAcknowledgement) {
        throw new ApiError(422, 'The send policy defers a starts slot', {
          status: 422,
          code: 'acknowledgement_required',
          detail: 'acknowledge the instant',
        });
      }
      return state.plan!;
    }),
    reFreezeNotificationPlan: vi.fn(async () => state.plan!),
    cancelNotificationPlan: vi.fn(async (_base, _token, _eventId, reason) => {
      state.cancelCalls.push(reason);
      return {
        planId: 'plan-1',
        revision: 1,
        status: 'cancelled' as const,
        cancelledAt: '2026-12-06T07:00:00.000Z',
        cancelledInstances: 2,
        cancelReason: reason,
        cancelledNotices: [
          {
            id: 'notice-1',
            date: '2026-12-24',
            title: 'Carols by Candlelight is cancelled',
            instant: '2026-12-24T19:00:00.000Z',
          },
        ],
      };
    }),
  };
});

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    previewNotificationTemplate: vi.fn(async () => PREVIEW),
    getNotificationTemplate: vi.fn(async () => ({
      detail: {
        id: 'template-1',
        name: 'Carols announcement',
        description: 'The Carols announcement.',
        archivedAt: null,
        archivedBy: null,
        createdBy: 'seed',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedBy: 'seed',
        updatedAt: '2026-12-01T00:00:00.000Z',
        revisionCount: 5,
        headRevision: {
          revision: 5,
          state: 'ready',
          scope: { include: [], exclude: [] },
          schedule: [],
          content: FROZEN_CONTENT,
          createdBy: 'seed',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedBy: 'seed',
          updatedAt: '2026-12-01T00:00:00.000Z',
          publishedBy: 'seed',
          publishedAt: '2026-12-01T00:00:00.000Z',
          publishSummary: null,
          publishReason: null,
          frozenAt: null,
        },
        readyRevision: null,
        revisions: [
          {
            revision: 5,
            state: 'ready' as const,
            scope: { include: [], exclude: [] },
            schedule: [],
            content: FROZEN_CONTENT,
            createdBy: 'seed',
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedBy: 'seed',
            updatedAt: '2026-12-01T00:00:00.000Z',
            publishedBy: 'seed',
            publishedAt: '2026-12-01T00:00:00.000Z',
            publishSummary: null,
            publishReason: null,
            frozenAt: null,
          },
          ...state.templateRevisions.map((entry) => ({
            revision: entry.revision,
            state: 'ready' as const,
            scope: { include: [], exclude: [] },
            schedule: entry.schedule,
            content: FROZEN_CONTENT,
            createdBy: 'seed',
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedBy: 'seed',
            updatedAt: '2026-12-01T00:00:00.000Z',
            publishedBy: 'seed',
            publishedAt: '2026-12-01T00:00:00.000Z',
            publishSummary: null,
            publishReason: null,
            frozenAt: null,
          })),
        ],
      },
      etag: null,
    })),
  };
});

vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => {
      // P1: while the defaults read is in flight the SMS guard cannot be
      // evaluated, and the confirmation waits rather than assuming a threshold.
      if (state.defaultsPending) return new Promise(() => undefined);
      return {
        churchName: 'Grace Chapel',
        whatsappTemplates: {},
        slots: [],
        smsConfirmThreshold: state.smsThreshold,
        smsMaxSegments: 3,
      };
    }),
  };
});

vi.mock('../../api/notification-plan-tabs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plan-tabs')>();
  return {
    ...actual,
    listPlanDeliveries: vi.fn(async () => ({ items: [] })),
    listPlanChangeNotices: vi.fn(async () => ({ notices: [] })),
  };
});

vi.mock('../../api/notification-change', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-change')>();
  return {
    ...actual,
    // The composer's Why step reads the live reason catalogue; this suite is
    // about the doors, so the empty catalogue is enough to mount it.
    listChangeReasons: vi.fn(async () => ({ reasons: [], fromScratchCount: 0 })),
    // A remounted composer replays its saved entry's draft write (FR-83), so the
    // door's "reopening" is observable as that replay. The stub answers it.
    composeNoticeDraft: vi.fn(async (...args: unknown[]) => {
      const input = args[3] as NotificationChangeDraftInput;
      state.composeInputs.push(input);
      const body = input.content?.body ?? '';
      const subject = input.content?.email?.subject ?? 'Carols by Candlelight';
      return {
        draftId: input.draftId,
        composeEtag: `"etag-${state.composeInputs.length}"`,
        document: {
          sms: { text: body },
          inbox: { text: body },
          email: { subject, text: body },
        },
        title: 'Carols by Candlelight',
        sample: {
          recipient: 'Sample recipient' as const,
          sms: { body, encoding: 'gsm7' as const, length: body.length, segments: 1 },
          inbox: { body, screens: [body, '1 Open event\n2 Mute this event\n9 Back'], budget: 4 },
          email: { subject, text: body },
          whatsapp: null,
        },
      };
    }),
  };
});

vi.mock('../../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/events')>();
  return {
    ...actual,
    // The composer's Why door runs the occurrence cancel; the answer flips the
    // plan the next read returns, which is the fact Next is gated on.
    cancelEventOccurrence: vi.fn(async (...args: unknown[]) => {
      state.cancelOccurrenceInputs.push(args);
      const date = args[3] as string;
      state.plan = plan({
        instances: [
          ...(state.plan?.instances ?? []),
          instance({
            id: 'cancelled-instance',
            kind: 'reminder',
            status: 'cancelled',
            cancellationCode: 'occurrence_cancelled',
            cancellationReason: 'Roofing work',
            occurrenceDate: date,
          }),
        ],
      });
      return {};
    }),
    getEventParent: vi.fn(async () => {
      // Opt-in: the event read stays in flight, so the strip's loading state is
      // the one under test.
      if (state.eventPending) return new Promise(() => undefined);
      return {
        id: 'event-1',
        eventNo: 'EVT-2026-002',
        name: 'Carols by Candlelight',
        audienceIds: [],
        audiences: [],
        audienceId: '',
        audience: { id: 'a', name: 'Everyone', rule: null, memberCount: 132 },
        period: null,
        ministry: null,
        presbyterOnly: false,
        timezone: 'Africa/Accra',
        description: null,
        venueType: 'auditorium',
        venueName: 'Main Auditorium',
        startDate: state.occurrenceDate,
        endDate: state.occurrenceDate,
        startTime: '19:00',
        endTime: '21:00',
        tracksMembers: true,
        status: state.eventStatus,
        schedule: { locked: true, reasons: [] },
        recurrence: null,
        occurrences: [
          {
            id: 'occurrence-1',
            date: state.occurrenceDate,
            startTime: '19:00',
            endTime: '21:00',
            status: 'scheduled',
            note: null,
            venueType: 'auditorium',
          },
          ...(state.cancelledOccurrenceDate
            ? [
                {
                  id: 'occurrence-2',
                  date: state.cancelledOccurrenceDate,
                  startTime: '19:00',
                  endTime: '21:00',
                  status: 'cancelled',
                  note: 'Roofing work',
                  venueType: 'auditorium',
                },
              ]
            : []),
        ],
        offerings: [],
        stats: { count: 0, rows: [] },
        summary: {
          from: '2026-12-01',
          to: '2026-12-24',
          expected: 132,
          present: 0,
          captured: 0,
          notCaptured: 132,
          importedRows: 0,
          manualRows: 0,
        },
      };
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

/** The page's current query string, so a one-shot parameter can be proved stripped. */
function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location-search">{location.search}</span>;
}

function renderPage(entry = '/events/event-1/notifications'): void {
  renderWithProviders(
    <MemoryRouter initialEntries={[entry]}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/events/:id/notifications" element={<EventPlanPage />} />
          </Routes>
          <LocationProbe />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

/**
 * The composer's dialog as the page mounts it. Opening it follows a query-cache
 * read, and the lane's one-second default is too tight for that mount once the
 * composer's own suite has run in the same worker (measured 1.4 s), so every open
 * here waits on a stated budget rather than the default.
 */
async function findComposer(): Promise<HTMLElement> {
  return screen.findByRole(
    'dialog',
    { name: 'Send a change notice - Carols by Candlelight' },
    { timeout: 5000 },
  );
}

describe('EventPlanPage', () => {
  beforeEach(() => {
    state.plan = plan();
    state.planReads = 0;
    state.suppressions = [];
    state.templateRevisions = [];
    state.reviseCalls = [];
    state.cancelCalls = [];
    state.cancelOccurrenceInputs = [];
    state.composeInputs = [];
    state.refuseWithAcknowledgement = false;
    state.smsThreshold = 50;
    state.defaultsPending = false;
    state.eventStatus = 'active';
    state.eventPending = false;
    state.occurrenceDate = daysFromToday(8);
    state.cancelledOccurrenceDate = null;
    state.fail = false;
    window.sessionStorage.clear();
  });

  it('reads Not revised with the coverage and the per-channel counts', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
      newerReadyRevision: null,
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });
    renderPage();
    expect(await screen.findByText('Not revised')).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();
    expect(screen.getByText('Matches «Carols announcement» - ready to open')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Matching templates' })).toHaveTextContent(
        'Email 80 · WhatsApp 46 · SMS 104 · Inbox 104',
      );
    });
    expect(screen.getByRole('button', { name: 'Revise' })).toBeEnabled();
  });

  // FR-80's five captions, one per branch (AC-52, AC-92, AC-109).
  it('reads the not-ready-yet caption when the matching head is a draft', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      instances: [],
      revisions: [],
      coverage: 'waiting',
      coverageReason: 'template_not_ready',
      matchingTemplates: [
        {
          id: 'template-3',
          name: 'Carols invitation',
          description: 'The invitation.',
          archived: false,
          readyRevision: null,
        },
      ],
    });
    renderPage();
    expect(
      await screen.findByText('Matches «Carols invitation» - not ready yet'),
    ).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();
  });

  it('reads the archived caption when the matching template is archived', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      instances: [],
      revisions: [],
      coverage: 'waiting',
      coverageReason: 'template_archived',
      matchingTemplates: [
        {
          id: 'template-3',
          name: 'Carols invitation',
          description: 'The invitation.',
          archived: true,
          readyRevision: 2,
        },
      ],
    });
    renderPage();
    expect(await screen.findByText('Matches «Carols invitation» - archived')).toBeInTheDocument();
  });

  it('reads Uncovered with No template matches this event', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      instances: [],
      revisions: [],
      coverage: 'uncovered',
      coverageReason: null,
      matchingTemplates: [],
    });
    renderPage();
    expect(await screen.findByText('Uncovered')).toBeInTheDocument();
    expect(screen.getByText('No template matches this event')).toBeInTheDocument();
  });

  it('reads Held with its structural reason', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      instances: [],
      revisions: [],
      coverage: 'held',
      coverageReason: 'cadence_too_coarse',
    });
    renderPage();
    expect(await screen.findByText('Held')).toBeInTheDocument();
    expect(
      screen.getByText('Held - the cadence is too coarse for a starts slot'),
    ).toBeInTheDocument();
  });

  it('reads Covered on a plan in force', async () => {
    renderPage();
    expect(await screen.findByText('In force')).toBeInTheDocument();
    expect(screen.getByText('Covered')).toBeInTheDocument();
    // A covered plan carries no FR-80 caption: the plan line is the answer.
    expect(screen.queryByTestId('plan-coverage-caption')).not.toBeInTheDocument();
  });

  it('names the event status as the reason a draft event cannot be revised', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });
    state.eventStatus = 'draft';
    renderPage();
    expect(
      await screen.findByText(
        'The event is draft, so a revision cannot be made in force: publishing it opens the plan.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Revise' })).toBeDisabled();
  });

  it('reads Cancelled with its reason, keeps Revise legal and shows no coverage word', async () => {
    state.plan = plan({
      status: 'cancelled',
      coverage: null,
      coverageReason: null,
      revisions: [
        revision({
          status: 'cancelled',
          cancelledAt: '2026-12-09T16:40:00.000Z',
          cancelledBy: 'A. Mensah',
          cancelReason: 'The service moved to the 23rd.',
        }),
      ],
    });
    renderPage();
    expect((await screen.findAllByText(/The service moved to the 23rd\./)).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByRole('button', { name: 'Revise' })).toBeEnabled();
    expect(screen.queryByText('Covered')).not.toBeInTheDocument();
    expect(screen.queryByText('Waiting')).not.toBeInTheDocument();
  });

  it('opens the Revise confirmation with the counts restated', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/this event's audience · 132/)).toBeInTheDocument();
    // FR-98: publishing opens the plan, so the confirmation must not repeat the
    // retired claim that activation sent nothing and a revision is the only send
    // trigger; it names the publish that opened no plan and this Revise's announce.
    expect(
      within(dialog).getByText(/Publishing opened no plan - no ready template matched then/),
    ).toBeInTheDocument();
    // N-3: the SMS count is above the threshold, so the officer types it.
    expect(within(dialog).getByLabelText('SMS count')).toBeInTheDocument();
  });

  it('blocks the Revise confirmation until the typed SMS count matches', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: /Revise ·/ });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('SMS count'), '999');
    expect(within(dialog).getByRole('button', { name: /Revise ·/ })).toBeDisabled();
    await userEvent.clear(within(dialog).getByLabelText('SMS count'));
    await userEvent.type(within(dialog).getByLabelText('SMS count'), '104');
    expect(within(dialog).getByRole('button', { name: /Revise ·/ })).toBeEnabled();
  });

  // P1 (finding 8): N-3's guard is the **server's** acknowledgement field. A
  // satisfied guard must reach the wire on the first submit, or the server's
  // 422 is misreported as a starts deferral.
  it('carries the typed count as the acknowledgement when the SMS guard applies', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('SMS count'), '104');
    await userEvent.click(within(dialog).getByRole('button', { name: /Revise ·/ }));
    await waitFor(() => {
      expect(state.reviseCalls).toHaveLength(1);
    });
    expect(state.reviseCalls[0]).toMatchObject({ acknowledgement: { note: '104' } });
  });

  // P1: while the defaults read is in flight the threshold is unknown, so the
  // guard cannot be called satisfied and the confirm waits.
  it('keeps the confirmation disabled while the defaults read is pending', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    state.defaultsPending = true;
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(
        within(dialog).getByText(/The church's SMS threshold is needed to confirm/),
      ).toBeInTheDocument();
    });
    expect(within(dialog).getByRole('button', { name: /Revise ·/ })).toBeDisabled();
  });

  it('carries the acknowledgement the FR-46 refusal asks for', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    state.refuseWithAcknowledgement = true;
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('SMS count'), '104');
    await userEvent.click(within(dialog).getByRole('button', { name: /Revise ·/ }));

    // The first submit carried the typed count as its acknowledgement, so this
    // refusal is FR-46's starts deferral - the note names the instant.
    expect(
      (await screen.findAllByText(/The send policy would defer a starts slot/)).length,
    ).toBeGreaterThan(0);
    const note = await within(await screen.findByRole('dialog')).findByLabelText(
      'Acknowledgement note',
    );
    expect(note).toBeInTheDocument();
    await userEvent.type(note, 'The 14:00 send hour is the one we meant.');
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: /Revise ·/ }),
    );
    await waitFor(() => {
      expect(state.reviseCalls.at(-1)).toMatchObject({
        acknowledgement: { note: 'The 14:00 send hour is the one we meant.' },
      });
    });
    // The wire has no `confirmed` field: the SMS guard is the client's gate.
    expect(state.reviseCalls.at(-1)).not.toHaveProperty('confirmed');
  });

  // P1, finding 8 residual: an unacknowledged 422 is the SMS guard's own answer
  // - the copy says to type the count, the field appears even when this client's
  // preview said the reach was under the threshold, and the **retry** carries
  // the typed count as its acknowledgement. Confirm waits for that field.
  it('answers the SMS-guard refusal with the typed count on retry', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    state.smsThreshold = 500;
    state.refuseWithAcknowledgement = true;
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('SMS count')).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Revise ·/ }));
    expect(
      await screen.findByText(
        'This revision reaches more SMS messages than the church confirms. Type the SMS count below and revise again.',
      ),
    ).toBeInTheDocument();
    // The field is forced into the confirmation; the starts-deferral copy is not.
    expect(await screen.findByLabelText('SMS count')).toBeInTheDocument();
    expect(screen.queryByText(/The send policy would defer a starts slot/)).not.toBeInTheDocument();

    // The refused state's Confirm waits for the typed count...
    const confirm = () => within(dialog).getByRole('button', { name: /Revise ·/ });
    expect(confirm()).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('SMS count'), '104');
    expect(confirm()).toBeEnabled();

    // ...and the retry sends it as the acknowledgement, with no `confirmed`.
    state.refuseWithAcknowledgement = false;
    await userEvent.click(confirm());
    await waitFor(() => {
      expect(state.reviseCalls).toHaveLength(2);
    });
    expect(state.reviseCalls[1]).toMatchObject({ acknowledgement: { note: '104' } });
    expect(state.reviseCalls[1]).not.toHaveProperty('confirmed');
  });

  it('asks nothing for the SMS count below the threshold', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
    });
    state.smsThreshold = 500;
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('SMS count')).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Revise ·/ }));
    await waitFor(() => {
      expect(state.reviseCalls).toHaveLength(1);
    });
  });

  it('cancels with a required reason and names the queued notices', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Members will not be told\./)).toBeInTheDocument();

    // A blank reason never reaches the API.
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel plan' }));
    expect(within(dialog).getByText('A cancellation reason is required.')).toBeInTheDocument();
    expect(state.cancelCalls).toHaveLength(0);

    await userEvent.type(
      within(dialog).getByLabelText('Cancellation reason'),
      'Wrong template pick.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel plan' }));
    await waitFor(() => {
      expect(state.cancelCalls).toEqual(['Wrong template pick.']);
    });
    expect(await screen.findByText(/Carols by Candlelight is cancelled/)).toBeInTheDocument();
  });

  // A notice that names no date is named by its title alone: main sends `''`
  // for an event-anchored notice, and an empty date is no date.
  it('names a queued notice with no date by its title alone', async () => {
    renderPage();
    vi.mocked(cancelNotificationPlan).mockResolvedValueOnce({
      planId: 'plan-1',
      revision: 1,
      status: 'cancelled',
      cancelledAt: '2026-12-06T07:00:00.000Z',
      cancelledInstances: 1,
      cancelReason: 'Service moved.',
      cancelledNotices: [
        {
          id: 'notice-1',
          date: '',
          title: 'Carols is cancelled',
          instant: '2026-12-24T19:00:00.000Z',
        },
      ],
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Cancellation reason'), 'Service moved.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel plan' }));
    expect(
      await screen.findByText(/1 queued change notice cancelled: Carols is cancelled\./),
    ).toBeInTheDocument();
  });

  it('offers Revise in place of Re-freeze when the newer ready revision changes the schedule', async () => {
    state.plan = plan({
      newerReadyRevision: 8,
      // Two ready matches: while a revision is in force the picker must still
      // not appear, or the pick would be a 409 plan_in_force.
      matchingTemplates: [
        {
          id: 'template-1',
          name: 'Sunday reminder',
          description: 'Sunday service run-up',
          archived: false,
          readyRevision: 3,
        },
        {
          id: 'template-2',
          name: 'Communion Week announce',
          description: 'The week’s announcement',
          archived: false,
          readyRevision: 2,
        },
      ],
    });
    state.templateRevisions = [
      {
        revision: 8,
        schedule: [
          {
            slotId: 'slot_announce',
            kind: 'announce',
            anchor: 'revision',
            offsetMinutes: 0,
          },
        ],
      },
    ];
    renderPage();
    expect(await screen.findByRole('button', { name: 'Revise' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Re-freeze' })).not.toBeInTheDocument();

    // P2-1: a revision in force keeps its template, so the confirmation names
    // the frozen one and offers no picker - the pick would be a
    // 409 plan_in_force.
    await userEvent.click(screen.getByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Template · the frozen one')).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Template')).not.toBeInTheDocument();
  });

  // P2 (finding 11): AC-92 - a Revise while in force adds the future instances
  // it rematerialises, named from the preview read's own slots.
  it('names the rematerialised instances in the in-force confirmation', async () => {
    state.plan = plan({ newerReadyRevision: 8 });
    state.templateRevisions = [
      {
        revision: 8,
        schedule: [
          {
            slotId: 'slot_announce',
            kind: 'announce',
            anchor: 'revision',
            offsetMinutes: 0,
          },
        ],
      },
    ];
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Rematerialised instances')).toBeInTheDocument();
    expect(
      within(dialog).getByText(`${instantText('2026-12-24T19:00:00.000Z')} announce`),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Sent history is untouched.')).toBeInTheDocument();
  });

  it('offers the ready-match picker while nothing is in force', async () => {
    state.plan = plan({
      status: 'not_revised',
      planId: null,
      template: null,
      revisions: [],
      instances: [],
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
      matchingTemplates: [
        {
          id: 'template-1',
          name: 'Carols announcement',
          description: 'The Carols announcement.',
          archived: false,
          readyRevision: 5,
        },
        {
          id: 'template-2',
          name: 'Carols invitation',
          description: 'The invitation.',
          archived: false,
          readyRevision: 2,
        },
      ],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Template')).toBeInTheDocument();
  });

  it('offers Re-freeze when the newer ready revision keeps the same schedule', async () => {
    state.plan = plan({
      newerReadyRevision: 8,
      slots: [
        {
          slotId: 'slot_announce',
          kind: 'announce',
          anchor: 'revision',
          offsetMinutes: 0,
          sortOrder: 0,
          positionInKind: 1,
          kindCount: 1,
        },
      ],
    });
    state.templateRevisions = [
      {
        revision: 8,
        schedule: [
          {
            slotId: 'slot_announce',
            kind: 'announce',
            anchor: 'revision',
            offsetMinutes: 0,
          },
        ],
      },
    ];
    renderPage();
    expect(await screen.findByRole('button', { name: 'Re-freeze' })).toBeInTheDocument();
  });

  it('lists the live queue and the revisions tab', async () => {
    renderPage();
    const table = await screen.findByRole('table', { name: 'Plan instances' });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    await userEvent.click(screen.getByRole('tab', { name: 'Revisions' }));
    expect(await screen.findByRole('table', { name: 'Plan revisions' })).toBeInTheDocument();
  });

  // P1-2: only an **occurrence** cancellation makes a date a cancelled date.
  it('lists only the occurrence cancellations in the silent-date line', async () => {
    const planCancelledDate = daysFromToday(1);
    const suppressedDate = daysFromToday(2);
    const occurrenceCancelledDate = daysFromToday(3);
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'plan-cancelled',
          status: 'cancelled',
          cancellationCode: 'plan_cancelled',
          cancellationReason: 'The plan was cancelled.',
          occurrenceDate: planCancelledDate,
        }),
        instance({
          id: 'suppressed',
          status: 'cancelled',
          cancellationCode: 'kind_suppressed',
          cancellationReason: 'Reminders are off for this event.',
          occurrenceDate: suppressedDate,
        }),
        instance({
          id: 'occurrence-cancelled',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'The date moved to the 23rd.',
          occurrenceDate: occurrenceCancelledDate,
        }),
      ],
    });
    renderPage();
    const panel = await screen.findByRole('region', { name: 'Cancelled dates' });
    expect(within(panel).getByText('1 cancelled date')).toBeInTheDocument();
    expect(within(panel).getByText(calendarText(occurrenceCancelledDate))).toBeInTheDocument();
    // A plan cancel and a suppression are not dates the occurrence lost.
    expect(within(panel).queryByText(calendarText(planCancelledDate))).not.toBeInTheDocument();
    expect(within(panel).queryByText(calendarText(suppressedDate))).not.toBeInTheDocument();
  });

  it('carries one notice verb on the cancelled date row and none on its stopped kind rows', async () => {
    const user = userEvent.setup();
    const date = daysFromToday(3);
    const secondDate = daysFromToday(4);
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'reminder',
          kind: 'reminder',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'Roofing work',
          occurrenceDate: date,
        }),
        instance({
          id: 'starts',
          kind: 'starts',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'Roofing work',
          occurrenceDate: date,
        }),
        instance({
          id: 'second-date',
          kind: 'announce',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'The hall is closed.',
          occurrenceDate: secondDate,
        }),
      ],
    });
    renderPage();

    const panel = await screen.findByRole('region', { name: 'Cancelled dates' });
    // The stopped-kind rows are read-only text on the date's own row only.
    expect(within(panel).getByText('reminder · cancelled')).toBeInTheDocument();
    expect(within(panel).getByText('starts · cancelled')).toBeInTheDocument();
    expect(
      within(panel).getAllByText('No scheduled notifications left.').length,
    ).toBeGreaterThanOrEqual(1);
    const verbs = within(panel).getAllByRole('button', { name: 'Send a Change Notice' });
    expect(verbs).toHaveLength(2);

    await user.click(verbs[0]!);
    const dialog = await findComposer();
    expect(within(dialog).getAllByText(calendarText(date)).length).toBeGreaterThan(0);
  });

  it('counts a cancelled date with no notice verb when no revision is in force', async () => {
    const date = daysFromToday(3);
    state.plan = plan({
      status: 'cancelled',
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'occurrence-cancelled',
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'Roofing work',
          occurrenceDate: date,
        }),
      ],
    });
    renderPage();

    const panel = await screen.findByRole('region', { name: 'Cancelled dates' });
    expect(within(panel).getByText('1 cancelled date')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Send a Change Notice' })).toBeNull();
  });

  it('offers the event dates from today in the change-notices door and opens the composer for the pick', async () => {
    const user = userEvent.setup();
    const scheduledDate = state.occurrenceDate;
    const cancelledDate = daysFromToday(3);
    state.cancelledOccurrenceDate = cancelledDate;
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({ id: 'scheduled-1', status: 'scheduled', occurrenceDate: scheduledDate }),
      ],
    });
    renderPage();
    await screen.findByRole('tab', { name: 'Change notices' });

    await user.click(screen.getByRole('tab', { name: 'Change notices' }));
    await user.click(await screen.findByRole('button', { name: 'Add notice' }));
    const menu = await screen.findByRole('menu');
    const cancelled = within(menu)
      .getByText(calendarText(cancelledDate))
      .closest('[role="menuitem"]') as HTMLElement;
    expect(within(cancelled).getByText('cancelled · Roofing work')).toBeInTheDocument();

    await user.click(cancelled);
    const dialog = await findComposer();
    expect(within(dialog).getAllByText(calendarText(cancelledDate)).length).toBeGreaterThan(0);
  });

  // P2: the Why door's contract lives at the page, not only in the composer's
  // `onDateCancelled`: the composer closes, the page re-reads the plan, and the
  // date remounts with the cancellation fact its Next is gated on.
  it('reopens the composer for the cancelled date, with Next enabled, after the Why door', async () => {
    const user = userEvent.setup();
    const date = state.occurrenceDate;
    renderPage();
    await screen.findByRole('tab', { name: 'Change notices' });
    await user.click(screen.getByRole('tab', { name: 'Change notices' }));
    await user.click(await screen.findByRole('button', { name: 'Add notice' }));
    const menu = await screen.findByRole('menu');
    await user.click(
      within(menu).getByText(calendarText(date)).closest('[role="menuitem"]') as HTMLElement,
    );

    const dialog = await findComposer();
    // The date still stands, so the door is drawn and Next is gated.
    expect(within(dialog).getByRole('button', { name: 'Next' })).toBeDisabled();
    // Typed text makes the saved entry composable: the remount the door causes
    // replays that entry's draft write, which is what a *re-mount* does and a
    // re-render of the same instance cannot.
    await user.type(within(dialog).getByLabelText('The notice'), 'Sunday Service is cancelled.');
    const readsBefore = state.planReads;

    await user.click(within(dialog).getByRole('button', { name: 'Cancel this date…' }));
    const cancelTitle = await screen.findByText('Cancel this date');
    const cancel = cancelTitle.closest('.fui-DialogSurface') as HTMLElement;
    // The nested dialog is Fluent's; the class locates it without an animated name.
    await user.type(within(cancel).getAllByRole('textbox', { hidden: true })[0]!, 'Roofing work');
    await user.click(within(cancel).getByText('Cancel date').closest('button') as HTMLElement);

    // The plan is re-read once, and the composer re-mounts for the same date.
    await waitFor(() => expect(state.planReads).toBe(readsBefore + 1));
    await waitFor(() => expect(state.composeInputs).toHaveLength(1));
    const reopened = await findComposer();
    expect(within(reopened).getAllByText(calendarText(date)).length).toBeGreaterThan(0);
    expect(within(reopened).getByRole('button', { name: 'Next' })).toBeEnabled();
    expect(within(reopened).queryByText('Next needs the date cancelled first.')).toBeNull();
  });

  it('opens the composer from ?compose= and strips the parameter from the URL', async () => {
    const date = daysFromToday(7);
    renderPage(`/events/event-1/notifications?compose=${date}`);

    expect(await findComposer()).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('');
    });
  });

  it('refuses and strips a deep-linked compose date in the past', async () => {
    renderPage(`/events/event-1/notifications?compose=${daysFromToday(-3)}`);

    await screen.findByRole('tab', { name: 'Instances' });
    expect(
      screen.queryByRole('dialog', { name: 'Send a change notice - Carols by Candlelight' }),
    ).toBeNull();
    expect(screen.getByText(/That date has passed/)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('');
    });
  });

  // P2-4: the next send on the plan line and in the rail, the failures only
  // when there are any.
  it('names the next send on the plan line and in the Plan panel', async () => {
    const sendAt = '2026-12-20T09:00:00.000Z';
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'scheduled-1',
          status: 'scheduled',
          occurrenceDate: '2026-12-20',
          sendAt,
          deliveryAt: sendAt,
        }),
      ],
    });
    renderPage();
    const planLine = await screen.findByText(/^frozen/);
    expect(planLine).toHaveTextContent(`next send ${instantText(sendAt)}`);

    const rail = screen.getByRole('region', { name: 'Plan' });
    expect(within(rail).getByText('Next send')).toBeInTheDocument();
    expect(within(rail).getByText(instantText(sendAt))).toBeInTheDocument();
  });

  it('names no failed count in the Plan panel when nothing failed', async () => {
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'scheduled-1',
          status: 'scheduled',
          occurrenceDate: '2026-12-20',
        }),
      ],
    });
    renderPage();
    const rail = await screen.findByRole('region', { name: 'Plan' });
    expect(within(rail).queryByText('Failed')).not.toBeInTheDocument();
  });

  it('names the failed count in the Plan panel when a send failed', async () => {
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'failed-1',
          status: 'failed',
          occurrenceDate: '2026-12-20',
          failedCount: 3,
        }),
      ],
    });
    renderPage();
    const rail = await screen.findByRole('region', { name: 'Plan' });
    expect(within(rail).getByText('Failed')).toBeInTheDocument();
    expect(within(rail).getByText('3')).toBeInTheDocument();
  });

  // P2-5: the frozen template is a link, and the ownership line is on the
  // loaded page - not only when the event read failed.
  it('links the frozen template and states who owns the plan', async () => {
    renderPage();
    const links = await screen.findAllByRole('link', { name: 'Carols announcement · r5' });
    expect(links[0]).toHaveAttribute('href', '/notifications/templates/template-1');
    expect(
      screen.getByText('The event owns the plan; the template owns the words.'),
    ).toBeInTheDocument();
  });

  // P2-6: the cancel confirmation names the channels the frozen plan serves and
  // any queued change notice, by its date.
  it('names the served channels and the queued change notice in the cancel confirmation', async () => {
    state.plan = plan({
      instances: [
        instance({ id: 'sent-1', status: 'sent', occurrenceDate: null }),
        instance({
          id: 'notice-1',
          status: 'scheduled',
          occurrenceDate: '2026-12-24',
          sendAt: '2026-12-23T09:00:00.000Z',
          deliveryAt: '2026-12-23T09:00:00.000Z',
          noticeId: 'notice-1',
        }),
      ],
    });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('The plan serves Email and WhatsApp and SMS and Inbox.');
    expect(dialog).toHaveTextContent('1 queued change notice for 2026-12-24.');
  });

  it('leaves a suppressed channel out of the cancel confirmation', async () => {
    state.suppressions = [
      {
        id: 'suppression-1',
        eventId: 'event-1',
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
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel plan' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('The plan serves Email and WhatsApp and Inbox.');
    expect(dialog).not.toHaveTextContent('and SMS');
  });

  // AC-92: the queue spans revisions (a re-freeze moves no instance) and a
  // cancelled row stays, reading its code and reason.
  it('lists the queue across revisions and keeps a cancelled row with its reason', async () => {
    state.plan = plan({
      revision: 2,
      instances: [
        instance({
          id: 'older-revision',
          revision: 1,
          status: 'scheduled',
          occurrenceDate: '2026-12-20',
        }),
        instance({
          id: 'current-revision',
          revision: 2,
          status: 'sent',
          occurrenceDate: '2026-12-13',
        }),
        instance({
          id: 'cancelled-one',
          revision: 2,
          status: 'cancelled',
          cancellationCode: 'occurrence_cancelled',
          cancellationReason: 'The date moved to the 23rd.',
          occurrenceDate: '2026-12-27',
        }),
      ],
      revisions: [
        revision({ revision: 1, status: 'superseded' }),
        revision({ revision: 2, status: 'in_force' }),
      ],
    });
    renderPage();
    const table = await screen.findByRole('table', { name: 'Plan instances' });
    // The older revision's row is still live: a re-freeze moves no instance.
    expect(
      within(table).getByRole('button', { name: new RegExp(calendarText('2026-12-20')) }),
    ).toBeInTheDocument();
    // A cancelled group is terminal and clean, so it starts collapsed and states
    // its one reason in the header (AC-92, the 2026-12-15 amendment).
    expect(
      within(table).getByRole('button', { name: new RegExp(calendarText('2026-12-27')) }),
    ).toBeInTheDocument();
    expect(within(table).getByText(/The date moved to the 23rd\./)).toBeInTheDocument();
    expect(within(table).queryByText('cancelled - occurrence cancelled')).not.toBeInTheDocument();
    // ...its row stays and is counted nowhere: the panel head counts the live
    // rows and their dates only (AC-92, AC-104).
    expect(
      screen.getByText('2 in the queue · 2 occurrences · 3 rows, cancelled kept'),
    ).toBeInTheDocument();
    expect(await screen.findByText(/^2 instances · in force since/)).toBeInTheDocument();
  });

  // AC-92's U4a amendment: the event details are a full-width strip between the
  // plan line and the five tabs, and the rail carries Send controls first.
  it('reads a neutral loading line on the event strip until the event read settles', async () => {
    state.eventPending = true;
    renderPage();
    expect(await screen.findByText('Loading the event…')).toBeInTheDocument();
    expect(screen.queryByText('The event could not be loaded.')).not.toBeInTheDocument();
  });

  it('draws the event strip, the five tabs and Send controls above the Plan panel', async () => {
    renderPage();
    const strip = await screen.findByRole('region', { name: 'Event' });
    expect(within(strip).getByText('Cycle')).toBeInTheDocument();
    expect(within(strip).getByText('Main Auditorium')).toBeInTheDocument();
    expect(within(strip).getByText('Audience')).toBeInTheDocument();
    expect(within(strip).getByRole('link', { name: 'Open the event' })).toHaveAttribute(
      'href',
      '/events/event-1',
    );

    for (const name of [
      'Instances',
      'Deliveries',
      'Change notices',
      'Poster designs',
      'Revisions',
    ]) {
      expect(screen.getByRole('tab', { name })).toBeInTheDocument();
    }

    const controls = screen.getByRole('region', { name: 'Send controls' });
    const planPanel = screen.getByRole('region', { name: 'Plan' });
    expect(
      controls.compareDocumentPosition(planPanel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('mounts each follow-on tab from the strip', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('tab', { name: 'Deliveries' }));
    expect(await screen.findByText('No delivery yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Change notices' }));
    expect(await screen.findByText('No notice has been sent for this plan')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Poster designs' }));
    expect(await screen.findByText('No scheduled slot')).toBeInTheDocument();
  });

  it('mounts the tabs on a cancelled plan and offers no newer-ready line', async () => {
    state.plan = plan({
      status: 'cancelled',
      coverage: null,
      coverageReason: null,
      newerReadyRevision: 8,
      instances: [],
      revisions: [
        revision({
          status: 'cancelled',
          cancelledAt: '2026-12-09T16:40:00.000Z',
          cancelledBy: 'A. Mensah',
          cancelReason: 'The service moved to the 23rd.',
        }),
      ],
    });
    state.templateRevisions = [
      {
        revision: 8,
        schedule: [
          {
            slotId: 'slot_announce',
            kind: 'announce',
            anchor: 'revision',
            offsetMinutes: 0,
          },
        ],
      },
    ];
    renderPage();
    expect(await screen.findByRole('tab', { name: 'Instances' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Revisions' })).toBeInTheDocument();
    // A cancelled plan answers 409 on a re-freeze, so neither the newer-ready
    // line nor its verbs are offered.
    expect(screen.queryByText(/newer ready revision/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Re-freeze' })).not.toBeInTheDocument();
  });
});
