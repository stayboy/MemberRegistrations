import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { NotificationPlanSlot, NotificationSuppression } from '../../api/notification-plans';
import { DEFAULT_DATE_TIME_PREFERENCE, formatInstant } from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { SendControlsPanel } from './SendControlsPanel';

/**
 * The Send controls panel (FR-90..FR-94, AC-92; states 49 and 67): the four
 * channel cards with their switches, the live list with Revoke, and the Add
 * control dialog. A switch never edits on its own - it opens the confirmation
 * and only the confirm writes or revokes - and a refusal leaves the switch where
 * the server's live controls put it.
 */
const state = vi.hoisted(() => ({
  createCalls: [] as unknown[],
  revokeCalls: [] as string[],
  refuseCreate: false,
}));

vi.mock('../../api/notification-plans', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plans')>();
  return {
    ...actual,
    createNotificationSuppression: vi.fn(async (_base, _token, _eventId, input) => {
      state.createCalls.push(input);
      if (state.refuseCreate) {
        throw new ApiError(422, 'The control is invalid', {
          status: 422,
          code: 'suppression_invalid',
        });
      }
      return { id: 'new-control' };
    }),
    revokeNotificationSuppression: vi.fn(async (_base, _token, _eventId, id) => {
      state.revokeCalls.push(id);
      return { id, revokedAt: '2026-12-10T10:00:00.000Z' };
    }),
  };
});

const COUNTS = { audience: 150, email: 97, whatsapp: 54, sms: 128, ussd: 128 };

const SLOTS: NotificationPlanSlot[] = [
  {
    slotId: 'slot_reminder_1',
    kind: 'reminder',
    anchor: 'occurrence_start',
    offsetMinutes: -2880,
    sortOrder: 0,
    positionInKind: 1,
    kindCount: 2,
  },
  {
    slotId: 'slot_reminder_2',
    kind: 'reminder',
    anchor: 'occurrence_start',
    offsetMinutes: -1440,
    sortOrder: 1,
    positionInKind: 2,
    kindCount: 2,
  },
];

function suppression(overrides: Partial<NotificationSuppression> = {}): NotificationSuppression {
  return {
    id: 'suppression-1',
    eventId: 'event-1',
    axis: 'channel',
    kind: null,
    positionInKind: null,
    channel: 'sms',
    note: 'SMS budget this month',
    createdBy: 'A. Mensah',
    createdAt: '2026-12-02T14:02:00.000Z',
    revokedBy: null,
    revokedAt: null,
    ...overrides,
  };
}

const onChanged = vi.fn(async () => undefined);

function renderPanel(
  suppressions: readonly NotificationSuppression[] = [],
  slots: readonly NotificationPlanSlot[] = SLOTS,
): void {
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <SendControlsPanel
          eventId="event-1"
          suppressions={suppressions}
          slots={slots}
          counts={COUNTS}
          onChanged={onChanged}
        />
      </DateTimeProvider>
    </ThemeProvider>,
  );
}

describe('SendControlsPanel', () => {
  beforeEach(() => {
    state.createCalls = [];
    state.revokeCalls = [];
    state.refuseCreate = false;
    onChanged.mockClear();
  });

  it('draws the four cards, with the switches reflecting the live controls', async () => {
    renderPanel([suppression()]);

    expect(await screen.findByText('1 live · not yet sent')).toBeInTheDocument();
    expect(screen.getByText('97')).toBeInTheDocument();
    expect(screen.getByText('54')).toBeInTheDocument();
    // SMS and the inbox reach the same audience here, so 128 is drawn twice.
    expect(screen.getAllByText('128')).toHaveLength(2);
    expect(screen.getByText('copies always written')).toBeInTheDocument();
    expect(screen.getByText('suppressed · 0 will send')).toBeInTheDocument();

    expect(screen.getByRole('switch', { name: 'Email sends' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'WhatsApp sends' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'SMS sends' })).not.toBeChecked();
    // The inbox is a readout, never a switch (N-5).
    expect(screen.queryByRole('switch', { name: /Inbox/ })).not.toBeInTheDocument();

    // The live list names the control, its note, its author and instant.
    const list = screen.getByText('Channel · SMS');
    expect(list).toBeInTheDocument();
    expect(screen.getByText('“SMS budget this month”')).toBeInTheDocument();
    expect(
      screen.getByText(
        `A. Mensah · ${formatInstant('2026-12-02T14:02:00.000Z', DEFAULT_DATE_TIME_PREFERENCE)}`,
      ),
    ).toBeInTheDocument();
  });

  it('opens the confirmation on a switch-off and changes nothing on Cancel', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('switch', { name: 'Email sends' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Suppress email?')).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Stops email on every date not yet sent; nothing already sent changes.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Note')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(state.createCalls).toHaveLength(0);
    // The switch is controlled by the live controls, so it never moved.
    expect(screen.getByRole('switch', { name: 'Email sends' })).toBeChecked();
  });

  it('writes a channel suppression with its note only on confirm', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('switch', { name: 'Email sends' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Note'), 'Templates are being reviewed.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Suppress' }));

    await waitFor(() => {
      expect(state.createCalls).toEqual([
        { axis: 'channel', channel: 'email', note: 'Templates are being reviewed.' },
      ]);
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('revokes the channel’s live control when the switch is turned on', async () => {
    renderPanel([suppression()]);
    await userEvent.click(screen.getByRole('switch', { name: 'SMS sends' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Unsuppress SMS?')).toBeInTheDocument();
    // The effect names the live control this act ends; a revoke carries no note.
    expect(
      within(dialog).getByText(/This ends the live SMS control, set by A\. Mensah/),
    ).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Note')).not.toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Unsuppress' }));
    await waitFor(() => {
      expect(state.revokeCalls).toEqual(['suppression-1']);
    });
    expect(state.createCalls).toHaveLength(0);
  });

  it('revokes a live row after its own confirmation', async () => {
    renderPanel([suppression()]);
    await userEvent.click(screen.getByRole('button', { name: 'Revoke' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Revoke this send control?')).toBeInTheDocument();
    expect(within(dialog).getByText(/This ends the Channel · SMS control\./)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke' }));
    await waitFor(() => {
      expect(state.revokeCalls).toEqual(['suppression-1']);
    });
  });

  it('surfaces a 422 and leaves the switch where the server says it is', async () => {
    state.refuseCreate = true;
    renderPanel();
    await userEvent.click(screen.getByRole('switch', { name: 'Email sends' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Suppress' }));

    expect(await screen.findByText('The send control did not change')).toBeInTheDocument();
    expect(screen.getByText(/The control is invalid/)).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Email sends' })).toBeChecked();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('adds a kind control from the dialog’s default axis', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Add control' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Add a send control')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add control' }));

    await waitFor(() => {
      expect(state.createCalls).toEqual([{ axis: 'kind', kind: 'announce' }]);
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('adds a slot control by its kind and 1-based position in that kind', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Add control' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: /Slot/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add control' }));

    await waitFor(() => {
      expect(state.createCalls).toEqual([{ axis: 'slot', kind: 'reminder', positionInKind: 1 }]);
    });
  });

  it('adds a channel control and offers no inbox channel', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Add control' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: /Channel/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add control' }));

    await waitFor(() => {
      expect(state.createCalls).toEqual([{ axis: 'channel', channel: 'email' }]);
    });
    expect(within(dialog).queryByText('Inbox')).not.toBeInTheDocument();
  });

  it('names a slot by the resolver’s 1-based positionInKind, not schedule order', async () => {
    renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Add control' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: /Slot/ }));
    await within(dialog).getByRole('combobox', { name: 'Slot' }).click();
    await screen.findByRole('option', { name: 'Reminder, second in kind' });
    await userEvent.click(screen.getByRole('option', { name: 'Reminder, second in kind' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add control' }));

    await waitFor(() => {
      expect(state.createCalls).toEqual([{ axis: 'slot', kind: 'reminder', positionInKind: 2 }]);
    });
  });
});
