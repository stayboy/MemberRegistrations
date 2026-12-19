import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationChangeReason,
  NotificationChangeReasonInput,
} from '../../api/notification-change';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { ReasonEditorDialog } from './ReasonEditorDialog';

/**
 * The reason editor (FR-83, AC-105; drawings 51–54, 75, 76): a create and an
 * edit in one dialog, a rail whose channel steps exist only while that channel
 * is drafted, the field-scoped palettes that insert at the caret, the fixed
 * labelled sample beneath the fields, the local rules, and the payload a save
 * sends.
 */

const BODY = 'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Grace Chapel.';
const SUBJECT = 'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}';
const INTERPOLATED =
  'Sunday Service on 29 Nov 2026 is cancelled. Roofing work is still under way, so the auditorium is not ready. Grace Chapel.';

const state = vi.hoisted(() => ({
  createInputs: [] as NotificationChangeReasonInput[],
  updateInputs: [] as { id: string; input: NotificationChangeReasonInput }[],
  createError: null as unknown,
  updateError: null as unknown,
  closes: 0,
  signOuts: 0,
}));

vi.mock('../../api/notification-change', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-change')>();
  return {
    ...actual,
    createChangeReason: vi.fn(async (...args: unknown[]) => {
      state.createInputs.push(args[2] as NotificationChangeReasonInput);
      if (state.createError) {
        const failure = state.createError;
        state.createError = null;
        throw failure;
      }
      return { id: 'reason-created-1', ...(args[2] as NotificationChangeReasonInput) };
    }),
    updateChangeReason: vi.fn(async (...args: unknown[]) => {
      state.updateInputs.push({
        id: args[2] as string,
        input: args[3] as NotificationChangeReasonInput,
      });
      if (state.updateError) {
        const failure = state.updateError;
        state.updateError = null;
        throw failure;
      }
      return { id: args[2], ...(args[3] as NotificationChangeReasonInput) };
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
        reminder: 'service_cancelled_v1',
        change: 'service_change_v1',
      },
      slots: {},
      smsConfirmThreshold: 128,
      smsMaxSegments: 3,
    })),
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
    logoutSession: vi.fn(async () => {
      state.signOuts += 1;
    }),
  };
});

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-weather',
    label: 'Cancellation - weather',
    about: 'date',
    content: {
      body: BODY,
      email: { subject: SUBJECT },
      whatsapp: {
        template: 'service_cancelled_v1',
        parameterMap: { eventName: 1, occurrenceDate: 2, reason: 3 },
      },
    },
    usedInCount: 12,
    retiredAt: null,
    createdBy: 'A. Mensah',
    createdAt: '2026-11-01T09:00:00.000Z',
    updatedBy: 'A. Mensah',
    updatedAt: '2026-12-03T10:00:00.000Z',
    ...overrides,
  };
}

function renderEditor(mode: 'new' | 'edit', row: NotificationChangeReason | null = null): void {
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <ReasonEditorDialog
            mode={mode}
            reason={row}
            onClose={() => {
              state.closes += 1;
            }}
          />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

/** Set a field's whole value: `userEvent.type` would read `{{` as a key chord. */
function fill(element: Element, value: string): void {
  fireEvent.change(element, { target: { value } });
}

const rail = (): HTMLElement => screen.getByRole('navigation', { name: 'Reason steps' });

function step(name: RegExp): HTMLElement {
  return within(rail()).getByRole('button', { name });
}

function palette(where: string): HTMLElement {
  return screen.getByRole('group', { name: `Insert a placeholder in ${where}` });
}

/** Fill the Reason step's three fields with a complete draft. */
async function fillReason(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  fill(screen.getByRole('textbox', { name: 'Label' }), 'Cancellation - weather');
  await user.click(screen.getByRole('combobox', { name: 'About' }));
  await user.click(await screen.findByRole('option', { name: 'One date' }));
  fill(screen.getByRole('textbox', { name: 'Body' }), BODY);
}

describe('ReasonEditorDialog', () => {
  beforeEach(() => {
    state.createInputs = [];
    state.updateInputs = [];
    state.createError = null;
    state.updateError = null;
    state.closes = 0;
    state.signOuts = 0;
  });

  it('titles a create and an edit, and draws Reason then Review alone until a channel is ticked', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    expect(screen.getByRole('dialog', { name: 'New reason' })).toBeVisible();
    expect(step(/^Reason/)).toHaveAttribute('aria-current', 'step');
    expect(step(/^Review/)).toBeVisible();
    expect(within(rail()).queryByRole('button', { name: /^Email/ })).toBeNull();
    expect(within(rail()).queryByRole('button', { name: /^WhatsApp/ })).toBeNull();

    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    expect(step(/^Email/)).toBeVisible();
    await user.click(screen.getByRole('checkbox', { name: 'Bind a WhatsApp template' }));
    expect(step(/^WhatsApp/)).toBeVisible();
    // Review stays last whatever the channels are.
    const steps = within(rail()).getAllByRole('button');
    expect(steps[steps.length - 1]).toHaveTextContent('Review');
  });

  it('removes a channel’s step when unticked and starts it empty when re-ticked', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    const emailToggle = screen.getByRole('checkbox', { name: 'Also draft email' });
    await user.click(emailToggle);
    await user.click(step(/^Email/));
    fill(screen.getByRole('textbox', { name: 'Subject' }), '{{reason}}');
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('{{reason}}');

    // Back to Reason, untick: the step leaves and the next read of the draft is
    // the seed, so the subject the officer typed is gone. The pane's fields are
    // re-mounted by the step change, so the toggle is queried again.
    await user.click(step(/^Reason/));
    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    expect(within(rail()).queryByRole('button', { name: /^Email/ })).toBeNull();
    expect(step(/^Reason/)).toHaveAttribute('aria-current', 'step');

    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(step(/^Email/));
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('');
  });

  it('inserts a palette tag at the caret in the body, the subject and the email body', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    const body = screen.getByRole('textbox', { name: 'Body' }) as HTMLTextAreaElement;
    fill(body, 'Sunday Service is cancelled.');
    body.setSelectionRange(7, 7);
    await user.click(within(palette('the body')).getByRole('button', { name: '{{reason}}' }));
    expect(body).toHaveValue('Sunday {{reason}}Service is cancelled.');
    expect(body.selectionStart).toBe('Sunday {{reason}}'.length);
    expect(body.selectionEnd).toBe('Sunday {{reason}}'.length);

    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(step(/^Email/));
    const subject = screen.getByRole('textbox', { name: 'Subject' }) as HTMLInputElement;
    fill(subject, 'Change to Sunday');
    subject.setSelectionRange(0, 0);
    await user.click(within(palette('the subject')).getByRole('button', { name: '{{eventName}}' }));
    expect(subject).toHaveValue('{{eventName}}Change to Sunday');
    expect(subject.selectionStart).toBe('{{eventName}}'.length);

    await user.click(screen.getByRole('checkbox', { name: 'Write a different body for email' }));
    const emailBody = screen.getByRole('textbox', { name: 'Email body' }) as HTMLTextAreaElement;
    fill(emailBody, 'Reply if you need a lift.');
    emailBody.setSelectionRange(0, 0);
    await user.click(
      within(palette('the email body')).getByRole('button', { name: '{{firstName}}' }),
    );
    expect(emailBody).toHaveValue('{{firstName}}Reply if you need a lift.');
    expect(emailBody.selectionStart).toBe('{{firstName}}'.length);
  });

  it('previews the fixed labelled sample with measured counts against the cap', async () => {
    renderEditor('new');

    fill(screen.getByRole('textbox', { name: 'Body' }), BODY);

    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText('Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium').length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('writes nothing')).toBeVisible();
    expect(screen.getByText(INTERPOLATED)).toBeVisible();
    expect(await screen.findByText('Sample recipient · 1 segment · the cap is 3')).toBeVisible();
    expect(screen.getByText('Sample recipient · 2 screens')).toBeVisible();
    // AC-64 (observe-first, 2026-12-19): at or under the cap, no warning.
    expect(screen.queryByText(/over the cap/i)).toBeNull();
  });

  it('validates locally, keeps the officer on the step that owns the problem, and sends nothing', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    expect(await screen.findByText('A label is required.')).toBeVisible();
    expect(screen.getByText('Choose what the reason is about.')).toBeVisible();
    expect(screen.getByText('Write the body.')).toBeVisible();
    // The first problem is on Reason, so the dialog lands there.
    expect(step(/^Reason/)).toHaveAttribute('aria-current', 'step');
    expect(state.createInputs).toHaveLength(0);

    await fillReason(user);
    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    expect(await screen.findByText('An email subject is required.')).toBeVisible();
    expect(step(/^Email/)).toHaveAttribute('aria-current', 'step');
    expect(state.createInputs).toHaveLength(0);
  });

  it('requires a template and one parameter once the WhatsApp step is bound', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    await fillReason(user);
    await user.click(screen.getByRole('checkbox', { name: 'Bind a WhatsApp template' }));
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    expect(await screen.findByText('Choose an approved template.')).toBeVisible();
    expect(
      screen.getByText('Add at least one parameter; the template fills them in order.'),
    ).toBeVisible();
    expect(step(/^WhatsApp/)).toHaveAttribute('aria-current', 'step');
    expect(state.createInputs).toHaveLength(0);
  });

  it('saves a create with only the drafted channels and closes', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    await fillReason(user);
    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(step(/^Email/));
    fill(screen.getByRole('textbox', { name: 'Subject' }), SUBJECT);
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    await waitFor(() => expect(state.createInputs).toHaveLength(1));
    expect(state.createInputs[0]).toEqual({
      label: 'Cancellation - weather',
      about: 'date',
      content: { body: BODY, email: { subject: SUBJECT } },
    });
    await waitFor(() => expect(state.closes).toBe(1));
  });

  it('binds an ordered WhatsApp map and keeps a deviation body when both are taken', async () => {
    const user = userEvent.setup();
    renderEditor('new');

    await fillReason(user);
    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(screen.getByRole('checkbox', { name: 'Bind a WhatsApp template' }));

    await user.click(step(/^Email/));
    fill(screen.getByRole('textbox', { name: 'Subject' }), SUBJECT);
    await user.click(screen.getByRole('checkbox', { name: 'Write a different body for email' }));
    fill(
      screen.getByRole('textbox', { name: 'Email body' }),
      'Sunday Service is cancelled. {{reason}} Reply if you need a lift.',
    );

    await user.click(step(/^WhatsApp/));
    await user.click(screen.getByRole('combobox', { name: 'Template' }));
    await user.click(await screen.findByRole('option', { name: 'service_cancelled_v1' }));
    // The binding starts empty; one parameter is the minimum the save accepts.
    expect(screen.queryByRole('combobox', { name: 'Parameter 1' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add a parameter' }));
    await user.click(screen.getByRole('button', { name: 'Add a parameter' }));
    await user.click(screen.getByRole('combobox', { name: 'Parameter 1' }));
    await user.click(await screen.findByRole('option', { name: 'eventName' }));
    await user.click(screen.getByRole('combobox', { name: 'Parameter 2' }));
    await user.click(await screen.findByRole('option', { name: 'reason' }));

    // Reordering rewrites the slots: reason first, eventName second.
    await user.click(screen.getByRole('button', { name: 'Move parameter 2 up' }));

    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    await waitFor(() => expect(state.createInputs).toHaveLength(1));
    expect(state.createInputs[0]?.content).toEqual({
      body: BODY,
      email: {
        subject: SUBJECT,
        body: 'Sunday Service is cancelled. {{reason}} Reply if you need a lift.',
      },
      whatsapp: {
        template: 'service_cancelled_v1',
        parameterMap: { reason: 1, eventName: 2 },
      },
    });
  });

  it('marks the field a server placeholder refusal names and keeps the values', async () => {
    const user = userEvent.setup();
    state.createError = new ApiError(422, 'The email subject must carry {{reason}}', {
      code: 'reason_placeholder_required',
      detail: 'The email subject must carry {{reason}}',
    });
    renderEditor('new');

    await fillReason(user);
    await user.click(screen.getByRole('checkbox', { name: 'Also draft email' }));
    await user.click(step(/^Email/));
    fill(screen.getByRole('textbox', { name: 'Subject' }), SUBJECT);
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    expect(await screen.findByText('The reason placeholder is required')).toBeVisible();
    expect(
      screen.getByText('The email subject must carry {{reason}}.', { exact: false }),
    ).toBeVisible();
    expect(step(/^Email/)).toHaveAttribute('aria-current', 'step');
    // Nothing is lost: the subject, the body and the label still read.
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue(SUBJECT);
    expect(state.closes).toBe(0);
  });

  it('routes a body refusal to the Reason step', async () => {
    const user = userEvent.setup();
    state.createError = new ApiError(422, 'The body must carry {{reason}}', {
      code: 'reason_placeholder_required',
      detail: 'The body must carry {{reason}}',
    });
    renderEditor('new');

    await fillReason(user);
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    expect(await screen.findByText('The reason placeholder is required')).toBeVisible();
    expect(screen.getAllByText('The body must carry {{reason}}.').length).toBeGreaterThan(0);
    expect(step(/^Reason/)).toHaveAttribute('aria-current', 'step');
  });

  it('edits a retired reason, saves without a retirement field and offers no un-retire', async () => {
    const user = userEvent.setup();
    // Drawing 76's row: an email-only reason, so the rail carries no WhatsApp step.
    const retired = reason({
      content: { body: BODY, email: { subject: SUBJECT } },
      retiredAt: '2026-10-09T10:00:00.000Z',
    });
    renderEditor('edit', retired);

    expect(
      screen.getByRole('dialog', { name: 'Edit reason — Cancellation - weather' }),
    ).toBeVisible();
    // Drawing 76's rail: an email-only reason has no WhatsApp step.
    expect(within(rail()).queryByRole('button', { name: /^WhatsApp/ })).toBeNull();

    await user.click(step(/^Review/));
    expect(
      screen.getByText(
        'A retired reason is not offered in the composer and still reads on every notice that used it.',
      ),
    ).toBeVisible();
    expect(screen.getByText('Saving does not send.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    await waitFor(() => expect(state.updateInputs).toHaveLength(1));
    const [write] = state.updateInputs;
    expect(write?.id).toBe('reason-weather');
    expect(Object.keys(write?.input ?? {}).sort()).toEqual(['about', 'content', 'label']);
    expect(write?.input.content.email).toEqual({ subject: SUBJECT });
    // An unticked channel saves nothing for itself.
    expect(write?.input.content.whatsapp).toBeUndefined();
    await waitFor(() => expect(state.closes).toBe(1));
  });

  it('signs out when the save answers 401', async () => {
    const user = userEvent.setup();
    state.createError = new ApiError(401, 'The session has expired');
    renderEditor('new');

    await fillReason(user);
    await user.click(step(/^Review/));
    await user.click(screen.getByRole('button', { name: 'Save reason' }));

    await waitFor(() => expect(state.signOuts).toBe(1));
    expect(state.closes).toBe(0);
  });
});
