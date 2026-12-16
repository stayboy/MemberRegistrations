import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { EventParentDetailItem } from '../../api/events';
import type {
  NotificationChangeDraftInput,
  NotificationChangeDraftResult,
  NotificationChangeReason,
} from '../../api/notification-change';
import type {
  NotificationPlan,
  NotificationPlanInstance,
  NotificationSuppression,
} from '../../api/notification-plans';
import { DEFAULT_DATE_TIME_PREFERENCE, formatCalendarDate } from '../../format/datetime';
import {
  composeDraftKey,
  COMPOSE_DRAFT_VERSION,
  readComposeDraft,
} from '../../format/notification-compose-draft';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { ComposeNoticeDialog } from './ComposeNoticeDialog';

/**
 * The composer's shell and Why step (FR-83; drawings 31, 32, 59, 72): the band,
 * the rail, the reason order with the scratch entry, the one sentence, the door
 * and the draft write. The draft is client-side, so the assertions are the
 * request's shape, the stored entry and what the officer sees.
 */
/**
 * The notice's date: a week out, because a past date's entry is swept on mount
 * (FR-83, Q6) and this dialog's subject is a date that still stands or was just
 * cancelled.
 */
const DATE = (() => {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7));
  return date.toISOString().slice(0, 10);
})();

const state = vi.hoisted(() => ({
  reasons: [] as NotificationChangeReason[],
  reasonsError: null as unknown,
  suppressions: [] as NotificationSuppression[],
  composeInputs: [] as NotificationChangeDraftInput[],
  composeError: null as unknown,
  composeCalls: 0,
  cancelInputs: [] as unknown[][],
}));

vi.mock('../../api/notification-change', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-change')>();
  return {
    ...actual,
    listChangeReasons: vi.fn(async () => {
      if (state.reasonsError) {
        const failure = state.reasonsError;
        state.reasonsError = null;
        throw failure;
      }
      return { reasons: state.reasons };
    }),
    composeNoticeDraft: vi.fn(async (...args: unknown[]) => {
      state.composeCalls += 1;
      const input = args[3] as NotificationChangeDraftInput;
      state.composeInputs.push(input);
      if (state.composeError) {
        const failure = state.composeError;
        state.composeError = null;
        throw failure;
      }
      return draftResult(input);
    }),
  };
});

vi.mock('../../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plans')>();
  return {
    ...actual,
    listNotificationSuppressions: vi.fn(async () => ({ suppressions: state.suppressions })),
  };
});

vi.mock('../../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/events')>();
  return {
    ...actual,
    cancelEventOccurrence: vi.fn(async (...args: unknown[]) => {
      state.cancelInputs.push(args);
      return {};
    }),
  };
});

vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => ({
      churchName: 'Grace Chapel',
      whatsappTemplates: {
        announce: 'service_cancelled_v1',
        reminder: 'service_moved_v2',
      },
      slots: [],
      smsConfirmThreshold: 50,
    })),
  };
});

/** The reason's own WhatsApp binding, which the server carries into a render. */
const REASON_BINDING = {
  template: 'service_cancelled_v1',
  parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
};

/**
 * The draft write's answer: the same id, a render built from the input (the
 * reason's content, or the officer's overrides), and the two-screen inbox the
 * counter test reads.
 */
function draftResult(input: NotificationChangeDraftInput): NotificationChangeDraftResult {
  const body = input.reasonId
    ? `The session is cancelled: ${input.reason ?? ''}`
    : (input.content?.body ?? '');
  const subject = input.content?.email?.subject ?? 'Sunday Service';
  const whatsapp =
    input.content?.whatsapp && input.content.whatsapp.template.trim()
      ? {
          template: input.content.whatsapp.template,
          parameters: Object.entries(input.content.whatsapp.parameterMap)
            .sort((left, right) => left[1] - right[1])
            .map(([name]) => name),
        }
      : input.reasonId
        ? {
            template: REASON_BINDING.template,
            parameters: ['Sunday Service', '13 Dec 2026', input.reason ?? ''],
          }
        : null;
  return {
    draftId: input.draftId,
    composeEtag: 'etag-1',
    document: {
      sms: { text: body },
      inbox: { text: body },
      email: { subject, text: body },
    },
    title: input.reasonId ? 'Cancellation - weather' : 'Sunday Service',
    sample: {
      recipient: 'Sample recipient',
      sms: { body, encoding: 'gsm7', length: body.length, segments: 1 },
      inbox: { body, screens: [body, '1 Open event\n2 Mute this event\n9 Back'], budget: 4 },
      email: { subject, text: body },
      whatsapp,
    },
  };
}

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-1',
    label: 'Cancellation - weather',
    about: 'reminder',
    content: { body: 'The session is cancelled: {{reason}}', whatsapp: REASON_BINDING },
    retiredAt: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-03T09:00:00.000Z',
    ...overrides,
  };
}

/** A live channel control, as the plan page's suppression read returns it. */
function channelControl(channel: 'sms' | 'email' | 'whatsapp'): NotificationSuppression {
  return {
    id: `suppression-${channel}`,
    eventId: 'event-1',
    axis: 'channel',
    kind: null,
    positionInKind: null,
    channel,
    note: 'SMS budget this month',
    createdBy: 'officer_ada',
    createdAt: '2026-12-02T14:02:00.000Z',
    revokedBy: null,
    revokedAt: null,
  };
}

function instance(overrides: Partial<NotificationPlanInstance> = {}): NotificationPlanInstance {
  return {
    id: 'instance-1',
    planId: 'plan-1',
    kind: 'announce',
    revision: 4,
    occurrenceDate: DATE,
    sendAt: '2026-12-10T09:00:00.000Z',
    deliveryAt: null,
    status: 'scheduled',
    recipientCount: 128,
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

function plan(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 4,
    status: 'in_force',
    template: { id: 'template-1', revision: 4, name: 'Sunday', description: 'Sunday service' },
    matchingTemplates: [],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [instance()],
    designSets: [],
    revisions: [],
    ...overrides,
  };
}

/** The drawn date: announce sent, reminder and starts stopped by the cancel. */
function cancelledPlan(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return plan({
    instances: [
      instance({ id: 'announce', kind: 'announce', status: 'sent', sentCount: 128 }),
      instance({
        id: 'reminder',
        kind: 'reminder',
        status: 'cancelled',
        cancellationCode: 'occurrence_cancelled',
        cancellationReason: 'Roofing work is still under way for a 09:00 start.',
      }),
      instance({
        id: 'starts',
        kind: 'starts',
        status: 'cancelled',
        cancellationCode: 'occurrence_cancelled',
      }),
    ],
    ...overrides,
  });
}

function event(overrides: Partial<EventParentDetailItem> = {}): EventParentDetailItem {
  return {
    id: 'event-1',
    eventNo: 'EVT-2026-002',
    name: 'Sunday Service',
    audienceIds: [],
    audiences: [],
    audienceId: '',
    audience: { id: 'a', name: 'Everyone', system: true, summary: 'Everyone' },
    period: null,
    ministry: null,
    presbyterOnly: false,
    timezone: 'Africa/Accra',
    description: null,
    venueType: 'auditorium',
    venueName: null,
    startDate: '2026-01-04',
    endDate: null,
    startTime: '09:00',
    endTime: '11:30',
    tracksMembers: true,
    status: 'active',
    schedule: { locked: false, reasons: [] },
    recurrence: null,
    occurrences: [
      {
        id: 'occurrence-1',
        date: DATE,
        startTime: '09:00',
        endTime: '11:30',
        status: 'scheduled',
        note: null,
        capture: null,
        present: 0,
        expected: 0,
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
    summary: {
      from: '2026-01-04',
      to: '2027-01-04',
      nextOccurrence: DATE,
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
    ...overrides,
  };
}

/** The calendar date as the dialog renders it (the officer's date style). */
function dateText(date: string): string {
  return formatCalendarDate(date, DEFAULT_DATE_TIME_PREFERENCE);
}

function renderDialog(
  options: {
    readonly plan?: NotificationPlan;
    readonly event?: EventParentDetailItem;
  } = {},
): {
  readonly onClose: ReturnType<typeof vi.fn>;
  readonly onDateCancelled: ReturnType<typeof vi.fn>;
} {
  const onClose = vi.fn();
  const onDateCancelled = vi.fn();
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <ComposeNoticeDialog
          open
          event={options.event ?? event()}
          plan={options.plan ?? cancelledPlan()}
          occurrenceDate={DATE}
          onClose={onClose}
          onDateCancelled={onDateCancelled}
        />
      </DateTimeProvider>
    </ThemeProvider>,
  );
  return { onClose, onDateCancelled };
}

async function openReasonDropdown(): Promise<HTMLElement> {
  const dropdown = await screen.findByRole('combobox', { name: 'Reason template' });
  await waitFor(() => expect(dropdown).not.toBeDisabled());
  await userEvent.click(dropdown);
  return screen.findByRole('listbox');
}

/**
 * The foot's children in DOM order, as text: the two-group grammar is Close, a
 * flexible spacer, then (the step hint and) Previous · Next.
 */
function footChildren(dialog: HTMLElement): string[] {
  const close = within(dialog).getByRole('button', { name: 'Close' });
  const row = close.parentElement as HTMLElement;
  return Array.from(row.children).map((child) =>
    child.getAttribute('aria-hidden') === 'true' ? '<spacer>' : (child.textContent ?? '').trim(),
  );
}

function seedEntry(overrides: Record<string, unknown> = {}): void {
  window.sessionStorage.setItem(
    composeDraftKey('event-1', DATE),
    JSON.stringify({
      v: COMPOSE_DRAFT_VERSION,
      draftId: '0f7d4f8e-5f7d-4c2b-9d5a-1f2e3d4c5b6a',
      occurrenceDate: DATE,
      step: 'why',
      page: 'sms',
      reasonId: null,
      reason: '',
      title: '',
      content: null,
      savedAt: '2026-12-16T09:00:00.000Z',
      ...overrides,
    }),
  );
}

/** Why → Content on the assisted path: one sentence, then Next. */
async function toContentFromReason(): Promise<void> {
  await userEvent.type(await screen.findByLabelText('Reason for the change'), 'Roofing work.');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('What each channel sends');
}

/** Why → Content from scratch: the one body and the email subject, then Next. */
async function toContentFromScratch(): Promise<void> {
  const listbox = await openReasonDropdown();
  await userEvent.click(within(listbox).getByRole('option', { name: /Write it from scratch/ }));
  await userEvent.type(
    await screen.findByLabelText('Email subject'),
    'Sunday Service on 13 Dec is cancelled',
  );
  await userEvent.type(screen.getByLabelText('The notice'), 'Sunday Service is cancelled.');
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('What each channel sends');
}

async function selectChannel(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('tab', { name }));
}

beforeEach(() => {
  state.reasons = [reason()];
  state.reasonsError = null;
  state.suppressions = [];
  state.composeInputs = [];
  state.composeError = null;
  state.composeCalls = 0;
  state.cancelInputs = [];
});

describe('ComposeNoticeDialog - the shell', () => {
  it('renders the band above the rail, and the three step labels', async () => {
    state.suppressions = [
      {
        id: 'suppression-1',
        eventId: 'event-1',
        axis: 'channel',
        kind: null,
        positionInKind: null,
        channel: 'sms',
        note: 'SMS budget this month',
        createdBy: 'officer_ada',
        createdAt: '2026-12-02T14:02:00.000Z',
        revokedBy: null,
        revokedAt: null,
      },
    ];
    renderDialog();

    const dialog = await screen.findByRole('dialog', {
      name: 'Send a change notice - Sunday Service',
    });
    expect(within(dialog).getByText(dateText(DATE))).toBeInTheDocument();
    expect(within(dialog).getByText('already sent: announce')).toBeInTheDocument();
    expect(within(dialog).getByText('stopped: reminder, starts')).toBeInTheDocument();
    expect(await screen.findByText('SMS off for this event')).toBeInTheDocument();

    const rail = within(dialog).getByRole('navigation', { name: 'Compose steps' });
    const steps = within(rail).getAllByText(/^(Why|Content|Review and send)$/);
    expect(steps.map((step) => step.textContent)).toEqual(['Why', 'Content', 'Review and send']);
    expect(within(rail).getByText('what changed')).toBeInTheDocument();
  });

  it('names the scheduled notice the cancellation will stop', async () => {
    renderDialog({
      plan: cancelledPlan({
        instances: [
          ...cancelledPlan().instances,
          instance({ id: 'notice', kind: 'change', status: 'scheduled', noticeId: 'notice-1' }),
        ],
      }),
    });

    expect(
      await screen.findByText('a notice is scheduled for this date · cancelling the date stops it'),
    ).toBeInTheDocument();
  });

  it('shows the register’s note read-only, never as member text', async () => {
    renderDialog();

    expect(await screen.findByText("The register's note")).toBeInTheDocument();
    expect(
      screen.getByText(/not sent: “Roofing work is still under way for a 09:00 start.”/),
    ).toBeInTheDocument();
  });

  // The owner's foot grammar (2026-12-16, mock 46's pattern): two groups in one
  // row - Close pinned left, a spacer, then the hint and Previous · Next right.
  it('draws the foot as Close, a spacer, then the hint and Previous · Next', async () => {
    renderDialog({ plan: plan() });
    const dialog = await screen.findByRole('dialog', {
      name: 'Send a change notice - Sunday Service',
    });

    expect(footChildren(dialog)).toEqual([
      'Close',
      '<spacer>',
      'Next needs the date cancelled first.',
      'Previous',
      'Next',
    ]);
    expect(within(dialog).getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});

describe('ComposeNoticeDialog - the Why gate', () => {
  it('disables Next while the date still stands, and says why', async () => {
    renderDialog({ plan: plan() });

    expect(await screen.findByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText('Next needs the date cancelled first.')).toBeInTheDocument();
  });

  it('enables Next when the date carries a cancelled instance', async () => {
    renderDialog();

    expect(await screen.findByRole('button', { name: 'Next' })).toBeEnabled();
    expect(screen.queryByText('Next needs the date cancelled first.')).not.toBeInTheDocument();
    // With no hint the right group is Previous · Next, still after the spacer.
    expect(footChildren(screen.getByRole('dialog'))).toEqual([
      'Close',
      '<spacer>',
      'Previous',
      'Next',
    ]);
  });
});

describe('ComposeNoticeDialog - the reason list', () => {
  it('orders stopped kinds first, then date, then plan, then the rest, and puts scratch first', async () => {
    state.reasons = [
      reason({ id: 'plan', label: 'Plan cancelled', about: 'plan' }),
      reason({ id: 'date', label: 'Date moved', about: 'date' }),
      reason({ id: 'last', label: 'Last call changed', about: 'last' }),
      reason({ id: 'reminder', label: 'Reminder changed', about: 'reminder' }),
      reason({ id: 'retired', label: 'Retired reason', retiredAt: '2026-12-02T09:00:00.000Z' }),
    ];
    renderDialog();

    const listbox = await openReasonDropdown();
    const labels = within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent ?? '');

    expect(labels).toHaveLength(5);
    expect(labels[0]).toContain('Write it from scratch');
    expect(labels[0]).toContain('No reason template - you write the notice yourself');
    expect(labels.slice(1).map((label) => label.replace(/\s+/g, ' ').trim())).toEqual([
      'Reminder changed',
      'Date moved',
      'Plan cancelled',
      'Last call changed',
    ]);
  });

  it('offers scratch alone, with the drawn sentence, when no reason is live', async () => {
    state.reasons = [reason({ retiredAt: '2026-12-02T09:00:00.000Z' })];
    renderDialog();

    const listbox = await openReasonDropdown();
    expect(within(listbox).getAllByRole('option')).toHaveLength(1);
    expect(
      screen.getByText(
        `No reason template fits this date: every live reason is about a kind ${dateText(DATE)} did not stop.`,
      ),
    ).toBeInTheDocument();
  });
});

describe('ComposeNoticeDialog - switching modes', () => {
  it('asks before a switch replaces the typed sentence, and keeps it when told to', async () => {
    renderDialog();

    await userEvent.type(await screen.findByLabelText('Reason for the change'), 'Roofing work.');
    const listbox = await openReasonDropdown();
    await userEvent.click(within(listbox).getByRole('option', { name: /Write it from scratch/ }));

    const confirm = await screen.findByRole('dialog', { name: 'Replace the typed notice?' });
    expect(
      within(confirm).getByText(/Writing from scratch replaces the sentence you typed/),
    ).toBeInTheDocument();
    // Nothing was replaced before the officer answered.
    expect(screen.getByLabelText('Reason for the change')).toHaveValue('Roofing work.');

    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep typing' }));
    expect(screen.getByLabelText('Reason for the change')).toHaveValue('Roofing work.');

    const again = await openReasonDropdown();
    await userEvent.click(within(again).getByRole('option', { name: /Write it from scratch/ }));
    const askedAgain = await screen.findByRole('dialog', { name: 'Replace the typed notice?' });
    await userEvent.click(within(askedAgain).getByRole('button', { name: 'Replace the text' }));

    expect(await screen.findByLabelText('Email subject')).toBeInTheDocument();
    expect(screen.queryByLabelText('Reason for the change')).not.toBeInTheDocument();
  });
});

describe('ComposeNoticeDialog - the one draft write', () => {
  it('sends the reason sentence and no content on the assisted path', async () => {
    renderDialog();

    await userEvent.type(await screen.findByLabelText('Reason for the change'), 'Roofing work.');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await waitFor(() => expect(state.composeInputs).toHaveLength(1));
    expect(state.composeInputs[0]).toMatchObject({
      draftId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
      occurrenceDate: DATE,
      reasonId: 'reason-1',
      reason: 'Roofing work.',
    });
    expect(state.composeInputs[0]).not.toHaveProperty('content');
    // The Content step opens on its first page with the reason's render.
    expect(await screen.findByText('What each channel sends')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'SMS' })).toHaveAttribute('aria-selected', 'true');
  });

  it('sends the one body and the email subject from scratch, and no reason', async () => {
    renderDialog();

    const listbox = await openReasonDropdown();
    await userEvent.click(within(listbox).getByRole('option', { name: /Write it from scratch/ }));

    await userEvent.type(
      await screen.findByLabelText('Email subject'),
      'Sunday Service on 13 Dec is cancelled',
    );
    await userEvent.type(screen.getByLabelText('The notice'), 'Sunday Service is cancelled.');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await waitFor(() => expect(state.composeInputs).toHaveLength(1));
    expect(state.composeInputs[0]).toMatchObject({
      draftId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
      occurrenceDate: DATE,
      content: {
        body: 'Sunday Service is cancelled.',
        email: { subject: 'Sunday Service on 13 Dec is cancelled' },
      },
    });
    expect(state.composeInputs[0]).not.toHaveProperty('reasonId');
  });

  it('refuses Next on a blank email subject before any write, and marks the field', async () => {
    renderDialog();

    const listbox = await openReasonDropdown();
    await userEvent.click(within(listbox).getByRole('option', { name: /Write it from scratch/ }));
    await userEvent.type(
      await screen.findByLabelText('The notice'),
      'Sunday Service is cancelled.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('An email subject is required.')).toBeInTheDocument();
    expect(state.composeCalls).toBe(0);
  });
});

describe('ComposeNoticeDialog - the saved draft', () => {
  it('restores the step and re-composes with the same draft id', async () => {
    seedEntry({
      step: 'content',
      page: 'email',
      reasonId: 'reason-1',
      reason: 'Roofing work.',
      title: 'Cancellation - weather',
    });
    expect(readComposeDraft(window.sessionStorage, 'event-1', DATE)?.step).toBe('content');
    renderDialog();

    await waitFor(() => expect(state.composeInputs).toHaveLength(1));
    expect(state.composeInputs[0]).toMatchObject({
      draftId: '0f7d4f8e-5f7d-4c2b-9d5a-1f2e3d4c5b6a',
      occurrenceDate: DATE,
      reasonId: 'reason-1',
      reason: 'Roofing work.',
    });
    // The saved page comes back selected.
    expect(await screen.findByRole('tab', { name: 'Email' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('keeps the entries when the restore is refused and shows it on the offending field', async () => {
    seedEntry({ reasonId: 'reason-1', reason: 'Roofing work.' });
    state.composeError = new ApiError(422, 'The reason has been retired', {
      code: 'reason_not_found',
    });
    renderDialog();

    expect(
      await screen.findByText('That reason template is no longer offered'),
    ).toBeInTheDocument();
    // The API's own sentence lands on the sentence field beside the banner.
    expect(screen.getAllByText('The reason has been retired')).toHaveLength(2);
    // The sentence is still on screen and still in storage: nothing was discarded.
    expect(screen.getByLabelText('Reason for the change')).toHaveValue('Roofing work.');
    const saved = readComposeDraft(window.sessionStorage, 'event-1', DATE);
    expect(saved?.reason).toBe('Roofing work.');
    expect(saved?.draftId).toBe('0f7d4f8e-5f7d-4c2b-9d5a-1f2e3d4c5b6a');
  });

  it('sweeps a past date’s entry on mount', async () => {
    window.sessionStorage.setItem(
      composeDraftKey('event-1', '2026-12-06'),
      JSON.stringify({
        v: COMPOSE_DRAFT_VERSION,
        draftId: '0f7d4f8e-5f7d-4c2b-9d5a-1f2e3d4c5b6a',
        occurrenceDate: '2026-12-06',
        step: 'why',
        page: 'sms',
        reasonId: null,
        reason: '',
        title: '',
        content: null,
        savedAt: '2026-12-06T09:00:00.000Z',
      }),
    );
    renderDialog();

    await waitFor(() =>
      expect(window.sessionStorage.getItem(composeDraftKey('event-1', '2026-12-06'))).toBeNull(),
    );
  });
});

describe('ComposeNoticeDialog - the one door', () => {
  it('opens the cancel prefilled with the sentence and hands the cancelled date back', async () => {
    const { onClose, onDateCancelled } = renderDialog({ plan: plan() });

    await userEvent.type(await screen.findByLabelText('Reason for the change'), 'Roofing work.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel this date…' }));

    // The nested dialog is Fluent's, and jsdom cannot lay it out; the title text
    // and the surface class locate it without reading an animated name.
    const cancelTitle = await screen.findByText('Cancel this date');
    const cancel = cancelTitle.closest('.fui-DialogSurface') as HTMLElement;
    expect(within(cancel).getAllByRole('textbox', { hidden: true })[0]).toHaveValue(
      'Roofing work.',
    );

    await userEvent.click(within(cancel).getByText('Cancel date').closest('button') as HTMLElement);

    await waitFor(() => expect(state.cancelInputs).toHaveLength(1));
    expect(state.cancelInputs[0]?.[3]).toBe(DATE);
    expect(state.cancelInputs[0]?.[4]).toEqual({ note: 'Roofing work.' });
    await waitFor(() => expect(onDateCancelled).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalled();
  });

  it('hides the door once the date is cancelled', async () => {
    renderDialog();
    expect(await screen.findByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel this date…' })).not.toBeInTheDocument();
  });
});

describe('ComposeNoticeDialog - the Content step', () => {
  it('walks the named pager and states each page’s marker', async () => {
    state.suppressions = [channelControl('sms')];
    renderDialog();
    await toContentFromReason();

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toHaveLength(4);
    const tabs = screen.getAllByRole('tab');
    ['SMS', 'Inbox', 'Email', 'WhatsApp'].forEach((name, at) => {
      expect(tabs[at]).toHaveAccessibleName(name);
    });
    // SMS is suppressed: its own state, its note, its render - and no takeover.
    expect(screen.getByText('off · suppressed')).toBeInTheDocument();
    expect(screen.getByText('SMS is off for this event - 0 will send.')).toBeInTheDocument();
    expect(
      screen.getByText(
        'The control is live: turn SMS back on in Send controls, or revoke the suppression there. The inbox keeps the SMS body, and every other channel still sends.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Write this channel myself' }),
    ).not.toBeInTheDocument();

    await selectChannel('Email');
    expect(screen.getByText('ready')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Write this channel myself' })).toBeInTheDocument();

    await selectChannel('WhatsApp');
    expect(screen.getByText('ready')).toBeInTheDocument();
  });

  it('takes the shared body over from either page and marks SMS and Inbox own', async () => {
    renderDialog();
    await toContentFromReason();

    await selectChannel('Inbox');
    expect(screen.getByText('ready')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Write this channel myself' }));
    expect(await screen.findByLabelText('Inbox body')).toBeInTheDocument();
    expect(screen.getByText('own')).toBeInTheDocument();

    // The takeover copies the rendered body; editing it here changes SMS too.
    await userEvent.clear(screen.getByLabelText('Inbox body'));
    await userEvent.type(screen.getByLabelText('Inbox body'), 'Sunday Service is cancelled.');
    await selectChannel('SMS');
    expect(screen.getByText('own')).toBeInTheDocument();
    expect(screen.getByLabelText('SMS body')).toHaveValue('Sunday Service is cancelled.');
  });

  it('requires the email subject before a page walks, and writes nothing', async () => {
    renderDialog();
    await toContentFromScratch();
    const before = state.composeCalls;

    await selectChannel('Email');
    await userEvent.clear(screen.getByLabelText('Email subject'));
    await userEvent.click(screen.getByRole('button', { name: 'Next channel: WhatsApp' }));

    expect(await screen.findByText('An email subject is required.')).toBeInTheDocument();
    expect(state.composeCalls).toBe(before);
    expect(screen.getByRole('tab', { name: 'Email' })).toHaveAttribute('aria-selected', 'true');
  });

  it('offers the allowlist with nothing preselected and ordered parameter names', async () => {
    renderDialog();
    await toContentFromScratch();
    await selectChannel('WhatsApp');

    const picker = screen.getByRole('combobox', { name: 'WhatsApp template' });
    expect(picker).toHaveTextContent('Choose an approved template');
    expect(screen.queryByText('service_cancelled_v1')).not.toBeInTheDocument();

    await userEvent.click(picker);
    expect(
      screen
        .getAllByRole('option')
        .map((option) => option.textContent)
        .sort(),
    ).toEqual(['service_cancelled_v1', 'service_moved_v2']);
    await userEvent.click(screen.getByRole('option', { name: 'service_cancelled_v1' }));
    expect(picker).toHaveTextContent('service_cancelled_v1');

    await userEvent.click(screen.getByRole('button', { name: 'Add a parameter' }));
    // From scratch the notice has no sentence, so `reason` is not offered.
    expect(screen.getByRole('combobox', { name: 'Parameter 1' })).toHaveTextContent('firstName');
    await userEvent.click(screen.getByRole('button', { name: 'Add a parameter' }));
    expect(screen.getByRole('combobox', { name: 'Parameter 2' })).toHaveTextContent('fullName');
  });

  it('states the sample’s counters with the caps and no range', async () => {
    renderDialog();
    await toContentFromReason();

    expect(screen.getByText('Sample recipient · 1 segment · the cap is 3')).toBeInTheDocument();

    await selectChannel('Inbox');
    expect(screen.getByText('Sample recipient · 2 screens · the cap is 4')).toBeInTheDocument();
  });

  it('reads Next: Review and send on the last channel', async () => {
    renderDialog();
    await toContentFromReason();
    await selectChannel('WhatsApp');

    expect(screen.getByRole('button', { name: 'Next: Review and send' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Next channel:/ })).not.toBeInTheDocument();
  });

  it('re-issues the same draft id and carries the extended content shape', async () => {
    renderDialog();
    await toContentFromScratch();
    const draftId = state.composeInputs[0]?.draftId;
    expect(draftId).toEqual(expect.stringMatching(/^[0-9a-f-]{36}$/i));

    // A body edit on SMS goes into the shared body.
    await userEvent.clear(screen.getByLabelText('SMS body'));
    await userEvent.type(
      screen.getByLabelText('SMS body'),
      'Sunday Service is cancelled. Bring a coat.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next channel: Inbox' }));

    await waitFor(() => expect(state.composeInputs).toHaveLength(2));
    expect(state.composeInputs[1]).toMatchObject({
      draftId,
      occurrenceDate: DATE,
      content: {
        body: 'Sunday Service is cancelled. Bring a coat.',
        email: { subject: 'Sunday Service on 13 Dec is cancelled' },
      },
    });
    expect(state.composeInputs[1]).not.toHaveProperty('reasonId');

    // The WhatsApp binding is sent as the template and its ordered name map.
    await selectChannel('WhatsApp');
    await userEvent.click(screen.getByRole('combobox', { name: 'WhatsApp template' }));
    await userEvent.click(screen.getByRole('option', { name: 'service_moved_v2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a parameter' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next: Review and send' }));

    await waitFor(() => expect(state.composeInputs).toHaveLength(3));
    expect(state.composeInputs[2]).toMatchObject({
      draftId,
      content: {
        whatsapp: { template: 'service_moved_v2', parameterMap: { firstName: 1 } },
      },
    });
  });
});
