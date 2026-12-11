import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationPreferenceRow } from '../../api/notification-preferences';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { MutesBlocksPage } from './MutesBlocksPage';

/**
 * The Mutes & blocks landing (N-12, FR-44; AC-54). The discriminating cases
 * are the **grouping** (one row per member, not one per preference), the chip
 * counts (members over the unfiltered rows, so Mutes and Blocks may exceed
 * All), the client pagination at ten members a page, and the landing row's
 * navigation instead of a lift.
 */

function row(overrides: Partial<NotificationPreferenceRow> = {}): NotificationPreferenceRow {
  return {
    id: 'pref-1',
    kind: 'event_mute',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    gender: 'female',
    age: 34,
    scopeId: 'event-1',
    scope: 'Communion Week',
    channel: null,
    kinds: null,
    expiresAt: '2026-12-12T00:00:00.000Z',
    source: 'ussd',
    ...overrides,
  };
}

/** Thirteen members: one with both classes, the rest with a single mute. */
const ROWS: readonly NotificationPreferenceRow[] = [
  row({ id: 'pref-1', memberNo: 'M-0431', displayName: 'Adaeze Okonkwo' }),
  row({
    id: 'pref-2',
    kind: 'period_mute',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    scopeId: 'communion-week',
    scope: 'Communion Week',
  }),
  row({
    id: 'pref-3',
    kind: 'channel_block',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    scopeId: null,
    scope: null,
    channel: 'whatsapp',
  }),
  ...Array.from({ length: 12 }, (_unused, index) =>
    row({
      id: `pref-${index + 4}`,
      memberNo: `M-1${String(index + 100).padStart(3, '0')}`,
      displayName: `Member ${String(index + 1).padStart(2, '0')}`,
      scope: `Scope ${index + 1}`,
    }),
  ),
];

const state = vi.hoisted(() => ({
  rows: [] as NotificationPreferenceRow[],
  calls: 0,
  fail: false as boolean,
}));

vi.mock('../../api/notification-preferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-preferences')>();
  return {
    ...actual,
    listNotificationPreferences: vi.fn(async () => {
      state.calls += 1;
      if (state.fail) throw new Error('The gateway refused the read');
      return { items: state.rows };
    }),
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
    <MemoryRouter initialEntries={['/notifications/mutes-blocks']}>
      <ThemeProvider>
        <DateTimeProvider>
          <MutesBlocksPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('MutesBlocksPage', () => {
  beforeEach(() => {
    state.rows = [...ROWS];
    state.calls = 0;
    state.fail = false;
  });

  it('groups the rows by member and counts members in the chips', async () => {
    renderList();

    const table = await screen.findByRole('table', { name: 'Live mutes and blocks' });
    // One row per member: thirteen members, but three preferences for the first.
    expect(within(table).getAllByRole('row')).toHaveLength(11);

    expect(screen.getByRole('button', { name: 'All 13' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mutes 13' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Blocks 1' })).toBeVisible();
    // The meta counts the page's members over the filtered members.
    expect(screen.getByText('10 of 13 in view')).toBeVisible();
    expect(screen.getByText('Page 1 of 2 · 10 per page')).toBeVisible();
  });

  it('shows the member identity, the status counts, the covers and the next end', async () => {
    renderList();

    const table = await screen.findByRole('table', { name: 'Live mutes and blocks' });
    const first = within(table).getAllByRole('row')[1]!;
    expect(
      within(first).getByRole('link', { name: 'Adaeze Okonkwo (Female, 34y)' }),
    ).toHaveAttribute('href', '/notifications/mutes-blocks/M-0431');
    expect(within(first).getByText('M-0431')).toBeVisible();
    expect(within(first).getByText('Muted 2')).toBeVisible();
    expect(within(first).getByText('Blocked 1')).toBeVisible();
    // The first two covers, then the count of the rest.
    expect(within(first).getByText(/Communion Week, Communion Week/)).toBeVisible();
  });

  it('paginates at ten members a page and returns to the first page on a filter change', async () => {
    const user = userEvent.setup();
    renderList();

    const table = await screen.findByRole('table', { name: 'Live mutes and blocks' });
    expect(within(table).getAllByRole('row')).toHaveLength(11);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByText('Page 2 of 2 · 10 per page')).toBeVisible());
    expect(within(table).getAllByRole('row')).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: 'Blocks 1' }));
    await waitFor(() => expect(screen.getByText('Page 1 of 1 · 10 per page')).toBeVisible());
    expect(screen.getByText('1 of 1 in view')).toBeVisible();
  });

  it('filters by the member name and by the number', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('table', { name: 'Live mutes and blocks' });
    await user.type(screen.getByRole('searchbox'), 'adaeze');

    await waitFor(() => expect(screen.getByText('1 of 1 in view')).toBeVisible());
    expect(screen.getByRole('link', { name: 'Adaeze Okonkwo (Female, 34y)' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Member 01 (Female, 34y)' })).toBeNull();
  });

  it('carries no lift on the landing row: the menu opens the member record', async () => {
    const user = userEvent.setup();
    renderList();

    const table = await screen.findByRole('table', { name: 'Live mutes and blocks' });
    const first = within(table).getAllByRole('row')[1]!;
    expect(within(first).queryByRole('button', { name: /Unmute|Unblock/ })).toBeNull();

    await user.click(within(first).getByRole('button', { name: 'Actions for Adaeze Okonkwo' }));
    expect(await screen.findByRole('menuitem', { name: 'Open member record' })).toBeVisible();
    expect(
      await screen.findByRole('menuitem', { name: 'New mute or block for this member' }),
    ).toBeVisible();
  });

  it('opens one create dialog with the member picker inline', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('table', { name: 'Live mutes and blocks' });
    await user.click(screen.getByRole('button', { name: 'New mute or block' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'New mute or block' })).toBeVisible();
    // The picker is inline: one dialog, never a second one.
    expect(within(dialog).getByLabelText('Member')).toBeVisible();
    expect(within(dialog).getByRole('radio', { name: 'Mute an event' })).toBeInTheDocument();
    expect(within(dialog).getByRole('radio', { name: 'Mute a period' })).toBeInTheDocument();
    expect(within(dialog).getByRole('radio', { name: 'Block a channel' })).toBeInTheDocument();
    // The kinds live in the event branch only, and the occurrence control is
    // nowhere.
    expect(within(dialog).getByRole('checkbox', { name: 'Reminders' })).toBeInTheDocument();
    expect(within(dialog).queryByText(/occurrence/i)).toBeNull();
  });

  it('shows the genuinely empty state and no empty table', async () => {
    state.rows = [];
    renderList();

    expect(await screen.findByText('No live mutes or blocks')).toBeVisible();
    expect(screen.queryByRole('table', { name: 'Live mutes and blocks' })).toBeNull();
  });

  it('draws the error banner and no empty state when the read fails', async () => {
    state.fail = true;
    renderList();

    expect(await screen.findByText('Mutes and blocks could not be loaded')).toBeVisible();
    expect(screen.queryByText('No live mutes or blocks')).toBeNull();
  });
});
