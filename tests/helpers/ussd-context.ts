import { STATES, type UssdContext, type UssdSessionInfo } from '../../src/ussd/machine.js';
import type {
  MemberNotificationSettings,
  NotificationInboxMessage,
  NotificationPreferenceRow,
} from '../../src/schemas/notifications.js';

/**
 * The USSD harness's shared fixtures: one context per state, shaped so the screen renders the data
 * it normally holds, and the session that carries a frame's budget and page size. The budget test
 * and `scripts/mock/dump-ussd.ts` both import these, so a frame the test measures is the frame the
 * dump prints.
 */

/**
 * The notification fixtures' inbox: pending first, then a read system notice, so a screen that
 * renders it exercises the pending head, the row date and the read state (N-11).
 */
export function notificationMessages(): NotificationInboxMessage[] {
  const message = (
    id: string,
    kind: 'event' | 'system',
    title: string,
    bodyText: string,
    eventId: string | null,
    eventName: string | null,
    sentAt: string | null,
    createdAt: string,
    readAt: string | null,
  ): NotificationInboxMessage => ({
    id,
    kind,
    title,
    bodyText,
    eventId,
    eventName,
    instanceId: kind === 'event' ? `i-${id}` : null,
    reminderId: null,
    slotKind: kind === 'event' ? 'announce' : null,
    sentAt,
    createdAt,
    readAt,
  });
  return [
    message(
      'n1',
      'event',
      'Communion Service',
      'Join us for communion this Sunday. Bring your offering and invite a friend to the evening service.',
      'e1',
      'Communion Service',
      '2026-11-09T09:00:00.000Z',
      '2026-11-09T07:00:00.000Z',
      null,
    ),
    message(
      'n2',
      'event',
      'Youth Night',
      'Youth night begins at six in the main hall. Bring a friend.',
      'e2',
      'Youth Night',
      '2026-11-09T17:00:00.000Z',
      '2026-11-09T15:00:00.000Z',
      null,
    ),
    message(
      'n3',
      'system',
      'SMS blocked',
      'Your SMS notifications are blocked until 9 Dec 2026. Inbox messages still arrive.',
      null,
      null,
      null,
      '2026-11-09T12:00:00.000Z',
      '2026-11-10T08:00:00.000Z',
    ),
    message(
      'n4',
      'event',
      'Welfare plan',
      'Your welfare plan is active. Claim forms are at the office.',
      'e3',
      'Welfare plan',
      '2026-11-05T09:00:00.000Z',
      '2026-11-05T07:00:00.000Z',
      null,
    ),
  ];
}

/** A live narrowed event mute and a live period mute, newest first. */
export function notificationMutes(): NotificationPreferenceRow[] {
  return [
    {
      id: 'mu-1',
      kind: 'event_mute',
      memberNo: 'M-1001',
      displayName: 'Ama Mensah',
      gender: 'female',
      age: 32,
      scopeId: 'e1',
      scope: 'Communion Service',
      channel: null,
      // The narrowing (N-10, FR-27): the handset reads it beside the scope.
      kinds: ['reminder'],
      expiresAt: '2026-12-09T00:00:00.000Z',
      source: 'ussd',
      authorisedVia: null,
    },
    {
      id: 'mu-2',
      kind: 'period_mute',
      memberNo: 'M-1001',
      displayName: 'Ama Mensah',
      gender: 'female',
      age: 32,
      scopeId: 'communion-week',
      scope: 'Communion week',
      channel: null,
      kinds: null,
      expiresAt: '2027-02-07T00:00:00.000Z',
      source: 'admin',
      authorisedVia: null,
    },
  ];
}

/** Two live channel blocks. */
export function notificationBlocks(): NotificationPreferenceRow[] {
  return [
    {
      id: 'bl-1',
      kind: 'channel_block',
      memberNo: 'M-1001',
      displayName: 'Ama Mensah',
      gender: 'female',
      age: 32,
      scopeId: null,
      scope: null,
      channel: 'email',
      kinds: null,
      expiresAt: '2026-12-09T00:00:00.000Z',
      source: 'ussd',
      authorisedVia: null,
    },
    {
      id: 'bl-2',
      kind: 'channel_block',
      memberNo: 'M-1001',
      displayName: 'Ama Mensah',
      gender: 'female',
      age: 32,
      scopeId: null,
      scope: null,
      channel: 'sms',
      kinds: null,
      expiresAt: '2027-02-07T00:00:00.000Z',
      source: 'ussd',
      authorisedVia: null,
    },
  ];
}

/** The settings payload the settings screen reads. */
export function notificationSettingsView(): MemberNotificationSettings {
  return {
    memberNo: 'M-1001',
    displayName: 'Ama Mensah',
    cadence: 'essential',
    updatedAt: '2026-12-01T00:00:00.000Z',
    quietFrom: '22:00',
    quietHours: 3,
    lifeEventOptOut: false,
    mutes: notificationMutes(),
    blocks: notificationBlocks(),
  };
}

/** Every N-11 context field, shaped so each notification state renders its own data. */
export function notificationsContext(): Partial<UssdContext> {
  const messages = notificationMessages();
  const mutes = notificationMutes();
  const blocks = notificationBlocks();
  return {
    notifications: messages,
    notificationCursor: 'cursor-page-2',
    notificationPage: 0,
    pendingCount: 3,
    selectedMessage: messages[0],
    bodyPage: 0,
    settingsView: notificationSettingsView(),
    mutes,
    blocks,
    notificationPeriod: { id: 'communion-week', name: 'Communion week' },
    durationScope: { kind: 'mute', scopeType: 'event', scopeId: 'e1', name: 'Communion Service' },
    selectedPreference: mutes[0],
  };
}

/** The inbox with no messages: `notifications.empty`, `7 Upcoming` and `8 Profile`. */
export function emptyInboxContext(): UssdContext {
  return {
    ...contextFor('notifications'),
    notifications: [],
    notificationCursor: undefined,
    pendingCount: 0,
  };
}

/** The Upcoming fixture: four scheduled sends so the 182 page (3) and 120 page (2) both page. */
export function upcomingRows(): NonNullable<UssdContext['upcoming']> {
  return [
    { eventName: 'Annual Harvest Gathering', kind: 'reminder', date: '2027-01-12' },
    { eventName: 'Ama birthday', kind: 'announce', date: '2027-01-19' },
    { eventName: 'Youth Night', kind: 'change', date: '2027-01-24' },
    { eventName: 'Choir Practice', kind: 'last', date: '2027-02-01' },
  ];
}

/** The Upcoming list with no rows: `Upcoming` and `Nothing upcoming` with the standard footer. */
export function emptyUpcomingContext(): UssdContext {
  return {
    ...contextFor('notifications.upcoming'),
    upcoming: [],
    upcomingPage: 0,
  };
}

/** The muted list with no live mutes: `notifications.no_mutes` at both budgets. */
export function emptyMutedContext(): UssdContext {
  return { ...contextFor('notifications.muted_items'), mutes: [], notificationPage: 0 };
}

/** The verified anonymous Event access fixtures, shaped to the signed mocks 63-67. */
export function accessContext(): Partial<UssdContext> {
  const codeId = '00000000-0000-0000-0000-00000000c0de';
  const occurrenceId = '00000000-0000-0000-0000-00000000a11c';
  return {
    accessCodeId: codeId,
    accessOccurrenceId: occurrenceId,
    accessPage: 0,
    accessVerified: {
      codeId,
      occurrenceId,
      eventId: 'e1',
      eventName: 'Harvest Service',
      occurrenceDate: '2026-11-09',
      timezone: 'UTC',
      startTime: '09:00',
      endTime: '10:30',
      venue: 'Main Auditorium',
      subActivities: [
        { id: 'sa1', name: 'Welcome and notices', startTime: '09:00', endTime: '09:10' },
        { id: 'sa2', name: 'Sermon', startTime: '09:45', endTime: '10:30' },
        { id: 'sa3', name: 'Closing prayer', startTime: '10:30', endTime: null },
      ],
      media: [
        { id: 'm1', title: 'Order of service', kind: 'pdf', shortPath: 'bit.ly/9c1e4a7b2d' },
        { id: 'm2', title: 'Watch the service live', kind: 'link', shortPath: 'bit.ly/4b7d2e9a0c' },
      ],
    },
  };
}

export function offerings(): NonNullable<UssdContext['offerings']> {
  return [
    { id: 'o1', name: 'Welfare Fund Appeal 1', currency: 'GHS' },
    { id: 'o2', name: 'Building Fund Appeal', currency: 'GHS' },
    { id: 'o3', name: 'Missions Fund Appeal', currency: 'GHS' },
    { id: 'o4', name: 'Youth Fund Appeal One', currency: 'GHS' },
    { id: 'o5', name: 'Music Fund Appeal One', currency: 'GHS' },
    { id: 'o6', name: 'Harvest Fund Appeal 1', currency: 'GHS' },
  ];
}

/** One context per state, shaped so the screen renders the data it normally holds. */
export function contextFor(state: (typeof STATES)[number]): UssdContext {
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
    activities: [1, 2, 3, 4, 5, 6].map((index) => ({
      id: `a${index}`,
      name: `Activity ${index}`,
      sessionDate: '2026-12-12',
      tracksMembers: true,
    })),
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
    upcoming: upcomingRows(),
    upcomingPage: 0,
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
    // The guard renders the inbox with maximum-width names, so the 120 frame
    // proves the budget-narrowed row width rather than avoiding it (Q3).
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

/** The member the profile fixtures describe; the action is due until confirmed. */
export function member() {
  return {
    id: 'm1',
    memberNo: 'M-1001',
    firstName: 'Ama',
    lastName: 'Mensah',
    hasUnprovenContact: true,
    confirmed: false,
  };
}

/** A frame the adapter supplied: its budget and its declared page size travel together. */
export function sessionFor(budget: number): UssdSessionInfo {
  return {
    phone: '8012345678',
    phoneHash: 'a'.repeat(64),
    member: member(),
    anonymous: false,
    budget,
    pageSize:
      budget >= 182
        ? { events: 3, offerings: 5, notifications: 3, media: 2 }
        : { events: 2, offerings: 3, notifications: 2, media: 1 },
  };
}
