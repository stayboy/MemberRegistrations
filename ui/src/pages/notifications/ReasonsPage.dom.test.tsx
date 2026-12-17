import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  NotificationChangeReason,
  NotificationChangeReasonList,
} from '../../api/notification-change';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { ReasonsPage, type ReasonEditorRequest } from './ReasonsPage';

/**
 * The Reasons catalogue page (FR-83, AC-105; drawing 50). The discriminating
 * facts are the **one unfiltered read**: no parameter is sent, and the head
 * meta, the chip counts, the panel meta and the rows all come from that one
 * response. Retire is immediate (Q6): the write refetches, the row stays and
 * turns Retired with an Edit-only menu, and a refusal banners while the row
 * keeps its state. The empty, search-miss and read-failure states are drawings
 * 77, 78 and 79.
 *
 * This slice renders **New reason** and **Edit** without an editor (slice 3's
 * `ReasonEditorDialog` plugs into `renderEditor`); the menu's shape is asserted
 * here so the seam cannot regress before the dialog lands.
 */

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-weather',
    label: 'Cancellation - weather',
    about: 'date',
    content: {
      body: 'Sunday Service on 13 Dec 2026 is cancelled. Roofing work is still under way, so the auditorium is not ready. {{reason}} Grace Chapel.',
      email: { subject: 'Sunday Service on 13 Dec is cancelled' },
      whatsapp: {
        template: 'service_cancelled_v1',
        parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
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

/**
 * Drawing 50's own six reasons: five live and one retired, the used-in counts
 * summing to 20, and one notice written from scratch.
 */
const REASONS: readonly NotificationChangeReason[] = [
  reason(),
  reason({
    id: 'reason-venue',
    label: 'Cancellation - venue unavailable',
    content: {
      body: 'Sunday Service on 13 Dec 2026 is cancelled. {{reason}} Grace Chapel.',
      email: { subject: 'Sunday Service on 13 Dec is cancelled' },
    },
    usedInCount: 4,
    updatedAt: '2026-11-21T10:00:00.000Z',
  }),
  reason({
    id: 'reason-leader',
    label: 'Cancellation - leader unavailable',
    content: { body: 'Our leader is unavailable: {{reason}}' },
    usedInCount: 1,
    updatedAt: '2026-11-18T10:00:00.000Z',
  }),
  reason({
    id: 'reason-holiday',
    label: 'Public holiday',
    about: 'plan',
    content: {
      body: 'The church is closed for the public holiday: {{reason}}',
      email: { subject: 'Public holiday closure' },
      whatsapp: { template: 'holiday_v1', parameterMap: { reason: 1 } },
    },
    usedInCount: 0,
    updatedAt: '2026-12-02T10:00:00.000Z',
  }),
  reason({
    id: 'reason-starts',
    label: 'Start time was wrong',
    about: 'starts',
    content: {
      body: 'The start time has moved: {{reason}}',
      email: { subject: 'A change to 13 Dec' },
      whatsapp: { template: 'start_moved_v1', parameterMap: { reason: 1 } },
    },
    usedInCount: 0,
    updatedAt: '2026-12-05T10:00:00.000Z',
  }),
  reason({
    id: 'reason-closure',
    label: 'Emergency closure',
    content: { body: 'The church is closed: {{reason}}' },
    usedInCount: 3,
    retiredAt: '2026-10-09T10:00:00.000Z',
    updatedAt: '2026-10-09T10:00:00.000Z',
  }),
];

const RETIRED_AT = '2026-12-17T09:00:00.000Z';

const state = vi.hoisted(() => ({
  reasons: [] as NotificationChangeReason[],
  fromScratchCount: 1,
  listCalls: 0,
  /** Reads that must fail before the fixture answers again (the Retry case). */
  failuresLeft: 0,
  retired: [] as string[],
  retireCalls: [] as string[],
  retireFailure: null as Error | null,
}));

vi.mock('../../api/notification-change', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-change')>();
  return {
    ...actual,
    listChangeReasons: vi.fn(async (): Promise<NotificationChangeReasonList> => {
      if (state.failuresLeft > 0) {
        state.failuresLeft -= 1;
        throw new Error('The gateway refused the read');
      }
      state.listCalls += 1;
      return {
        reasons: state.reasons.map((candidate) =>
          state.retired.includes(candidate.id)
            ? { ...candidate, retiredAt: RETIRED_AT }
            : candidate,
        ),
        fromScratchCount: state.fromScratchCount,
      };
    }),
    retireChangeReason: vi.fn(
      async (_base: string, _token: string, id: string): Promise<NotificationChangeReason> => {
        state.retireCalls.push(id);
        if (state.retireFailure) throw state.retireFailure;
        state.retired.push(id);
        const row = state.reasons.find((candidate) => candidate.id === id);
        return { ...(row as NotificationChangeReason), retiredAt: RETIRED_AT };
      },
    ),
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

function renderPage(
  renderEditor?: (request: ReasonEditorRequest, onClose: () => void) => ReactNode,
): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/notifications/reasons']}>
      <ThemeProvider>
        <DateTimeProvider>
          <ReasonsPage renderEditor={renderEditor} />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function rowFor(label: string): HTMLElement {
  const cell = screen.getByText(label);
  const row = cell.closest('tr');
  if (!row) throw new Error(`No row found for ${label}`);
  return row;
}

describe('ReasonsPage', () => {
  beforeEach(() => {
    state.reasons = [...REASONS];
    state.fromScratchCount = 1;
    state.listCalls = 0;
    state.failuresLeft = 0;
    state.retired = [];
    state.retireCalls = [];
    state.retireFailure = null;
  });

  it('reads the catalogue once with no parameters and derives the head meta, chips and panel meta', async () => {
    renderPage();

    expect(await screen.findByText('Cancellation - weather')).toBeVisible();
    expect(
      screen.getByText(
        'the drafting aid for change notices · 6 reasons · 5 live · 1 retired · 20 used a reason · 1 from scratch',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'All 6' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Live 5' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retired 1' })).toBeVisible();
    expect(screen.getByText('6 of 6 in view · 5 offered in the composer')).toBeVisible();

    // One unfiltered read: the page sends nothing, so every count is the response's.
    expect(state.listCalls).toBe(1);
    expect(screen.getByRole('table', { name: 'Change reasons' })).toBeVisible();
  });

  it('searches the label and the body client-side, and the miss names the needle', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Cancellation - weather');
    const search = screen.getByRole('searchbox', { name: 'Search reasons by label or body' });

    await user.type(search, 'leader');
    expect(await screen.findByText('1 of 6 in view · 5 offered in the composer')).toBeVisible();
    expect(screen.getByText('Cancellation - leader unavailable')).toBeVisible();
    expect(screen.queryByText('Cancellation - venue unavailable')).toBeNull();

    await user.clear(search);
    await user.type(search, 'roofing');
    expect(await screen.findByText('Cancellation - weather')).toBeVisible();
    expect(screen.queryByText('Cancellation - leader unavailable')).toBeNull();

    await user.clear(search);
    await user.type(search, 'harvest');
    expect(await screen.findByText('No reason matches')).toBeVisible();
    expect(
      screen.getByText(
        'No reason\'s label or body carries "harvest". The chips still count the whole catalogue.',
      ),
    ).toBeVisible();
    // The miss keeps the whole catalogue's counts and sent no second read.
    expect(screen.getByRole('button', { name: 'All 6' })).toBeVisible();
    expect(state.listCalls).toBe(1);
  });

  it('filters by the chip client-side and keeps the whole catalogue counts', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Cancellation - weather');
    await user.click(screen.getByRole('button', { name: 'Retired 1' }));

    expect(await screen.findByText('Emergency closure')).toBeVisible();
    expect(screen.getByText('1 of 6 in view · 5 offered in the composer')).toBeVisible();
    expect(screen.queryByText('Cancellation - weather')).toBeNull();
    expect(state.listCalls).toBe(1);
  });

  it('draws Edit and Retire on a live row and Edit alone on a retired row', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Cancellation - weather');
    await user.click(screen.getByRole('button', { name: 'Actions for Cancellation - weather' }));
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Retire' })).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Retire' })).toBeNull());

    const retiredRow = rowFor('Emergency closure');
    await user.click(
      within(retiredRow).getByRole('button', { name: 'Actions for Emergency closure' }),
    );
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Retire' })).toBeNull();
  });

  it('retires immediately: the row stays, reads Retired, its menu is Edit-only and the read refetches', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Public holiday');
    await user.click(screen.getByRole('button', { name: 'Actions for Public holiday' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Retire' }));

    await waitFor(() => expect(state.listCalls).toBe(2));
    const row = rowFor('Public holiday');
    expect(within(row).getByText('Retired')).toBeVisible();
    // The chips and the composer share follow the same refetched rows.
    expect(await screen.findByRole('button', { name: 'Retired 2' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Live 4' })).toBeVisible();
    expect(screen.getByText('6 of 6 in view · 4 offered in the composer')).toBeVisible();

    await user.click(within(row).getByRole('button', { name: 'Actions for Public holiday' }));
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
    expect(screen.queryByRole('menuitem', { name: 'Retire' })).toBeNull();
  });

  it('keeps the row live and banners when the retire is refused', async () => {
    const user = userEvent.setup();
    state.retireFailure = new Error('The gateway refused the retire');
    renderPage();

    await screen.findByText('Public holiday');
    await user.click(screen.getByRole('button', { name: 'Actions for Public holiday' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Retire' }));

    expect(await screen.findByText('The reason could not be retired')).toBeVisible();
    expect(screen.getByText('The gateway refused the retire')).toBeVisible();
    // The row is untouched and the composer still offers it.
    const row = rowFor('Public holiday');
    expect(within(row).getByText('Live')).toBeVisible();
    expect(screen.getByText('6 of 6 in view · 5 offered in the composer')).toBeVisible();
    expect(state.listCalls).toBe(1);
  });

  it('derives the channels cell from email, WhatsApp and the row state', async () => {
    renderPage();

    await screen.findByText('Cancellation - weather');

    const weather = rowFor('Cancellation - weather');
    expect(within(weather).getByText('SMS, Inbox, Email')).toBeVisible();
    expect(within(weather).getByText('WhatsApp: service_cancelled_v1')).toBeVisible();

    const venue = rowFor('Cancellation - venue unavailable');
    expect(within(venue).getByText('SMS, Inbox, Email')).toBeVisible();
    expect(within(venue).getByText('no WhatsApp template')).toBeVisible();

    const leader = rowFor('Cancellation - leader unavailable');
    expect(within(leader).getByText('SMS, Inbox')).toBeVisible();
    expect(within(leader).getByText('no email or WhatsApp')).toBeVisible();

    const closure = rowFor('Emergency closure');
    expect(within(closure).getByText('SMS, Inbox')).toBeVisible();
    expect(within(closure).getByText('kept for the notices that used it')).toBeVisible();
  });

  it('shows the empty catalogue naming New reason and claims no composer share', async () => {
    state.reasons = [];
    state.fromScratchCount = 0;
    renderPage();

    expect(await screen.findByText('No reasons yet')).toBeVisible();
    expect(
      screen.getByText('the drafting aid for change notices · 0 reasons · 0 live · 0 retired'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'All 0' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Live 0' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retired 0' })).toBeVisible();
    expect(screen.getByText('0 of 0 in view')).toBeVisible();
    expect(screen.getByText(/A reason is the drafting aid for a change notice/)).toBeVisible();
    expect(screen.getByText('New reason', { selector: 'strong' })).toBeVisible();
    expect(screen.queryByRole('table', { name: 'Change reasons' })).toBeNull();
  });

  it('claims no counts, draws no bar and recovers from the read failure through Retry', async () => {
    const user = userEvent.setup();
    state.failuresLeft = 1;
    renderPage();

    expect(await screen.findByText('The reasons could not be read.')).toBeVisible();
    expect(
      screen.getByText('Nothing is listed, counted or filtered until the read succeeds.'),
    ).toBeVisible();
    // Drawing 79: no bar, no chips, no counts.
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'All 6' })).toBeNull();
    expect(screen.queryByText(/in view/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Cancellation - weather')).toBeVisible();
    expect(screen.queryByText('The reasons could not be read.')).toBeNull();
    expect(screen.getByRole('button', { name: 'All 6' })).toBeVisible();
    expect(screen.getByText('6 of 6 in view · 5 offered in the composer')).toBeVisible();
  });

  it('carries New reason and no Refresh verb', async () => {
    renderPage();

    await screen.findByText('Cancellation - weather');
    expect(screen.getByRole('button', { name: 'New reason' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull();
  });

  it('hands New and Edit to the editor seam and refetches when the editor closes', async () => {
    const user = userEvent.setup();
    // The seam is observed through what it draws, never a render-time side effect.
    function renderEditor(request: ReasonEditorRequest, onClose: () => void): ReactNode {
      return (
        <button onClick={onClose}>
          {request.mode === 'new'
            ? 'Close new reason editor'
            : `Close editor for ${request.reason?.label ?? ''}`}
        </button>
      );
    }
    renderPage(renderEditor);

    await screen.findByText('Cancellation - weather');
    await user.click(screen.getByRole('button', { name: 'New reason' }));
    expect(screen.getByRole('button', { name: 'Close new reason editor' })).toBeVisible();

    // New's editor has no row to draw; closing it refetches the catalogue, so
    // slice 3's save is visible on the next read.
    await user.click(screen.getByRole('button', { name: 'Close new reason editor' }));
    await waitFor(() => expect(state.listCalls).toBe(2));
    expect(screen.queryByRole('button', { name: 'Close new reason editor' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Actions for Public holiday' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Close editor for Public holiday' })).toBeVisible();
  });
});
