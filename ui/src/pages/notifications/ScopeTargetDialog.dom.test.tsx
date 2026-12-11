import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listAudiences } from '../../api/audiences';
import { listEvents, listEventPeriods, type EventItem } from '../../api/events';
import type { NotificationScopeTarget } from '../../api/notification-templates';
import { DATE_TIME_STORAGE_KEY, DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import { ScopeTargetDialog } from './ScopeTargetDialog';

/**
 * FR-89/AC-95, the v15 two-pane picker: the type list first and its values
 * beside it, Event chosen on open, Tag present-but-disabled with its
 * separate-round note, a pick enabling the verb, the same pick refused when the
 * side already carries it, and the except side's mirrored words.
 */

vi.mock('../../api/events', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/events')>();
  return { ...actual, listEvents: vi.fn(), listEventPeriods: vi.fn() };
});

vi.mock('../../api/audiences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/audiences')>();
  return { ...actual, listAudiences: vi.fn() };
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

const listEventsMock = vi.mocked(listEvents);
const listPeriodsMock = vi.mocked(listEventPeriods);
const listAudiencesMock = vi.mocked(listAudiences);

function renderDialog(
  side: 'include' | 'exclude' = 'include',
  existing: readonly NotificationScopeTarget[] = [],
): { onAdd: ReturnType<typeof vi.fn>; onClose: ReturnType<typeof vi.fn> } {
  const onAdd = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(
    <DateTimeProvider>
      <ScopeTargetDialog side={side} open existing={existing} onClose={onClose} onAdd={onAdd} />
    </DateTimeProvider>,
  );
  return { onAdd, onClose };
}

describe('ScopeTargetDialog', () => {
  beforeEach(() => {
    // The mock's own date style, so the row's trailing date is the drawn one.
    window.localStorage.setItem(
      DATE_TIME_STORAGE_KEY,
      JSON.stringify({ dateStyle: 'dmy', timeCycle: 'h24' }),
    );
    listEventsMock.mockReset();
    listEventsMock.mockResolvedValue([
      eventItem('evt-carols', 'Carols by Candlelight', '2026-12-24'),
      eventItem('evt-harvest', 'Harvest Thanksgiving', '2026-11-29'),
    ]);
    listPeriodsMock.mockReset();
    listPeriodsMock.mockResolvedValue([
      {
        id: 'per-communion',
        name: 'Communion Week',
        definition: 'The first week of every month.',
        dates: 'week',
      },
    ]);
    listAudiencesMock.mockReset();
    listAudiencesMock.mockResolvedValue([]);
  });

  it('opens on Event and lists its values with their dates', async () => {
    renderDialog();

    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });
    // Event starts chosen, as drawn, so the value pane is never an empty promise.
    expect(within(dialog).getByRole('option', { name: 'Event' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByText('Choose an event')).toBeVisible();

    const carols = await within(dialog).findByRole('option', { name: /Carols by Candlelight/ });
    expect(carols).toHaveTextContent('24 December 2026');
    expect(within(dialog).getByRole('option', { name: /Harvest Thanksgiving/ })).toBeVisible();
    // The verb waits for a value.
    expect(within(dialog).getByRole('button', { name: 'Add to include' })).toBeDisabled();
  });

  it('swaps the value list when another type is chosen', async () => {
    const user = userEvent.setup();
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });
    await within(dialog).findByRole('option', { name: /Carols by Candlelight/ });

    await user.click(within(dialog).getByRole('option', { name: 'Weekday' }));

    expect(within(dialog).getByText('Choose a weekday')).toBeVisible();
    expect(within(dialog).queryByRole('option', { name: /Carols by Candlelight/ })).toBeNull();
    expect(within(dialog).getByRole('option', { name: 'Sunday' })).toBeVisible();
    expect(within(dialog).getByRole('option', { name: 'Weekday' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('moves between the type list and picks with the keyboard', async () => {
    const user = userEvent.setup();
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });

    const types = within(dialog).getByRole('listbox', { name: 'Target type' });
    types.focus();
    // Fluent's own listbox keys: the first step lands on Event (the active row),
    // the second moves to Period, and Enter takes it.
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(within(dialog).getByRole('option', { name: 'Period' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByText('Choose a period')).toBeVisible();
    expect(await within(dialog).findByRole('option', { name: 'Communion Week' })).toBeVisible();
  });

  it('shows Tag disabled with its note, and it cannot be selected or added', async () => {
    const user = userEvent.setup();
    const { onAdd } = renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });

    const tag = within(dialog).getByRole('option', { name: /^Tag/ });
    expect(tag).toHaveAttribute('aria-disabled', 'true');
    expect(tag).toHaveTextContent('Not available yet - the tag catalogue lands in its own round');

    await user.click(tag);
    // The refusal is the row's, not a post-hoc check: Event stays the choice.
    expect(within(dialog).getByRole('option', { name: 'Event' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByRole('button', { name: 'Add to include' })).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
    expect(within(dialog).getByText(/^Tag cannot be authored yet:/)).toBeVisible();
  });

  it('enables the verb on a pick and adds the target', async () => {
    const user = userEvent.setup();
    const { onAdd, onClose } = renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });

    await user.click(within(dialog).getByRole('option', { name: 'Weekday' }));
    const sunday = within(dialog).getByRole('option', { name: 'Sunday' });
    await user.click(sunday);

    expect(sunday).toHaveAttribute('aria-selected', 'true');
    const add = within(dialog).getByRole('button', { name: 'Add to include' });
    expect(add).toBeEnabled();
    await user.click(add);

    expect(onAdd).toHaveBeenCalledWith({ type: 'weekday', id: 'SUN', label: 'Sunday' });
    expect(onClose).toHaveBeenCalled();
  });

  it('refuses a target the side already carries', async () => {
    const user = userEvent.setup();
    const { onAdd } = renderDialog('include', [{ type: 'weekday', id: 'SUN', label: 'Sunday' }]);
    const dialog = await screen.findByRole('dialog', { name: 'Add an include target' });

    await user.click(within(dialog).getByRole('option', { name: 'Weekday' }));
    await user.click(within(dialog).getByRole('option', { name: 'Sunday' }));

    expect(
      within(dialog).getByText('That target is already on this side of Applies to.'),
    ).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Add to include' })).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('mirrors the title, the intro and the verb on the except side', async () => {
    renderDialog('exclude');
    const dialog = await screen.findByRole('dialog', { name: 'Add an except target' });

    expect(dialog).toHaveTextContent('and the row lands in Except');
    expect(dialog).toHaveTextContent('Add include opens this same dialog for Include');
    expect(within(dialog).getByRole('button', { name: 'Add to except' })).toBeVisible();
    expect(within(dialog).queryByRole('button', { name: 'Add to include' })).toBeNull();
  });
});
