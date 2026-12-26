import { describe, expect, it } from 'vitest';
import { GLOSSARY, GLOSSARY_KEYS, full, t, type GlossaryKey } from '../../src/ussd/glossary.js';
import { money, parseAmount, parseUssdDate, shortDate, truncate } from '../../src/ussd/format.js';
import {
  STATES,
  advance,
  parentOf,
  render,
  type UssdContext,
  type UssdServices,
  type UssdSessionInfo,
} from '../../src/ussd/machine.js';
import { domainForState, screenForState } from '../../src/ussd/screens.js';
import {
  accessContext,
  emptyInboxContext,
  emptyMutedContext,
  notificationBlocks,
  notificationMessages,
  notificationsContext,
  sessionFor,
} from '../helpers/ussd-context.js';

const services = {} as UssdServices;

const memberSession: UssdSessionInfo = {
  phone: '8012345678',
  phoneHash: 'a'.repeat(64),
  member: {
    id: 'm1',
    memberNo: 'M-1001',
    firstName: 'Ama',
    lastName: 'Mensah',
    hasUnprovenContact: true,
    confirmed: false,
  },
  anonymous: false,
};

const anonymousSession: UssdSessionInfo = {
  phone: '8099999999',
  phoneHash: 'b'.repeat(64),
  member: null,
  anonymous: true,
};

function offerings(): NonNullable<UssdContext['offerings']> {
  return [
    { id: 'o1', name: 'Welfare Fund Appeal 1', currency: 'GHS' },
    { id: 'o2', name: 'Building Fund Appeal', currency: 'GHS' },
    { id: 'o3', name: 'Missions Fund Appeal', currency: 'GHS' },
    { id: 'o4', name: 'Youth Fund Appeal One', currency: 'GHS' },
    { id: 'o5', name: 'Music Fund Appeal One', currency: 'GHS' },
    { id: 'o6', name: 'Harvest Fund Appeal 1', currency: 'GHS' },
  ];
}

function contextFor(state: (typeof STATES)[number]): UssdContext {
  const list = offerings();
  const base: UssdContext = {
    event: { id: 'e1', name: 'Sunday Celebration Service', sessionDate: '2026-12-12' },
    offerings: list,
    offeringPage: 0,
    flow: 'give',
    amountMinor: 5000,
    currency: 'GHS',
    selected: ['o1'],
    selectedPledge: {
      id: 'p1',
      offeringId: 'o1',
      offeringName: 'Welfare Fund Appeal 1',
      eventId: 'e1',
      sessionDate: '2026-12-12',
      amountMinor: 7000,
      currency: 'GHS',
      expectedOn: '2026-12-31',
    },
    pledges: [1, 2, 3].map((index) => ({
      id: `p${index}`,
      offeringId: 'o1',
      offeringName: 'Welfare Fund Appeal 1',
      eventId: 'e1',
      sessionDate: '2026-12-12',
      amountMinor: 7000,
      currency: 'GHS',
      expectedOn: '2026-12-31',
    })),
    pledgePage: 0,
    expectedOn: '2026-12-31',
    idempotencyKey: 'USSD-ABCDEF1234',
    groupReference: 'MR-ABCDEFGHIJ',
    summary: {
      currency: 'GHS',
      week: { from: '2026-12-07', to: '2026-12-12', paidMinor: 5000 },
      quarter: { from: '2026-10-01', to: '2026-12-12', paidMinor: 5000 },
      year: { from: '2026-01-01', to: '2026-12-12', paidMinor: 5000 },
      topEvents: [
        { eventId: 'e1', name: 'Sunday Celebration Service', paidMinor: 5000 },
        { eventId: 'e2', name: 'Midweek Bible Teaching', paidMinor: 3000 },
        { eventId: 'e3', name: 'Youth Convention Gathering', paidMinor: 2000 },
      ],
    },
    returnState: 'offerings',
    messageKey: 'error.no_event',
    activities: [
      {
        id: 'e1',
        name: 'Sunday Celebration Service',
        sessionDate: '2026-12-12',
        tracksMembers: true,
      },
      {
        id: 'e2',
        name: 'Midweek Bible Teaching',
        sessionDate: '2026-12-12',
        tracksMembers: true,
      },
    ],
    activitiesDate: '2026-12-12',
    activitiesMore: true,
    weekActivities: [1, 2, 3, 4, 5, 6].map((index) => ({
      id: `e${index}`,
      name: `Week Event ${index}`,
      sessionDate: '2026-12-13',
      tracksMembers: true,
    })),
    weekPage: 0,
    activity: {
      id: 'e1',
      occurrenceId: 'o1',
      name: 'Harvest Service',
      sessionDate: '2026-11-09',
      tracksMembers: true,
      venue: 'Main Auditorium',
      startTime: '09:00',
    },
    activityMedia: [
      { id: 'm1', title: 'Order of service', kind: 'pdf', shortPath: 'bit.ly/9c1e4a7b2d' },
      { id: 'm2', title: 'Watch the service live', kind: 'link', shortPath: 'bit.ly/4b7d2e9a0c' },
    ],
    mediaPage: 0,
    attendanceSession: {
      id: 'e1',
      name: 'Sunday Celebration Service',
      sessionDate: '2026-12-12',
    },
    attendanceEvent: { present: 2, expected: 10, memberPresent: false },
    attendanceSummary: {
      from: '2026-12-12',
      to: '2026-12-12',
      attended: 2,
      expected: 3,
      events: [
        { eventId: 'e1', name: 'Sunday Celebration Service', sessionDate: '2026-12-12' },
        { eventId: 'e2', name: 'Midweek Bible Teaching', sessionDate: '2026-12-10' },
      ],
    },
    attendanceDate: '2026-12-12',
    attendanceFrom: '2026-12-12',
    attendanceTo: '2026-12-12',
    memberContext: { isPresbyter: true, presbyterRank: 1 },
    profile: {
      memberNo: 'M-1001',
      name: 'Ama Mensah',
      gender: 'female',
      age: 32,
      ministries: ['Welfare', 'Music'],
      shepherd: {
        memberNo: 'M-2001',
        name: 'Grace Okafor',
        gender: 'female',
        age: 40,
      },
      attendance: {
        status: 'regular',
        attended: 4,
        expected: 5,
        window: 5,
        lastAttendedOn: '2026-12-10',
      },
    },
    code: '123456',
    firstName: 'Ama',
    lastName: 'Mensah',
    delegateMemberNo: 'M-1002',
    delegateName: 'Kofi Boateng',
    doneLabel: 'Kofi Boateng',
    headcount: {
      id: 'hc1',
      mode: 'adults',
      asOf: '2026-12-12T09:15:00.000Z',
      total: 90,
      lines: [
        { code: 'adult-male', label: 'Adult men', count: 20 },
        { code: 'adult-female', label: 'Adult women', count: 30 },
        { code: 'child-unspecified', label: 'Children', count: 40 },
      ],
    },
    headcountMode: 'adults',
    headcountCorrecting: false,
    headcountPending: {
      mode: 'adults',
      counts: [20, 30, 40],
    },
    headcountTotal: 90,
    requestReference: 'REG-ABCDEF',
    welfareProducts: [1, 2, 3, 4].map((index) => ({
      code: `W-${index}`,
      name: `Welfare Product ${index}`,
      premiumMinor: 3000,
      currency: 'GHS',
      periodMonths: 12,
      covers: index === 2 ? 'household' : 'individual',
      maxDependents: index === 2 ? 2 : 0,
      allowedRelationships: index === 2 ? ['spouse', 'child'] : [],
    })),
    welfarePage: 0,
    welfareProduct: {
      code: 'W-1',
      name: 'Welfare Product 1',
      premiumMinor: 3000,
      currency: 'GHS',
      periodMonths: 12,
      covers: 'individual',
      maxDependents: 0,
      allowedRelationships: [],
    },
    welfareDependents: [
      { memberNo: 'M-3001', name: 'Grace Mensah', relationship: 'spouse' },
      { memberNo: 'M-3002', name: 'Kofi Mensah', relationship: 'child' },
      { memberNo: 'M-3003', name: 'Yaa Mensah', relationship: 'child' },
    ],
    welfareDependentsPhase: 'list',
    welfareSelectedDependents: ['M-3001', 'M-3002'],
    welfareServices: [
      {
        id: 's1',
        name: 'Welfare Product 1',
        status: 'active',
        source: 'owned',
        paidBy: 'member',
        periodEnd: '2027-12-12',
        claimedTotalMinor: 12000,
        currency: 'GHS',
        policyholder: null,
        relationship: null,
      },
      {
        id: 's2',
        name: 'Welfare Product 2',
        status: 'expired',
        source: 'owned',
        paidBy: 'church',
        periodEnd: '2026-01-12',
        claimedTotalMinor: 0,
        currency: 'GHS',
        policyholder: null,
        relationship: null,
      },
    ],
    welfareServicesPage: 0,
    welfareSubscription: { id: 's-00000000-0000-0000-0000-000000000000', paidBy: 'member' },
    ...notificationsContext(),
    ...accessContext(),
  };

  if (state === 'notifications.block' || state === 'notifications.block_done') {
    base.selectedPreference = notificationBlocks()[1];
  }
  if (state === 'notifications.duration') {
    base.durationScope = { kind: 'block', channel: 'sms' };
  }
  if (state === 'notifications') {
    const widest = ['Convention Opening Night', 'Convention Closing Night'];
    base.notifications = notificationMessages().map((message, index) =>
      index < widest.length ? { ...message, eventName: widest[index]! } : message,
    );
  }
  if (state === 'offerings.pledge_date' || state === 'offerings.pledge_confirm') {
    base.flow = 'pledge';
  }
  if (state === 'offerings.split') {
    base.selected = ['o1', 'o2', 'o3', 'o4', 'o5'];
    base.split = [1000, 1000, 1000, 1000, 1000];
  }
  if (state === 'offerings.confirm') {
    base.selected = ['o1', 'o2'];
    base.split = [2000, 3000];
  }
  if (state === 'error') {
    base.terminal = false;
  }
  if (state === 'verify.sent') {
    base.verification = { channel: 'email', masked: 'a***@example.com' };
  }
  return base;
}

describe('USSD display glossary', () => {
  it('has a full and a short form for every key', () => {
    for (const key of GLOSSARY_KEYS) {
      expect(GLOSSARY[key].full.length, key).toBeGreaterThan(0);
      expect(GLOSSARY[key].short.length, key).toBeGreaterThan(0);
      expect(t(key)).toBe(GLOSSARY[key].short);
      expect(full(key)).toBe(GLOSSARY[key].full);
    }
  });

  it('keeps static menu labels at 16 characters and prompt lines at 60', () => {
    for (const key of GLOSSARY_KEYS) {
      const entry = GLOSSARY[key];
      if (
        key.startsWith('menu.') ||
        key.startsWith('nav.') ||
        key.startsWith('action.') ||
        key.startsWith('headcount.') ||
        key === 'status.no_headcount'
      ) {
        expect(entry.short.length, `${key} short`).toBeLessThanOrEqual(16);
      }
      if (key.startsWith('prompt.')) {
        expect(entry.full.length, `${key} full`).toBeLessThanOrEqual(60);
        expect(entry.short.length, `${key} short`).toBeLessThanOrEqual(60);
      }
    }
  });

  it('renders every registered state inside the 182-character budget', () => {
    for (const state of STATES) {
      const rendered = render(state, contextFor(state), memberSession, services);
      expect(rendered.state, state).toBe(state);
      expect(rendered.text.length, `${state}: ${rendered.text}`).toBeLessThanOrEqual(182);
      expect(rendered.text.trim().length, state).toBeGreaterThan(0);
    }
  });

  it('registers the member-initiated verification action and notice (MR-54, MR-55)', () => {
    expect(STATES).toContain('verify.sent');
    expect(parentOf('verify.sent')).toBe('profile');
    expect(t('action.verify_contact')).toBe('Verify');
    expect(full('status.verification_sent')).toBe(
      'A code was sent to <mask>. Open the link we sent.',
    );

    const profile = render('profile', contextFor('profile'), memberSession, services);
    expect(profile.text).toContain('1 Verify contact');
    expect(profile.options.map((option) => option.key)).toContain('1');

    const sent = render('verify.sent', contextFor('verify.sent'), memberSession, services);
    expect(sent.text).toContain('a***@example.com');
    expect(sent.text).toContain('Open the link we sent.');
    expect(sent.text).not.toContain('<mask>');
    expect(sent.options.map((option) => option.key)).toEqual(['9', '00']);
    expect(sent.text.length).toBeLessThanOrEqual(182);

    const proven = render(
      'profile',
      contextFor('profile'),
      { ...memberSession, member: { ...memberSession.member!, confirmed: true } },
      services,
    );
    expect(proven.text).not.toContain('Verify contact');
  });

  it('renders a three-item and a five-item split confirmation inside the budget', () => {
    for (const count of [3, 5]) {
      const context = contextFor('offerings.confirm');
      context.selected = offerings()
        .slice(0, count)
        .map((offering) => offering.id);
      context.split = Array.from({ length: count }, () => 1000);
      const rendered = render('offerings.confirm', context, memberSession, services);
      expect(rendered.text.length, rendered.text).toBeLessThanOrEqual(182);
      expect(rendered.text).toContain('Split');
      expect(rendered.text).toContain(`Total GHS ${(count * 10).toFixed(2)}`);
    }
  });

  it('renders welfare list, product, dependents, confirm and services inside the budget', () => {
    for (const state of [
      'welfare.list',
      'welfare.product',
      'welfare.dependents',
      'welfare.confirm',
      'welfare.done',
      'welfare.services',
    ] as const) {
      const rendered = render(state, contextFor(state), memberSession, services);
      expect(rendered.text.length, `${state}: ${rendered.text}`).toBeLessThanOrEqual(182);
    }

    const list = render('welfare.list', contextFor('welfare.list'), memberSession, services);
    expect(list.text).toContain('1 Welfare Product 1');
    expect(list.text).toContain('0 More');
    expect(list.text).toContain('8 My plans');

    const product = render(
      'welfare.product',
      contextFor('welfare.product'),
      memberSession,
      services,
    );
    expect(product.text).toContain('Premium GHS 30.00');
    expect(product.text).toContain('1 Join');
  });

  it('uses the dedicated no_services key for an empty My services list', () => {
    const context = contextFor('welfare.services');
    context.welfareServices = [];
    const rendered = render('welfare.services', context, memberSession, services);
    expect(rendered.text).toContain(t('welfare.no_services'));
    expect(GLOSSARY['welfare.no_services'].full).toBe('No services');
  });

  it('renders the notification empty states on their short forms at both budgets', () => {
    const cases: Array<[(typeof STATES)[number], UssdContext, GlossaryKey, string]> = [
      ['notifications', emptyInboxContext(), 'notifications.empty', '8 Profile'],
      ['notifications.muted_items', emptyMutedContext(), 'notifications.no_mutes', '9 Back'],
    ];
    for (const budget of [182, 120]) {
      for (const [state, context, key, line] of cases) {
        const rendered = render(state, context, sessionFor(budget), services);
        expect(rendered.text.length, `${state} at ${budget}: ${rendered.text}`).toBeLessThanOrEqual(
          budget,
        );
        // The player's short form, never the full copy.
        expect(rendered.text).toContain(t(key));
        expect(rendered.text).not.toContain(GLOSSARY[key].full);
        expect(rendered.text).toContain(line);
      }
    }
  });

  it('renders inherited services with the relationship and identity inside the budget', () => {
    const context = contextFor('welfare.services');
    context.welfareServices = [
      {
        id: 's3',
        name: 'Church Family Cover',
        status: 'active',
        source: 'inherited',
        paidBy: 'church',
        periodEnd: '2027-01-12',
        claimedTotalMinor: 250000,
        currency: 'GHS',
        policyholder: {
          memberNo: 'M-2001',
          name: 'Solomon Mensah',
          gender: 'male',
          age: 32,
        },
        relationship: 'spouse',
      },
      {
        id: 's4',
        name: 'Church Family Cover',
        status: 'expired',
        source: 'inherited',
        paidBy: 'church',
        periodEnd: '2026-01-12',
        claimedTotalMinor: 0,
        currency: 'GHS',
        policyholder: {
          memberNo: 'M-2001',
          name: 'Solomon Mensah',
          gender: 'male',
          age: 32,
        },
        relationship: 'spouse',
      },
    ];
    const rendered = render('welfare.services', context, memberSession, services);
    expect(rendered.text.length, rendered.text).toBeLessThanOrEqual(182);
    expect(rendered.text).toContain('Church Family Cover (Husband)');
    expect(rendered.text).toContain('Solomon Mensah (Male, 32y)');
    expect(rendered.text).toContain('Claimed GHS 2500.00');
    expect(rendered.text).toContain('0 More');
  });

  it('shows the fixed footer keys where a parent or a page exists', () => {
    const main = render('main', contextFor('main'), memberSession, services);
    expect(main.options.map((option) => option.key)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(main.text).toContain('2 Events');
    expect(main.text).toContain('3 Attendance');
    expect(main.text).toContain('4 Welfare');
    expect(main.text).toContain('5 Notifications');
    expect(main.text).toContain('6 Profile');
    expect(main.text).toContain('7 Exit');
    expect(main.text).not.toContain('Event access');
    expect(main.text).not.toContain('00 Main');

    const anonymous = render('main', contextFor('main'), anonymousSession, services);
    expect(anonymous.options.map((option) => option.key)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(anonymous.text).toContain('1 Register');
    expect(anonymous.text).toContain('2 Offerings');
    expect(anonymous.text).toContain('3 Events');
    expect(anonymous.text).toContain('4 Attendance');
    expect(anonymous.text).toContain('5 Event access');
    expect(anonymous.text).toContain('6 Exit');

    const select = render(
      'offerings.select',
      contextFor('offerings.select'),
      memberSession,
      services,
    );
    const keys = select.options.map((option) => option.key);
    expect(keys).toContain('0');
    expect(keys).toContain('9');
    expect(keys).toContain('00');

    const name = render('offerings.name', contextFor('offerings.name'), memberSession, services);
    expect(name.options.map((option) => option.key)).toContain('9');
    expect(name.options.map((option) => option.key)).toContain('00');
  });

  it('renders a five-event headcount day inside the budget', () => {
    const context = contextFor('activities');
    context.activities = Array.from({ length: 5 }, (_, index) => ({
      id: `h${index}`,
      name: 'Headcount Rally Service',
      sessionDate: '2026-12-12',
      tracksMembers: false,
      headcount: 30000,
    }));
    context.activitiesMore = true;
    const rendered = render('activities', context, memberSession, services);
    expect(rendered.text.length, rendered.text).toBeLessThanOrEqual(182);
    expect(rendered.text).toContain('(30000)');
  });

  it('renders the attendance.done clock-in variant inside the budget', () => {
    const clocked = render(
      'attendance.done',
      contextFor('attendance.done'),
      memberSession,
      services,
    );
    expect(clocked.text).toContain('Recorded');
    expect(clocked.text).toContain('Kofi Boateng');
    expect(clocked.text.length).toBeLessThanOrEqual(182);
  });

  it('renders the headcount screens inside the budget', () => {
    for (const state of [
      'attendance.headcount',
      'attendance.headcount.mode',
      'attendance.headcount.entry',
      'attendance.headcount.confirm',
      'attendance.headcount.done',
    ] as const) {
      const rendered = render(state, contextFor(state), memberSession, services);
      expect(rendered.text.length, `${state}: ${rendered.text}`).toBeLessThanOrEqual(182);
    }
    const current = render(
      'attendance.headcount',
      contextFor('attendance.headcount'),
      memberSession,
      services,
    );
    expect(current.text).toContain('Adult service');
    expect(current.text).toContain('Total 90');
    expect(current.text).toContain('1 New count');
    expect(current.text).toContain('2 Correct');
  });

  it('retires the mixed service row the phone never offers', () => {
    expect(GLOSSARY_KEYS).not.toContain('headcount.mixed_service');
  });

  it('pages activities at the channel-declared event size, not a hard-coded three', () => {
    const context = contextFor('activities');
    context.activities = Array.from({ length: 5 }, (_, index) => ({
      id: `p${index}`,
      name: `Paged Event ${index + 1}`,
      sessionDate: '2026-12-12',
      tracksMembers: true,
    }));
    context.activitiesMore = false;
    const narrow: UssdSessionInfo = {
      ...memberSession,
      pageSize: { events: 2, offerings: 5, notifications: 2, media: 1 },
    };

    const rendered = render('activities', context, narrow, services);
    expect(rendered.text).toContain('1 Paged Event 1');
    expect(rendered.text).toContain('2 Paged Event 2');
    expect(rendered.text).not.toContain('3 Paged Event 3');
    expect(rendered.text).toContain('0 More');
    expect(rendered.text.length).toBeLessThanOrEqual(182);

    const wide = render('activities', context, memberSession, services);
    expect(wide.text).toContain('3 Paged Event 3');
  });

  it('renders the zero-today horizon and the empty week inside the budget', () => {
    const today = new Date().toISOString().slice(0, 10);
    const shift = (days: number) => {
      const date = new Date(`${today}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };
    const zero = (next: { date: string; count: number } | null) =>
      render(
        'activities',
        {
          ...contextFor('activities'),
          activities: [],
          activitiesDate: today,
          activitiesNext: next,
        },
        memberSession,
        services,
      );

    const tomorrow = zero({ date: shift(1), count: 2 });
    expect(tomorrow.text).toContain('0 events today');
    expect(tomorrow.text).toContain('2 events tomorrow');
    expect(tomorrow.text).toContain('1 View');
    expect(tomorrow.text).toContain('2 This week');
    expect(tomorrow.text.length).toBeLessThanOrEqual(182);

    const dayTwo = zero({ date: shift(2), count: 2 });
    expect(dayTwo.text).toContain('2 events in 2 days');

    const dayFourteen = zero({ date: shift(14), count: 1 });
    expect(dayFourteen.text).toContain('1 event in 14 days');
    expect(dayFourteen.text.length).toBeLessThanOrEqual(182);

    const dayFifteen = zero(null);
    expect(dayFifteen.text).toContain('No upcoming events');
    expect(dayFifteen.text).not.toContain('1 View');
    expect(dayFifteen.text.length).toBeLessThanOrEqual(182);

    const emptyWeek = render(
      'activities.week',
      { ...contextFor('activities.week'), weekActivities: [] },
      memberSession,
      services,
    );
    expect(emptyWeek.text).toContain('0 events this week');
    expect(emptyWeek.text).toContain('1 Date');
    expect(emptyWeek.text).toContain('9 Back');
    expect(emptyWeek.text.length).toBeLessThanOrEqual(182);
  });

  it('uses the short glossary form and dynamic truncation only by kind', () => {
    const rendered = render(
      'offerings.select',
      contextFor('offerings.select'),
      memberSession,
      services,
    );
    expect(rendered.text).toContain('Offering(s)');
    for (const offering of offerings().slice(0, 5)) {
      expect(rendered.text).toContain(truncate('offering', offering.name));
    }
  });

  it('never renders an unknown key', () => {
    for (const state of STATES) {
      const rendered = render(state, contextFor(state), memberSession, services);
      expect(rendered.text).not.toContain('undefined');
      expect(rendered.text).not.toContain('[object Object]');
    }
    const keys = new Set<string>(GLOSSARY_KEYS);
    for (const key of [
      'error.session_expired',
      'error.officer_required',
      'status.payment_pending',
    ]) {
      expect(keys.has(key as GlossaryKey)).toBe(true);
    }
  });
});

describe('USSD verified Event access flow (round B)', () => {
  it('carries the approved Events and access.* glossary copy and keeps activities.* keys', () => {
    expect(GLOSSARY['menu.activities']).toEqual({ full: 'Events', short: 'Events' });
    expect(GLOSSARY['menu.event_access']).toEqual({
      full: 'Event access',
      short: 'Event access',
    });
    expect(GLOSSARY['prompt.event_code']).toEqual({
      full: 'Enter event code',
      short: 'Event code',
    });
    expect(GLOSSARY['access.activities']).toEqual({ full: 'Activities', short: 'Activities' });
    expect(GLOSSARY['access.empty']).toEqual({
      full: 'No media or activities',
      short: 'No items',
    });
    expect(GLOSSARY['access.link_fallback']).toEqual({
      full: 'Ask the office for the link',
      short: 'Ask office',
    });
    expect(GLOSSARY['activities.media']).toEqual({ full: 'Media', short: 'Media' });
    expect(GLOSSARY['activities.media_link_sms']).toEqual({
      full: 'Link sent by SMS',
      short: 'Link by SMS',
    });
  });

  it('keeps the access.* states a host sub-flow, not a blockable domain or screen', () => {
    for (const state of [
      'access.code',
      'access.event',
      'access.activities',
      'access.media',
    ] as const) {
      expect(STATES).toContain(state);
      expect(domainForState(state)).toBeNull();
      expect(screenForState(state)).toBeNull();
    }
    expect(parentOf('access.code')).toBe('main');
    expect(parentOf('access.event')).toBe('main');
    expect(parentOf('access.activities')).toBe('access.event');
    expect(parentOf('access.media')).toBe('access.event');
  });

  it('renders the anonymous menu with Event access and the member menu without it', () => {
    const anonymous = render('main', contextFor('main'), anonymousSession, services);
    expect(anonymous.text).toBe(
      [
        'Main',
        '1 Register',
        '2 Offerings',
        '3 Events',
        '4 Attendance',
        '5 Event access',
        '6 Exit',
      ].join('\n'),
    );
    expect(anonymous.text).not.toContain('Activities');

    const member = render('main', contextFor('main'), memberSession, services);
    expect(member.text).toContain('2 Events');
    expect(member.text).not.toContain('Event access');
    expect(member.text).toContain('7 Exit');
  });

  it('renders access.code with the prompt only and no format hint', () => {
    const rendered = render('access.code', contextFor('access.code'), anonymousSession, services);
    expect(rendered.text).toBe(
      ['Event access', 'Enter event code', '9 Back', '00 Main'].join('\n'),
    );
    expect(rendered.options.map((option) => option.key)).toEqual(['9', '00']);
  });

  it('matches the signed access.event, access.activities and access.media frames at 182 and 120', () => {
    const hub182 = render('access.event', contextFor('access.event'), sessionFor(182), services);
    expect(hub182.text).toBe(
      [
        'Event access',
        'Harvest Service',
        '9 Nov 2026 - 09:00',
        'Main Auditorium',
        '',
        '1 Activities',
        '2 Media',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(hub182.text.length).toBe(100);
    expect(hub182.options.map((option) => option.key)).toEqual(['1', '2', '9', '00']);

    const hub120 = render('access.event', contextFor('access.event'), sessionFor(120), services);
    expect(hub120.text).not.toContain('Main Auditorium');
    expect(hub120.text).toContain('1 Activities');
    expect(hub120.text).toContain('2 Media');
    expect(hub120.text.length).toBeLessThanOrEqual(120);

    const activities182 = render(
      'access.activities',
      contextFor('access.activities'),
      sessionFor(182),
      services,
    );
    expect(activities182.text).toBe(
      [
        'Activities',
        'Harvest Service',
        '9 Nov 2026 - 09:00',
        '',
        'Welcome and notices 09:00-09:10',
        'Sermon 09:45-10:30',
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(activities182.text.length).toBe(119);
    expect(activities182.options.map((option) => option.key)).toEqual(['0', '9', '00']);

    const activities120 = render(
      'access.activities',
      contextFor('access.activities'),
      sessionFor(120),
      services,
    );
    expect(activities120.text).toBe(
      [
        'Activities',
        'Harvest Service',
        '9 Nov 2026 - 09:00',
        '',
        'Welcome and notices 09:00-09:10',
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(activities120.text.length).toBe(100);

    const media182 = render('access.media', contextFor('access.media'), sessionFor(182), services);
    expect(media182.text).toBe(
      [
        'Media - Harvest Service',
        '9 Nov 2026 - 09:00',
        'Main Auditorium',
        '',
        'Order of service',
        'PDF - bit.ly/9c1e4a7b2d',
        'Watch the service live',
        'Link - bit.ly/4b7d2e9a0c',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(media182.text.length).toBe(163);
    expect(media182.text).not.toContain('Link sent by SMS');
    expect(media182.text).not.toContain('Link by SMS');
    expect(media182.options.map((option) => option.key)).toEqual(['9', '00']);

    const media120 = render('access.media', contextFor('access.media'), sessionFor(120), services);
    expect(media120.text).toBe(
      [
        'Media - Harvest Service',
        '9 Nov 2026 - 09:00',
        '',
        'Order of service',
        'PDF - bit.ly/9c1e4a7b2d',
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(media120.text.length).toBe(106);
    expect(media120.options.map((option) => option.key)).toEqual(['0', '9', '00']);
  });

  it('shows the honest empty hub copy and the truthful link fallback, never the SMS copy', () => {
    const context = contextFor('access.event');
    const empty = render(
      'access.event',
      {
        ...context,
        accessVerified: {
          ...context.accessVerified!,
          subActivities: [],
          media: [],
        },
      },
      sessionFor(182),
      services,
    );
    expect(empty.text).toContain(full('access.empty'));
    expect(empty.text).not.toContain('1 Activities');
    expect(empty.text).not.toContain('2 Media');
    expect(empty.options.map((option) => option.key)).toEqual(['9', '00']);
    expect(empty.text.length).toBe(102);

    const longPath =
      'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwx/9c1e4a7b2d';
    const fallback = render(
      'access.media',
      {
        ...contextFor('access.media'),
        accessVerified: {
          ...contextFor('access.media').accessVerified!,
          media: [
            {
              id: 'm1',
              title: 'A very long media title over',
              kind: 'pdf',
              shortPath: longPath,
            },
          ],
        },
      },
      sessionFor(120),
      services,
    );
    expect(fallback.text.length).toBeLessThanOrEqual(120);
    expect(fallback.text).toContain('PDF - Ask office');
    expect(fallback.text).not.toContain('Link by SMS');
    expect(fallback.text).not.toContain('Link sent by SMS');
    expect(fallback.text).not.toContain(longPath.slice(0, 12));
  });

  it('refuses an identified member a direct input inside access.code', async () => {
    const result = await advance(
      'access.code',
      contextFor('access.code'),
      '123456',
      memberSession,
      services,
    );
    expect(result.state).toBe('access.code');
    expect(result.context.notice).toBe('error.invalid_choice');
    expect(services).toEqual({});
  });
});

describe('USSD format helpers', () => {
  it('truncates only when the value is wider than the kind', () => {
    expect(truncate('offering', 'Welfare Fund Appeal')).toBe('Welfare Fund Appeal');
    expect(truncate('offering', 'ABCDEFGHIJKLMNOPQRSTUV')).toBe('ABCDEFGHIJKLMNOPQ...');
    expect(truncate('offering', 'Café — Théâtre')).toBe('Cafe - Theatre');
    expect(truncate('reference', 'MR-ABCDEFGHIJ')).toBe('MR-ABCDEFGHIJ');
  });

  it('formats money and dates', () => {
    expect(money(2000)).toBe('GHS 20.00');
    expect(money(100_000_000)).toBe('GHS 1000000.00');
    expect(shortDate('2026-12-12')).toBe('12 Dec 2026');
  });

  it('parses amounts with a positive ceiling and two decimals', () => {
    expect(parseAmount('20')).toBe(2000);
    expect(parseAmount('20.5')).toBe(2050);
    expect(parseAmount('20.50')).toBe(2050);
    expect(parseAmount('1000000.00')).toBe(100_000_000);
    expect(parseAmount('1000000.01')).toBeNull();
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('20.555')).toBeNull();
    expect(parseAmount('1,000')).toBeNull();
  });

  it('parses DDMMYYYY as a real, non-past date', () => {
    expect(parseUssdDate('12122026', '2026-11-05')).toBe('2026-12-12');
    expect(parseUssdDate('29122026', '2026-11-05')).toBe('2026-12-29');
    expect(parseUssdDate('31112026', '2026-11-05')).toBeNull();
    expect(parseUssdDate('01112026', '2026-11-05')).toBeNull();
    expect(parseUssdDate('1212202', '2026-11-05')).toBeNull();
  });
});
