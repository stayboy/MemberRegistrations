import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { EventParentDetailItem } from '../../api/events';
import type {
  NotificationChangeDraftInput,
  NotificationChangeDraftResult,
  NotificationChangeReason,
  NotificationChangeSendInput,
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
  draftResults: [] as NotificationChangeDraftResult[],
  composeError: null as unknown,
  composeCalls: 0,
  cancelInputs: [] as unknown[][],
  sendInputs: [] as NotificationChangeSendInput[],
  sendCalls: 0,
  sendError: null as unknown,
  counts: { audience: 150, email: 97, whatsapp: 54, sms: 128, ussd: 128 },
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
      return { reasons: state.reasons, fromScratchCount: 0 };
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
      const result = draftResult(input, state.composeCalls);
      state.draftResults.push(result);
      return result;
    }),
    sendChangeNotice: vi.fn(async (...args: unknown[]) => {
      state.sendCalls += 1;
      state.sendInputs.push(args[3] as NotificationChangeSendInput);
      if (state.sendError) {
        const failure = state.sendError;
        state.sendError = null;
        throw failure;
      }
      return { noticeId: 'notice-1', created: true };
    }),
  };
});

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    previewNotificationTemplate: vi.fn(async () => ({
      revision: 4,
      sampleEventId: 'event-1',
      sampleEventTimezone: 'Africa/Accra',
      slots: [],
      blocks: [],
      counts: state.counts,
      smsSegmentRange: { min: 1, max: 1 },
    })),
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
      smsMaxSegments: 3,
    })),
  };
});

/** The reason's own WhatsApp binding, which the server carries into a render. */
const REASON_BINDING = {
  template: 'service_cancelled_v1',
  parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
};

/**
 * The reason's content, as `src/schemas/notifications.ts` stores it: the atoms
 * stay **unrendered** in the document the draft write returns, and only the
 * sample interpolates them (FR-16, FR-83). The first-name atom is what proves
 * a takeover copies the document rather than a real member's render.
 */
const REASON_BODY = 'Dear {{firstName}}, the session is cancelled: {{reason}}';
const REASON_SUBJECT = 'Sunday Service, {{eventDate}} - cancelled';

/** The synthetic sample recipient's values, mirroring the server's first member. */
const SAMPLE_VALUES: Readonly<Record<string, string>> = {
  firstName: 'Ada',
  fullName: 'Ada Mensah',
  memberNo: 'M-1001',
  eventName: 'Sunday Service',
  eventDate: '13 Dec 2026',
  venue: 'Main Auditorium',
};

/** The sample's render: every known atom filled, an unknown one left as written. */
function interpolateSample(value: string): string {
  return value.replace(
    /\{\{([A-Za-z0-9_]+)\}\}/g,
    (match, name: string) => SAMPLE_VALUES[name] ?? match,
  );
}

/**
 * The draft write's answer: the same id, the **document** the send carries (the
 * reason's text with only `{{reason}}` substituted, atoms intact) and the
 * **sample** the panes draw (that document interpolated for the sample
 * recipient). The etag moves with the compose count, so a re-compose after a
 * stale review answers a fresh one.
 */
function draftResult(
  input: NotificationChangeDraftInput,
  composeCalls: number,
): NotificationChangeDraftResult {
  const sentence = input.reason ?? '';
  const substitute = (value: string): string => value.split('{{reason}}').join(sentence);

  const bodySource = input.content?.body ?? (input.reasonId ? REASON_BODY : '');
  const documentBody = substitute(bodySource);
  const sampleBody = interpolateSample(documentBody);

  const subjectSource =
    input.content?.email?.subject ?? (input.reasonId ? REASON_SUBJECT : 'Sunday Service');
  const emailBodySource = input.content?.email?.body ?? bodySource;
  const documentSubject = substitute(subjectSource);
  const documentEmailText = substitute(emailBodySource);

  const documentWhatsapp = input.content?.whatsapp?.template.trim()
    ? {
        template: input.content.whatsapp.template,
        parameters: Object.entries(input.content.whatsapp.parameterMap)
          .sort((left, right) => left[1] - right[1])
          .map(([name]) => (name === 'reason' ? sentence : `{{${name}}}`)),
      }
    : input.reasonId
      ? {
          template: REASON_BINDING.template,
          parameters: ['{{eventName}}', '{{eventDate}}', sentence],
        }
      : null;

  return {
    draftId: input.draftId,
    composeEtag: `etag-${composeCalls}`,
    document: {
      sms: { text: documentBody },
      inbox: { text: documentBody },
      email: { subject: documentSubject, text: documentEmailText },
      ...(documentWhatsapp ? { whatsapp: documentWhatsapp } : {}),
    },
    title: input.reasonId ? 'Cancellation - weather' : 'Sunday Service',
    sample: {
      recipient: 'Sample recipient',
      sms: { body: sampleBody, encoding: 'gsm7', length: sampleBody.length, segments: 1 },
      inbox: {
        body: sampleBody,
        screens: [sampleBody, '1 Open event\n2 Mute this event\n9 Back'],
        budget: 4,
      },
      email: {
        subject: interpolateSample(documentSubject),
        text: interpolateSample(documentEmailText),
      },
      whatsapp: documentWhatsapp
        ? {
            template: documentWhatsapp.template,
            parameters: documentWhatsapp.parameters.map(interpolateSample),
          }
        : null,
    },
  };
}

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-1',
    label: 'Cancellation - weather',
    about: 'reminder',
    content: {
      body: REASON_BODY,
      email: { subject: REASON_SUBJECT },
      whatsapp: REASON_BINDING,
    },
    usedInCount: 4,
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

/** A plan whose next send is `sendAt`: the `with_plan` timing's own fixture. */
function planWithNextSend(sendAt: string): NotificationPlan {
  return cancelledPlan({
    instances: [
      ...cancelledPlan().instances,
      instance({
        id: 'scheduled-1',
        kind: 'last',
        status: 'scheduled',
        occurrenceDate: null,
        sendAt,
        deliveryAt: sendAt,
      }),
    ],
  });
}

function renderDialog(
  options: {
    readonly plan?: NotificationPlan;
    readonly event?: EventParentDetailItem;
  } = {},
): {
  readonly onClose: ReturnType<typeof vi.fn>;
  readonly onDateCancelled: ReturnType<typeof vi.fn>;
  readonly onNoticeSent: ReturnType<typeof vi.fn>;
} {
  const onClose = vi.fn();
  const onDateCancelled = vi.fn();
  const onNoticeSent = vi.fn();
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <ComposeNoticeDialog
            open
            event={options.event ?? event()}
            plan={options.plan ?? cancelledPlan()}
            occurrenceDate={DATE}
            onClose={onClose}
            onDateCancelled={onDateCancelled}
            onNoticeSent={onNoticeSent}
          />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
  return { onClose, onDateCancelled, onNoticeSent };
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

/**
 * The computed `flex-shrink` of the message bar holding `title`. Every banner in
 * the dialog is a flex child of the `56vh` pane; one that can shrink is squeezed
 * below its own body when the pane overflows and spills over the step beneath it
 * (capture 73), so the dialog pins all four to `0`.
 */
function bannerShrink(title: string): string {
  const banner = screen.getByText(title).closest('.fui-MessageBar');
  expect(banner).not.toBeNull();
  return getComputedStyle(banner as Element).flexShrink;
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

/** Content → Review: the dialog foot's Next (not the pager's Next channel). */
async function toReviewFromReason(): Promise<void> {
  await toContentFromReason();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('The final render, read-only: this is what the officer approves.');
}

async function toReviewFromScratch(): Promise<void> {
  await toContentFromScratch();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('The final render, read-only: this is what the officer approves.');
}

beforeEach(() => {
  state.reasons = [reason()];
  state.reasonsError = null;
  state.suppressions = [];
  state.composeInputs = [];
  state.draftResults = [];
  state.composeError = null;
  state.composeCalls = 0;
  state.cancelInputs = [];
  state.sendInputs = [];
  state.sendCalls = 0;
  state.sendError = null;
  state.counts = { audience: 150, email: 97, whatsapp: 54, sms: 128, ussd: 128 };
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
    // Drawing 72's own sentence, verbatim (including its `non-retired` wording).
    expect(
      screen.getByText(
        `No reason template fits this date: every non-retired reason is about a kind ${dateText(DATE)} did not stop.`,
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

  // P2: a takeover is typed text too. `applySelection` drops every authored
  // override, so a switch to another reason must ask before it does (FR-83).
  it('asks before a reason switch replaces a taken-over channel, and keeps it when told to', async () => {
    state.reasons = [
      reason(),
      reason({
        id: 'reason-2',
        label: 'Cancellation - venue',
        about: 'date',
        updatedAt: '2026-12-02T09:00:00.000Z',
      }),
    ];
    renderDialog();
    await toContentFromReason();

    await selectChannel('SMS');
    await userEvent.click(screen.getByRole('button', { name: 'Write this channel myself' }));
    await userEvent.clear(screen.getByLabelText('SMS body'));
    await userEvent.type(screen.getByLabelText('SMS body'), 'Sunday Service is cancelled.');

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    const listbox = await openReasonDropdown();
    await userEvent.click(within(listbox).getByRole('option', { name: 'Cancellation - venue' }));

    const confirm = await screen.findByRole(
      'dialog',
      { name: 'Replace the typed notice?' },
      { timeout: 5000 },
    );
    expect(
      within(confirm).getByText(/Choosing a reason template replaces the notice you typed/),
    ).toBeInTheDocument();
    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep typing' }));
    // Nothing was replaced: the taken-over body is still the draft's.
    expect(readComposeDraft(window.sessionStorage, 'event-1', DATE)?.content).toMatchObject({
      body: 'Sunday Service is cancelled.',
    });

    const again = await openReasonDropdown();
    await userEvent.click(within(again).getByRole('option', { name: 'Cancellation - venue' }));
    const askedAgain = await screen.findByRole(
      'dialog',
      { name: 'Replace the typed notice?' },
      { timeout: 5000 },
    );
    await userEvent.click(within(askedAgain).getByRole('button', { name: 'Replace the text' }));

    // The switch clears the overrides; the reason template now supplies the text.
    expect(readComposeDraft(window.sessionStorage, 'event-1', DATE)?.content).toBeNull();
    expect(readComposeDraft(window.sessionStorage, 'event-1', DATE)?.reasonId).toBe('reason-2');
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

  it('takes the shared body over from the document, never the interpolated sample', async () => {
    renderDialog();
    await toContentFromReason();
    // The draft write answers two renders: the document (atoms intact, what the
    // send carries) and the sample (interpolated for one real audience member,
    // what the pane draws). A takeover must copy the document.
    const document = state.draftResults[state.draftResults.length - 1]!.document;
    expect(document.sms.text).toContain('{{firstName}}');

    await selectChannel('Inbox');
    expect(screen.getByText('ready')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Write this channel myself' }));
    const inbox = await screen.findByLabelText('Inbox body');
    // The render beneath still shows the named sample; the field is the document.
    expect(
      screen.getAllByText(/Dear Ada, the session is cancelled: Roofing work\./).length,
    ).toBeGreaterThan(0);
    expect(inbox).toHaveValue(document.sms.text);
    expect(screen.getByText('own')).toBeInTheDocument();

    await selectChannel('SMS');
    expect(screen.getByText('own')).toBeInTheDocument();
    expect(screen.getByLabelText('SMS body')).toHaveValue(document.sms.text);

    // The stored entry carries the atom, and none of the sample person's facts.
    const stored = window.sessionStorage.getItem(composeDraftKey('event-1', DATE)) ?? '';
    expect(stored).toContain('{{firstName}}');
    expect(stored).not.toContain('Dear Ada');
    expect(stored).not.toContain('M-1001');

    // One body: an edit here is what both pages send.
    await userEvent.clear(screen.getByLabelText('SMS body'));
    await userEvent.type(screen.getByLabelText('SMS body'), 'Sunday Service is cancelled.');
    await selectChannel('Inbox');
    expect(screen.getByLabelText('Inbox body')).toHaveValue('Sunday Service is cancelled.');
  });

  it('takes the email over from the document: its subject and body keep the atoms', async () => {
    renderDialog();
    await toContentFromReason();
    const document = state.draftResults[state.draftResults.length - 1]!.document;
    expect(document.email.subject).toContain('{{eventDate}}');

    await selectChannel('Email');
    expect(screen.getAllByText(/Sunday Service, 13 Dec 2026 - cancelled/).length).toBeGreaterThan(
      0,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Write this channel myself' }));

    expect(await screen.findByLabelText('Email subject')).toHaveValue(document.email.subject);
    expect(screen.getByLabelText('Email body')).toHaveValue(document.email.text);

    const stored = window.sessionStorage.getItem(composeDraftKey('event-1', DATE)) ?? '';
    expect(stored).toContain('{{eventDate}}');
    expect(stored).not.toContain('13 Dec 2026');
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

describe('ComposeNoticeDialog - Review and send', () => {
  it('repeats every channel and names the counts, the off channel and the untouched line', async () => {
    state.suppressions = [channelControl('sms')];
    renderDialog();
    await toReviewFromReason();

    // Every channel's render is repeated read-only, in the pager's order.
    for (const name of ['SMS', 'Inbox', 'Email', 'WhatsApp']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    // A suppressed channel states its zero with its reason, never a bare 0.
    expect(
      screen.getByText('150 on the audience · Inbox 128 · Email 97 · SMS 0 - off · WhatsApp 54'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'A suppressed channel never disappears from this count: SMS reads 0 - off with its reason, so a zero is never a silence.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('SMS is off for this event - “SMS budget this month”'),
    ).toBeInTheDocument();
    expect(screen.getByText('The plan and every other date are untouched.')).toBeInTheDocument();
  });

  // P3: a taken-over channel reads `own` on Review too, never a `ready` its
  // officer-written words did not earn.
  it('draws the own marker on Review for the channels taken over', async () => {
    renderDialog();
    await toContentFromReason();
    await selectChannel('SMS');
    await userEvent.click(screen.getByRole('button', { name: 'Write this channel myself' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await screen.findByText('The final render, read-only: this is what the officer approves.');
    // SMS and the inbox share the one body, so both read own; email and
    // WhatsApp still render from the reason.
    expect(screen.getAllByText('own')).toHaveLength(2);
    expect(screen.getAllByText('ready')).toHaveLength(2);
  });

  it('warns above the counts that a kind or plan reason reaches everyone, and not for a date', async () => {
    renderDialog();
    await toReviewFromReason();

    const warning = screen.getByText(
      `This notice reaches everyone on ${dateText(DATE)}. The reason is about the reminder notification, so it is not limited to the people that notification reached.`,
    );
    const counts = screen.getByText(/on the audience · Inbox/);
    expect(warning.compareDocumentPosition(counts) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('draws no reach warning for a date reason', async () => {
    state.reasons = [reason({ about: 'date' })];
    renderDialog();
    await toReviewFromReason();

    expect(screen.queryByText(/This notice reaches everyone on/)).not.toBeInTheDocument();
  });

  it('preselects send now, and enables the plan timing before the start', async () => {
    renderDialog({ plan: planWithNextSend(`${DATE}T08:00:00.000Z`) });
    await toReviewFromReason();

    expect(screen.getByRole('radio', { name: /Send now/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Send with the plan/ })).toBeEnabled();
  });

  it('disables send with the plan when its instant reaches the date’s start', async () => {
    renderDialog({ plan: planWithNextSend(`${DATE}T12:00:00.000Z`) });
    await toReviewFromReason();

    expect(screen.getByRole('radio', { name: /Send with the plan/ })).toBeDisabled();
    expect(
      screen.getByText('The plan’s next send falls after the start of this date.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Send now/ })).toBeChecked();
  });

  it('sends the draft id, the etag, the document carried back and the timing', async () => {
    const { onNoticeSent, onClose } = renderDialog();
    await toReviewFromReason();
    const shown = state.draftResults[state.draftResults.length - 1]!;

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await waitFor(() => expect(state.sendInputs).toHaveLength(1));

    expect(state.sendInputs[0]).toEqual({
      draftId: shown.draftId,
      composeEtag: shown.composeEtag,
      occurrenceDate: DATE,
      reasonId: 'reason-1',
      reason: 'Roofing work.',
      title: shown.title,
      document: shown.document,
      timing: 'now',
    });
    await waitFor(() =>
      expect(onNoticeSent).toHaveBeenCalledWith({ noticeId: 'notice-1', created: true }),
    );
    expect(onClose).toHaveBeenCalled();
    // The send is the only act that clears the client draft.
    expect(readComposeDraft(window.sessionStorage, 'event-1', DATE)).toBeNull();
  });

  it('sends with the plan when the officer picks it', async () => {
    renderDialog({ plan: planWithNextSend(`${DATE}T08:00:00.000Z`) });
    await toReviewFromReason();

    await userEvent.click(screen.getByRole('radio', { name: /Send with the plan/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    await waitFor(() => expect(state.sendInputs).toHaveLength(1));
    expect(state.sendInputs[0]?.timing).toBe('with_plan');
  });

  it('re-composes on a stale review, holds the refresh, and needs a second press', async () => {
    renderDialog();
    await toReviewFromReason();
    const shown = state.draftResults[state.draftResults.length - 1]!;
    const composesBefore = state.composeInputs.length;
    state.sendError = new ApiError(409, 'A rendered fact moved since this notice was composed', {
      code: 'compose_stale',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    // The re-compose is the same draft id, and no send follows it automatically.
    await waitFor(() => expect(state.composeInputs).toHaveLength(composesBefore + 1));
    expect(state.composeInputs[composesBefore]?.draftId).toBe(shown.draftId);
    expect(state.sendCalls).toBe(1);
    expect(await screen.findByText('This review is stale')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review again' })).toBeInTheDocument();
    // The banner is a flex child of the capped, scrolling pane (capture 73): it
    // must keep its height, or its body spills over the render beneath it.
    expect(bannerShrink('This review is stale')).toBe('0');

    const refreshed = state.draftResults[state.draftResults.length - 1]!;
    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await waitFor(() => expect(state.sendCalls).toBe(2));
    // The words the officer reviewed go out against the refreshed facts.
    expect(state.sendInputs[1]).toMatchObject({
      composeEtag: refreshed.composeEtag,
      document: shown.document,
    });
  });

  // P2: a stale review is the *step's* banner. Leaving Review re-composes, and
  // the fresh result must not come back carrying the older held refresh - or the
  // officer's "Review again" would adopt a draft older than the screen.
  it('clears a stale review when the step is re-composed after Back', async () => {
    renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(409, 'A rendered fact moved since this notice was composed', {
      code: 'compose_stale',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await screen.findByText('This review is stale');

    const composesBefore = state.composeInputs.length;
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await screen.findByText('What each channel sends');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await screen.findByText('The final render, read-only: this is what the officer approves.');
    expect(screen.queryByText('This review is stale')).not.toBeInTheDocument();
    expect(state.composeInputs.length).toBe(composesBefore + 1);

    // The send carries the newest document and etag, not the older held one.
    const newest = state.draftResults[state.draftResults.length - 1]!;
    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await waitFor(() => expect(state.sendInputs).toHaveLength(2));
    expect(state.sendInputs[1]).toMatchObject({
      composeEtag: newest.composeEtag,
      document: newest.document,
    });
  });

  it('adopts the refreshed draft when Review again is pressed', async () => {
    renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(409, 'A rendered fact moved since this notice was composed', {
      code: 'compose_stale',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await screen.findByText('This review is stale');

    const refreshed = state.draftResults[state.draftResults.length - 1]!;
    await userEvent.click(screen.getByRole('button', { name: 'Review again' }));
    expect(screen.queryByText('This review is stale')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await waitFor(() => expect(state.sendInputs).toHaveLength(2));
    expect(state.sendInputs[1]).toMatchObject({
      composeEtag: refreshed.composeEtag,
      document: refreshed.document,
    });
  });

  it('routes a reason refusal back to Why', async () => {
    renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(422, 'The reason has been retired', {
      code: 'reason_not_found',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    expect(await screen.findByLabelText('Reason for the change')).toBeInTheDocument();
    expect(screen.getByText('That reason template is no longer offered')).toBeInTheDocument();
    // The refusal banner shares the pane's flex child rule with the stale one.
    expect(bannerShrink('That reason template is no longer offered')).toBe('0');
  });

  it('routes a WhatsApp refusal to its page', async () => {
    renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(422, 'The WhatsApp binding leaves slot 2 empty', {
      code: 'whatsapp_parameter_gap',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    expect(await screen.findByRole('tab', { name: 'WhatsApp' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getAllByText('The WhatsApp binding leaves slot 2 empty').length).toBeGreaterThan(
      0,
    );
  });

  it('routes a body refusal to the SMS page', async () => {
    renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(422, 'The notice body is empty', { code: 'body_empty' });

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    expect(await screen.findByRole('tab', { name: 'SMS' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getAllByText('The notice body is empty').length).toBeGreaterThan(0);
  });

  it('names a send refusal on Review and offers a retry for a conflict', async () => {
    const { onNoticeSent } = renderDialog();
    await toReviewFromReason();
    state.sendError = new ApiError(409, 'The notice row could not be written', {
      code: 'notice_conflict',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));

    expect(await screen.findByText('The notice could not be written')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(onNoticeSent).toHaveBeenCalled());
    expect(state.sendCalls).toBe(2);
  });

  it('sends from scratch with the one body and no reason fields', async () => {
    renderDialog();
    await toReviewFromScratch();
    const shown = state.draftResults[state.draftResults.length - 1]!;

    await userEvent.click(screen.getByRole('button', { name: 'Send notice' }));
    await waitFor(() => expect(state.sendInputs).toHaveLength(1));

    expect(state.sendInputs[0]).toEqual({
      draftId: shown.draftId,
      composeEtag: shown.composeEtag,
      occurrenceDate: DATE,
      title: shown.title,
      document: shown.document,
      timing: 'now',
    });
  });
});
