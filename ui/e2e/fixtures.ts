import { expect, test as base, type Page, type Request } from 'playwright/test';
import type { AudienceClauseInput, AudienceItem, AudienceOperator } from '../src/api/audiences';
import type {
  EventAttendance,
  EventAudienceItem,
  EventItem,
  EventOccurrenceItem,
  EventOfferingItem,
  EventOfferingStatsItem,
  EventParentDetailItem,
  EventParentItem,
  EventParentStatus,
  EventRecurrence,
  EventSessionStatus,
  EventVenueType,
  OfferingTermsItem,
  PeriodDay,
  SessionSource,
} from '../src/api/events';
import type { ChurchOfferingSummary, PledgeItem } from '../src/api/offerings';
import type { OfferingCount } from '../src/api/offering-counts';
import type { ContributionItem } from '../src/api/giving';
import type {
  NotificationOpenedPlan,
  NotificationPlan,
  NotificationPlanInstance,
  NotificationPlanListRow,
  NotificationPlanMatchingTemplate,
} from '../src/api/notification-plans';
import type { NotificationDeliveryRow } from '../src/api/notification-deliveries';
import type {
  NotificationChangeReason,
  NotificationChangeReasonAbout,
  NotificationChangeReasonContent,
  NotificationChangeReasonInput,
} from '../src/api/notification-change';
import type {
  NotificationTemplateDetail,
  NotificationTemplateListRow,
  NotificationTemplatePreview,
  NotificationTemplatePublishSummarySection,
  NotificationTemplateRevision,
} from '../src/api/notification-templates';
import type { Headcount } from '../src/api/ussd';
import type {
  Gender,
  MemberAttendanceSeries,
  MemberContact,
  MemberDetail,
  MemberRelationship,
  MemberShepherding,
  MemberSubscription,
  MemberSummary,
  Ministry,
  MinistryRef,
} from '../src/api/members';
import type { ChurchReport, OfficerSummary, Roster } from '../src/api/shepherding';
import type { OccurrenceListDto, SeriesDto, SeriesSummaryDto } from '../src/api/series';
import { dateInZone } from '../src/format/capture';
import { isPeriodDay } from '../src/format/period';
import type { AccentId, Scheme } from '../src/theme/brand';

export const SESSION_STORAGE_KEY = 'mr.session.v1';
export const THEME_STORAGE_KEY = 'mr.theme.v1';

/** The `vite preview` origin the harness serves the production build from. */
const PREVIEW_ORIGIN = 'http://localhost:4173';

/** 48 characters, well past the 10-character floor `parseSession` enforces. */
export const SESSION_TOKEN = 'e2e-session-credential-0123456789abcdef012345';
/** Fixed far-future expiry: no test reads the real clock to decide "usable". */
const SESSION_EXPIRES_AT = '2099-01-01T00:00:00.000Z';

const FIXED_INSTANT = '2026-01-05T10:00:00.000Z';

// ---------------------------------------------------------------------------
// Seeded browser state
// ---------------------------------------------------------------------------

/**
 * `RequireSession` needs a stored credential. The gateway origin is baked into
 * the build, so the stubs intercept that origin directly (see `GatewayStub`);
 * nothing seeds a gateway URL any more.
 */
export async function seedSession(page: Page): Promise<void> {
  await page.addInitScript(
    ([sessionKey, token, expiresAt]) => {
      sessionStorage.setItem(sessionKey, JSON.stringify({ token, expiresAt }));
    },
    [SESSION_STORAGE_KEY, SESSION_TOKEN, SESSION_EXPIRES_AT] as const,
  );
}

/** Writes the exact `{ accent, scheme }` shape `readThemePreference` parses. */
export async function seedTheme(page: Page, accent: AccentId, scheme: Scheme): Promise<void> {
  await page.addInitScript(
    ([themeKey, value]) => {
      localStorage.setItem(themeKey, value);
    },
    [THEME_STORAGE_KEY, JSON.stringify({ accent, scheme })] as const,
  );
}

/** Every stored value as one string per entry; no key name is assumed. */
export async function storedValues(page: Page): Promise<{ session: string; local: string }> {
  return page.evaluate(() => {
    const dump = (storage: Storage): string => {
      const values: string[] = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index) ?? '';
        values.push(`${key}=${storage.getItem(key) ?? ''}`);
      }
      return values.join('\n');
    };
    return { session: dump(sessionStorage), local: dump(localStorage) };
  });
}

/** Opens a hash route under the preview base (`./` keeps `/MemberRegistrations/`). */
export async function open(page: Page, route: `/${string}`): Promise<void> {
  await page.goto(`./#${route}`);
}

/**
 * FR-9a: a page with two or more action-row verbs renders them inside one `Actions` menu at
 * the breadcrumb row's right edge; a page with exactly one renders that verb as a visible
 * button and no menu. Opens the menu; the caller reads the verb it clicks from the page
 * (`page.getByRole('menuitem', { name: … })`), so this returns nothing.
 */
export async function openActions(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
}

// ---------------------------------------------------------------------------
// Fixture payloads — shapes are checked against the UI wire types
// ---------------------------------------------------------------------------

const MINISTRIES: readonly Ministry[] = [
  { code: 'CHR', name: 'Choir', description: 'Sunday worship choir', active: true },
  {
    code: 'USH',
    name: 'Ushering',
    description: 'Welcome and seating',
    active: true,
  },
];

const CHOIR: MinistryRef = { code: 'CHR', name: 'Choir', position: null };

/** The reference list the title picker reads (MR-12). */
const PRESBYTER_TITLES = [
  { code: 'pastor', label: 'Pastor', genderRestriction: null, active: true },
  { code: 'elder', label: 'Elder', genderRestriction: 'male', active: true },
  { code: 'deaconess', label: 'Deaconess', genderRestriction: 'female', active: true },
];

/** The adults the guardian picker offers (MR-40); each resolves to a masked contact. */
const GUARDIAN_CANDIDATES = [
  { memberNo: 'M-1002', name: 'Efua Boateng', contactMasked: '***02', via: [] },
];

/** One active product for the create form's optional subscription selector. */
const SUBSCRIPTION_PRODUCT = {
  id: 'product-1',
  code: 'FAMILY',
  name: 'Family cover',
  description: null,
  premiumMinor: 5000,
  currency: 'GHS',
  active: true,
  paymentMode: 'member',
  periodMonths: 12,
  covers: 'individual',
  maxDependents: 0,
  allowedRelationships: [],
  minMembershipDays: 0,
  requiresCard: false,
  requiresVerified: false,
  gender: null,
  minAge: null,
  maxAge: null,
  createdBy: 'officer-1',
  updatedBy: null,
  updatedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
} as const;

const CONTACTS_1001: readonly MemberContact[] = [
  {
    id: 'contact-1001-phone',
    kind: 'phone',
    value: '+233 20 000 0001',
    displayOrder: 0,
    ownerMemberNo: 'M-1001',
    linked: false,
  },
  {
    id: 'contact-1001-email',
    kind: 'email',
    value: 'kwame.asante@example.test',
    displayOrder: 0,
    ownerMemberNo: 'M-1001',
    linked: false,
  },
  {
    id: 'contact-1001-whatsapp',
    kind: 'whatsapp',
    value: '+233 20 000 0009',
    displayOrder: 0,
    ownerMemberNo: 'M-1002',
    linked: true,
  },
];

const CONTACTS_1002: readonly MemberContact[] = [
  {
    id: 'contact-1002-phone',
    kind: 'phone',
    value: '+233 20 000 0002',
    displayOrder: 0,
    ownerMemberNo: 'M-1002',
    linked: false,
  },
  {
    id: 'contact-1002-email',
    kind: 'email',
    value: 'ama.mensah@example.test',
    displayOrder: 0,
    ownerMemberNo: 'M-1002',
    linked: false,
  },
];

const SUBSCRIPTIONS_1001: readonly MemberSubscription[] = [
  {
    id: 'subscription-1',
    kind: 'life_insurance',
    scope: 'individual',
    status: 'active',
    reference: 'POL-0001',
    startedOn: '2021-02-01',
    endedOn: null,
    role: 'policyholder',
    policyholderMemberNo: 'M-1001',
    coveredMemberNos: [],
  },
];

const RELATIONSHIPS_1001: readonly MemberRelationship[] = [
  {
    id: 'relationship-1',
    type: 'spouse',
    isDependent: false,
    memberNo: 'M-1002',
    name: 'Ama Mensah',
    gender: 'female',
    age: null,
    archived: false,
  },
];

const ATTENDANCE_1001: readonly MemberAttendanceSeries[] = [
  {
    seriesId: 'series-1',
    seriesName: 'Sunday Service',
    ministry: 'Choir',
    attended: 3,
    expected: 5,
    remaining: 2,
    status: 'ongoing',
    entries: [
      {
        id: 'attendance-1',
        date: '2025-12-07',
        source: 'import',
        eventId: 'event-1',
        eventName: 'Sunday Service',
      },
      {
        id: 'attendance-2',
        date: '2025-12-14',
        source: 'import',
        eventId: 'event-1',
        eventName: 'Sunday Service',
      },
      {
        id: 'attendance-3',
        date: '2025-12-21',
        source: 'manual',
        eventId: 'event-1',
        eventName: 'Sunday Service',
      },
    ],
  },
];

export const MEMBERS: readonly MemberSummary[] = [
  {
    memberNo: 'M-1001',
    firstName: 'Kwame',
    lastName: 'Asante',
    otherNames: null,
    gender: 'male',
    age: 41,
    ageMonths: 492,
    placeOfResidence: 'Tema',
    joinedOn: '2019-03-03',
    isPresbyter: true,
    photoUpdatedAt: null,
    archivedAt: null,
    contactCount: 2,
    ministries: [CHOIR],
    subscriptions: [
      {
        id: 'subscription-1',
        kind: 'life_insurance',
        scope: 'individual',
        status: 'active',
        role: 'policyholder',
        policyholderMemberNo: 'M-1001',
        coveredCount: 0,
      },
    ],
  },
  {
    memberNo: 'M-1002',
    firstName: 'Ama',
    lastName: 'Mensah',
    otherNames: null,
    gender: 'female',
    age: null,
    ageMonths: null,
    placeOfResidence: 'Accra',
    joinedOn: '2020-07-19',
    isPresbyter: false,
    photoUpdatedAt: null,
    archivedAt: null,
    contactCount: 2,
    ministries: [],
  },
];

const DETAILS = new Map<string, MemberDetail>([
  [
    'M-1001',
    {
      id: 'member-1001',
      memberNo: 'M-1001',
      firstName: 'Kwame',
      lastName: 'Asante',
      otherNames: null,
      gender: 'male',
      age: 41,
      ageMonths: 492,
      placeOfResidence: 'Tema',
      joinedOn: '2019-03-03',
      title: { code: 'ELD', label: 'Elder', titledOn: '2021-02-01' },
      membershipCardNo: 'MC-1001',
      photoUpdatedAt: null,
      verifiedContacts: [
        {
          id: 'contact-1001-phone',
          channel: 'phone',
          masked: '+233 *** 01',
          verifiedAt: '2024-05-02T11:00:00.000Z',
        },
      ],
      confirmedAt: null,
      assemblyJoinedOn: '2019-03-03',
      cameFrom: 'Accra Central',
      movedOutOn: null,
      movedToAssembly: null,
      shepherd: {
        memberNo: 'M-1002',
        name: 'Ama Mensah',
        gender: 'female',
        age: null,
        assignedOn: '2025-01-02',
      },
      guardian: null,
      calls: {
        attempts: 6,
        conversations: 4,
        lastCalledOn: '2025-11-14',
        lastReachedOn: '2025-11-14',
      },
      isPresbyter: true,
      archivedAt: null,
      contactCount: 2,
      ministries: [CHOIR],
      maidenName: null,
      alias: null,
      dob: '1985-04-12',
      addressLine: '12 Harbour Road',
      purgedAt: null,
      version: 3,
      createdAt: '2024-01-07T09:30:00.000Z',
      updatedAt: '2024-05-02T11:00:00.000Z',
      contacts: CONTACTS_1001,
      subscriptions: SUBSCRIPTIONS_1001,
      relationships: RELATIONSHIPS_1001,
      attendance: ATTENDANCE_1001,
    },
  ],
  [
    'M-1002',
    {
      id: 'member-1002',
      memberNo: 'M-1002',
      firstName: 'Ama',
      lastName: 'Mensah',
      otherNames: null,
      gender: 'female',
      age: null,
      ageMonths: null,
      placeOfResidence: 'Accra',
      joinedOn: '2020-07-19',
      title: null,
      membershipCardNo: null,
      photoUpdatedAt: null,
      verifiedContacts: [],
      confirmedAt: null,
      assemblyJoinedOn: null,
      cameFrom: null,
      movedOutOn: null,
      movedToAssembly: null,
      shepherd: null,
      guardian: null,
      calls: { attempts: 0, conversations: 0, lastCalledOn: null, lastReachedOn: null },
      isPresbyter: false,
      archivedAt: null,
      contactCount: 2,
      ministries: [],
      maidenName: null,
      alias: null,
      dob: null,
      addressLine: null,
      purgedAt: null,
      version: 1,
      createdAt: '2024-02-01T08:00:00.000Z',
      updatedAt: '2024-02-01T08:00:00.000Z',
      contacts: CONTACTS_1002,
      subscriptions: [],
      relationships: [],
      attendance: [],
    },
  ],
  [
    // MR-34/AC-MR46: the verified record the badge capture reads - a proven
    // email and phone plus an officer confirmation, so the badge names the
    // newest proof and its title lists all three.
    'M-1010',
    {
      id: 'member-1010',
      memberNo: 'M-1010',
      firstName: 'Akosua',
      lastName: 'Boateng',
      otherNames: null,
      gender: 'female',
      age: 37,
      ageMonths: 444,
      placeOfResidence: 'Tema',
      joinedOn: '2021-06-06',
      title: null,
      membershipCardNo: 'MC-1010',
      photoUpdatedAt: null,
      verifiedContacts: [
        {
          id: 'contact-1010-email',
          channel: 'email',
          masked: 'a***@example.test',
          verifiedAt: '2026-01-03T09:00:00.000Z',
        },
        {
          id: 'contact-1010-phone',
          channel: 'phone',
          masked: '+233 *** 10',
          verifiedAt: '2026-01-02T09:00:00.000Z',
        },
      ],
      confirmedAt: '2026-01-04T09:00:00.000Z',
      assemblyJoinedOn: '2021-06-06',
      cameFrom: null,
      movedOutOn: null,
      movedToAssembly: null,
      shepherd: null,
      guardian: null,
      calls: { attempts: 0, conversations: 0, lastCalledOn: null, lastReachedOn: null },
      isPresbyter: false,
      archivedAt: null,
      contactCount: 2,
      ministries: [],
      maidenName: null,
      alias: null,
      dob: '1988-09-21',
      addressLine: '4 Community Road',
      purgedAt: null,
      version: 2,
      createdAt: '2024-03-01T08:00:00.000Z',
      updatedAt: '2024-03-02T08:00:00.000Z',
      contacts: [
        {
          id: 'contact-1010-phone',
          kind: 'phone',
          value: '+233 20 000 0010',
          displayOrder: 0,
          ownerMemberNo: 'M-1010',
          linked: false,
        },
        {
          id: 'contact-1010-email',
          kind: 'email',
          value: 'akosua@example.test',
          displayOrder: 1,
          ownerMemberNo: 'M-1010',
          linked: false,
        },
      ],
      subscriptions: [],
      relationships: [],
      attendance: [],
    },
  ],
]);

const EMPTY_OFFERING_STATS: EventOfferingStatsItem = {
  attachedEvents: 0,
  pledgedMinor: 0,
  paidMinor: 0,
  pendingMinor: 0,
  honorRate: 0,
  contributionCount: 0,
};

function offeringTerms(
  version: number,
  name: string,
  overrides: Partial<OfferingTermsItem> = {},
): OfferingTermsItem {
  return {
    version,
    name,
    purpose: `${name} support`,
    kind: 'freewill',
    currency: 'GHS',
    targetMinor: 500_000,
    defaultAmountMinor: 5_000,
    startsOn: '2026-01-01',
    endsOn: null,
    availableUntil: null,
    scripture: 'Malachi 3:10',
    gatewayAccount: 'MR-GATEWAY-001',
    gatewayMetadata: { merchant: 'MR-001', channel: 'ussd' },
    createdAt: '2026-01-01T09:00:00.000Z',
    createdBy: 'officer-1',
    reason: version > 1 ? 'Updated the appeal' : null,
    ...overrides,
  };
}

function eventOffering(
  offeringId: string,
  name: string,
  overrides: Partial<EventOfferingItem> = {},
): EventOfferingItem {
  return {
    offeringId,
    name,
    availableUntil: null,
    expired: false,
    terms: offeringTerms(1, name),
    exceptions: [],
    stats: EMPTY_OFFERING_STATS,
    ...overrides,
  };
}

/** Six offerings so the USSD preview proves the five-row page plus `0 More`. */
const PREVIEW_OFFERINGS: readonly EventOfferingItem[] = [
  eventOffering('offering-1', 'Tithe'),
  eventOffering('offering-2', 'Missions'),
  eventOffering('offering-3', 'Building fund'),
  eventOffering('offering-4', 'Freewill'),
  eventOffering('offering-5', 'Youth appeal'),
  eventOffering('offering-6', 'Welfare appeal'),
];

export const EVENTS: readonly EventItem[] = [
  {
    id: 'event-1',
    eventNo: 'EVT-2026-001',
    name: 'Sunday Service',
    seriesId: 'series-1',
    ministry: CHOIR,
    timezone: 'UTC',
    startDate: '2026-01-04',
    endDate: '2026-01-04',
    startTime: '09:00',
    endTime: '11:00',
    venueType: 'auditorium',
    venueName: 'Main auditorium',
    description: 'Weekly worship service.',
    status: 'held',
    source: 'series',
    tracksMembers: true,
    presbyterOnly: false,
    sessions: [
      {
        date: '2026-01-04',
        startTime: '09:00',
        endTime: '11:00',
        status: 'held',
        note: null,
        present: 3,
        expected: 42,
        importedRows: 2,
        capture: null,
        source: 'mixed',
      },
    ],
    offerings: [
      eventOffering('offering-1', 'Tithe', {
        availableUntil: '2026-12-31',
        terms: offeringTerms(1, 'Tithe', { kind: 'tithe' }),
      }),
      eventOffering('offering-2', 'Missions', {
        availableUntil: '2026-12-31',
        terms: offeringTerms(1, 'Missions', { kind: 'missions' }),
      }),
      eventOffering('offering-3', 'Building fund', {
        availableUntil: '2026-06-30',
        expired: true,
        terms: offeringTerms(1, 'Building fund', { kind: 'building' }),
      }),
    ],
    stats: EMPTY_OFFERING_STATS,
  },
  {
    id: 'event-cancelled',
    eventNo: 'EVT-2026-777',
    name: 'Cancelled conference',
    seriesId: null,
    ministry: null,
    timezone: 'UTC',
    startDate: '2026-06-01',
    endDate: '2026-06-02',
    startTime: '09:00',
    endTime: '11:00',
    venueType: 'auditorium',
    venueName: 'Main auditorium',
    description: null,
    status: 'cancelled',
    source: 'manual',
    tracksMembers: true,
    presbyterOnly: false,
    sessions: [
      {
        date: '2026-06-01',
        startTime: '09:00',
        endTime: '11:00',
        status: 'cancelled',
        note: 'Venue flooded',
        present: 0,
        expected: 0,
        importedRows: 0,
        capture: null,
        source: 'none',
      },
      {
        // A legacy cancellation written before the reason rule (FR-4a/AC-6a).
        date: '2026-06-02',
        startTime: '09:00',
        endTime: '11:00',
        status: 'cancelled',
        note: null,
        present: 0,
        expected: 0,
        importedRows: 0,
        capture: null,
        source: 'none',
      },
    ],
    offerings: [],
    stats: EMPTY_OFFERING_STATS,
  },
  {
    id: 'event-2',
    eventNo: 'EVT-2026-002',
    name: 'Leaders retreat',
    seriesId: null,
    ministry: null,
    timezone: 'UTC',
    startDate: '2026-01-10',
    endDate: '2026-01-11',
    startTime: '08:30',
    endTime: null,
    venueType: 'hybrid',
    venueName: 'Conference room',
    description: null,
    status: 'scheduled',
    source: 'manual',
    tracksMembers: true,
    presbyterOnly: false,
    sessions: [
      {
        date: '2026-01-10',
        startTime: '08:30',
        endTime: null,
        status: 'scheduled',
        note: null,
        present: 0,
        expected: 12,
        importedRows: 0,
        capture: null,
        source: 'none',
      },
      {
        date: '2026-01-11',
        startTime: '08:30',
        endTime: null,
        status: 'scheduled',
        note: null,
        present: 0,
        expected: 12,
        importedRows: 0,
        capture: null,
        source: 'none',
      },
    ],
    offerings: [],
    stats: EMPTY_OFFERING_STATS,
  },
  {
    id: 'event-offerings',
    eventNo: 'EVT-2999-777',
    name: 'Foundation service',
    seriesId: null,
    ministry: null,
    timezone: 'UTC',
    startDate: '2999-01-10',
    endDate: '2999-01-10',
    startTime: '09:00',
    endTime: '11:00',
    venueType: 'auditorium',
    venueName: 'Main auditorium',
    description: null,
    status: 'scheduled',
    source: 'manual',
    tracksMembers: true,
    presbyterOnly: false,
    sessions: [
      {
        date: '2999-01-10',
        startTime: '09:00',
        endTime: '11:00',
        status: 'scheduled',
        note: null,
        present: 0,
        expected: 10,
        importedRows: 0,
        capture: null,
        source: 'none',
      },
    ],
    offerings: PREVIEW_OFFERINGS,
    stats: EMPTY_OFFERING_STATS,
  },
];

/**
 * The live/ended pair the End-of-session assertions drive (AC-7a). "Live" is never stored: it is the
 * session date being today in the event timezone with the clock inside the window, so the date is
 * computed when the routes are built rather than pinned in the fixture. `event-ended` carries a
 * capture with `ended: true`, which wins over the window and renders the action disabled.
 */
const ACTION_STATE_EVENT_IDS: readonly string[] = ['event-live', 'event-ended'];

/** The calendar date the action-state pair is dated on: today in UTC, the zone both fixtures pin. */
function actionStateDate(): string {
  return dateInZone(new Date(), 'UTC');
}

function actionStateEvents(): readonly EventItem[] {
  const today = actionStateDate();
  return [
    {
      id: 'event-live',
      eventNo: 'EVT-E2E-LIVE',
      name: 'Live service',
      seriesId: null,
      ministry: null,
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      startTime: '00:00',
      endTime: '23:59',
      venueType: 'auditorium',
      venueName: 'Main auditorium',
      description: null,
      status: 'scheduled',
      source: 'manual',
      tracksMembers: true,
      presbyterOnly: false,
      sessions: [
        {
          date: today,
          startTime: '00:00',
          endTime: '23:59',
          status: 'scheduled',
          note: null,
          present: 0,
          expected: 0,
          importedRows: 0,
          capture: null,
          source: 'none',
        },
      ],
      offerings: [],
      stats: EMPTY_OFFERING_STATS,
    },
    {
      id: 'event-ended',
      eventNo: 'EVT-E2E-ENDED',
      name: 'Ended service',
      seriesId: null,
      ministry: null,
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      startTime: '09:00',
      endTime: '11:00',
      venueType: 'auditorium',
      venueName: 'Main auditorium',
      description: null,
      status: 'held',
      source: 'manual',
      tracksMembers: true,
      presbyterOnly: false,
      sessions: [
        {
          date: today,
          startTime: '09:00',
          endTime: '11:00',
          status: 'held',
          note: null,
          present: 0,
          expected: 0,
          importedRows: 0,
          capture: { asOf: `${today}T10:00:00.000Z`, ended: true },
          source: 'manual',
        },
      ],
      offerings: [],
      stats: EMPTY_OFFERING_STATS,
    },
  ];
}

/**
 * The landing aggregate. Amounts are integer minor units; the by-member rows are
 * the top 10 by paid and visitor money is separate. Pledge counts come as at the
 * report date.
 */
const OFFERINGS_SUMMARY: ChurchOfferingSummary = {
  from: '2026-01-01',
  to: '2026-12-31',
  currency: 'GHS',
  totalPaidMinor: 1_245_000,
  totalPledgedMinor: 480_000,
  totalOutstandingMinor: 180_000,
  countedMinor: 1_200_000,
  varianceMinor: -80_000,
  visitors: { count: 3, paidMinor: 35_000 },
  members: [
    {
      memberNo: 'M-1001',
      name: 'Kwame Asante',
      paidMinor: 720_000,
      pledgedMinor: 300_000,
      outstandingMinor: 100_000,
      lastGivenOn: '2026-01-04',
    },
    {
      memberNo: 'M-1002',
      name: 'Ama Mensah',
      paidMinor: 525_000,
      pledgedMinor: 180_000,
      outstandingMinor: 80_000,
      lastGivenOn: '2026-01-03',
    },
  ],
  offerings: [
    {
      offeringId: 'offering-1',
      name: 'Tithe',
      paidMinor: 900_000,
      pledgedMinor: 300_000,
      outstandingMinor: 100_000,
      countedMinor: 900_000,
    },
    {
      offeringId: 'offering-2',
      name: 'Missions',
      paidMinor: 345_000,
      pledgedMinor: 180_000,
      outstandingMinor: 80_000,
      countedMinor: 300_000,
    },
  ],
  events: [
    {
      eventId: 'event-1',
      name: 'Sunday Service',
      paidMinor: 1_045_000,
      pledgedMinor: 300_000,
      outstandingMinor: 100_000,
      countedMinor: 1_045_000,
    },
    {
      eventId: 'event-2',
      name: 'Leaders retreat',
      paidMinor: 200_000,
      pledgedMinor: 180_000,
      outstandingMinor: 80_000,
      countedMinor: 155_000,
    },
  ],
  pledges: { pending: 2, honored: 1, dishonored: 0, overdue: 1 },
};

const PLEDGES: readonly PledgeItem[] = [
  {
    id: 'pledge-1',
    memberNo: 'M-1001',
    memberName: 'Kwame Asante',
    offeringId: 'offering-1',
    offeringName: 'Tithe',
    eventId: 'event-1',
    sessionDate: '2026-01-04',
    amountMinor: 100_000,
    currency: 'GHS',
    expectedOn: '2026-02-01',
    followUpOfficerMemberNo: 'M-1002',
    officerName: 'Ama Mensah',
    status: 'pending',
    reason: null,
    nextReminder: '2026-01-25',
    settledContributionId: null,
    termsVersion: 1,
    idempotencyKey: 'pledge-key-1',
    createdAt: '2026-01-05T10:00:00.000Z',
  },
  {
    id: 'pledge-2',
    memberNo: 'M-1002',
    memberName: 'Ama Mensah',
    offeringId: 'offering-2',
    offeringName: 'Missions',
    eventId: 'event-2',
    sessionDate: null,
    amountMinor: 80_000,
    currency: 'GHS',
    expectedOn: '2026-01-01',
    followUpOfficerMemberNo: 'M-1001',
    officerName: 'Kwame Asante',
    status: 'overdue',
    reason: null,
    nextReminder: null,
    settledContributionId: null,
    termsVersion: 1,
    idempotencyKey: 'pledge-key-2',
    createdAt: '2025-12-20T10:00:00.000Z',
  },
  {
    id: 'pledge-3',
    memberNo: 'M-1001',
    memberName: 'Kwame Asante',
    offeringId: 'offering-1',
    offeringName: 'Tithe',
    eventId: 'event-1',
    sessionDate: '2026-01-04',
    amountMinor: 60_000,
    currency: 'GHS',
    expectedOn: '2026-01-10',
    followUpOfficerMemberNo: 'M-1002',
    officerName: 'Ama Mensah',
    status: 'honored',
    reason: null,
    nextReminder: null,
    settledContributionId: 'contribution-1',
    termsVersion: 1,
    idempotencyKey: 'pledge-key-3',
    createdAt: '2025-12-28T10:00:00.000Z',
  },
];

const CONTRIBUTIONS: readonly ContributionItem[] = [
  {
    id: 'contribution-e2e-seed',
    memberNo: 'M-1001',
    visitorName: null,
    offeringId: 'offering-1',
    eventId: 'event-offerings',
    sessionDate: '2999-01-10',
    amountMinor: 50_000,
    currency: 'GHS',
    channel: 'manual',
    status: 'paid',
    reference: 'MR-E2E0000000',
    idempotencyKey: 'manual-gift:seed',
    termsVersion: 1,
    createdAt: FIXED_INSTANT,
  },
];

const OFFERING_COUNTS: readonly OfferingCount[] = [
  {
    id: 'offering-count-1',
    eventId: 'event-offerings',
    offeringId: 'offering-1',
    sessionDate: '2999-01-10',
    asOf: '2999-01-10T09:00:00.000Z',
    currency: 'GHS',
    termsVersion: 1,
    lines: [{ denominationMinor: 2000, pieces: 39 }],
    totalMinor: 78_000,
    recordedAt: '2999-01-10T09:05:00.000Z',
    recordedBy: 'officer-1',
    supersedesId: null,
    supersededBy: 'offering-count-2',
  },
  {
    id: 'offering-count-2',
    eventId: 'event-offerings',
    offeringId: 'offering-1',
    sessionDate: '2999-01-10',
    asOf: '2999-01-10T09:00:00.000Z',
    currency: 'GHS',
    termsVersion: 1,
    lines: [
      { denominationMinor: 2000, pieces: 40 },
      { denominationMinor: 1000, pieces: 40 },
    ],
    totalMinor: 120_000,
    recordedAt: '2999-01-10T09:10:00.000Z',
    recordedBy: 'officer-2',
    supersedesId: 'offering-count-1',
    supersededBy: null,
  },
];

const BUCKET_LABELS: Readonly<Record<string, string>> = {
  'adult-male': 'Adult men',
  'adult-female': 'Adult women',
  'child-unspecified': 'Children',
  'child-male': 'Boys',
  'child-female': 'Girls',
  'adult-unspecified': 'Adults',
  'visitor-male': 'Visitor men',
  'visitor-female': 'Visitor women',
  'visitor-children': 'Visitor children',
  elder: 'Elders',
  deaconess: 'Deaconess',
  deacon: 'Deacons',
};

const HEADCOUNTS: readonly Headcount[] = [
  {
    id: 'headcount-1',
    eventId: 'event-offerings',
    sessionDate: '2999-01-10',
    asOf: '2999-01-10T09:02:00.000Z',
    mode: 'adults',
    total: 138,
    ended: false,
    recordedBy: 'officer-1',
    recordedAt: '2999-01-10T09:04:00.000Z',
    supersedesId: null,
    supersededBy: 'headcount-2',
    lines: [
      { code: 'adult-male', label: 'Adult men', count: 58 },
      { code: 'adult-female', label: 'Adult women', count: 71 },
      { code: 'child-unspecified', label: 'Children', count: 9 },
    ],
  },
  {
    id: 'headcount-2',
    eventId: 'event-offerings',
    sessionDate: '2999-01-10',
    asOf: '2999-01-10T09:08:00.000Z',
    mode: 'adults',
    total: 142,
    ended: false,
    recordedBy: 'officer-2',
    recordedAt: '2999-01-10T09:10:00.000Z',
    supersedesId: 'headcount-1',
    supersededBy: null,
    lines: [
      { code: 'adult-male', label: 'Adult men', count: 62 },
      { code: 'adult-female', label: 'Adult women', count: 71 },
      { code: 'child-unspecified', label: 'Children', count: 9 },
    ],
  },
];

/** The register-derived roster shown beside the Foundation service headcount. */
const HEADCOUNT_ATTENDANCE: EventAttendance = {
  eventId: 'event-offerings',
  sessionDate: '2999-01-10',
  present: 0,
  expected: 160,
  importedRows: 0,
  rows: [],
};

const SERIES: readonly SeriesDto[] = [
  {
    id: 'series-1',
    name: 'Sunday Service',
    ministry: CHOIR,
    timezone: 'UTC',
    description: 'Weekly worship service.',
    archivedAt: null,
    presbyterOnly: false,
    schedules: [
      { effectiveFrom: '2025-01-05', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null },
      {
        effectiveFrom: '2026-01-04',
        rrule: 'FREQ=WEEKLY;BYDAY=SU',
        endsOn: '2026-12-27',
      },
    ],
    exceptions: [
      { date: '2026-01-11', kind: 'cancelled', note: 'Public holiday' },
      // A legacy cancellation written before the reason rule (FR-7/AC-6a).
      { date: '2026-02-01', kind: 'cancelled', note: null },
    ],
  },
  {
    id: 'series-2',
    name: 'Bible Study',
    ministry: null,
    timezone: 'Africa/Accra',
    description: null,
    archivedAt: null,
    presbyterOnly: false,
    schedules: [{ effectiveFrom: '2025-02-19', rrule: 'FREQ=MONTHLY;BYMONTHDAY=15', endsOn: null }],
    exceptions: [],
  },
];

const OCCURRENCES: Readonly<Record<string, readonly string[]>> = {
  'series-1': ['2026-01-04', '2026-01-18', '2026-01-25'],
  'series-2': ['2026-01-15'],
};

const SERIES_SUMMARIES: Record<string, Omit<SeriesSummaryDto, 'from' | 'to'>> = {
  'series-1': {
    nextOccurrence: '2026-01-04',
    attendance: {
      memberSessions: { held: 3, expected: 12, present: 9, rate: 0.75 },
      lastHeld: { date: '2026-01-25', expected: 4, present: 3 },
      headcountSessions: { held: 0 },
      cancelled: 1,
      upcoming: 0,
    },
    offerings: {
      attachedCount: 2,
      currency: 'GHS',
      paidMinor: 560000,
      pledgedMinor: 3400000,
      outstandingMinor: 3400000,
      countedMinor: 0,
      visitors: { count: 0, paidMinor: 0 },
    },
  },
};

const EMPTY_SUMMARY: Omit<SeriesSummaryDto, 'from' | 'to'> = {
  nextOccurrence: null,
  attendance: {
    memberSessions: { held: 0, expected: 0, present: 0, rate: null },
    lastHeld: null,
    headcountSessions: { held: 0 },
    cancelled: 0,
    upcoming: 0,
  },
  offerings: {
    attachedCount: 0,
    currency: 'GHS',
    paidMinor: 0,
    pledgedMinor: 0,
    outstandingMinor: 0,
    countedMinor: 0,
    visitors: { count: 0, paidMinor: 0 },
  },
};

const ATTENDANCE_EVENT_1: EventAttendance = {
  eventId: 'event-1',
  sessionDate: '2026-01-04',
  present: 3,
  expected: 42,
  importedRows: 2,
  rows: [
    {
      id: 'attendance-row-1',
      memberNo: 'M-1001',
      name: 'Kwame Asante',
      gender: 'male',
      age: 41,
      status: 'present',
      source: 'import',
      sessionTime: '09:05',
    },
    {
      id: 'attendance-row-2',
      memberNo: 'M-1002',
      name: 'Ama Mensah',
      gender: 'female',
      age: null,
      status: 'present',
      source: 'import',
      sessionTime: '09:07',
    },
    {
      id: 'attendance-row-3',
      memberNo: 'M-1003',
      name: 'Yaw Owusu',
      gender: 'male',
      age: 35,
      status: 'present',
      source: 'manual',
      sessionTime: null,
    },
  ],
};

// ---------------------------------------------------------------------------
// The parent read (`view=parent`): one row per event parent (FR-1/FR-5)
// ---------------------------------------------------------------------------

/** The server's `renderAudienceSummary` for the seeded Everyone audience. */
const AUDIENCE_EVERYONE: EventAudienceItem = {
  id: 'aud-everyone',
  name: 'Everyone',
  system: true,
  summary: 'Everyone - all of membership status active',
};

/** The Choir audience the Sunday Service carries; summary is server-rendered, never composed. */
const AUDIENCE_CHOIR: EventAudienceItem = {
  id: 'aud-choir',
  name: 'Choir',
  system: true,
  summary: 'Choir - all of ministry CHR',
};

/**
 * `GET /v1/audiences`: the seeded groups plus one custom row, shaped from the
 * contract's examples. `summary` is the server's sentence; no fixture composes
 * one at read time.
 */
const PRESBYTERS_AUDIENCE: AudienceItem = {
  id: 'aud-presbyters',
  name: 'Presbyters',
  system: true,
  systemKey: 'presbyters',
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'presbyter', value: true }] },
  summary: 'Presbyters - all of presbyter',
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const EVERYONE_AUDIENCE: AudienceItem = {
  id: AUDIENCE_EVERYONE.id,
  name: AUDIENCE_EVERYONE.name,
  system: true,
  systemKey: 'everyone',
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'membershipStatus', value: 'active' }] },
  summary: AUDIENCE_EVERYONE.summary,
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const CHOIR_AUDIENCE: AudienceItem = {
  id: AUDIENCE_CHOIR.id,
  name: AUDIENCE_CHOIR.name,
  system: true,
  systemKey: 'ministry:CHR',
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'ministry', ministryCode: 'CHR' }] },
  summary: AUDIENCE_CHOIR.summary,
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

/** The custom audience the contract's create example returns. */
const YOUNG_ADULTS_AUDIENCE: AudienceItem = {
  id: '2e6c8a4b-7d1f-4a3c-8b5e-9f0a1c2d3e4f',
  name: 'Young Adults',
  system: false,
  systemKey: null,
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'ageBand', minYears: 18, maxYears: 35 }] },
  summary: 'Young Adults - all of age 18-35',
  createdAt: '2026-11-23T10:15:00.000Z',
  createdBy: 'officer_ada',
  updatedAt: '2026-11-23T10:15:00.000Z',
  updatedBy: 'officer_ada',
};

/**
 * The group with no members the empty-intersection capture pairs with Everyone:
 * active membership and visitor membership are exclusive, so the intersection
 * is empty while each audience keeps its own count (96 and 0).
 */
const VISITORS_AUDIENCE: AudienceItem = {
  id: 'aud-visitors',
  name: 'Visitors',
  system: true,
  systemKey: 'membershipStatus:visitor',
  active: true,
  rule: { operator: 'allOf', clauses: [{ attribute: 'membershipStatus', value: 'visitor' }] },
  summary: 'Visitors - all of membership status visitor',
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const AUDIENCES: readonly AudienceItem[] = [
  EVERYONE_AUDIENCE,
  PRESBYTERS_AUDIENCE,
  CHOIR_AUDIENCE,
  YOUNG_ADULTS_AUDIENCE,
  VISITORS_AUDIENCE,
];

/**
 * Each audience's own count at the picker's `countAt` (AC-7/AC-60). The API serves
 * the field only when the caller supplies the date, and never a union total.
 */
const AUDIENCE_MEMBER_COUNTS: Readonly<Record<string, number>> = {
  [AUDIENCE_EVERYONE.id]: 96,
  [PRESBYTERS_AUDIENCE.id]: 4,
  [CHOIR_AUDIENCE.id]: 12,
  [YOUNG_ADULTS_AUDIENCE.id]: 20,
  // No visitor is on the register, so Everyone ∩ Visitors is empty.
  [VISITORS_AUDIENCE.id]: 0,
};

const CLAUSE_LABELS: Readonly<Record<AudienceClauseInput['attribute'], string>> = {
  ministry: 'ministry',
  presbyter: 'presbyter',
  ageBand: 'age',
  gender: 'gender',
  membershipStatus: 'membership status',
};

const OPERATOR_LABELS: Readonly<Record<AudienceOperator, string>> = {
  allOf: 'all of',
  anyOf: 'any of',
  noneOf: 'none of',
};

function clausePhrase(clause: AudienceClauseInput): string {
  if (clause.attribute === 'ministry') return `ministry ${clause.ministryCode}`;
  if (clause.attribute === 'presbyter') return 'presbyter';
  if (clause.attribute === 'ageBand') {
    return clause.maxYears === null
      ? `age ${clause.minYears}+`
      : `age ${clause.minYears}-${clause.maxYears}`;
  }
  return `${CLAUSE_LABELS[clause.attribute]} ${clause.value}`;
}

/**
 * The fixture's stand-in for `renderAudienceSummary`, used only to answer
 * `POST /v1/audiences` with a sentence in the server's own format. Clients still
 * receive it and never compose one (FR-42c).
 */
function renderAudienceSummary(
  name: string,
  rule: { operator: AudienceOperator; clauses: readonly AudienceClauseInput[] },
): string {
  const phrases = rule.clauses.map(clausePhrase).join(' and ');
  return `${name} - ${OPERATOR_LABELS[rule.operator]} ${phrases}`;
}

function recurrenceOf(series: SeriesDto): NonNullable<EventParentItem['recurrence']> {
  return { schedules: series.schedules, exceptions: series.exceptions };
}

/** One dated occurrence of a parent, with every field the detail row reads. */ function occurrence(
  eventId: string,
  fields: {
    readonly date: string;
    readonly startTime: string;
    readonly endTime: string | null;
    readonly status: EventSessionStatus;
    readonly present: number;
    readonly expected: number;
    readonly importedRows: number;
    readonly source: SessionSource;
    readonly note?: string | null;
    readonly capture?: EventOccurrenceItem['capture'];
    readonly legacyEventNo?: string | null;
  },
): EventOccurrenceItem {
  return {
    id: `${eventId}@${fields.date}`,
    date: fields.date,
    startTime: fields.startTime,
    endTime: fields.endTime,
    status: fields.status,
    capture: fields.capture ?? null,
    note: fields.note ?? null,
    present: fields.present,
    expected: fields.expected,
    importedRows: fields.importedRows,
    source: fields.source,
    legacyEventNo: fields.legacyEventNo ?? null,
  };
}

/**
 * The window figures the four tiles read. They are derived from the occurrence
 * rows in the same body, so the Occurrences/Attendance tiles and the table can
 * never disagree (FR-6b/FR-6e).
 */
function windowSummaryFor(
  occurrences: readonly EventOccurrenceItem[],
  options: {
    readonly from: string;
    readonly to: string;
    readonly nextOccurrence: string | null;
    readonly offerings: SeriesSummaryDto['offerings'];
  },
): SeriesSummaryDto {
  const held = occurrences.filter((candidate) => candidate.status === 'held');
  const present = held.reduce((sum, candidate) => sum + candidate.present, 0);
  const expected = held.reduce((sum, candidate) => sum + candidate.expected, 0);
  const lastHeld = held.at(-1);

  return {
    from: options.from,
    to: options.to,
    nextOccurrence: options.nextOccurrence,
    attendance: {
      memberSessions: {
        held: held.length,
        present,
        expected,
        rate: expected === 0 ? null : present / expected,
      },
      lastHeld: lastHeld
        ? { date: lastHeld.date, expected: lastHeld.expected, present: lastHeld.present }
        : null,
      headcountSessions: { held: 0 },
      cancelled: occurrences.filter((candidate) => candidate.status === 'cancelled').length,
      upcoming: occurrences.filter((candidate) => candidate.status === 'scheduled').length,
    },
    offerings: options.offerings,
  };
}

/** The series parent's three held Sundays; 3 of 4 on each, so the ratio is 75%. */
const SERIES_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('series-1', {
    date: '2026-01-04',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 4,
    importedRows: 3,
    source: 'import',
  }),
  occurrence('series-1', {
    date: '2026-01-18',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 4,
    importedRows: 3,
    source: 'import',
  }),
  occurrence('series-1', {
    date: '2026-01-25',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 4,
    importedRows: 3,
    source: 'import',
  }),
];

/**
 * The legacy instance the detail specs open by id. Its 4 January roster is the
 * attendance report's own 42, so the dialog and the parent row agree.
 */
const EVENT_1_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('event-1', {
    date: '2026-01-04',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 42,
    importedRows: 2,
    source: 'mixed',
  }),
  occurrence('event-1', {
    date: '2026-01-18',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 4,
    importedRows: 3,
    source: 'import',
  }),
  occurrence('event-1', {
    date: '2026-01-25',
    startTime: '09:00',
    endTime: '11:00',
    status: 'held',
    present: 3,
    expected: 4,
    importedRows: 3,
    source: 'import',
  }),
];

/** A cancelled parent: both occurrences carry their own status and reason (FR-4a). */
const CANCELLED_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('event-cancelled', {
    date: '2026-06-01',
    startTime: '09:00',
    endTime: '11:00',
    status: 'cancelled',
    present: 0,
    expected: 0,
    importedRows: 0,
    source: 'none',
    note: 'Venue flooded',
  }),
  occurrence('event-cancelled', {
    date: '2026-06-02',
    startTime: '09:00',
    endTime: '11:00',
    status: 'cancelled',
    present: 0,
    expected: 0,
    importedRows: 0,
    source: 'none',
  }),
];

const RETREAT_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('event-2', {
    date: '2026-01-10',
    startTime: '08:30',
    endTime: null,
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
  occurrence('event-2', {
    date: '2026-01-11',
    startTime: '08:30',
    endTime: null,
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
];

const FOUNDATION_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('event-offerings', {
    date: '2999-01-10',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    present: 0,
    expected: 10,
    importedRows: 0,
    source: 'none',
  }),
];

/**
 * "Miracle Sunday": the seeded period event the detail capture opens. It was
 * created from Communion Week + monthly + the Sunday inside it, so its read
 * carries the one provenance shape that names a day. Its three dates are the
 * period's first Sundays after the capture's pinned today (5 January 2026):
 * 1 February, 1 March and 5 April.
 */
const PERIOD_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence('event-period', {
    date: '2026-02-01',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
  occurrence('event-period', {
    date: '2026-03-01',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
  occurrence('event-period', {
    date: '2026-04-05',
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
];

/**
 * The two offerings the drawing `22` shows in the identity card's summary row.
 * Two is the parish's realistic ceiling (owner, 2026-11-26), which is why the
 * detail carries a bracket list and no grid.
 */
const PERIOD_OFFERINGS: readonly EventOfferingItem[] = [
  eventOffering('offering-1', 'Sunday offering'),
  eventOffering('offering-3', 'Building fund'),
];

/**
 * The legacy identity row behind the period parent. It is deliberately **not**
 * part of `EVENTS`: the legacy list serves the seeded instances, and adding a row
 * there would move the USSD and picker baselines for no reason.
 */
const PERIOD_EVENT: EventItem = {
  id: 'event-period',
  eventNo: 'EVT-2026-042',
  name: 'Miracle Sunday choir ministration',
  seriesId: null,
  ministry: CHOIR,
  timezone: 'UTC',
  startDate: '2026-02-01',
  endDate: '2026-04-05',
  startTime: '09:00',
  endTime: '11:00',
  venueType: 'auditorium',
  venueName: 'Main auditorium',
  description: null,
  status: 'scheduled',
  source: 'manual',
  tracksMembers: true,
  presbyterOnly: false,
  sessions: PERIOD_OCCURRENCES.map((row) => ({
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status,
    capture: row.capture,
    note: row.note,
    present: row.present,
    expected: row.expected,
    importedRows: row.importedRows,
    source: row.source,
  })),
  offerings: PERIOD_OFFERINGS,
  stats: EMPTY_OFFERING_STATS,
};

/**
 * The one-cycle repair's own subject (drawing 16): Communion Week resolved once
 * for cycle `2026-12`, whose Monday-start week runs 30 November - 6 December
 * 2026. The monthly seed above keeps its own meaning; this event exists so the
 * cycle picker and the repair arm have a subject the guard leaves open. The
 * capture pins today to 5 January 2026, so every date here is still ahead and
 * the read reports the guard open.
 */
const CYCLE_OCCURRENCES: readonly EventOccurrenceItem[] = [
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
].map((date) =>
  occurrence('event-period-cycle', {
    date,
    startTime: '09:00',
    endTime: '11:00',
    status: 'scheduled',
    present: 0,
    expected: 12,
    importedRows: 0,
    source: 'none',
  }),
);

const CYCLE_EVENT: EventItem = {
  ...PERIOD_EVENT,
  id: 'event-period-cycle',
  eventNo: 'EVT-2026-043',
  name: 'Communion Week choir ministration',
  // The range is the API's derived fact over the seven stored dates, so it moves
  // with them; the rail and the identity line read this, not the occurrence list.
  startDate: '2026-11-30',
  endDate: '2026-12-06',
  sessions: CYCLE_OCCURRENCES.map((row) => ({
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status,
    capture: row.capture,
    note: row.note,
    present: row.present,
    expected: row.expected,
    importedRows: row.importedRows,
    source: row.source,
  })),
  offerings: [],
};

interface ParentSeed {
  readonly id: string;
  /** The legacy read the identity fields come from; the parent adds its own shape. */
  readonly event: EventItem;
  readonly status: EventParentStatus;
  readonly audience: EventAudienceItem;
  readonly startDate: string;
  readonly endDate: string | null;
  readonly recurrence: EventParentItem['recurrence'];
  /** The named-period provenance; every seed but the period event was not created from one. */
  readonly period?: EventParentDetailItem['period'];
  readonly occurrences: readonly EventOccurrenceItem[];
  readonly offerings: readonly EventOfferingItem[];
  readonly summaryOfferings: SeriesSummaryDto['offerings'];
  readonly nextOccurrence: string | null;
}

const SUNDAY = EVENTS[0]!;

/**
 * A parent seed for one action-state event (`event-live`, `event-ended`).
 *
 * The End-of-session specs open these ids and the plans landing's two
 * not-revised rows carry them, so the seed is the **same story**: the event row
 * is the one `actionStateEvents()` builds, the date is its own, and the name is
 * the one those specs assert. Seeded here and **not** in `PARENT_LIST_IDS`, so
 * no events-list baseline gains a row.
 */
function actionStateParentSeed(id: 'event-live' | 'event-ended'): ParentSeed {
  const event = actionStateEvents().find((candidate) => candidate.id === id)!;
  const date = actionStateDate();
  return {
    id,
    event,
    status: 'active',
    audience: AUDIENCE_EVERYONE,
    startDate: date,
    endDate: date,
    recurrence: null,
    occurrences: event.sessions.map((session, index) => ({
      id: `${id}-occurrence-${index + 1}`,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      status: session.status,
      capture: session.capture,
      note: session.note,
      present: session.present,
      expected: session.expected,
      importedRows: session.importedRows,
      source: session.source,
      legacyEventNo: null,
    })),
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: date,
  };
}

/**
 * The publish door's own draft (drawings 28-32): **Sunday Evening Service**, the
 * one event whose Publish the captured states press. It is a local event record,
 * not an `EVENTS` row, and the seed is absent from `PARENT_LIST_IDS`, so no list
 * or landing baseline gains a row; only the five door captures and the door's
 * e2e tests open it. Its three dates are the December Sundays the drawings tell.
 */
const PUBLISH_DOOR_EVENT_ID = 'event-publish-door';

const PUBLISH_DOOR_EVENT: EventItem = {
  ...EVENTS[0]!,
  id: PUBLISH_DOOR_EVENT_ID,
  eventNo: 'EVT-2026-032',
  name: 'Sunday Evening Service',
  seriesId: null,
  ministry: null,
  timezone: 'Africa/Accra',
  startDate: '2026-12-06',
  endDate: '2026-12-20',
  startTime: '17:30',
  endTime: '19:30',
  venueType: 'auditorium',
  venueName: 'Main auditorium',
  description: 'A second Sunday gathering for the whole church.',
  status: 'draft',
  source: 'manual',
  sessions: [],
  offerings: EVENTS[0]!.offerings.slice(0, 2),
};

const PUBLISH_DOOR_OCCURRENCES: readonly EventOccurrenceItem[] = [
  occurrence(PUBLISH_DOOR_EVENT_ID, {
    date: '2026-12-06',
    startTime: '17:30',
    endTime: '19:30',
    status: 'scheduled',
    present: 0,
    expected: 128,
    importedRows: 0,
    source: 'none',
  }),
  occurrence(PUBLISH_DOOR_EVENT_ID, {
    date: '2026-12-13',
    startTime: '17:30',
    endTime: '19:30',
    status: 'scheduled',
    present: 0,
    expected: 128,
    importedRows: 0,
    source: 'none',
  }),
  occurrence(PUBLISH_DOOR_EVENT_ID, {
    date: '2026-12-20',
    startTime: '17:30',
    endTime: '19:30',
    status: 'scheduled',
    present: 0,
    expected: 128,
    importedRows: 0,
    source: 'none',
  }),
];
/**
 * The composer captures' own event (round `notifications-u4b-composer`): the
 * drawings' Sunday Service, weekly through January, with the 13 Dec date
 * cancelled and the band's 09:00–11:30 window. It is a **separate parent** so the
 * existing event-1 baselines (the detail, the plan page, the attendance specs)
 * never move for a composer capture. Seeded here and **not** in
 * `PARENT_LIST_IDS`, so no list baseline gains a row.
 */
const COMPOSE_EVENT: EventItem = {
  ...SUNDAY,
  id: 'event-compose',
  eventNo: 'EVT-2026-101',
  startDate: '2026-12-06',
  endDate: '2027-01-10',
  startTime: '09:00',
  endTime: '11:30',
  venueName: null,
  sessions: [],
  offerings: [],
  stats: EMPTY_OFFERING_STATS,
};

const COMPOSE_DATES = [
  '2026-12-06',
  '2026-12-13',
  '2026-12-20',
  '2026-12-27',
  '2027-01-03',
  '2027-01-10',
] as const;

/**
 * The weekly dates the door offers. 13 Dec is the drawings' cancelled date; the
 * rest stand. The 27 Dec plan rows are stopped by a **kind** suppression (the
 * state drawing 59's Why step needs: stopped rows, the date itself standing).
 */
const COMPOSE_OCCURRENCES: readonly EventOccurrenceItem[] = COMPOSE_DATES.map((date) =>
  occurrence('event-compose', {
    date,
    startTime: '09:00',
    endTime: '11:30',
    status: date === '2026-12-13' ? 'cancelled' : 'scheduled',
    present: 0,
    expected: 0,
    importedRows: 0,
    source: 'none',
    note: date === '2026-12-13' ? 'roofing work' : null,
  }),
);

function composeParentSeed(id: 'event-compose' | 'event-compose-empty'): ParentSeed {
  return {
    id,
    event: { ...COMPOSE_EVENT, id },
    status: 'active',
    audience: AUDIENCE_EVERYONE,
    startDate: '2026-12-06',
    endDate: '2027-01-10',
    recurrence: null,
    occurrences: COMPOSE_OCCURRENCES,
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: '2026-12-06',
  };
}

const PARENT_SEEDS: Readonly<Record<string, ParentSeed>> = {
  // The series is the event parent: one row, one id, the recurrence and its summary.
  'series-1': {
    id: 'series-1',
    event: SUNDAY,
    status: 'active',
    audience: AUDIENCE_CHOIR,
    startDate: '2025-01-05',
    endDate: null,
    recurrence: recurrenceOf(SERIES[0]!),
    occurrences: SERIES_OCCURRENCES,
    offerings: SUNDAY.offerings.slice(0, 2),
    summaryOfferings: SERIES_SUMMARIES['series-1']!.offerings,
    nextOccurrence: '2026-01-04',
  },
  // The legacy per-instance id the detail specs still open.
  'event-1': {
    id: 'event-1',
    event: SUNDAY,
    status: 'active',
    audience: AUDIENCE_CHOIR,
    startDate: '2025-01-05',
    endDate: null,
    recurrence: recurrenceOf(SERIES[0]!),
    occurrences: EVENT_1_OCCURRENCES,
    offerings: SUNDAY.offerings,
    summaryOfferings: {
      ...SERIES_SUMMARIES['series-1']!.offerings,
      attachedCount: 3,
      paidMinor: 1_045_000,
      countedMinor: 1_045_000,
    },
    nextOccurrence: '2026-01-04',
  },
  'event-cancelled': {
    id: 'event-cancelled',
    event: EVENTS[1]!,
    status: 'active',
    audience: AUDIENCE_EVERYONE,
    startDate: '2026-06-01',
    endDate: '2026-06-02',
    recurrence: null,
    occurrences: CANCELLED_OCCURRENCES,
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: null,
  },
  'event-2': {
    id: 'event-2',
    event: EVENTS[2]!,
    status: 'active',
    audience: AUDIENCE_EVERYONE,
    startDate: '2026-01-10',
    endDate: '2026-01-11',
    recurrence: null,
    occurrences: RETREAT_OCCURRENCES,
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: null,
  },
  'event-offerings': {
    id: 'event-offerings',
    event: EVENTS[3]!,
    status: 'active',
    audience: AUDIENCE_EVERYONE,
    startDate: '2999-01-10',
    endDate: '2999-01-10',
    recurrence: null,
    occurrences: FOUNDATION_OCCURRENCES,
    offerings: PREVIEW_OFFERINGS,
    summaryOfferings: { ...EMPTY_SUMMARY.offerings, attachedCount: PREVIEW_OFFERINGS.length },
    nextOccurrence: '2999-01-10',
  },
  // The detail capture's period event. It is seeded here and **not** listed in
  // `PARENT_LIST_IDS`, so no other baseline gains a row.
  'event-period': {
    id: 'event-period',
    event: PERIOD_EVENT,
    status: 'active',
    audience: AUDIENCE_CHOIR,
    startDate: '2026-02-01',
    endDate: '2026-04-05',
    recurrence: null,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: null,
      frequency: 'monthly',
      days: ['SUN'],
      // The single event read carries the definition snapshot and the shape
      // measured from the event's own dates (owner, 2026-11-27; see
      // `src/repos/events.ts`, `periodDetail`). A named day stores one date per
      // cycle, so the first two dates above are a month apart and the shape is
      // `date`, not the catalogue's `week` for this period. The row is detail-only
      // (`PARENT_LIST_IDS` omits it), so the list never serves the two fields.
      definition:
        'The week of the monthly communion service: week 1 of the cycle month, the seven days ending on that month’s first Sunday.',
      dates: 'date',
    },
    occurrences: PERIOD_OCCURRENCES,
    offerings: PERIOD_OFFERINGS,
    summaryOfferings: { ...EMPTY_SUMMARY.offerings, attachedCount: PERIOD_OFFERINGS.length },
    nextOccurrence: '2026-02-01',
  },
  // The one-cycle repair's subject. It is seeded here and **not** listed in
  // `PARENT_LIST_IDS`, so no list baseline gains a row; the edit capture opens it.
  'event-period-cycle': {
    id: 'event-period-cycle',
    event: CYCLE_EVENT,
    status: 'active',
    audience: AUDIENCE_CHOIR,
    startDate: '2026-11-30',
    endDate: '2026-12-06',
    recurrence: null,
    period: {
      id: 'communion-week',
      name: 'Communion Week',
      cycle: '2026-12',
      frequency: null,
      days: [],
      definition:
        'The week of the monthly communion service: week 1 of the cycle month, the seven days ending on that month’s first Sunday.',
      dates: 'week',
    },
    occurrences: CYCLE_OCCURRENCES,
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: '2026-11-30',
  },
  // The two not-revised plan states' events, and the End-of-session specs'
  // subjects: one story each, from `actionStateEvents()`.
  'event-live': actionStateParentSeed('event-live'),
  'event-ended': actionStateParentSeed('event-ended'),
  // A **draft** event for the plan surfaces (round `notifications-plans-port`):
  // a revision is made in force only on a published (active) event, so AC-52's
  // draft branch needs one draft to read. Seeded here and **not** in
  // `PARENT_LIST_IDS`, so no events-list or landing baseline gains a row.
  'event-draft': {
    id: 'event-draft',
    event: EVENTS[2]!,
    status: 'draft',
    audience: AUDIENCE_EVERYONE,
    startDate: '2026-01-10',
    endDate: '2026-01-11',
    recurrence: null,
    occurrences: RETREAT_OCCURRENCES,
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: null,
  },
  // The publish door's draft (drawings 28-32). Seeded here and **not** in
  // `PARENT_LIST_IDS`, so no list or landing baseline gains the row; its plan
  // read is the one `publishDoorPlan()` builds, driven by the `publishDoor` knob.
  'event-publish-door': {
    id: PUBLISH_DOOR_EVENT_ID,
    event: PUBLISH_DOOR_EVENT,
    status: 'draft',
    audience: AUDIENCE_EVERYONE,
    startDate: '2026-12-06',
    endDate: '2026-12-20',
    recurrence: null,
    occurrences: PUBLISH_DOOR_OCCURRENCES,
    offerings: EVENTS[0]!.offerings.slice(0, 2),
    summaryOfferings: { ...EMPTY_SUMMARY.offerings, attachedCount: 2 },
    nextOccurrence: '2026-12-06',
  },
  // The composer captures' subjects: one in-force plan carrying the drawings'
  // notices (65/70), the other with none (74, the empty tab with its door).
  'event-compose': composeParentSeed('event-compose'),
  'event-compose-empty': composeParentSeed('event-compose-empty'),
};

/** The list is one row per parent; the legacy instance id is served on the detail only. */
const PARENT_LIST_IDS = ['series-1', 'event-cancelled', 'event-2', 'event-offerings'] as const;

function parentOf(seed: ParentSeed, from: string, to: string): EventParentItem {
  const { event } = seed;
  return {
    id: seed.id,
    eventNo: event.eventNo ?? '',
    name: event.name,
    audienceIds: [seed.audience.id],
    audiences: [seed.audience],
    audienceId: seed.audience.id,
    audience: seed.audience,
    period: seed.period ?? null,
    ministry: event.ministry,
    presbyterOnly: event.presbyterOnly,
    timezone: event.timezone,
    description: event.description,
    venueType: event.venueType,
    venueName: event.venueName,
    startDate: seed.startDate,
    endDate: seed.endDate,
    startTime: event.startTime,
    endTime: event.endTime,
    tracksMembers: event.tracksMembers,
    status: seed.status,
    schedule: { locked: false, reasons: [] },
    recurrence: seed.recurrence,
    occurrences: seed.occurrences,
    offerings: seed.offerings,
    stats: event.stats,
    summary: windowSummaryFor(seed.occurrences, {
      from,
      to,
      nextOccurrence: seed.nextOccurrence,
      offerings: seed.summaryOfferings,
    }),
  };
}

/**
 * The live/ended pair's own parent read: one occurrence dated today, whose capture is the fixture's own
 * (`event-ended` is already closed) or the close a test's panel just recorded. It is built here rather
 * than seeded in `PARENT_SEEDS`, because the date is today's and the close is per test.
 */
function actionStateParent(
  eventId: string,
  closedAt: string | null,
  from: string,
  to: string,
): EventParentItem | null {
  const event = actionStateEvents().find((candidate) => candidate.id === eventId);
  const session = event?.sessions[0];
  if (!event || !session) return null;

  const seed: ParentSeed = {
    id: event.id,
    event,
    status: 'active',
    audience: EVERYONE_AUDIENCE,
    startDate: session.date,
    endDate: session.date,
    recurrence: null,
    occurrences: [
      occurrence(event.id, {
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        present: session.present,
        expected: session.expected,
        importedRows: session.importedRows,
        source: session.source,
        capture: closedAt ? { asOf: closedAt, ended: true } : session.capture,
      }),
    ],
    offerings: [],
    summaryOfferings: EMPTY_SUMMARY.offerings,
    nextOccurrence: null,
  };
  return parentOf(seed, from, to);
}

/** A created parent's occurrences, as the create body's date rows write them. */
function occurrencesFromBody(
  input: unknown,
  eventId: string,
  startTime: string,
  endTime: string | null,
): readonly EventOccurrenceItem[] {
  const record = asRecord(input);
  const rows = Array.isArray(record.occurrences) ? record.occurrences : [];

  return rows.map((entry) => {
    const row = asRecord(entry);
    return occurrence(eventId, {
      date: text(row.date),
      startTime: optionalText(row.startTime) ?? startTime,
      endTime: row.endTime === null ? null : (optionalText(row.endTime) ?? endTime),
      status: 'scheduled',
      present: 0,
      expected: 0,
      importedRows: 0,
      source: 'none',
    });
  });
}

const LEGACY_EVENT_KEYS = ['sessions', 'startDate', 'endDate', 'ministry', 'presbyterOnly'];

/** The parent read's own key on a create body; the retired shape is refused. */
function legacyCreateProblem(body: unknown): string | null {
  const record = asRecord(body);
  const legacy = LEGACY_EVENT_KEYS.filter((key) => key in record);
  if (legacy.length > 0)
    return `the retired fields are not part of the payload: ${legacy.join(', ')}`;

  const hasOccurrences = Array.isArray(record.occurrences) && record.occurrences.length > 0;
  const hasRecurrence = record.recurrence !== undefined;
  if (hasOccurrences && hasRecurrence) return 'supply either occurrences or a recurrence, not both';
  if (!hasOccurrences && !hasRecurrence) {
    return 'a standalone event requires at least one occurrence, or supply a recurrence';
  }
  if (!text(record.name).trim()) return 'name is required';
  if (!text(record.venueType)) return 'venueType is required';
  if (!text(record.startTime)) return 'startTime is required';
  return null;
}

/**
 * The `POST /v1/events` body as the contract's `EventParent` answer: a draft,
 * its audience resolved from the id, its occurrences or recurrence echoed, and
 * the number minted when the body omitted it (FR-42a, AC-56).
 */
function createdEventParent(body: unknown, eventNo: string): EventParentItem {
  const record = asRecord(body);
  const startTime = text(record.startTime);
  const endTime = optionalText(record.endTime);
  const requestedAudienceIds = Array.isArray(record.audienceIds)
    ? record.audienceIds.map((id) => text(id))
    : [];
  const audience =
    AUDIENCES.find(
      (candidate) => candidate.id === (requestedAudienceIds[0] ?? text(record.audienceId)),
    ) ?? EVERYONE_AUDIENCE;
  const occurrences = occurrencesFromBody(body, `created-${eventNo}`, startTime, endTime);
  const recurrenceInput = asRecord(record.recurrence);
  const schedules = Array.isArray(recurrenceInput.schedules)
    ? recurrenceInput.schedules.map((entry) => {
        const row = asRecord(entry);
        return {
          effectiveFrom: text(row.effectiveFrom),
          rrule: text(row.rrule),
          endsOn: optionalText(row.endsOn),
        };
      })
    : [];

  const startDates = occurrences.map((row) => row.date).sort();
  const startDate = startDates[0] ?? (schedules[0] ? text(schedules[0].effectiveFrom) : '');
  const endDate = startDates.at(-1) ?? null;

  return {
    id: `created-${eventNo}`,
    eventNo,
    name: text(record.name),
    audienceIds: [audience.id],
    audiences: [
      {
        id: audience.id,
        name: audience.name,
        system: audience.system,
        summary: audience.summary,
      },
    ],
    audienceId: audience.id,
    audience: {
      id: audience.id,
      name: audience.name,
      system: audience.system,
      summary: audience.summary,
    },
    period: null,
    ministry: null,
    presbyterOnly: false,
    timezone: text(record.timezone) || 'UTC',
    description: optionalText(record.description),
    venueType: venueTypeOf(record.venueType),
    venueName: optionalText(record.venueName),
    startDate,
    endDate,
    startTime,
    endTime,
    tracksMembers: record.tracksMembers !== false,
    status: 'draft',
    schedule: { locked: false, reasons: [] },
    recurrence: schedules.length > 0 ? { schedules, exceptions: [] } : null,
    occurrences,
    offerings: [],
    stats: EMPTY_OFFERING_STATS,
    summary: windowSummaryFor(occurrences, {
      from: startDate,
      to: endDate ?? startDate,
      nextOccurrence: startDate || null,
      offerings: EMPTY_SUMMARY.offerings,
    }),
  };
}

/**
 * One parent by id: a write's override wins over a created parent, which wins
 * over the seed. The window summary is recomputed from the occurrences on every
 * read, so an invalidation after a write shows the new state.
 */
function parentForId(
  id: string,
  from: string,
  to: string,
  createdEvents: ReadonlyMap<string, EventParentItem>,
  overrides: ReadonlyMap<string, EventParentItem>,
): EventParentItem | null {
  const stored = overrides.get(id) ?? createdEvents.get(id);
  const seed = stored ? null : PARENT_SEEDS[id];
  const source = stored ?? (seed ? parentOf(seed, '', '') : null);
  if (!source) return null;

  return {
    ...source,
    summary: windowSummaryFor(source.occurrences, {
      from,
      to,
      nextOccurrence: source.summary.nextOccurrence,
      offerings: source.summary.offerings,
    }),
  };
}

const OFFICER = {
  officerId: 'officer-1',
  name: 'Efua Boateng',
  email: 'efua.boateng@example.test',
  actorId: 'officer-1',
  expiresAt: SESSION_EXPIRES_AT,
};

const SHEPHERDING_ROSTER_SUMMARY: OfficerSummary = {
  memberNo: 'M-1001',
  name: 'Kwame Asante',
  gender: 'male',
  age: 41,
  photoUpdatedAt: null,
  assignedMembers: 4,
  attempts: 4,
  conversations: 3,
  lastCalledOn: '2026-01-04',
  membersNeverCalled: 1,
};

const CHURCH_REPORT: ChurchReport = {
  from: '2025-10-03',
  to: '2026-01-04',
  totals: {
    officers: 1,
    activeMembers: 4,
    assignedMembers: 4,
    unassignedMembers: 0,
    attempts: 4,
    conversations: 3,
    membersNeverCalled: 1,
    stillInChurch: { yes: 3, no: 0, unknown: 0, neverReported: 1 },
  },
  officers: [SHEPHERDING_ROSTER_SUMMARY],
};

const ROSTER: Roster = {
  officerMemberNo: 'M-1001',
  from: '2025-10-03',
  to: '2026-01-04',
  items: [
    {
      assignmentId: 'assignment-1',
      assignedOn: '2025-06-01',
      memberNo: 'M-1002',
      name: 'Ama Mensah',
      gender: 'female',
      age: null,
      placeOfResidence: 'Accra',
      contactCount: CONTACTS_1002.length,
      photoUpdatedAt: null,
      attempts: 2,
      conversations: 1,
      lastCalledOn: '2026-01-02',
      lastOutcome: 'reached',
      stillInChurch: 'yes',
      latestFeedback: 'Settling in well after the move.',
      latestIssue: null,
    },
    {
      assignmentId: 'assignment-2',
      assignedOn: '2025-08-17',
      memberNo: 'M-1003',
      name: 'Yaw Owusu',
      gender: 'male',
      age: 35,
      placeOfResidence: 'Tema',
      contactCount: 1,
      photoUpdatedAt: null,
      attempts: 1,
      conversations: 1,
      lastCalledOn: '2025-12-20',
      lastOutcome: 'reached',
      stillInChurch: 'yes',
      latestFeedback: 'Asked for a follow-up visit.',
      latestIssue: 'Missed two Sundays.',
    },
    {
      assignmentId: 'assignment-3',
      assignedOn: '2025-11-02',
      memberNo: 'M-1005',
      name: 'Adjoa Boateng',
      gender: 'female',
      age: 29,
      placeOfResidence: 'Takoradi',
      contactCount: 1,
      photoUpdatedAt: null,
      attempts: 1,
      conversations: 1,
      lastCalledOn: '2026-01-04',
      lastOutcome: 'reached',
      stillInChurch: 'yes',
      latestFeedback: 'Grateful for the prayer visit.',
      latestIssue: null,
    },
    {
      assignmentId: 'assignment-4',
      assignedOn: '2025-11-09',
      memberNo: 'M-1006',
      name: 'Kojo Antwi',
      gender: 'male',
      age: 52,
      placeOfResidence: 'Kumasi',
      contactCount: 0,
      photoUpdatedAt: null,
      attempts: 0,
      conversations: 0,
      lastCalledOn: null,
      lastOutcome: null,
      stillInChurch: null,
      latestFeedback: null,
      latestIssue: null,
    },
  ],
};

const MEMBER_SHEPHERDING: MemberShepherding = {
  memberNo: 'M-1002',
  name: 'Ama Mensah',
  gender: 'female',
  age: null,
  shepherd: {
    assignmentId: 'assignment-1',
    memberNo: 'M-1001',
    name: 'Kwame Asante',
    gender: 'male',
    age: 41,
    assignedOn: '2025-06-01',
  },
  history: [],
  calls: { attempts: 2, conversations: 1, lastCalledOn: '2026-01-02' },
  stillInChurch: 'yes',
  latestFeedback: null,
  latestIssue: null,
  recentCalls: [],
};

const IMPORT_FORMATS = {
  formats: [
    {
      kind: 'members',
      filename: 'members.xlsx',
      columns: [
        { name: 'memberNo', required: true, type: 'text', example: 'M-1001' },
        { name: 'firstName', required: true, type: 'text', example: 'Kwame' },
        { name: 'lastName', required: true, type: 'text', example: 'Asante' },
      ],
    },
    {
      kind: 'attendance',
      filename: 'attendance.xlsx',
      columns: [
        { name: 'memberNo', required: true, type: 'text', example: 'M-1001' },
        { name: 'datetime', required: false, type: 'date', example: '2026-01-04 09:05' },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// The notification templates: hand-written from the contract's examples
// ---------------------------------------------------------------------------

/**
 * **The hand-written-fixture exception** (round `notifications-ui-shell`, Q20):
 * the template shapes are transcribed from `openapi.json`'s examples rather than
 * generated, because the read carries content payloads the app does not own. The
 * exception is recorded in the round doc's plan.
 *
 * Eight rows so the landing's four chip counts, its meta line and its empty
 * state are all reachable from one response: four ready, two drafts, two
 * archived.
 */
const NOTIFICATION_TEMPLATE_ROWS: readonly NotificationTemplateListRow[] = [
  {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    state: 'ready',
    headRevision: 3,
    kinds: ['announce', 'reminder'],
    channels: ['email', 'sms', 'ussd'],
    scope: {
      include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }],
      exclude: [],
    },
    matchingEventCount: 4,
    inForceCount: 2,
    inForceOlderRevisionCount: 1,
    lastEditedAt: '2026-12-05T10:20:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-2',
    name: 'Communion Week announce',
    description: 'The week’s announcement',
    state: 'ready',
    headRevision: 2,
    kinds: ['announce'],
    channels: ['sms', 'ussd'],
    scope: {
      include: [{ type: 'period', id: 'communion-week', label: 'Communion Week' }],
      exclude: [],
    },
    matchingEventCount: 3,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-12-04T09:00:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-3',
    name: 'Midweek reminder',
    description: 'Wednesday reminder',
    state: 'ready',
    headRevision: 1,
    kinds: ['reminder'],
    channels: ['sms', 'ussd'],
    scope: { include: [{ type: 'weekday', id: 'WED', label: 'Wednesday' }], exclude: [] },
    matchingEventCount: 0,
    inForceCount: 1,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-12-03T09:00:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-4',
    name: 'Harvest appeal',
    description: 'Harvest giving',
    state: 'ready',
    headRevision: 2,
    kinds: ['announce', 'last'],
    channels: ['email', 'sms', 'ussd'],
    scope: { include: [{ type: 'event', id: 'event-1', label: 'Sunday Service' }], exclude: [] },
    matchingEventCount: 1,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-12-02T09:00:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-5',
    name: 'Leaders retreat',
    description: 'Retreat run-up',
    state: 'draft',
    headRevision: 1,
    kinds: ['announce'],
    channels: ['email'],
    scope: {
      include: [{ type: 'audience', id: 'aud-presbyters', label: 'Presbyters' }],
      exclude: [],
    },
    matchingEventCount: 2,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-12-01T09:00:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-6',
    name: 'Youth night',
    description: 'Youth reminder',
    state: 'draft',
    headRevision: 2,
    kinds: ['reminder', 'starts'],
    channels: ['sms', 'ussd'],
    scope: { include: [], exclude: [] },
    matchingEventCount: 1,
    inForceCount: 1,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-11-30T09:00:00.000Z',
    archivedAt: null,
  },
  {
    id: 'template-7',
    name: 'Old pattern',
    description: 'Retired text',
    state: 'archived',
    headRevision: 4,
    kinds: ['announce'],
    channels: ['sms', 'ussd'],
    scope: { include: [], exclude: [] },
    matchingEventCount: 0,
    inForceCount: 3,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-11-20T09:00:00.000Z',
    archivedAt: '2026-11-01T09:00:00.000Z',
  },
  {
    id: 'template-8',
    name: 'Retired flow',
    description: 'Never sent',
    state: 'archived',
    headRevision: 1,
    kinds: [],
    channels: [],
    scope: { include: [], exclude: [] },
    matchingEventCount: 0,
    inForceCount: 0,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-11-02T09:00:00.000Z',
    archivedAt: '2026-11-02T09:00:00.000Z',
  },
];

/** The frozen summary the fixture's publish writes (drawing 69's own text). */
const PUBLISH_SUMMARY_SECTIONS: readonly NotificationTemplatePublishSummarySection[] = [
  {
    id: 'applies-to',
    title: 'Applies to',
    lines: ['Weekday Sunday — added'],
  },
  {
    id: 'schedule',
    title: 'Schedule',
    lines: [
      'Reminder, 2 days before each occurrence — added',
      'Reminder messages now owned by the 2-day slot',
    ],
  },
  {
    id: 'messages',
    title: 'Messages',
    lines: ['Reminder, 1 day before each occurrence — message changed through the first Reminder'],
  },
];

const PUBLISH_SUMMARY_TEXT = PUBLISH_SUMMARY_SECTIONS.map(
  (section) => `${section.title}\n${section.lines.map((line) => `- ${line}`).join('\n')}`,
).join('\n\n');

function notificationTemplateRevision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 3,
    state: 'ready',
    scope: {
      include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }],
      exclude: [],
    },
    schedule: [
      { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      { slotId: 'slot_reminder_1', kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
    ],
    content: {
      kinds: {
        announce: {
          sms: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}}.' },
          ussd: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}}.' },
        },
        reminder: {
          // The reminder's own email (drawing 47): the waiter's subject, the rich
          // body with its atoms, and the server's generated plain-text
          // alternative. Added by round `template-editor-revisions-tab` so the
          // Email pane's state is reachable from the row's Email line once the
          // pane's crash is fixed (#353).
          email: {
            subject: 'Reminder: {{eventName}} on {{eventDate}}',
            body: {
              type: 'doc',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: '{{eventName}}' }],
                },
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: '{{eventDate}} · {{startTime}}–{{endTime}} · {{venue}}' },
                  ],
                },
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'You are reminded of {{eventName}} on {{eventDate}} at {{startTime}}, {{venue}}.',
                    },
                  ],
                },
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: '{{churchName}} · manage alerts in USSD' }],
                },
              ],
            },
            bodyText:
              'Sunday Service\n6 Dec 2026 · 09:00–11:00 · Auditorium\n\nYou are reminded of Sunday Service on 6 Dec 2026 at 09:00, Main Hall.\n\nGrace Chapel · manage alerts in USSD',
            bodyTextGenerated: true,
          },
          sms: { bodyText: '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.' },
        },
      },
    },
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    publishedBy: 'officer_ada',
    publishedAt: '2026-12-05T10:20:00.000Z',
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
    ...overrides,
  };
}

function notificationTemplateDetail(
  overrides: Partial<NotificationTemplateDetail> = {},
): NotificationTemplateDetail {
  // The ready head carries the frozen publish pair so the Revisions pane's
  // clamped reason and its hover card are reachable (FR-87, drawing 39f).
  const head = notificationTemplateRevision({
    publishSummary: PUBLISH_SUMMARY_TEXT,
    publishReason: 'Adds the weekly reminder run-up so the invite lands a day early.',
  });
  const second = notificationTemplateRevision({
    revision: 2,
    state: 'superseded',
    publishedAt: '2026-11-26T09:00:00.000Z',
    updatedAt: '2026-11-26T09:00:00.000Z',
  });
  const first = notificationTemplateRevision({
    revision: 1,
    state: 'superseded',
    publishedAt: '2026-11-12T09:00:00.000Z',
    updatedAt: '2026-11-12T09:00:00.000Z',
  });
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    revisionCount: 3,
    headRevision: head,
    readyRevision: head,
    revisions: [head, second, first],
    ...overrides,
  };
}

/** The trigger-content template used by the round-2 trigger captures (80-83). */
function notificationTriggerTemplateDetail(): NotificationTemplateDetail {
  const emailDoc = (textBody: string) => ({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: textBody }] }],
  });
  const head = notificationTemplateRevision({
    revision: 8,
    state: 'draft',
    schedule: [
      { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -2880,
      },
      {
        slotId: 'slot_reminder_2',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
      },
      { slotId: 'slot_starts', kind: 'starts', anchor: 'occurrence_start', offsetMinutes: -30 },
    ],
    content: {
      kinds: {
        announce: {
          email: {
            subject: 'Sunday announcement',
            body: emailDoc('Sunday Service is on Sunday at 09:00.'),
            bodyText: 'Sunday Service is on Sunday at 09:00.',
            bodyTextGenerated: true,
          },
          sms: { bodyText: 'Sunday announcement' },
        },
        reminder: {
          sms: { bodyText: 'Reminder: Sunday at 09:00.' },
          whatsapp: {
            templateName: 'service_reminder_v1',
            parameterMap: { eventName: 1, daysToGo: 2 },
          },
        },
        starts: { sms: { bodyText: 'Service starts in 30 minutes.' } },
        occurrence_opened: {
          email: {
            subject: 'Sunday Service is open',
            body: emailDoc('Sunday Service is open — join us at {{startTime}} in {{venue}}.'),
            bodyText: 'Sunday Service is open — join us at 09:00 in the Auditorium.',
            bodyTextGenerated: false,
          },
          sms: { bodyText: '{{eventName}} has started. Join us at {{venue}}.' },
          whatsapp: {
            templateName: 'service_opened_v1',
            parameterMap: { eventName: 1, eventDate: 2, venue: 3 },
          },
          ussd: { bodyText: 'Sunday Service has started. Join us at the Auditorium.' },
        },
        activity_start: {
          email: {
            subject: '{{subActivityName}} begins now',
            body: emailDoc('{{subActivityName}} begins now, in {{venue}}.'),
            bodyText: 'Bible study begins now, in the Auditorium.',
            bodyTextGenerated: true,
          },
          sms: { bodyText: '{{subActivityName}} starts now at {{venue}}.' },
          whatsapp: {
            templateName: 'study_start_v1',
            parameterMap: { subActivityName: 1, eventName: 2, startTime: 3 },
          },
        },
        media_posted: {
          email: {
            subject: '{{mediaTitle}} is ready',
            body: emailDoc('{{mediaTitle}} is ready · {{mediaUrl}}'),
            bodyText: 'Order of service is ready · bit.ly/9c1e4a7b2d',
            bodyTextGenerated: true,
          },
          sms: { bodyText: '{{mediaTitle}}: {{mediaUrl}}' },
          whatsapp: {
            templateName: 'media_post_v1',
            // mediaUrl is carried so the WhatsApp refusal dialog (mock 82) is reachable.
            parameterMap: { mediaTitle: 1, subActivityName: 2, mediaUrl: 3 },
          },
          ussd: { bodyText: '{{mediaTitle}}: {{mediaUrl}}' },
        },
      },
    },
    publishedBy: null,
    publishedAt: null,
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
  });
  return notificationTemplateDetail({
    id: 'template-triggers',
    name: 'Sunday announcement',
    description: 'The weekly Sunday invite',
    revisionCount: 8,
    headRevision: head,
    readyRevision: null,
    revisions: [head],
  });
}

const TRIGGER_PREVIEW_BLOCKS = [
  {
    kind: 'occurrence_opened' as const,
    channel: 'email' as const,
    subject: 'Sunday Service is open',
    body: 'Sunday Service is open — join us at 09:00 in the Auditorium.',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'occurrence_opened' as const,
    channel: 'sms' as const,
    subject: null,
    body: 'Sunday Service has started. Join us at the Auditorium.',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'occurrence_opened' as const,
    channel: 'whatsapp' as const,
    subject: null,
    body: 'Sunday Service · 6 Dec 2026 · Auditorium',
    screens: [],
    html: null,
    templateName: 'service_opened_v1',
  },
  {
    kind: 'occurrence_opened' as const,
    channel: 'ussd' as const,
    subject: null,
    body: 'Sunday Service has started. Join us at the Auditorium.',
    screens: ['Sunday Service has started. Join us at the Auditorium.'],
    html: null,
    templateName: null,
  },
  {
    kind: 'activity_start' as const,
    channel: 'email' as const,
    subject: 'Bible study begins now',
    body: 'Bible study begins now, in the Auditorium.',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'activity_start' as const,
    channel: 'sms' as const,
    subject: null,
    body: 'Bible study starts now at the Auditorium.',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'activity_start' as const,
    channel: 'whatsapp' as const,
    subject: null,
    body: 'Bible study · Sunday Service · 09:00',
    screens: [],
    html: null,
    templateName: 'study_start_v1',
  },
  {
    kind: 'activity_start' as const,
    channel: 'ussd' as const,
    subject: null,
    body: 'Bible study starts now at the Auditorium.',
    screens: ['Bible study starts now at the Auditorium.'],
    html: null,
    templateName: null,
  },
  {
    kind: 'media_posted' as const,
    channel: 'email' as const,
    subject: 'Order of service is ready',
    body: 'Order of service is ready · bit.ly/9c1e4a7b2d',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'media_posted' as const,
    channel: 'sms' as const,
    subject: null,
    body: 'Order of service: bit.ly/9c1e4a7b2d',
    screens: [],
    html: null,
    templateName: null,
  },
  {
    kind: 'media_posted' as const,
    channel: 'whatsapp' as const,
    subject: null,
    body: 'Order of service · Bible study',
    screens: [],
    html: null,
    templateName: 'media_post_v1',
  },
  {
    kind: 'media_posted' as const,
    channel: 'ussd' as const,
    subject: null,
    body: 'Order of service: bit.ly/9c1e4a7b2d',
    screens: ['Order of service: bit.ly/9c1e4a7b2d'],
    html: null,
    templateName: null,
  },
];

/** The `If-Match` token the fixture's detail read advertises. */
const NOTIFICATION_TEMPLATE_ETAG = '"e2e-template-3"';

/**
 * The composer captures' own subjects: the plan page's frozen counts read names
 * them as a sample, and the preview's numbers are this fixture's own for every
 * sample it serves.
 */
const COMPOSE_SAMPLE_IDS: readonly string[] = ['event-compose', 'event-compose-empty'];

const NOTIFICATION_TEMPLATE_EVENTS = {
  items: [
    {
      id: 'event-1',
      eventNo: 'EVT-2026-001',
      name: 'Sunday Service',
      status: 'active' as const,
      nextOccurrence: '2026-01-04',
    },
    {
      id: 'event-2',
      eventNo: 'EVT-2026-002',
      name: 'Leaders retreat',
      status: 'draft' as const,
      nextOccurrence: '2026-01-10',
    },
  ],
  total: 2,
};

/**
 * The rail's in-force read (drawings 39/39f): four plans, three frozen at the
 * ready r3 and one still at r2, so the rail's header note (`3 at r3`), the plan
 * line's `4 plans frozen: 3 at r3, 1 still at r2` and the Revisions card's
 * `frozen by 4 plans` are all reachable from one read. Only `template-1`
 * carries any: every other template answers the empty shape, which is the
 * rail's own "In force on no event" state.
 */
const NOTIFICATION_TEMPLATE_IN_FORCE = {
  items: [
    {
      eventId: 'event-1',
      eventName: 'Sunday Service',
      eventStatus: 'active' as const,
      revision: 3,
      inForceSince: '2026-11-18T09:00:00.000Z',
    },
    {
      eventId: 'event-2',
      eventName: 'Youth Night',
      eventStatus: 'active' as const,
      revision: 3,
      inForceSince: '2026-11-21T09:00:00.000Z',
    },
    {
      eventId: 'event-advent',
      eventName: 'Advent Retreat',
      eventStatus: 'active' as const,
      revision: 3,
      inForceSince: '2026-11-24T09:00:00.000Z',
    },
    {
      eventId: 'event-communion',
      eventName: 'Communion Week 2026',
      eventStatus: 'active' as const,
      revision: 2,
      inForceSince: '2026-11-03T09:00:00.000Z',
    },
  ],
  total: 4,
  olderRevisionCount: 1,
};

/**
 * The live mutes and blocks the Mutes & blocks pages read (N-12, FR-44). The
 * set is the signed drawing's own thirteen members: twelve carry a mute and
 * five carry a channel block, so the chips read `All 13`, `Mutes 12` and
 * `Blocks 5` - Mutes and Blocks add up past All, as the page says.
 */
interface PreferenceRow {
  readonly id: string;
  readonly kind: 'event_mute' | 'period_mute' | 'channel_block';
  readonly memberNo: string;
  readonly displayName: string;
  readonly gender: 'male' | 'female' | 'other' | 'undisclosed';
  readonly age: number | null;
  readonly scopeId: string | null;
  readonly scope: string | null;
  readonly channel: 'email' | 'sms' | 'whatsapp' | null;
  readonly kinds: readonly ('announce' | 'reminder' | 'starts' | 'last')[] | null;
  readonly expiresAt: string;
  readonly source: 'ussd' | 'admin';
}

interface PreferenceMember {
  readonly memberNo: string;
  readonly displayName: string;
  readonly gender: 'male' | 'female';
  readonly age: number;
}

const PREFERENCE_MEMBERS: readonly PreferenceMember[] = [
  { memberNo: 'M-0431', displayName: 'Adaeze Okonkwo', gender: 'female', age: 34 },
  { memberNo: 'M-1103', displayName: 'Ama Serwaa', gender: 'female', age: 31 },
  { memberNo: 'M-0614', displayName: 'Bola Adebayo', gender: 'female', age: 29 },
  { memberNo: 'M-0522', displayName: 'Chidinma Eze', gender: 'female', age: 36 },
  { memberNo: 'M-0905', displayName: 'Chukwuemeka Obi', gender: 'male', age: 33 },
  { memberNo: 'M-0577', displayName: 'Emeka Balogun', gender: 'male', age: 41 },
  { memberNo: 'M-0688', displayName: 'Fatima Bello', gender: 'female', age: 52 },
  { memberNo: 'M-0677', displayName: 'Grace Mensah', gender: 'female', age: 27 },
  { memberNo: 'M-0602', displayName: 'Halima Yusuf', gender: 'female', age: 41 },
  { memberNo: 'M-0651', displayName: 'Ibrahim Sule', gender: 'male', age: 38 },
  { memberNo: 'M-0455', displayName: 'Joy Mensah', gender: 'female', age: 44 },
  { memberNo: 'M-1022', displayName: 'Kofi Asante', gender: 'male', age: 29 },
  { memberNo: 'M-0477', displayName: 'Naomi Tetteh', gender: 'female', age: 36 },
];

const PREFERENCE_SEED: readonly {
  readonly memberNo: string;
  readonly scope: string | null;
  readonly scopeId: string | null;
  readonly channel: 'email' | 'sms' | 'whatsapp' | null;
  readonly kind: PreferenceRow['kind'];
  readonly expiresAt: string;
}[] = [
  {
    memberNo: 'M-0431',
    scope: 'Communion Week',
    scopeId: 'communion-week',
    channel: null,
    kind: 'period_mute',
    expiresAt: '2026-12-12T00:00:00.000Z',
  },
  {
    memberNo: 'M-0431',
    scope: 'Sunday Service',
    scopeId: 'event-1',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-19T00:00:00.000Z',
  },
  {
    memberNo: 'M-0431',
    scope: null,
    scopeId: null,
    channel: 'whatsapp',
    kind: 'channel_block',
    expiresAt: '2027-01-18T00:00:00.000Z',
  },
  {
    memberNo: 'M-1103',
    scope: "Men's Fellowship",
    scopeId: 'gospel-week',
    channel: null,
    kind: 'period_mute',
    expiresAt: '2026-12-09T00:00:00.000Z',
  },
  {
    memberNo: 'M-0614',
    scope: 'Youth Night',
    scopeId: 'event-youth',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-11T00:00:00.000Z',
  },
  {
    memberNo: 'M-0522',
    scope: 'Harvest Thanksgiving',
    scopeId: 'event-harvest',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-16T00:00:00.000Z',
  },
  {
    memberNo: 'M-0905',
    scope: null,
    scopeId: null,
    channel: 'sms',
    kind: 'channel_block',
    expiresAt: '2027-04-03T00:00:00.000Z',
  },
  {
    memberNo: 'M-0577',
    scope: 'Carols by Candlelight',
    scopeId: 'event-carols',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-20T00:00:00.000Z',
  },
  {
    memberNo: 'M-0577',
    scope: null,
    scopeId: null,
    channel: 'sms',
    kind: 'channel_block',
    expiresAt: '2026-12-20T00:00:00.000Z',
  },
  {
    memberNo: 'M-0688',
    scope: 'Advent Retreat',
    scopeId: 'event-advent',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-12T00:00:00.000Z',
  },
  {
    memberNo: 'M-0677',
    scope: 'Sunday Service',
    scopeId: 'event-1',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-12T00:00:00.000Z',
  },
  {
    memberNo: 'M-0602',
    scope: 'Carols by Candlelight',
    scopeId: 'event-carols',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-28T00:00:00.000Z',
  },
  {
    memberNo: 'M-0651',
    scope: 'Communion Week',
    scopeId: 'communion-week',
    channel: null,
    kind: 'period_mute',
    expiresAt: '2026-12-22T00:00:00.000Z',
  },
  {
    memberNo: 'M-0455',
    scope: 'Midweek Service',
    scopeId: 'event-midweek',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2026-12-29T00:00:00.000Z',
  },
  {
    memberNo: 'M-0455',
    scope: null,
    scopeId: null,
    channel: 'email',
    kind: 'channel_block',
    expiresAt: '2027-01-29T00:00:00.000Z',
  },
  {
    memberNo: 'M-1022',
    scope: 'Choir Practice',
    scopeId: 'event-choir',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2027-01-05T00:00:00.000Z',
  },
  {
    memberNo: 'M-1022',
    scope: null,
    scopeId: null,
    channel: 'whatsapp',
    kind: 'channel_block',
    expiresAt: '2027-01-05T00:00:00.000Z',
  },
  {
    memberNo: 'M-0477',
    scope: 'Thanksgiving Service',
    scopeId: 'event-thanks',
    channel: null,
    kind: 'event_mute',
    expiresAt: '2027-01-12T00:00:00.000Z',
  },
];

/** The rows a created preference adds to the live list. */
const createdPreferences: PreferenceRow[] = [];
/** The rows a lift revoked; a second lift of one of them is the `409`. */
const revokedPreferences: PreferenceRow[] = [];
const liftedPreferences = new Set<string>();
let preferenceSeq = 1;

/** The member's own name and identity, for a row a create makes. */
function memberNameFor(memberNo: string): string {
  const member = MEMBERS.find((candidate) => candidate.memberNo === memberNo);
  if (member) return `${member.firstName} ${member.lastName}`;
  return (
    PREFERENCE_MEMBERS.find((candidate) => candidate.memberNo === memberNo)?.displayName ?? memberNo
  );
}

/** The member's own gender and age, for a row a create makes. */
function memberIdentityFor(memberNo: string): {
  gender: PreferenceRow['gender'];
  age: number | null;
} {
  const member = MEMBERS.find((candidate) => candidate.memberNo === memberNo);
  if (member) return { gender: member.gender, age: member.age };
  const seeded = PREFERENCE_MEMBERS.find((candidate) => candidate.memberNo === memberNo);
  return { gender: seeded?.gender ?? 'undisclosed', age: seeded?.age ?? null };
}

/** The live list: the seeded rows, minus the revoked ones, plus the created. */
function preferenceRows(): PreferenceRow[] {
  const revoked = new Set(revokedPreferences.map((row) => row.id));
  return [
    ...PREFERENCE_SEED.map((seed, index) => {
      const member = PREFERENCE_MEMBERS.find((candidate) => candidate.memberNo === seed.memberNo)!;
      return {
        id: `pref-${index + 1}`,
        kind: seed.kind,
        memberNo: member.memberNo,
        displayName: member.displayName,
        gender: member.gender,
        age: member.age,
        scopeId: seed.scopeId,
        scope: seed.scope,
        channel: seed.channel,
        kinds: null,
        expiresAt: seed.expiresAt,
        source: 'ussd',
      } satisfies PreferenceRow;
    }),
    ...createdPreferences,
  ].filter((row) => !revoked.has(row.id));
}

/**
 * The poster the preview's email and the WhatsApp header draw. A `data:` URI is
 * what the fixture can carry without a network: the real read substitutes the
 * absolute gateway poster URL, which the CSP allows through the same `img-src`
 * entry (NFR-3, FR-78).
 */
const PREVIEW_POSTER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img" aria-label="Sunday Service poster">' +
    '<rect width="400" height="500" fill="#123a5c" />' +
    '<rect x="30" y="30" width="340" height="440" fill="none" stroke="#6ba7dd" stroke-width="1.5" />' +
    '<text x="48" y="88" font-family="Segoe UI, Arial, sans-serif" font-size="14" letter-spacing="4" fill="#9dc9f5">GRACE CHAPEL</text>' +
    '<text x="48" y="176" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="600" fill="#ffffff">Sunday</text>' +
    '<text x="48" y="224" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="600" fill="#ffffff">Service</text>' +
    '<rect x="48" y="252" width="72" height="3" fill="#5aa6ea" />' +
    '<text x="48" y="316" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="600" fill="#ffffff">6 Dec 2026</text>' +
    '<text x="48" y="352" font-family="Segoe UI, Arial, sans-serif" font-size="19" fill="#cfe4f7">09:00-11:00 · Auditorium</text>' +
    '<text x="48" y="424" font-family="Segoe UI, Arial, sans-serif" font-size="14" fill="#9dc9f5">Everyone is welcome</text>' +
    '</svg>',
)}`;

/** The email as it sends: the server's own document, drawn in the sandboxed frame. */
function previewEmailHtml(body: string): string {
  return [
    '<html><body style="margin:0;background:#ffffff;font-family:Segoe UI,Arial,sans-serif;color:#1f2933">',
    '<div style="max-width:560px;padding:16px">',
    '<h1 style="margin:0 0 4px;font-size:20px">Sunday Service</h1>',
    '<p style="margin:0 0 12px;color:#52606d">Sun 6 Dec 2026 · 09:00-11:00 · Auditorium</p>',
    `<img src="${PREVIEW_POSTER}" alt="The plan's poster" width="200" style="border-radius:8px" />`,
    `<p style="margin:12px 0">${body}</p>`,
    '<p style="margin:0;color:#52606d;font-size:12px">Grace Chapel · manage alerts in USSD</p>',
    '</div></body></html>',
  ].join('');
}

/**
 * The template preview as the API answers it (FR-78, AC-85): one block per slot
 * per content channel, each carrying its `html` on Email and null elsewhere. The
 * handler narrows it by the request's own query, so a spec can prove the sample
 * and the revision travelled: the bodies name the sample event, and `revision`
 * rides the payload.
 */
function notificationTemplatePreview(options: {
  readonly sampleEventId?: string;
  readonly revision: number;
}): NotificationTemplatePreview {
  // The read defaults the sample to the first match and *returns* it, which is
  // how the surfaces know which event they are drawing.
  const sampleId = options.sampleEventId ?? NOTIFICATION_TEMPLATE_EVENTS.items[0]?.id;
  const sample = NOTIFICATION_TEMPLATE_EVENTS.items.find((event) => event.id === sampleId);
  const eventName = sample?.name ?? 'Sunday Service';
  const sms = `Sample recipient, ${eventName} is on 2026-01-04.`;
  const reminderSms = `Sample recipient, a reminder: ${eventName} starts 09:00.`;

  return {
    revision: options.revision,
    sampleEventId: sample?.id ?? null,
    sampleEventTimezone: 'Africa/Lagos',
    slots: [
      { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
      { slotId: 'slot_reminder_1', resolvedAt: '2026-01-04T09:00:00.000Z', occurrenceCount: 1 },
    ],
    blocks: [
      {
        slotId: 'slot_announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        channel: 'email',
        subject: `Sunday Service on 6 Dec 2026`,
        body: `You are invited to ${eventName} on Sun 6 Dec 2026 at 09:00, Auditorium.`,
        screens: [],
        headerMediaUrl: null,
        html: previewEmailHtml(
          `You are invited to ${eventName} on Sun 6 Dec 2026 at 09:00, Auditorium.`,
        ),
        templateName: null,
      },
      {
        slotId: 'slot_announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        channel: 'sms',
        subject: null,
        body: sms,
        screens: [],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
      {
        slotId: 'slot_announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        channel: 'ussd',
        subject: null,
        body: sms,
        screens: [sms],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
      {
        slotId: 'slot_announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        channel: 'whatsapp',
        subject: null,
        body: `${eventName} · 4 Jan 2026 · Auditorium`,
        screens: [],
        headerMediaUrl: PREVIEW_POSTER,
        html: null,
        templateName: 'service_announce_v1',
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'event_start',
        offsetMinutes: -1440,
        channel: 'email',
        subject: `Reminder: ${eventName} on 6 Dec 2026`,
        body: `You are reminded of ${eventName} on Sun 6 Dec 2026 at 09:00.`,
        screens: [],
        headerMediaUrl: null,
        html: previewEmailHtml(`You are reminded of ${eventName} on Sun 6 Dec 2026 at 09:00.`),
        templateName: null,
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'event_start',
        offsetMinutes: -1440,
        channel: 'sms',
        subject: null,
        body: reminderSms,
        screens: [],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'event_start',
        offsetMinutes: -1440,
        channel: 'ussd',
        subject: null,
        body: reminderSms,
        screens: [reminderSms],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
    ],
    counts: { audience: 120, email: 64, whatsapp: 88, sms: 120, ussd: 118 },
    smsSegmentRange: { min: 1, max: 2 },
  };
}

/**
 * The church defaults the editor's wizard reads (FR-62, FR-70), in the API's
 * own read shape: the four standard preset slots (`DEFAULT_SLOT_TEMPLATE`,
 * `src/repos/notification-plans.ts`) and the two approved WhatsApp template
 * names the signed drawings show, so the wizard's WhatsApp pane offers a real
 * allowlist.
 */
const NOTIFICATION_DEFAULTS = {
  slots: [
    { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
    { kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
    { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -1440 },
  ],
  churchName: 'Grace Chapel',
  emailSignature: '',
  emailReplyTo: null,
  smsConfirmThreshold: 250,
  smsMaxSegments: 3,
  whatsappTemplates: { announce: 'service_announce_v1', reminder: 'service_reminder_v1' },
  sendMode: 'window',
  sendFrom: '08:00',
  sendTo: '20:00',
  sendHour: '14:00',
  churchTimezone: 'Africa/Lagos',
  digestHour: '09:00',
  failureDigestTo: null,
  failureDigestEnabled: true,
  trigger: { kind: 'continuous' },
  updatedAt: null,
  updatedBy: null,
} as const;

// ---------------------------------------------------------------------------
// Deliveries and the member notification drawer (FR-49, FR-51)
// ---------------------------------------------------------------------------

/**
 * One delivery row as the grid and the drawer read it. The fixture's M-1001 is
 * Kwame Asante - the register's own pairing - not the signed `27` drawing's
 * borrowed name; the drawer, the panel and the member record therefore tell one
 * story.
 */
interface DeliveryFixtureRow {
  readonly id: string;
  readonly instanceId: string;
  readonly memberId: string;
  readonly memberNo: string;
  readonly displayName: string;
  readonly eventId: string;
  readonly eventName: string;
  readonly kind: 'announce' | 'reminder' | 'starts' | 'last' | 'change';
  readonly channel: 'email' | 'sms' | 'whatsapp';
  readonly routedVia: 'own' | 'guardian';
  readonly contactId: string | null;
  readonly destinationMasked: string;
  readonly status: 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
  readonly skipReason:
    | 'channel_blocked'
    | 'event_muted'
    | 'period_muted'
    | 'cadence_filtered'
    | 'no_template'
    | 'no_contact'
    | 'event_suppressed'
    | 'occurrence_cancelled'
    | null;
  readonly attempts: number;
  readonly lastErrorCode:
    'channel_unconfigured' | 'transport_unavailable' | 'provider_rejected' | null;
  readonly sentAt: string | null;
  readonly createdAt: string;
  readonly readAt: string | null;
}

const GRID_DELIVERIES: readonly DeliveryFixtureRow[] = [
  {
    id: 'del-1',
    instanceId: 'inst-1',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-1001-email',
    destinationMasked: 'k•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-26T14:02:00.000Z',
    createdAt: '2026-11-26T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-2',
    instanceId: 'inst-2',
    memberId: 'member-1008',
    memberNo: 'M-1008',
    displayName: 'Kofi Appiah',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'starts',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-1008-phone',
    destinationMasked: '+234•••••0142',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-26T14:02:00.000Z',
    createdAt: '2026-11-26T14:00:00.000Z',
    readAt: '2026-11-26T14:05:00.000Z',
  },
  {
    id: 'del-3',
    instanceId: 'inst-3',
    memberId: 'member-1006',
    memberNo: 'M-1006',
    displayName: 'Yaw Darko',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'last',
    channel: 'whatsapp',
    routedVia: 'own',
    contactId: 'contact-1006-phone',
    destinationMasked: '+234•••••0203',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-26T14:01:00.000Z',
    createdAt: '2026-11-26T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-4',
    instanceId: 'inst-4',
    memberId: 'member-0431',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-0431-phone',
    destinationMasked: '+234•••••0188',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-5',
    instanceId: 'inst-5',
    memberId: 'member-0577',
    memberNo: 'M-0577',
    displayName: 'Emeka Balogun',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-0577-email',
    destinationMasked: 'b•••@example.org',
    status: 'failed',
    skipReason: null,
    attempts: 1,
    lastErrorCode: 'provider_rejected',
    sentAt: null,
    createdAt: '2026-11-25T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-6',
    instanceId: 'inst-6',
    memberId: 'member-0602',
    memberNo: 'M-0602',
    displayName: 'Halima Yusuf',
    eventId: 'event-youth',
    eventName: 'Youth Night',
    kind: 'announce',
    channel: 'whatsapp',
    routedVia: 'own',
    contactId: 'contact-0602-phone',
    destinationMasked: '+234•••••0311',
    status: 'pending',
    skipReason: null,
    attempts: 0,
    lastErrorCode: null,
    sentAt: null,
    createdAt: '2026-11-26T13:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-7',
    instanceId: 'inst-7',
    memberId: 'member-0718',
    memberNo: 'M-0718',
    displayName: 'Ngozi Adeyemi',
    eventId: 'event-youth',
    eventName: 'Youth Night',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-0718-phone',
    destinationMasked: '+234•••••0417',
    status: 'skipped',
    skipReason: 'event_muted',
    attempts: 0,
    lastErrorCode: null,
    sentAt: null,
    createdAt: '2026-11-26T12:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-8',
    instanceId: 'inst-8',
    memberId: 'member-0803',
    memberNo: 'M-0803',
    displayName: 'Tunde Fashola',
    eventId: 'event-men',
    eventName: 'Men’s Fellowship',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-0803-email',
    destinationMasked: 'c•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-24T14:03:00.000Z',
    createdAt: '2026-11-24T14:00:00.000Z',
    readAt: '2026-11-24T15:00:00.000Z',
  },
];

/** M-1001's whole history: two drawn groups, plus the pending rows the panel lists. */
const MEMBER_DELIVERY_FIXTURES: readonly DeliveryFixtureRow[] = [
  ...GRID_DELIVERIES.filter((row) => row.memberNo === 'M-1001'),
  {
    id: 'del-1001-2',
    instanceId: 'inst-1001-2',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-1001-phone',
    destinationMasked: '+234•••••0101',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-24T09:01:00.000Z',
    createdAt: '2026-11-24T09:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-1001-3',
    instanceId: 'inst-1001-3',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'reminder',
    channel: 'whatsapp',
    routedVia: 'own',
    contactId: 'contact-1001-phone',
    destinationMasked: '+234•••••0101',
    status: 'skipped',
    skipReason: 'channel_blocked',
    attempts: 0,
    lastErrorCode: null,
    sentAt: null,
    createdAt: '2026-11-26T09:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-1001-4',
    instanceId: 'inst-1001-4',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'email',
    routedVia: 'own',
    contactId: 'contact-1001-email',
    destinationMasked: 'k•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-25T14:01:00.000Z',
    createdAt: '2026-11-25T14:00:00.000Z',
    readAt: '2026-11-25T16:00:00.000Z',
  },
  {
    id: 'del-1001-5',
    instanceId: 'inst-1001-5',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-1001-phone',
    destinationMasked: '+234•••••0101',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-25T14:30:00.000Z',
    readAt: null,
  },
  {
    id: 'del-1001-6',
    instanceId: 'inst-1001-6',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-youth',
    eventName: 'Youth Night',
    kind: 'announce',
    channel: 'whatsapp',
    routedVia: 'own',
    contactId: 'contact-1001-phone',
    destinationMasked: '+234•••••0101',
    status: 'pending',
    skipReason: null,
    attempts: 0,
    lastErrorCode: null,
    sentAt: null,
    createdAt: '2026-11-20T09:00:00.000Z',
    readAt: null,
  },
  {
    id: 'del-1001-7',
    instanceId: 'inst-1001-7',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-communion',
    eventName: 'Communion Week',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: 'contact-1001-phone',
    destinationMasked: '+234•••••0101',
    status: 'pending',
    skipReason: null,
    attempts: 0,
    lastErrorCode: null,
    sentAt: null,
    createdAt: '2026-11-19T09:00:00.000Z',
    readAt: null,
  },
];

interface InboxFixtureMessage {
  readonly id: string;
  readonly kind: 'event' | 'system' | 'reminder';
  readonly title: string;
  readonly bodyText: string;
  readonly eventId: string | null;
  readonly eventName: string | null;
  readonly instanceId: string | null;
  readonly reminderId: string | null;
  readonly slotKind: 'announce' | 'reminder' | 'starts' | 'last' | 'change' | null;
  readonly sentAt: string | null;
  readonly createdAt: string;
  readonly readAt: string | null;
}

const MEMBER_INBOX_FIXTURES: Readonly<Record<string, readonly InboxFixtureMessage[]>> = {
  'M-1001': [
    {
      id: 'msg-1',
      kind: 'event',
      title: 'Sunday Service · reminder',
      bodyText: 'This Sunday we meet at 09:00 in the Main Hall. Doors open at 08:30.',
      eventId: 'event-1',
      eventName: 'Sunday Service',
      instanceId: 'inst-1001-2',
      reminderId: null,
      slotKind: 'reminder',
      sentAt: '2026-11-26T09:00:00.000Z',
      createdAt: '2026-11-26T09:00:00.000Z',
      readAt: null,
    },
    {
      id: 'msg-2',
      kind: 'event',
      title: 'Carols by Candlelight · reminder',
      bodyText:
        'Join us for Carols by Candlelight on Sunday 21 December at 6:00 pm in the Main Hall. A flier is in your email.',
      eventId: 'event-carols',
      eventName: 'Carols by Candlelight',
      instanceId: 'inst-1001-4',
      reminderId: null,
      slotKind: 'reminder',
      sentAt: '2026-11-25T14:00:00.000Z',
      createdAt: '2026-11-25T14:00:00.000Z',
      readAt: null,
    },
    {
      id: 'msg-3',
      kind: 'event',
      title: 'Communion Week · announce',
      bodyText:
        'Communion Week begins on Sunday 23 November. The week’s services are listed in your inbox.',
      eventId: 'event-communion',
      eventName: 'Communion Week',
      instanceId: 'inst-1001-7',
      reminderId: null,
      slotKind: 'announce',
      sentAt: '2026-11-19T09:00:00.000Z',
      createdAt: '2026-11-19T09:00:00.000Z',
      readAt: '2026-11-19T10:00:00.000Z',
    },
  ],
};

/** M-1001's live rows: two mutes, one block, the panel's via indicators. */
const MEMBER_NOTIFICATION_SETTINGS_FIXTURES: Readonly<Record<string, unknown>> = {
  'M-1001': {
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    cadence: 'all',
    updatedAt: null,
    mutes: [
      {
        id: 'mute-1001-1',
        kind: 'event_mute',
        memberNo: 'M-1001',
        displayName: 'Kwame Asante',
        gender: 'male',
        age: 41,
        scopeId: 'event-1',
        scope: 'Sunday Service',
        channel: null,
        kinds: ['announce'],
        expiresAt: '2026-12-19T00:00:00.000Z',
        source: 'admin',
        authorisedVia: 'in_person',
      },
      {
        id: 'mute-1001-2',
        kind: 'period_mute',
        memberNo: 'M-1001',
        displayName: 'Kwame Asante',
        gender: 'male',
        age: 41,
        scopeId: 'communion-week',
        scope: 'Communion Week',
        channel: null,
        kinds: null,
        expiresAt: '2026-12-12T00:00:00.000Z',
        source: 'admin',
        authorisedVia: null,
      },
    ],
    blocks: [
      {
        id: 'block-1001-1',
        kind: 'channel_block',
        memberNo: 'M-1001',
        displayName: 'Kwame Asante',
        gender: 'male',
        age: 41,
        scopeId: null,
        scope: null,
        channel: 'whatsapp',
        kinds: null,
        expiresAt: '2027-01-18T00:00:00.000Z',
        source: 'admin',
        authorisedVia: 'phone',
      },
    ],
  },
  'M-1002': {
    memberNo: 'M-1002',
    displayName: 'Ama Mensah',
    cadence: 'all',
    updatedAt: null,
    mutes: [],
    blocks: [],
  },
};

/** The Failed filter's drawn view: 12 retryable and 4 terminal (drawing 36). */
const FAILED_DELIVERY_FIXTURES: readonly DeliveryFixtureRow[] = [
  ...Array.from({ length: 12 }, (_unused, index) => ({
    id: `failed-${index + 1}`,
    instanceId: `failed-inst-${index + 1}`,
    memberId: `member-failed-${index + 1}`,
    memberNo: `M-${1100 + index}`,
    displayName: [
      'Ama Serwaa',
      'Bola Adebayo',
      'Chidinma Eze',
      'Chukwuemeka Obi',
      'Fatima Bello',
      'Grace Mensah',
      'Ibrahim Sule',
      'Joy Mensah',
      'Kofi Asante',
      'Naomi Tetteh',
      'Kwame Asante',
      'Adaeze Okonkwo',
    ][index]!,
    eventId: index < 6 ? 'event-1' : index < 9 ? 'event-carols' : 'event-youth',
    eventName: index < 6 ? 'Sunday Service' : index < 9 ? 'Carols by Candlelight' : 'Youth Night',
    kind: index % 2 === 0 ? ('reminder' as const) : ('announce' as const),
    channel:
      index % 3 === 0
        ? ('sms' as const)
        : index % 3 === 1
          ? ('email' as const)
          : ('whatsapp' as const),
    routedVia: 'own' as const,
    contactId: `contact-failed-${index + 1}`,
    destinationMasked:
      index % 3 === 1 ? `f${index}•••@example.org` : `+234•••••0${String(100 + index)}`,
    status: 'failed' as const,
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable' as const,
    sentAt: null,
    createdAt: `2026-11-26T${String(10 + (index % 4)).padStart(2, '0')}:00:00.000Z`,
    readAt: null,
  })),
  ...Array.from({ length: 4 }, (_unused, index) => ({
    id: `terminal-${index + 1}`,
    instanceId: `terminal-inst-${index + 1}`,
    memberId: `member-terminal-${index + 1}`,
    memberNo: `M-${1200 + index}`,
    displayName: ['Emeka Balogun', 'Halima Yusuf', 'Tunde Fashola', 'Ngozi Adeyemi'][index]!,
    eventId: 'event-carols',
    eventName: 'Carols by Candlelight',
    kind: 'announce' as const,
    channel: index % 2 === 0 ? ('email' as const) : ('sms' as const),
    routedVia: 'own' as const,
    contactId: `contact-terminal-${index + 1}`,
    destinationMasked: index % 2 === 0 ? `t${index}•••@example.org` : `+234•••••1${100 + index}`,
    status: 'failed' as const,
    skipReason: null,
    attempts: 1,
    lastErrorCode: index < 3 ? ('provider_rejected' as const) : ('channel_unconfigured' as const),
    sentAt: null,
    createdAt: `2026-11-25T1${index}:00:00.000Z`,
    readAt: null,
  })),
];

function deliveryRowPayload(row: DeliveryFixtureRow): Record<string, unknown> {
  return { ...row };
}

function normalizedDeliveryFilters(search: URLSearchParams): {
  channel?: string;
  status?: string;
  q?: string;
} {
  return {
    channel: search.get('channel') ?? undefined,
    status: search.get('status') ?? undefined,
    q: search.get('q') ?? undefined,
  };
}

function matchingDeliveryRows(
  rows: readonly DeliveryFixtureRow[],
  search: URLSearchParams,
): DeliveryFixtureRow[] {
  const filter = normalizedDeliveryFilters(search);
  return rows.filter((row) => {
    if (filter.channel && row.channel !== filter.channel) return false;
    if (filter.status === 'queued' && row.status !== 'pending' && row.status !== 'sending') {
      return false;
    }
    if (
      filter.status === 'retryable' &&
      !(row.status === 'failed' && row.lastErrorCode === 'transport_unavailable')
    ) {
      return false;
    }
    if (
      filter.status &&
      filter.status !== 'queued' &&
      filter.status !== 'retryable' &&
      row.status !== filter.status
    ) {
      return false;
    }
    if (filter.q) {
      const needle = filter.q.toLowerCase();
      if (
        !row.eventName.toLowerCase().includes(needle) &&
        !row.memberNo.toLowerCase().includes(needle)
      ) {
        return false;
      }
    }
    return true;
  });
}

const NOTIFICATION_SUMMARY_FIXTURE = {
  from: '2026-11-20',
  to: '2026-11-26',
  overall: { sent: 1904, skipped: 175, failed: 16, queued: 39 },
  retryableFailed: 12,
  channels: [
    { channel: 'email', sent: 412, skipped: 38, failed: 3, queued: 6 },
    { channel: 'whatsapp', sent: 288, skipped: 41, failed: 2, queued: 9 },
    { channel: 'sms', sent: 1204, skipped: 96, failed: 11, queued: 24 },
  ],
};

// ---------------------------------------------------------------------------
// The plan page's follow-on tabs: the plan-scoped delivery log, the notice
// history, the design reach and the public poster bytes (U4a)
// ---------------------------------------------------------------------------

/**
 * The plan's own delivery log (AC-92, state 66): one branch per instance the
 * fixture's plan serves - the announce at the revise instant, then the 29 Nov
 * reminder and starts - so the capture proves the tree's grouping, the failure
 * counts and the retryable set. The rows are the drawing's own story (five
 * retryable SMS failures, one terminal email failure, two sent rows); the
 * register's M-1001 is Kwame Asante, where the drawing borrows Ana Mensah.
 */
const PLAN_DELIVERY_ROWS: readonly NotificationDeliveryRow[] = [
  {
    id: 'plan-delivery-1',
    instanceId: 'instance-1',
    memberId: 'member-0577',
    memberNo: 'M-0577',
    displayName: 'Emeka Balogun',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: null,
    destinationMasked: 'e•••@example.org',
    status: 'failed',
    skipReason: null,
    attempts: 1,
    lastErrorCode: 'provider_rejected',
    sentAt: null,
    createdAt: '2026-11-18T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-2',
    instanceId: 'instance-1',
    memberId: 'member-0431',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0188',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-18T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-3',
    instanceId: 'instance-1',
    memberId: 'member-0603',
    memberNo: 'M-0603',
    displayName: 'Tunde Fashola',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0330',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-18T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-4',
    instanceId: 'instance-1',
    memberId: 'member-0602',
    memberNo: 'M-0602',
    displayName: 'Halima Yusuf',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0311',
    status: 'failed',
    skipReason: null,
    attempts: 4,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-18T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-5',
    instanceId: 'instance-1',
    memberId: 'member-1001',
    memberNo: 'M-1001',
    displayName: 'Kwame Asante',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'announce',
    channel: 'email',
    routedVia: 'own',
    contactId: null,
    destinationMasked: 'k•••@example.org',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-18T14:01:00.000Z',
    createdAt: '2026-11-18T14:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-6',
    instanceId: 'instance-2',
    memberId: 'member-0718',
    memberNo: 'M-0718',
    displayName: 'Ngozi Adeyemi',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'reminder',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0417',
    status: 'failed',
    skipReason: null,
    attempts: 3,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-28T09:00:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-7',
    instanceId: 'instance-3',
    memberId: 'member-1006',
    memberNo: 'M-1006',
    displayName: 'Yaw Darko',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'starts',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0203',
    status: 'failed',
    skipReason: null,
    attempts: 2,
    lastErrorCode: 'transport_unavailable',
    sentAt: null,
    createdAt: '2026-11-29T08:30:00.000Z',
    readAt: null,
  },
  {
    id: 'plan-delivery-8',
    instanceId: 'instance-3',
    memberId: 'member-1008',
    memberNo: 'M-1008',
    displayName: 'Kofi Appiah',
    eventId: 'event-1',
    eventName: 'Sunday Service',
    kind: 'starts',
    channel: 'sms',
    routedVia: 'own',
    contactId: null,
    destinationMasked: '+234••••••0142',
    status: 'sent',
    skipReason: null,
    attempts: 1,
    lastErrorCode: null,
    sentAt: '2026-11-29T08:31:00.000Z',
    createdAt: '2026-11-29T08:30:00.000Z',
    readAt: null,
  },
];

/**
 * The plan's change-notice history (AC-92, state 65): two sent notices, newest
 * first, with the derived timing and the per-channel reached counts the read
 * serves. The drawing's dates, titles, reasons and author are kept; the counts
 * are the drawing's own.
 */
const PLAN_CHANGE_NOTICES_FIXTURE = {
  notices: [
    {
      id: 'notice-2',
      occurrenceDate: '2026-12-20',
      title: 'Service moves to 15:00 for this date',
      timing: 'now',
      status: 'sent',
      counts: { inbox: 128, email: 97, whatsapp: 54, sms: 0 },
      recipients: 128,
      reason: 'Public holiday',
      author: 'A. Mensah',
      sentAt: '2026-12-02T15:40:00.000Z',
    },
    {
      id: 'notice-1',
      occurrenceDate: '2026-11-29',
      title: 'Doors open at 08:45, not 09:00',
      timing: 'with_plan',
      status: 'sent',
      counts: { inbox: 128, email: 97, whatsapp: 54, sms: 128 },
      recipients: 128,
      reason: 'Start time was wrong',
      author: 'A. Mensah',
      sentAt: '2026-11-28T09:00:00.000Z',
    },
  ],
};

/**
 * The public poster bytes the plan read's relative `/fliers/<token>` URLs
 * resolve to. The register serves the uploaded image; the harness answers with a
 * drawn stand-in so the capture proves the thumbnail frame without a network.
 */
const PLAN_POSTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#12324f"/>
  <rect x="48" y="48" width="1104" height="534" fill="none" stroke="#3f6d92" stroke-width="3"/>
  <text x="600" y="250" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="72">Sunday Service</text>
  <text x="600" y="330" text-anchor="middle" fill="#dbe6ef" font-family="Georgia, serif" font-size="34">Every Sunday · 09:00</text>
  <text x="600" y="500" text-anchor="middle" fill="#9fb7c9" font-family="Georgia, serif" font-size="26">Sunday Service</text>
</svg>`;

// ---------------------------------------------------------------------------
// The change-notice composer (round `notifications-u4b-composer`; FR-83)
// ---------------------------------------------------------------------------

/**
 * The reason catalogue the composer's dropdown orders. The drawings' four live
 * labels, each with the channel-complete content a reason carries, plus one
 * retired row the UI must never offer. `about` is the officer's assertion: the
 * weather reason is about the reminder the date stopped (so it leads FR-83's
 * order), the venue and leader reasons are about the date, and the holiday one
 * about the plan - which is also the order the signed 31 draws.
 */
const CHANGE_REASONS_FIXTURE: {
  reasons: readonly NotificationChangeReason[];
  fromScratchCount: number;
} = {
  reasons: [
    {
      id: 'reason-weather',
      label: 'Cancellation - weather (roofing work)',
      about: 'starts',
      content: {
        body: 'Sunday Service on 13 Dec 2026 is cancelled. {{reason}} Grace Chapel.',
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
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
    {
      // Drawing 57's review: the same complete render as the weather reason, but a
      // reason the officer asserts is about the **date**, so no reach warning.
      id: 'reason-venue',
      label: 'Cancellation - venue unavailable',
      about: 'date',
      content: {
        body: 'Sunday Service on 13 Dec 2026 is cancelled. {{reason}} Grace Chapel.',
        email: { subject: 'Sunday Service on 13 Dec is cancelled' },
        whatsapp: {
          template: 'service_cancelled_v1',
          parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
        },
      },
      usedInCount: 3,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-12-08T10:00:00.000Z',
    },
    {
      id: 'reason-leader',
      label: 'Cancellation - leader unavailable',
      about: 'date',
      content: {
        body: 'Our leader is unavailable: {{reason}}',
        // A subject the reason write accepts: FR-83 refuses one without the
        // placeholder, so the fixture carries what the server would store.
        email: { subject: 'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}' },
      },
      usedInCount: 1,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-12-02T10:00:00.000Z',
    },
    {
      id: 'reason-holiday',
      label: 'Public holiday',
      about: 'plan',
      content: {
        body: 'The church is closed for the public holiday: {{reason}}',
        email: { subject: 'Public holiday closure' },
      },
      usedInCount: 0,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-11-25T10:00:00.000Z',
    },
    {
      id: 'reason-retired',
      label: 'Cancellation - flooding (retired)',
      about: 'date',
      content: { body: 'Flooding: {{reason}}' },
      usedInCount: 4,
      retiredAt: '2026-11-15T10:00:00.000Z',
      createdBy: 'A. Mensah',
      createdAt: '2026-10-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-11-15T10:00:00.000Z',
    },
  ],
  /**
   * The notices the stub wrote with no reason (FR-83). A stub write never sends
   * a notice, so the total stays fixed; slice 3's create/retire captures read it.
   */
  fromScratchCount: 6,
};

/** The server's `about` set (FR-83); the stub refuses a value outside it. */
const CHANGE_REASON_ABOUTS = ['date', 'announce', 'reminder', 'starts', 'last', 'plan'] as const;

/**
 * Drawing 50's own catalogue, for the Reasons page's captures only: six rows -
 * five live, one retired - with the drawn labels, `about` words, channel cells
 * and used-in counts (12 + 4 + 1 + 0 + 0 + 3 = 20), and one notice written from
 * scratch. The composer's fixture above keeps its five rows because every other
 * capture and test reads it; the page capture swaps this story in instead.
 */
const CHANGE_REASONS_DRAWING_50: {
  reasons: readonly NotificationChangeReason[];
  fromScratchCount: number;
} = {
  reasons: [
    {
      id: 'reason-d50-weather',
      label: 'Cancellation - weather',
      about: 'date',
      content: {
        // The editor drawings' own copy (51–54): the body carries the date atom,
        // and the email's subject carries the event and the sentence.
        body: 'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Grace Chapel.',
        email: { subject: 'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}' },
        whatsapp: {
          template: 'service_cancelled_v1',
          parameterMap: { eventName: 1, occurrenceDate: 2, reason: 3 },
        },
      },
      usedInCount: 12,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-12-03T10:00:00.000Z',
    },
    {
      id: 'reason-d50-venue',
      label: 'Cancellation - venue unavailable',
      about: 'date',
      content: {
        // Drawing 76's email-only row: a subject carrying the sentence and no
        // WhatsApp binding, so the editor's rail draws Reason · Email · Review.
        body: 'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Grace Chapel.',
        email: { subject: 'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}' },
      },
      usedInCount: 4,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-11-21T10:00:00.000Z',
    },
    {
      id: 'reason-d50-leader',
      label: 'Cancellation - leader unavailable',
      about: 'date',
      content: { body: 'Our leader is unavailable: {{reason}}' },
      usedInCount: 1,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 'reason-d50-holiday',
      label: 'Public holiday',
      about: 'date',
      content: {
        body: 'The church is closed for the public holiday: {{reason}}',
        email: { subject: 'Public holiday closure' },
        whatsapp: { template: 'holiday_v1', parameterMap: { reason: 1 } },
      },
      usedInCount: 0,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-12-02T10:00:00.000Z',
    },
    {
      id: 'reason-d50-starts',
      label: 'Start time was wrong',
      about: 'starts',
      content: {
        body: 'The start time has moved: {{reason}}',
        email: { subject: 'A change to 13 Dec' },
        whatsapp: { template: 'start_moved_v1', parameterMap: { reason: 1 } },
      },
      usedInCount: 0,
      retiredAt: null,
      createdBy: 'A. Mensah',
      createdAt: '2026-11-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-12-05T10:00:00.000Z',
    },
    {
      id: 'reason-d50-closure',
      label: 'Emergency closure',
      about: 'date',
      content: { body: 'The church is closed: {{reason}}' },
      usedInCount: 3,
      retiredAt: '2026-10-09T10:00:00.000Z',
      createdBy: 'A. Mensah',
      createdAt: '2026-10-01T09:00:00.000Z',
      updatedBy: 'A. Mensah',
      updatedAt: '2026-10-09T10:00:00.000Z',
    },
  ],
  fromScratchCount: 1,
};

/**
 * The catalogue's stable order, as the server writes it (FR-83): live first,
 * then a retired row, and label within each group. A stub write is read back in
 * this order so the list page proves the read's order rather than the stub's.
 */
function changeReasonOrder(
  left: NotificationChangeReason,
  right: NotificationChangeReason,
): number {
  const retired = (reason: NotificationChangeReason): number => (reason.retiredAt === null ? 0 : 1);
  return retired(left) - retired(right) || left.label.localeCompare(right.label);
}

/**
 * The reason write as the server validates it, mirrored only where the page
 * leans on the refusal: `about` outside the set is `422 about_invalid`, and a
 * body or email subject without `{{reason}}` is `422 reason_placeholder_required`.
 * Everything else a malformed body earns is the generic `422 validation_error`.
 */
function changeReasonInput(
  body: unknown,
): { ok: true; input: NotificationChangeReasonInput } | { ok: false; reply: GatewayReply } {
  const record = asRecord(body);
  const label = text(record.label).trim();
  const about = text(record.about);
  if (!(CHANGE_REASON_ABOUTS as readonly string[]).includes(about)) {
    return {
      ok: false,
      reply: codedProblem(
        422,
        'about_invalid',
        'about: must be one of date, announce, reminder, starts, last, plan',
      ),
    };
  }
  const content = asRecord(record.content);
  const bodyText = text(content.body);
  if (bodyText.trim().length === 0) {
    return { ok: false, reply: codedProblem(422, 'validation_error', 'content.body: too small') };
  }
  if (!bodyText.includes('{{reason}}')) {
    return {
      ok: false,
      reply: codedProblem(422, 'reason_placeholder_required', 'The body must carry {{reason}}'),
    };
  }
  const email = asRecord(content.email);
  const subject = optionalText(email.subject);
  if (Object.keys(email).length > 0 && subject === null) {
    return { ok: false, reply: codedProblem(422, 'validation_error', 'email.subject: too small') };
  }
  if (subject !== null && !subject.includes('{{reason}}')) {
    return {
      ok: false,
      reply: codedProblem(
        422,
        'reason_placeholder_required',
        'The email subject must carry {{reason}}',
      ),
    };
  }
  if (label.length === 0) {
    return { ok: false, reply: codedProblem(422, 'validation_error', 'label: too small') };
  }
  return {
    ok: true,
    input: {
      label,
      about: about as NotificationChangeReasonAbout,
      content: content as unknown as NotificationChangeReasonContent,
    },
  };
}

/** The instant a stub edit or retire stamps, fixed so a capture never moves. */
const REASON_WRITE_AT = '2026-12-17T09:00:00.000Z';

/** The sample recipient's values: the closed variables a notice's render fills. */
const COMPOSE_SAMPLE_VALUES: Readonly<Record<string, string>> = {
  firstName: 'Ada',
  fullName: 'Ada Mensah',
  memberNo: 'M-1001',
  eventName: 'Sunday Service',
  eventDate: '13 Dec 2026',
  startTime: '09:00',
  endTime: '11:30',
  venue: 'Auditorium',
  periodName: '',
  churchName: 'Grace Chapel',
  weekday: 'Sunday',
  occurrenceDate: '13 Dec 2026',
};

/** The sample recipient's atoms filled; an unknown name is left as written. */
function interpolateSample(value: string): string {
  return value.replace(
    /\{\{([A-Za-z0-9_]+)\}\}/g,
    (_match, name: string) => COMPOSE_SAMPLE_VALUES[name] ?? `{{${name}}}`,
  );
}

/**
 * The document the send carries substitutes **only** `{{reason}}`; the member
 * atoms stay unrendered until fan-out (FR-16, FR-83), exactly as the server's
 * `document()` does.
 */
function substituteReason(value: string, sentence: string): string {
  return value.split('{{reason}}').join(sentence);
}

/** The pane's render: the document with the sample recipient's values filled. */
function renderComposeText(value: string, sentence: string): string {
  return interpolateSample(substituteReason(value, sentence));
}

/**
 * The draft write's answer: validate, answer the **document** the send carries
 * (atoms intact) and the **sample** the panes draw (that document interpolated
 * for the labelled sample recipient), store nothing (FR-16, FR-83).
 */
function composeDraftAnswer(
  input: unknown,
  etag: number,
  reasons: readonly NotificationChangeReason[] = CHANGE_REASONS_FIXTURE.reasons,
): GatewayReply {
  const record = asRecord(input);
  const reasonId = optionalText(record.reasonId);
  const reason = reasonId ? (reasons.find((candidate) => candidate.id === reasonId) ?? null) : null;
  if (reasonId && !reason) {
    return codedProblem(422, 'reason_not_found', 'The reason has been retired');
  }
  const sentence = text(record.reason).trim();
  if (reason && sentence.length === 0) {
    return codedProblem(422, 'reason_empty', 'The reason sentence is empty');
  }
  if (sentence.includes('{{')) {
    return codedProblem(422, 'reason_not_plain', 'The reason sentence must not contain {{');
  }

  const authored = asRecord(record.content);
  const authoredEmail = asRecord(authored.email);
  const authoredWhatsapp = asRecord(authored.whatsapp);
  const source = reason?.content ?? null;

  const bodySource = optionalText(authored.body) ?? source?.body ?? '';
  if (!bodySource.trim()) return codedProblem(422, 'body_empty', 'The notice body is empty');
  // The document keeps its atoms; the sample fills them (FR-16, FR-83).
  const documentBody = substituteReason(bodySource, sentence);
  const body = renderComposeText(bodySource, sentence);

  const subjectSource =
    optionalText(authoredEmail.subject) ?? source?.email?.subject ?? 'Sunday Service';
  const emailBodySource = optionalText(authoredEmail.body) ?? source?.email?.body ?? bodySource;
  const documentSubject = substituteReason(subjectSource, sentence);
  const documentEmailText = substituteReason(emailBodySource, sentence);
  const subject = renderComposeText(subjectSource, sentence);
  const emailText = renderComposeText(emailBodySource, sentence);

  const boundTemplate = optionalText(authoredWhatsapp.template);
  const binding: { template: string; parameterMap: Readonly<Record<string, unknown>> } | null =
    boundTemplate !== null
      ? { template: boundTemplate, parameterMap: asRecord(authoredWhatsapp.parameterMap) }
      : (source?.whatsapp ?? null);

  let documentWhatsapp: { template: string; parameters: string[] } | null = null;
  if (binding && binding.template.trim()) {
    const entries = Object.entries(binding.parameterMap).map(([name, slot]) => ({
      name,
      slot: Number(slot),
    }));
    const highest = entries.reduce((top, entry) => Math.max(top, entry.slot), 0);
    if (highest === 0) {
      return codedProblem(422, 'whatsapp_parameter_missing', 'The binding names no parameter');
    }
    const parameters: string[] = [];
    for (let slot = 1; slot <= highest; slot += 1) {
      const entry = entries.find((candidate) => candidate.slot === slot);
      if (!entry) {
        return codedProblem(422, 'whatsapp_parameter_gap', `The binding leaves slot ${slot} empty`);
      }
      // As the server's `parameters()`: the sentence is prose, every other name
      // stays an atom in the document.
      parameters.push(entry.name === 'reason' ? sentence : `{{${entry.name}}}`);
    }
    documentWhatsapp = { template: binding.template, parameters };
  }
  const whatsapp = documentWhatsapp
    ? {
        template: documentWhatsapp.template,
        parameters: documentWhatsapp.parameters.map(interpolateSample),
      }
    : null;

  return reply({
    draftId: text(record.draftId),
    composeEtag: `"e2e-compose-${etag}"`,
    document: {
      sms: { text: documentBody },
      inbox: { text: documentBody },
      email: { subject: documentSubject, text: documentEmailText },
      ...(documentWhatsapp ? { whatsapp: documentWhatsapp } : {}),
    },
    title: reason?.label ?? 'Sunday Service',
    sample: {
      recipient: 'Sample recipient',
      sms: { body, encoding: 'gsm7', length: body.length, segments: 1 },
      inbox: { body, screens: [body, '1 Open event\n2 Mute this event\n9 Back'], budget: 4 },
      email: { subject, text: emailText },
      whatsapp,
    },
  });
}

/**
 * The capture's own knobs for the composer states: the empty reason catalogue
 * (72) and the one-shot stale send (73). They are per test - the fixture state
 * is the same plan and event for every other case.
 */
interface ComposeStubState {
  emptyReasons: boolean;
  staleSend: boolean;
  etag: number;
  lastSend: unknown;
  /**
   * The Reasons page's captures (round `notifications-reasons-page`): a
   * read-only swap to drawing 50's six-row story, and drawing 79's failing
   * read. Both are per test; every other route and capture keeps the fixture.
   */
  drawingReasons: readonly NotificationChangeReason[] | null;
  reasonsReadFailure: boolean;
}

// ---------------------------------------------------------------------------
// The stubbed gateway
// ---------------------------------------------------------------------------

interface GatewayCall {
  readonly method: string;
  readonly path: string;
  readonly search: URLSearchParams;
  readonly headers: Record<string, string>;
  readonly body: unknown;
}

/** FR-42e: the event writes a test can assert, recorded by kind. */
export type EventWriteKind =
  'archive' | 'cancel' | 'version' | 'schedule' | 'exception' | 'exceptionDelete';

export interface EventWrite {
  readonly eventId: string;
  /** The path's date, for the routes that carry one. */
  readonly date?: string;
  /** The request body, verbatim; undefined where the route takes none. */
  readonly body?: unknown;
}

export type EventWriteRecorder = (kind: EventWriteKind, write: EventWrite) => void;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface GatewayReply {
  readonly status?: number;
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
}

/** A confirmed import's body as the panel sends it (FR-36, FR-36a). */
export interface ImportCommit {
  readonly kind: 'members' | 'attendance';
  readonly body: Record<string, unknown>;
  readonly rows: readonly unknown[];
}

/** The reply a test wants the import commit to give: a `201` batch or an `import_failed` `422`. */
export type ImportStubReply = GatewayReply;

interface RouteEntry {
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly pattern: RegExp;
  readonly handle: (call: GatewayCall, params: readonly string[]) => GatewayReply;
}

function reply(body: unknown, status = 200, headers: Record<string, string> = {}): GatewayReply {
  return { body, status, headers };
}

function problem(status: number, detail: string): GatewayReply {
  return reply({ type: 'about:blank', title: 'Request failed', status, detail }, status);
}

/**
 * A refusal the UI maps by its problem+json `code`, never by the message text
 * (FR-42g/AC-64). The event writes use this wherever the contract names a code.
 */
function codedProblem(status: number, code: string, detail: string): GatewayReply {
  return reply({ type: 'about:blank', title: 'Request failed', status, code, detail }, status);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function gender(value: unknown): Gender {
  return value === 'male' || value === 'female' || value === 'other' || value === 'undisclosed'
    ? value
    : 'undisclosed';
}

function parseJson(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function createdDetail(input: unknown): MemberDetail {
  const body = asRecord(input);
  const memberNo = text(body.memberNo);
  const contacts = createdContacts(body, memberNo);

  return {
    id: `created-${memberNo}`,
    memberNo,
    firstName: text(body.firstName),
    lastName: text(body.lastName),
    otherNames: optionalText(body.otherNames),
    gender: gender(body.gender),
    age: null,
    ageMonths: null,
    placeOfResidence: optionalText(body.placeOfResidence),
    joinedOn: optionalText(body.joinedOn),
    title: null,
    membershipCardNo: null,
    verifiedContacts: [],
    confirmedAt: null,
    assemblyJoinedOn: optionalText(body.assemblyJoinedOn),
    cameFrom: optionalText(body.cameFrom),
    movedOutOn: optionalText(body.movedOutOn),
    movedToAssembly: optionalText(body.movedToAssembly),
    shepherd: null,
    guardian: null,
    calls: { attempts: 0, conversations: 0, lastCalledOn: null, lastReachedOn: null },
    isPresbyter: body.isPresbyter === true,
    photoUpdatedAt: null,
    archivedAt: null,
    contactCount: contacts.length,
    ministries: [],
    maidenName: optionalText(body.maidenName),
    alias: optionalText(body.alias),
    dob: optionalText(body.dob),
    addressLine: optionalText(body.addressLine),
    purgedAt: null,
    version: 1,
    createdAt: FIXED_INSTANT,
    updatedAt: FIXED_INSTANT,
    contacts,
    subscriptions: [],
    relationships: [],
    attendance: [],
  };
}

/** The `contacts[]` the create body carried, as the new member's own values (FR-29a). */
function createdContacts(
  body: Record<string, unknown>,
  memberNo: string,
): readonly MemberContact[] {
  const rows = Array.isArray(body.contacts) ? body.contacts : [];

  return rows.flatMap((entry, index) => {
    const row = asRecord(entry);
    const kind = text(row.kind);
    const value = text(row.value);
    if (kind !== 'phone' && kind !== 'email' && kind !== 'whatsapp') return [];
    return [
      {
        id: `created-contact-${index}`,
        kind,
        value,
        displayOrder: index,
        ownerMemberNo: memberNo,
        linked: false,
      },
    ];
  });
}

function venueTypeOf(value: unknown): EventVenueType {
  return value === 'virtual' || value === 'hybrid' ? value : 'auditorium';
}

/**
 * A created audience as `POST /v1/audiences` answers it: `201` with the row and
 * the server-format summary. The stub mirrors the API's name uniqueness
 * (`409 audience_name_in_use`) and its rule shape (`422 validation_error`).
 */
function createdAudience(
  body: unknown,
  id: string,
  existing: readonly AudienceItem[],
): AudienceItem | string {
  const record = asRecord(body);
  const name = text(record.name).trim();
  const rule = asRecord(record.rule);
  const operator = text(rule.operator);
  if (!name) return 'name is required';
  if (!['allOf', 'anyOf', 'noneOf'].includes(operator))
    return 'rule.operator must be allOf, anyOf or noneOf';
  const rawClauses = Array.isArray(rule.clauses) ? rule.clauses : [];
  if (rawClauses.length === 0) return 'rule.clauses needs at least one clause';

  const clauses: AudienceClauseInput[] = [];
  for (const entry of rawClauses) {
    const clause = asRecord(entry);
    const attribute = text(clause.attribute);
    if (attribute === 'ministry') {
      if (!text(clause.ministryCode)) return 'clauses.ministryCode is required';
      clauses.push({ attribute: 'ministry', ministryCode: text(clause.ministryCode) });
    } else if (attribute === 'presbyter') {
      clauses.push({ attribute: 'presbyter', value: true });
    } else if (attribute === 'ageBand') {
      const minYears = Number(clause.minYears);
      const maxYears = clause.maxYears === null ? null : Number(clause.maxYears);
      if (!Number.isInteger(minYears) || minYears < 0)
        return 'clauses.minYears must be a non-negative integer';
      if (maxYears !== null && (!Number.isInteger(maxYears) || maxYears < minYears)) {
        return 'clauses.maxYears must not be below minYears';
      }
      clauses.push({ attribute: 'ageBand', minYears, maxYears });
    } else if (attribute === 'gender') {
      if (clause.value !== 'male' && clause.value !== 'female')
        return 'clauses.value must be male or female';
      clauses.push({ attribute: 'gender', value: clause.value });
    } else if (attribute === 'membershipStatus') {
      if (clause.value !== 'visitor' && clause.value !== 'active') {
        return 'clauses.value must be visitor or active';
      }
      clauses.push({ attribute: 'membershipStatus', value: clause.value });
    } else {
      return 'clauses.attribute is not a known attribute';
    }
  }

  if (existing.some((candidate) => candidate.name.trim().toLowerCase() === name.toLowerCase())) {
    return 'name_in_use';
  }

  const typedOperator = operator as AudienceOperator;
  return {
    id,
    name,
    system: false,
    systemKey: null,
    active: true,
    rule: { operator: typedOperator, clauses },
    summary: renderAudienceSummary(name, { operator: typedOperator, clauses }),
    createdAt: FIXED_INSTANT,
    createdBy: 'officer-1',
    updatedAt: FIXED_INSTANT,
    updatedBy: 'officer-1',
  };
}

/**
 * The API's uniqueness rule, mirrored: a contact value belongs to exactly one
 * member, so an entered value another member already owns fails the whole create
 * with a 409 naming that value (FR-29a). Keys follow `normalizeContactValue`.
 */
function contactKey(kind: string, value: string): string {
  const trimmed = value.trim();
  if (kind === 'email') return trimmed.toLowerCase();
  return trimmed.replace(/\D/g, '').replace(/^0+/, '');
}

const OWNED_CONTACT_VALUES: ReadonlySet<string> = new Set(
  [...CONTACTS_1001, ...CONTACTS_1002].map((contact) => contactKey(contact.kind, contact.value)),
);

const ONE_DAY_MS = 86_400_000;

/**
 * `communion-week` resolved for a cycle month, exactly as the API resolves it:
 * week 1 of the cycle month, the seven days ending on that month's first Sunday.
 * The edit screen's inline summary reads these dates, so the one-cycle arm has
 * to answer them; every other preview body keeps the counts-only reply below.
 *
 * This is a **copy** of the resolver, and the DOM lane pins the same two months as
 * literals (`EventFormPage.dom.test.tsx`: `2026-11-30 – 2026-12-06` for `2026-12`,
 * `2026-12-28 – 2027-01-03` for `2027-01`), so a drift here is visible against a
 * stated expectation rather than only inside a capture.
 */
function communionWeekDates(cycleMonth: string): readonly string[] {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(cycleMonth);
  if (!match) return [];

  const firstOfMonth = Date.UTC(Number(match[1]), Number(match[2]) - 1, 1);
  const firstSunday = firstOfMonth + ((7 - new Date(firstOfMonth).getUTCDay()) % 7) * ONE_DAY_MS;
  return Array.from({ length: 7 }, (_, offset) =>
    new Date(firstSunday - (6 - offset) * ONE_DAY_MS).toISOString().slice(0, 10),
  );
}

const PERIOD_DAY_BY_INDEX = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

/**
 * `communion-week` monthly with a set of days, resolved as the API resolves it: one date per
 * chosen day per cycle, in date order, over the same 90-day window a rule uses. A cycle is the
 * Communion Week of a month - the seven days ending on that month's first Sunday - and the cycle
 * month is the month of that Sunday, so the anchor\'s own week is the first cycle.
 */
function monthlyCommunionWeekDates(
  effectiveFrom: string,
  days: readonly string[],
): readonly string[] {
  const start = new Date(`${effectiveFrom}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) return [];
  const windowEnd = new Date(start.getTime() + 89 * ONE_DAY_MS);
  const anchorSunday = new Date(start.getTime() + ((7 - start.getUTCDay()) % 7) * ONE_DAY_MS);
  const chosen = new Set(days);
  const out: string[] = [];
  for (let month = 0; month < 4; month += 1) {
    const cycle = new Date(
      Date.UTC(anchorSunday.getUTCFullYear(), anchorSunday.getUTCMonth() + month, 1),
    );
    const cycleMonth = `${cycle.getUTCFullYear()}-${String(cycle.getUTCMonth() + 1).padStart(2, '0')}`;
    for (const date of communionWeekDates(cycleMonth)) {
      const day = new Date(`${date}T00:00:00.000Z`);
      if (day < start || day > windowEnd) continue;
      if (chosen.size > 0 && !chosen.has(PERIOD_DAY_BY_INDEX[day.getUTCDay()] ?? '')) continue;
      out.push(date);
    }
  }
  return out.sort();
}

/**
 * The plans surfaces' fixture (round `notifications-plans-port`).
 *
 * The landing's rows are the register's own: one per active event, left-joined
 * to its plan (FR-97). The plan read is keyed by event id, so one event can
 * carry the in-force plan, another the never-revised one and a third the
 * cancelled one - the three states the plan page draws, with the derived
 * coverage each one reads (FR-99). The landing and the plan reads agree row for
 * row: a row that reads **In force** is an event whose plan read is in force
 * too, so the chips' counts describe the same facts the pages state.
 */
const NOTIFICATION_PLAN_ROWS: readonly NotificationPlanListRow[] = [
  {
    eventId: 'event-1',
    eventName: 'Sunday Service',
    eventCycle: 'Weekly',
    nextOccurrence: '2026-12-13',
    state: 'in_force',
    statusAt: '2026-11-29T09:00:00.000Z',
    templateName: 'Sunday reminder',
    templateDescription: 'Sunday service run-up',
    templateRevision: 3,
    nextSendAt: '2026-12-13T08:00:00.000Z',
    nextSendKind: 'announce',
    audienceCount: 318,
  },
  {
    eventId: 'event-2',
    eventName: 'Communion Week announce',
    eventCycle: 'Weekly',
    nextOccurrence: '2026-12-13',
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 296,
  },
  {
    eventId: 'event-offerings',
    eventName: 'Youth Night',
    eventCycle: 'Weekly',
    nextOccurrence: '2026-12-10',
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 86,
  },
  {
    eventId: 'event-period',
    eventName: 'Carols by Candlelight',
    eventCycle: null,
    nextOccurrence: '2026-12-20',
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 412,
  },
  {
    eventId: 'event-cancelled',
    eventName: 'Harvest Thanksgiving',
    eventCycle: 'Period',
    nextOccurrence: '2026-12-19',
    state: 'cancelled',
    statusAt: '2026-11-28T16:40:00.000Z',
    templateName: 'Convention announcement',
    templateDescription: 'The Convention’s dates, venue and registration',
    templateRevision: 1,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 391,
  },
  {
    eventId: 'event-live',
    // One story with `actionStateEvents()`: the id, name and date are the
    // live-session fixture's own (the parent seed below reuses it).
    eventName: 'Live service',
    eventCycle: null,
    nextOccurrence: actionStateDate(),
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 356,
  },
  {
    eventId: 'event-ended',
    eventName: 'Ended service',
    eventCycle: null,
    nextOccurrence: actionStateDate(),
    state: 'not_revised',
    statusAt: null,
    templateName: null,
    templateDescription: null,
    templateRevision: null,
    nextSendAt: null,
    nextSendKind: null,
    audienceCount: 203,
  },
];

const PLAN_MATCH_SUNDAY: NotificationPlanMatchingTemplate = {
  id: 'template-1',
  name: 'Sunday reminder',
  description: 'Sunday service run-up',
  archived: false,
  readyRevision: 3,
};

/**
 * What the seeded **publish-door** draft does when its Publish is pressed
 * (drawings 28-32). Only `event-publish-door` reads the knob; every other event
 * keeps the plan its own fixture carries, so the default (`opened`) only moves
 * the events whose test asked for another state.
 *
 * `ambiguous-acknowledgement` is the combined refusal: two offerable matches
 * **and** a reach over the threshold, so the server answers
 * `template_ambiguous`, then `acknowledgement_required` on the pick's retry
 * (the template resolves first), and only a body carrying both settles.
 */
export type PublishDoorScenario =
  'opened' | 'ambiguous' | 'ambiguous-acknowledgement' | 'acknowledgement' | 'held' | 'no_match';

/** Drawing 28's two offerable matches, as the plan read lists them to the pick. */
const PLAN_MATCH_ANNOUNCEMENT: NotificationPlanMatchingTemplate = {
  id: 'template-announcement',
  name: 'Sunday announcement',
  description: 'The weekly Sunday invite, every channel',
  archived: false,
  readyRevision: 8,
};

const PLAN_MATCH_WELCOME: NotificationPlanMatchingTemplate = {
  id: 'template-welcome',
  name: 'Evening welcome',
  description: 'A shorter invite to the evening gathering, email and SMS',
  archived: false,
  readyRevision: 3,
};

/** The four opened-plan facts each offerable template carries (FR-98). */
const OPENED_PLAN_FACTS: Readonly<
  Record<
    string,
    {
      readonly templateRevision: number;
      readonly instanceCount: number;
      readonly smsReach: number;
      readonly description: string;
    }
  >
> = {
  'template-announcement': {
    templateRevision: 8,
    instanceCount: 7,
    smsReach: 128,
    description: PLAN_MATCH_ANNOUNCEMENT.description,
  },
  'template-welcome': {
    templateRevision: 3,
    instanceCount: 3,
    smsReach: 96,
    description: PLAN_MATCH_WELCOME.description,
  },
  'template-1': {
    templateRevision: 3,
    instanceCount: 3,
    smsReach: 96,
    description: PLAN_MATCH_SUNDAY.description,
  },
  'template-2': {
    templateRevision: 2,
    instanceCount: 2,
    smsReach: 48,
    description: 'The week’s announcement',
  },
};

/** The `422 acknowledgement_required` sentence the door shows (drawing 29). */
function acknowledgementSentence(reach: number): string {
  return `This act reaches ${reach} SMS messages, above the 100 the church confirms; carry an acknowledgement`;
}

/** The instant a publish's announce resolves at, for the plan read that follows it. */
const PUBLISH_OPENED_AT = '2026-12-06T17:30:00.000Z';

/**
 * The publish-door draft's plan read, per scenario: one offerable match, two
 * (the pick), or none (the refusal). A created event has no seeded read, so the
 * create path reads the same **one-offerable** shape through `openablePlan`.
 */
function publishDoorPlan(eventId: string, scenario: PublishDoorScenario): NotificationPlan {
  const matchingTemplates =
    scenario === 'no_match'
      ? []
      : scenario === 'ambiguous' || scenario === 'ambiguous-acknowledgement'
        ? [PLAN_MATCH_ANNOUNCEMENT, PLAN_MATCH_WELCOME]
        : [PLAN_MATCH_ANNOUNCEMENT];
  return {
    planId: null,
    eventId,
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates,
    coverage: scenario === 'no_match' ? 'uncovered' : 'waiting',
    coverageReason: scenario === 'no_match' ? null : 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  };
}

/** A created event's plan read before its publish: the same one ready match. */
function openablePlan(eventId: string): NotificationPlan {
  return publishDoorPlan(eventId, 'opened');
}

/** The read after an opening (FR-98, drawing 31): revision 1 in force. */
function openedPlanRead(
  base: NotificationPlan,
  chosen: NotificationPlanMatchingTemplate,
): NotificationPlan {
  const facts = OPENED_PLAN_FACTS[chosen.id];
  const templateRevision = chosen.readyRevision ?? facts?.templateRevision ?? 1;
  return {
    ...base,
    planId: `plan-${base.eventId}`,
    revision: 1,
    status: 'in_force',
    template: {
      id: chosen.id,
      revision: templateRevision,
      name: chosen.name,
      description: facts?.description ?? chosen.description,
    },
    coverage: 'covered',
    coverageReason: null,
    acknowledgement: null,
    instances: [
      {
        id: `${base.eventId}-instance-1`,
        planId: `plan-${base.eventId}`,
        kind: 'announce',
        revision: 1,
        occurrenceDate: null,
        sendAt: PUBLISH_OPENED_AT,
        deliveryAt: PUBLISH_OPENED_AT,
        status: 'scheduled',
        recipientCount: 128,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
    ],
    revisions: [
      {
        revision: 1,
        status: 'in_force',
        templateId: chosen.id,
        templateRevision,
        madeInForceAt: PUBLISH_OPENED_AT,
        madeInForceBy: 'E. Boateng',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
    ],
  };
}

/** The read after a held publish (drawing 30): active, no plan, coverage held. */
function heldPlanRead(base: NotificationPlan): NotificationPlan {
  return { ...base, coverage: 'held', coverageReason: 'cadence_too_coarse' };
}

type PublishAnswer =
  | { readonly kind: 'refused'; readonly code: string; readonly detail: string }
  | {
      readonly kind: 'settled';
      readonly openedPlan: NotificationOpenedPlan | null;
      readonly plan: NotificationPlan;
    };

/**
 * FR-98's opening, as the wire answers it: the match failures refuse first, then
 * the typed acknowledgement, then the structural fault that publishes **held**;
 * anything else opens revision 1. The pick's retry names a `templateId`, and the
 * acknowledge retry carries `acknowledgement`, so both dialogs settle here.
 */
function publishAnswer(
  body: Record<string, unknown>,
  base: NotificationPlan,
  scenario: PublishDoorScenario,
): PublishAnswer {
  const requested = optionalText(body.templateId);
  let chosen: NotificationPlanMatchingTemplate;
  if (requested) {
    const named = base.matchingTemplates.find((template) => template.id === requested);
    if (!named) {
      return {
        kind: 'refused',
        code: 'no_matching_template',
        detail: `Template ${requested} does not select this event`,
      };
    }
    if (named.archived) {
      return {
        kind: 'refused',
        code: 'template_archived',
        detail: `Template ${requested} is archived`,
      };
    }
    if (named.readyRevision === null) {
      return {
        kind: 'refused',
        code: 'template_not_ready',
        detail: `Template ${requested} has no ready revision`,
      };
    }
    chosen = named;
  } else {
    if (base.matchingTemplates.length === 0) {
      return {
        kind: 'refused',
        code: 'no_matching_template',
        detail: 'No template matches this event',
      };
    }
    const ready = base.matchingTemplates.filter((template) => template.readyRevision !== null);
    if (ready.length === 0) {
      return {
        kind: 'refused',
        code: 'template_not_ready',
        detail: 'No matching template has a ready revision',
      };
    }
    const offerable = ready.filter((template) => !template.archived);
    if (offerable.length === 0) {
      return {
        kind: 'refused',
        code: 'template_archived',
        detail: 'Every matching template with a ready revision is archived',
      };
    }
    if (offerable.length > 1) {
      return {
        kind: 'refused',
        code: 'template_ambiguous',
        detail: 'Several templates match this event; name one with templateId',
      };
    }
    chosen = offerable[0]!;
  }

  // The SMS spend guard (N-3): the door's own sentence names the reach and the
  // threshold, and the typed acknowledgement is what settles the retry. The
  // combined scenario requires it too, after the template has resolved.
  const typed = text(asRecord(body.acknowledgement).note).trim();
  if ((scenario === 'acknowledgement' || scenario === 'ambiguous-acknowledgement') && !typed) {
    return {
      kind: 'refused',
      code: 'acknowledgement_required',
      detail: acknowledgementSentence(OPENED_PLAN_FACTS[chosen.id]?.smsReach ?? 128),
    };
  }

  if (scenario === 'held') {
    return { kind: 'settled', openedPlan: null, plan: heldPlanRead(base) };
  }

  const facts = OPENED_PLAN_FACTS[chosen.id];
  const templateRevision = chosen.readyRevision ?? facts?.templateRevision ?? 1;
  return {
    kind: 'settled',
    openedPlan: {
      templateId: chosen.id,
      templateName: chosen.name,
      templateRevision,
      revision: 1,
      instanceCount: facts?.instanceCount ?? 0,
      smsReach: facts?.smsReach ?? 0,
    },
    plan: openedPlanRead(base, chosen),
  };
}

/** The plan read per event id; the three states the page draws live here. */
/**
 * The composer captures' own plan (round `notifications-u4b-composer`): the
 * drawings' story on the COMPOSE_EVENT parent. 13 Dec carries the announce that
 * already sent and the reminder/starts pair the occurrence cancel stopped; 6 and
 * 20 Dec are scheduled (the plan's next send is 5 Dec 09:00, the drawings' own
 * instant, and so lies before the 13 Dec start); 27 Dec's pair is stopped by a
 * **kind** suppression, which gives drawing 59 its stopped rows on a date that
 * still stands.
 */
const COMPOSE_SLOTS: NotificationPlan['slots'] = [
  {
    slotId: 'slot_announce',
    kind: 'announce',
    anchor: 'revision',
    offsetMinutes: 0,
    sortOrder: 0,
    positionInKind: 1,
    kindCount: 1,
    designKey: 'announce-1',
    designResolution: 'own',
  },
  {
    slotId: 'slot_reminder_1',
    kind: 'reminder',
    anchor: 'occurrence_start',
    offsetMinutes: -1440,
    sortOrder: 1,
    positionInKind: 1,
    kindCount: 1,
    designKey: 'reminder-1',
    designResolution: 'plan_default',
  },
  {
    slotId: 'slot_starts_1',
    kind: 'starts',
    anchor: 'occurrence_start',
    offsetMinutes: -30,
    sortOrder: 2,
    positionInKind: 1,
    kindCount: 1,
    designKey: 'starts-1',
    designResolution: 'explicit_none',
  },
];

// The rail's tag and the door's row read the instance's note; the drawings write
// the short "roofing work" there (drawing 71), not the register's full sentence.
const COMPOSE_ROOFING = 'roofing work';

function composeInstance(
  id: string,
  kind: 'announce' | 'reminder' | 'starts',
  fields: {
    readonly date: string | null;
    readonly sendAt: string;
    readonly status: NotificationPlanInstance['status'];
    readonly cancellationCode?: NotificationPlanInstance['cancellationCode'];
    readonly cancellationReason?: string;
  },
): NotificationPlanInstance {
  return {
    id,
    planId: 'plan-event-compose',
    kind,
    revision: 4,
    occurrenceDate: fields.date,
    sendAt: fields.sendAt,
    deliveryAt: fields.status === 'scheduled' ? null : fields.sendAt,
    status: fields.status,
    recipientCount: 120,
    sentCount: fields.status === 'sent' ? 118 : 0,
    skippedCount: 0,
    failedCount: fields.status === 'sent' ? 2 : 0,
    inboxSkipped: false,
    noticeId: null,
    cancellationCode: fields.cancellationCode ?? null,
    cancellationReason: fields.cancellationReason ?? null,
    cancelledAt: fields.cancellationCode ? '2026-12-05T10:00:00.000Z' : null,
    cancelledBy: fields.cancellationCode ? 'A. Mensah' : null,
  };
}

const COMPOSE_PLAN: NotificationPlan = {
  planId: 'plan-event-compose',
  eventId: 'event-compose',
  revision: 4,
  status: 'in_force',
  template: {
    id: 'template-1',
    revision: 3,
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
  },
  matchingTemplates: [PLAN_MATCH_SUNDAY],
  coverage: 'covered',
  coverageReason: null,
  newerReadyRevision: null,
  acknowledgement: null,
  slots: COMPOSE_SLOTS,
  instances: [
    composeInstance('compose-announce-13', 'announce', {
      date: '2026-12-13',
      sendAt: '2026-12-12T09:00:00.000Z',
      status: 'sent',
    }),
    composeInstance('compose-reminder-13', 'reminder', {
      date: '2026-12-13',
      sendAt: '2026-12-12T09:00:00.000Z',
      status: 'cancelled',
      cancellationCode: 'occurrence_cancelled',
      cancellationReason: COMPOSE_ROOFING,
    }),
    composeInstance('compose-starts-13', 'starts', {
      date: '2026-12-13',
      sendAt: '2026-12-13T08:30:00.000Z',
      status: 'cancelled',
      cancellationCode: 'occurrence_cancelled',
      cancellationReason: COMPOSE_ROOFING,
    }),
    composeInstance('compose-reminder-06', 'reminder', {
      date: '2026-12-06',
      sendAt: '2026-12-05T09:00:00.000Z',
      status: 'scheduled',
    }),
    composeInstance('compose-starts-06', 'starts', {
      date: '2026-12-06',
      sendAt: '2026-12-06T08:30:00.000Z',
      status: 'scheduled',
    }),
    composeInstance('compose-reminder-20', 'reminder', {
      date: '2026-12-20',
      sendAt: '2026-12-19T09:00:00.000Z',
      status: 'scheduled',
    }),
    composeInstance('compose-starts-20', 'starts', {
      date: '2026-12-20',
      sendAt: '2026-12-20T08:30:00.000Z',
      status: 'scheduled',
    }),
    composeInstance('compose-announce-27', 'announce', {
      date: '2026-12-27',
      sendAt: '2026-12-26T09:00:00.000Z',
      status: 'sent',
    }),
    composeInstance('compose-reminder-27', 'reminder', {
      date: '2026-12-27',
      sendAt: '2026-12-26T09:00:00.000Z',
      status: 'cancelled',
      cancellationCode: 'kind_suppressed',
      cancellationReason: 'Reminders are off for this event.',
    }),
    composeInstance('compose-starts-27', 'starts', {
      date: '2026-12-27',
      sendAt: '2026-12-27T08:30:00.000Z',
      status: 'cancelled',
      cancellationCode: 'kind_suppressed',
      cancellationReason: 'Starts are off for this event.',
    }),
  ],
  designSets: [],
  revisions: [
    {
      revision: 4,
      status: 'in_force',
      templateId: 'template-1',
      templateRevision: 3,
      madeInForceAt: '2026-11-18T14:00:00.000Z',
      madeInForceBy: 'A. Mensah',
      cancelledAt: null,
      cancelledBy: null,
      cancelReason: null,
      acknowledgement: null,
    },
  ],
};

const NOTIFICATION_PLANS: Readonly<Record<string, NotificationPlan>> = {
  // In force, and covered (FR-99): the sending plan. The slots, instances and
  // design set mirror the U4a drawings' own plan (28, 62, 66): one announce at
  // the revise instant, a reminder/starts pair per date, a cancelled date, and
  // the announce's own poster beside a default the reminder inherits and the
  // starts slot marks explicit-none.
  'event-1': {
    planId: 'plan-event-1',
    eventId: 'event-1',
    revision: 4,
    status: 'in_force',
    template: {
      id: 'template-1',
      revision: 3,
      name: 'Sunday reminder',
      description: 'Sunday service run-up',
    },
    matchingTemplates: [PLAN_MATCH_SUNDAY],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [
      {
        slotId: 'slot_announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        sortOrder: 0,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'announce-1',
        designResolution: 'own',
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        sortOrder: 1,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'reminder-1',
        designResolution: 'plan_default',
      },
      {
        slotId: 'slot_starts_1',
        kind: 'starts',
        anchor: 'occurrence_start',
        offsetMinutes: -30,
        sortOrder: 2,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'starts-1',
        designResolution: 'explicit_none',
      },
    ],
    instances: [
      {
        id: 'instance-1',
        planId: 'plan-event-1',
        kind: 'announce',
        revision: 4,
        occurrenceDate: null,
        sendAt: '2026-11-18T14:00:00.000Z',
        deliveryAt: '2026-11-18T14:00:00.000Z',
        status: 'sent',
        recipientCount: 279,
        sentCount: 271,
        skippedCount: 4,
        failedCount: 4,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-2',
        planId: 'plan-event-1',
        kind: 'reminder',
        revision: 4,
        occurrenceDate: '2026-11-29',
        sendAt: '2026-11-28T09:00:00.000Z',
        deliveryAt: '2026-11-28T09:00:00.000Z',
        status: 'sent',
        recipientCount: 279,
        sentCount: 273,
        skippedCount: 5,
        failedCount: 1,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-3',
        planId: 'plan-event-1',
        kind: 'starts',
        revision: 4,
        occurrenceDate: '2026-11-29',
        sendAt: '2026-11-29T08:30:00.000Z',
        deliveryAt: '2026-11-29T08:30:00.000Z',
        status: 'sent',
        recipientCount: 279,
        sentCount: 268,
        skippedCount: 10,
        failedCount: 1,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-4',
        planId: 'plan-event-1',
        kind: 'reminder',
        revision: 4,
        occurrenceDate: '2026-12-06',
        sendAt: '2026-12-05T09:00:00.000Z',
        deliveryAt: '2026-12-05T09:00:00.000Z',
        status: 'scheduled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-5',
        planId: 'plan-event-1',
        kind: 'starts',
        revision: 4,
        occurrenceDate: '2026-12-06',
        sendAt: '2026-12-06T08:30:00.000Z',
        deliveryAt: '2026-12-06T08:30:00.000Z',
        status: 'scheduled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-6',
        planId: 'plan-event-1',
        kind: 'reminder',
        revision: 4,
        occurrenceDate: '2026-12-13',
        sendAt: '2026-12-12T09:00:00.000Z',
        deliveryAt: '2026-12-12T09:00:00.000Z',
        status: 'cancelled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: 'occurrence_cancelled',
        cancellationReason: 'roofing work',
        cancelledAt: '2026-12-05T10:00:00.000Z',
        cancelledBy: 'A. Mensah',
      },
      {
        id: 'instance-7',
        planId: 'plan-event-1',
        kind: 'starts',
        revision: 4,
        occurrenceDate: '2026-12-13',
        sendAt: '2026-12-13T08:30:00.000Z',
        deliveryAt: '2026-12-13T08:30:00.000Z',
        status: 'cancelled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: 'occurrence_cancelled',
        cancellationReason: 'roofing work',
        cancelledAt: '2026-12-05T10:00:00.000Z',
        cancelledBy: 'A. Mensah',
      },
      {
        id: 'instance-8',
        planId: 'plan-event-1',
        kind: 'reminder',
        revision: 4,
        occurrenceDate: '2026-12-20',
        sendAt: '2026-12-19T09:00:00.000Z',
        deliveryAt: '2026-12-19T09:00:00.000Z',
        status: 'scheduled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
      {
        id: 'instance-9',
        planId: 'plan-event-1',
        kind: 'starts',
        revision: 4,
        occurrenceDate: '2026-12-20',
        sendAt: '2026-12-20T08:30:00.000Z',
        deliveryAt: '2026-12-20T08:30:00.000Z',
        status: 'scheduled',
        recipientCount: 151,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        inboxSkipped: false,
        noticeId: null,
        cancellationCode: null,
        cancellationReason: null,
        cancelledAt: null,
        cancelledBy: null,
      },
    ],
    designSets: [
      {
        revision: 4,
        designs: [
          {
            key: 'default',
            state: 'design',
            contentType: 'image/webp',
            byteSize: 421888,
            sha256: 'a'.repeat(64),
            url: '/fliers/plan-default',
            uploadedAt: '2026-12-01T14:05:00.000Z',
          },
          {
            key: 'announce-1',
            state: 'design',
            contentType: 'image/webp',
            byteSize: 220160,
            sha256: 'b'.repeat(64),
            url: '/fliers/plan-announce',
            uploadedAt: '2026-11-18T13:40:00.000Z',
          },
          { key: 'starts-1', state: 'explicit_none' },
        ],
      },
    ],
    revisions: [
      {
        revision: 1,
        status: 'superseded',
        templateId: 'template-1',
        templateRevision: 1,
        madeInForceAt: '2026-10-21T09:10:00.000Z',
        madeInForceBy: 'A. Mensah',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
      {
        revision: 2,
        status: 'cancelled',
        templateId: 'template-1',
        templateRevision: 2,
        madeInForceAt: '2026-11-02T14:20:00.000Z',
        madeInForceBy: 'A. Mensah',
        cancelledAt: '2026-11-09T16:40:00.000Z',
        cancelledBy: 'A. Mensah',
        cancelReason: 'Venue double-booked',
        acknowledgement: null,
      },
      {
        revision: 3,
        status: 'superseded',
        templateId: 'template-1',
        templateRevision: 2,
        madeInForceAt: '2026-11-12T10:05:00.000Z',
        madeInForceBy: 'A. Mensah',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
      {
        revision: 4,
        status: 'in_force',
        templateId: 'template-1',
        templateRevision: 3,
        madeInForceAt: '2026-11-18T14:00:00.000Z',
        madeInForceBy: 'A. Mensah',
        cancelledAt: null,
        cancelledBy: null,
        cancelReason: null,
        acknowledgement: null,
      },
    ],
  },
  // The never-revised state with one ready match (drawing 44): waiting, ready
  // to open. `event-live` is an active event in the register's fixtures.
  'event-live': {
    planId: null,
    eventId: 'event-live',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [PLAN_MATCH_SUNDAY],
    coverage: 'waiting',
    coverageReason: 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
  // `event-2` is the detail specs' own event: it reads the same never-revised,
  // one-ready-match state, so its detail card is honest too.
  'event-2': {
    planId: null,
    eventId: 'event-2',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [PLAN_MATCH_SUNDAY],
    coverage: 'waiting',
    coverageReason: 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
  // The composer captures' plans: the drawings' story on the compose parent, and
  // the same plan with no notices sent (drawing 74's empty tab, whose door is
  // live because a revision is in force on an active event).
  'event-compose': COMPOSE_PLAN,
  'event-compose-empty': {
    ...COMPOSE_PLAN,
    planId: 'plan-event-compose-empty',
    eventId: 'event-compose-empty',
  },
  // The never-revised state on a **draft** event: waiting, ready to open, and
  // the card names the draft as the reason nothing is in force (AC-52). The
  // match is drawing 13 v11's own **Sunday announcement**, so the card's
  // "Matches ... - ready to open" caption is the signed one.
  'event-draft': {
    planId: null,
    eventId: 'event-draft',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [PLAN_MATCH_ANNOUNCEMENT],
    coverage: 'waiting',
    coverageReason: 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
  // The never-revised state with a matching draft head (drawing 44b): waiting,
  // not ready yet.
  'event-period': {
    planId: null,
    eventId: 'event-period',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [
      {
        id: 'template-6',
        name: 'Youth night',
        description: 'Youth reminder',
        archived: false,
        readyRevision: null,
      },
    ],
    coverage: 'waiting',
    coverageReason: 'template_not_ready',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
  // The never-revised state with several ready matches (drawing 44c): waiting,
  // ready to open, and the picker names both heads.
  'event-offerings': {
    planId: null,
    eventId: 'event-offerings',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [
      PLAN_MATCH_SUNDAY,
      {
        id: 'template-2',
        name: 'Communion Week announce',
        description: 'The week’s announcement',
        archived: false,
        readyRevision: 2,
      },
    ],
    coverage: 'waiting',
    coverageReason: 'template_ready_to_open',
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
  // The cancelled shell (drawing 44d): the plan state, never a coverage word.
  'event-cancelled': {
    planId: 'plan-event-cancelled',
    eventId: 'event-cancelled',
    revision: 1,
    status: 'cancelled',
    template: {
      id: 'template-1',
      revision: 1,
      name: 'Sunday reminder',
      description: 'Sunday service run-up',
    },
    matchingTemplates: [PLAN_MATCH_SUNDAY],
    coverage: null,
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [{ revision: 1, designs: [] }],
    revisions: [
      {
        revision: 1,
        status: 'cancelled',
        templateId: 'template-1',
        templateRevision: 1,
        madeInForceAt: '2026-12-02T10:15:00.000Z',
        madeInForceBy: 'A. Mensah',
        cancelledAt: '2026-12-09T16:40:00.000Z',
        cancelledBy: 'A. Mensah',
        cancelReason: 'Service moved to the 23rd, so the 24 Dec notifications are not needed.',
        acknowledgement: null,
      },
    ],
  },
  // No head scope selects the event: uncovered, and no matching template.
  'event-ended': {
    planId: null,
    eventId: 'event-ended',
    revision: 1,
    status: 'not_revised',
    template: null,
    matchingTemplates: [],
    coverage: 'uncovered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [],
    instances: [],
    designSets: [],
    revisions: [],
  },
};

/**
 * Routes are matched by method + path, most specific first. The query string is
 * available to handlers but never part of the key: one fixture serves every
 * window the pages ask for, so no assertion depends on today's date.
 */
function buildRoutes(
  created: Map<string, MemberDetail>,
  createdEvents: Map<string, EventParentItem>,
  parentOverrides: Map<string, EventParentItem>,
  actionStatesEnabled: () => boolean,
  importReplyFor: (commit: ImportCommit) => ImportStubReply | null,
  simulateMintCollision: () => boolean,
  publishDoorScenario: () => PublishDoorScenario,
  recordEventCreate: (body: unknown) => void,
  recordEventPatch: (body: unknown) => void,
  recordWrite: EventWriteRecorder,
  composeState: ComposeStubState,
  triggerPreviewMode: () => 'ack' | 'reach' | 'no-notice',
  openedOccurrence: () => boolean,
  mediaVerifiedAllowed: () => boolean,
  accessCodeHistory: () => boolean,
): readonly RouteEntry[] {
  // The action-state events exist for the capture-state tests; they are opt-in so a
  // session dated today cannot win another surface's "next session" selection.
  const currentEvents = () =>
    actionStatesEnabled() ? [...EVENTS, ...actionStateEvents()] : EVENTS;

  const pledgeState = new Map<string, PledgeItem>(PLEDGES.map((pledge) => [pledge.id, pledge]));
  /**
   * The plan read a publish settled: the publish door writes it (revision 1 in
   * force, or held with its reason) and every later read of that event serves it.
   * The keys are the card's and the door's one query key, so one read answers both.
   */
  const planOverrides = new Map<string, NotificationPlan>();
  const contributionState = new Map<string, ContributionItem>(
    CONTRIBUTIONS.map((contribution) => [contribution.id, contribution]),
  );
  const offeringCountState = new Map<string, OfferingCount>(
    OFFERING_COUNTS.map((count) => [count.id, count]),
  );
  let offeringCountSeq = OFFERING_COUNTS.length;
  const headcountState = new Map<string, Headcount>(
    HEADCOUNTS.map((headcount) => [headcount.id, headcount]),
  );
  let headcountSeq = HEADCOUNTS.length;

  // The occurrence-media portal's per-occurrence state (round 2): the first
  // occurrence of event-1 carries sub-activities and four media items so the
  // signed tab/dialog states are reachable from the existing fixture.
  const OCC = 'event-1@2026-01-04';
  const occurrenceOpenState = new Map<string, Record<string, unknown>>([
    [
      'event-1@2026-01-18',
      {
        occurrenceId: 'event-1@2026-01-18',
        opened: null,
        scheduledFor: '2026-01-18T09:00:00.000Z',
        voided: null,
      },
    ],
  ]);
  const occurrenceSubState = new Map<string, Array<Record<string, unknown>>>([
    [
      OCC,
      [
        {
          id: 'sub-1',
          occurrenceId: OCC,
          name: 'Bible study',
          startTime: '10:00',
          endTime: '11:00',
          status: 'scheduled',
          venue: 'Main auditorium',
          createdBy: 'officer-1',
          createdAt: '2026-01-04T08:30:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T08:30:00.000Z',
          cancelledAt: null,
          cancelledBy: null,
          cancelReason: null,
        },
        {
          id: 'sub-2',
          occurrenceId: OCC,
          name: 'Sermon',
          startTime: '11:00',
          endTime: null,
          status: 'cancelled',
          venue: 'Main auditorium',
          createdBy: 'officer-1',
          createdAt: '2026-01-04T08:35:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T08:40:00.000Z',
          cancelledAt: '2026-01-04T08:40:00.000Z',
          cancelledBy: 'officer-1',
          cancelReason: 'Preacher delayed',
        },
      ],
    ],
  ]);
  const occurrenceMediaState = new Map<string, Array<Record<string, unknown>>>([
    [
      OCC,
      [
        {
          id: 'media-1',
          occurrenceId: OCC,
          subActivityId: null,
          subActivityName: null,
          kind: 'link',
          title: 'Watch the service',
          description: null,
          status: 'published',
          visibleUntil: null,
          allowVerifiedAnonymous: false,
          token: '1'.repeat(32),
          shortToken: '4b7d2e9a0c',
          url: `/m/${'1'.repeat(32)}`,
          shortUrl: 'https://bit.ly/4b7d2e9a0c',
          revision: 2,
          content: {
            linkUrl: 'https://live.example/service',
            contentType: null,
            byteSize: null,
            sha256: null,
          },
          postedAt: '2026-01-04T09:35:00.000Z',
          postedBy: 'officer-1',
          withdrawnAt: null,
          withdrawnBy: null,
          withdrawReason: null,
          copiedFromItemId: null,
          createdBy: 'officer-1',
          createdAt: '2026-01-04T08:30:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T09:35:00.000Z',
        },
        {
          id: 'media-2',
          occurrenceId: OCC,
          subActivityId: 'sub-1',
          subActivityName: 'Bible study',
          kind: 'pdf',
          title: 'Bible study notes — Week 3',
          description: null,
          status: 'published',
          visibleUntil: '2026-01-11T23:59:59.000Z',
          allowVerifiedAnonymous: false,
          token: '2'.repeat(32),
          shortToken: '9c1e222222',
          url: `/m/${'2'.repeat(32)}`,
          shortUrl: 'https://bit.ly/9c1e222222',
          revision: 1,
          content: {
            linkUrl: null,
            contentType: 'application/pdf',
            byteSize: 98304,
            sha256: null,
          },
          postedAt: '2026-01-04T10:04:00.000Z',
          postedBy: 'officer-1',
          withdrawnAt: null,
          withdrawnBy: null,
          withdrawReason: null,
          copiedFromItemId: null,
          createdBy: 'officer-1',
          createdAt: '2026-01-04T08:40:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T10:04:00.000Z',
        },
        {
          id: 'media-3',
          occurrenceId: OCC,
          subActivityId: null,
          subActivityName: null,
          kind: 'pdf',
          title: 'Order of service',
          description: null,
          status: 'draft',
          visibleUntil: null,
          allowVerifiedAnonymous: false,
          token: '3'.repeat(32),
          shortToken: '9c1e4a7b2d',
          url: `/m/${'3'.repeat(32)}`,
          shortUrl: 'https://bit.ly/9c1e4a7b2d',
          revision: 1,
          content: {
            linkUrl: null,
            contentType: 'application/pdf',
            byteSize: 219136,
            sha256: null,
          },
          postedAt: null,
          postedBy: null,
          withdrawnAt: null,
          withdrawnBy: null,
          withdrawReason: null,
          copiedFromItemId: null,
          createdBy: 'officer-1',
          createdAt: '2026-01-04T08:45:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T08:45:00.000Z',
        },
      ],
    ],
  ]);
  // Verified anonymous access (round B): the occurrence's access-code history,
  // newest first. Empty until a test issues a code; the read never errors.
  const occurrenceAccessCodeState = new Map<string, Array<Record<string, unknown>>>();
  let accessCodeSeq = 0;
  let verifiedAccessSeeded = false;
  /**
   * Opt-in capture seed for the Media tab's verified-access states (54-58).
   * `mediaVerifiedAllowed` cuts the seeded rows to the allowed state (the two
   * live items allowed, the draft off, plus a withdrawn read-only row);
   * `accessCodeHistory` seeds the active / expired / voided history the panel
   * and the history dialog draw (hints 48***1, 73***6, 21***9). Neither default
   * changes the rows or the empty code list other tests rely on.
   */
  function ensureVerifiedAccessSeed(): void {
    if (verifiedAccessSeeded) return;
    const allowedMedia = mediaVerifiedAllowed();
    const history = accessCodeHistory();
    if (!allowedMedia && !history) return;
    verifiedAccessSeeded = true;
    if (allowedMedia) {
      const items = occurrenceMediaState.get(OCC) ?? [];
      const allowed: Array<Record<string, unknown>> = items.map((item) => {
        if (item.id === 'media-1') {
          return {
            ...item,
            title: 'Watch the evening service',
            description: 'Opens at 17:30. The recording stays here for a week.',
            allowVerifiedAnonymous: true,
          };
        }
        if (item.id === 'media-2') return { ...item, allowVerifiedAnonymous: true };
        return { ...item, allowVerifiedAnonymous: false };
      });
      allowed.push({
        id: 'media-4',
        occurrenceId: OCC,
        subActivityId: null,
        subActivityName: null,
        kind: 'link',
        title: "Last week's stream",
        description: null,
        status: 'withdrawn',
        visibleUntil: null,
        allowVerifiedAnonymous: false,
        token: '4'.repeat(32),
        shortToken: '7a2b3c4d5e',
        url: `/m/${'4'.repeat(32)}`,
        shortUrl: 'https://bit.ly/7a2b3c4d5e',
        revision: 1,
        content: {
          linkUrl: 'https://live.example/last-week',
          contentType: null,
          byteSize: null,
          sha256: null,
        },
        postedAt: '2025-12-28T09:32:00.000Z',
        postedBy: 'officer-1',
        withdrawnAt: '2026-01-03T17:32:00.000Z',
        withdrawnBy: 'officer-1',
        withdrawReason: 'stale link',
        copiedFromItemId: null,
        createdBy: 'officer-1',
        createdAt: '2025-12-28T09:30:00.000Z',
        updatedBy: 'officer-1',
        updatedAt: '2026-01-03T17:32:00.000Z',
      });
      occurrenceMediaState.set(OCC, allowed);
    }
    if (history) {
      occurrenceAccessCodeState.set(OCC, [
        {
          id: 'code-active',
          occurrenceId: OCC,
          status: 'active',
          issuedBy: 'Ama Mensah',
          issuedAt: '2026-01-04T09:00:00.000Z',
          expiresAt: '2026-01-04T11:00:00.000Z',
          voidedAt: null,
          voidedBy: null,
          voidReason: null,
          redemptionCount: 37,
          lastRedeemedAt: '2026-01-04T09:11:00.000Z',
          codeHint: '48***1',
        },
        {
          id: 'code-expired',
          occurrenceId: OCC,
          status: 'expired',
          issuedBy: 'Yaw Owusu',
          issuedAt: '2026-01-04T00:42:00.000Z',
          expiresAt: '2026-01-04T03:30:00.000Z',
          voidedAt: null,
          voidedBy: null,
          voidReason: null,
          redemptionCount: 4,
          lastRedeemedAt: '2026-01-04T03:28:00.000Z',
          codeHint: '73***6',
        },
        {
          id: 'code-voided',
          occurrenceId: OCC,
          status: 'voided',
          issuedBy: 'Ama Mensah',
          issuedAt: '2026-01-03T09:30:00.000Z',
          expiresAt: '2026-01-04T11:00:00.000Z',
          voidedAt: '2026-01-04T00:40:00.000Z',
          voidedBy: 'Yaw Owusu',
          voidReason: 'Shared in the wrong group chat',
          redemptionCount: 12,
          lastRedeemedAt: '2026-01-03T12:34:00.000Z',
          codeHint: '21***9',
        },
      ]);
    }
  }
  function occurrenceOpenFor(occurrenceId: string): Record<string, unknown> {
    if (openedOccurrence() && occurrenceId === OCC) {
      return {
        occurrenceId,
        opened: {
          id: 'open-1',
          openedAt: '2026-01-04T09:04:00.000Z',
          openedBy: 'officer-1',
          scheduled: false,
          scheduledFor: null,
        },
        scheduledFor: null,
        voided: null,
      };
    }
    return (
      occurrenceOpenState.get(occurrenceId) ?? {
        occurrenceId,
        opened: null,
        scheduledFor: null,
        voided: null,
      }
    );
  }
  function triggerPreviewFor(occurrenceId: string, kind: string): Record<string, unknown> {
    const occurrenceDate = occurrenceId.split('@')[1] ?? '2026-01-04';
    if (triggerPreviewMode() === 'no-notice') {
      return {
        kind,
        occurrenceId,
        occurrenceDate,
        willNotify: false,
        reason: 'no_plan',
        projected: {
          recipients: 0,
          channels: { email: 0, sms: 0, whatsapp: 0 },
        },
        smsReach: 0,
        smsConfirmThreshold: 100,
        acknowledgementRequired: false,
        smsBodyPresent: false,
        kindSuppressed: false,
        smsSuppressed: false,
        message: 'No trigger notice will send.',
      };
    }
    return {
      kind,
      occurrenceId,
      occurrenceDate,
      willNotify: true,
      reason: null,
      projected: {
        recipients: 150,
        channels: { email: 97, sms: 128, whatsapp: 54 },
      },
      smsReach: 128,
      smsConfirmThreshold: 100,
      acknowledgementRequired: triggerPreviewMode() === 'ack',
      smsBodyPresent: true,
      kindSuppressed: false,
      smsSuppressed: false,
      message:
        triggerPreviewMode() === 'ack'
          ? '128 members will be notified.'
          : 'A trigger notice will send to 150 recipients.',
    };
  }

  /**
   * The close a test just recorded, per event id: the action-state pair's parent read has to show the
   * `ended` capture or the row and the panel would keep offering a capture the API now refuses.
   */
  const closedCaptures = new Map<string, string>();

  /**
   * FR-78's write actions mutate per-test state: a value added, edited, linked or
   * unlinked must show up in the next detail read, or the invalidate-and-refetch
   * the dialog relies on would prove nothing.
   */
  const contactState = new Map<string, MemberContact[]>(
    [...DETAILS].map(([memberNo, detail]) => [memberNo, [...detail.contacts]]),
  );

  /** FR-42c: a custom audience created through the dialog reads back in the picker. */
  const createdAudiences = new Map<string, AudienceItem>();

  /** The API's uniqueness key, mirrored: email compares lower-cased, phones by digits. */
  const matchesValue = (row: MemberContact, value: string) =>
    contactKey(row.kind, value) === contactKey(row.kind, row.value);

  /**
   * FR-42e: the detail's writes must be visible to the refetch the page makes,
   * or the invalidate-and-refetch would prove nothing. A write stores the whole
   * parent it produced; every read recomputes the window summary from it.
   */
  const currentParent = (eventId: string): EventParentItem | null => {
    const base = parentForId(eventId, '', '', createdEvents, parentOverrides);
    if (!base) return null;
    return parentForId(
      eventId,
      base.startDate,
      base.endDate ?? base.startDate,
      createdEvents,
      parentOverrides,
    );
  };

  const storeParent = (parent: EventParentItem): void => {
    parentOverrides.set(parent.id, parent);
  };

  /** The recurrence a recurrence write answers with, or the refusal it earns. */
  const recurrenceOfParent = (
    current: EventParentItem,
  ): { readonly recurrence: EventRecurrence } | { readonly refusal: GatewayReply } => {
    if (current.status === 'archived') {
      return { refusal: codedProblem(409, 'status', 'An archived event is read-only') };
    }
    if (!current.recurrence) {
      return {
        refusal: codedProblem(
          409,
          'recurrence',
          'This event records its dates by hand, so it has no recurrence to change',
        ),
      };
    }
    return { recurrence: current.recurrence };
  };

  /** FR-46/FR-75: the notification template's own state, so a write is visible to the refetch. */
  const templateState = new Map<string, NotificationTemplateDetail>([
    ['template-1', notificationTemplateDetail()],
    ['template-triggers', notificationTriggerTemplateDetail()],
  ]);
  let templateSeq = 0;

  const currentTemplate = (id: string): NotificationTemplateDetail | null =>
    templateState.get(id) ?? null;

  /**
   * The Reasons page's writes round-trip (round `notifications-reasons-page`):
   * the fixture seeds the catalogue, a create/edit/retire stores it, and the next
   * list reads it back. The usage counts stay the fixture's - a stub write never
   * sends a notice - so the head meta's numbers do not drift between captures.
   */
  const reasonState = new Map<string, NotificationChangeReason>(
    CHANGE_REASONS_FIXTURE.reasons.map((reason) => [reason.id, reason]),
  );
  let reasonSeq = 0;
  const reasonList = (): {
    reasons: readonly NotificationChangeReason[];
    fromScratchCount: number;
  } => ({
    reasons: [...reasonState.values()].sort(changeReasonOrder),
    fromScratchCount: CHANGE_REASONS_FIXTURE.fromScratchCount,
  });

  return [
    // --- Notifications (FR-49, FR-77, FR-87) --------------------------------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-defaults$/,
      handle: () => reply(NOTIFICATION_DEFAULTS),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates$/,
      handle: (call) => {
        // `q` is the landing's only query: chips filter client-side. `state` is
        // part of the contract but the landing never sends it.
        const needle = call.search.get('q')?.toLowerCase();
        const items = NOTIFICATION_TEMPLATE_ROWS.filter((row) => {
          const state = templateState.get(row.id);
          const current =
            state === undefined
              ? row
              : {
                  ...row,
                  name: state.name,
                  description: state.description,
                  state: state.archivedAt
                    ? ('archived' as const)
                    : state.headRevision.state === 'ready'
                      ? ('ready' as const)
                      : ('draft' as const),
                  archivedAt: state.archivedAt,
                };
          if (!needle) return true;
          return `${current.name} ${current.description}`.toLowerCase().includes(needle);
        });
        return reply({ items, total: items.length });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-templates$/,
      handle: (call) => {
        const body = asRecord(call.body);
        templateSeq += 1;
        const id = `template-new-${templateSeq}`;
        const created = notificationTemplateDetail({
          id,
          name: text(body.name),
          description: text(body.description),
          revisionCount: 1,
          headRevision: notificationTemplateRevision({
            revision: 1,
            state: 'draft',
            scope: (asRecord(body.scope).include === undefined
              ? { include: [], exclude: [] }
              : body.scope) as NotificationTemplateDetail['headRevision']['scope'],
            schedule: [],
            content: { kinds: {} },
            publishedBy: null,
            publishedAt: null,
          }),
          readyRevision: null,
          revisions: [],
        });
        templateState.set(id, created);
        return reply(created, 201, { ETag: NOTIFICATION_TEMPLATE_ETAG });
      },
    },
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)$/,
      handle: (call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        const ifMatch = call.headers['if-match'] ?? '';
        if (!ifMatch) {
          return codedProblem(422, 'if_match_required', 'If-Match is required to save a revision');
        }
        if (ifMatch !== NOTIFICATION_TEMPLATE_ETAG) {
          return codedProblem(
            409,
            'template_revision_stale',
            'The draft moved past the token in If-Match; read it again before saving',
          );
        }
        const body = asRecord(call.body);
        const nextRevision = current.headRevision.revision + 1;
        // The save adds the draft's 2-day reminder: the frozen revisions keep the
        // older schedule, so the publish consequence takes AC-92's Revise branch.
        const draft = notificationTemplateRevision({
          ...current.headRevision,
          revision: nextRevision,
          state: 'draft',
          scope: body.scope as NotificationTemplateDetail['headRevision']['scope'],
          schedule: [
            ...current.headRevision.schedule,
            {
              slotId: 'slot_reminder_2',
              kind: 'reminder',
              anchor: 'event_start',
              offsetMinutes: -2880,
            },
          ],
          content: body.content as NotificationTemplateDetail['headRevision']['content'],
          publishedBy: null,
          publishedAt: null,
          publishSummary: null,
          publishReason: null,
        });
        const saved = notificationTemplateDetail({
          ...current,
          name: text(body.name) || current.name,
          description: text(body.description) || current.description,
          revisionCount: nextRevision,
          updatedAt: FIXED_INSTANT,
          headRevision: draft,
          revisions: [draft, ...current.revisions],
        });
        templateState.set(saved.id, saved);
        return reply(saved, 200, { ETag: NOTIFICATION_TEMPLATE_ETAG });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/publish$/,
      handle: (call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        // A head already ready is the idempotent repeat: the carried reason and
        // token are ignored (FR-87).
        if (current.headRevision.state === 'ready') {
          return reply(current, 200, { ETag: NOTIFICATION_TEMPLATE_ETAG });
        }
        const body = asRecord(call.body);
        const reason = text(body.publishReason).trim();
        if (!reason) return codedProblem(422, 'reason_required', 'publishReason is required');
        if (reason.length > 500) {
          return codedProblem(422, 'reason_too_long', 'publishReason is too long');
        }
        const ifMatch = call.headers['if-match'] ?? '';
        if (!ifMatch) {
          return codedProblem(422, 'if_match_required', 'If-Match is required to publish');
        }
        if (ifMatch !== NOTIFICATION_TEMPLATE_ETAG) {
          return codedProblem(409, 'template_revision_stale', 'The draft moved');
        }
        const ready = {
          ...current.headRevision,
          state: 'ready' as const,
          publishSummary: PUBLISH_SUMMARY_TEXT,
          publishReason: reason,
          publishedBy: 'officer-1',
          publishedAt: FIXED_INSTANT,
        };
        const published = notificationTemplateDetail({
          ...current,
          updatedAt: FIXED_INSTANT,
          headRevision: ready,
          readyRevision: ready,
          revisions: current.revisions.map((row) =>
            row.revision === ready.revision
              ? ready
              : row.state === 'ready'
                ? { ...row, state: 'superseded' as const }
                : row,
          ),
        });
        templateState.set(published.id, published);
        return reply(published, 200, { ETag: NOTIFICATION_TEMPLATE_ETAG });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/publish-preview$/,
      handle: (_call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        if (current.headRevision.state !== 'draft') {
          return codedProblem(
            409,
            'template_not_draft',
            'The head revision is not a draft; there is nothing to publish',
          );
        }
        const counts =
          id === 'template-1'
            ? [
                { revision: 3, count: 3 },
                { revision: 2, count: 1 },
              ]
            : [];
        return reply({
          templateId: id,
          draftRevision: current.headRevision.revision,
          baselineRevision: current.readyRevision?.revision ?? null,
          unchanged: false,
          summary: PUBLISH_SUMMARY_TEXT,
          sections: PUBLISH_SUMMARY_SECTIONS,
          inForce: {
            total: counts.reduce((total, entry) => total + entry.count, 0),
            byRevision: counts,
          },
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/archive$/,
      handle: (_call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        const archived = notificationTemplateDetail({
          ...current,
          archivedAt: current.archivedAt ?? FIXED_INSTANT,
          archivedBy: current.archivedBy ?? 'officer-1',
        });
        templateState.set(archived.id, archived);
        return reply(archived, 200, { ETag: NOTIFICATION_TEMPLATE_ETAG });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/events$/,
      handle: (_call, [id]) => {
        if (!currentTemplate(id!)) return problem(404, `Template ${id} was not found`);
        return reply(NOTIFICATION_TEMPLATE_EVENTS);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/preview$/,
      handle: (call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        const sampleEventId = call.search.get('sampleEventId') ?? undefined;
        // A named sample the scope does not select is refused by name (FR-78).
        // The composer's own capture subjects are known parents, so the plan
        // page's frozen counts read answers for them too; the preview payload's
        // numbers are this fixture's own.
        if (
          sampleEventId &&
          !NOTIFICATION_TEMPLATE_EVENTS.items.some((event) => event.id === sampleEventId) &&
          !COMPOSE_SAMPLE_IDS.includes(sampleEventId)
        ) {
          return codedProblem(
            422,
            'validation_error',
            `sampleEventId ${sampleEventId} is not selected by this template`,
          );
        }
        const requested = Number(call.search.get('revision') ?? '');
        const revision =
          Number.isInteger(requested) && requested > 0 ? requested : current.headRevision.revision;
        if (revision > current.headRevision.revision) {
          return codedProblem(
            422,
            'template_revision_not_found',
            `revision ${revision} does not exist`,
          );
        }
        const preview = notificationTemplatePreview({ sampleEventId, revision });
        return reply(
          id === 'template-triggers' ? { ...preview, triggers: TRIGGER_PREVIEW_BLOCKS } : preview,
        );
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)\/in-force$/,
      handle: (_call, [id]) => {
        if (!currentTemplate(id!)) return problem(404, `Template ${id} was not found`);
        return reply(
          id === 'template-1'
            ? NOTIFICATION_TEMPLATE_IN_FORCE
            : { items: [], total: 0, olderRevisionCount: 0 },
        );
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-templates\/([^/]+)$/,
      handle: (_call, [id]) => {
        const current = currentTemplate(id!);
        if (!current) return problem(404, `Template ${id} was not found`);
        return reply(current, 200, { ETag: NOTIFICATION_TEMPLATE_ETAG });
      },
    },
    // --- The plans surfaces (round `notifications-plans-port`) ---------------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-plans$/,
      handle: (call) => {
        // The search resolves server-side; the state chips are the client's.
        const needle = call.search.get('q')?.trim().toLowerCase();
        const items = needle
          ? NOTIFICATION_PLAN_ROWS.filter((row) => row.eventName.toLowerCase().includes(needle))
          : NOTIFICATION_PLAN_ROWS;
        return reply({ items, total: items.length });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan$/,
      handle: (_call, [eventId]) => {
        const plan =
          planOverrides.get(eventId!) ??
          (eventId === PUBLISH_DOOR_EVENT_ID
            ? publishDoorPlan(eventId!, publishDoorScenario())
            : NOTIFICATION_PLANS[eventId!]);
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        return reply(plan);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/deliveries$/,
      handle: (_call, [eventId]) => {
        if (eventId !== 'event-1') return reply({ items: [] });
        return reply({ items: PLAN_DELIVERY_ROWS });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/change-notices$/,
      handle: (_call, [eventId]) => {
        if (eventId !== 'event-1' && eventId !== 'event-compose') return reply({ notices: [] });
        return reply(PLAN_CHANGE_NOTICES_FIXTURE);
      },
    },
    // The composer's reason catalogue (drawing 31's dropdown; 72's empty state)
    // and the Reasons page's writes (drawings 50, 51, 75).
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-change-reasons$/,
      handle: () => {
        if (composeState.reasonsReadFailure) {
          return problem(503, 'The reason catalogue is temporarily unavailable');
        }
        if (composeState.emptyReasons) return reply({ reasons: [], fromScratchCount: 0 });
        if (composeState.drawingReasons) {
          return reply({
            // A drawing row an editor capture saved reads back from the store,
            // so the story's table shows what the write stored.
            reasons: composeState.drawingReasons.map((row) => reasonState.get(row.id) ?? row),
            fromScratchCount: CHANGE_REASONS_DRAWING_50.fromScratchCount,
          });
        }
        return reply(reasonList());
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-change-reasons$/,
      handle: (call) => {
        const parsed = changeReasonInput(call.body);
        if (!parsed.ok) return parsed.reply;
        reasonSeq += 1;
        const created: NotificationChangeReason = {
          id: `reason-created-${String(reasonSeq)}`,
          label: parsed.input.label,
          about: parsed.input.about,
          content: parsed.input.content,
          usedInCount: 0,
          retiredAt: null,
          createdBy: 'A. Mensah',
          createdAt: REASON_WRITE_AT,
          updatedBy: 'A. Mensah',
          updatedAt: REASON_WRITE_AT,
        };
        reasonState.set(created.id, created);
        return reply(created, 201);
      },
    },
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/notification-change-reasons\/([^/]+)$/,
      handle: (call, [id]) => {
        // The drawing-50 story is a read story; an editor capture that saves one
        // of its rows edits the row it read, so the row is found in the story.
        const existing =
          reasonState.get(id!) ??
          (id?.startsWith('reason-d50-')
            ? CHANGE_REASONS_DRAWING_50.reasons.find((row) => row.id === id)
            : undefined);
        if (!existing) {
          return codedProblem(404, 'reason_not_found', 'The reason was not found');
        }
        const parsed = changeReasonInput(call.body);
        if (!parsed.ok) return parsed.reply;
        const edited: NotificationChangeReason = {
          ...existing,
          label: parsed.input.label,
          about: parsed.input.about,
          content: parsed.input.content,
          updatedBy: 'A. Mensah',
          updatedAt: REASON_WRITE_AT,
        };
        reasonState.set(edited.id, edited);
        return reply(edited);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-change-reasons\/([^/]+)\/retire$/,
      handle: (_call, [id]) => {
        const existing = reasonState.get(id!);
        if (!existing) {
          return codedProblem(404, 'reason_not_found', 'The reason was not found');
        }
        // Retired, never deleted, and a second retire keeps the first instant.
        const retired: NotificationChangeReason = {
          ...existing,
          retiredAt: existing.retiredAt ?? REASON_WRITE_AT,
          updatedBy: 'A. Mensah',
          updatedAt: REASON_WRITE_AT,
        };
        reasonState.set(retired.id, retired);
        return reply(retired);
      },
    },
    // The draft write: validate, render with the sample recipient, store nothing
    // (FR-83). The etag moves per write, so a stale review's re-PUT answers fresh.
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/change-notice-draft$/,
      handle: (call) => {
        composeState.etag += 1;
        return composeDraftAnswer(call.body, composeState.etag, [...reasonState.values()]);
      },
    },
    // The send: idempotent on the draft id. A capture can make the next send
    // answer `409 compose_stale`, which is drawing 73's state.
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/change$/,
      handle: (call, [eventId]) => {
        if (composeState.staleSend) {
          composeState.staleSend = false;
          return codedProblem(
            409,
            'compose_stale',
            'A rendered fact moved since this notice was composed; compose it again',
          );
        }
        composeState.lastSend = call.body;
        return reply(
          {
            noticeId: `notice-${String(eventId)}-1`,
            created: true,
            instance: { id: `instance-${String(eventId)}-1`, status: 'fanning_out' },
          },
          201,
        );
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/designs\/([^/]+)\/reach$/,
      handle: (_call, [eventId]) => {
        if (eventId !== 'event-1') return reply({ futureSendCount: 0 });
        return reply({ futureSendCount: 2 });
      },
    },
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/designs\/([^/]+)$/,
      handle: (call, [eventId]) => {
        const plan = NOTIFICATION_PLANS[eventId!];
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        // The marker write is a JSON body; the image write is the capture's own
        // refusal path (state 64), so it never parses WebP bytes.
        if ((call.headers['content-type'] ?? '').includes('application/json')) {
          return reply({ ...plan, revision: plan.revision + 1 }, 201);
        }
        return codedProblem(
          422,
          'unsupported_flier',
          'The design is animated; upload a still image',
        );
      },
    },
    {
      method: 'DELETE',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/designs\/([^/]+)$/,
      handle: (_call, [eventId]) => {
        const plan = NOTIFICATION_PLANS[eventId!];
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        return reply({ ...plan, revision: plan.revision + 1 });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/revisions$/,
      handle: (call, [eventId]) => {
        const body = asRecord(call.body);
        const plan = NOTIFICATION_PLANS[eventId!];
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        return reply({
          ...plan,
          revision: plan.revision + 1,
          status: 'in_force',
          coverage: 'covered',
          coverageReason: null,
          acknowledgement:
            typeof body.acknowledgement === 'object' && body.acknowledgement !== null
              ? body.acknowledgement
              : null,
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/re-freeze$/,
      handle: (_call, [eventId]) => {
        const plan = NOTIFICATION_PLANS[eventId!];
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        return reply({ ...plan, revision: plan.revision + 1 });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-plan\/cancel$/,
      handle: (call, [eventId]) => {
        const body = asRecord(call.body);
        const reason = text(body.reason);
        if (!reason.trim()) {
          return problem(422, 'A cancellation reason is required');
        }
        const plan = NOTIFICATION_PLANS[eventId!];
        if (!plan) return problem(404, `Event ${eventId} was not found`);
        return reply({
          planId: plan.planId ?? 'plan-event-1',
          revision: plan.revision,
          status: 'cancelled',
          cancelledAt: '2026-12-06T07:00:00.000Z',
          cancelledInstances: 2,
          cancelReason: reason,
          cancelledNotices: [],
        });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/notification-suppressions$/,
      handle: (_call, [eventId]) => {
        if (
          eventId !== 'event-1' &&
          eventId !== 'event-compose' &&
          eventId !== 'event-compose-empty'
        ) {
          return reply({ suppressions: [] });
        }
        return reply({
          suppressions: [
            {
              id: `suppression-sms-${String(eventId)}`,
              eventId: String(eventId),
              axis: 'channel',
              kind: null,
              positionInKind: null,
              channel: 'sms',
              note: 'SMS budget this month',
              createdBy: 'A. Mensah',
              createdAt: '2026-12-02T14:02:00.000Z',
              revokedBy: null,
              revokedAt: null,
            },
          ],
        });
      },
    },
    // --- Mutes & blocks (N-12, FR-44, FR-50) --------------------------------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-preferences$/,
      handle: () => reply({ items: preferenceRows() }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/notification-settings$/,
      handle: (_call, [memberNo]) => {
        const fixture = MEMBER_NOTIFICATION_SETTINGS_FIXTURES[memberNo!];
        if (fixture) return reply(fixture);
        const rows = preferenceRows().filter((row) => row.memberNo === memberNo);
        const first = rows[0];
        if (!first) return problem(404, `Member ${memberNo} was not found`);
        return reply({
          memberNo: first.memberNo,
          displayName: first.displayName,
          cadence: 'all',
          updatedAt: null,
          mutes: rows.filter((row) => row.kind !== 'channel_block'),
          blocks: rows.filter((row) => row.kind === 'channel_block'),
        });
      },
    },
    // --- Deliveries (FR-49, FR-51, FR-52, FR-53) ----------------------------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-summary$/,
      handle: () => reply(NOTIFICATION_SUMMARY_FIXTURE),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/notification-deliveries$/,
      handle: (call) => {
        const status = call.search.get('status');
        const source =
          status === 'failed' || status === 'retryable'
            ? FAILED_DELIVERY_FIXTURES
            : GRID_DELIVERIES;
        return reply({
          items: matchingDeliveryRows(source, call.search).map(deliveryRowPayload),
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-deliveries\/retry$/,
      handle: (call) => {
        const body = asRecord(call.body);
        const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
        const results = ids.map((id) => {
          const row = [
            ...GRID_DELIVERIES,
            ...MEMBER_DELIVERY_FIXTURES,
            ...FAILED_DELIVERY_FIXTURES,
          ].find((candidate) => candidate.id === id);
          if (!row) return { id, outcome: 'refused', reason: 'not_found' };
          if (row.status !== 'failed') {
            return { id, outcome: 'refused', reason: 'delivery_not_failed' };
          }
          if (row.lastErrorCode !== 'transport_unavailable') {
            return { id, outcome: 'refused', reason: 'delivery_not_retryable' };
          }
          return { id, outcome: 'retried', reason: null };
        });
        const retried = results.filter((result) => result.outcome === 'retried').length;
        return reply({ retried, refused: results.length - retried, results });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-deliveries\/([^/]+)\/retry$/,
      handle: (_call, [id]) => {
        const row = [...GRID_DELIVERIES, ...MEMBER_DELIVERY_FIXTURES].find(
          (candidate) => candidate.id === id,
        );
        if (!row || row.status !== 'failed' || row.lastErrorCode !== 'transport_unavailable') {
          return codedProblem(409, 'delivery_not_retryable', 'The delivery cannot be retried');
        }
        return reply({ ...deliveryRowPayload(row), status: 'pending', attempts: row.attempts + 1 });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-deliveries\/([^/]+)\/replay$/,
      handle: (_call, [id]) => {
        const row = [...GRID_DELIVERIES, ...MEMBER_DELIVERY_FIXTURES].find(
          (candidate) => candidate.id === id,
        );
        if (!row || row.status !== 'sent') {
          return codedProblem(409, 'replay_not_valid', 'The delivery cannot be replayed');
        }
        return reply(
          {
            ...deliveryRowPayload(row),
            id: `${row.id}-replay`,
            replayOf: row.id,
            status: 'pending',
            sentAt: null,
            createdAt: '2026-11-26T15:00:00.000Z',
          },
          201,
        );
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/notification-digest$/,
      handle: () =>
        reply({
          recipient: 'o•••@example.test',
          failureCount: 16,
          sentAt: '2026-11-26T15:00:00.000Z',
        }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/notifications$/,
      handle: (call, [memberNo]) => {
        const messages = MEMBER_INBOX_FIXTURES[memberNo!] ?? [];
        const limit = Number(call.search.get('limit') ?? '50');
        const cursor = call.search.get('cursor');
        const page = cursor ? [] : messages.slice(0, limit);
        return reply({
          items: page,
          pendingCount: messages.filter((message) => message.readAt === null).length,
          ...(limit >= 50 && !cursor && messages.length > 0
            ? { nextCursor: 'member-inbox-more' }
            : {}),
        });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/notification-deliveries$/,
      handle: (call, [memberNo]) => {
        const rows = MEMBER_DELIVERY_FIXTURES.filter((row) => row.memberNo === memberNo).sort(
          (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
        );
        const source = call.search.get('status') ? matchingDeliveryRows(rows, call.search) : rows;
        const cursor = call.search.get('cursor');
        const start = cursor?.startsWith('member-page-') ? Number(cursor.slice(12)) : 0;
        const page = cursor ? [] : source.slice(start, start + 50);
        const next = !cursor && source.length > 0 ? `member-page-${start + 50}` : undefined;
        return reply({
          items: page.map(deliveryRowPayload),
          ...(next ? { nextCursor: next } : {}),
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/notification-mutes$/,
      handle: (call, [memberNo]) => {
        const body = asRecord(call.body);
        const kinds = Array.isArray(body.kinds) ? (body.kinds as string[]) : null;
        if (body.scopeType === 'period' && kinds) {
          return codedProblem(
            422,
            'invalid_mute_narrowing',
            'kinds narrow an event mute only, and this mute covers a period',
          );
        }
        if (kinds && kinds.length === 0) {
          return codedProblem(422, 'invalid_kinds', 'kinds must name at least one kind');
        }
        const created: PreferenceRow = {
          id: `pref-created-${preferenceSeq++}`,
          kind: body.scopeType === 'period' ? 'period_mute' : 'event_mute',
          memberNo: memberNo!,
          displayName: memberNameFor(memberNo!),
          ...memberIdentityFor(memberNo!),
          scopeId: text(body.scopeId),
          scope: body.scopeType === 'period' ? 'Communion Week' : 'Sunday Service',
          channel: null,
          kinds: kinds && kinds.length > 0 ? (kinds as PreferenceRow['kinds']) : null,
          expiresAt: '2027-01-09T09:00:00.000Z',
          source: 'admin',
        };
        createdPreferences.push(created);
        return reply(created, 201);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/channel-blocks$/,
      handle: (call, [memberNo]) => {
        const body = asRecord(call.body);
        const created: PreferenceRow = {
          id: `pref-created-${preferenceSeq++}`,
          kind: 'channel_block',
          memberNo: memberNo!,
          displayName: memberNameFor(memberNo!),
          ...memberIdentityFor(memberNo!),
          scopeId: null,
          scope: null,
          channel: (text(body.channel) || 'sms') as PreferenceRow['channel'],
          kinds: null,
          expiresAt: '2027-01-09T09:00:00.000Z',
          source: 'admin',
        };
        createdPreferences.push(created);
        return reply(created, 201);
      },
    },
    {
      method: 'POST',
      pattern:
        /^\/gateway\/v1\/members\/([^/]+)\/(notification-mutes|channel-blocks)\/([^/]+)\/revoke$/,
      handle: (_call, [memberNo, _scope, id]) => {
        const row = preferenceRows().find((candidate) => candidate.id === id);
        if (!row) return problem(404, `Preference ${id} was not found`);
        if (row.memberNo !== memberNo) return problem(404, `Preference ${id} was not found`);
        // The stub lifts every row once; a second lift is the `409` the dialog
        // reports (FR-50).
        if (liftedPreferences.has(id)) {
          return codedProblem(
            409,
            'preference_not_live',
            'The mute has already been lifted, so there is nothing to lift',
          );
        }
        liftedPreferences.add(id);
        revokedPreferences.push({ ...row, id });
        return reply({ ...row, revokedAt: FIXED_INSTANT, revokedBy: 'officer-1' });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members$/,
      handle: (call) => {
        // MR-40: the guardian picker's own projection, not a member page.
        if (call.search.get('guardianEligible') === 'true') {
          return reply({ items: GUARDIAN_CANDIDATES });
        }
        // FR-79/FR-78: the explicit `contact` filter matches owners and linkers
        // alike; the `linked` flag is what tells them apart in the dialog.
        const contact = call.search.get('contact')?.trim();
        if (!contact) return reply({ items: MEMBERS });
        const items = MEMBERS.filter((member) =>
          (contactState.get(member.memberNo) ?? []).some((row) => matchesValue(row, contact)),
        );
        return reply({ items });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/members$/,
      handle: (call) => {
        const detail = createdDetail(call.body);
        if (!detail.memberNo) return problem(422, 'memberNo is required');
        if (created.has(detail.memberNo) || DETAILS.has(detail.memberNo)) {
          return problem(409, `A member with number ${detail.memberNo} already exists`);
        }
        // The create is atomic: a value another member owns fails it before anything is written,
        // and the 409 names the value so the form can put it against that field (FR-29a).
        for (const contact of detail.contacts) {
          if (OWNED_CONTACT_VALUES.has(contactKey(contact.kind, contact.value))) {
            return problem(409, `Contact value "${contact.value}" already belongs to a member`);
          }
        }
        created.set(detail.memberNo, detail);
        return reply(detail, 201, { Location: `/v1/members/${detail.memberNo}` });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/shepherding$/,
      handle: (_call, [memberNo]) => {
        const detail = DETAILS.get(memberNo!);
        if (!detail) return problem(404, `Member ${memberNo} was not found`);
        // The shepherd is keyed on the member asked for, not served to every member: a dialog that
        // reads the wrong member number gets `shepherd: null` and its assertion fails. M-1002 is the
        // only member whose fixture entry names one.
        return reply({
          ...MEMBER_SHEPHERDING,
          memberNo: detail.memberNo,
          name: detail.firstName,
          shepherd: memberNo === MEMBER_SHEPHERDING.memberNo ? MEMBER_SHEPHERDING.shepherd : null,
        });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/members\/([^/]+)$/,
      handle: (_call, [memberNo]) => {
        const detail = DETAILS.get(memberNo!) ?? created.get(memberNo!);
        if (!detail) return problem(404, `Member ${memberNo} was not found`);
        const contacts = contactState.get(detail.memberNo) ?? [...detail.contacts];
        // Only the list changes: the DTO's `contactCount` is the fixture's own
        // number and the page's action label keys off it (FR-78).
        return reply({ ...detail, contacts }, 200, {
          ETag: `"v${detail.version}"`,
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/contacts$/,
      handle: (call, [memberNo]) => {
        const body = asRecord(call.body);
        const kind = text(body.kind);
        const value = text(body.value);
        if (kind !== 'phone' && kind !== 'email' && kind !== 'whatsapp') {
          return problem(422, 'kind must be phone, email or whatsapp');
        }
        if (!value.trim()) return problem(422, 'value is required');
        // A value belongs to one member: a duplicate fails with the 409 that names
        // it, which is the dialog's link path (FR-78, AC-54).
        const duplicate = [...contactState.values()]
          .flat()
          .some((row) => row.kind === kind && matchesValue(row, value));
        if (duplicate) {
          return problem(409, `Contact value "${value}" already belongs to a member`);
        }
        const rows = contactState.get(memberNo!) ?? [];
        const contact: MemberContact = {
          id: `contact-${memberNo}-${rows.length + 1}`,
          kind,
          value: value.trim(),
          displayOrder: rows.filter((row) => row.kind === kind).length,
          ownerMemberNo: memberNo!,
          linked: false,
        };
        contactState.set(memberNo!, [...rows, contact]);
        return reply(contact, 201);
      },
    },
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/contacts\/([^/]+)$/,
      handle: (call, [memberNo, contactId]) => {
        const rows = contactState.get(memberNo!) ?? [];
        const index = rows.findIndex((row) => row.id === contactId);
        const current = rows[index];
        if (!current) return problem(404, `Contact ${contactId} was not found`);
        // Only the value is writable this cycle (FR-78).
        const value = text(asRecord(call.body).value).trim();
        if (!value) return problem(422, 'value is required');
        const duplicate = [...contactState.entries()].some(([no, list]) =>
          list.some(
            (row, rowIndex) =>
              !(no === memberNo && rowIndex === index) &&
              row.kind === current.kind &&
              matchesValue(row, value),
          ),
        );
        if (duplicate) {
          return problem(409, `Contact value "${value}" already belongs to a member`);
        }
        const updated: MemberContact = { ...current, value };
        contactState.set(
          memberNo!,
          rows.map((row, rowIndex) => (rowIndex === index ? updated : row)),
        );
        return reply(updated);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/contacts\/link$/,
      handle: (call, [memberNo]) => {
        const contactId = text(asRecord(call.body).contactId);
        const owner = [...contactState.entries()].flatMap(([no, rows]) =>
          rows.filter((row) => row.id === contactId && !row.linked).map((row) => ({ no, row })),
        )[0];
        if (!owner) return problem(404, `Contact ${contactId} was not found`);
        const rows = contactState.get(memberNo!) ?? [];
        if (rows.some((row) => row.id === contactId)) {
          return problem(409, 'This contact is already linked to the member');
        }
        const linked: MemberContact = {
          id: contactId,
          kind: owner.row.kind,
          value: owner.row.value,
          displayOrder: rows.length,
          ownerMemberNo: owner.no,
          linked: true,
        };
        contactState.set(memberNo!, [...rows, linked]);
        return reply(linked, 201);
      },
    },
    {
      method: 'DELETE',
      pattern: /^\/gateway\/v1\/members\/([^/]+)\/contacts\/link\/([^/]+)$/,
      handle: (_call, [memberNo, contactId]) => {
        const rows = contactState.get(memberNo!) ?? [];
        if (!rows.some((row) => row.id === contactId && row.linked)) {
          return problem(404, `Linked contact ${contactId} was not found`);
        }
        contactState.set(
          memberNo!,
          rows.filter((row) => row.id !== contactId),
        );
        return reply(undefined, 204);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/ministries$/,
      handle: () => reply({ items: MINISTRIES }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/presbyter-titles$/,
      handle: () => reply({ items: PRESBYTER_TITLES }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/subscription-products$/,
      handle: () => reply({ items: [SUBSCRIPTION_PRODUCT] }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/offerings\/summary$/,
      handle: () => reply(OFFERINGS_SUMMARY),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/offerings\/([^/]+)\/terms$/,
      handle: (_call, [offeringId]) => {
        const name =
          OFFERINGS_SUMMARY.offerings.find((offering) => offering.offeringId === offeringId)
            ?.name ?? 'Offering';
        return reply({ items: [offeringTerms(2, name)] });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/pledges$/,
      handle: () => reply({ items: [...pledgeState.values()] }),
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/pledges\/([^/]+)\/reassign$/,
      handle: (call, [pledgeId]) => {
        const current = pledgeState.get(pledgeId!);
        if (!current) return problem(404, `Pledge ${pledgeId} was not found`);
        const body = asRecord(call.body);
        const officerMemberNo = text(body.officerMemberNo).trim();
        const reason = text(body.reason).trim();
        if (!officerMemberNo || reason.length < 3) {
          return problem(422, 'officerMemberNo and a reason are required');
        }
        const updated: PledgeItem = {
          ...current,
          followUpOfficerMemberNo: officerMemberNo,
          officerName: officerMemberNo,
        };
        pledgeState.set(current.id, updated);
        return reply(updated);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events$/,
      handle: (call) => {
        // The three event pages send `view=parent` (FR-6a); the USSD, picker and
        // offerings callers still read the legacy per-instance list.
        if (call.search.get('view') === 'parent') {
          const from = call.search.get('from') ?? '';
          const to = call.search.get('to') ?? '';
          const seriesFilter = call.search.get('seriesId');
          const ids = [
            ...new Set<string>([
              ...PARENT_LIST_IDS,
              ...createdEvents.keys(),
              ...parentOverrides.keys(),
            ]),
          ];
          const items: EventParentItem[] = ids
            .map((id) => parentForId(id, from, to, createdEvents, parentOverrides))
            .filter((item): item is EventParentItem => item !== null)
            .filter((item) => !seriesFilter || item.id === seriesFilter);
          return reply({ items });
        }
        // A parent created through the new route is not a legacy per-instance
        // row: the legacy list serves only the seeded instances.
        return reply({ items: [...currentEvents()] });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events$/,
      handle: (call) => {
        recordEventCreate(call.body);

        // The handler validates the parent body, so a legacy shape fails here the
        // way it fails on the real route rather than being quietly accepted.
        const invalid = legacyCreateProblem(call.body);
        if (invalid) return problem(422, invalid);

        const record = asRecord(call.body);
        const typedNumber = text(record.eventNo).trim();
        const minted =
          typedNumber || `EVT-2026-${String(900 + createdEvents.size + 1).padStart(3, '0')}`;
        // AC 8: a mint collision is the create's only 409 on this form, and the
        // form has no number control to bind it to, so it is a banner.
        if (simulateMintCollision()) {
          return problem(409, `Event number ${minted} is already in use`);
        }
        const duplicate = [...currentEvents(), ...createdEvents.values()].some(
          (candidate) => candidate.eventNo === minted,
        );
        if (duplicate) return problem(409, `Event number ${minted} is already in use`);

        const parent = createdEventParent(call.body, minted);
        createdEvents.set(parent.id, parent);
        return reply(parent, 201, { Location: `/v1/events/${parent.id}` });
      },
    },
    {
      // The create form's read-only catalogue, registered before `/:id`
      // (member-registrations-event-periods.md, "Two read-only contract entries").
      // `dates` is the contract's projection of the resolver's shape, and the form
      // uses it to hide the day control for a single-date period.
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/periods$/,
      handle: () =>
        reply({
          items: [
            {
              id: 'communion-week',
              name: 'Communion Week',
              definition:
                'The week of the monthly communion service: week 1 of the cycle month, the seven days ending on that month’s first Sunday.',
              dates: 'week',
            },
            {
              id: 'gospel-week',
              name: 'Gospel Week',
              definition:
                'The last week of the month before, when ministries hold their meetings: the week before Communion Week.',
              dates: 'week',
            },
            {
              id: 'home-cells',
              name: 'Home Cells',
              definition:
                'The Monday of week 1 of the cycle month — the Monday of Communion Week, one date.',
              dates: 'date',
            },
          ],
        }),
    },
    {
      // `POST /v1/events/preview` never persists. The one-cycle arm resolves
      // `communion-week` for the edit screen's inline summary (drawing 16); every
      // other body gets the counts shape the create's dialog reads, with the
      // dates themselves left to the API.
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/preview$/,
      handle: (call) => {
        const body = asRecord(call.body);
        const period = asRecord(body.period);
        const cycleMonth = optionalText(period.cycleMonth);
        const frequency = optionalText(period.frequency);
        const effectiveFrom = optionalText(period.effectiveFrom);
        const chosenDays = Array.isArray(period.days)
          ? period.days.map((day) => text(day)).filter((day) => day.length > 0)
          : [];
        // Two period bodies resolve: the one-cycle arm by its cycle month, the monthly arm by
        // its frequency, anchor and chosen days. Everything else is counts-only, as before.
        let dates: readonly string[] = [];
        if (text(period.id) === 'communion-week') {
          if (cycleMonth !== null) {
            dates = communionWeekDates(cycleMonth);
          } else if (frequency === 'monthly' && effectiveFrom !== null) {
            dates = monthlyCommunionWeekDates(effectiveFrom, chosenDays);
          }
        }
        if (dates.length > 0) {
          const requested = Array.isArray(body.audienceIds)
            ? body.audienceIds.map((id) => text(id)).filter((id) => id.length > 0)
            : [];
          const ids = requested.length > 0 ? requested : [AUDIENCE_CHOIR.id];
          const audienceCounts = ids.map((id) => ({
            id,
            count: AUDIENCE_MEMBER_COUNTS[id] ?? 0,
          }));
          // `expected` is the intersection across the audience set, never a
          // sum; the fixture's intersection is the smallest audience's count.
          const expected = audienceCounts.reduce(
            (smallest, row) => Math.min(smallest, row.count),
            Number.POSITIVE_INFINITY,
          );
          return reply({
            occurrences: dates.map((date) => ({ date, expected })),
            audienceCounts,
          });
        }
        return reply({
          occurrences: [],
          audienceCounts: AUDIENCES.map((audience) => ({
            id: audience.id,
            count: audience.memberCount ?? 0,
          })),
        });
      },
    },
    {
      method: 'PATCH',
      pattern: /^\/gateway\/v1\/events\/([^/]+)$/,
      handle: (call, [eventId]) => {
        recordEventPatch(call.body);
        // A seeded parent can be patched too: the override is stored under its id
        // and wins over the seed on every later read.
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);

        const body = asRecord(call.body);
        if ('eventNo' in body) return problem(422, 'eventNo is immutable and is not a PATCH field');
        if ('occurrences' in body || 'recurrence' in body) {
          return problem(422, 'an update carries no occurrence set and no recurrence');
        }

        const status = optionalText(body.status);
        if (status === 'archived') {
          return codedProblem(409, 'status', 'a parent is archived through its archive route');
        }
        if (status !== null && status !== 'draft' && status !== 'active') {
          return problem(422, 'status must be draft or active');
        }

        const requestedAudienceIds = Array.isArray(body.audienceIds)
          ? body.audienceIds.map((id) => text(id))
          : [];
        const requested =
          requestedAudienceIds.length > 0 ? requestedAudienceIds : [current.audienceId];
        const resolvedAudiences = requested
          .map((id) => AUDIENCES.find((candidate) => candidate.id === id))
          .filter((candidate): candidate is AudienceItem => Boolean(candidate));
        const audience = resolvedAudiences[0] ?? EVERYONE_AUDIENCE;

        const updated: EventParentItem = {
          ...current,
          name: optionalText(body.name) ?? current.name,
          audienceIds:
            resolvedAudiences.length > 0 ? resolvedAudiences.map((row) => row.id) : [audience.id],
          audiences: resolvedAudiences.length > 0 ? resolvedAudiences : [audience],
          audienceId: audience.id,
          audience: {
            id: audience.id,
            name: audience.name,
            system: audience.system,
            summary: audience.summary,
          },
          description:
            body.description === null
              ? null
              : (optionalText(body.description) ?? current.description),
          venueType: body.venueType === undefined ? current.venueType : venueTypeOf(body.venueType),
          venueName:
            body.venueName === null ? null : (optionalText(body.venueName) ?? current.venueName),
          startTime: optionalText(body.startTime) ?? current.startTime,
          endTime: body.endTime === null ? null : (optionalText(body.endTime) ?? current.endTime),
          status: status === null ? current.status : (status as EventParentStatus),
        };

        // FR-98: publishing a draft runs the opening after the status write. A
        // refusal leaves the event a draft and writes no plan, exactly as the
        // server's transaction rolls back; a held publish stores active with no
        // plan row, and an opening stores the read its banner and card show.
        if (status === 'active' && current.status === 'draft') {
          const scenario = eventId === PUBLISH_DOOR_EVENT_ID ? publishDoorScenario() : 'opened';
          const base =
            planOverrides.get(eventId!) ??
            (eventId === PUBLISH_DOOR_EVENT_ID
              ? publishDoorPlan(eventId!, scenario)
              : (NOTIFICATION_PLANS[eventId!] ?? openablePlan(eventId!)));
          const answered = publishAnswer(body, base, scenario);
          if (answered.kind === 'refused') {
            return codedProblem(422, answered.code, answered.detail);
          }
          storeParent({ ...updated, status: 'active' });
          planOverrides.set(eventId!, answered.plan);
          return reply({ ...updated, status: 'active', openedPlan: answered.openedPlan }, 200, {
            ETag: '"e2e-event-parent"',
          });
        }

        storeParent(updated);
        return reply({ ...updated, openedPlan: null }, 200, { ETag: '"e2e-event-parent"' });
      },
    },
    {
      method: 'PUT',
      // FR-42h: the edit form's guarded rule save. One arm only; the arm that
      // does not match the event's type is a 422, and a closed guard is the
      // `409 recurrence_locked` body carrying the read's own reasons.
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/schedule$/,
      handle: (call, [eventId]) => {
        recordWrite('schedule', { eventId: eventId!, body: call.body });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        if (current.status === 'archived') {
          return codedProblem(409, 'status', 'An archived event is read-only');
        }
        if (current.schedule.locked) {
          return reply(
            {
              type: 'about:blank',
              title: 'Conflict',
              status: 409,
              code: 'recurrence_locked',
              detail: 'The event has history; its schedule cannot be rewritten',
              reasons: current.schedule.reasons,
            },
            409,
          );
        }

        const body = asRecord(call.body);
        const hasRecurrence = body.recurrence !== undefined;
        const hasPeriod = body.period !== undefined;
        if (hasRecurrence === hasPeriod) {
          return codedProblem(
            422,
            'validation_error',
            'supply exactly one of recurrence or period',
          );
        }

        if (hasRecurrence) {
          if (!current.recurrence) {
            return codedProblem(
              422,
              'validation_error',
              'recurrence: this event has no schedule version; only a recurring event’s rule can be rewritten',
            );
          }
          const arm = asRecord(body.recurrence);
          const rrule = text(arm.rrule).trim();
          const endsOn = optionalText(arm.endsOn);
          if (rrule.length < 6) {
            return codedProblem(422, 'validation_error', 'rrule must be an RFC 5545 body');
          }
          if (/(?:^|;)(COUNT|UNTIL)=/i.test(rrule)) {
            return codedProblem(422, 'validation_error', 'rrule must not carry COUNT or UNTIL');
          }

          const inForce = [...current.recurrence.schedules].sort((left, right) =>
            right.effectiveFrom.localeCompare(left.effectiveFrom),
          )[0];
          if (!inForce) {
            return codedProblem(409, 'recurrence', 'The event has no schedule version to replace');
          }
          if (endsOn && endsOn < inForce.effectiveFrom) {
            return codedProblem(422, 'validation_error', 'endsOn must not be before effectiveFrom');
          }

          const recurrence: EventRecurrence = {
            schedules: [
              ...current.recurrence.schedules.filter((row) => row !== inForce),
              { effectiveFrom: inForce.effectiveFrom, rrule, endsOn },
            ].sort((left, right) => left.effectiveFrom.localeCompare(right.effectiveFrom)),
            exceptions: [...current.recurrence.exceptions],
          };
          storeParent({ ...current, recurrence });
          return reply({
            recurrence,
            period: null,
            occurrences: current.occurrences,
            generated: true,
          });
        }

        const requestedCycle = optionalText(asRecord(body.period).cycleMonth);
        if (requestedCycle !== null) {
          if (!current.period || current.period.frequency !== null) {
            return codedProblem(
              422,
              'validation_error',
              'period.cycleMonth: only a one-cycle period event’s dates can be re-resolved',
            );
          }
          const period = { ...current.period, cycle: requestedCycle };
          storeParent({ ...current, period });
          return reply({
            recurrence: null,
            period: { id: period.id, name: period.name, cycle: requestedCycle },
            occurrences: current.occurrences,
            generated: true,
          });
        }

        if (!current.period || current.period.frequency !== 'monthly') {
          return codedProblem(
            422,
            'validation_error',
            'period: this event has no stored period rule; only a recurring period event’s rule can be rewritten',
          );
        }

        const arm = asRecord(body.period);
        const requestedDays = Array.isArray(arm.days)
          ? arm.days
              .map((entry) => text(entry))
              .filter((entry): entry is PeriodDay => isPeriodDay(entry))
          : [];
        const period = {
          ...current.period,
          cycle: null,
          frequency: 'monthly' as const,
          days: requestedDays,
        };
        storeParent({ ...current, period });
        return reply({
          recurrence: null,
          period: {
            id: period.id,
            name: period.name,
            frequency: period.frequency,
            ...(period.days.length > 0 ? { days: period.days } : {}),
          },
          occurrences: current.occurrences,
          generated: true,
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/archive$/,
      handle: (_call, [eventId]) => {
        recordWrite('archive', { eventId: eventId! });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        // The archive route is the only path to `archived` and the move is
        // forward-only, so a second archive is the `status` conflict.
        if (current.status === 'archived') {
          return codedProblem(409, 'status', 'The event is already archived');
        }

        const archived: EventParentItem = { ...current, status: 'archived' };
        storeParent(archived);
        return reply(archived, 200, { ETag: '"e2e-event-parent"' });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/cancel$/,
      handle: (call, [eventId, date]) => {
        recordWrite('cancel', { eventId: eventId!, date: date!, body: call.body });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        // AC-62: a draft cannot cancel a date; the UI disables the row control
        // and the API refuses it as `event_draft`.
        if (current.status === 'draft') {
          return codedProblem(409, 'event_draft', 'Activate the event before cancelling a date');
        }
        if (current.status === 'archived') {
          return codedProblem(409, 'status', 'An archived event is read-only');
        }

        const note = text(asRecord(call.body).note).trim();
        if (!note) {
          return codedProblem(422, 'reason_required', 'A cancellation reason is required');
        }

        const occurrence = current.occurrences.find((row) => row.date === date);
        if (!occurrence) return problem(404, `Event ${eventId} has no occurrence on ${date}`);
        if (occurrence.status === 'cancelled') {
          return codedProblem(409, 'status', 'The occurrence is already cancelled');
        }

        const cancelled: EventOccurrenceItem = { ...occurrence, status: 'cancelled', note };
        storeParent({
          ...current,
          occurrences: current.occurrences.map((row) => (row.date === date ? cancelled : row)),
        });
        return reply(cancelled);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/recurrence\/versions$/,
      handle: (call, [eventId]) => {
        recordWrite('version', { eventId: eventId!, body: call.body });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        const existing = recurrenceOfParent(current);
        if ('refusal' in existing) return existing.refusal;

        const body = asRecord(call.body);
        const effectiveFrom = text(body.effectiveFrom);
        const rrule = text(body.rrule).trim();
        const endsOn = optionalText(body.endsOn);
        if (!ISO_DATE.test(effectiveFrom)) {
          return codedProblem(422, 'validation_error', 'effectiveFrom must be a date');
        }
        if (rrule.length < 6 || rrule.length > 200) {
          return codedProblem(422, 'validation_error', 'rrule must be an RFC 5545 body');
        }
        if (/(?:^|;)(COUNT|UNTIL)=/i.test(rrule)) {
          return codedProblem(422, 'validation_error', 'rrule must not carry COUNT or UNTIL');
        }
        if (endsOn && endsOn < effectiveFrom) {
          return codedProblem(422, 'validation_error', 'endsOn must not be before effectiveFrom');
        }

        const recurrence: EventRecurrence = {
          schedules: [...existing.recurrence.schedules, { effectiveFrom, rrule, endsOn }],
          exceptions: [...existing.recurrence.exceptions],
        };
        storeParent({ ...current, recurrence });
        return reply(recurrence, 201);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/recurrence\/exceptions$/,
      handle: (call, [eventId]) => {
        recordWrite('exception', { eventId: eventId!, body: call.body });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        const existing = recurrenceOfParent(current);
        if ('refusal' in existing) return existing.refusal;

        const body = asRecord(call.body);
        const date = text(body.date);
        const kind = text(body.kind);
        const note = optionalText(body.note);
        if (!ISO_DATE.test(date)) {
          return codedProblem(422, 'validation_error', 'date must be a date');
        }
        if (kind !== 'cancelled' && kind !== 'extra') {
          return codedProblem(422, 'validation_error', 'kind must be cancelled or extra');
        }
        if (kind === 'cancelled' && !note) {
          return codedProblem(422, 'reason_required', 'A cancelled exception needs a reason');
        }

        // The newest directive per date is the effective one.
        const recurrence: EventRecurrence = {
          schedules: [...existing.recurrence.schedules],
          exceptions: [
            ...existing.recurrence.exceptions.filter((row) => row.date !== date),
            { date, kind, note },
          ],
        };
        storeParent({ ...current, recurrence });
        return reply(recurrence, 201);
      },
    },
    {
      method: 'DELETE',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/recurrence\/exceptions\/([^/]+)$/,
      handle: (_call, [eventId, date]) => {
        recordWrite('exceptionDelete', { eventId: eventId!, date: date! });
        const current = currentParent(eventId!);
        if (!current) return problem(404, `Event ${eventId} was not found`);
        const existing = recurrenceOfParent(current);
        if ('refusal' in existing) return existing.refusal;

        const recurrence: EventRecurrence = {
          schedules: [...existing.recurrence.schedules],
          exceptions: existing.recurrence.exceptions.filter((row) => row.date !== date),
        };
        storeParent({ ...current, recurrence });
        return reply(recurrence);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/attendance$/,
      handle: (call, [eventId]) => {
        const date =
          call.search.get('date') ??
          (eventId === 'event-offerings'
            ? HEADCOUNT_ATTENDANCE.sessionDate
            : ATTENDANCE_EVENT_1.sessionDate);
        if (eventId === 'event-offerings') {
          return reply({ ...HEADCOUNT_ATTENDANCE, sessionDate: date });
        }
        if (ACTION_STATE_EVENT_IDS.includes(eventId ?? '')) {
          // No register-derived roster on the action-state fixtures: the capture state is the point.
          return reply({
            eventId,
            sessionDate: date,
            present: 0,
            expected: 0,
            importedRows: 0,
            rows: [],
          });
        }
        if (eventId !== ATTENDANCE_EVENT_1.eventId) {
          return problem(404, `Event ${eventId} was not found`);
        }
        return reply({ ...ATTENDANCE_EVENT_1, sessionDate: date });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)$/,
      handle: (call, [eventId]) => {
        // FR-4/FR-6a: the detail reads the parent body; the USSD screens still
        // read the legacy `EventItem` without the flag.
        if (call.search.get('view') === 'parent') {
          // The capture-state pair is dated today and closes per test, so its parent is built from the
          // fixture rather than looked up in `PARENT_SEEDS`.
          if (actionStatesEnabled() && ACTION_STATE_EVENT_IDS.includes(eventId ?? '')) {
            const parent = actionStateParent(
              eventId!,
              closedCaptures.get(eventId!) ?? null,
              call.search.get('from') ?? '',
              call.search.get('to') ?? '',
            );
            if (!parent) return problem(404, `Event ${eventId} was not found`);
            return reply(parent, 200, { ETag: '"e2e-event-parent"' });
          }
          const parent = parentForId(
            eventId!,
            call.search.get('from') ?? '',
            call.search.get('to') ?? '',
            createdEvents,
            parentOverrides,
          );
          if (!parent) return problem(404, `Event ${eventId} was not found`);
          return reply(parent, 200, { ETag: '"e2e-event-parent"' });
        }
        // The legacy per-instance read serves only the seeded instances; a parent
        // created through the new route is read with `view=parent`.
        const event = currentEvents().find((candidate) => candidate.id === eventId);
        if (!event) return problem(404, `Event ${eventId} was not found`);
        return reply(event, 200, { ETag: '"e2e-event"' });
      },
    },
    // --- Occurrence-media portal (round 2) --------------------------------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/trigger-preview$/,
      handle: (call, [, occurrenceId]) =>
        reply(triggerPreviewFor(occurrenceId!, call.search.get('kind') ?? 'occurrence_opened')),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/open$/,
      handle: (_call, [, occurrenceId]) => reply(occurrenceOpenFor(occurrenceId!)),
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/open$/,
      handle: (_call, [, occurrenceId]) => {
        const current = occurrenceOpenFor(occurrenceId!);
        const next = {
          ...current,
          opened: {
            id: 'open-1',
            openedAt: '2026-01-04T09:02:00.000Z',
            openedBy: 'officer-1',
            scheduled: false,
            scheduledFor: null,
          },
          scheduledFor: null,
          created: true,
          notice: {
            kind: 'occurrence_opened',
            status: 'queued',
            reason: null,
            instanceId: 'trigger-instance-1',
            shortfall: null,
            message: 'The trigger notice is queued.',
          },
        };
        occurrenceOpenState.set(occurrenceId!, next);
        return reply(next, 201);
      },
    },
    {
      method: 'PUT',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/open-schedule$/,
      handle: (call, [, occurrenceId]) => {
        const body = asRecord(call.body);
        const next = {
          ...occurrenceOpenFor(occurrenceId!),
          scheduledFor: text(body.scheduledFor),
        };
        occurrenceOpenState.set(occurrenceId!, next);
        return reply(next);
      },
    },
    {
      method: 'DELETE',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/open-schedule$/,
      handle: (_call, [, occurrenceId]) => {
        const next = { ...occurrenceOpenFor(occurrenceId!), scheduledFor: null };
        occurrenceOpenState.set(occurrenceId!, next);
        return reply(next);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/open\/void$/,
      handle: (call, [, occurrenceId]) => {
        const body = asRecord(call.body);
        const next = {
          occurrenceId: occurrenceId!,
          opened: null,
          scheduledFor: null,
          voided: {
            id: 'void-1',
            at: '2026-01-04T09:30:00.000Z',
            actor: 'officer-1',
            reason: text(body.reason),
          },
          created: true,
          suppressedInstance: false,
        };
        occurrenceOpenState.set(occurrenceId!, next);
        return reply(next);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/sub-activities$/,
      handle: (_call, [, occurrenceId]) =>
        reply({ items: occurrenceSubState.get(occurrenceId!) ?? [] }),
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/sub-activities$/,
      handle: (call, [, occurrenceId]) => {
        const body = asRecord(call.body);
        const items = occurrenceSubState.get(occurrenceId!) ?? [];
        const created = {
          id: `sub-${items.length + 1}`,
          occurrenceId: occurrenceId!,
          name: text(body.name),
          startTime: text(body.startTime),
          endTime: optionalText(body.endTime),
          status: 'scheduled',
          venue: 'Main auditorium',
          createdBy: 'officer-1',
          createdAt: '2026-01-04T09:00:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T09:00:00.000Z',
          cancelledAt: null,
          cancelledBy: null,
          cancelReason: null,
        };
        occurrenceSubState.set(occurrenceId!, [...items, created]);
        return reply(created, 201);
      },
    },
    {
      method: 'PATCH',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/sub-activities\/([^/]+)$/,
      handle: (call, [, occurrenceId, subId]) => {
        const body = asRecord(call.body);
        const items = occurrenceSubState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === subId);
        if (!current) return problem(404, 'Sub-activity not found');
        const updated = {
          ...current,
          ...(body.name !== undefined ? { name: text(body.name) } : {}),
          ...(body.startTime !== undefined ? { startTime: text(body.startTime) } : {}),
          ...(body.endTime !== undefined ? { endTime: optionalText(body.endTime) } : {}),
        };
        occurrenceSubState.set(
          occurrenceId!,
          items.map((item) => (item.id === subId ? updated : item)),
        );
        return reply(updated);
      },
    },
    {
      method: 'POST',
      pattern:
        /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/sub-activities\/([^/]+)\/cancel$/,
      handle: (call, [, occurrenceId, subId]) => {
        const body = asRecord(call.body);
        const items = occurrenceSubState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === subId);
        if (!current) return problem(404, 'Sub-activity not found');
        const updated = {
          ...current,
          status: 'cancelled',
          cancelledAt: '2026-01-04T09:10:00.000Z',
          cancelledBy: 'officer-1',
          cancelReason: optionalText(body.reason),
        };
        occurrenceSubState.set(
          occurrenceId!,
          items.map((item) => (item.id === subId ? updated : item)),
        );
        return reply(updated);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media$/,
      handle: (_call, [, occurrenceId]) => {
        ensureVerifiedAccessSeed();
        return reply({ items: occurrenceMediaState.get(occurrenceId!) ?? [] });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media$/,
      handle: (call, [, occurrenceId]) => {
        ensureVerifiedAccessSeed();
        const items = occurrenceMediaState.get(occurrenceId!) ?? [];
        const query = call.search;
        const isPdf = String(call.headers['content-type'] ?? '').includes('application/pdf');
        const body = asRecord(call.body);
        const id = `media-${items.length + 1}`;
        const title = isPdf ? text(query.get('title')) : text(body.title);
        const created = {
          id,
          occurrenceId: occurrenceId!,
          subActivityId: isPdf
            ? optionalText(query.get('subActivityId'))
            : optionalText(body.subActivityId),
          subActivityName: null,
          kind: isPdf ? 'pdf' : 'link',
          title,
          description: isPdf
            ? optionalText(query.get('description'))
            : optionalText(body.description),
          status: 'draft',
          visibleUntil: isPdf
            ? optionalText(query.get('visibleUntil'))
            : optionalText(body.visibleUntil),
          // Creation never accepts the verified-access flag; the UI follows a
          // checked Add dialog with a PATCH, so a new item starts off.
          allowVerifiedAnonymous: false,
          token: `${items.length + 4}`.repeat(32).slice(0, 32),
          shortToken: `9c1e44${String(items.length + 1).padStart(4, '0')}`,
          url: `/m/${'4'.repeat(32)}`,
          shortUrl: 'https://bit.ly/9c1e444444',
          revision: 1,
          content: isPdf
            ? { linkUrl: null, contentType: 'application/pdf', byteSize: 1024, sha256: null }
            : { linkUrl: text(body.linkUrl), contentType: null, byteSize: null, sha256: null },
          postedAt: null,
          postedBy: null,
          withdrawnAt: null,
          withdrawnBy: null,
          withdrawReason: null,
          copiedFromItemId: null,
          createdBy: 'officer-1',
          createdAt: '2026-01-04T09:00:00.000Z',
          updatedBy: 'officer-1',
          updatedAt: '2026-01-04T09:00:00.000Z',
        };
        occurrenceMediaState.set(occurrenceId!, [...items, created]);
        return reply({ item: created, copiedToOccurrenceIds: [], notice: null }, 201, {
          Location: `/v1/events/${occurrenceId}/media/${id}`,
        });
      },
    },
    {
      method: 'PATCH',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media\/([^/]+)$/,
      handle: (call, [, occurrenceId, mediaId]) => {
        ensureVerifiedAccessSeed();
        const body = asRecord(call.body);
        const items = occurrenceMediaState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === mediaId);
        if (!current) return problem(404, 'Media not found');
        const updated = {
          ...current,
          ...(body.title !== undefined ? { title: text(body.title) } : {}),
          ...(body.description !== undefined
            ? { description: optionalText(body.description) }
            : {}),
          ...(body.subActivityId !== undefined
            ? { subActivityId: optionalText(body.subActivityId) }
            : {}),
          ...(body.visibleUntil !== undefined
            ? { visibleUntil: optionalText(body.visibleUntil) }
            : {}),
          ...(typeof body.allowVerifiedAnonymous === 'boolean'
            ? { allowVerifiedAnonymous: body.allowVerifiedAnonymous }
            : {}),
        };
        occurrenceMediaState.set(
          occurrenceId!,
          items.map((item) => (item.id === mediaId ? updated : item)),
        );
        return reply({ item: updated, copiedToOccurrenceIds: [], notice: null });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media\/([^/]+)\/replace$/,
      handle: (call, [, occurrenceId, mediaId]) => {
        ensureVerifiedAccessSeed();
        const body = asRecord(call.body);
        const items = occurrenceMediaState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === mediaId);
        if (!current) return problem(404, 'Media not found');
        const isPdf = String(call.headers['content-type'] ?? '').includes('application/pdf');
        const updated = {
          ...current,
          ...(body.title !== undefined ? { title: text(body.title) } : {}),
          ...(body.linkUrl !== undefined
            ? { content: { ...(current.content as object), linkUrl: text(body.linkUrl) } }
            : {}),
          revision: Number(current.revision ?? 1) + 1,
        };
        if (isPdf && call.search.get('title')) updated.title = call.search.get('title')!;
        occurrenceMediaState.set(
          occurrenceId!,
          items.map((item) => (item.id === mediaId ? updated : item)),
        );
        return reply({ item: updated, copiedToOccurrenceIds: [], notice: null });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media\/([^/]+)\/post$/,
      handle: (_call, [, occurrenceId, mediaId]) => {
        ensureVerifiedAccessSeed();
        const items = occurrenceMediaState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === mediaId);
        if (!current) return problem(404, 'Media not found');
        const updated = {
          ...current,
          status: 'published',
          postedAt: '2026-01-04T09:15:00.000Z',
          postedBy: 'officer-1',
          updatedAt: '2026-01-04T09:15:00.000Z',
        };
        occurrenceMediaState.set(
          occurrenceId!,
          items.map((item) => (item.id === mediaId ? updated : item)),
        );
        return reply({
          item: updated,
          copiedToOccurrenceIds: [],
          notice: {
            kind: 'media_posted',
            status: 'queued',
            reason: null,
            instanceId: 'trigger-instance-2',
            shortfall: null,
            message: 'The trigger notice is queued.',
          },
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/media\/([^/]+)\/withdraw$/,
      handle: (call, [, occurrenceId, mediaId]) => {
        ensureVerifiedAccessSeed();
        const body = asRecord(call.body);
        const items = occurrenceMediaState.get(occurrenceId!) ?? [];
        const current = items.find((item) => item.id === mediaId);
        if (!current) return problem(404, 'Media not found');
        const updated = {
          ...current,
          status: 'withdrawn',
          withdrawnAt: '2026-01-04T09:25:00.000Z',
          withdrawnBy: 'officer-1',
          withdrawReason: optionalText(body.reason),
        };
        occurrenceMediaState.set(
          occurrenceId!,
          items.map((item) => (item.id === mediaId ? updated : item)),
        );
        return reply({ item: updated, copiedToOccurrenceIds: [], notice: null });
      },
    },
    // --- occurrence access codes (verified anonymous access, round B) --------
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/access-codes$/,
      handle: (_call, [, occurrenceId]) => {
        ensureVerifiedAccessSeed();
        return reply({ items: occurrenceAccessCodeState.get(occurrenceId!) ?? [] });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/access-codes$/,
      handle: (call, [, occurrenceId]) => {
        ensureVerifiedAccessSeed();
        const body = asRecord(call.body);
        const now = '2026-01-04T10:30:00.000Z';
        const items = occurrenceAccessCodeState.get(occurrenceId!) ?? [];
        // Issuing atomically supersedes any currently active code.
        const superseded = items.map((code) =>
          code.status === 'active'
            ? {
                ...code,
                status: 'voided',
                voidedAt: now,
                voidedBy: 'Ama Mensah',
                voidReason: 'superseded',
              }
            : code,
        );
        accessCodeSeq += 1;
        const plaintext = `4829${String(10 + (accessCodeSeq % 90))}`;
        const issued = {
          id: `code-${accessCodeSeq}`,
          occurrenceId: occurrenceId!,
          status: 'active',
          issuedBy: 'Ama Mensah',
          issuedAt: now,
          // The occurrence's own end (the stub's event-1 runs 09:00-11:00 UTC).
          expiresAt:
            text(body.expiresAt) || `${occurrenceId!.split('@')[1] ?? '2026-01-04'}T11:00:00.000Z`,
          voidedAt: null,
          voidedBy: null,
          voidReason: null,
          redemptionCount: 0,
          lastRedeemedAt: null,
          codeHint: `${plaintext.slice(0, 2)}***${plaintext.slice(5)}`,
        };
        occurrenceAccessCodeState.set(occurrenceId!, [issued, ...superseded]);
        return reply({ code: plaintext, item: issued }, 201);
      },
    },
    {
      method: 'POST',
      pattern:
        /^\/gateway\/v1\/events\/([^/]+)\/occurrences\/([^/]+)\/access-codes\/([^/]+)\/void$/,
      handle: (call, [, occurrenceId, codeId]) => {
        ensureVerifiedAccessSeed();
        const body = asRecord(call.body);
        const items = occurrenceAccessCodeState.get(occurrenceId!) ?? [];
        const current = items.find((code) => code.id === codeId);
        if (!current) return problem(404, `Access code ${codeId} was not found`);
        if (current.status !== 'active') {
          return codedProblem(
            409,
            'code_not_active',
            current.status === 'voided'
              ? 'The access code has already been voided'
              : 'The access code has expired',
          );
        }
        const updated = {
          ...current,
          status: 'voided',
          voidedAt: '2026-01-04T10:30:00.000Z',
          voidedBy: 'Ama Mensah',
          voidReason: optionalText(body.reason),
        };
        occurrenceAccessCodeState.set(
          occurrenceId!,
          items.map((code) => (code.id === codeId ? updated : code)),
        );
        return reply(updated);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/headcounts$/,
      handle: (call) => {
        const sessionDate = call.search.get('sessionDate') ?? '';
        const observations = [...headcountState.values()]
          .filter((headcount) => headcount.sessionDate === sessionDate)
          .sort(
            (left, right) =>
              right.asOf.localeCompare(left.asOf) ||
              right.recordedAt.localeCompare(left.recordedAt) ||
              right.id.localeCompare(left.id),
          );
        const current: Record<string, Headcount | null> = {
          adults: null,
          children: null,
          visitors: null,
          presbyters: null,
        };
        for (const row of observations) {
          if (row.supersededBy === null) current[row.mode] = row;
        }
        return reply({ sessionDate, current, observations });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/headcounts$/,
      handle: (call, [eventId]) => {
        const body = asRecord(call.body);
        const sessionDate = text(body.sessionDate) || '2999-01-10';
        const mode = text(body.mode);
        if (!['adults', 'children', 'visitors', 'presbyters'].includes(mode)) {
          return problem(422, 'mode must be adults, children, visitors or presbyters');
        }
        const rawLines = Array.isArray(body.lines) ? body.lines : [];
        const lines: Array<Headcount['lines'][number]> = [];
        for (const entry of rawLines) {
          const line = asRecord(entry);
          const code = text(line.code);
          if (!code) return problem(422, 'each line needs a bucket code');
          const count = Number(line.count ?? 0);
          lines.push({ code, label: BUCKET_LABELS[code] ?? code, count });
        }
        const total = lines.reduce((sum, line) => sum + line.count, 0);
        if (total > 30_000) return problem(422, 'The lines must not exceed 30,000.');

        const supersedesId = optionalText(body.supersedesId);
        const target = supersedesId ? headcountState.get(supersedesId) : undefined;
        if (supersedesId && (!target || target.supersededBy !== null)) {
          return problem(422, 'supersedesId must name the current observation');
        }
        // A plain new count also supersedes its own lane's tip.
        const laneTip =
          target ??
          [...headcountState.values()].find(
            (headcount) =>
              headcount.sessionDate === sessionDate &&
              headcount.mode === mode &&
              headcount.supersededBy === null,
          );
        const asOf = target?.asOf ?? (text(body.asOf) || `${sessionDate}T09:00:00.000Z`);
        if (!asOf.startsWith(sessionDate)) {
          return problem(422, 'asOf must fall within the session day');
        }

        headcountSeq += 1;
        const id = `headcount-${headcountSeq}`;
        const headcount: Headcount = {
          id,
          eventId: eventId!,
          sessionDate,
          asOf,
          mode: mode as Headcount['mode'],
          total,
          ended: body.ended === true,
          recordedBy: 'officer-1',
          recordedAt: `${sessionDate}T09:12:00.000Z`,
          supersedesId: laneTip?.id ?? null,
          supersededBy: null,
          lines,
        };

        if (laneTip) headcountState.set(laneTip.id, { ...laneTip, supersededBy: id });
        headcountState.set(id, headcount);
        return reply(headcount, 201);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/offering-counts$/,
      handle: (call) => {
        const sessionDate = call.search.get('sessionDate') ?? '';
        const offeringId = call.search.get('offeringId') ?? '';
        const observations = [...offeringCountState.values()]
          .filter((count) => count.sessionDate === sessionDate && count.offeringId === offeringId)
          .sort(
            (left, right) =>
              right.asOf.localeCompare(left.asOf) ||
              right.recordedAt.localeCompare(left.recordedAt) ||
              right.id.localeCompare(left.id),
          );
        const current = observations.find((count) => count.supersededBy === null) ?? null;
        return reply({ current, observations });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/events\/([^/]+)\/offering-counts$/,
      handle: (call, [eventId]) => {
        const body = asRecord(call.body);
        const sessionDate = text(body.sessionDate) || '2999-01-10';
        const rawLines = Array.isArray(body.lines) ? body.lines : [];
        const lines = rawLines.map((line) => {
          const record = asRecord(line);
          return {
            denominationMinor: Number(record.denominationMinor ?? 0),
            pieces: Number(record.pieces ?? 0),
          };
        });
        if (lines.length === 0 || lines.length > 50) {
          return problem(422, 'A count needs 1 to 50 denomination lines');
        }
        if (lines.some((line) => line.denominationMinor <= 0 || line.pieces <= 0)) {
          return problem(422, 'A count needs positive denomination lines');
        }
        if (new Set(lines.map((line) => line.denominationMinor)).size !== lines.length) {
          return problem(422, 'Each denomination appears once per count');
        }
        const totalMinor = lines.reduce(
          (sum, line) => sum + line.denominationMinor * line.pieces,
          0,
        );
        if (!Number.isSafeInteger(totalMinor) || totalMinor <= 0) {
          return problem(422, 'The counted total must be positive and safe');
        }
        const supersedesId = optionalText(body.supersedesId);
        const target = supersedesId ? offeringCountState.get(supersedesId) : undefined;
        if (supersedesId && (!target || target.supersededBy !== null)) {
          return problem(422, 'supersedesId must name the current observation');
        }
        const asOf = target?.asOf ?? (text(body.asOf) || `${sessionDate}T09:00:00.000Z`);
        if (!asOf.startsWith(sessionDate)) {
          return problem(422, 'asOf must fall within the session day');
        }

        offeringCountSeq += 1;
        const id = `offering-count-${offeringCountSeq}`;
        const count: OfferingCount = {
          id,
          eventId: eventId!,
          offeringId: text(body.offeringId) || 'offering-1',
          sessionDate,
          asOf,
          currency: text(body.currency) || 'GHS',
          termsVersion: 1,
          lines,
          totalMinor,
          recordedAt: FIXED_INSTANT,
          recordedBy: 'officer-1',
          supersedesId: target?.id ?? null,
          supersededBy: null,
        };

        if (target) offeringCountState.set(target.id, { ...target, supersededBy: id });
        offeringCountState.set(id, count);
        return reply(count, 201);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/contributions$/,
      handle: (call) => {
        const eventId = call.search.get('eventId');
        const offeringId = call.search.get('offeringId');
        const from = call.search.get('from');
        const to = call.search.get('to');
        const items = [...contributionState.values()].filter(
          (contribution) =>
            (!eventId || contribution.eventId === eventId) &&
            (!offeringId || contribution.offeringId === offeringId) &&
            (!from || contribution.sessionDate >= from) &&
            (!to || contribution.sessionDate <= to),
        );
        return reply({ items });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/contributions$/,
      handle: (call) => {
        const body = asRecord(call.body);
        const contribution: ContributionItem = {
          id: 'contribution-e2e-1',
          memberNo: text(body.memberNo) || null,
          visitorName: null,
          offeringId: text(body.offeringId),
          eventId: text(body.eventId),
          sessionDate: text(body.sessionDate),
          amountMinor: Number(body.amountMinor ?? 0),
          currency: 'GHS',
          channel: 'manual',
          status: 'paid',
          reference: 'MR-E2E0000001',
          idempotencyKey: text(body.idempotencyKey),
          termsVersion: 1,
          createdAt: FIXED_INSTANT,
        };
        contributionState.set(contribution.id, contribution);
        return reply(contribution, 201);
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/pledges$/,
      handle: (call) => {
        const body = asRecord(call.body);
        const pledge: PledgeItem = {
          ...PLEDGES[0]!,
          id: 'pledge-e2e-new',
          memberNo: text(body.memberNo),
          memberName: text(body.memberNo),
          offeringId: text(body.offeringId),
          offeringName: 'Tithe',
          eventId: text(body.eventId),
          sessionDate: optionalText(body.sessionDate),
          amountMinor: Number(body.amountMinor ?? 0),
          currency: 'GHS',
          expectedOn: text(body.expectedOn),
          followUpOfficerMemberNo: text(body.followUpOfficerMemberNo) || 'M-1001',
          officerName: text(body.followUpOfficerMemberNo) || 'Kwame Asante',
          status: 'pending',
          reason: null,
          nextReminder: null,
          settledContributionId: null,
          idempotencyKey: text(body.idempotencyKey),
        };
        return reply(pledge, 201);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/series$/,
      handle: () => reply({ items: SERIES }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/series\/([^/]+)\/summary$/,
      handle: (call, [seriesId]) => {
        const summary = SERIES_SUMMARIES[seriesId!] ?? EMPTY_SUMMARY;
        return reply({
          from: call.search.get('from') ?? '',
          to: call.search.get('to') ?? '',
          ...summary,
        });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/series\/([^/]+)\/occurrences$/,
      handle: (call, [seriesId]) => {
        const from = call.search.get('from') ?? '';
        const to = call.search.get('to') ?? '';
        const occurrence: OccurrenceListDto = {
          seriesId: seriesId!,
          from,
          to,
          dates: OCCURRENCES[seriesId!] ?? [],
        };
        return reply(occurrence);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/series\/([^/]+)$/,
      handle: (call, [seriesId]) => {
        // A series is the event parent: the alias serves the parent read, and the
        // UI keeps no series write (AC-65). Only the read routes are stubbed.
        if (call.search.get('view') === 'parent') {
          const parent = parentForId(
            seriesId!,
            call.search.get('from') ?? '',
            call.search.get('to') ?? '',
            createdEvents,
            parentOverrides,
          );
          if (!parent) return problem(404, `Series ${seriesId} was not found`);
          return reply(parent, 200, { ETag: '"e2e-series-parent"' });
        }
        const series = SERIES.find((candidate) => candidate.id === seriesId);
        if (!series) return problem(404, `Series ${seriesId} was not found`);
        return reply(series);
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/audiences$/,
      handle: (call) => {
        // The picker asks with `countAt`; each chip then shows its audience's own
        // count (AC-7/AC-60). Without the date the API omits the field.
        if (!call.search.get('countAt')) return reply({ items: AUDIENCES });
        return reply({
          items: AUDIENCES.map((audience) => ({
            ...audience,
            memberCount: AUDIENCE_MEMBER_COUNTS[audience.id] ?? 0,
          })),
        });
      },
    },
    {
      method: 'POST',
      pattern: /^\/gateway\/v1\/audiences$/,
      handle: (call) => {
        const audience = createdAudience(call.body, `aud-created-${createdAudiences.size + 1}`, [
          ...AUDIENCES,
          ...createdAudiences.values(),
        ]);
        if (typeof audience === 'string') {
          if (audience === 'name_in_use') {
            return problem(
              409,
              `An audience named ${text(asRecord(call.body).name)} already exists`,
            );
          }
          return problem(422, audience);
        }
        createdAudiences.set(audience.id, audience);
        return reply(audience, 201, { Location: `/v1/audiences/${audience.id}` });
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/imports\/formats$/,
      handle: () => reply(IMPORT_FORMATS),
    },
    {
      // AC-19/AC-20: the panel's commit is the subject, so a test may state the reply it expects.
      // Unset, the stub accepts the rows it received and reports them as one batch.
      method: 'POST',
      pattern: /^\/gateway\/v1\/imports\/(members|attendance)$/,
      handle: (call, [kind]) => {
        const body = asRecord(call.body);
        const rows = Array.isArray(body.rows) ? body.rows : [];
        const commit: ImportCommit = {
          kind: kind === 'attendance' ? 'attendance' : 'members',
          body,
          rows,
        };
        // FR-6b: an end-only capture closes the session, so the next parent read reports `ended` and the
        // row and the panel stop offering a capture. The reply's own instant is the capture's `asOf`.
        if (commit.kind === 'attendance' && body.ended === true) {
          const eventId = optionalText(body.eventId);
          if (eventId) closedCaptures.set(eventId, FIXED_INSTANT);
        }
        const override = importReplyFor(commit);
        if (override) return override;

        return reply(
          {
            id: `batch-e2e-${commit.kind}`,
            kind: commit.kind,
            actor: 'officer-1',
            rowCount: rows.length,
            checksum: `sha256:e2e-${commit.kind}`,
            createdAt: FIXED_INSTANT,
            ...(commit.kind === 'attendance'
              ? {
                  eventInstanceId: optionalText(body.eventId),
                  sessionDate: optionalText(body.sessionDate),
                }
              : {}),
          },
          201,
        );
      },
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/shepherding\/officers$/,
      handle: () => reply({ items: [SHEPHERDING_ROSTER_SUMMARY] }),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/shepherding\/officers\/([^/]+)\/members$/,
      handle: () => reply(ROSTER),
    },
    {
      method: 'GET',
      pattern: /^\/gateway\/v1\/shepherding\/report$/,
      handle: () => reply(CHURCH_REPORT),
    },
  ];
}

class GatewayStub {
  private readonly created = new Map<string, MemberDetail>();
  /** Event parents the create route accepted; the detail read finds them here too. */
  private readonly createdEvents = new Map<string, EventParentItem>();
  /** FR-42e: the parent each detail write produced; a later read resolves it. */
  private readonly parentOverrides = new Map<string, EventParentItem>();
  /** Opt-in: the action-state events a capture-state test asks for. */
  includeActionStates = false;
  /**
   * The last create and patch bodies, so a test can assert the wire the browser
   * sent rather than the stub's own re-derivation (AC-56, AC-57).
   */
  lastEventCreate: unknown = null;
  lastEventPatch: unknown = null;
  /** The detail's write verbs, recorded per kind (FR-42e, AC-62/AC-63). */
  lastEventArchive: EventWrite | null = null;
  lastOccurrenceCancel: EventWrite | null = null;
  lastScheduleVersion: EventWrite | null = null;
  /** FR-42h: the edit form's rule save, recorded only when the form sent one. */
  lastScheduleWrite: EventWrite | null = null;
  lastException: EventWrite | null = null;
  lastExceptionDelete: EventWrite | null = null;
  /**
   * Opt-in: the event create answers the mint collision `409` (AC 8) instead of
   * accepting the body, so a test can assert the banner. Unset, the stub is
   * unchanged for every other test.
   */
  simulateMintCollision = false;
  /**
   * Opt-in: which FR-98 state the seeded `event-publish-door` draft's Publish
   * produces (drawings 28-32). Unset, its one ready match opens the plan.
   */
  publishDoor: PublishDoorScenario = 'opened';
  /** The trigger-preview state (acknowledgement, reach-only or no-notice). */
  triggerPreview: 'ack' | 'reach' | 'no-notice' = 'ack';
  /** Opt-in: the fixture occurrence carries an opened fact (Void opening / marker). */
  openedOccurrence = false;
  /**
   * Opt-in: the Media tab's verified-access capture cut (states 54-58) - the
   * two live seeded items allowed, the draft off, plus a withdrawn read-only
   * row. Unset, the seeded rows stay as round 2 drew them (all off).
   */
  mediaVerifiedAllowed = false;
  /**
   * Opt-in: the occurrence's seeded access-code history (states 54-58) - one
   * active (`48***1`), one expired (`73***6`) and one voided (`21***9`) code.
   */
  accessCodeHistory = false;
  /**
   * Opt-in: the reply the confirmed import POSTs give. Unset, the stub accepts the rows and reports
   * one batch. The behavioural ACs assert the summary and the `422 import_failed` body, so the test
   * that owns the surface states the wire itself (FR-36, FR-37).
   */
  importReply: ((commit: ImportCommit) => ImportStubReply) | null = null;
  /**
   * The composer's capture states (round `notifications-u4b-composer`): the empty
   * reason catalogue (drawing 72) and the one-shot `409 compose_stale` send
   * (drawing 73). Per test; every other route keeps the one fixture state.
   */
  readonly compose: ComposeStubState = {
    emptyReasons: false,
    staleSend: false,
    etag: 0,
    lastSend: null,
    drawingReasons: null,
    reasonsReadFailure: false,
  };
  private readonly routes: readonly RouteEntry[] = buildRoutes(
    this.created,
    this.createdEvents,
    this.parentOverrides,
    () => this.includeActionStates,
    (commit) => this.importReply?.(commit) ?? null,
    () => this.simulateMintCollision,
    () => this.publishDoor,
    (body) => {
      this.lastEventCreate = body;
    },
    (body) => {
      this.lastEventPatch = body;
    },
    (kind, write) => {
      if (kind === 'archive') this.lastEventArchive = write;
      else if (kind === 'cancel') this.lastOccurrenceCancel = write;
      else if (kind === 'version') this.lastScheduleVersion = write;
      else if (kind === 'schedule') this.lastScheduleWrite = write;
      else if (kind === 'exception') this.lastException = write;
      else this.lastExceptionDelete = write;
    },
    this.compose,
    () => this.triggerPreview,
    () => this.openedOccurrence,
    () => this.mediaVerifiedAllowed,
    () => this.accessCodeHistory,
  );

  /** The next reasons read answers the empty catalogue (drawing 72). */
  withoutReasons(): void {
    this.compose.emptyReasons = true;
  }

  /**
   * The reasons read answers drawing 50's six-row story instead of the
   * composer's fixture, so the Reasons page's captures carry the drawn labels,
   * counts (All 6 · Live 5 · Retired 1; 20 used a reason · 1 from scratch) and
   * channel cells. Read-only: the writes still target the live reason store.
   */
  useChangeReasonsDrawing50(): void {
    this.compose.drawingReasons = CHANGE_REASONS_DRAWING_50.reasons;
  }

  /** Every reasons read answers `503`, as drawing 79's failed read does. */
  failChangeReasonsRead(): void {
    this.compose.reasonsReadFailure = true;
  }

  /** The next send answers `409 compose_stale`, as a moved fact does (drawing 73). */
  staleNextSend(): void {
    this.compose.staleSend = true;
  }
  private readonly unmatched: string[] = [];

  /**
   * The origin is baked into the build, so every gateway call from the preview
   * server is cross-origin, and the `Authorization` header makes it non-simple:
   * Chromium sends a preflight and discards a response without a matching
   * `Access-Control-Allow-Origin`. Answer both before the app sees anything.
   */
  private static cors(request: Request): Record<string, string> {
    return {
      'access-control-allow-origin': request.headers()['origin'] ?? PREVIEW_ORIGIN,
      'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type, if-match',
      // A cross-origin `ETag` is invisible to `fetch` unless the answer exposes
      // it, and the editor's save carries the read's token back as `If-Match`
      // (FR-87). Without this line every template save looks like a missing
      // token - the one failure the stub would report as an app defect.
      'access-control-expose-headers': 'ETag',
      'access-control-max-age': '600',
      vary: 'origin',
    };
  }

  async install(page: Page): Promise<void> {
    // The connection badge probes the base URL directly, outside the gateway
    // prefix; answer it so every screen is in its connected state.
    await page.route('**/health', async (route) => {
      const request = route.request();
      if (request.method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: GatewayStub.cors(request) });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { ...GatewayStub.cors(request), 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'ok' }),
      });
    });

    // The sign-in gate probes the gateway before it asks for a link; an unstubbed `/health` looked
    // exactly like an unreachable church API, so the gate's own states could never be reached.
    await page.route('**/health', async (route) => {
      const cors = GatewayStub.cors(route.request());
      await route.fulfill({
        status: 200,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'ok' }),
      });
    });

    // The public poster image: the plan read hands a relative `/fliers/<token>`
    // URL, the client resolves it against the baked gateway origin, and the
    // register serves the bytes there. Answer with the drawn stand-in so a
    // capture proves the thumbnail frame without a network.
    await page.route('**/fliers/**', async (route) => {
      await route.fulfill({
        status: 200,
        headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' },
        body: PLAN_POSTER_SVG,
      });
    });

    // The session gateway's auth routes live at `/auth/*`, not under
    // `/gateway/v1/*`: `fetchMe` calls `${baseUrl}/auth/me`.
    await page.route('**/auth/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const cors = GatewayStub.cors(request);

      if (request.method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }

      if (request.method() === 'GET' && url.pathname === '/auth/me') {
        await route.fulfill({
          status: 200,
          headers: { ...cors, 'content-type': 'application/json' },
          body: JSON.stringify(OFFICER),
        });
        return;
      }

      if (request.method() === 'POST' && url.pathname === '/auth/logout') {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }

      // The sign-in gate's own request: an addressed officer gets a link, and the page says so.
      // A 202 with no body is a parse error to `gatewayRequest`, which reads JSON for any non-204.
      if (request.method() === 'POST' && url.pathname === '/auth/magic-link') {
        await route.fulfill({
          status: 202,
          headers: { ...cors, 'content-type': 'application/json' },
          body: JSON.stringify({ status: 'accepted' }),
        });
        return;
      }

      const unmatched = `${request.method()} ${url.pathname}${url.search}`;
      this.unmatched.push(unmatched);
      await route.fulfill({
        status: 500,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Unstubbed gateway route',
          status: 500,
          detail: unmatched,
        }),
      });
    });

    await page.route('**/gateway/v1/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const cors = GatewayStub.cors(request);

      if (request.method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }

      const call: GatewayCall = {
        method: request.method(),
        path: url.pathname,
        search: url.searchParams,
        headers: request.headers(),
        body: parseJson(request.postData()),
      };

      const entry = this.routes.find(
        (candidate) => candidate.method === call.method && candidate.pattern.test(call.path),
      );

      if (!entry) {
        const unmatched = `${call.method} ${url.pathname}${url.search}`;
        this.unmatched.push(unmatched);
        await route.fulfill({
          status: 500,
          headers: { ...cors, 'content-type': 'application/json' },
          body: JSON.stringify({
            type: 'about:blank',
            title: 'Unstubbed gateway route',
            status: 500,
            detail: unmatched,
          }),
        });
        return;
      }

      const params = entry.pattern.exec(call.path)?.slice(1).map(decodeURIComponent) ?? [];
      const result = entry.handle(call, params);
      await route.fulfill({
        status: result.status ?? 200,
        headers: {
          ...cors,
          'content-type': 'application/json',
          ...result.headers,
        },
        body: result.body === undefined ? undefined : JSON.stringify(result.body),
      });
    });
  }

  assertNoUnmatched(): void {
    if (this.unmatched.length === 0) return;
    throw new Error(`Unstubbed gateway request(s):\n${this.unmatched.join('\n')}`);
  }
}

/**
 * `auto: true` installs the stub for every test and, at teardown, fails the test
 * when any request fell outside the fixture router. The net covers
 * `/gateway/v1/**` and `/auth/**`, which together are the app's full API
 * surface; `/health` is answered separately.
 */
export const test = base.extend<{ gateway: GatewayStub }>({
  gateway: [
    async ({ page }, use) => {
      const gateway = new GatewayStub();
      await gateway.install(page);
      await use(gateway);
      gateway.assertNoUnmatched();
    },
    { auto: true },
  ],
});

export { expect };
