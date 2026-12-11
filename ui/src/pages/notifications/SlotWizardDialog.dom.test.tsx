import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationTemplateContent,
  NotificationTemplateScheduleSlot,
} from '../../api/notification-templates';
import { renderWithProviders } from '../../test/render';
import {
  SlotWizardDialog,
  type SlotSaveRequest,
  type SlotWizardChannel,
  type SlotWizardStep,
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
};

type SaveSpy = ReturnType<typeof vi.fn<(request: SlotSaveRequest) => Promise<void>>>;

function renderWizard(
  options: {
    readonly slotId?: string;
    readonly channel?: SlotWizardChannel | null;
    readonly step?: SlotWizardStep;
    readonly onSave?: (request: SlotSaveRequest) => Promise<void>;
    readonly onReload?: () => Promise<unknown>;
    readonly onClose?: () => void;
  } = {},
): SaveSpy {
  const onSave = vi.fn(async () => undefined) as unknown as SaveSpy;
  renderWithProviders(
    <SlotWizardDialog
      open
      target={{
        slotId: options.slotId ?? 'slot_reminder_1',
        channel: options.channel ?? null,
      }}
      schedule={SCHEDULE}
      content={CONTENT}
      defaults={DEFAULTS}
      resolvedText="resolves 2026-12-04 09:00 for Sunday Service"
      openedFrom="opened from the Email line"
      initialStep={options.step ?? 'message'}
      onSave={options.onSave ?? onSave}
      onReload={options.onReload ?? (async () => undefined)}
      onClose={options.onClose ?? (() => undefined)}
    />,
  );
  return onSave;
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

  it('keeps the Preview step disabled and says the sample render is later', () => {
    renderWizard({ step: 'message' });

    expect(screen.getByRole('button', { name: /Preview/ })).toBeDisabled();
    expect(dialog()).toHaveTextContent('the sample render comes with U1b-2');
  });

  it('counts the SMS body without stating a limit', () => {
    renderWizard({ channel: 'sms', step: 'content' });

    // The counter is the measured count and nothing else: no cap, no "of N".
    const counter = screen.getByText(/characters · 1 segment/);
    expect(counter.textContent).toMatch(/^\d+ characters · 1 segment/);
    expect(counter.textContent).not.toMatch(/limit|of \d/);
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
    await user.click(screen.getByRole('button', { name: 'Save' }));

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

    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    let request = onSave.mock.calls[0]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).not.toHaveProperty('bodyText');

    await user.click(screen.getByRole('button', { name: 'Edit the alternative' }));
    const editable = screen.getByRole('textbox', { name: 'Plain-text alternative' });
    await user.clear(editable);
    await user.type(editable, 'Our own wording.');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    request = onSave.mock.calls[1]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).toMatchObject({
      bodyText: 'Our own wording.',
    });

    await user.click(screen.getByRole('button', { name: 'Regenerate' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(3));
    request = onSave.mock.calls[2]?.[0] as SlotSaveRequest;
    expect(request.content.kinds.announce?.email).not.toHaveProperty('bodyText');
  });

  it('writes the kind payloads when the first slot of a kind is edited', async () => {
    const user = userEvent.setup();
    const onSave = renderWizard({ slotId: 'slot_reminder_1', step: 'message' });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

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
    await user.click(screen.getByRole('button', { name: 'Save' }));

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
    await user.click(screen.getByRole('button', { name: 'Save' }));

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
    await user.click(screen.getByRole('button', { name: 'Save' }));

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

    await user.click(screen.getByRole('button', { name: 'Save' }));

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

    await user.click(screen.getByRole('button', { name: 'Save' }));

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
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('A body uses a variable the message cannot fill')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Close and reload' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Body' })).toHaveValue('A new reminder.');
    expect(onReload).not.toHaveBeenCalled();
  });
});
