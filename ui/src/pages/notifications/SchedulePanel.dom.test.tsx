import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationTemplateContent,
  NotificationTemplateDetail,
  NotificationTemplateEvent,
  NotificationTemplatePreview,
  NotificationTemplateRevision,
  NotificationTemplateScheduleSlot,
  NotificationTemplateScheduleSlotInput,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import { SchedulePanel } from './SchedulePanel';

/**
 * The schedule panel (FR-70, FR-76, AC-96). The discriminating cases: rows in
 * schedule order with the offset in words and the preview's resolved instant;
 * remove only on a kind's last row; a preset setting the anchor and the offset
 * in one choice; the 20-slot cap; and a failed PUT that leaves the rows as they
 * were while the panel says why.
 */

const EVENTS: readonly NotificationTemplateEvent[] = [
  {
    id: 'event-1',
    eventNo: 'EVT-2026-001',
    name: 'Sunday Service',
    status: 'active',
    nextOccurrence: '2026-12-06T09:00:00.000Z',
  },
];

function slot(
  slotId: string,
  kind: NotificationTemplateScheduleSlot['kind'],
  anchor: NotificationTemplateScheduleSlot['anchor'],
  offsetMinutes: number,
): NotificationTemplateScheduleSlot {
  return { slotId, kind, anchor, offsetMinutes };
}

const CONTENT: NotificationTemplateContent = {
  kinds: {
    announce: {
      email: {
        subject: 'Sunday',
        body: { type: 'doc' },
        bodyText: 'Join us at 09:00 in the Main Hall.',
        bodyTextGenerated: false,
      },
      sms: { bodyText: 'Sunday begins at 09:00.' },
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

function revision(
  schedule: readonly NotificationTemplateScheduleSlot[],
  content: NotificationTemplateContent = CONTENT,
): NotificationTemplateRevision {
  return {
    revision: 3,
    state: 'draft',
    scope: { include: [], exclude: [] },
    schedule,
    content,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-09T10:20:00.000Z',
    publishedBy: null,
    publishedAt: null,
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
  };
}

function detail(
  schedule: readonly NotificationTemplateScheduleSlot[],
  content: NotificationTemplateContent = CONTENT,
): NotificationTemplateDetail {
  const head = revision(schedule, content);
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-09T10:20:00.000Z',
    revisionCount: 3,
    headRevision: head,
    readyRevision: null,
    revisions: [head],
  };
}

const SCHEDULE: readonly NotificationTemplateScheduleSlot[] = [
  slot('slot_announce', 'announce', 'revision', 0),
  slot('slot_reminder_1', 'reminder', 'occurrence_start', -1440),
  slot('slot_reminder_2', 'reminder', 'occurrence_start', -1440),
];

const PREVIEW: NotificationTemplatePreview = {
  revision: 3,
  sampleEventId: 'event-1',
  sampleEventTimezone: 'Africa/Lagos',
  slots: [
    { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
    { slotId: 'slot_reminder_1', resolvedAt: '2026-12-04T09:00:00.000Z', occurrenceCount: 1 },
    { slotId: 'slot_reminder_2', resolvedAt: '2026-12-04T09:00:00.000Z', occurrenceCount: 1 },
  ],
  blocks: [],
  counts: { audience: 0, email: 0, whatsapp: 0, sms: 0, ussd: 0 },
  smsSegmentRange: { min: 0, max: 0 },
};

/**
 * The server derives `slotId` from the kind and its 1-based position in that kind
 * (FR-70), so a content-only save keeps every id - the fixture must mirror that,
 * or the wizard would lose the slot it is standing on.
 */
function withSlotIds(
  schedule: readonly NotificationTemplateScheduleSlotInput[],
): readonly NotificationTemplateScheduleSlot[] {
  const totals = new Map<string, number>();
  for (const entry of schedule) totals.set(entry.kind, (totals.get(entry.kind) ?? 0) + 1);
  const positions = new Map<string, number>();
  return schedule.map((entry) => {
    const next = (positions.get(entry.kind) ?? 0) + 1;
    positions.set(entry.kind, next);
    const suffix = (totals.get(entry.kind) ?? 1) > 1 ? `_${next}` : '';
    return { ...entry, slotId: `slot_${entry.kind}${suffix}` };
  });
}

/** A read as the server would return it after a save: the new schedule with ids. */
function savedDetail(
  base: NotificationTemplateDetail,
  schedule: readonly NotificationTemplateScheduleSlotInput[],
): NotificationTemplateDetail {
  const head = base.headRevision;
  return {
    ...base,
    updatedAt: '2026-12-10T08:00:00.000Z',
    headRevision: {
      ...head,
      revision: head.revision + 1,
      schedule: withSlotIds(schedule),
      updatedAt: '2026-12-10T08:00:00.000Z',
    },
  };
}

const state = vi.hoisted(() => ({
  preview: null as unknown as NotificationTemplatePreview,
  saved: null as unknown as NotificationTemplateDetail,
  saveCalls: [] as unknown[][],
  saveError: null as unknown,
  onSaved: 0,
}));

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    previewNotificationTemplate: vi.fn(async () => state.preview),
    saveNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.saveCalls.push(args);
      if (state.saveError) {
        const failure = state.saveError;
        state.saveError = null;
        throw failure;
      }
      return state.saved;
    }),
  };
});

// The WhatsApp pane's allowlist: the church's defaults, read while the wizard
// is open.
vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => ({
      churchName: 'Grace Chapel',
      whatsappTemplates: {
        announce: 'service_announce_v1',
        reminder: 'service_reminder_v1',
      },
      slots: [],
    })),
  };
});

/**
 * The panel reads the head from its props and re-reads through `onSaved`; the
 * harness stands in for the editor's query cache and applies the read the save
 * produced, exactly as `detailQuery.refetch` would.
 */
function Harness({ initial }: { initial: NotificationTemplateDetail }) {
  const [current, setCurrent] = useState(initial);
  return (
    <DateTimeProvider>
      <SchedulePanel
        templateId={current.id}
        detail={current}
        etag={'"etag-3"'}
        draft={{
          name: current.name,
          description: current.description,
          scope: current.headRevision.scope,
        }}
        events={EVENTS}
        onSaved={async () => {
          state.onSaved += 1;
          setCurrent(state.saved);
        }}
        onOpenFullPreview={() => undefined}
      />
    </DateTimeProvider>
  );
}

function renderPanel(initial: NotificationTemplateDetail = detail(SCHEDULE)): void {
  renderWithProviders(<Harness initial={initial} />);
}

function bodyRows(): HTMLElement[] {
  return screen.getAllByRole('row').slice(1);
}

interface SaveBody {
  readonly schedule: readonly NotificationTemplateScheduleSlotInput[];
  readonly content: NotificationTemplateContent & {
    readonly slotOverrides?: Readonly<Record<string, unknown>>;
  };
  readonly name: string;
  readonly description: string;
}

function savedBody(callIndex = 0): SaveBody {
  const [, , , body] = state.saveCalls[callIndex] as [
    string,
    string,
    string,
    Record<string, unknown>,
  ];
  return body as unknown as SaveBody;
}

describe('SchedulePanel', () => {
  beforeEach(() => {
    state.preview = PREVIEW;
    state.saved = detail(SCHEDULE);
    state.saveCalls = [];
    state.saveError = null;
    state.onSaved = 0;
  });

  it('renders the rows in schedule order with the words and the resolved instants', async () => {
    renderPanel();

    // The first resolved instant waits on the read; the words do not.
    expect(await screen.findAllByText('1 day before each occurrence')).toHaveLength(2);
    expect(await screen.findByText('resolves at the revise instant')).toBeVisible();

    const rows = bodyRows();
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText('Announce')).toBeVisible();
    expect(within(rows[1]!).getByText('Reminder')).toBeVisible();
    expect(within(rows[2]!).getByText('Reminder')).toBeVisible();

    // AC-96: the revision anchor reads as the act of revising, and each
    // occurrence-anchored row names the instant it resolves for a real event.
    expect(within(rows[0]!).getByText('when the template is revised')).toBeVisible();
    expect(within(rows[0]!).getByText('resolves at the revise instant')).toBeVisible();
    expect(within(rows[1]!).getByText(/^resolves .+ for Sunday Service$/)).toHaveTextContent(
      '2026',
    );

    // A later slot of a kind carries the inherited mark on both its channels.
    expect(within(rows[2]!).getAllByText('Inherits the first Reminder')).toHaveLength(2);
    expect(within(rows[2]!).getByText('from SMS')).toBeVisible();
    expect(within(rows[1]!).getByText('Reminder: Sunday at 09:00.')).toBeVisible();
    expect(
      within(rows[1]!).getByText('service_reminder_v1 · {{eventName}}, {{daysToGo}}'),
    ).toBeVisible();
    expect(screen.getByText('3 of 20 slots · 2 kinds · 1 inherits')).toBeVisible();
  });

  it('offers remove on a kind’s last row only', async () => {
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    const announce = screen.getByRole('button', {
      name: 'Remove slot 1, Announce when the template is revised',
    });
    const firstReminder = screen.getByRole('button', {
      name: 'Remove slot 2, Reminder 1 day before each occurrence',
    });
    const lastReminder = screen.getByRole('button', {
      name: 'Remove slot 3, Reminder 1 day before each occurrence',
    });

    expect(announce).toBeEnabled();
    expect(firstReminder).toBeDisabled();
    expect(lastReminder).toBeEnabled();
  });

  it('removes a kind’s last slot through the PUT and drops its override', async () => {
    const user = userEvent.setup();
    const overridden: NotificationTemplateContent = {
      ...CONTENT,
      slotOverrides: { slot_reminder_2: { sms: { bodyText: 'Own reminder.' } } },
    };
    const initial = detail(
      [
        slot('slot_reminder_1', 'reminder', 'occurrence_start', -1440),
        slot('slot_reminder_2', 'reminder', 'occurrence_start', -1440),
      ],
      overridden,
    );
    state.saved = savedDetail(initial, [
      { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
    ]);
    renderPanel(initial);

    await user.click(
      await screen.findByRole('button', {
        name: 'Remove slot 2, Reminder 1 day before each occurrence',
      }),
    );

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    const body = savedBody();
    expect(body.schedule).toEqual([
      { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
    ]);
    // An override naming a slot the schedule no longer carries is refused at save.
    expect(body.content.slotOverrides).toEqual({});
    expect(state.onSaved).toBe(1);
    await waitFor(() => expect(bodyRows()).toHaveLength(1));
  });

  it('appends at the event’s start and PUTs before the row is editable', async () => {
    const user = userEvent.setup();
    const appended = [
      ...SCHEDULE.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes })),
      { kind: 'reminder' as const, anchor: 'event_start' as const, offsetMinutes: 0 },
    ];
    state.saved = savedDetail(detail(SCHEDULE), appended);
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Add a slot' }));
    await user.click(await screen.findByRole('button', { name: 'Add slot' }));

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    const [, , id, body, ifMatch] = state.saveCalls[0] as [
      string,
      string,
      string,
      Record<string, unknown>,
      string,
    ];
    expect(id).toBe('template-1');
    expect(ifMatch).toBe('"etag-3"');
    expect(body.name).toBe('Sunday reminder');
    expect(body.description).toBe('Sunday service run-up');
    const schedule = body.schedule as readonly NotificationTemplateScheduleSlotInput[];
    expect(schedule).toHaveLength(4);
    expect(schedule[3]).toEqual({ kind: 'reminder', anchor: 'event_start', offsetMinutes: 0 });
    // The echoed write maps the read's slots down to the strict write shape.
    expect(schedule[0]).toEqual({ kind: 'announce', anchor: 'revision', offsetMinutes: 0 });
    expect(body.content).toEqual(CONTENT);

    expect(state.onSaved).toBe(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      screen.getByRole('button', { name: 'Remove slot 4, Reminder at the event' }),
    ).toBeEnabled();
  });

  it('sets the anchor and the offset from one preset, and disables Add outside ±14 days', async () => {
    const user = userEvent.setup();
    const appended = [
      ...SCHEDULE.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes })),
      { kind: 'reminder' as const, anchor: 'occurrence_start' as const, offsetMinutes: -10080 },
    ];
    state.saved = savedDetail(detail(SCHEDULE), appended);
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Add a slot' }));
    await user.click(screen.getByRole('radio', { name: '1 week before each occurrence' }));

    // A preset writes the anchor and both offset fields in one choice (FR-70).
    expect(screen.getByRole('combobox', { name: 'Anchor' })).toHaveTextContent(
      "Each occurrence's start",
    );
    expect(screen.getByRole('spinbutton', { name: 'Offset in minutes' })).toHaveValue(-10080);

    // The ±20160-minute bound disables the verb rather than letting save refuse it.
    const offset = screen.getByRole('spinbutton', { name: 'Offset in minutes' });
    await user.clear(offset);
    await user.type(offset, '20161');
    expect(screen.getByRole('button', { name: 'Add slot' })).toBeDisabled();
    expect(screen.getByText(/Whole minutes within -20160 to 20160/)).toBeVisible();

    await user.click(screen.getByRole('radio', { name: '1 week before each occurrence' }));
    const addButton = screen.getByRole('button', { name: 'Add slot' });
    expect(addButton).toBeEnabled();
    await user.click(addButton);

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    const schedule = savedBody().schedule;
    expect(schedule[schedule.length - 1]).toEqual({
      kind: 'reminder',
      anchor: 'occurrence_start',
      offsetMinutes: -10080,
    });
  });

  it('disables Add at the 20-slot cap', async () => {
    const capped = Array.from({ length: 20 }, (_, index) =>
      slot(`slot_${index}`, 'announce', 'event_start', index),
    );
    state.preview = { ...PREVIEW, slots: [] };
    renderPanel(detail(capped));

    await screen.findByText('20 of 20 slots · 1 kind · 19 inherit');
    expect(screen.getByRole('button', { name: 'Add a slot' })).toBeDisabled();
  });

  it('leaves the rows unchanged and says why when the PUT fails', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    state.saveError = new ApiError(422, 'slot_override_invalid (slot slot_reminder_2)', {
      code: 'slot_override_invalid',
      detail: 'slot_override_invalid (slot slot_reminder_2)',
    });

    await user.click(screen.getByRole('button', { name: 'Add a slot' }));
    await user.click(screen.getByRole('button', { name: 'Add slot' }));

    expect(await screen.findByText('A slot override does not match its slot')).toBeVisible();
    expect(screen.getByText('3 of 20 slots · 2 kinds · 1 inherits')).toBeVisible();
    expect(bodyRows()).toHaveLength(3);
    expect(state.onSaved).toBe(0);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers Reload on a stale PUT and re-reads the server rows', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    state.saveError = new ApiError(409, 'The draft moved past the token in If-Match', {
      code: 'template_revision_stale',
      detail: 'The draft moved past the token in If-Match',
    });
    // The re-read answers with the same head, so the rows stay the server's read.
    state.saved = detail(SCHEDULE);

    await user.click(screen.getByRole('button', { name: 'Add a slot' }));
    await user.click(screen.getByRole('button', { name: 'Add slot' }));

    // A stale answer is never a Dismiss: the only way forward is a fresh read.
    expect(await screen.findByText('The draft moved since you opened it')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Reload' }));

    await waitFor(() => expect(state.onSaved).toBe(1));
    await waitFor(() =>
      expect(screen.queryByText('The draft moved since you opened it')).toBeNull(),
    );
    expect(bodyRows()).toHaveLength(3);
  });

  it('opens the wizard on the channel a line names', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    await user.click(screen.getByRole('button', { name: 'SMS: Reminder: Sunday at 09:00.' }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'SMS' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('dialog')).toHaveTextContent('opened from the SMS line');
  });

  it('opens the wizard on the Message step from the row’s Edit', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    await user.click(
      screen.getByRole('button', {
        name: 'Edit slot 2, Reminder 1 day before each occurrence',
      }),
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save and preview' })).toBeNull();
  });

  it('writes the wizard’s slot and its content in one PUT', async () => {
    const user = userEvent.setup();
    state.saved = savedDetail(
      detail(SCHEDULE),
      SCHEDULE.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes })),
    );
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    await user.click(screen.getByRole('button', { name: 'SMS: Reminder: Sunday at 09:00.' }));
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    const body = savedBody();
    expect(body.schedule).toHaveLength(3);
    expect(body.content).toEqual(CONTENT);
    expect(state.onSaved).toBe(1);
    // Save and preview writes and stays: the wizard lands on the stored revision.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Preview/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  it('writes the preset the wizard chose into the saved schedule', async () => {
    const user = userEvent.setup();
    state.saved = savedDetail(
      detail(SCHEDULE),
      SCHEDULE.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes })),
    );
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    await user.click(
      screen.getByRole('button', {
        name: 'Edit slot 2, Reminder 1 day before each occurrence',
      }),
    );
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('radio', { name: "At the event's start" }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    expect(savedBody().schedule[1]).toEqual({
      kind: 'reminder',
      anchor: 'event_start',
      offsetMinutes: 0,
    });
  });

  it('keeps the wizard open when the write fails', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    state.saveError = new ApiError(422, 'template_empty (body)', {
      code: 'template_empty',
      detail: 'template_empty (body)',
    });

    await user.click(screen.getByRole('button', { name: 'SMS: Reminder: Sunday at 09:00.' }));
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: 'Save and preview' }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('A message body is empty')).toBeVisible();
    expect(state.onSaved).toBe(0);
  });

  it('counts the body names the revision’s kinds can use', async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText('resolves at the revise instant');

    expect(screen.getByRole('tab', { name: 'Slots 3' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Variables 16' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Variables 16' }));

    expect(await screen.findByText('{{firstName}}')).toBeVisible();
    expect(screen.getByText('{{reminderNumber}}')).toBeVisible();
    expect(screen.getByText('{{reminderCount}}')).toBeVisible();
    // The reference names the flier's own variable in its caption alone.
    expect(screen.getByText(/flierUrl/)).toBeVisible();
  });

  it('hides the reminder counters without a reminder slot', async () => {
    const user = userEvent.setup();
    renderPanel(detail([slot('slot_announce', 'announce', 'revision', 0)]));
    await screen.findByText('resolves at the revise instant');

    expect(screen.getByRole('tab', { name: 'Variables 14' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Variables 14' }));

    expect(await screen.findByText('{{firstName}}')).toBeVisible();
    expect(screen.queryByText('{{reminderNumber}}')).toBeNull();
    expect(screen.queryByText('{{reminderCount}}')).toBeNull();
  });
});
