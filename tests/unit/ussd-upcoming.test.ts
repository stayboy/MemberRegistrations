import { describe, expect, it } from 'vitest';
import { isGsm7 } from '../../src/domain/gsm7.js';
import {
  advance,
  render,
  type UssdContext,
  type UssdServices,
  type UssdSessionInfo,
  type UssdUpcomingRow,
} from '../../src/ussd/machine.js';
import { emptyUpcomingContext, sessionFor, upcomingRows } from '../helpers/ussd-context.js';

const services = {} as UssdServices;

const upcoming: UssdUpcomingRow[] = upcomingRows();

function sessionWith(overrides: Partial<UssdSessionInfo> = {}, budget = 182): UssdSessionInfo {
  return { ...sessionFor(budget), ...overrides };
}

describe('the Upcoming screen', () => {
  it('renders three rows at 182 with event - kind - UTC date, no row keys, and 0 More', () => {
    const context: UssdContext = {
      ...emptyUpcomingContext(),
      upcoming,
      upcomingPage: 0,
    };
    const rendered = render('notifications.upcoming', context, sessionWith(), services);
    const lines = rendered.text.split('\n');
    expect(lines[0]).toBe('Upcoming');
    expect(lines).toContain('Annual Harvest... - Reminder - 12 Jan');
    expect(lines).toContain('Ama birthday - Notice - 19 Jan');
    expect(lines).toContain('Youth Night - Change - 24 Jan');
    expect(lines).not.toContain('Choir Practice - Last call - 1 Feb');
    expect(lines[lines.length - 3]).toBe('0 More');
    expect(lines).toContain('9 Back');
    expect(lines).toContain('00 Main');
    expect(rendered.text.length).toBeLessThanOrEqual(182);
    expect(isGsm7(rendered.text)).toBe(true);
    // Rows are inert display lines: no row carries its own key.
    for (const line of lines.slice(1, 4)) expect(line).not.toMatch(/^\d+ /);
  });

  it('renders two rows at 120 with the short footer and fits', () => {
    const context: UssdContext = {
      ...emptyUpcomingContext(),
      upcoming,
      upcomingPage: 0,
    };
    const rendered = render('notifications.upcoming', context, sessionWith({}, 120), services);
    const lines = rendered.text.split('\n');
    expect(lines).toEqual([
      'Upcoming',
      'Annual Harvest... - Reminder - 12 Jan',
      'Ama birthday - Notice - 19 Jan',
      '0 More',
      '9 Back',
      '00 Main',
    ]);
    expect(rendered.text.length).toBeLessThanOrEqual(120);
    expect(isGsm7(rendered.text)).toBe(true);
  });

  it('renders the empty state as Upcoming + Nothing upcoming with the standard footer only', () => {
    const rendered = render(
      'notifications.upcoming',
      emptyUpcomingContext(),
      sessionWith(),
      services,
    );
    expect(rendered.text).toBe(['Upcoming', 'Nothing upcoming', '9 Back', '00 Main'].join('\n'));
  });

  it('keeps the longest kind label (Last call) and three rows inside 182', () => {
    const lastCall = upcoming.map((row) => ({ ...row, kind: 'last' as const }));
    const context: UssdContext = { ...emptyUpcomingContext(), upcoming: lastCall };
    const rendered = render('notifications.upcoming', context, sessionWith(), services);
    expect(rendered.text.length).toBeLessThanOrEqual(182);
    expect(rendered.text).toContain('Annual Harvest... - Last call - 12 Jan');
  });
});

describe('Upcoming interactions', () => {
  it('opens from the inbox fixed 7 key with the caller row list ready', async () => {
    const stub = {
      notificationUpcoming: async () => upcoming,
    } as unknown as UssdServices;
    const inbox = render(
      'notifications',
      {
        ...emptyUpcomingContext(),
        notifications: [],
        pendingCount: 0,
        notificationCursor: undefined,
      },
      sessionWith(),
      services,
    );
    expect(inbox.text).toContain('7 Upcoming');
    expect(inbox.text).toContain('8 Profile');
    const opened = await advance(
      'notifications',
      { ...emptyUpcomingContext(), notifications: [], pendingCount: 0 },
      '7',
      sessionWith(),
      stub,
    );
    expect(opened.state).toBe('notifications.upcoming');
    expect(opened.context.upcoming).toEqual(upcoming);
    expect(opened.context.upcomingPage).toBe(0);
  });

  it('pages with 0, rejects inert row keys with Invalid, and keeps Back to the inbox', async () => {
    const context: UssdContext = { ...emptyUpcomingContext(), upcoming, upcomingPage: 0 };
    const rowPress = await advance('notifications.upcoming', context, '1', sessionWith(), services);
    expect(rowPress.state).toBe('notifications.upcoming');
    expect(render(rowPress.state, rowPress.context, sessionWith(), services).text).toContain(
      'Invalid',
    );

    const page = await advance('notifications.upcoming', context, '0', sessionWith(), services);
    expect(page.state).toBe('notifications.upcoming');
    expect(page.context.upcomingPage).toBe(1);
    const second = render(page.state, page.context, sessionWith(), services);
    expect(second.text).toContain('Choir Practice - Last call - 1 Feb');
    expect(second.text).not.toContain('0 More');

    const pastEnd = await advance(
      'notifications.upcoming',
      page.context,
      '0',
      sessionWith(),
      services,
    );
    expect(render(pastEnd.state, pastEnd.context, sessionWith(), services).text).toContain(
      'Invalid',
    );

    const back = await advance('notifications.upcoming', context, '9', sessionWith(), services);
    expect(back.state).toBe('notifications');

    const main = await advance('notifications.upcoming', context, '00', sessionWith(), services);
    expect(main.state).toBe('main');
  });

  it('omits Upcoming from the inbox and refuses 7 when the screen is blocked', async () => {
    const blocked = sessionWith({ blockedScreens: ['notifications.upcoming'] });
    const inbox = render(
      'notifications',
      {
        ...emptyUpcomingContext(),
        notifications: [],
        pendingCount: 0,
        notificationCursor: undefined,
      },
      blocked,
      services,
    );
    expect(inbox.text).not.toContain('7 Upcoming');
    expect(inbox.text).toContain('8 Profile');

    const refused = await advance(
      'notifications',
      { ...emptyUpcomingContext(), notifications: [], pendingCount: 0 },
      '7',
      blocked,
      services,
    );
    expect(refused.state).toBe('notifications');
    expect(render(refused.state, refused.context, blocked, services).text).toContain('Invalid');
  });

  it('returns a stale Upcoming frame to the main menu silently when blocked', async () => {
    const blocked = sessionWith({ blockedScreens: ['notifications.upcoming'] });
    const context: UssdContext = { ...emptyUpcomingContext(), upcoming, upcomingPage: 1 };
    const result = await advance('notifications.upcoming', context, '0', blocked, services);
    expect(result.state).toBe('main');
    const main = render(result.state, result.context, blocked, services);
    expect(main.text).toBe(
      [
        'Main',
        '1 Offerings',
        '2 Activities',
        '3 Attendance',
        '4 Welfare',
        '5 Notifications',
        '6 Profile',
        '7 Exit',
      ].join('\n'),
    );
    expect(main.text).not.toContain('Invalid');
    expect(main.text).not.toContain('Upcoming');
  });

  it('hides the Notifications domain and renumbers the menu when all four screens are blocked', () => {
    const blocked = sessionWith({
      blockedScreens: [
        'notifications.inbox',
        'notifications.item',
        'notifications.settings',
        'notifications.upcoming',
      ],
    });
    const main = render('main', {}, blocked, services);
    expect(main.text).toBe(
      [
        'Main',
        '1 Offerings',
        '2 Activities',
        '3 Attendance',
        '4 Welfare',
        '5 Profile',
        '6 Exit',
      ].join('\n'),
    );
    expect(main.text).not.toContain('Notifications');
  });
});
