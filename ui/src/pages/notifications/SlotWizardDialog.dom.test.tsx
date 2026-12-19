import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { NotificationDefaults } from '../../api/notification-defaults';
import { NO_SAMPLE_COPY } from '../../components/TemplatePreviewBlocks';
import type {
  NotificationTemplateContent,
  NotificationTemplateDetail,
  NotificationTemplatePreview,
  NotificationTemplateScheduleSlot,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import {
  SlotWizardDialog,
  type SlotSaveRequest,
  type SlotWizardChannel,
  type SlotWizardStep,
  type SlotWizardStoredPreview,
} from './SlotWizardDialog';

/**
 * The slot wizard (FR-70, FR-61, FR-62, FR-84).
 *
 * The wizard holds a local draft and writes once, on **Save**, through the
 * panel's callback - so these tests pin the hand-over, not the write: which
 * channel the wizard opens on, what the copy says, and what the one request
 * carries. A failed save keeps the wizard open with the officer's edits.
 */

const SCHEDULE: readonly NotificationTemplateScheduleSlot[] = [
  { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { slotId: 'slot_reminder_1', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
  { slotId: 'slot_reminder_2', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
];

const CONTENT: NotificationTemplateContent = {
  kinds: {
    announce: {
      email: {
        subject: 'Sunday service',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Join us at 09:00.' }] }],
        },
        bodyText: 'Join us at 09:00.',
        bodyTextGenerated: true,
      },
    },
    reminder: {
      sms: { bodyText: 'Reminder: Sunday at 09:00.' },
      whatsapp: {
        templateName: 'service_reminder_v1',
        parameterMap: { eventName: 1, daysToGo: 2 },
      },
    },
  },
};

const DEFAULTS = {
  churchName: 'Grace Chapel',
  whatsappTemplates: { announce: 'service_announce_v1', reminder: 'service_reminder_v1' },
  slots: [],
  smsConfirmThreshold: 250,
  smsMaxSegments: 3,
};

type SaveDetailSpy = ReturnType<
  typeof vi.fn<(request: SlotSaveRequest) => Promise<NotificationTemplateDetail>>
>;

type LoadPreviewSpy = ReturnType<
  typeof vi.fn<(revision: number) => Promise<SlotWizardStoredPreview>>
>;

/** The stored head as the panel reads it: the identity the gate compares. */
interface StoredHead {
  readonly revision: number;
  readonly updatedAt: string;
}

const OPEN_HEAD: StoredHead = { revision: 3, updatedAt: '2026-12-05T10:20:00.000Z' };
const SAVED_HEAD: StoredHead = { revision: 4, updatedAt: '2026-12-15T10:00:00.000Z' };

function detailAt(head: StoredHead): NotificationTemplateDetail {
  const revision = {
    revision: head.revision,
    state: 'draft' as const,
    scope: { include: [], exclude: [] },
    schedule: SCHEDULE,
    content: CONTENT,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: head.updatedAt,
    publishedBy: null,
    publishedAt: null,
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
  };
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: head.updatedAt,
    revisionCount: head.revision,
    headRevision: revision,
    readyRevision: null,
    revisions: [revision],
  };
}

/** The stored revision's own blocks, as the panel's read returns them. */
function storedPreview(): SlotWizardStoredPreview {
  const preview: NotificationTemplatePreview = {
    revision: 4,
    sampleEventId: 'event-1',
    sampleEventTimezone: 'Africa/Lagos',
    slots: [
      { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
      { slotId: 'slot_reminder_1', resolvedAt: '2026-12-05T09:00:00.000Z', occurrenceCount: 4 },
    ],
    blocks: [
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        channel: 'email',
        subject: 'Reminder: Sunday Service on 6 Dec 2026',
        body: 'The stored email body.',
        screens: [],
        headerMediaUrl: null,
        html: '<h3>Sunday Service</h3><p>The stored email body.</p>',
        templateName: null,
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        channel: 'sms',
        subject: null,
        body: 'The stored SMS body.',
        screens: [],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
    ],
    counts: { audience: 120, email: 64, whatsapp: 88, sms: 120, ussd: 118 },
    smsSegmentRange: { min: 1, max: 2 },
  };
  return { preview, sampleName: 'Sunday Service · Sun 6 Dec 2026 · 09:00–11:00' };
}

/**
 * The wizard under a panel that owns the stored head: the harness applies the
 * PUT's identity to that head, which is what the real panel's re-read does, and
 * exposes a second button for an *external* save (another officer's).
 */
function GateHarness({
  slotId = 'slot_reminder_1',
  channel = null,
  step = 'content',
  onSave,
  loadPreview,
  onFullPreview,
}: {
  readonly slotId?: string;
  readonly channel?: SlotWizardChannel | null;
  readonly step?: SlotWizardStep;
  readonly onSave: SaveDetailSpy;
  readonly loadPreview: LoadPreviewSpy;
  readonly onFullPreview: (target: { slotId: string; channel: SlotWizardChannel }) => void;
}) {
  const [head, setHead] = useState<StoredHead>(OPEN_HEAD);
  return (
    <DateTimeProvider>
      <SlotWizardDialog
        open
        target={{ slotId, channel }}
        schedule={SCHEDULE}
        content={CONTENT}
        defaults={DEFAULTS}
        resolvedText="resolves 2026-12-05 09:00 for Sunday Service"
        openedFrom="opened from the Email line"
        initialStep={step}
        storedHead={head}
        onSave={async (request) => {
          const saved = await onSave(request);
          setHead({ revision: saved.headRevision.revision, updatedAt: saved.updatedAt });
          return saved;
        }}
        loadPreview={loadPreview}
        onFullPreview={onFullPreview}
        onReload={async () => undefined}
        onClose={() => undefined}
      />
      <button
        type="button"
        onClick={() => setHead({ revision: 9, updatedAt: '2026-12-16T08:00:00.000Z' })}
      >
        Another officer saves
      </button>
    </DateTimeProvider>
  );
}

function renderGate(
  options: {
    readonly slotId?: string;
    readonly channel?: SlotWizardChannel | null;
    readonly step?: SlotWizardStep;
    readonly preview?: SlotWizardStoredPreview;
  } = {},
): { onSave: SaveDetailSpy; loadPreview: LoadPreviewSpy; onFullPreview: ReturnType<typeof vi.fn> } {
  const onSave = vi.fn(async () => detailAt(SAVED_HEAD)) as unknown as SaveDetailSpy;
  const loadPreview = vi.fn(
    async () => options.preview ?? storedPreview(),
  ) as unknown as LoadPreviewSpy;
  const onFullPreview = vi.fn();
  renderWithProviders(
    <GateHarness
      slotId={options.slotId}
      channel={options.channel}
      step={options.step}
      onSave={onSave}
      loadPreview={loadPreview}
      onFullPreview={onFullPreview}
    />,
  );
  return { onSave, loadPreview, onFullPreview };
}

function renderWizard(
  options: {
    readonly slotId?: string;
    readonly channel?: SlotWizardChannel | null;
    readonly step?: SlotWizardStep;
    readonly onSave?: (request: SlotSaveRequest) => Promise<NotificationTemplateDetail>;
    readonly onReload?: () => Promise<unknown>;
    readonly onClose?: () => void;
    /** `null` is the defaults read still in flight: no cap, no warning. */
    readonly defaults?: NotificationDefaults | null;
  } = {},
): SaveDetailSpy {
  const onSave = vi.fn(async () => detailAt(SAVED_HEAD)) as unknown as SaveDetailSpy;
  const loadPreview = vi.fn(async () => storedPreview()) as unknown as LoadPreviewSpy;
  renderWithProviders(
    <DateTimeProvider>
      <SlotWizardDialog
        open
        target={{
          slotId: options.slotId ?? 'slot_reminder_1',
          channel: options.channel ?? null,
        }}
        schedule={SCHEDULE}
        content={CONTENT}
        defaults={options.defaults === null ? undefined : (options.defaults ?? DEFAULTS)}
        resolvedText="resolves 2026-12-04 09:00 for Sunday Service"
        openedFrom="opened from the Email line"
        initialStep={options.step ?? 'message'}
        storedHead={SAVED_HEAD}
        onSave={options.onSave ?? onSave}
        loadPreview={loadPreview}
        onFullPreview={() => undefined}
        onReload={options.onReload ?? (async () => undefined)}
        onClose={options.onClose ?? (() => undefined)}
      />
    </DateTimeProvider>,
  );
  return options.onSave ? (options.onSave as unknown as SaveDetailSpy) : onSave;
}

function dialog(): HTMLElement {
  return screen.getByRole('dialog');
}

describe('the slot wizard', () => {
  it('opens on the channel the officer came from and names the line', () => {
    renderWizard({ channel: 'whatsapp', step: 'content' });

    expect(screen.getByRole('tab', { name: 'WhatsApp' })).toHaveAttribute('aria-selected', 'true');
    expect(dialog()).toHaveTextContent('opened from the Email line');
    expect(dialog()).toHaveTextContent('1 day before each occurrence');
  });

  it('keeps the Preview step unavailable until this wizard saves the slot', () => {
    renderWizard({ step: 'message' });

    expect(screen.getByRole('button', { name: /Preview/ })).toBeDisabled();
    expect(dialog()).toHaveTextContent('Save the slot first');
  });

  it('counts the SMS body against the defaults cap without warning under it', () => {
    renderWizard({ channel: 'sms', step: 'content' });

    const counter = screen.getByText(/characters · 1 segment/);
    expect(counter.textContent).toMatch(/^\d+ characters · 1 segment/);
    expect(counter.textContent).toContain('the cap is 3');
    expect(counter.textContent).not.toContain('over the cap');
  });

  it('warns when the SMS body runs over the defaults cap', () => {
    renderWizard({ channel: 'sms', step: 'content' });

    fireEvent.change(screen.getByRole('textbox', { name: 'Body' }), {
      target: { value: 'x'.repeat(470) },
    });

    const counter = screen.getByText(/characters · 4 segments/);
    expect(counter.textContent).toContain('the cap is 3');
    expect(counter.textContent).toContain('over the cap');
  });

  it('shows no cap and no warning while the defaults read is in flight', () => {
    renderWizard({ channel: 'sms', step: 'content', defaults: null });

    const counter = screen.getByText(/characters · 1 segment/);
    expect(counter.textContent).not.toContain('the cap is');
    expect(counter.textContent).not.toContain('over the cap');
  });

  it('reads the SMS body in the inbox until the officer customises it', async () => {
    const user = userEvent.setup();
    renderWizard({ channel: 'ussd', step: 'content' });

    const source = screen.getByRole('textbox', { name: "Source · the slot's SMS body" });
    expect(source).toHaveValue('Reminder: Sunday at 09:00.');
    expect(source).toHaveAttribute('readonly');

    await user.click(screen.getByRole('button', { name: 'Customise' }));

    const own = screen.getByRole('textbox', { name: 'Inbox body' });
    expect(own).toHaveValue('Reminder: Sunday at 09:00.');
    expect(own).not.toHaveAttribute('readonly');
  });

  it('renumbers the WhatsApp parameters when one is removed', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({ channel: 'whatsapp', step: 'content' });

    await user.click(screen.getByRole('button', { name: 'Remove parameter 1' }));
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.reminder?.whatsapp).toEqual({
      templateName: 'service_reminder_v1',
      parameterMap: { daysToGo: 1 },
    });
  });

  it('omits a generated alternative, keeps an edited one and omits it again after Regenerate', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({
      slotId: 'slot_announce',
      channel: 'email',
      step: 'content',
    });

    // The Email pane is a lazy chunk, so its first render is async.
    const alternative = await screen.findByRole(
      'textbox',
      { name: 'Plain-text alternative' },
      { timeout: 5000 },
    );
    expect(alternative).toHaveAttribute('readonly');

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    let request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).not.toHaveProperty('bodyText');

    // Saving stays in the wizard on Preview; the next edit is made back on Content.
    await user.click(screen.getByRole('button', { name: /^Content/ }));
    await user.click(screen.getByRole('button', { name: 'Edit the alternative' }));
    const editable = screen.getByRole('textbox', { name: 'Plain-text alternative' });
    await user.clear(editable);
    await user.type(editable, 'Our own wording.');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    request = onSave.mock.calls[1]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).toMatchObject({
      bodyText: 'Our own wording.',
    });

    await user.click(screen.getByRole('button', { name: /^Content/ }));
    await user.click(screen.getByRole('button', { name: 'Regenerate' }));
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(3));
    request = onSave.mock.calls[2]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).not.toHaveProperty('bodyText');
  });

  it('writes the kind payloads when the first slot of a kind is edited', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({ slotId: 'slot_reminder_1', step: 'message' });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.reminder).toBeDefined();
    expect(request.content.slotOverrides).toBeUndefined();
  });

  it('copies every channel into an override when a later slot owns its message', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({ slotId: 'slot_reminder_2', step: 'message' });

    await user.click(screen.getByRole('radio', { name: /Own message/ }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('tab', { name: 'SMS' }));
    const sms = screen.getByRole('textbox', { name: 'Body' });
    await user.clear(sms);
    await user.type(sms, 'Own reminder.');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    // The slot stands alone on every channel it copies.
    expect(request.content.slotOverrides?.slot_reminder_2).toMatchObject({
      sms: { bodyText: 'Own reminder.' },
      whatsapp: {
        templateName: 'service_reminder_v1',
        parameterMap: { eventName: 1, daysToGo: 2 },
      },
    });
    // The kind's own content is untouched: the copy is a copy.
    expect(request.content.kinds.reminder).toMatchObject({
      sms: { bodyText: 'Reminder: Sunday at 09:00.' },
    });
  });

  it('hands the preset anchor and offset to the save', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({ slotId: 'slot_reminder_1', step: 'message' });

    await user.click(screen.getByRole('radio', { name: "At the event's start" }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    expect(request.anchor).toBe('event_start');
    expect(request.offsetMinutes).toBe(0);
  });

  it('keeps the wizard open and the edits when the save fails', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => {
      throw new ApiError(422, 'template_empty (body)', {
        code: 'template_empty',
        detail: 'template_empty',
      });
    });
    renderWizard({ channel: 'sms', step: 'content', onSave });

    const body = screen.getByRole('textbox', { name: 'Body' });
    await user.clear(body);
    await user.type(body, 'A new reminder.');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    expect(await screen.findByText('A message body is empty')).toBeVisible();
    expect(dialog()).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Body' })).toHaveValue('A new reminder.');
  });

  it('refuses to write an inbox body with no SMS body beside it', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({
      slotId: 'slot_reminder_2',
      step: 'message',
    });

    // A later slot that owns its own message, with an inbox body and no SMS
    // body beside it: the server refuses it `422 inbox_without_sms`.
    await user.click(screen.getByRole('radio', { name: /Own message/ }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('tab', { name: 'SMS' }));
    await user.clear(screen.getByRole('textbox', { name: 'Body' }));

    await user.click(screen.getByRole('tab', { name: 'Inbox' }));
    await user.click(screen.getByRole('button', { name: 'Customise' }));
    const own = screen.getByRole('textbox', { name: 'Inbox body' });
    await user.clear(own);
    await user.type(own, 'An inbox body of its own.');

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    expect(await screen.findByText('The inbox needs an SMS body beside it')).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('offers the close-and-reload path when the save is stale', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => {
      throw new ApiError(409, 'The draft moved past the token in If-Match', {
        code: 'template_revision_stale',
        detail: 'The draft moved past the token in If-Match',
      });
    });
    const onReload = vi.fn(async () => undefined);
    const onClose = vi.fn();
    renderWizard({ channel: 'sms', step: 'content', onSave, onReload, onClose });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    // The wizard names the stale refusal in its mapped words, not the server's
    // detail alone, and the only way forward is to re-read the record.
    expect(await screen.findByText('The draft moved since you opened it')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Close and reload' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onReload).toHaveBeenCalledTimes(1));
  });

  it('keeps the wizard open with the edits on a non-stale refusal', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => {
      throw new ApiError(422, 'unknown_variable: {{nope}}', {
        code: 'unknown_variable',
        detail: 'unknown_variable: {{nope}}',
      });
    });
    const onReload = vi.fn(async () => undefined);
    renderWizard({ channel: 'sms', step: 'content', onSave, onReload });

    const body = screen.getByRole('textbox', { name: 'Body' });
    await user.clear(body);
    await user.type(body, 'A new reminder.');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    expect(await screen.findByText('A body uses a variable the message cannot fill')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Close and reload' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Body' })).toHaveValue('A new reminder.');
    expect(onReload).not.toHaveBeenCalled();
  });
});

/**
 * The wizard's **Preview gate** (FR-78, AC-111): the step renders the stored
 * revision only, is entered by **Save and preview**, keeps rendering that
 * revision under a caveat while unsaved edits accrue, and is withdrawn the
 * moment another save moves the stored head.
 */
describe("the wizard's Preview step", () => {
  it('saves from Content, stays open and draws the revision the PUT returned', async () => {
    const user = userEvent.setup();
    const { onSave, loadPreview } = renderGate({ channel: 'sms' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    // The step reads its identity from the PUT's own response, so it asks the
    // read for exactly that revision - never for the head by accident.
    await waitFor(() => expect(loadPreview).toHaveBeenCalledWith(4));
    expect(dialog()).toBeInTheDocument();

    const previewStep = screen.getByRole('button', { name: /^Preview/ });
    expect(previewStep).toHaveAttribute('aria-current', 'step');
    expect(await screen.findByText('The stored SMS body.')).toBeVisible();
    // No caveat: nothing has been edited since the save.
    expect(
      screen.queryByText('Showing the saved revision — your unsaved edits are not in this preview'),
    ).toBeNull();
  });

  it('keeps the stored revision under the caveat when edits follow the save', async () => {
    const user = userEvent.setup();
    const { onSave } = renderGate({ channel: 'sms' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    await screen.findByText('The stored SMS body.');

    // An edit typed after the save never enters the preview.
    await user.click(screen.getByRole('button', { name: /^Content/ }));
    const body = screen.getByRole('textbox', { name: 'Body' });
    await user.clear(body);
    await user.type(body, 'An unsaved edit.');
    await user.click(screen.getByRole('button', { name: /^Preview/ }));

    expect(
      await screen.findByText(
        'Showing the saved revision — your unsaved edits are not in this preview',
      ),
    ).toBeVisible();
    expect(screen.getByText('The stored SMS body.')).toBeVisible();
    expect(screen.queryByText('An unsaved edit.')).toBeNull();
    // The rail marks the step as carrying unsaved edits.
    expect(screen.getByRole('button', { name: /^Preview/ })).toHaveTextContent('unsaved');
  });

  it('withdraws Preview when another save moves the stored head', async () => {
    const user = userEvent.setup();
    renderGate({ channel: 'sms' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await screen.findByText('The stored SMS body.');
    expect(screen.getByRole('button', { name: /^Preview/ })).not.toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Another officer saves' }));

    // The wizard holds a revision that is no longer the stored head: the step is
    // unavailable again and the wizard does not pretend to preview anything.
    expect(screen.getByRole('button', { name: /^Preview/ })).toBeDisabled();
    expect(screen.queryByText('The stored SMS body.')).toBeNull();
    expect(screen.getByRole('button', { name: /^Content/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  it('opens the page preview at this slot and channel from the Full preview door', async () => {
    const user = userEvent.setup();
    const { onFullPreview } = renderGate({ channel: 'sms' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await screen.findByText('The stored SMS body.');

    await user.click(screen.getByRole('button', { name: 'Full preview' }));

    // The channel the officer was editing is carried, so the door names it.
    expect(onFullPreview).toHaveBeenCalledWith({ slotId: 'slot_reminder_1', channel: 'sms' });
  });

  it('passes the channel the officer was on, leaving the fallback to the page dialog', async () => {
    const user = userEvent.setup();
    const { onFullPreview } = renderGate({ channel: 'whatsapp' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    // The stored slot carries Email and SMS only, so WhatsApp has no block.
    expect(await screen.findByText('This slot carries no WhatsApp block.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Full preview' }));

    // The door asks for WhatsApp and hands the page the *requested* channel: the
    // dialog owns the fallback and its caption, so pre-resolving here would make
    // that caption unreachable.
    expect(onFullPreview).toHaveBeenCalledWith({ slotId: 'slot_reminder_1', channel: 'whatsapp' });
  });

  it("renders the slot's branch copy from the read's own slots", async () => {
    const user = userEvent.setup();
    // A revision-anchored slot resolves at the revise instant, whatever else the
    // read carries.
    const base = storedPreview();
    const revisionAnchored: SlotWizardStoredPreview = {
      ...base,
      preview: {
        ...base.preview,
        slots: [
          { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
          { slotId: 'slot_reminder_1', resolvedAt: null, occurrenceCount: null },
        ],
        blocks: base.preview.blocks.map((block) => ({ ...block, anchor: 'revision' as const })),
      },
    };
    renderGate({ channel: 'sms', preview: revisionAnchored });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    expect(await screen.findByText(/resolves at the revise instant/)).toBeVisible();
  });

  it('reads no live instant for an occurrence-anchored slot with a zero count', async () => {
    const user = userEvent.setup();
    const base = storedPreview();
    const noOccurrence: SlotWizardStoredPreview = {
      ...base,
      preview: {
        ...base.preview,
        slots: [
          { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
          { slotId: 'slot_reminder_1', resolvedAt: null, occurrenceCount: 0 },
        ],
        blocks: base.preview.blocks.map((block) => ({
          ...block,
          anchor: 'occurrence_start' as const,
        })),
      },
    };
    renderGate({ channel: 'sms', preview: noOccurrence });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    // The zero count is the read's own answer, not an absence of data: the step
    // says so rather than leaving the caption blank.
    expect(await screen.findByText(/no live occurrence yet/)).toBeVisible();
    expect(screen.queryByText(/live instant/)).toBeNull();
  });

  it('reads the resolved instant and its live-instant count when the slot has them', async () => {
    const user = userEvent.setup();
    renderGate({ channel: 'sms' });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    expect(await screen.findByText(/resolves .* · 4 live instants/)).toBeVisible();
  });

  it('reads the nothing-to-fill-in copy when the stored read has no sample', async () => {
    const user = userEvent.setup();
    const base = storedPreview();
    // Branch (i): the read itself answers that nothing matches the Applies to, so
    // it carries no sample, no slot and no block.
    const noSample: SlotWizardStoredPreview = {
      ...base,
      preview: {
        ...base.preview,
        sampleEventId: null,
        sampleEventTimezone: null,
        slots: [],
        blocks: [],
      },
      sampleName: null,
    };
    renderGate({ channel: 'sms', preview: noSample });

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    // The step says there is nothing to fill in - not that the slot carries no
    // block, which would blame the message for the missing sample.
    expect(await screen.findByText(NO_SAMPLE_COPY)).toBeVisible();
    expect(screen.queryByText(/carries no .* block/)).toBeNull();
  });
});
