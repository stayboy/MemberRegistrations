import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationTemplateEvent,
  NotificationTemplatePreview,
  NotificationTemplatePreviewBlock,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { NO_SAMPLE_COPY } from '../../components/TemplatePreviewBlocks';
import { renderWithProviders } from '../../test/render';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';

/**
 * The page preview dialog, rebuilt one slot × one channel (FR-78, AC-85).
 *
 * The discriminating cases are the request's own: the sample is sent
 * **explicitly** (the first match by default), a refused sample is answered by
 * **Refresh events** rather than a retry of the stale id, the no-sample branch
 * reads its own copy, and the Full-preview door's preset falls to the first
 * channel a slot carries with a caption naming the one that is missing.
 */

const EVENTS: readonly NotificationTemplateEvent[] = [
  {
    id: 'event-1',
    eventNo: 'EVT-2026-001',
    name: 'Sunday Service',
    status: 'active',
    nextOccurrence: '2026-01-04',
  },
  {
    id: 'event-2',
    eventNo: 'EVT-2026-002',
    name: 'Leaders retreat',
    status: 'draft',
    nextOccurrence: '2026-01-10',
  },
];

function block(
  overrides: Partial<NotificationTemplatePreviewBlock> &
    Pick<NotificationTemplatePreviewBlock, 'slotId' | 'kind' | 'channel'>,
): NotificationTemplatePreviewBlock {
  return {
    anchor: 'revision',
    offsetMinutes: 0,
    subject: null,
    body: 'Sample recipient, Sunday Service is on 2026-01-04.',
    screens: [],
    headerMediaUrl: null,
    html: null,
    templateName: null,
    ...overrides,
  };
}

function preview(
  overrides: Partial<NotificationTemplatePreview> = {},
): NotificationTemplatePreview {
  return {
    revision: 3,
    sampleEventId: 'event-1',
    sampleEventTimezone: 'Africa/Lagos',
    slots: [
      { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
      { slotId: 'slot_reminder_1', resolvedAt: '2026-01-04T09:00:00.000Z', occurrenceCount: 4 },
    ],
    blocks: [
      block({
        slotId: 'slot_announce',
        kind: 'announce',
        channel: 'email',
        subject: 'Reminder: Sunday Service on 6 Dec 2026',
        body: 'You are reminded of Sunday Service.',
        html: '<h3>Sunday Service</h3><p>6 Dec 2026</p>',
      }),
      block({ slotId: 'slot_announce', kind: 'announce', channel: 'sms' }),
      block({
        slotId: 'slot_announce',
        kind: 'announce',
        channel: 'ussd',
        body: 'Sample recipient, Sunday Service is on 2026-01-04.',
        screens: ['Sample recipient, Sunday Service is on 2026-01-04.'],
      }),
      block({
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        channel: 'sms',
        body: 'Sample recipient, a reminder: Sunday Service starts 09:00.',
      }),
    ],
    counts: { audience: 120, email: 64, whatsapp: 88, sms: 120, ussd: 118 },
    smsSegmentRange: { min: 1, max: 2 },
    ...overrides,
  };
}

const state = vi.hoisted(() => ({
  calls: [] as { sampleEventId?: string; revision?: number }[],
  replies: [] as unknown[],
  smsMaxSegments: 3,
}));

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

vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => ({
      churchName: 'Grace Chapel',
      whatsappTemplates: {},
      slots: [],
      smsConfirmThreshold: 250,
      smsMaxSegments: state.smsMaxSegments,
    })),
  };
});

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    previewNotificationTemplate: vi.fn(
      async (
        _baseUrl: string,
        _token: string,
        _id: string,
        options: { sampleEventId?: string; revision?: number } = {},
      ) => {
        state.calls.push({ sampleEventId: options.sampleEventId, revision: options.revision });
        const reply = state.replies.shift();
        if (reply instanceof Error) throw reply;
        return reply;
      },
    ),
  };
});

function renderDialog(
  options: {
    readonly events?: readonly NotificationTemplateEvent[];
    readonly initialSlotId?: string | null;
    readonly initialChannel?: string | null;
    readonly focusSlotId?: string | null;
    readonly onRefreshEvents?: () => Promise<readonly NotificationTemplateEvent[]>;
  } = {},
): void {
  renderWithProviders(
    <DateTimeProvider>
      <TemplatePreviewDialog
        open
        templateId="template-1"
        headRevision={3}
        events={options.events ?? EVENTS}
        initialSlotId={options.initialSlotId ?? null}
        initialChannel={(options.initialChannel as never) ?? null}
        focusSlotId={options.focusSlotId ?? null}
        onRefreshEvents={options.onRefreshEvents ?? (async () => EVENTS)}
        onClose={() => undefined}
      />
    </DateTimeProvider>,
  );
}

function rail(): HTMLElement {
  return screen.getByRole('complementary', { name: 'Preview filters and counts' });
}

describe('the page preview dialog', () => {
  beforeEach(() => {
    state.calls = [];
    state.replies = [];
    state.smsMaxSegments = 3;
  });

  it('sends the first matching event explicitly and draws the chosen pair alone', async () => {
    state.replies = [preview()];
    renderDialog();

    // The frame is the server's document, sandboxed with no tokens.
    const frame = await screen.findByTitle('The email as it sends, in a sandboxed frame');
    expect(frame).toHaveAttribute('sandbox', '');
    expect(frame.getAttribute('srcdoc')).toContain('Sunday Service');
    expect(screen.getByText('Reminder: Sunday Service on 6 Dec 2026')).toBeVisible();

    // The first match, sent as the request's own id - never left to the default.
    expect(state.calls).toEqual([{ sampleEventId: 'event-1', revision: undefined }]);
    expect(within(rail()).getByRole('combobox', { name: 'Sample event' })).toHaveTextContent(
      'Sunday Service',
    );

    // One slot on one channel: the other channels are tabs, not blocks.
    expect(screen.queryByRole('tab', { name: 'WhatsApp' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'SMS' })).toBeVisible();
  });

  it('keeps the head to the title and its close, and hosts the controls in the rail', async () => {
    state.replies = [preview()];
    renderDialog();

    const aside = await screen.findByRole('complementary', {
      name: 'Preview filters and counts',
    });
    // Drawing 29 v22: the sample picker, the slot chooser, the channel toggles
    // and the counts all sit on the rail, in that order.
    const picker = within(aside).getByRole('combobox', { name: 'Sample event' });
    const slot = within(aside).getByRole('combobox', { name: 'Slot' });
    const pager = within(aside).getByRole('tablist', { name: 'Preview channels' });
    expect(within(aside).getByText('120 recipients')).toBeVisible();
    expect(picker.compareDocumentPosition(slot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(slot.compareDocumentPosition(pager)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    // The head carries the title and its close only: the picker left it, and the
    // drawn block is drawn in the main column, not behind a rail.
    const title = screen.getByRole('heading', { name: /^Preview · revision 3$/ });
    expect(within(title).queryByRole('combobox')).toBeNull();
    // The drawing draws both doors: the head's icon-only dismiss and the foot's
    // Close verb. They share an accessible name, so read the pair by its text.
    const closes = screen.getAllByRole('button', { name: 'Close' });
    expect(closes).toHaveLength(2);
    expect(closes.filter((button) => !button.textContent?.trim())).toHaveLength(1);
    closes.forEach((button) => expect(button).toBeVisible());
    expect(aside).not.toContainElement(
      screen.getByTitle('The email as it sends, in a sandboxed frame'),
    );
  });

  it('asks without an id when no event matches, and reads the no-sample copy', async () => {
    state.replies = [
      preview({
        sampleEventId: null,
        sampleEventTimezone: null,
        slots: [],
        blocks: [],
        counts: { audience: 0, email: 0, whatsapp: 0, sms: 0, ussd: 0 },
        smsSegmentRange: { min: 0, max: 0 },
      }),
    ];
    renderDialog({ events: [] });

    expect(
      await screen.findByText(
        'There is nothing to fill in yet — no event matches this Applies to.',
      ),
    ).toBeVisible();
    expect(state.calls).toEqual([{ sampleEventId: undefined, revision: undefined }]);
  });

  it('answers a refused sample with its sentence and Refresh events, never with the stale id', async () => {
    const user = userEvent.setup();
    // The scope moved: the event the dialog opened on is no longer selected, so
    // the read refuses it by name and the page's own read is the only way forward.
    state.replies = [
      new ApiError(422, 'sampleEventId event-2 is not selected by this template', {
        code: 'validation_error',
        detail: 'sampleEventId event-2 is not selected by this template',
      }),
      preview(),
    ];
    const onRefreshEvents = vi.fn(async () => [EVENTS[0]!, EVENTS[1]!]);
    renderDialog({ events: [EVENTS[1]!, EVENTS[0]!], onRefreshEvents });

    expect(
      await screen.findByText('sampleEventId event-2 is not selected by this template'),
    ).toBeVisible();
    expect(state.calls[0]).toEqual({ sampleEventId: 'event-2', revision: undefined });

    await user.click(screen.getByRole('button', { name: 'Refresh events' }));

    await waitFor(() => expect(state.calls).toHaveLength(2));
    // The refresh resets the picker to the first row the re-read returns and asks
    // again with that id: the refused id is never repeated.
    expect(onRefreshEvents).toHaveBeenCalledTimes(1);
    expect(state.calls[1]).toEqual({ sampleEventId: 'event-1', revision: undefined });
    expect(await screen.findByTitle('The email as it sends, in a sandboxed frame')).toBeVisible();
  });

  it('names the missing channel and draws the first one the slot carries', async () => {
    state.replies = [preview()];
    renderDialog({ initialSlotId: 'slot_reminder_1', initialChannel: 'email' });

    expect(await screen.findByText('This slot carries no Email - showing SMS.')).toBeVisible();
    expect(within(rail()).getByRole('tab', { name: 'SMS' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByText('Sample recipient, a reminder: Sunday Service starts 09:00.'),
    ).toBeVisible();
  });

  it('outlines the slot the door pointed at', async () => {
    state.replies = [preview()];
    renderDialog({ focusSlotId: 'slot_reminder_1' });

    const blockCard = await screen.findByRole('article', { name: 'SMS preview' });
    expect(blockCard).toHaveAttribute('data-preview-highlighted', 'true');
    expect(within(rail()).getByRole('combobox', { name: 'Slot' })).toHaveTextContent(
      'Reminder · slot 2',
    );
  });

  it('summarises the sample in numbers the read carries', async () => {
    state.replies = [preview()];
    renderDialog();

    // The counts are the read's own, stacked on the rail under their heading.
    await screen.findByRole('complementary', { name: 'Preview filters and counts' });
    expect(within(rail()).getByText('Recipients')).toBeVisible();
    expect(within(rail()).getByText('120 recipients')).toBeVisible();
    expect(within(rail()).getByText('Email 64')).toBeVisible();
    expect(within(rail()).getByText('Inbox 118')).toBeVisible();
    expect(within(rail()).getByText('SMS 1–2 segments')).toBeVisible();
  });

  it('states the segment cap without warning when the range is at or under it', async () => {
    state.replies = [preview()];
    renderDialog({ initialSlotId: 'slot_announce', initialChannel: 'sms' });

    const caption = await screen.findByText(/1–2 SMS segments/);
    expect(caption.textContent).toContain('the cap is 3');
    expect(caption.textContent).not.toContain('over the cap');
  });

  it('warns when the audience range maximum runs over the cap', async () => {
    state.smsMaxSegments = 1;
    state.replies = [preview()];
    renderDialog({ initialSlotId: 'slot_announce', initialChannel: 'sms' });

    const caption = await screen.findByText(/1–2 SMS segments/);
    expect(caption.textContent).toContain('the cap is 1');
    expect(caption.textContent).toContain('over the cap');
  });

  it('reports a read failure that is not a refused sample without offering a refresh', async () => {
    state.replies = [new ApiError(500, 'The preview service is unavailable.')];
    renderDialog();

    expect(await screen.findByText('The preview service is unavailable.')).toBeVisible();
    // Only a refused sample has a way forward: a broken read does not blame the
    // event, and there is no refresh to offer.
    expect(screen.queryByRole('button', { name: 'Refresh events' })).toBeNull();
    expect(screen.queryByText('The sample event was refused')).toBeNull();
  });

  it('draws the empty-blocks state for a named sample that has nothing to render', async () => {
    // Branch (iii): the read found its sample and the revision carries no block.
    // That is not the no-match branch, so the "nothing to fill in" copy must not
    // appear over it.
    state.replies = [
      preview({
        blocks: [],
        slots: [{ slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null }],
      }),
    ];
    renderDialog();

    expect(await screen.findByText('The revision carries nothing to render yet.')).toBeVisible();
    expect(screen.queryByText(NO_SAMPLE_COPY)).toBeNull();
  });

  it('draws the approved WhatsApp name, its header and the Sample flier placeholder', async () => {
    const whatsapp = preview({
      blocks: [
        block({
          slotId: 'slot_announce',
          kind: 'announce',
          channel: 'whatsapp',
          body: 'Sunday Service · 4 Jan 2026 · Auditorium',
          templateName: 'service_announce_v1',
        }),
      ],
      slots: [{ slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null }],
    });
    state.replies = [whatsapp];
    renderDialog();

    // The approved template the send uses is named from the block, beside the
    // ordered parameters - never looked up in the local content.
    expect(await screen.findByText('service_announce_v1')).toBeVisible();
    expect(screen.getByRole('article', { name: 'WhatsApp preview' })).toHaveTextContent(
      'Sunday Service',
    );
    // With no design resolved the header is the labelled placeholder: a label and
    // a caption, never a URL and never the literal token.
    const placeholder = screen.getByText('Sample flier');
    expect(placeholder).toBeVisible();
    expect(placeholder.closest('div')).toHaveTextContent('carries no design');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('keeps developer wording out of the surface', async () => {
    state.replies = [preview()];
    renderDialog();

    // Wait for the read to land: the dialog shell exists before its content does.
    await screen.findByText('120 recipients');
    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveTextContent('FR-78');
    expect(dialog).not.toHaveTextContent('AC-85');
    expect(dialog).not.toHaveTextContent('sent with the request');
    expect(dialog).not.toHaveTextContent('sandboxed iframe');
  });

  it('takes the slot chooser from the read, including a slot with no block', async () => {
    state.replies = [
      preview({
        slots: [
          { slotId: 'slot_starts', resolvedAt: null, occurrenceCount: 0 },
          { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
        ],
        blocks: [block({ slotId: 'slot_announce', kind: 'announce', channel: 'sms' })],
      }),
    ];
    renderDialog();

    // The first slot in schedule order carries nothing to draw, and the chooser
    // still offers it - the read's own slot list is the source, not the blocks.
    expect(await screen.findByText('This slot carries nothing to preview yet.')).toBeVisible();
    expect(within(rail()).getByRole('combobox', { name: 'Slot' })).toHaveTextContent('Slot 1');
    expect(screen.queryByRole('article')).toBeNull();
  });
});
