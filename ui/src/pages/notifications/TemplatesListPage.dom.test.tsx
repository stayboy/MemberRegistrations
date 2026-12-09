import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  NotificationTemplateDetail,
  NotificationTemplateListRow,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { TemplatesListPage } from './TemplatesListPage';

/**
 * The templates landing (FR-49, FR-77; P-1/P-2). The discriminating cases are
 * the *one* request: `q` is sent and `state` never is, so every chip keeps a
 * real count and all four counts plus the panel meta come from the same
 * response; the chips then filter client-side. The rest is P-1's row (the name
 * links, Archive sits in the trailing menu, an archived row draws no trigger)
 * and the genuinely-empty state.
 */

function row(overrides: Partial<NotificationTemplateListRow> = {}): NotificationTemplateListRow {
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    state: 'ready',
    headRevision: 3,
    kinds: ['announce', 'reminder'],
    channels: ['email', 'sms', 'ussd'],
    scope: { include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }], exclude: [] },
    matchingEventCount: 4,
    inForceCount: 2,
    inForceOlderRevisionCount: 1,
    lastEditedAt: '2026-12-05T10:20:00.000Z',
    archivedAt: null,
    ...overrides,
  };
}

/** Eight rows: four ready, two drafts and two archived, with the sums the meta prints. */
const ROWS: readonly NotificationTemplateListRow[] = [
  row(),
  row({
    id: 'template-2',
    name: 'Communion Week announce',
    description: 'The week’s announcement',
    matchingEventCount: 3,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
  }),
  row({
    id: 'template-3',
    name: 'Midweek reminder',
    description: 'Wednesday reminder',
    matchingEventCount: 0,
    inForceCount: 1,
    inForceOlderRevisionCount: 0,
  }),
  row({
    id: 'template-4',
    name: 'Harvest appeal',
    description: 'Harvest giving',
    matchingEventCount: 1,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
  }),
  row({
    id: 'template-5',
    name: 'Leaders retreat',
    description: 'Retreat run-up',
    state: 'draft',
    headRevision: 1,
    matchingEventCount: 2,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
  }),
  row({
    id: 'template-6',
    name: 'Youth night',
    description: 'Youth reminder',
    state: 'draft',
    headRevision: 2,
    matchingEventCount: 1,
    inForceCount: 1,
    inForceOlderRevisionCount: 0,
  }),
  row({
    id: 'template-7',
    name: 'Old pattern',
    description: 'Retired text',
    state: 'archived',
    matchingEventCount: 0,
    inForceCount: 3,
    inForceOlderRevisionCount: 0,
    archivedAt: '2026-11-01T09:00:00.000Z',
  }),
  row({
    id: 'template-8',
    name: 'Retired flow',
    description: 'Never sent',
    state: 'archived',
    matchingEventCount: 0,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
    archivedAt: '2026-11-02T09:00:00.000Z',
  }),
];

const state = vi.hoisted(() => ({
  rows: [] as NotificationTemplateListRow[],
  archived: [] as string[],
  calls: [] as Array<{ q?: string; state?: unknown }>,
  fail: false as boolean,
}));

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    listNotificationTemplates: vi.fn(
      async (
        _base: string,
        _token: string,
        options: { q?: string; state?: unknown; signal?: AbortSignal } = {},
      ) => {
        if (state.fail) throw new Error('The gateway refused the read');
        state.calls.push({ ...options });
        const rows = state.rows.map((candidate) =>
          state.archived.includes(candidate.id)
            ? {
                ...candidate,
                state: 'archived' as const,
                archivedAt: '2026-12-09T00:00:00.000Z',
              }
            : candidate,
        );
        const needle = options.q?.toLowerCase();
        const items = needle
          ? rows.filter((candidate) =>
              `${candidate.name} ${candidate.description}`.toLowerCase().includes(needle),
            )
          : rows;
        return { items, total: items.length };
      },
    ),
    archiveNotificationTemplate: vi.fn(
      async (_base: string, _token: string, id: string): Promise<NotificationTemplateDetail> => {
        state.archived.push(id);
        return {} as NotificationTemplateDetail;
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

function renderList(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={['/notifications/templates']}>
      <ThemeProvider>
        <DateTimeProvider>
          <TemplatesListPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('TemplatesListPage', () => {
  beforeEach(() => {
    state.rows = [...ROWS];
    state.archived = [];
    state.calls = [];
    state.fail = false;
  });

  it('fetches once with q and never with state, then derives the meta from that response', async () => {
    renderList();

    expect(await screen.findByText('Sunday reminder')).toBeVisible();
    expect(
      // The head plans' three plus the archived row's three, and the older frozen
      // plan on the row, all still send: the meta reads all eight.
      await screen.findByText('8 of 8 in view · 11 matching events · 8 in force'),
    ).toBeVisible();

    expect(state.calls).toHaveLength(1);
    expect(state.calls[0]).not.toHaveProperty('state');
    expect(state.calls[0]?.q).toBeUndefined();
  });

  it('carries the four chip counts from the same rows', async () => {
    renderList();

    await screen.findByText('Sunday reminder');
    expect(screen.getByRole('button', { name: 'All 8' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Draft 2' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Ready 4' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Archived 2' })).toBeVisible();
  });

  it('filters by chip client-side, keeping M the whole response', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByText('Sunday reminder');
    await user.click(screen.getByRole('button', { name: 'Draft 2' }));

    expect(
      await screen.findByText('2 of 8 in view · 3 matching events · 1 in force'),
    ).toBeVisible();
    expect(screen.getByText('Leaders retreat')).toBeVisible();
    expect(screen.queryByText('Sunday reminder')).toBeNull();
    // Client-side: the chip sent no second request.
    expect(state.calls).toHaveLength(1);
  });

  it('sends the search as q after the debounce', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByText('Sunday reminder');
    await user.type(screen.getByRole('searchbox'), 'sund');

    await waitFor(() => expect(state.calls).toHaveLength(2));
    expect(state.calls[1]?.q).toBe('sund');
    expect(state.calls[1]).not.toHaveProperty('state');

    const table = await screen.findByRole('table', { name: 'Notification templates' });
    await waitFor(() =>
      expect(within(table).queryByText('Leaders retreat')).not.toBeInTheDocument(),
    );
    expect(within(table).getByText('Sunday reminder')).toBeVisible();
  });

  it('archives from the row menu and refetches', async () => {
    const user = userEvent.setup();
    renderList();

    const name = await screen.findByText('Sunday reminder');
    const row = name.closest('tr');
    expect(row).not.toBeNull();

    await user.click(within(row!).getByRole('button', { name: 'Actions for Sunday reminder' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));

    await waitFor(() => expect(state.calls.length).toBeGreaterThan(1));
    // The archived row's label counts the head's plans and the older frozen
    // one alike - the row still sends both.
    const archived = (await screen.findByText('Sunday reminder')).closest('tr');
    expect(archived).not.toBeNull();
    expect(within(archived!).getByText('archived · in force on 3')).toBeVisible();
  });

  it('draws no trigger on an archived row, whose name still links', async () => {
    renderList();

    const name = await screen.findByText('Old pattern');
    const row = name.closest('tr');
    expect(row).not.toBeNull();
    expect(within(row!).queryByRole('button')).toBeNull();
    expect(within(row!).getByRole('link', { name: 'Old pattern' })).toHaveAttribute(
      'href',
      '/notifications/templates/template-7',
    );
  });

  it('shows the genuine empty state, not an empty table', async () => {
    state.rows = [];
    renderList();

    expect(await screen.findByText('No templates yet')).toBeVisible();
    expect(
      screen.getByText(
        'New template creates the first one as a draft; it is listed here until you publish it.',
      ),
    ).toBeVisible();
    expect(screen.queryByRole('table', { name: 'Notification templates' })).toBeNull();
  });

  it('draws the error banner and no empty state when the read fails', async () => {
    state.fail = true;
    renderList();

    expect(await screen.findByText('Templates could not be loaded')).toBeVisible();
    expect(screen.getByText('The gateway refused the read')).toBeVisible();
    // The empty state is the genuinely-empty library's alone: an error above
    // never draws "No templates yet" beneath it.
    expect(screen.queryByText('No templates yet')).toBeNull();
    expect(screen.queryByText('No template matches this search')).toBeNull();
  });
});
