import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MemberNotificationSettings,
  NotificationPreferenceRow,
} from '../../api/notification-preferences';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { MutesBlocksMemberPage } from './MutesBlocksMemberPage';

const MEMBER_NO = 'M-0431';

function row(overrides: Partial<NotificationPreferenceRow> = {}): NotificationPreferenceRow {
  return {
    id: 'pref-1',
    kind: 'event_mute',
    memberNo: MEMBER_NO,
    displayName: 'Adaeze Okonkwo',
    gender: 'female',
    age: 34,
    scopeId: 'event-1',
    scope: 'Sunday Service',
    channel: null,
    kinds: null,
    expiresAt: '2026-12-19T00:00:00.000Z',
    source: 'ussd',
    ...overrides,
  };
}

function settings(overrides: Partial<MemberNotificationSettings> = {}): MemberNotificationSettings {
  return {
    memberNo: MEMBER_NO,
    displayName: 'Adaeze Okonkwo',
    cadence: 'all',
    updatedAt: null,
    mutes: [
      row(),
      row({
        id: 'pref-2',
        kind: 'period_mute',
        scopeId: 'communion-week',
        scope: 'Communion Week',
        expiresAt: '2026-12-12T00:00:00.000Z',
      }),
    ],
    blocks: [
      row({
        id: 'pref-3',
        kind: 'channel_block',
        scopeId: null,
        scope: null,
        channel: 'whatsapp',
        expiresAt: '2027-01-18T00:00:00.000Z',
      }),
    ],
    ...overrides,
  };
}

const state = vi.hoisted(() => ({
  settings: null as MemberNotificationSettings | null,
  lifts: [] as Array<{ id: string; authorisedVia: string; reference: string }>,
  liftError: null as unknown,
  calls: 0,
}));

vi.mock('../../api/notification-preferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-preferences')>();
  return {
    ...actual,
    getMemberNotificationSettings: vi.fn(async () => {
      state.calls += 1;
      if (!state.settings) throw new Error('The gateway refused the read');
      return state.settings;
    }),
    liftNotificationMute: vi.fn(
      async (
        _base: string,
        _token: string,
        _member: string,
        id: string,
        pair: { authorisedVia: string; reference: string },
      ) => {
        if (state.liftError) throw state.liftError;
        state.lifts.push({ id, ...pair });
        return {
          ...state.settings!.mutes[0]!,
          revokedAt: '2026-12-10T00:00:00.000Z',
          revokedBy: 'officer',
        };
      },
    ),
    liftNotificationBlock: vi.fn(
      async (
        _base: string,
        _token: string,
        _member: string,
        id: string,
        pair: { authorisedVia: string; reference: string },
      ) => {
        if (state.liftError) throw state.liftError;
        state.lifts.push({ id, ...pair });
        return {
          ...state.settings!.blocks[0]!,
          revokedAt: '2026-12-10T00:00:00.000Z',
          revokedBy: 'officer',
        };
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

function renderDetail(): void {
  renderWithProviders(
    <MemoryRouter initialEntries={[`/notifications/mutes-blocks/${MEMBER_NO}`]}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route
              path="/notifications/mutes-blocks/:memberNo"
              element={<MutesBlocksMemberPage />}
            />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('MutesBlocksMemberPage', () => {
  beforeEach(() => {
    state.settings = settings();
    state.lifts = [];
    state.liftError = null;
    state.calls = 0;
  });

  it('lists the member preferences with a verb on every row', async () => {
    renderDetail();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Adaeze Okonkwo (Female, 34y)' }),
    ).toBeVisible();
    const table = await screen.findByRole('table', {
      name: 'Live mutes and blocks for Adaeze Okonkwo',
    });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByText('Sunday Service (event)')).toBeVisible();
    expect(within(table).getByText('Communion Week (period)')).toBeVisible();
    expect(within(table).getByText('WhatsApp')).toBeVisible();
    expect(within(table).getAllByText('Member')).toHaveLength(3);
    expect(within(table).getAllByRole('button', { name: 'Unmute' })).toHaveLength(2);
    expect(within(table).getByRole('button', { name: 'Unblock' })).toBeVisible();
  });

  it('opens the lift dialog with no method preselected and a disabled confirm', async () => {
    const user = userEvent.setup();
    renderDetail();

    const table = await screen.findByRole('table', {
      name: 'Live mutes and blocks for Adaeze Okonkwo',
    });
    await user.click(within(table).getAllByRole('button', { name: 'Unmute' })[0]!);

    const dialog = await screen.findByRole('dialog', { name: 'Unmute Sunday Service?' });
    expect(within(dialog).getByRole('heading', { name: 'Unmute Sunday Service?' })).toBeVisible();
    // The method is never preselected, and the confirm waits for both.
    expect(within(dialog).getByRole('radio', { name: 'In person' })).not.toBeChecked();
    expect(within(dialog).getByRole('radio', { name: 'By phone' })).not.toBeChecked();
    expect(within(dialog).queryByRole('radio', { name: /USSD/ })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Unmute' })).toBeDisabled();
  });

  it('lifts with the pair and reports it on the page', async () => {
    const user = userEvent.setup();
    renderDetail();

    const table = await screen.findByRole('table', {
      name: 'Live mutes and blocks for Adaeze Okonkwo',
    });
    await user.click(within(table).getAllByRole('button', { name: 'Unmute' })[0]!);

    const dialog = await screen.findByRole('dialog', { name: 'Unmute Sunday Service?' });
    const lid = dialog.getAttribute('aria-labelledby');
    console.log(
      'NAME',
      lid,
      document.getElementById(lid ?? '')?.textContent,
      dialog.outerHTML.slice(0, 400),
    );
    await user.click(within(dialog).getByRole('radio', { name: 'In person' }));
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Reference' }),
      'Asked at the desk',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Unmute' }));

    await waitFor(() => expect(state.lifts).toHaveLength(1));
    expect(state.lifts[0]).toMatchObject({
      authorisedVia: 'in_person',
      reference: 'Asked at the desk',
    });
    expect(await screen.findByText('Preference lifted')).toBeVisible();
    // The dialog closes: a closed Fluent surface leaves the accessibility tree,
    // so the dialog is no longer found by its name.
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Unmute Sunday Service?' })).toBeNull(),
    );
  });

  it('keeps the dialog open with the typed reference when the lift fails', async () => {
    const user = userEvent.setup();
    state.liftError = new Error('The gateway refused the lift');
    renderDetail();

    const table = await screen.findByRole('table', {
      name: 'Live mutes and blocks for Adaeze Okonkwo',
    });
    await user.click(within(table).getAllByRole('button', { name: 'Unmute' })[0]!);

    const dialog = await screen.findByRole('dialog', { name: 'Unmute Sunday Service?' });
    const lid = dialog.getAttribute('aria-labelledby');
    console.log(
      'NAME',
      lid,
      document.getElementById(lid ?? '')?.textContent,
      dialog.outerHTML.slice(0, 400),
    );
    await user.click(within(dialog).getByRole('radio', { name: 'By phone' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Reference' }), 'Called');
    await user.click(within(dialog).getByRole('button', { name: 'Unmute' }));

    expect(await screen.findByText('The gateway refused the lift')).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Unmute Sunday Service?' })).toBeVisible();
    expect(
      within(screen.getByRole('dialog', { name: 'Unmute Sunday Service?' })).getByRole('textbox', {
        name: 'Reference',
      }),
    ).toHaveValue('Called');
  });

  it('shows the empty state when the member has no live preference', async () => {
    state.settings = settings({ mutes: [], blocks: [] });
    renderDetail();

    expect(await screen.findByText('Nothing live for this member')).toBeVisible();
    // The head falls back to the plain name when no live row supplies one.
    expect(screen.getByRole('heading', { level: 1, name: 'Adaeze Okonkwo' })).toBeVisible();
  });

  it('carries a back link to the landing', async () => {
    renderDetail();

    const back = await screen.findByRole('link', { name: 'Back to live mutes and blocks' });
    expect(back).toHaveAttribute('href', '/notifications/mutes-blocks');
  });
});
