import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { EventItem } from '../../api/events';
import type {
  NotificationTemplateDetail,
  NotificationTemplateRevision,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { TemplateEditorPage } from './TemplateEditorPage';

/**
 * The record editor (FR-76, FR-87, FR-89; FR-9a's head). The discriminating
 * cases: the save carries the read's `If-Match` and echoes the untouched
 * schedule and content (the update replaces the whole revision), a `409
 * template_revision_stale` shows one **Reload** that re-reads and discards the
 * typed edits, `Publish` exists only on a draft head, and the `tag` target is
 * present but disabled with its separate-round note.
 */

function revision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 3,
    state: 'ready',
    scope: {
      include: [{ type: 'period', id: 'per-communion', label: 'Communion Week' }],
      exclude: [],
    },
    schedule: [{ slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: { kinds: { announce: { sms: { bodyText: 'Hello {{firstName}}' } } } },
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    publishedBy: 'officer_ada',
    publishedAt: '2026-12-05T10:20:00.000Z',
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
    ...overrides,
  };
}

function detail(overrides: Partial<NotificationTemplateDetail> = {}): NotificationTemplateDetail {
  const head = revision();
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    revisionCount: 3,
    headRevision: head,
    readyRevision: head,
    revisions: [head],
    ...overrides,
  };
}

/** The publish preview the dialog reads for the fixture draft. */
function publishPreview(overrides: Record<string, unknown> = {}) {
  return {
    templateId: 'template-1',
    draftRevision: 3,
    baselineRevision: 2,
    unchanged: false,
    summary:
      'Applies to\n- Weekday Sunday — added\n\nSchedule\n- Reminder, 2 days before each occurrence — added',
    sections: [
      { id: 'applies-to', title: 'Applies to', lines: ['Weekday Sunday — added'] },
      {
        id: 'schedule',
        title: 'Schedule',
        lines: ['Reminder, 2 days before each occurrence — added'],
      },
    ],
    inForce: {
      total: 4,
      byRevision: [
        { revision: 2, count: 3 },
        { revision: 1, count: 1 },
      ],
    },
    ...overrides,
  };
}

const state = vi.hoisted(() => ({
  current: null as unknown as NotificationTemplateDetail,
  etag: '"etag-3"' as string | null,
  reads: 0,
  /** When set, the detail read waits on it, so a test can observe the pre-read page. */
  readGate: null as Promise<void> | null,
  saveCalls: [] as unknown[][],
  createCalls: [] as unknown[][],
  defaultsSlots: [] as { kind: string; anchor: string; offsetMinutes: number }[],
  defaultsError: null as unknown,
  publishCalls: 0,
  publishArgs: [] as unknown[][],
  publishError: null as unknown,
  preview: null as unknown,
  previewError: null as unknown,
  previewCalls: 0,
  saveError: null as unknown,
  /** The rail's in-force read; null keeps the honest empty state. */
  inForce: null as {
    items: readonly {
      eventId: string;
      eventName: string;
      eventStatus: 'draft' | 'active' | 'archived';
      revision: number;
      inForceSince: string;
    }[];
    total: number;
    olderRevisionCount: number;
    nextCursor?: string;
  } | null,
  inForceError: null as unknown,
}));

/** The church's preset schedule the create copies into its revision 1. */
const DEFAULT_SLOTS: readonly { kind: string; anchor: string; offsetMinutes: number }[] = [
  { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -60 },
];

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    getNotificationTemplate: vi.fn(async () => {
      state.reads += 1;
      if (state.readGate) await state.readGate;
      return { detail: state.current, etag: state.etag };
    }),
    listNotificationTemplateEvents: vi.fn(async () => ({ items: [], total: 0 })),
    getNotificationTemplateInForce: vi.fn(async () => {
      if (state.inForceError) {
        const failure = state.inForceError;
        state.inForceError = null;
        throw failure;
      }
      return state.inForce ?? { items: [], total: 0, olderRevisionCount: 0 };
    }),
    saveNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.saveCalls.push(args);
      if (state.saveError) {
        const failure = state.saveError;
        state.saveError = null;
        throw failure;
      }
      return state.current;
    }),
    createNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.createCalls.push(args);
      return state.current;
    }),
    publishNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.publishCalls += 1;
      state.publishArgs.push(args);
      if (state.publishError) {
        const failure = state.publishError;
        state.publishError = null;
        throw failure;
      }
      return state.current;
    }),
    getNotificationTemplatePublishPreview: vi.fn(async () => {
      state.previewCalls += 1;
      if (state.previewError) {
        const failure = state.previewError;
        state.previewError = null;
        throw failure;
      }
      return state.preview;
    }),
    archiveNotificationTemplate: vi.fn(async () => state.current),
    previewNotificationTemplate: vi.fn(async () => ({
      revision: 3,
      sampleEventId: null,
      sampleEventTimezone: null,
      slots: [],
      blocks: [],
      counts: { audience: 0, email: 0, whatsapp: 0, sms: 0, ussd: 0 },
      smsSegmentRange: { min: 0, max: 0 },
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
  };
});

// The create reads the church defaults first: its preset schedule is revision
// 1's schedule, and a failed read must abort before any POST.
vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => {
      if (state.defaultsError) {
        const failure = state.defaultsError;
        state.defaultsError = null;
        throw failure;
      }
      return {
        churchName: 'Grace Chapel',
        whatsappTemplates: {},
        slots: state.defaultsSlots,
      };
    }),
  };
});

// The dialog starts on Event (as the mock draws it), so opening it reads the
// event list; the period catalogue is read only when Period is chosen.
vi.mock('../../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/events')>();
  return {
    ...actual,
    listEvents: vi.fn(async () => [SCOPE_EVENT]),
    listEventPeriods: vi.fn(async () => []),
  };
});

// The dialog's other two candidate sources; the page never reads them itself.
vi.mock('../../api/audiences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/audiences')>();
  return { ...actual, listAudiences: vi.fn(async () => []) };
});

function eventItem(id: string, name: string, startDate: string): EventItem {
  return {
    id,
    eventNo: null,
    name,
    seriesId: null,
    startDate,
    timezone: 'Africa/Accra',
    status: 'active',
    sessions: [],
    ministry: null,
    endDate: startDate,
    startTime: '10:00',
    endTime: '11:30',
    venueType: 'auditorium',
    venueName: 'Main Hall',
    description: null,
    source: 'manual',
    tracksMembers: true,
    presbyterOnly: false,
    offerings: [],
    stats: {
      attachedEvents: 0,
      pledgedMinor: 0,
      paidMinor: 0,
      pendingMinor: 0,
      honorRate: 0,
      contributionCount: 0,
    },
  };
}

const SCOPE_EVENT = eventItem('evt-carols', 'Carols by Candlelight', '2026-12-24');

function renderEditor(id: string | null) {
  return renderWithProviders(
    <MemoryRouter
      initialEntries={[id ? `/notifications/templates/${id}` : '/notifications/templates/new']}
    >
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/notifications/templates/new" element={<TemplateEditorPage />} />
            <Route path="/notifications/templates/:id" element={<TemplateEditorPage />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('TemplateEditorPage', () => {
  beforeEach(() => {
    state.current = detail();
    state.etag = '"etag-3"';
    state.reads = 0;
    state.readGate = null;
    state.saveCalls = [];
    state.createCalls = [];
    state.defaultsSlots = DEFAULT_SLOTS.map((slot) => ({ ...slot }));
    state.defaultsError = null;
    state.publishCalls = 0;
    state.publishArgs = [];
    state.publishError = null;
    state.preview = publishPreview();
    state.previewError = null;
    state.previewCalls = 0;
    state.saveError = null;
    state.inForce = null;
    state.inForceError = null;
  });

  it('holds the form until the read resolves, then seeds the fields once', async () => {
    let release!: () => void;
    state.readGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    renderEditor('template-1');

    // No field paints before its seed: the page shows the read's spinner only.
    expect(await screen.findByText('Loading the template…')).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Description' })).toBeNull();

    release();

    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue('Sunday reminder');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'Sunday service run-up',
    );
  });

  it('loads the record, its Applies to, and no Publish on a ready head', async () => {
    renderEditor('template-1');

    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue('Sunday reminder');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'Sunday service run-up',
    );
    expect(screen.getByText('Period: Communion Week')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    // A ready head has two verbs, so they live in the one `Actions` menu.
    expect(screen.getByRole('button', { name: 'Actions' })).toBeVisible();
  });

  it("saves with the read's If-Match and echoes the untouched schedule and content", async () => {
    const user = userEvent.setup();
    renderEditor('template-1');

    const name = await screen.findByRole('textbox', { name: 'Name' });
    await user.clear(name);
    await user.type(name, 'Sunday reminder II');

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Save draft' }));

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
    expect(body.name).toBe('Sunday reminder II');
    // The update replaces the whole revision, so both parts travel back:
    // the slot without its server-assigned id, and the content verbatim.
    expect(body.schedule).toEqual([{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }]);
    expect(body.content).toEqual(state.current.headRevision.content);
    expect((body.scope as { include: unknown[] }).include).toHaveLength(1);
  });

  it('shows Reload on a stale save, and Reload discards the typed edits', async () => {
    const user = userEvent.setup();
    renderEditor('template-1');

    const name = await screen.findByRole('textbox', { name: 'Name' });
    await user.clear(name);
    await user.type(name, 'Typed and lost');

    state.saveError = new ApiError(409, 'The draft moved past the token in If-Match', {
      code: 'template_revision_stale',
    });

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Save draft' }));

    expect(await screen.findByText('The draft moved since you opened it')).toBeVisible();

    // The next read is the other officer's write; Reload lands it and drops the typing.
    state.current = detail({
      name: 'Sunday reminder (server)',
      updatedAt: '2026-12-09T08:00:00.000Z',
    });
    await user.click(screen.getByRole('button', { name: 'Reload' }));

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Sunday reminder (server)'),
    );
    expect(state.reads).toBeGreaterThan(1);
  });

  it('renders Publish only on a draft head, and publishes through the dialog', async () => {
    const draft = revision({ state: 'draft' });
    const ready = revision({ revision: 2 });
    state.current = detail({
      headRevision: draft,
      readyRevision: ready,
      revisions: [draft, ready],
    });
    const user = userEvent.setup();
    renderEditor('template-1');

    const verb = await screen.findByRole('button', { name: 'Publish' });
    await user.click(verb);

    // The dialog reads the compiled summary: the sections and the consequence
    // counts, with the no-plans branch never shown here.
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(await within(dialog).findByText('Schedule')).toBeVisible();
    expect(
      within(dialog).getByText(
        '4 plans keep their frozen revision until re-frozen: 3 at r2, 1 at r1.',
      ),
    ).toBeVisible();

    const confirm = within(dialog).getByRole('button', { name: 'Publish' });
    expect(confirm).toBeDisabled();

    // Whitespace is blank; a real reason enables the verb, and the wire carries
    // the trimmed reason with the read's If-Match token.
    await user.type(within(dialog).getByLabelText('Why this revision?'), '   ');
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByLabelText('Why this revision?'), 'A reason for r3   ');
    expect(confirm).toBeEnabled();
    await user.click(confirm);

    await waitFor(() => expect(state.publishArgs).toHaveLength(1));
    expect(state.publishArgs[0]![3]).toEqual({ publishReason: 'A reason for r3' });
    expect(state.publishArgs[0]![4]).toBe('"etag-3"');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('draws the page-level strip with the three Title Case counts and switches panes', async () => {
    const head = revision({
      revision: 4,
      state: 'draft',
      publishedAt: null,
      updatedAt: '2026-12-01T10:40:00.000Z',
      schedule: [
        { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        {
          slotId: 'slot_reminder',
          kind: 'reminder',
          anchor: 'occurrence_start',
          offsetMinutes: -1440,
        },
      ],
    });
    const ready = revision({ revision: 3, state: 'ready' });
    const superseded = revision({ revision: 2, state: 'superseded' });
    state.current = detail({
      revisionCount: 4,
      headRevision: head,
      readyRevision: ready,
      revisions: [head, ready, superseded],
    });
    const user = userEvent.setup();
    renderEditor('template-1');

    // The strip is the page's, and Schedule is the pane it opens on: the tab's
    // label is the cased phrase and the count follows it (P-4).
    const scheduleTab = await screen.findByRole('tab', { name: 'Schedule 2' });
    expect(scheduleTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Content Variables 16' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Revisions 3' })).toBeVisible();

    const schedulePane = screen.getByRole('tabpanel', { name: 'Schedule 2' });
    expect(within(schedulePane).getByText('2 of 20 slots · 2 kinds · 0 inherit')).toBeVisible();
    expect(within(schedulePane).getByRole('button', { name: 'Add a slot' })).toBeVisible();
    expect(within(schedulePane).getByRole('table', { name: 'Slots' })).toBeVisible();
    // The rail's save footnote moved to the pane's foot.
    expect(within(schedulePane).getByText(/A save writes a draft/)).toBeVisible();

    // Content Variables is the whole reference in a card of its own, not a
    // second tab inside the schedule panel.
    await user.click(screen.getByRole('tab', { name: 'Content Variables 16' }));
    const variablesPane = await screen.findByRole('tabpanel', { name: 'Content Variables 16' });
    expect(within(variablesPane).getByText('16 names · 2 groups')).toBeVisible();
    expect(within(variablesPane).getByText('{{firstName}}')).toBeVisible();
    expect(within(variablesPane).getByText('{{reminderNumber}}')).toBeVisible();
    expect(within(variablesPane).getByText('{{reminderCount}}')).toBeVisible();
    // The reference names the flier's own variable in its caption alone.
    expect(within(variablesPane).getByText(/flierUrl/)).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Revisions 3' }));
    const revisionsPane = await screen.findByRole('tabpanel', { name: 'Revisions 3' });
    expect(within(revisionsPane).getByText('3 revisions · newest first')).toBeVisible();
    expect(
      within(revisionsPane).getByRole('table', {
        name: "The template's revisions, newest first",
      }),
    ).toBeVisible();

    // The plan line under the title states the draft/serving pair.
    expect(screen.getByText('r4 · draft')).toBeVisible();
    expect(screen.getByText('r3 · ready is serving until r4 is published')).toBeVisible();
  });

  it('leaves Matching events and In force in the rail, with no Revisions disclosure', async () => {
    renderEditor('template-1');
    await screen.findByRole('textbox', { name: 'Name' });

    // The history is a pane now: the rail carries no disclosure for it.
    expect(screen.queryByRole('button', { name: /^Revisions/ })).toBeNull();
    // Both rail panels remain; matching events is the read-only preview.
    expect(screen.getByRole('region', { name: 'Matching events' })).toBeVisible();
    expect(await screen.findByText('No event matches this Applies to yet.')).toBeVisible();
    expect(screen.getByRole('button', { name: /^In force/ })).toBeVisible();
  });

  it('states the frozen plan count on the Revisions card, and nothing on a failed read', async () => {
    state.inForce = {
      items: [
        {
          eventId: 'event-1',
          eventName: 'Sunday Service',
          eventStatus: 'active',
          revision: 3,
          inForceSince: '2026-11-18T09:00:00.000Z',
        },
        {
          eventId: 'event-2',
          eventName: 'Youth Night',
          eventStatus: 'active',
          revision: 2,
          inForceSince: '2026-11-21T09:00:00.000Z',
        },
      ],
      total: 2,
      olderRevisionCount: 1,
    };
    const user = userEvent.setup();
    const view = renderEditor('template-1');

    await user.click(await screen.findByRole('tab', { name: 'Revisions 1' }));
    expect(await screen.findByText('frozen by 2 plans')).toBeVisible();
    // The plan line counts the same read.
    expect(screen.getByText('2 plans frozen: 1 at r3, 1 still at r2')).toBeVisible();
    view.unmount();

    state.inForceError = new ApiError(500, 'The in-force read failed.');
    renderEditor('template-1');

    await user.click(await screen.findByRole('tab', { name: 'Revisions 1' }));
    expect(await screen.findByText('1 revision · newest first')).toBeVisible();
    // A failed read never becomes a zero.
    expect(screen.queryByText(/^frozen by/)).toBeNull();
    expect(screen.queryByText(/plans frozen/)).toBeNull();
  });

  it('opens the two-pane picker on Event, with Tag present, disabled and explained', async () => {
    const user = userEvent.setup();
    renderEditor('template-1');

    await screen.findByRole('textbox', { name: 'Name' });
    await user.click(screen.getByRole('button', { name: 'Add include' }));

    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });
    expect(within(dialog).getByRole('option', { name: 'Event' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByText('Choose an event')).toBeVisible();

    const tag = within(dialog).getByRole('option', { name: /^Tag/ });
    expect(tag).toHaveAttribute('aria-disabled', 'true');
    expect(tag).toHaveTextContent('Not available yet - the tag catalogue lands in its own round');

    // A disabled row is not a pick: Event stays the type, and nothing is added.
    await user.click(tag);
    expect(within(dialog).getByRole('option', { name: 'Event' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByRole('button', { name: 'Add to include' })).toBeDisabled();
  });

  it('adds an event include through the dialog, and the page lists the row', async () => {
    const user = userEvent.setup();
    renderEditor('template-1');

    await screen.findByRole('textbox', { name: 'Name' });
    await user.click(screen.getByRole('button', { name: 'Add include' }));

    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });
    await user.click(await within(dialog).findByRole('option', { name: /Carols by Candlelight/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Add to include' }));

    expect(screen.queryByRole('dialog', { name: 'Add an include target' })).toBeNull();
    const row = screen.getByText('Event: Carols by Candlelight').closest('li');
    expect(row).toHaveTextContent('include');
  });

  it('creates a new template as an empty draft, with no Publish and no menu', async () => {
    state.current = detail({
      revisionCount: 1,
      headRevision: revision({ revision: 1, state: 'draft' }),
    });
    const user = userEvent.setup();
    renderEditor(null);

    expect(await screen.findByRole('heading', { level: 1, name: 'New template' })).toBeVisible();
    // One verb: it renders visibly, and a page with one verb draws no menu (AC-50).
    const save = screen.getByRole('button', { name: 'Save draft' });
    expect(save).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();

    // An empty record is refused in the client, before any request is sent.
    await user.click(save);
    expect(await screen.findByText('A name is required.')).toBeVisible();
    expect(state.createCalls).toHaveLength(0);

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Harvest notice');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Harvest run-up');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(state.createCalls).toHaveLength(1));
    const [, , body] = state.createCalls[0] as [string, string, Record<string, unknown>];
    expect(body.name).toBe('Harvest notice');
    expect(body.description).toBe('Harvest run-up');
    // The create copies the preset: the defaults' slots, without a server id.
    expect(body.schedule).toEqual(DEFAULT_SLOTS);
    expect(body.content).toEqual({ kinds: {} });
  });

  it('aborts the create when the defaults read fails, and names that read', async () => {
    const user = userEvent.setup();
    renderEditor(null);

    await screen.findByRole('heading', { level: 1, name: 'New template' });
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Harvest notice');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Harvest run-up');

    state.defaultsError = new Error('The defaults service is unreachable.');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('The church defaults could not be read')).toBeVisible();
    expect(screen.getByText('The defaults service is unreachable.')).toBeVisible();
    // Aborted before the POST: no template is created without its preset.
    expect(state.createCalls).toHaveLength(0);
  });

  it('draws the Revisions pane from the page read: order, head instant, serving row', async () => {
    const head = revision({
      revision: 4,
      state: 'draft',
      publishedAt: null,
      updatedAt: '2026-12-01T10:40:00.000Z',
    });
    const ready = revision({
      revision: 3,
      state: 'ready',
      updatedAt: '2026-11-26T09:00:00.000Z',
      publishedAt: '2026-11-26T09:00:00.000Z',
    });
    const superseded = revision({
      revision: 2,
      state: 'superseded',
      updatedAt: '2026-11-12T09:00:00.000Z',
      publishedAt: '2026-11-12T09:00:00.000Z',
    });
    state.current = detail({
      revisionCount: 3,
      headRevision: head,
      readyRevision: ready,
      revisions: [head, ready, superseded],
    });

    const user = userEvent.setup();
    renderEditor('template-1');

    // The rail arrives with In force folded; the history is one pane away.
    const inForce = await screen.findByRole('button', { name: /^In force/ });
    expect(inForce).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('serving')).toBeNull();

    await user.click(await screen.findByRole('tab', { name: 'Revisions 3' }));

    const pane = await screen.findByRole('tabpanel', { name: 'Revisions 3' });
    const headRow = within(pane).getByText('r4').closest('tr');
    expect(headRow).not.toBeNull();
    // The head is the emphasised row and carries the instant, not just the day.
    expect(within(pane).getByText('r4').tagName).toBe('STRONG');
    expect(headRow).toHaveTextContent('draft');
    expect(within(headRow!).getByText(/\d{1,2}:\d{2}/)).toBeVisible();

    const servingRow = within(pane).getByText('serving').closest('tr');
    expect(servingRow).toHaveTextContent('r3');
    expect(servingRow).toHaveTextContent('ready');
    // Every other row is date-only.
    expect(within(servingRow!).queryByText(/\d{1,2}:\d{2}/)).toBeNull();

    const supersededRow = within(pane).getByText('r2').closest('tr');
    expect(supersededRow).toHaveTextContent('superseded');
    expect(within(supersededRow!).queryByText('serving')).toBeNull();
  });

  it('groups the plans in force by frozen revision, newest first, each event linking out', async () => {
    state.current = detail({
      revisionCount: 3,
      headRevision: revision({ revision: 3, state: 'ready' }),
      readyRevision: revision({ revision: 3, state: 'ready' }),
      revisions: [revision({ revision: 3, state: 'ready' })],
    });
    state.inForce = {
      items: [
        {
          eventId: 'event-1',
          eventName: 'Sunday Service',
          eventStatus: 'active',
          revision: 3,
          inForceSince: '2026-11-18T09:00:00.000Z',
        },
        {
          eventId: 'event-2',
          eventName: 'Youth Night',
          eventStatus: 'active',
          revision: 3,
          inForceSince: '2026-11-21T09:00:00.000Z',
        },
        {
          eventId: 'event-3',
          eventName: 'Communion Week 2026',
          eventStatus: 'draft',
          revision: 2,
          inForceSince: '2026-11-03T09:00:00.000Z',
        },
      ],
      total: 3,
      olderRevisionCount: 1,
    };

    const user = userEvent.setup();
    renderEditor('template-1');

    const inForce = await screen.findByRole('button', { name: /^In force/ });
    expect(inForce).toHaveTextContent('In force3 plans · 2 at r3');

    await user.click(inForce);

    expect(await screen.findByText('Frozen at r3')).toBeVisible();
    expect(screen.getByText('Frozen at r2')).toBeVisible();
    // Newest frozen revision leads.
    expect(
      screen.getByText('Frozen at r3').compareDocumentPosition(screen.getByText('Frozen at r2')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const sunday = screen.getByRole('link', { name: 'Sunday Service' });
    expect(sunday).toHaveAttribute('href', '/events/event-1');
    const sundayRow = sunday.closest('li');
    expect(sundayRow).toHaveTextContent(/active · in force/);
    expect(screen.getByText('Frozen at r2').closest('div')).toHaveTextContent('1 event');
  });

  it('reads the empty in-force state as a header count and one honest line', async () => {
    const user = userEvent.setup();
    renderEditor('template-1');

    const inForce = await screen.findByRole('button', { name: /^In force/ });
    expect(inForce).toHaveTextContent('In force0 plans');

    await user.click(inForce);

    expect(await screen.findByText('In force on no event.')).toBeVisible();
  });

  it('says 100+ plans and names the plans on Plans when the page is truncated', async () => {
    state.inForce = {
      items: Array.from({ length: 100 }, (_, index) => ({
        eventId: `event-${index + 1}`,
        eventName: `Event ${index + 1}`,
        eventStatus: 'active' as const,
        revision: 3,
        inForceSince: '2026-11-18T09:00:00.000Z',
      })),
      total: 100,
      olderRevisionCount: 0,
      nextCursor: 'cursor-2',
    };

    const user = userEvent.setup();
    renderEditor('template-1');

    const inForce = await screen.findByRole('button', { name: /^In force/ });
    expect(inForce).toHaveTextContent('In force100+ plans · 100 at r3');

    await user.click(inForce);

    expect(
      await screen.findByText('Showing the first 100 plans — the rest are on Plans.'),
    ).toBeVisible();
  });

  it('shows an in-force read failure without breaking the page', async () => {
    state.inForceError = new ApiError(500, 'The in-force read failed.');

    const user = userEvent.setup();
    renderEditor('template-1');

    const inForce = await screen.findByRole('button', { name: /^In force/ });
    await waitFor(() => expect(inForce).toHaveTextContent('plans could not be read'));
    await user.click(inForce);

    expect(await screen.findByText('The plans in force could not be read.')).toBeVisible();
    // The record itself is untouched.
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Sunday reminder');
  });

  it('draws no rail on the create page, and folds the slots-and-matching note', async () => {
    state.current = detail({
      revisionCount: 1,
      headRevision: revision({ revision: 1, state: 'draft' }),
    });
    renderEditor(null);

    await screen.findByRole('heading', { level: 1, name: 'New template' });
    // No strip and no rail before the first save: there is nothing to panes.
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Revisions/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^In force/ })).toBeNull();
    expect(
      screen.getByText(
        'Slots and matching events hang off the saved revision, so there is nothing to add before its first save. Saving opens the record here, where its slots, their offsets and their content live (FR-76).',
      ),
    ).toBeVisible();
  });
});
