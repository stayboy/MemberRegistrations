import { STATES, type UssdContext, type UssdSessionInfo } from '../../src/ussd/machine.js';

/**
 * The USSD harness's shared fixtures: one context per state, shaped so the screen renders the data
 * it normally holds, and the session that carries a frame's budget and page size. The budget test
 * and `scripts/mock/dump-ussd.ts` both import these, so a frame the test measures is the frame the
 * dump prints.
 */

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
      name: 'Sunday Celebration Service',
      sessionDate: '2026-12-12',
      tracksMembers: true,
    },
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
  };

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
    pageSize: budget >= 182 ? { events: 3, offerings: 5 } : { events: 2, offerings: 3 },
  };
}
