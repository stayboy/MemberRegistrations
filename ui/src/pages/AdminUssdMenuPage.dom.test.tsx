import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import type { UssdMenuBlockInput, UssdMenuLanding } from '../api/ussdMenu';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { AdminUssdMenuPage } from './AdminUssdMenuPage';

const AUDIT = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    batchId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    domain: 'activities',
    domainLabel: 'Activities',
    screenKey: 'activities.today',
    screenLabel: 'Today',
    blocked: true,
    actor: 'officer-2',
    reason: 'Pause midweek notices',
    at: '2026-12-21T16:02:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    batchId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    domain: 'attendance',
    domainLabel: 'Attendance',
    screenKey: 'attendance.day',
    screenLabel: 'A day',
    blocked: false,
    actor: 'officer-1',
    reason: null,
    at: '2026-12-20T09:14:00.000Z',
  },
];

function baseLanding(): UssdMenuLanding {
  return {
    domains: [
      {
        key: 'offerings',
        label: 'Offerings',
        state: 'open',
        childCount: 4,
        blockedCount: 0,
        screens: [
          { key: 'offerings.give', label: 'Give', blocked: false },
          { key: 'offerings.pledge', label: 'Pledge', blocked: false },
          { key: 'offerings.pledges', label: 'My pledges', blocked: false },
          { key: 'offerings.payments', label: 'My payments', blocked: false },
        ],
      },
      {
        key: 'activities',
        label: 'Activities',
        state: 'blocked',
        childCount: 3,
        blockedCount: 3,
        screens: [
          { key: 'activities.today', label: 'Today', blocked: true },
          { key: 'activities.week', label: 'This week', blocked: true },
          { key: 'activities.date', label: 'A date', blocked: true },
        ],
      },
      {
        key: 'attendance',
        label: 'Attendance',
        state: 'partial',
        childCount: 4,
        blockedCount: 2,
        screens: [
          { key: 'attendance.day', label: 'A day', blocked: true },
          { key: 'attendance.period', label: 'Period', blocked: true },
          { key: 'attendance.present', label: 'Present code', blocked: false },
          { key: 'attendance.clocking', label: 'Clocking', blocked: false },
        ],
      },
      {
        key: 'welfare',
        label: 'Welfare & Services',
        state: 'open',
        childCount: 3,
        blockedCount: 0,
        screens: [
          { key: 'welfare.list', label: 'Services', blocked: false },
          { key: 'welfare.product', label: 'Subscribe', blocked: false },
          { key: 'welfare.my_services', label: 'My services', blocked: false },
        ],
      },
      {
        key: 'notifications',
        label: 'Notifications',
        state: 'open',
        childCount: 4,
        blockedCount: 0,
        screens: [
          { key: 'notifications.inbox', label: 'Inbox', blocked: false },
          { key: 'notifications.item', label: 'Item', blocked: false },
          { key: 'notifications.settings', label: 'Alert settings', blocked: false },
          { key: 'notifications.upcoming', label: 'Upcoming', blocked: false },
        ],
      },
      {
        key: 'profile',
        label: 'My Profile',
        state: 'open',
        childCount: 1,
        blockedCount: 0,
        screens: [{ key: 'profile.profile', label: 'Profile', blocked: false }],
      },
      {
        key: 'register',
        label: 'Register',
        state: 'open',
        childCount: 1,
        blockedCount: 0,
        screens: [{ key: 'register.registration', label: 'Registration', blocked: false }],
      },
    ],
    audit: AUDIT,
    auditTotal: AUDIT.length,
  };
}

function blockedLanding(): UssdMenuLanding {
  const landing = baseLanding();
  const domains = landing.domains.map((domain) => {
    if (domain.key === 'offerings') {
      return {
        ...domain,
        state: 'blocked' as const,
        blockedCount: 4,
        screens: domain.screens.map((screen) => ({ ...screen, blocked: true })),
      };
    }
    if (domain.key === 'notifications') {
      return {
        ...domain,
        state: 'partial' as const,
        blockedCount: 1,
        screens: domain.screens.map((screen) =>
          screen.key === 'notifications.upcoming' ? { ...screen, blocked: true } : screen,
        ),
      };
    }
    return domain;
  });
  const audit = [
    ...Array.from({ length: 5 }, (_, index) => ({
      id: `33333333-3333-4333-8333-33333333333${index}`,
      batchId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      domain: index < 4 ? 'offerings' : 'notifications',
      domainLabel: index < 4 ? 'Offerings' : 'Notifications',
      screenKey: index < 4 ? `offerings.s${index}` : 'notifications.upcoming',
      screenLabel: index < 4 ? 'Give' : 'Upcoming',
      blocked: true,
      actor: 'officer-1',
      reason: 'Carrier budget: trim the menu',
      at: '2026-12-22T09:41:00.000Z',
    })),
    ...landing.audit,
  ];
  return { ...landing, domains, audit, auditTotal: audit.length };
}

function unblockedLanding(): UssdMenuLanding {
  const landing = baseLanding();
  const domains = landing.domains.map((domain) =>
    domain.key === 'activities'
      ? {
          ...domain,
          state: 'partial' as const,
          blockedCount: 2,
          screens: domain.screens.map((screen) =>
            screen.key === 'activities.today' ? { ...screen, blocked: false } : screen,
          ),
        }
      : domain,
  );
  const audit = [
    {
      id: '44444444-4444-4444-8444-444444444444',
      batchId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      domain: 'activities',
      domainLabel: 'Activities',
      screenKey: 'activities.today',
      screenLabel: 'Today',
      blocked: false,
      actor: 'officer-1',
      reason: null,
      at: '2026-12-22T10:00:00.000Z',
    },
    ...landing.audit,
  ];
  return { ...landing, domains, audit, auditTotal: audit.length };
}

const STATE = vi.hoisted(() => ({
  landing: null as UssdMenuLanding | null,
  load: vi.fn(async (_baseUrl: string, _token: string) => baseLanding()),
  block: vi.fn(async (_baseUrl: string, _token: string, _input: UssdMenuBlockInput) => ({
    blocked: [] as string[],
    batchId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  })),
  unblock: vi.fn(async (_baseUrl: string, _token: string, _input: { screenKey: string }) => ({
    unblocked: ['activities.today'],
    batchId: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  })),
}));

vi.mock('../api/ussdMenu', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/ussdMenu')>();
  return {
    ...actual,
    getUssdMenu: vi.fn(async (baseUrl: string, token: string) => STATE.load(baseUrl, token)),
    blockUssdScreens: vi.fn(async (baseUrl: string, token: string, input: UssdMenuBlockInput) =>
      STATE.block(baseUrl, token, input),
    ),
    unblockUssdScreen: vi.fn(async (baseUrl: string, token: string, input: { screenKey: string }) =>
      STATE.unblock(baseUrl, token, input),
    ),
  };
});

vi.mock('../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/gateway')>();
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

function renderPage(): void {
  renderWithProviders(
    <MemoryRouter>
      <ThemeProvider>
        <DateTimeProvider>
          <AdminUssdMenuPage />
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

async function selectOfferingsAndUpcoming(user: ReturnType<typeof userEvent.setup>) {
  const table = await screen.findByRole('table', { name: 'USSD domains' });
  await user.click(within(table).getByRole('checkbox', { name: 'Select all Offerings screens' }));
  await user.click(within(table).getByRole('button', { name: 'Expand Notifications' }));
  await user.click(within(table).getByRole('checkbox', { name: 'Select Notifications: Upcoming' }));
  return table;
}

describe('AdminUssdMenuPage landing', () => {
  beforeEach(() => {
    STATE.landing = baseLanding();
    STATE.load.mockReset();
    STATE.load.mockImplementation(async () => STATE.landing!);
    STATE.block.mockReset();
    STATE.unblock.mockReset();
  });

  it('renders the seven domains in member-menu order with derived state, counts and audit history', async () => {
    renderPage();

    const table = await screen.findByRole('table', { name: 'USSD domains' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(8); // header + seven domains
    expect(within(rows[1]!).getByText('Offerings')).toBeVisible();
    expect(within(rows[2]!).getByText('Activities')).toBeVisible();
    expect(within(rows[3]!).getByText('Attendance')).toBeVisible();
    expect(within(rows[4]!).getByText('Welfare & Services')).toBeVisible();
    expect(within(rows[5]!).getByText('Notifications')).toBeVisible();
    expect(within(rows[6]!).getByText('My Profile')).toBeVisible();
    expect(within(rows[7]!).getByText('Register')).toBeVisible();
    expect(within(table).getAllByText('Open').length).toBeGreaterThan(0);
    expect(within(table).getByText('Blocked')).toBeTruthy();
    expect(within(table).getByText('Partial')).toBeTruthy();
    expect(within(table).getAllByText(/hidden/).length).toBeGreaterThan(0);
    expect(
      within(table).getByRole('checkbox', { name: 'Select all Activities screens' }),
    ).toBeDisabled();
    expect(screen.getByText('7 domains · 20 child screens · 5 blocked · 0 selected')).toBeVisible();

    const history = screen.getByRole('table', { name: 'Feature block history' });
    const auditRows = within(history).getAllByRole('row');
    expect(auditRows).toHaveLength(3); // header + 2 rows
    expect(within(auditRows[1]!).getByText('Activities')).toBeVisible();
    expect(within(auditRows[1]!).getByText('Today')).toBeVisible();
    expect(within(auditRows[1]!).getByText('officer-2')).toBeVisible();
    expect(within(auditRows[1]!).getByText('Pause midweek notices')).toBeVisible();
    expect(within(auditRows[2]!).getByText('Unblocked')).toBeVisible();
    expect(within(auditRows[2]!).getByText('-')).toBeVisible();
  });

  it('selects domain and child screens with tri-state checkboxes and a header select-all', async () => {
    const user = userEvent.setup();
    renderPage();

    const table = await screen.findByRole('table', { name: 'USSD domains' });
    const blockVerb = screen.getByRole('button', { name: 'Block selected (0)' });
    expect(blockVerb).toBeDisabled();

    await user.click(within(table).getByRole('checkbox', { name: 'Select all Offerings screens' }));
    expect(screen.getByRole('button', { name: 'Block selected (4)' })).toBeEnabled();

    await user.click(within(table).getByRole('button', { name: 'Expand Offerings' }));
    await user.click(within(table).getByRole('checkbox', { name: 'Select Offerings: Give' }));
    expect(screen.getByRole('button', { name: 'Block selected (3)' })).toBeEnabled();
    expect(
      within(table).getByRole('checkbox', { name: 'Select all Offerings screens' }),
    ).toBePartiallyChecked();

    await user.click(within(table).getByRole('checkbox', { name: 'Select all open screens' }));
    expect(screen.getByRole('button', { name: 'Block selected (15)' })).toBeEnabled();

    await user.click(within(table).getByRole('checkbox', { name: 'Select all open screens' }));
    expect(screen.getByRole('button', { name: 'Block selected (0)' })).toBeDisabled();
  });

  it('opens the grouped confirmation dialog, deselects in-dialog, validates the reason and blocks', async () => {
    const user = userEvent.setup();
    renderPage();
    await selectOfferingsAndUpcoming(user);

    await user.click(screen.getByRole('button', { name: 'Block selected (5)' }));
    const dialog = await screen.findByRole('dialog', { name: 'Block 5 screens?' });
    expect(within(dialog).getByText('4 of 4 selected')).toBeVisible();
    expect(within(dialog).getByText('1 of 4 selected')).toBeVisible();
    expect(within(dialog).getByText('Give')).toBeVisible();
    expect(within(dialog).getByText('Upcoming')).toBeVisible();
    expect(within(dialog).getByText(/Blocking a domain hides all of its screens/)).toBeVisible();

    // In-dialog deselect follows the count, title and confirm label.
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Block Notifications: Upcoming' }),
    );
    expect(within(dialog).getByText('Block 4 screens?')).toBeVisible();
    expect(within(dialog).queryByText('1 of 4 selected')).toBeNull();
    const confirmDisabled = within(dialog).getByRole('button', { name: 'Block 4 screens' });
    expect(confirmDisabled).toBeDisabled();
    expect(within(dialog).getByText('A reason is required before you can block.')).toBeVisible();

    // Close and re-open after re-selecting Upcoming so the batch covers two domains.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByLabelText('Select Notifications: Upcoming'));
    const blockFive = screen.getByText('Block selected (5)').closest('button');
    expect(blockFive).not.toBeNull();
    await user.click(blockFive!);
    const dialogAgain = await screen.findByRole('dialog', { name: 'Block 5 screens?' });

    const reason = within(dialogAgain).getByRole('textbox', { name: 'Reason (required)' });
    await user.type(reason, '   ');
    expect(within(dialogAgain).getByRole('button', { name: 'Block 5 screens' })).toBeDisabled();
    await user.clear(reason);
    await user.type(reason, '  Carrier budget: trim menus  ');
    expect(within(dialogAgain).getByRole('button', { name: 'Block 5 screens' })).toBeEnabled();

    STATE.block.mockImplementation(async (_baseUrl, _token, input) => {
      STATE.landing = blockedLanding();
      return {
        blocked: [...input.screenKeys],
        batchId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      };
    });
    await user.click(within(dialogAgain).getByRole('button', { name: 'Block 5 screens' }));

    await waitFor(() => expect(STATE.block).toHaveBeenCalledTimes(1));
    expect(STATE.block.mock.calls[0]![2]).toEqual({
      screenKeys: [
        'offerings.give',
        'offerings.pledge',
        'offerings.pledges',
        'offerings.payments',
        'notifications.upcoming',
      ],
      reason: 'Carrier budget: trim menus',
    });
    expect(await screen.findByText('5 screens blocked.')).toBeVisible();
    expect(
      screen.getByText(
        /Offerings is gone, Notifications keeps 3 of 4 screens; no notice is shown\./,
      ),
    ).toBeVisible();
    const cleared = await screen.findByText('Block selected (0)');
    expect(cleared.closest('button')).toBeDisabled();
    expect(
      await screen.findByText('7 domains · 20 child screens · 10 blocked · 0 selected'),
    ).toBeVisible();
    expect(STATE.load.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Blocked').length).toBeGreaterThanOrEqual(2);
  });

  it('keeps the dialog, selection and reason on a 422 refusal and shows the inline error', async () => {
    const user = userEvent.setup();
    STATE.block.mockRejectedValue(
      new ApiError(422, 'A reason is required before you can block.', {
        code: 'reason_required',
        title: 'Validation failed',
        status: 422,
      }),
    );
    renderPage();
    await selectOfferingsAndUpcoming(user);

    await user.click(screen.getByRole('button', { name: 'Block selected (5)' }));
    const dialog = await screen.findByRole('dialog', { name: 'Block 5 screens?' });
    const reason = within(dialog).getByRole('textbox', { name: 'Reason (required)' });
    await user.type(reason, 'Carrier budget');
    await user.click(within(dialog).getByRole('button', { name: 'Block 5 screens' }));

    await waitFor(() => expect(STATE.block).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('dialog', { name: 'Block 5 screens?' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Reason (required)' })).toHaveValue(
      'Carrier budget',
    );
    expect(screen.getByText('A reason is required before you can block.')).toBeVisible();
    expect(screen.getByText('Block selected (5)')).toBeVisible();
  });

  it('refreshes and reports changed domains on a stale selection, keeping the dialog and reason', async () => {
    const user = userEvent.setup();
    STATE.block.mockRejectedValue(
      new ApiError(409, 'One or more selected screens are already blocked: offerings.give', {
        code: 'stale_selection',
        title: 'Conflict',
        status: 409,
      }),
    );
    renderPage();
    await selectOfferingsAndUpcoming(user);
    const loadsBefore = STATE.load.mock.calls.length;

    await user.click(screen.getByRole('button', { name: 'Block selected (5)' }));
    const dialog = await screen.findByRole('dialog', { name: 'Block 5 screens?' });
    const reason = within(dialog).getByRole('textbox', { name: 'Reason (required)' });
    await user.type(reason, 'Carrier budget');
    // The concurrent officer blocked Offerings and Upcoming before submit.
    STATE.load.mockImplementation(async () => {
      STATE.landing = blockedLanding();
      return STATE.landing;
    });
    await user.click(within(dialog).getByRole('button', { name: 'Block 5 screens' }));

    await waitFor(() => expect(screen.getByText(/Offerings is now Blocked/)).toBeVisible());
    expect(STATE.load.mock.calls.length).toBeGreaterThan(loadsBefore);
    expect(await screen.findByRole('dialog', { name: 'Block 5 screens?' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Reason (required)' })).toHaveValue(
      'Carrier budget',
    );
    expect(screen.getByText(/Notifications is now Partial/)).toBeVisible();
  });

  it('unblocks one blocked screen after a lightweight confirm and records a null reason', async () => {
    const user = userEvent.setup();
    STATE.unblock.mockImplementation(async (_baseUrl, _token, input) => {
      STATE.landing = unblockedLanding();
      return { unblocked: [input.screenKey], batchId: 'ffffffff-ffff-4fff-8fff-ffffffffffff' };
    });
    renderPage();

    const table = await screen.findByRole('table', { name: 'USSD domains' });
    await user.click(within(table).getByRole('button', { name: 'Expand Activities' }));
    await user.click(within(table).getByRole('button', { name: 'Unblock Activities: Today' }));

    const dialog = await screen.findByRole('dialog', { name: 'Unblock Today?' });
    expect(
      within(dialog).getByText(
        /It returns to the member USSD menu silently, and no notice is shown/,
      ),
    ).toBeVisible();
    expect(within(dialog).queryByRole('textbox')).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Unblock' }));

    await waitFor(() => expect(STATE.unblock).toHaveBeenCalledTimes(1));
    expect(STATE.unblock.mock.calls[0]![2]).toEqual({ screenKey: 'activities.today' });
    expect(await screen.findByText('1 screen unblocked.')).toBeVisible();
    expect(screen.getAllByText('Unblocked').length).toBeGreaterThan(0);
    expect(screen.getAllByText('-').length).toBeGreaterThan(0);
  });
});

describe('AdminUssdMenuPage states', () => {
  beforeEach(() => {
    STATE.landing = baseLanding();
    STATE.load.mockReset();
    STATE.load.mockImplementation(async () => STATE.landing!);
    STATE.block.mockReset();
    STATE.unblock.mockReset();
  });

  it('shows an empty history caption when there are no audit rows', async () => {
    STATE.load.mockImplementation(async () => ({
      ...baseLanding(),
      audit: [],
      auditTotal: 0,
    }));
    renderPage();
    expect(await screen.findByText('No menu changes yet')).toBeVisible();
  });

  it('shows the loading spinner while the landing read is pending', () => {
    STATE.load.mockImplementation(() => new Promise<UssdMenuLanding>(() => {}));
    renderPage();
    expect(screen.getByText('Loading USSD menu.')).toBeVisible();
  });

  it('shows an error MessageBar with Retry when the read fails, then recovers', async () => {
    const user = userEvent.setup();
    let first = true;
    STATE.load.mockImplementation(async () => {
      if (first) {
        first = false;
        throw new Error('The database is unreachable.');
      }
      return STATE.landing!;
    });
    renderPage();
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getByText('USSD menu could not be loaded')).toBeVisible();
    expect(screen.getByText('The database is unreachable.')).toBeVisible();

    await user.click(retry);
    expect(await screen.findByRole('table', { name: 'USSD domains' })).toBeVisible();
  });
});
